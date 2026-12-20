/**
 * Mafia: After Dark - Match Manager
 * Server-authoritative match initialization, role assignment, and phase management
 */

import { EventEmitter } from 'events';
import {
  RoomSettings,
  GameMode,
  GamePhase,
  RoleId,
  Faction,
  NightActionType,
  GamePlayer,
  GameState,
} from '@mafia-after-dark/shared';
import { ServerRoom, ConnectedPlayer, StartGameOptions, ServerGameState } from '../types';
import { roomManager } from './RoomManager';
import { sessionManager } from './SessionManager';
import {
  calculateAutomaticDistribution,
  validateManualDistribution,
  assignRolesRandomly,
  assignExecutionerTarget,
  roleRegistry,
  ROLES,
  RoleSelection,
  rollRandomEvent,
  assignSecretMissions,
  evaluateSecretMissions,
} from '@mafia-after-dark/game-engine';
import { generateMatchId } from '../utils';
import { config } from '../config';
import { logger } from '../services/logger';
import { GamePhaseScheduler, TimerDependencies } from '../services/GamePhaseScheduler';
import {
  getNextPhase,
  getPhaseDuration,
  resolveNightActions,
  resolveVotes,
  evaluateWinConditions,
} from '@mafia-after-dark/game-engine';
import type { ServerGameState as ServerGameStateType } from '../types';

export interface MatchManagerEvents {
  'match:initialized': [string]; // matchId
  'match:started': [string]; // matchId
  'match:ended': [string, string, string?, Array<{ playerId: string; condition: string }>?, boolean?]; // matchId, reason, winningFaction?, personalVictories?, draw?
  'roles:assigned': [string, Map<string, RoleId>]; // matchId, assignments
  'phase:changed': [string, GamePhase]; // matchId, newPhase
}

export interface MatchInitializationResult {
  success: boolean;
  matchId?: string;
  gameState?: GameState;
  error?: string;
}

export interface RoleAssignmentResult {
  success: boolean;
  assignments?: Map<string, RoleId>;
  executionerTarget?: string | null;
  error?: string;
}

export interface MatchState {
  matchId: string;
  roomId: string;
  hostId: string;
  gameMode: GameMode;
  settings: RoomSettings;
  gameState: GameState;
  startedAt: number;
  phaseDeadline: number;
  currentPhase: GamePhase;
  round: number;
}

export class MatchManager extends EventEmitter<MatchManagerEvents> {
  private matches: Map<string, MatchState> = new Map();
  private roomToMatch: Map<string, string> = new Map();
  private phaseScheduler: GamePhaseScheduler | null = null;

  /**
   * Set the phase scheduler (called during server initialization)
   */
  setPhaseScheduler(scheduler: GamePhaseScheduler): void {
    this.phaseScheduler = scheduler;
  }

  /**
   * Initialize a new match (host authorization, validation, role assignment)
   */
  async initializeMatch(options: StartGameOptions): Promise<MatchInitializationResult> {
    const { roomId, hostId } = options;

    // Get room
    const room = roomManager.getRoom(roomId);
    if (!room) {
      return { success: false, error: 'Room not found' };
    }

    // Host authorization
    const hostPlayer = room.players.get(hostId);
    if (!hostPlayer || !hostPlayer.isHost) {
      return { success: false, error: 'Only the host can start the match' };
    }

    // Check room state
    if (room.state !== 'lobby') {
      return { success: false, error: 'Game already in progress or not in lobby state' };
    }

    // Prevent duplicate match starts
    if (this.roomToMatch.has(roomId)) {
      return { success: false, error: 'Match already initialized for this room' };
    }

    // Player count validation
    const connectedPlayers = Array.from(room.players.values()).filter(p => p.isConnected);
    const playerCount = connectedPlayers.length;

    if (playerCount < config.minPlayersPerRoom) {
      return { success: false, error: `Minimum ${config.minPlayersPerRoom} players required` };
    }

    if (playerCount > room.settings.maxPlayers) {
      return { success: false, error: 'Too many players for room settings' };
    }

    // Role configuration validation
    const roleValidation = this.validateRoleConfiguration(room.settings, playerCount);
    if (!roleValidation.valid) {
      return { success: false, error: roleValidation.errors.join('; ') };
    }

    // Generate match ID
    const matchId = generateMatchId();

    // Secure role assignment
    const assignmentResult = this.assignRoles(room, room.settings, playerCount);
    if (!assignmentResult.success || !assignmentResult.assignments) {
      return { success: false, error: assignmentResult.error || 'Role assignment failed' };
    }

    // Create authoritative initial game state
    const gameState = this.createInitialGameState(
      matchId,
      roomId,
      room.settings,
      connectedPlayers,
      assignmentResult.assignments,
      assignmentResult.executionerTarget ?? null
    );

    // Store match state
    const matchState: MatchState = {
      matchId,
      roomId,
      hostId,
      gameMode: room.settings.gameMode,
      settings: room.settings,
      gameState,
      startedAt: Date.now(),
      phaseDeadline: Date.now() + (room.settings.roleReveal === 'none' ? 0 : 30000),
      currentPhase: 'role-reveal',
      round: 1,
    };

    this.matches.set(matchId, matchState);
    this.roomToMatch.set(roomId, matchId);

    // Update room state
    room.state = 'role-assignment';
    room.matchId = matchId;
    room.gameState = gameState;
    room.updatedAt = Date.now();

    logger.info('Match initialized', {
      matchId,
      roomId,
      playerCount,
      gameMode: room.settings.gameMode,
    });

    this.emit('match:initialized', matchId);

    // Trigger role assignment event
    this.emit('roles:assigned', matchId, assignmentResult.assignments);

    // Initialize role-reveal phase
    this.initializeRoleRevealPhase(matchId);

    return { success: true, matchId, gameState };
  }

