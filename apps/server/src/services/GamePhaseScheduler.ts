/**
 * Mafia: After Dark - Game Phase Scheduler
 * Server-authoritative phase timing with automatic transitions
 */

import { GamePhase, GameState, RoomSettings } from '@mafia-after-dark/shared';
import { MatchManager, MatchState } from '../managers/MatchManager';
import { roomManager } from '../managers/RoomManager';
import { getNextPhase, getPhaseDuration, resolveNightActions, resolveVotes, evaluateWinConditions } from '@mafia-after-dark/game-engine';
import { logger } from './logger';

/**
 * Timer dependencies for deterministic testing
 */
export interface TimerDependencies {
  setTimeout: (callback: () => void, delay: number) => TimerHandle;
  clearTimeout: (handle: TimerHandle) => void;
  now: () => number;
}

export type TimerHandle = ReturnType<typeof setTimeout>;

export const defaultTimerDeps: TimerDependencies = {
  setTimeout: (cb, delay) => setTimeout(cb, delay),
  clearTimeout: (handle) => clearTimeout(handle),
  now: () => Date.now(),
};

/**
 * Scheduler state per match
 */
interface ScheduledMatch {
  matchId: string;
  roomId: string;
  currentPhase: GamePhase;
  round: number;
  phaseDeadline: number;
  timerHandle: TimerHandle | null;
  transitionInProgress: boolean;
  timerGeneration: number; // Incremented on each new timer to detect stale callbacks
}

/**
 * Phase transition callback
 */
export type PhaseTransitionCallback = (
  matchId: string,
  nextPhase: GamePhase,
  duration: number,
  actionsRequired: string[]
) => void | Promise<void>;

/**
 * Match end callback
 */
export type MatchEndCallback = (
  matchId: string,
  reason: string,
  winningFaction?: string,
  personalVictories?: Array<{ playerId: string; condition: string }>,
  draw?: boolean
) => void | Promise<void>;

/**
 * GamePhaseScheduler - Single authoritative timer per match
 */
export class GamePhaseScheduler {
  private scheduledMatches: Map<string, ScheduledMatch> = new Map();
  private timerDeps: TimerDependencies;
  private onPhaseTransition: PhaseTransitionCallback;
  private onMatchEnd: MatchEndCallback;
  private matchManager: MatchManager;
  private shuttingDown = false;

  constructor(
    matchManager: MatchManager,
    onPhaseTransition: PhaseTransitionCallback,
    onMatchEnd: MatchEndCallback,
    timerDeps: TimerDependencies = defaultTimerDeps
  ) {
    this.matchManager = matchManager;
    this.onPhaseTransition = onPhaseTransition;
    this.onMatchEnd = onMatchEnd;
    this.timerDeps = timerDeps;
  }

  /**
   * Get current round for a match
   */
  getRound(matchId: string): number {
    const match = this.matchManager.getMatch(matchId);
    return match?.round ?? 1;
  }

  /**
   * Start or restart the phase timer for a match
   */
  schedulePhase(matchId: string, phase: GamePhase, round: number, deadline: number): void {
    if (this.shuttingDown) return;

    const existing = this.scheduledMatches.get(matchId);
    if (existing) {
      // Cancel existing timer
      if (existing.timerHandle) {
        this.timerDeps.clearTimeout(existing.timerHandle);
      }
      // Increment generation to invalidate any pending callbacks
      existing.timerGeneration++;
    }

    const timerGeneration = existing ? existing.timerGeneration : 0;
    const delay = Math.max(0, deadline - this.timerDeps.now());

    const timerHandle = this.timerDeps.setTimeout(() => {
      this.handlePhaseTimeout(matchId, timerGeneration);
    }, delay);

    const scheduled: ScheduledMatch = {
      matchId,
      roomId: '',
      currentPhase: phase,
      round,
      phaseDeadline: deadline,
      timerHandle,
      transitionInProgress: false,
      timerGeneration,
    };

    // Get roomId from matchManager
    const match = this.matchManager.getMatch(matchId);
    if (match) {
      scheduled.roomId = match.roomId;
    }

    this.scheduledMatches.set(matchId, scheduled);

    logger.debug('Phase scheduled', {
      matchId,
      phase,
      round,
      deadline,
      delay,
      timerGeneration,
    });
  }

  /**
   * Handle phase timeout - called when timer fires
   */
  private async handlePhaseTimeout(matchId: string, expectedGeneration: number): Promise<void> {
    const scheduled = this.scheduledMatches.get(matchId);
    if (!scheduled) {
      logger.warn('Phase timeout for unknown match', { matchId });
      return;
    }

    // Protection against stale timer callbacks
    if (scheduled.timerGeneration !== expectedGeneration) {
      logger.debug('Stale timer callback ignored', { matchId, expectedGeneration, currentGeneration: scheduled.timerGeneration });
      return;
    }

    // Protection against duplicate transitions
    if (scheduled.transitionInProgress) {
      logger.warn('Duplicate phase transition prevented', { matchId, phase: scheduled.currentPhase });
      return;
    }

    scheduled.transitionInProgress = true;

    try {
      await this.executePhaseTransition(matchId, scheduled);
    } catch (error) {
      logger.error('Phase transition failed', { matchId, error: String(error) });
      scheduled.transitionInProgress = false;
    }
  }

