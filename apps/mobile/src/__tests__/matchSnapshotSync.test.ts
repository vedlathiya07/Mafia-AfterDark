/**
 * Regression Tests: Authoritative ActiveMatchSnapshotDTO Sync & Normalization
 */

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 34, select: (obj: any) => obj.android ?? obj.default },
  NativeModules: {},
}));

jest.mock('react-native-mmkv', () => ({
  MMKV: jest.fn().mockImplementation(() => ({
    getString: jest.fn(),
    set: jest.fn(),
    delete: jest.fn(),
    clearAll: jest.fn(),
  })),
}));

jest.mock('react-native-haptic-feedback', () => ({
  trigger: jest.fn(),
}));

import { ActiveMatchSnapshotDTO } from '@mafia-after-dark/shared';
import { useGameStore } from '../store/gameStore';

describe('ActiveMatchSnapshotDTO Store Hydration', () => {
  beforeEach(() => {
    useGameStore.getState().resetAll();
  });

  it('hydrates Map-based gameState, night actions, targets, and morning announcement from snapshot', () => {
    const snapshot: ActiveMatchSnapshotDTO = {
      matchId: 'match-1',
      roomId: 'room-1',
      revision: 120,
      phase: 'night',
      round: 1,
      phaseStartedAt: Date.now(),
      phaseEndsAt: Date.now() + 45000,
      players: [
        { id: 'p1', nickname: 'Host', avatar: 'detective', initials: 'HO', alive: true, isConnected: true, isHost: true, isMuted: true, isSpeaking: false },
        { id: 'p2', nickname: 'Aryan', avatar: 'phantom', initials: 'AR', alive: true, isConnected: true, isHost: false, isMuted: true, isSpeaking: false },
        { id: 'p3', nickname: 'Meet', avatar: 'guardian', initials: 'ME', alive: true, isConnected: true, isHost: false, isMuted: true, isSpeaking: false },
        { id: 'p4', nickname: 'Jay', avatar: 'watcher', initials: 'JA', alive: true, isConnected: true, isHost: false, isMuted: true, isSpeaking: false },
        { id: 'p5', nickname: 'Dev', avatar: 'ace', initials: 'DE', alive: false, isConnected: true, isHost: false, isMuted: true, isSpeaking: false },
      ],
      self: {
        playerId: 'p1',
        role: 'doctor',
        faction: 'town',
        alive: true,
        voteWeight: 1,
        availableActions: ['doctor-protect'],
        validTargets: ['p1', 'p2', 'p3', 'p4'],
        submittedNightAction: null,
        submittedVoteTarget: null,
        voteLocked: false,
        mafiaTeammateIds: [],
        investigationResults: [],
      },
      votingCandidates: [],
      revoteActive: false,
      morningAnnouncement: {
        round: 1,
        eliminated: [{ playerId: 'p5', nickname: 'Dev', avatar: 'ace', initials: 'DE' }],
        events: [],
      },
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
    };

    useGameStore.getState().applyMatchSnapshot(snapshot);
    const state = useGameStore.getState();

    expect(state.myRole).toBe('doctor');
    expect(state.availableNightActions).toEqual(['doctor-protect']);
    expect(state.validNightTargets).toEqual(['p1', 'p2', 'p3', 'p4']);
    expect(state.gameState?.players instanceof Map).toBe(true);
    expect(state.gameState?.players.size).toBe(5);
    expect(state.gameState?.players.get('p2')?.nickname).toBe('Aryan');
    expect(state.morningAnnouncement?.eliminated[0].nickname).toBe('Dev');
  });

  it('ignores stale snapshots with lower revision for the same match', () => {
    const base: ActiveMatchSnapshotDTO = {
      matchId: 'match-1',
      roomId: 'room-1',
      revision: 200,
      phase: 'discussion',
      round: 1,
      phaseStartedAt: Date.now(),
      phaseEndsAt: Date.now() + 60000,
      players: [
        { id: 'p1', nickname: 'Host', avatar: 'detective', initials: 'HO', alive: true, isConnected: true, isHost: true, isMuted: true, isSpeaking: false },
      ],
      self: {
        playerId: 'p1',
        role: 'doctor',
        faction: 'town',
        alive: true,
        voteWeight: 1,
        availableActions: [],
        validTargets: [],
        submittedNightAction: null,
        submittedVoteTarget: null,
        voteLocked: false,
        mafiaTeammateIds: [],
        investigationResults: [],
      },
      votingCandidates: [],
      revoteActive: false,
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
    };

    useGameStore.getState().applyMatchSnapshot(base);
    useGameStore.getState().applyMatchSnapshot({ ...base, revision: 150, phase: 'night' });

    expect(useGameStore.getState().currentPhase).toBe('discussion');
    expect(useGameStore.getState().matchSnapshot?.revision).toBe(200);
  });
});
