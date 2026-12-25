/**
 * Mafia: After Dark - Gameplay Socket Handler
 * Handles Socket.IO events for night actions, voting, match start, and rematch
 */

import { Server as SocketIOServer, Socket } from 'socket.io';
import { matchManager } from '../managers/MatchManager';
import { roomManager } from '../managers/RoomManager';
import { sessionManager } from '../managers/SessionManager';
import { logger } from '../services/logger';
import {
  ServerRoom,
  ConnectedPlayer,
  PlayerSession,
  ExtendedSocketData,
  ServerGameState,
  MatchState,
} from '../types';
import {
  ServerToClientEvents,
  ClientToServerEvents,
  GamePhase,
  RoleId,
  Faction,
  NightAction,
  NightActionType,
  GameState,
  GamePlayer,
  PersonalVictory,
  PublicRoomDTO,
  PublicPlayerDTO,
  ActiveMatchSnapshotDTO,
  PublicMatchPlayerDTO,
  MorningEliminationDTO,
  VoicePermissions,
} from '@mafia-after-dark/shared';
import { toPublicRoomDTO, toPublicPlayerDTO, getAuthenticatedSession, getPlayerRoom } from './RoomSocketHandler';
import { isNonEmptyString } from '../utils';

/**
 * Gameplay error codes for typed error responses
 */
export type GameplayErrorCode =
  | 'MATCH_NOT_FOUND'
  | 'MATCH_NOT_ACTIVE'
  | 'NOT_IN_MATCH'
  | 'NOT_YOUR_TURN'
  | 'INVALID_ACTION'
  | 'INVALID_TARGET'
  | 'INVALID_PHASE'
  | 'PLAYER_DEAD'
  | 'ACTION_ALREADY_SUBMITTED'
  | 'VOTE_ALREADY_CAST'
  | 'NOT_ELIGIBLE_TO_VOTE'
  | 'REVOTE_INELIGIBLE_TARGET'
  | 'GAME_NOT_STARTED'
  | 'NOT_HOST'
  | 'GAME_IN_PROGRESS';

/**
 * Convert GamePlayer to private role reveal data
 * Only includes the requesting player's own role info
 */
function toPrivateRoleReveal(player: GamePlayer): { role: RoleId; faction: Faction } {
  return { role: player.role, faction: player.faction };
}

/**
 * Send error response to client
 */
function sendGameplayError(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, any, ExtendedSocketData>,
  code: GameplayErrorCode,
  message: string
): void {
  socket.emit('system:error', { code, message });
  logger.warn('Gameplay error sent', { socketId: socket.id, code, message });
}

/**
 * Validate that socket is in an active match and get match/player info
 */
function validateMatchParticipation(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, any, ExtendedSocketData>
): { match: MatchState; player: GamePlayer; room: ServerRoom } | null {
  const session = getAuthenticatedSession(socket);
  if (!session) {
    sendGameplayError(socket, 'NOT_IN_MATCH', 'No active session');
    return null;
  }

  const roomPlayer = getPlayerRoom(session);
  if (!roomPlayer) {
    sendGameplayError(socket, 'NOT_IN_MATCH', 'Player not in room');
    return null;
  }

  const { room, player: roomPlayerData } = roomPlayer;

  // Get match from room
  const match = matchManager.getMatchByRoomId(room.id);
  if (!match) {
    sendGameplayError(socket, 'MATCH_NOT_FOUND', 'No active match in this room');
    return null;
  }

  // Get player from game state
  const gamePlayer = match.gameState.players.get(roomPlayerData.id);
  if (!gamePlayer) {
    sendGameplayError(socket, 'NOT_IN_MATCH', 'Player not in match');
    return null;
  }

  return { match, player: gamePlayer, room };
}

/**
 * Initialize gameplay socket handlers
 */
