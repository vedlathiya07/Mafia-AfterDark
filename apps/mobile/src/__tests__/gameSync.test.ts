/**
 * Mobile Gameplay Sync, Localization & Voice State Tests
 */

jest.mock('react-native', () => ({
  NativeModules: {
    TtsModule: { speak: jest.fn().mockResolvedValue(true), stop: jest.fn() },
    AudioModule: {
      requestAudioFocus: jest.fn().mockResolvedValue(true),
      abandonAudioFocus: jest.fn(),
      playTone: jest.fn().mockResolvedValue(true),
      stopMusic: jest.fn(),
    },
  },
  Platform: { OS: 'android', Version: 34 },
  PermissionsAndroid: {
    PERMISSIONS: { RECORD_AUDIO: 'android.permission.RECORD_AUDIO' },
    RESULTS: { GRANTED: 'granted' },
    request: jest.fn().mockResolvedValue('granted'),
  },
}));

jest.mock('react-native-mmkv', () => {
  const stores = new Map<string, Map<string, string>>();
  return {
    MMKV: jest.fn().mockImplementation(({ id }: { id: string }) => {
      if (!stores.has(id)) stores.set(id, new Map());
      const map = stores.get(id)!;
      return {
        getString: (k: string) => map.get(k),
        set: (k: string, v: string) => map.set(k, v),
        delete: (k: string) => map.delete(k),
        clearAll: () => map.clear(),
      };
    }),
  };
});

jest.mock('react-native-haptic-feedback', () => ({
  trigger: jest.fn(),
}));

jest.mock('react-native-webrtc', () => ({
  mediaDevices: {
    getUserMedia: jest.fn().mockResolvedValue({
      id: 'mock-stream',
      getAudioTracks: () => [{ enabled: false, stop: jest.fn() }],
      getTracks: () => [{ kind: 'audio', enabled: false, stop: jest.fn() }],
    }),
  },
  RTCPeerConnection: jest.fn(),
  RTCSessionDescription: jest.fn(),
  RTCIceCandidate: jest.fn(),
  MediaStream: jest.fn(),
  MediaStreamTrack: jest.fn(),
  registerGlobals: jest.fn(),
}));

import { socketService } from '../services/socketService';
import { initGameSync, teardownGameSync } from '../services/gameSync';
import { voiceService } from '../services/voiceService';
import { useGameStore } from '../store/gameStore';
import { initLocalization, changeAppLanguage, i18n } from '../localization';
import { PublicRoomDTO, PublicPlayerDTO } from '@mafia-after-dark/shared';

describe('Mobile Gameplay State Synchronization', () => {
  beforeEach(() => {
    useGameStore.getState().resetAll();
    initGameSync();
  });

  afterEach(() => {
    teardownGameSync();
  });

  it('synchronizes room creation, phase changes, private role reveal, voting, and rematch reset', () => {
    const mockRoom: PublicRoomDTO = {
      id: 'room-1',
      code: 'ABC123',
      hostId: 'p1',
      state: 'lobby',
      createdAt: Date.now(),
      settings: {
        gameMode: 'classic',
        playerCount: 6,
        maxPlayers: 12,
        nightDuration: 45,
        discussionDuration: 120,
        votingDuration: 45,
        revoteDuration: 30,
        roleReveal: 'all',
        spectatorLevel: 'limited',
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
      },
      players: [
        {
          id: 'p1',
          socketId: 's1',
          nickname: 'Host',
          initials: 'HO',
          isHost: true,
          isReady: true,
          isConnected: true,
          joinedAt: Date.now(),
          alive: true,
          isMuted: true,
          isSpeaking: false,
          spectatorInfo: 'limited',
        },
      ],
    };

    const mockPlayer: PublicPlayerDTO = {
      id: 'p1',
      socketId: 's1',
      nickname: 'Host',
      initials: 'HO',
      isHost: true,
      isReady: true,
      isConnected: true,
      joinedAt: Date.now(),
      alive: true,
      isMuted: true,
      isSpeaking: false,
      spectatorInfo: 'limited',
    };

    // Room created
    socketService.emit('room:created', { room: mockRoom, player: mockPlayer });
    expect(useGameStore.getState().roomCode).toBe('ABC123');
    expect(useGameStore.getState().isHost).toBe(true);
    expect(useGameStore.getState().microphoneMuted).toBe(true);

    // Role reveal
    socketService.emit('game:role-reveal', { role: 'police', faction: 'town' });
    expect(useGameStore.getState().myRole).toBe('police');
    expect(useGameStore.getState().myFaction).toBe('town');
    expect(useGameStore.getState().showRoleReveal).toBe(true);

    // Phase change
    const endsAt = Date.now() + 45000;
    socketService.emit('game:phase-changed', { phase: 'night', round: 1, phaseEndsAt: endsAt });
    expect(useGameStore.getState().currentPhase).toBe('night');
    expect(useGameStore.getState().phaseEndsAt).toBe(endsAt);

    // Voting start
    socketService.emit('game:voting-start', { candidates: ['p1', 'p2'], timeRemaining: 45, revote: false });
    expect(useGameStore.getState().votingCandidates).toEqual(['p1', 'p2']);
    expect(useGameStore.getState().revoteActive).toBe(false);

    // Rematch resets game state back to lobby
    socketService.emit('game:rematch', { room: mockRoom });
    expect(useGameStore.getState().currentPhase).toBe('lobby');
    expect(useGameStore.getState().myRole).toBeNull();
    expect(useGameStore.getState().votingCandidates).toEqual([]);
  });

  it('supports EN, HI, and GU localization switching', async () => {
    initLocalization('en');
    expect(i18n.t('home.createRoom')).toBe('Create Room');

    await changeAppLanguage('hi');
    expect(i18n.t('home.createRoom')).toBe('कमरा बनाएं');

    await changeAppLanguage('gu');
    expect(i18n.t('home.createRoom')).toBe('રૂમ બનાવો');
  });

  it('enforces phase-specific voice permissions at the media track level', () => {
    const mockTrack = { enabled: true };
    (voiceService as any).localStream = {
      getAudioTracks: () => [mockTrack],
      getTracks: () => [mockTrack],
    };
    voiceService.setMuted(false);

    // Town player cannot transmit during night
    const townAllowed = voiceService.enforceMediaPermissions('night', { alive: true, faction: 'town' });
    expect(townAllowed).toBe(false);
    expect(mockTrack.enabled).toBe(false);

    // Alive Mafia player can transmit during night when unmuted
    const mafiaAllowed = voiceService.enforceMediaPermissions('night', { alive: true, faction: 'mafia' });
    expect(mafiaAllowed).toBe(true);
    expect(mockTrack.enabled).toBe(true);

    // Muted Mafia player still has audio track disabled
    voiceService.setMuted(true);
    expect(mockTrack.enabled).toBe(false);
  });
});