  /**
   * Validate role configuration against player count and game mode
   */
  private validateRoleConfiguration(
    settings: RoomSettings,
    playerCount: number
  ): { valid: boolean; errors: string[] } {
    const errors: string[] = [];

    const method =
      settings.distributionMethod ||
      (settings.gameMode === 'custom' ? 'manual' : 'automatic');

    // For manual distribution, validate exact customRoles count against eligible player count
    if (method === 'manual') {
      const customRoleCounts: Partial<Record<RoleId, number>> = {};
      const customRoles = settings.customRoles as Partial<Record<RoleId, number>> | undefined;
      for (const [roleId, count] of Object.entries(customRoles || {})) {
        const numCount = count as number;
        if (numCount && numCount > 0) {
          customRoleCounts[roleId as RoleId] = numCount;
        }
      }

      const validation = roleRegistry.validateConfiguration(customRoleCounts, playerCount);
      if (!validation.valid) {
        errors.push(...validation.errors);
      }
    }

    // For automatic/hybrid modes, the distribution logic handles validation
    // But we can do a quick sanity check
    const minPlayersForMode = this.getMinimumPlayersForMode(settings.gameMode);
    if (playerCount < minPlayersForMode) {
      errors.push(`Game mode ${settings.gameMode} requires at least ${minPlayersForMode} players`);
    }

    return { valid: errors.length === 0, errors };
  }

  private getMinimumPlayersForMode(gameMode: GameMode): number {
    const minimums: Record<GameMode, number> = {
      classic: 5,
      quick: 4,
      mystery: 5,
      advanced: 6,
      chaos: 6,
      custom: 4,
    };
    return minimums[gameMode] || 4;
  }

  /**
   * Assign roles using existing game-engine distribution logic
   */
  private assignRoles(
    room: ServerRoom,
    settings: RoomSettings,
    playerCount: number
  ): RoleAssignmentResult {
    const playerIds = Array.from(room.players.values())
      .filter(p => p.isConnected)
      .map(p => p.id);

    let distributionResult;
    const method =
      settings.distributionMethod ||
      (settings.gameMode === 'custom' ? 'manual' : 'automatic');
    const customRoles = settings.customRoles as Partial<Record<RoleId, number>> | undefined;
    const selections: RoleSelection[] = Object.entries(customRoles || {})
      .filter((entry): entry is [string, number] => typeof entry[1] === 'number' && entry[1] > 0)
      .map(([roleId, count]) => ({
        roleId: roleId as RoleId,
        count,
        locked: true,
      }));

    if (method === 'manual') {
      distributionResult = validateManualDistribution(selections, playerCount);
    } else if (method === 'hybrid') {
      const { calculateHybridDistribution } = require('@mafia-after-dark/game-engine');
      distributionResult = calculateHybridDistribution(selections, playerCount, settings.gameMode, settings);
    } else {
      distributionResult = calculateAutomaticDistribution(playerCount, settings.gameMode, settings);
    }

    if (!distributionResult.valid) {
      return { success: false, error: distributionResult.errors.join('; ') };
    }

    // Assign roles randomly using game-engine
    const assignments = assignRolesRandomly(distributionResult.roleCounts, playerIds);

    // Assign executioner target if executioner exists
    const executionerTarget = assignExecutionerTarget(assignments);

    return {
      success: true,
      assignments,
      executionerTarget,
    };
  }

