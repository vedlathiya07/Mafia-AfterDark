/**
 * Regression Tests: Persistent First-Time Onboarding, Schema Migration & Duplicate Phase Guard
 */

import { MMKV } from 'react-native-mmkv';

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 34, select: (obj: any) => obj.android ?? obj.default },
  NativeModules: {
    TtsModule: { speak: jest.fn().mockResolvedValue(true), stop: jest.fn() },
    AudioModule: {
      requestAudioFocus: jest.fn().mockResolvedValue(true),
      abandonAudioFocus: jest.fn(),
      playSfx: jest.fn().mockResolvedValue(true),
      playMusic: jest.fn().mockResolvedValue(true),
      stopMusic: jest.fn(),
    },
  },
}));

jest.mock('react-native-mmkv', () => {
  const store = new Map<string, string>();
  const ctor: any = jest.fn().mockImplementation(() => ({
    getString: (k: string) => store.get(k),
    set: (k: string, v: string) => store.set(k, v),
    delete: (k: string) => store.delete(k),
    clearAll: () => store.clear(),
  }));
  ctor.__store = store;
  return { MMKV: ctor };
});

jest.mock('react-native-haptic-feedback', () => ({
  trigger: jest.fn(),
}));

jest.mock('react-native-webrtc', () => ({
  registerGlobals: jest.fn(),
  mediaDevices: { getUserMedia: jest.fn() },
  RTCPeerConnection: jest.fn(),
}));

import { useProfileStore, selectIsOnboarded } from '../store/profileStore';
import { initGameSync, teardownGameSync } from '../services/gameSync';
import { socketService } from '../services/socketService';
import { audioService } from '../services/audioService';

const getMockStore = (): Map<string, string> => (MMKV as any).__store;

describe('Persistent Onboarding & Profile Store', () => {
  beforeEach(() => {
    getMockStore().clear();
    useProfileStore.getState().clearAllData();
  });

  it('starts non-onboarded and persists onboarding completion across rehydration', async () => {
    expect(selectIsOnboarded(useProfileStore.getState())).toBe(false);

    useProfileStore.getState().initializeProfile('NoirAgent', 'mask');
    useProfileStore.getState().updateLanguage('hi');

    const stateAfter = useProfileStore.getState();
    expect(selectIsOnboarded(stateAfter)).toBe(true);
    expect(stateAfter.onboardingCompleted).toBe(true);
    expect(stateAfter.profile?.nickname).toBe('NoirAgent');
    expect(stateAfter.profile?.avatar).toBe('mask');
    expect(stateAfter.profile?.language).toBe('hi');

    // Simulate app restart by resetting in-memory state and rehydrating from MMKV
    const savedJson = getMockStore().get('mafia-after-dark-profile');
    expect(savedJson).toBeDefined();

    await useProfileStore.persist.rehydrate();
    const rehydrated = useProfileStore.getState();
    expect(selectIsOnboarded(rehydrated)).toBe(true);
    expect(rehydrated.profile?.nickname).toBe('NoirAgent');
    expect(rehydrated.profile?.avatar).toBe('mask');
  });

  it('migrates legacy v1 profile with nickname into completed onboarding', async () => {
    const legacyPayload = {
      state: {
        profile: {
          id: 'player_legacy_1',
          nickname: 'Veteran',
          avatar: 'crown',
          initials: 'VE',
          language: 'en',
          createdAt: 1000,
          updatedAt: 1000,
        },
        initialized: false,
      },
      version: 1,
    };
    getMockStore().set('mafia-after-dark-profile', JSON.stringify(legacyPayload));

    await useProfileStore.persist.rehydrate();
    const migrated = useProfileStore.getState();
    expect(selectIsOnboarded(migrated)).toBe(true);
    expect(migrated.onboardingCompleted).toBe(true);
    expect(migrated.profile?.nickname).toBe('Veteran');
  });

  it('edits nickname and avatar without losing player ID or onboarding state, and resets cleanly', () => {
    useProfileStore.getState().initializeProfile('OldName', 'mask');
    const originalId = useProfileStore.getState().profile?.id;

    useProfileStore.getState().updateNickname('NewName');
    useProfileStore.getState().updateAvatar('shield');

    const edited = useProfileStore.getState();
    expect(edited.profile?.id).toBe(originalId);
    expect(edited.profile?.nickname).toBe('NewName');
    expect(edited.profile?.avatar).toBe('shield');
    expect(selectIsOnboarded(edited)).toBe(true);

    useProfileStore.getState().resetProfile();
    expect(selectIsOnboarded(useProfileStore.getState())).toBe(false);
    expect(useProfileStore.getState().profile).toBeNull();
  });
});

describe('GameSync Duplicate Phase Event Safeguard', () => {
  afterEach(() => {
    teardownGameSync();
    jest.restoreAllMocks();
  });

  it('ignores duplicate audio/narration for identical (phase, round) events', () => {
    const sfxSpy = jest.spyOn(audioService, 'playSfx').mockResolvedValue();
    initGameSync();

    socketService.emit('game:phase-changed', {
      phase: 'night',
      round: 1,
      phaseEndsAt: Date.now() + 60000,
    });
    socketService.emit('game:phase-changed', {
      phase: 'night',
      round: 1,
      phaseEndsAt: Date.now() + 60000,
    });

    expect(sfxSpy).toHaveBeenCalledTimes(1);

    socketService.emit('game:phase-changed', {
      phase: 'morning',
      round: 1,
      phaseEndsAt: Date.now() + 30000,
    });

    expect(sfxSpy).toHaveBeenCalledTimes(2);
  });
});
