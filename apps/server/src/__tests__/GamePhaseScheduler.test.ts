/**
 * GamePhaseScheduler Tests
 * Behavioral tests for phase transitions and round tracking
 */

import { GamePhaseScheduler, TimerDependencies, defaultTimerDeps } from '../services/GamePhaseScheduler';
import { MatchManager, MatchState } from '../managers/MatchManager';
import { roomManager } from '../managers/RoomManager';
import { sessionManager } from '../managers/SessionManager';
import { GamePhase, GameState, GamePlayer, RoleId, Faction, RoomSettings, GameMode } from '@mafia-after-dark/shared';
import { EventEmitter } from 'events';

/**
 * Test-specific timer dependencies extending TimerDependencies with test helpers
 */
interface TestTimerDependencies extends TimerDependencies {
  _advanceTime: (ms: number) => void;
  _getCurrentTime: () => number;
  _getPendingTimers: () => Array<[number, { callback: () => void; delay: number; fireTime: number }]>;
}

// Mock timer dependencies for deterministic testing
function createMockTimerDeps(): TestTimerDependencies {
  let currentTime = 1000000; // Fixed start time
  const timers = new Map<number, { callback: () => void; delay: number; fireTime: number }>();
  let timerIdCounter = 1;

  return {
    setTimeout: (callback: () => void, delay: number) => {
      const id = timerIdCounter++;
      const fireTime = currentTime + delay;
      timers.set(id, { callback, delay, fireTime });
      return id as unknown as ReturnType<typeof setTimeout>;
    },
    clearTimeout: (handle: ReturnType<typeof setTimeout>) => {
      timers.delete(handle as unknown as number);
    },
    now: () => currentTime,
    // Test helpers
    _advanceTime: (ms: number) => {
      currentTime += ms;
      // Fire any timers that should have fired
      for (const [id, timer] of timers) {
        if (timer.fireTime <= currentTime) {
          timer.callback();
          timers.delete(id);
        }
      }
    },
    _getCurrentTime: () => currentTime,
    _getPendingTimers: () => Array.from(timers.entries()),
  };
}

// Helper to create a minimal match state for testing
function createTestMatchState(matchId: string, roomId: string): MatchState {
  const now = 1000000;
  const settings: RoomSettings = {
    gameMode: 'classic' as GameMode,
    playerCount: 5,
    maxPlayers: 8,
    nightDuration: 60,
    discussionDuration: 120,
    votingDuration: 60,
    revoteDuration: 30,
    roleReveal: 'all',
    spectatorLevel: 'none',
    voicePermissions: {
      lobby: 'public',
      roleReveal: 'restricted',
      night: 'mafia-only',
      morning: 'moderator',
      discussion: 'living-public',
      voting: 'configured',
      spectator: 'separate',
      results: 'public',
    },
    customRoles: {},
    randomEvents: false,
    secretMissions: false,
  };

  const players = new Map<string, GamePlayer>();
  const roles: Array<{ id: string; role: RoleId; faction: Faction }> = [
    { id: 'player1', role: 'mafia', faction: 'mafia' },
    { id: 'player2', role: 'citizen', faction: 'town' },
    { id: 'player3', role: 'citizen', faction: 'town' },
    { id: 'player4', role: 'citizen', faction: 'town' },
    { id: 'player5', role: 'police', faction: 'town' },
  ];

  for (const { id, role, faction } of roles) {
    players.set(id, {
      id,
      nickname: `Player${id.slice(-1)}`,
      initials: id.slice(-1),
      role,
      faction,
      alive: true,
      voteWeight: 1,
      abilitiesUsed: {},
      isHost: id === 'player1',
      spectatorLevel: 'none',
    });
  }

  const gameState: GameState = {
    roomId,
    phase: 'role-reveal',
    round: 1,
    maxRounds: 8,
    phaseEndsAt: now + 30000,
    players,
    nightActions: new Map(),
    votes: new Map(),
    eliminatedPlayers: [],
    personalVictories: [],
    events: [],
    gameMode: 'classic' as GameMode,
  };

  return {
    matchId,
    roomId,
    hostId: 'player1',
    gameMode: 'classic',
    settings,
    gameState,
    startedAt: now,
    phaseDeadline: now + 30000,
    currentPhase: 'role-reveal',
    round: 1,
  };
}