  /**
   * Create authoritative initial game state
   */
  private createInitialGameState(
    matchId: string,
    roomId: string,
    settings: RoomSettings,
    connectedPlayers: ConnectedPlayer[],
    assignments: Map<string, RoleId>,
    executionerTarget: string | null
  ): ServerGameState {
    const now = Date.now();
    const gamePlayers = new Map<string, GamePlayer>();

    for (const player of connectedPlayers) {
      const roleId = assignments.get(player.id);
      if (!roleId) {
        throw new Error(`Missing role assignment for player ${player.id}`);
      }
      const role = ROLES[roleId];
      if (!role) {
        throw new Error(`Invalid role ID assigned: ${roleId}`);
      }

      const gamePlayer: GamePlayer = {
        id: player.id,
        nickname: player.nickname,
        avatar: player.avatar,
        initials: player.initials,
        role: roleId,
        faction: role.faction,
        alive: true,
        voteWeight: 1,
        abilitiesUsed: {},
        isHost: player.isHost,
        spectatorLevel: player.spectatorInfo,
      };

      // Set executioner target if this player is the executioner
      if (roleId === 'executioner' && executionerTarget) {
        gamePlayer.executionerTarget = executionerTarget;
      }

      gamePlayers.set(player.id, gamePlayer);
    }

    const maxRounds = this.calculateMaxRounds(settings.gameMode, connectedPlayers.length);

    const baseState: GameState = {
      roomId,
      phase: 'role-reveal',
      round: 1,
      maxRounds,
      phaseEndsAt: now + 30000, // 30 seconds for role reveal
      players: gamePlayers,
      nightActions: new Map(),
      votes: new Map(),
      eliminatedPlayers: [],
      personalVictories: [],
      events: [
        {
          id: `game-start-${matchId}`,
          type: 'game-start',
          round: 1,
          phase: 'role-reveal',
          timestamp: now,
          data: { matchId, playerCount: connectedPlayers.length },
          public: true,
        },
      ],
      gameMode: settings.gameMode,
    };

    // Extend with server-specific fields
    return {
      ...baseState,
      matchId,
      startedAt: now,
      roundStartTimes: [now],
      nightActionsSubmitted: new Set(),
      votesSubmitted: new Set(),
      executionerTargets: new Map(),
      doctorLastProtected: new Map(),
      mayorRevealed: new Set(),
      vigilanteLostAbility: new Set(),
      secretMissions: settings.secretMissions ? assignSecretMissions(gamePlayers) : new Map(),
    };
  }

  private calculateMaxRounds(gameMode: GameMode, playerCount: number): number {
    const baseRounds: Record<GameMode, number> = {
      classic: 8,
      quick: 5,
      mystery: 8,
      advanced: 10,
      chaos: 6,
      custom: 8,
    };
    return Math.min(baseRounds[gameMode] || 8, Math.max(4, Math.floor(playerCount / 2) + 2));
  }

  /**
   * Initialize role-reveal phase and schedule first transition
   */
  private initializeRoleRevealPhase(matchId: string): void {
    const match = this.matches.get(matchId);
    if (!match) return;

    const room = roomManager.getRoom(match.roomId);
    if (!room) return;

    // Update room state
    room.state = 'role-reveal';
    room.updatedAt = Date.now();

    // Update match state
    match.currentPhase = 'role-reveal';
    const revealDuration = match.settings.roleReveal === 'none' ? 0 : 30000;
    match.phaseDeadline = Date.now() + revealDuration;
    match.gameState.phase = 'role-reveal';
    match.gameState.phaseEndsAt = match.phaseDeadline;

    this.emit('phase:changed', matchId, 'role-reveal');

    logger.info('Role-reveal phase initialized', { matchId, duration: revealDuration });

    // Schedule transition to first night via phase scheduler
    if (this.phaseScheduler) {
      this.phaseScheduler.schedulePhase(matchId, 'role-reveal', 1, match.phaseDeadline);
    }
  }

  /**
   * Get match by ID
   */
  getMatch(matchId: string): MatchState | undefined {
    return this.matches.get(matchId);
  }