  /**
   * Execute the actual phase transition logic
   * Resolution happens BEFORE calculating the next phase to ensure outcomes affect transitions
   */
  private async executePhaseTransition(matchId: string, scheduled: ScheduledMatch): Promise<void> {
    const match = this.matchManager.getMatch(matchId);
    if (!match) {
      logger.warn('Match not found during phase transition', { matchId });
      this.unschedulePhase(matchId);
      return;
    }

    const currentPhase = scheduled.currentPhase;
    const state = match.gameState;
    const settings = match.settings;

    // FIRST: Resolve current phase actions - this must happen before determining next phase
    await this.resolvePhaseActions(currentPhase, match, state);

    // SECOND: Calculate next phase based on RESOLVED state
    const nextPhase = getNextPhase(currentPhase, state);
    const duration = getPhaseDuration(nextPhase, settings) * 1000; // Convert to ms
    const deadline = this.timerDeps.now() + duration;

    // Determine actions required for the next phase
    const actionsRequired = this.getActionsRequiredForPhase(nextPhase, state);

    logger.info('Phase transition', {
      matchId,
      from: currentPhase,
      to: nextPhase,
      round: scheduled.round,
      duration,
      actionsRequired: actionsRequired.length,
    });

    // Update match state
    match.currentPhase = nextPhase;
    match.gameState.phase = nextPhase;
    match.gameState.phaseEndsAt = deadline;
    match.phaseDeadline = deadline;

    // Handle round increment on SUBSEQUENT night phase entry only
    // First night (after role-reveal) remains round 1; subsequent nights increment
    let newRound = scheduled.round;
    if (nextPhase === 'night') {
      // Only increment round if we're not coming from role-reveal (first night)
      if (currentPhase !== 'role-reveal') {
        newRound = scheduled.round + 1;
      }
      match.round = newRound;
      match.gameState.round = newRound;
      // Use proper ServerGameState type
      const serverState = match.gameState as import('../types').ServerGameState;
      if (serverState.roundStartTimes) {
        serverState.roundStartTimes.push(this.timerDeps.now());
      }
    }

    // Clear previous phase data AFTER resolution
    this.clearPhaseData(currentPhase, match.gameState);

    // Emit phase change event
    this.matchManager.emit('phase:changed', matchId, nextPhase);

    // Evaluate win conditions after resolution and phase update
    const winResult = evaluateWinConditions(match.gameState);

    // Persist personal victories to authoritative game state after EVERY evaluation
    // This ensures during-game victories (Jester, Executioner) are preserved across rounds
    if (winResult.personalVictories.length > 0) {
      match.gameState.personalVictories = winResult.personalVictories.map(pv => ({
        playerId: pv.playerId,
        roleId: match.gameState.players.get(pv.playerId)?.role || 'citizen',
        condition: pv.condition as any,
        achieved: true,
      }));
    }

    if (winResult.gameOver && nextPhase !== 'results') {
      // Game ended - transition directly to results
      await this.endMatch(matchId, winResult.winningFaction, winResult.personalVictories, winResult.draw, winResult.reason);
      return;
    }

    if (nextPhase !== 'results') {
      this.schedulePhase(matchId, nextPhase, newRound, deadline);
    }

    // Notify callback
    try {
      await this.onPhaseTransition(matchId, nextPhase, duration, actionsRequired);
    } catch (error) {
      logger.error('Phase transition callback failed', { matchId, error: String(error) });
    }

    scheduled.currentPhase = nextPhase;
    scheduled.round = newRound;
    scheduled.phaseDeadline = deadline;
    scheduled.transitionInProgress = false;
  }