describe('GamePhaseScheduler', () => {
  let mockTimerDeps: TestTimerDependencies;
  let matchManager: MatchManager;
  let phaseScheduler: GamePhaseScheduler;
  let phaseTransitionCalls: Array<{ matchId: string; nextPhase: GamePhase; duration: number; actionsRequired: string[] }>;
  let matchEndCalls: Array<{ matchId: string; reason: string }>;

  beforeAll(() => {
    // Ensure test environment is set
    process.env.NODE_ENV = 'test';
  });

  beforeEach(() => {
    mockTimerDeps = createMockTimerDeps();
    matchManager = new MatchManager();
    matchManager.clearMatchesForTest();
    phaseTransitionCalls = [];
    matchEndCalls = [];

    phaseScheduler = new GamePhaseScheduler(
      matchManager,
      (matchId, nextPhase, duration, actionsRequired) => {
        phaseTransitionCalls.push({ matchId, nextPhase, duration, actionsRequired });
      },
      (matchId, reason) => {
        matchEndCalls.push({ matchId, reason });
      },
      mockTimerDeps
    );
  });

  afterEach(() => {
    phaseScheduler.shutdown();
    matchManager.shutdown();
    matchManager.clearMatchesForTest();
    roomManager.stopCleanupInterval();
    sessionManager.stopCleanupInterval();
  });

  afterAll(() => {
    roomManager.shutdown();
    sessionManager.shutdown();
  });

  describe('role-reveal to night transition', () => {
    it('should keep round at 1 when transitioning from role-reveal to first night', async () => {
      const matchId = 'test-match-1';
      const roomId = 'test-room-1';
      const matchState = createTestMatchState(matchId, roomId);

      // Add match to matchManager using test helper
      matchManager.setMatchForTest(matchId, matchState);

      // Schedule role-reveal phase with a deadline
      const deadline = mockTimerDeps._getCurrentTime() + 30000;
      phaseScheduler.schedulePhase(matchId, 'role-reveal', 1, deadline);

      // Advance time to trigger the transition
      mockTimerDeps._advanceTime(30000);

      // Allow async callbacks to complete
      await new Promise(resolve => setImmediate(resolve));

      // Verify the phase transition occurred
      expect(phaseTransitionCalls).toHaveLength(1);
      expect(phaseTransitionCalls[0].nextPhase).toBe('night');
      expect(phaseTransitionCalls[0].matchId).toBe(matchId);

      // Verify the round is still 1 after transitioning to first night
      const updatedMatch = matchManager.getMatch(matchId);
      expect(updatedMatch).toBeDefined();
      expect(updatedMatch!.round).toBe(1);
      expect(updatedMatch!.gameState.round).toBe(1);

      // Verify the scheduled match also has round 1
      const scheduled = phaseScheduler.getScheduledMatch(matchId);
      expect(scheduled).toBeDefined();
      expect(scheduled!.round).toBe(1);
    });

    it('should increment round when transitioning to subsequent nights', async () => {
      const matchId = 'test-match-2';
      const roomId = 'test-room-2';
      const matchState = createTestMatchState(matchId, roomId);

      // Set up match as if we've completed round 1 (currently in day phases)
      matchState.round = 1;
      matchState.gameState.round = 1;
      matchState.gameState.phase = 'win-evaluation';
      matchState.currentPhase = 'win-evaluation';

      matchManager.setMatchForTest(matchId, matchState);

      // Schedule win-evaluation phase (which transitions to night for round 2)
      const deadline = mockTimerDeps._getCurrentTime() + 10000;
      phaseScheduler.schedulePhase(matchId, 'win-evaluation', 1, deadline);

      // Advance time to trigger the transition
      mockTimerDeps._advanceTime(10000);

      // Allow async callbacks to complete
      await new Promise(resolve => setImmediate(resolve));

      // Verify the phase transition occurred to night
      const nightTransition = phaseTransitionCalls.find(c => c.nextPhase === 'night');
      expect(nightTransition).toBeDefined();

      // Verify the round incremented to 2 for the second night
      const updatedMatch = matchManager.getMatch(matchId);
      expect(updatedMatch).toBeDefined();
      expect(updatedMatch!.round).toBe(2);
      expect(updatedMatch!.gameState.round).toBe(2);

      // Verify the scheduled match also has round 2
      const scheduled = phaseScheduler.getScheduledMatch(matchId);
      expect(scheduled).toBeDefined();
      expect(scheduled!.round).toBe(2);
    });
  });

  describe('timer dependency injection', () => {
    it('should use injected timer dependencies for scheduling', () => {
      const matchId = 'test-match-3';
      const roomId = 'test-room-3';
      const matchState = createTestMatchState(matchId, roomId);

      matchManager.setMatchForTest(matchId, matchState);

      const deadline = mockTimerDeps._getCurrentTime() + 5000;
      phaseScheduler.schedulePhase(matchId, 'role-reveal', 1, deadline);

      // Verify a timer was created in our mock
      const pendingTimers = mockTimerDeps._getPendingTimers();
      expect(pendingTimers.length).toBe(1);

      // Advance time but not enough to fire
      mockTimerDeps._advanceTime(1000);
      const stillPending = mockTimerDeps._getPendingTimers();
      expect(stillPending.length).toBe(1);

      // Advance time to fire
      mockTimerDeps._advanceTime(4000);
      const fired = mockTimerDeps._getPendingTimers();
      expect(fired.length).toBe(0);
    });

    it('should use injected now() for deadline calculations', () => {
      const matchId = 'test-match-4';
      const roomId = 'test-room-4';
      const matchState = createTestMatchState(matchId, roomId);

      matchManager.setMatchForTest(matchId, matchState);

      const initialTime = mockTimerDeps._getCurrentTime();
      const deadline = initialTime + 10000;
      phaseScheduler.schedulePhase(matchId, 'role-reveal', 1, deadline);

      // The timer should fire at the deadline based on injected now()
      mockTimerDeps._advanceTime(10000);
      const fired = mockTimerDeps._getPendingTimers();
      expect(fired.length).toBe(0);
    });
  });

  describe('timer cancellation and replacement', () => {
    it('should not advance match when a timer is cancelled and replaced', async () => {
      const matchId = 'test-match-5';
      const roomId = 'test-room-5';
      const matchState = createTestMatchState(matchId, roomId);

      matchManager.setMatchForTest(matchId, matchState);

      // Schedule initial phase with a deadline
      const deadline1 = mockTimerDeps._getCurrentTime() + 30000;
      phaseScheduler.schedulePhase(matchId, 'role-reveal', 1, deadline1);

      // Verify timer was created
      let pendingTimers = mockTimerDeps._getPendingTimers();
      expect(pendingTimers.length).toBe(1);
      const firstTimerId = pendingTimers[0][0];

      // Reschedule with a new deadline (simulates host extending phase)
      const deadline2 = mockTimerDeps._getCurrentTime() + 60000;
      phaseScheduler.reschedulePhase(matchId, deadline2);

      // Old timer should be cancelled, new timer created
      pendingTimers = mockTimerDeps._getPendingTimers();
      expect(pendingTimers.length).toBe(1);
      const secondTimerId = pendingTimers[0][0];
      expect(secondTimerId).not.toBe(firstTimerId);

      // Advance time past the original deadline but not the new one
      mockTimerDeps._advanceTime(30000);

      // Allow async callbacks to complete - the stale timer callback should be ignored
      await new Promise(resolve => setImmediate(resolve));

      // No phase transition should have occurred yet
      expect(phaseTransitionCalls).toHaveLength(0);

      // Advance time to the new deadline
      mockTimerDeps._advanceTime(30000);

      // Allow async callbacks to complete
      await new Promise(resolve => setImmediate(resolve));

      // Now the phase transition should occur
      expect(phaseTransitionCalls).toHaveLength(1);
      expect(phaseTransitionCalls[0].nextPhase).toBe('night');
      expect(phaseTransitionCalls[0].matchId).toBe(matchId);

      // Verify round is still 1
      const updatedMatch = matchManager.getMatch(matchId);
      expect(updatedMatch!.round).toBe(1);
    });
  });
});