  /**
   * Get match by room ID
   */
  getMatchByRoomId(roomId: string): MatchState | undefined {
    const matchId = this.roomToMatch.get(roomId);
    return matchId ? this.matches.get(matchId) : undefined;
  }

  /**
   * Get authoritative game state for a match
   */
  getGameState(matchId: string): GameState | undefined {
    return this.matches.get(matchId)?.gameState;
  }

  /**
   * Get private role assignment for a specific player (never exposed publicly)
   */
  getPlayerRole(matchId: string, playerId: string): { role: RoleId; faction: Faction } | null {
    const match = this.matches.get(matchId);
    if (!match) return null;

    const player = match.gameState.players.get(playerId);
    if (!player) return null;

    return { role: player.role, faction: player.faction };
  }

  /**
   * Get player's valid night action targets
   */
  getValidNightTargets(matchId: string, playerId: string): string[] {
    const match = this.matches.get(matchId);
    if (!match) return [];

    const player = match.gameState.players.get(playerId);
    if (!player || !player.alive) return [];

    const actionType = this.getExpectedActionType(player.role);
    if (!actionType) return [];

    return this.getValidTargetsForAction(actionType, match.gameState, player);
  }

  /**
   * Get expected night action type for a role
   */
  private getExpectedActionType(roleId: RoleId): NightActionType | null {
    const mapping: Record<RoleId, NightActionType | null> = {
      citizen: null,
      police: 'police-investigate',
      doctor: 'doctor-protect',
      mayor: 'mayor-reveal',
      vigilante: 'vigilante-kill',
      spy: 'spy-intel',
      mafia: 'mafia-kill',
      jester: null,
      assassin: 'assassin-kill',
      survivor: 'survivor-protect',
      executioner: null,
    };
    return mapping[roleId];
  }

  /**
   * Get valid targets for a night action
   */
  private getValidTargetsForAction(
    actionType: NightActionType,
    state: GameState,
    actor: GamePlayer
  ): string[] {
    const allPlayers = Array.from(state.players.values()) as GamePlayer[];
    const alivePlayers = allPlayers.filter(p => p.alive && p.id !== actor.id);

    switch (actionType) {
      case 'mafia-kill':
        return alivePlayers.filter(p => p.faction !== 'mafia').map(p => p.id);
      case 'assassin-kill':
      case 'vigilante-kill':
        return alivePlayers.map(p => p.id);
      case 'doctor-protect':
        return allPlayers.filter(p => p.alive).map(p => p.id);
      case 'survivor-protect':
        return actor.alive ? [actor.id] : [];
      case 'police-investigate':
        return alivePlayers.map(p => p.id);
      case 'spy-intel':
      case 'mayor-reveal':
        return [];
      default:
        return [];
    }
  }

  /**
   * Advance to next phase - delegates to GamePhaseScheduler for authoritative transition
   * This method is kept for manual phase advancement (e.g., host force-advance)
   * It triggers an immediate transition by rescheduling with 0 delay
   */
  advancePhase(matchId: string): { nextPhase: GamePhase; duration: number } | null {
    const match = this.matches.get(matchId);
    if (!match) return null;

    const currentPhase = match.currentPhase;
    const state = match.gameState;
    const settings = match.settings;

    // Use authoritative game-engine logic for next phase (based on current state)
    const nextPhase = getNextPhase(currentPhase, state);
    const duration = getPhaseDuration(nextPhase, settings) * 1000;
    const deadline = Date.now(); // Immediate transition

    // Reschedule with immediate deadline - scheduler will handle resolution and transition
    if (this.phaseScheduler) {
      this.phaseScheduler.reschedulePhase(matchId, deadline);
    }

    logger.info('Phase advance requested', { matchId, from: currentPhase, to: nextPhase });

    return { nextPhase, duration };
  }

