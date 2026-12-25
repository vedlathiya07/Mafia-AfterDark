/**
 * Mafia: After Dark - v1.3.0 QA Regression Test Suite
 * Covers audio scene switching, home-in-match guard, lifecycle cleanup,
 * onboarding & language persistence, action/vote acknowledgement, and rematch reset.
 */

jest.mock('react-native', () => ({
  NativeModules: {
    AudioModule: {
      requestAudioFocus: jest.fn().mockResolvedValue(true),
      abandonAudioFocus: jest.fn(),
      preloadSfx: jest.fn().mockResolvedValue(true),
      playSfx: jest.fn().mockResolvedValue(true),
      playMusic: jest.fn().mockResolvedValue(true),
      stopMusic: jest.fn(),
      pauseMusic: jest.fn(),
      resumeMusic: jest.fn(),
      duckMusic: jest.fn(),
      setMusicVolume: jest.fn(),
      getAudioDiagnostics: jest.fn().mockResolvedValue({ currentTrack: 'ambience_night', isPlaying: true }),
    },
  },
  Platform: { OS: 'android', select: (o: any) => o.android ?? o.default },
}));

jest.mock('react-native-mmkv', () => {
  const store = new Map<string, string>();
  return {
    MMKV: jest.fn().mockImplementation(() => ({
      getString: (k: string) => store.get(k),
      set: (k: string, v: string) => store.set(k, v),
      delete: (k: string) => store.delete(k),
    })),
  };
});

import { NativeModules } from 'react-native';
import { audioSceneManager, resolveAudioScene } from '../services/audioSceneManager';
import { audioService } from '../services/audioService';
import { useProfileStore, selectIsOnboarded } from '../store/profileStore';
import { useGameStore } from '../store/gameStore';

describe('v1.3.0-qa Regression Suite', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    audioSceneManager.resetForTests();
    useProfileStore.getState().clearAllData();
    useGameStore.getState().resetGame();
  });

  it('maps every authoritative phase to a distinct audio scene without falling back to home music', async () => {
    expect(resolveAudioScene(false, 'home')).toBe('home');
    expect(resolveAudioScene(true, 'lobby')).toBe('lobby');
    expect(resolveAudioScene(true, 'role-reveal')).toBe('role-reveal');
    expect(resolveAudioScene(true, 'night')).toBe('night');
    expect(resolveAudioScene(true, 'morning')).toBe('morning');
    expect(resolveAudioScene(true, 'discussion')).toBe('discussion');
    expect(resolveAudioScene(true, 'voting')).toBe('voting');
    expect(resolveAudioScene(true, 'results', 'mafia')).toBe('results-mafia');

    await audioSceneManager.syncToAppState(true, 'night');
    expect(NativeModules.AudioModule.playMusic).toHaveBeenLastCalledWith('ambience_night', expect.any(Number), true);

    await audioSceneManager.syncToAppState(true, 'discussion');
    expect(NativeModules.AudioModule.playMusic).toHaveBeenLastCalledWith('ambience_discussion', expect.any(Number), true);

    await audioSceneManager.syncToAppState(true, 'voting');
    expect(NativeModules.AudioModule.playMusic).toHaveBeenLastCalledWith('music_voting', expect.any(Number), true);
  });

  it('prevents Home mount from restarting music_home while a match is active', async () => {
    await audioSceneManager.syncToAppState(true, 'night');
    const callsBefore = (NativeModules.AudioModule.playMusic as jest.Mock).mock.calls.length;

    const scene = await audioSceneManager.syncToAppState(true, 'home');
    expect(scene).toBe('night');
    expect((NativeModules.AudioModule.playMusic as jest.Mock).mock.calls.length).toBe(callsBefore);
  });

  it('cleans up audio on lifecycle teardown', () => {
    audioService.cleanup();
    expect(NativeModules.AudioModule.stopMusic).toHaveBeenCalled();
    expect(NativeModules.AudioModule.abandonAudioFocus).toHaveBeenCalled();
  });

  it('persists onboarding and language selection in profileStore', () => {
    expect(selectIsOnboarded(useProfileStore.getState())).toBe(false);
    useProfileStore.getState().initializeProfile('HostPlayer', 'phantom');
    useProfileStore.getState().updateLanguage('hi');
    const state = useProfileStore.getState();
    expect(selectIsOnboarded(state)).toBe(true);
    expect(state.profile?.language).toBe('hi');
  });

  it('tracks action acknowledgement, vote lock, and rematch reset in gameStore', () => {
    const gs = useGameStore.getState();
    gs.setActionSubmissionState('accepted', 'Action accepted');
    expect(useGameStore.getState().actionSubmissionState).toBe('accepted');

    gs.setVoteLocked(true);
    expect(useGameStore.getState().voteLocked).toBe(true);

    gs.resetGame();
    expect(useGameStore.getState().voteLocked).toBe(false);
    expect(useGameStore.getState().actionSubmissionState).toBe('idle');
  });
});