export function initializeGameplaySocketHandlers(io: SocketIOServer): void {
  io.on('connection', (socket: Socket<ClientToServerEvents, ServerToClientEvents, any, ExtendedSocketData>) => {
    logger.debug('Setting up gameplay handlers', { socketId: socket.id });

    // ============================================
    // MATCH START (HOST ONLY)
    // ============================================
    socket.on('room:start-game', async () => {
      logger.info('Match start request', { socketId: socket.id });

      const session = getAuthenticatedSession(socket);
      if (!session) {
        sendGameplayError(socket, 'NOT_IN_MATCH', 'No active session');
        return;
      }

      const roomPlayer = getPlayerRoom(session);
      if (!roomPlayer) {
        sendGameplayError(socket, 'NOT_IN_MATCH', 'Player not in room');
        return;
      }

      const { room, player: roomPlayerData } = roomPlayer;

      // Only host can start
      if (!roomPlayerData.isHost) {
        sendGameplayError(socket, 'NOT_HOST', 'Only the host can start the match');
        return;
      }

      // Cannot start if game already in progress
      if (room.state !== 'lobby') {
        sendGameplayError(socket, 'GAME_IN_PROGRESS', 'Game already in progress or not in lobby state');
        return;
      }

      try {
        const result = await matchManager.initializeMatch({ roomId: room.id, hostId: roomPlayerData.id });

        if (!result.success) {
          sendGameplayError(socket, 'INVALID_ACTION', result.error || 'Failed to start match');
          return;
        }

        // Emit role reveal to each player privately
        if (result.gameState && result.matchId) {
          for (const [playerId, gamePlayer] of result.gameState.players) {
            const roomPlayer = room.players.get(playerId);
            const playerSocket = roomPlayer?.socketId ? io.sockets.sockets.get(roomPlayer.socketId) : undefined;
            if (playerSocket) {
              playerSocket.emit('game:role-reveal', toPrivateRoleReveal(gamePlayer));
            }
          }

          // Emit role-reveal phase change
          io.to(room.id).emit('game:phase-changed', {
            matchId: result.matchId,
            phase: 'role-reveal',
            round: 1,
            phaseEndsAt: result.gameState.phaseEndsAt,
            actionsRequired: [],
          });

          // Emit initial authoritative match snapshot to each player
          emitMatchSnapshotToAll(result.matchId, io);

          logger.info('Match started successfully', { matchId: result.matchId, roomId: room.id });
        }
      } catch (error) {
        logger.error('Match start failed', { socketId: socket.id, error: String(error) });
        sendGameplayError(socket, 'INVALID_ACTION', 'Failed to start match');
      }
    });

    // ============================================
    // EXPLICIT MATCH STATE RESYNC
    // ============================================
    socket.on('game:request-sync', () => {
      const validation = validateMatchParticipation(socket);
      if (!validation) return;
      emitMatchSnapshotToPlayer(validation.match.matchId, io, validation.player.id);
    });

    // ============================================
    // NIGHT ACTION SUBMISSION
    // ============================================
    socket.on('game:night-action', (action: NightAction) => {
      logger.debug('Night action submitted', { socketId: socket.id, actionType: action.type, targetId: action.targetId });

      const validation = validateMatchParticipation(socket);
      if (!validation) return;

      const { match, player, room } = validation;

      // Check if match is in night phase
      if (match.gameState.phase !== 'night') {
        sendGameplayError(socket, 'INVALID_PHASE', 'Night actions can only be submitted during night phase');
        return;
      }

      // Check if player is alive
      if (!player.alive) {
        sendGameplayError(socket, 'PLAYER_DEAD', 'Dead players cannot perform actions');
        return;
      }

      // Check if player has a night action
      const expectedActionType = getExpectedActionType(player.role);
      if (!expectedActionType) {
        sendGameplayError(socket, 'INVALID_ACTION', 'Your role has no night action');
        return;
      }

      // Validate action type matches role
      if (action.type !== expectedActionType) {
        sendGameplayError(socket, 'INVALID_ACTION', `Invalid action for ${player.role}`);
        return;
      }

      // Check if action already submitted
      const serverState = match.gameState as ServerGameState;
      if (serverState.nightActionsSubmitted?.has(player.id)) {
        sendGameplayError(socket, 'ACTION_ALREADY_SUBMITTED', 'Action already submitted for this night');
        return;
      }

      // Validate target
      const validTargets = getValidTargetsForAction(action.type, match.gameState, player);
      if (action.targetId && !validTargets.includes(action.targetId)) {
        sendGameplayError(socket, 'INVALID_TARGET', 'Invalid target for this action');
        return;
      }

      // Validate ability usage
      const usageCheck = checkAbilityUsage(action.type, player, match.gameState, action.targetId);
      if (!usageCheck.valid) {
        sendGameplayError(socket, 'INVALID_ACTION', usageCheck.error || 'Ability not available');
        return;
      }

      // Store action
      const nightAction: NightAction = {
        ...action,
        actorId: player.id,
        timestamp: Date.now(),
        resolved: false,
      };

      match.gameState.nightActions.set(player.id, nightAction);
      serverState.nightActionsSubmitted?.add(player.id);

      // Confirm to submitting player
      socket.emit('game:night-action-confirmed', { action: nightAction });

      logger.info('Night action accepted', { matchId: match.matchId, playerId: player.id, actionType: action.type });

      // Check if all night actions are submitted
      checkAllNightActionsSubmitted(match, io);
    });

    // ============================================
    // VOTE SUBMISSION
    // ============================================
    socket.on('game:vote', (data: { targetId: string | 'abstain' }) => {
      logger.debug('Vote submitted', { socketId: socket.id, targetId: data.targetId });

      const validation = validateMatchParticipation(socket);
      if (!validation) return;

      const { match, player, room } = validation;

      // Check if match is in voting or revoting phase
      if (match.gameState.phase !== 'voting' && match.gameState.phase !== 'revoting') {
        sendGameplayError(socket, 'INVALID_PHASE', 'Votes can only be cast during voting phase');
        return;
      }

      // Check if player is alive
      if (!player.alive) {
        sendGameplayError(socket, 'PLAYER_DEAD', 'Dead players cannot vote');
        return;
      }

      // Check if vote already cast
      if (match.gameState.votes.has(player.id)) {
        sendGameplayError(socket, 'VOTE_ALREADY_CAST', 'Vote already cast for this round');
        return;
      }

      const targetId = data.targetId;

      // Validate target
      if (targetId !== 'abstain') {
        const target = match.gameState.players.get(targetId);
        if (!target) {
          sendGameplayError(socket, 'INVALID_TARGET', 'Target player does not exist');
          return;
        }
        if (!target.alive) {
          sendGameplayError(socket, 'INVALID_TARGET', 'Cannot vote for dead player');
          return;
        }

        // During revote, only tied candidates are eligible
        if (match.gameState.phase === 'revoting' && match.gameState.revoteCandidates) {
          if (!match.gameState.revoteCandidates.includes(targetId)) {
            sendGameplayError(socket, 'REVOTE_INELIGIBLE_TARGET', 'Can only vote for tied candidates during revote');
            return;
          }
        }
      }

      // Create vote
      const vote = {
        voterId: player.id,
        targetId,
        weight: player.voteWeight || 1,
        timestamp: Date.now(),
        locked: false,
      };

      match.gameState.votes.set(player.id, vote);

      // Broadcast vote cast to all players in room
      io.to(room.id).emit('game:vote-cast', { voterId: player.id, targetId });

      logger.info('Vote accepted', { matchId: match.matchId, playerId: player.id, targetId });

      // Check if all votes submitted
      checkAllVotesSubmitted(match, io);
    });

    // ============================================
    // CONFIRM VOTE (LOCK VOTE)
    // ============================================
    socket.on('game:confirm-vote', () => {
      logger.debug('Vote confirmation', { socketId: socket.id });

      const validation = validateMatchParticipation(socket);
      if (!validation) return;

      const { match, player } = validation;

      // Check if in voting/revoting phase
      if (match.gameState.phase !== 'voting' && match.gameState.phase !== 'revoting') {
        sendGameplayError(socket, 'INVALID_PHASE', 'Cannot confirm vote outside voting phase');
        return;
      }

      // Check if player voted
      const vote = match.gameState.votes.get(player.id);
      if (!vote) {
        sendGameplayError(socket, 'INVALID_ACTION', 'No vote to confirm');
        return;
      }

      // Lock the vote
      vote.locked = true;

      logger.info('Vote confirmed', { matchId: match.matchId, playerId: player.id });
    });

    // ============================================
    // REMATCH REQUEST
    // ============================================
    socket.on('game:request-rematch', async () => {
      logger.info('Rematch requested', { socketId: socket.id });

      const session = getAuthenticatedSession(socket);
      if (!session) {
        sendGameplayError(socket, 'NOT_IN_MATCH', 'No active session');
        return;
      }

      const roomPlayer = getPlayerRoom(session);
      if (!roomPlayer) {
        sendGameplayError(socket, 'NOT_IN_MATCH', 'Player not in room');
        return;
      }

      const { room, player: roomPlayerData } = roomPlayer;

      // Only host can request rematch
      if (!roomPlayerData.isHost) {
        sendGameplayError(socket, 'NOT_HOST', 'Only the host can request a rematch');
        return;
      }

      // Check if match is in results or rematch phase
      const match = matchManager.getMatchByRoomId(room.id);
      if (!match || (match.gameState.phase !== 'results' && match.gameState.phase !== 'rematch')) {
        sendGameplayError(socket, 'MATCH_NOT_ACTIVE', 'No completed match to rematch');
        return;
      }

      // End current match and reset room to lobby
      matchManager.endMatch(match.matchId, 'rematch requested');

      // Reset room state
      room.state = 'lobby';
      room.startedAt = undefined;
      room.endedAt = undefined;
      room.matchId = undefined;
      room.gameState = undefined;
      room.updatedAt = Date.now();

      // Reset all players
      for (const player of room.players.values()) {
        player.isReady = false;
        player.role = undefined;
        player.faction = undefined;
        player.alive = true;
        player.voteTarget = undefined;
        player.nightAction = undefined;
      }
      // Host is always ready
      const host = room.players.get(room.hostId);
      if (host) host.isReady = true;

      // Broadcast updated lobby state
      io.to(room.id).emit('game:rematch', { room: toPublicRoomDTO(room) });

      logger.info('Rematch initiated', { roomId: room.id, hostId: room.hostId });
    });
  });
}