  /**
   * Resolve actions for the phase that just ended
   */
  private async resolvePhaseActions(
    phase: GamePhase,
    match: MatchState,
    state: GameState
  ): Promise<void> {
    switch (phase) {
      case 'night': {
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
              timestamp: this.timerDeps.now(),
              targetId: voteResult.eliminatedId,
              data: { role: eliminatedPlayer.role, faction: eliminatedPlayer.faction, votes: voteResult.votes.get(voteResult.eliminatedId) },
              public: true,
            });
          }
        }
        // Store tied candidates for revote phase
        if (phase === 'voting' && voteResult.revote && voteResult.tiedCandidates.length > 0) {
          state.revoteCandidates = [...voteResult.tiedCandidates];
        }
        // Clear revoteCandidates after revote phase completes
        if (phase === 'revoting') {
          state.revoteCandidates = undefined;
        }
        break;
      }

      case 'win-evaluation': {
        // Win evaluation happens in executePhaseTransition
        break;
      }
    }
  }

  /**
   * Get player IDs who need to act in the given phase
   */
  private getActionsRequiredForPhase(phase: GamePhase, state: GameState): string[] {
    const alivePlayers = Array.from(state.players.values()).filter(p => p.alive);

    switch (phase) {
      case 'night':
        return alivePlayers
          .filter(p => this.hasNightAction(p.role))
          .map(p => p.id);

      case 'voting':
      case 'revoting':
        return alivePlayers.map(p => p.id);

      default:
        return [];
    }
  }

  private hasNightAction(roleId: string): boolean {
    const nightRoles = [
      'mafia', 'assassin', 'vigilante', 'doctor',
      'police', 'spy', 'survivor'
    ];
    // Mayor reveals during DAY phase, not night
    return nightRoles.includes(roleId);
  }

  /**
   * Clear data from the previous phase
   */
  private clearPhaseData(phase: GamePhase, state: GameState): void {
    switch (phase) {
      case 'night':
        state.nightActions.clear();
        if ('nightActionsSubmitted' in state) {
          (state as any).nightActionsSubmitted.clear();
        }
        break;
      case 'voting':
      case 'revoting':
        state.votes.clear();
        if ('votesSubmitted' in state) {
          (state as any).votesSubmitted.clear();
        }
        break;
    }
  }

  /**
   * End the match and cleanup
   */
  private async endMatch(
    matchId: string,
    winningFaction?: string,
    personalVictories?: Array<{ playerId: string; condition: string }>,
    draw = false,
    reason = 'Game ended'
  ): Promise<void> {
    this.unschedulePhase(matchId);

    const match = this.matchManager.getMatch(matchId);
    if (match) {
      match.gameState.phase = 'results';
      match.gameState.winningFaction = winningFaction as any;
      if (personalVictories) {
        match.gameState.personalVictories = personalVictories.map(pv => ({
          playerId: pv.playerId,
          roleId: match.gameState.players.get(pv.playerId)?.role || 'citizen',
          condition: pv.condition as any,
          achieved: true,
        }));
      }
      match.gameState.events.push({
        id: `game-end-${matchId}`,
        type: 'game-end',
        round: match.round,
        phase: 'results',
        timestamp: this.timerDeps.now(),
        data: { winningFaction, personalVictories, draw, reason },
        public: true,
      });
    }

    try {
      await this.onMatchEnd(matchId, reason, winningFaction, personalVictories, draw);
    } catch (error) {
      logger.error('Match end callback failed', { matchId, error: String(error) });
    }

    logger.info('Match ended', { matchId, winningFaction, draw, reason });
  }

  /**
   * Cancel the phase timer for a match
   */
  unschedulePhase(matchId: string): void {
    const scheduled = this.scheduledMatches.get(matchId);
    if (scheduled) {
      if (scheduled.timerHandle) {
        this.timerDeps.clearTimeout(scheduled.timerHandle);
      }
      this.scheduledMatches.delete(matchId);
      logger.debug('Phase unscheduled', { matchId });
    }
  }

  /**
   * Get scheduled match info
   */
  getScheduledMatch(matchId: string): ScheduledMatch | undefined {
    return this.scheduledMatches.get(matchId);
  }

  /**
   * Reschedule with new deadline (e.g., after host action)
   */
  reschedulePhase(matchId: string, newDeadline: number): void {
    const scheduled = this.scheduledMatches.get(matchId);
    if (!scheduled) return;

    const delay = Math.max(0, newDeadline - this.timerDeps.now());
    if (scheduled.timerHandle) {
      this.timerDeps.clearTimeout(scheduled.timerHandle);
    }

    scheduled.timerGeneration++;
    scheduled.timerHandle = this.timerDeps.setTimeout(() => {
      this.handlePhaseTimeout(matchId, scheduled.timerGeneration);
    }, delay);
    scheduled.phaseDeadline = newDeadline;

    // Update match state
    const match = this.matchManager.getMatch(matchId);
    if (match) {
      match.phaseDeadline = newDeadline;
      match.gameState.phaseEndsAt = newDeadline;
    }

    logger.debug('Phase rescheduled', { matchId, newDeadline, delay, generation: scheduled.timerGeneration });
  }

  /**
   * Cleanup when a room is deleted
   */
  cleanupRoom(roomId: string): void {
    const match = this.matchManager.getMatchByRoomId(roomId);
    if (match) {
      this.unschedulePhase(match.matchId);
    }
  }

  /**
   * Cleanup all matches on shutdown
   */
  shutdown(): void {
    this.shuttingDown = true;

    for (const [matchId, scheduled] of this.scheduledMatches) {
      if (scheduled.timerHandle) {
        this.timerDeps.clearTimeout(scheduled.timerHandle);
      }
    }

    this.scheduledMatches.clear();
    logger.info('GamePhaseScheduler shutdown complete');
  }

  /**
   * Get count of active scheduled matches
   */
  getScheduledCount(): number {
    return this.scheduledMatches.size;
  }
}