  /**
   * Resolve actions for the phase that just ended
   */
  private resolvePhaseActions(
    phase: GamePhase,
    match: MatchState,
    state: GameState
  ): void {
    switch (phase) {
      case 'night': {
        const serverState = state as ServerGameState;
        if (match.settings.randomEvents) {
          const rolled = rollRandomEvent(state);
          if (rolled) {
            serverState.randomEvent = rolled.event;
            state.events.push(rolled.gameEvent);
          } else {
            serverState.randomEvent = undefined;
          }
        }
        // Resolve all night actions simultaneously
        const newState = resolveNightActions(state);
        // Copy resolved state back
        Object.assign(state, newState);
        break;
      }

      case 'voting':
      case 'revoting': {
        // Resolve votes
        const voteResult = resolveVotes(state);
        if (voteResult.eliminatedId) {
          const eliminatedPlayer = state.players.get(voteResult.eliminatedId);
          if (eliminatedPlayer) {
            eliminatedPlayer.alive = false;
            state.eliminatedPlayers.push(voteResult.eliminatedId);

            state.events.push({
              id: `elimination-${voteResult.eliminatedId}-${state.round}`,
              type: 'player-eliminated',
              round: state.round,
              phase: 'voting',
              timestamp: Date.now(),
              targetId: voteResult.eliminatedId,
              data: { role: eliminatedPlayer.role, faction: eliminatedPlayer.faction, votes: voteResult.votes.get(voteResult.eliminatedId) },
              public: true,
            });
          }
        }
        break;
      }

      case 'win-evaluation': {
        // Win evaluation happens in scheduler after transition
        break;
      }
    }
  }

  /**
   * Clear data from the previous phase using proper ServerGameState typing
   */
  private clearPhaseData(phase: GamePhase, state: GameState): void {
    const serverState = state as ServerGameStateType;
    switch (phase) {
      case 'night':
        state.nightActions.clear();
        serverState.nightActionsSubmitted?.clear();
        break;
      case 'voting':
      case 'revoting':
        state.votes.clear();
        serverState.votesSubmitted?.clear();
        break;
    }
  }

  /**
   * End match and cleanup
   */
  endMatch(
    matchId: string,
    reason: string,
    winningFaction?: string,
    personalVictories?: Array<{ playerId: string; condition: string }>,
    draw = false
  ): boolean {
    const match = this.matches.get(matchId);
    if (!match) return false;

    const room = roomManager.getRoom(match.roomId);
    if (room) {
      room.state = 'ended';
      room.endedAt = Date.now();
      room.updatedAt = Date.now();
    }

    // Unscheduler phase timer
    if (this.phaseScheduler) {
      this.phaseScheduler.unschedulePhase(matchId);
    }

    this.matches.delete(matchId);
    this.roomToMatch.delete(match.roomId);

    this.emit('match:ended', matchId, reason, winningFaction, personalVictories, draw);

    logger.info('Match ended', { matchId, reason, winningFaction, draw });

    return true;
  }

  /**
   * Cleanup match on room deletion
   */
  cleanupRoomMatch(roomId: string): void {
    const matchId = this.roomToMatch.get(roomId);
    if (matchId) {
      if (this.phaseScheduler) {
        this.phaseScheduler.unschedulePhase(matchId);
      }
      this.matches.delete(matchId);
      this.roomToMatch.delete(roomId);
    }
  }

  /**
   * Get match count
   */
  getMatchCount(): number {
    return this.matches.size;
  }

  /**
   * Get all role assignments for a match
   * Only available after match ends (results phase) for moderator/host review
   */
  getAllRoleAssignments(matchId: string, allowDuringActiveMatch = false): Map<string, RoleId> | null {
    const match = this.matches.get(matchId);
    if (!match) return null;

    // During active match, only allow if explicitly permitted (e.g., for moderator)
    if (!allowDuringActiveMatch && match.gameState.phase !== 'results' && match.gameState.phase !== 'rematch') {
      logger.warn('Attempted to access all role assignments during active match', { matchId, phase: match.gameState.phase });
      return null;
    }

    const assignments = new Map<string, RoleId>();
    for (const [playerId, player] of match.gameState.players) {
      assignments.set(playerId, player.role);
    }
    return assignments;
  }

  /**
   * Test helper: Set a match state directly (for testing only)
   */
  setMatchForTest(matchId: string, matchState: MatchState): void {
    this.matches.set(matchId, matchState);
    this.roomToMatch.set(matchState.roomId, matchId);
  }

  /**
   * Test helper: Clear all matches (for testing only)
   */
  clearMatchesForTest(): void {
    this.matches.clear();
    this.roomToMatch.clear();
  }

  /**
   * Shutdown - cleanup all matches
   */
  shutdown(): void {
    // Shutdown phase scheduler first
    if (this.phaseScheduler) {
      this.phaseScheduler.shutdown();
    }

    for (const matchId of this.matches.keys()) {
      this.endMatch(matchId, 'server shutdown');
    }
    this.matches.clear();
    this.roomToMatch.clear();

    logger.info('Match manager shutdown complete');
  }
}

// Singleton instance
export const matchManager = new MatchManager();