/**
 * Get expected night action type for a role
 */
function getExpectedActionType(roleId: RoleId): NightActionType | null {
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
function getValidTargetsForAction(
  actionType: NightActionType,
  state: GameState,
  actor: GamePlayer
): string[] {
  const allPlayers = Array.from(state.players.values()) as GamePlayer[];
  const alivePlayers = allPlayers.filter(p => p.alive && p.id !== actor.id);
  const allAlive = allPlayers.filter(p => p.alive);

  // Check for server-side doctor last protected tracking
  const serverState = state as ServerGameState;
  const lastProtectedTarget = serverState.doctorLastProtected?.get(actor.id);

  switch (actionType) {
    case 'mafia-kill':
      return alivePlayers.filter(p => p.faction !== 'mafia').map(p => p.id);
    case 'assassin-kill':
    case 'vigilante-kill':
      return alivePlayers.map(p => p.id);
    case 'doctor-protect':
      if (lastProtectedTarget) {
        return allAlive.filter(p => p.id !== lastProtectedTarget).map(p => p.id);
      }
      return allAlive.map(p => p.id);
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
 * Check ability usage limits
 */
function checkAbilityUsage(
  actionType: NightActionType,
  actor: GamePlayer,
  state: GameState,
  targetId?: string
): { valid: boolean; error?: string } {
  const used = actor.abilitiesUsed[actionType] || 0;
  const serverState = state as ServerGameState;
  const lastProtectedTarget = serverState.doctorLastProtected?.get(actor.id);

  switch (actionType) {
    case 'vigilante-kill':
      if (used >= 2) return { valid: false, error: 'No bullets remaining' };
      if (actor.abilitiesUsed['vigilante-lost-ability']) {
        return { valid: false, error: 'Ability lost after killing Town member' };
      }
      break;
    case 'survivor-protect':
      if (used >= 2) return { valid: false, error: 'No vests remaining' };
      break;
    case 'mayor-reveal':
      if (used >= 1) return { valid: false, error: 'Already revealed' };
      break;
    case 'doctor-protect':
      if (targetId && lastProtectedTarget && lastProtectedTarget === targetId) {
        return { valid: false, error: 'Cannot protect the same target on consecutive nights' };
      }
      break;
  }
  return { valid: true };
}

/**
 * Check if all night actions are submitted and trigger resolution if so
 */
function checkAllNightActionsSubmitted(match: MatchState, io: SocketIOServer): void {
  const state = match.gameState;
  const alivePlayersWithActions = Array.from(state.players.values()).filter((p: GamePlayer) => {
    if (!p.alive) return false;
    const actionType = getExpectedActionType(p.role);
    return actionType !== null;
  });

  const submittedCount = state.nightActions.size;
  const requiredCount = alivePlayersWithActions.length;

  if (submittedCount >= requiredCount && requiredCount > 0) {
    logger.info('All night actions submitted, advancing phase', { matchId: match.matchId });
    matchManager.advancePhase(match.matchId);
  }
}

/**
 * Check if all votes are submitted and trigger resolution if so
 */
function checkAllVotesSubmitted(match: MatchState, io: SocketIOServer): void {
  const state = match.gameState;
  const alivePlayers = Array.from(state.players.values()).filter((p: GamePlayer) => p.alive);

  const votedCount = state.votes.size;
  const requiredCount = alivePlayers.length;

  if (votedCount >= requiredCount && requiredCount > 0) {
    logger.info('All votes submitted, advancing phase', { matchId: match.matchId });
    matchManager.advancePhase(match.matchId);
  }
}

/**
 * Emit night action request to players who need to act
 */
export function emitNightActionRequests(matchId: string, io: SocketIOServer): void {
  const match = matchManager.getMatch(matchId);
  if (!match) return;

  const state = match.gameState;
  const alivePlayers = Array.from(state.players.values()).filter(p => p.alive);

  for (const player of alivePlayers) {
    const actionType = getExpectedActionType(player.role);
    if (!actionType) continue;

    const validTargets = getValidTargetsForAction(actionType, state, player);
    const timeRemaining = Math.max(0, state.phaseEndsAt - Date.now());

    // Find player's socket and emit
    const room = roomManager.getRoom(match.roomId);
    const roomPlayer = room?.players.get(player.id);
    const playerSocket = roomPlayer?.socketId ? io.sockets.sockets.get(roomPlayer.socketId) : undefined;
    if (playerSocket) {
      playerSocket.emit('game:night-action-request', {
        actions: [actionType],
        validTargets,
        timeRemaining,
      });
    }
  }
}

/**
 * Emit voting start to all alive players
 */
export function emitVotingStart(matchId: string, io: SocketIOServer, revote = false): void {
  const match = matchManager.getMatch(matchId);
  if (!match) return;

  const state = match.gameState;
  const alivePlayers = Array.from(state.players.values()).filter(p => p.alive);

  // Determine candidates
  let candidates: string[];
  if (revote && state.revoteCandidates) {
    candidates = state.revoteCandidates.filter(id => {
      const p = state.players.get(id);
      return p && p.alive;
    });
  } else {
    candidates = alivePlayers.map(p => p.id);
  }

  const timeRemaining = Math.max(0, state.phaseEndsAt - Date.now());

  // Emit to all players in room
  const room = roomManager.getRoom(match.roomId);
  if (room) {
    io.to(room.id).emit('game:voting-start', {
      candidates,
      timeRemaining,
      revote,
    });
  }
}

/**
 * Emit morning announcement
 */
export function emitMorningAnnouncement(matchId: string, io: SocketIOServer): void {
  const match = matchManager.getMatch(matchId);
  if (!match) return;

  const state = match.gameState;
  const room = roomManager.getRoom(match.roomId);
  if (!room) return;

  // Get public events from last night
  const nightEvents = state.events.filter(e => e.round === state.round && e.phase === 'night' && e.public);
  const eliminated = state.eliminatedPlayers.filter(id => {
    const event = state.events.find(e => e.targetId === id && e.type === 'player-died' && e.round === state.round);
    return event !== undefined;
  });

  io.to(room.id).emit('game:morning-announcement', {
    events: nightEvents,
    eliminated,
  });
}

/**
 * Emit elimination result
 */
export function emitElimination(matchId: string, io: SocketIOServer, eliminatedId: string, voteCount: number): void {
  const match = matchManager.getMatch(matchId);
  if (!match) return;

  const state = match.gameState;
  const room = roomManager.getRoom(match.roomId);
  if (!room) return;

  const eliminatedPlayer = state.players.get(eliminatedId);
  if (!eliminatedPlayer) return;

  io.to(room.id).emit('game:elimination', {
    playerId: eliminatedId,
    role: eliminatedPlayer.role,
    faction: eliminatedPlayer.faction,
    votes: voteCount,
  });
}

/**
 * Emit match win
 */
export function emitMatchWin(
  matchId: string,
  io: SocketIOServer,
  winningFaction: Faction,
  personalVictories: PersonalVictory[]
): void {
  const match = matchManager.getMatch(matchId);
  if (!match) return;

  const room = roomManager.getRoom(match.roomId);
  if (!room) return;

  io.to(room.id).emit('game:win', {
    winningFaction,
    personalVictories,
    finalState: {
      phase: 'results',
      round: match.round,
      players: Array.from(match.gameState.players.values()).map(p => ({
        id: p.id,
        nickname: p.nickname,
        role: p.role,
        faction: p.faction,
        alive: p.alive,
      })),
    },
  });
}

/**
 * Emit match draw
 */
export function emitMatchDraw(matchId: string, io: SocketIOServer, reason: string): void {
  const match = matchManager.getMatch(matchId);
  if (!match) return;

  const room = roomManager.getRoom(match.roomId);
  if (!room) return;

  io.to(room.id).emit('game:draw', { reason });
}

/**
 * Build an authorized, privacy-safe match snapshot for a specific player
 */
export function buildActiveMatchSnapshot(
  match: MatchState,
  room: ServerRoom,
  receiverId: string
): ActiveMatchSnapshotDTO | null {
  const state = match.gameState;
  const selfPlayer = state.players.get(receiverId);
  if (!selfPlayer) return null;

  const revealOnDeath = room.settings.roleReveal !== 'none';
  const isResults = state.phase === 'results';

  const players: PublicMatchPlayerDTO[] = Array.from(state.players.values()).map((gp) => {
    const rp = room.players.get(gp.id);
    const canReveal = isResults || (!gp.alive && revealOnDeath);
    return {
      id: gp.id,
      nickname: gp.nickname,
      avatar: gp.avatar ?? rp?.avatar ?? 'detective',
      initials: gp.initials ?? rp?.initials ?? gp.nickname.slice(0, 2).toUpperCase(),
      alive: gp.alive,
      isConnected: rp ? rp.isConnected : true,
      isHost: rp ? rp.isHost : gp.isHost,
      isMuted: rp ? rp.isMuted : true,
      isSpeaking: rp ? rp.isSpeaking : false,
      ...(canReveal ? { revealedRole: gp.role, revealedFaction: gp.faction } : {}),
    };
  });

  const serverState = state as ServerGameState;
  const expectedAction = state.phase === 'night' && selfPlayer.alive ? getExpectedActionType(selfPlayer.role) : null;
  const alreadySubmittedNight = serverState.nightActionsSubmitted?.has(receiverId) ?? false;
  const availableActions: NightActionType[] =
    expectedAction && !alreadySubmittedNight ? [expectedAction] : [];
  const validTargets =
    expectedAction && !alreadySubmittedNight
      ? getValidTargetsForAction(expectedAction, state, selfPlayer)
      : [];

  const submittedVote = state.votes.get(receiverId);
  const mafiaTeammateIds =
    selfPlayer.faction === 'mafia'
      ? Array.from(state.players.values())
          .filter((p) => p.faction === 'mafia' && p.id !== receiverId)
          .map((p) => p.id)
      : [];

  const investigationResults =
    selfPlayer.role === 'police'
      ? state.events
          .filter(
            (e) =>
              e.type === 'night-action' &&
              e.actorId === receiverId &&
              e.data?.actionType === 'police-investigate'
          )
          .map((e) => {
            const target = e.targetId ? state.players.get(e.targetId) : undefined;
            return {
              targetId: e.targetId || '',
              targetName: target?.nickname || 'Unknown',
              faction: (e.data?.faction as Faction) || target?.faction || 'town',
              round: e.round,
            };
          })
      : [];

  let votingCandidates: string[] = [];
  if (state.phase === 'voting') {
    votingCandidates = Array.from(state.players.values())
      .filter((p) => p.alive)
      .map((p) => p.id);
  } else if (state.phase === 'revoting' && state.revoteCandidates) {
    votingCandidates = state.revoteCandidates.filter((id) => state.players.get(id)?.alive);
  }

  let morningAnnouncement: ActiveMatchSnapshotDTO['morningAnnouncement'];
  if (state.phase === 'morning' || state.phase === 'discussion') {
    const nightEvents = state.events.filter(
      (e) => e.round === state.round && e.phase === 'night' && e.public
    );
    const eliminatedIds = state.eliminatedPlayers.filter((id) =>
      state.events.some(
        (e) => e.targetId === id && e.type === 'player-died' && e.round === state.round
      )
    );
    const eliminated: MorningEliminationDTO[] = eliminatedIds
      .map((id) => {
        const gp = state.players.get(id);
        if (!gp) return null;
        return {
          playerId: gp.id,
          nickname: gp.nickname,
          avatar: gp.avatar ?? 'detective',
          initials: gp.initials ?? gp.nickname.slice(0, 2).toUpperCase(),
          ...(revealOnDeath ? { role: gp.role, faction: gp.faction } : {}),
        };
      })
      .filter((x): x is MorningEliminationDTO => x !== null);

    morningAnnouncement = {
      round: state.round,
      eliminated,
      events: nightEvents,
    };
  }

  let latestElimination: ActiveMatchSnapshotDTO['latestElimination'];
  const elimEvent = [...state.events]
    .reverse()
    .find((e) => e.type === 'player-eliminated' && e.round === state.round);
  if (elimEvent?.targetId) {
    const gp = state.players.get(elimEvent.targetId);
    if (gp) {
      latestElimination = {
        playerId: gp.id,
        nickname: gp.nickname,
        avatar: gp.avatar ?? 'detective',
        initials: gp.initials ?? gp.nickname.slice(0, 2).toUpperCase(),
        ...(revealOnDeath ? { role: gp.role, faction: gp.faction } : {}),
        votes: typeof elimEvent.data?.votes === 'number' ? elimEvent.data.votes : 0,
        round: state.round,
      };
    }
  }

  const defaultVoicePermissions: VoicePermissions = {
    ...(room.settings.voicePermissions || {}),
    lobby: 'public',
    roleReveal: 'restricted',
    night: (selfPlayer.alive && selfPlayer.faction === 'mafia' ? 'mafia-only' : 'restricted') as 'mafia-only',
    morning: 'moderator',
    discussion: (selfPlayer.alive ? 'living-public' : 'restricted') as 'living-public',
    voting: 'configured',
    spectator: 'separate',
    results: 'public',
  };

  return {
    matchId: match.matchId,
    roomId: room.id,
    revision: (room.revision ?? 1) * 100 + state.round * 10 + state.events.length,
    phase: state.phase,
    round: state.round,
    phaseStartedAt: serverState.roundStartTimes?.[state.round - 1] || Date.now(),
    phaseEndsAt: state.phaseEndsAt,
    players,
    self: {
      playerId: selfPlayer.id,
      role: selfPlayer.role,
      faction: selfPlayer.faction,
      alive: selfPlayer.alive,
      voteWeight: selfPlayer.voteWeight || 1,
      availableActions,
      validTargets,
      submittedNightAction: state.nightActions.get(receiverId) || null,
      submittedVoteTarget: submittedVote?.targetId ?? null,
      voteLocked: Boolean(submittedVote?.locked),
      mafiaTeammateIds,
      investigationResults,
    },
    votingCandidates,
    revoteActive: state.phase === 'revoting',
    morningAnnouncement,
    latestElimination,
    voicePermissions: defaultVoicePermissions,
  };
}

export function emitMatchSnapshotToPlayer(
  matchId: string,
  io: SocketIOServer,
  playerId: string
): void {
  const match = matchManager.getMatch(matchId);
  if (!match) return;
  const room = roomManager.getRoom(match.roomId);
  if (!room) return;
  const roomPlayer = room.players.get(playerId);
  const playerSocket = roomPlayer?.socketId ? io.sockets.sockets.get(roomPlayer.socketId) : undefined;
  if (!playerSocket) return;

  const snapshot = buildActiveMatchSnapshot(match, room, playerId);
  if (snapshot) {
    playerSocket.emit('game:state-sync', { snapshot });
  }
}

export function emitMatchSnapshotToAll(matchId: string, io: SocketIOServer): void {
  const match = matchManager.getMatch(matchId);
  if (!match) return;
  const room = roomManager.getRoom(match.roomId);
  if (!room) return;

  for (const playerId of match.gameState.players.keys()) {
    emitMatchSnapshotToPlayer(matchId, io, playerId);
  }
}