/**
 * Mafia: After Dark - Audio Service
 * Sound effects, music, narration, and native Android audio focus management
 */

import { EventEmitter } from './SimpleEventEmitter';
import { NativeModules } from 'react-native';
import { useProfileStore } from '../store/profileStore';

type SoundCategory = 'music' | 'sfx' | 'moderator' | 'voice';

interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  moderatorVolume: number;
  voiceVolume: number;
}

const TONE_MAP: Record<string, { tone: number; durationMs: number }> = {
  button_press: { tone: 24, durationMs: 40 },
  select: { tone: 25, durationMs: 50 },
  toggle: { tone: 26, durationMs: 45 },
  notification: { tone: 27, durationMs: 120 },
  error: { tone: 28, durationMs: 180 },
  success: { tone: 24, durationMs: 120 },
  phase_night: { tone: 18, durationMs: 220 },
  phase_morning: { tone: 20, durationMs: 200 },
  phase_voting: { tone: 22, durationMs: 180 },
  elimination: { tone: 16, durationMs: 250 },
  role_reveal: { tone: 23, durationMs: 160 },
  player_join: { tone: 25, durationMs: 80 },
  player_leave: { tone: 21, durationMs: 80 },
};

class AudioService extends EventEmitter {
  private settings: AudioSettings;
  private loaded = false;
  private audioFocusListeners: (() => void)[] = [];

  constructor() {
    super();
    this.settings = useProfileStore.getState().audioSettings;
    this.setMaxListeners(50);
  }

  async initialize(): Promise<void> {
    if (this.loaded) return;
    try {
      await NativeModules?.AudioModule?.requestAudioFocus?.();
    } catch {
      // Ignore in test/non-native environments
    }
    this.loaded = true;
    this.emit('initialized');
  }

  async loadSounds(): Promise<void> {
    await this.initialize();
  }

  async playSfx(key: string): Promise<void> {
    await this.initialize();
    const vol = Math.round(this.settings.sfxVolume * 100);
    if (vol <= 0) return;

    const spec = TONE_MAP[key] || { tone: 24, durationMs: 60 };
    try {
      await NativeModules?.AudioModule?.playTone?.(spec.tone, spec.durationMs, vol);
    } catch {
      // Ignore in non-native environments
    }
    this.emit('sfx-played', { key });
  }

  async playMusic(key: string): Promise<void> {
    await this.initialize();
    this.emit('music-started', { key });
  }

  async stopMusic(): Promise<void> {
    try {
      NativeModules?.AudioModule?.stopMusic?.();
    } catch {
      // Ignore
    }
    this.emit('music-stopped');
  }

  async playAmbience(key: string): Promise<void> {
    await this.initialize();
    this.emit('ambience-started', { key });
  }

  async stopAmbience(): Promise<void> {
    this.emit('ambience-stopped');
  }

  async playNarration(key: string): Promise<void> {
    await this.initialize();
    // Pre-recorded narration assets are not bundled; throw so ModeratorService falls back to native TTS
    throw new Error(`No pre-recorded narration asset for ${key}`);
  }

  async setMusicVolume(volume: number): Promise<void> {
    this.settings.musicVolume = Math.max(0, Math.min(1, volume));
  }

  async setSfxVolume(volume: number): Promise<void> {
    this.settings.sfxVolume = Math.max(0, Math.min(1, volume));
  }

  async setNarrationVolume(volume: number): Promise<void> {
    this.settings.moderatorVolume = Math.max(0, Math.min(1, volume));
  }

  async setVoiceVolume(volume: number): Promise<void> {
    this.settings.voiceVolume = Math.max(0, Math.min(1, volume));
  }

  getVolume(category: SoundCategory): number {
    switch (category) {
      case 'music':
        return this.settings.musicVolume;
      case 'sfx':
        return this.settings.sfxVolume;
      case 'moderator':
        return this.settings.moderatorVolume;
      case 'voice':
        return this.settings.voiceVolume;
    }
  }

  onAudioFocusLost(listener: () => void): () => void {
    this.audioFocusListeners.push(listener);
    return () => {
      this.audioFocusListeners = this.audioFocusListeners.filter((l) => l !== listener);
    };
  }

  unloadAll(): void {
    try {
      NativeModules?.AudioModule?.stopMusic?.();
    } catch {
      // Ignore
    }
  }

  async destroy(): Promise<void> {
    this.unloadAll();
    try {
      NativeModules?.AudioModule?.abandonAudioFocus?.();
    } catch {
      // Ignore
    }
    this.removeAllListeners();
  }
}

export const audioService = new AudioService();

export function useAudioService() {
  return audioService;
}

export const SOUND_KEYS = {
  BUTTON_PRESS: 'button_press',
  BUTTON_RELEASE: 'button_release',
  SELECT: 'select',
  TOGGLE: 'toggle',
  NOTIFICATION: 'notification',
  ERROR: 'error',
  SUCCESS: 'success',
  COPY: 'copy',
  PHASE_NIGHT: 'phase_night',
  PHASE_DAWN: 'phase_dawn',
  PHASE_MORNING: 'phase_morning',
  PHASE_DISCUSSION: 'phase_discussion',
  PHASE_VOTING: 'phase_voting',
  PHASE_ELIMINATION: 'phase_elimination',
  ROLE_REVEAL: 'role_reveal',
  TARGET_SELECT: 'target_select',
  ACTION_CONFIRM: 'action_confirm',
  VOTE_CAST: 'vote_cast',
  ELIMINATION: 'elimination',
  PLAYER_JOIN: 'player_join',
  PLAYER_LEAVE: 'player_leave',
  ACHIEVEMENT_UNLOCK: 'achievement_unlock',
  COUNTDOWN_WARNING: 'countdown_warning',
  COUNTDOWN_CRITICAL: 'countdown_critical',
  COUNTDOWN_END: 'countdown_end',
  MUSIC_LOBBY: 'music_lobby',
  MUSIC_NIGHT: 'music_night',
  MUSIC_DAY: 'music_day',
  MUSIC_TENSION: 'music_tension',
  MUSIC_VICTORY_TOWN: 'music_victory_town',
  MUSIC_VICTORY_MAFIA: 'music_victory_mafia',
  MUSIC_VICTORY_ASSASSIN: 'music_victory_assassin',
  MUSIC_DRAW: 'music_draw',
  AMBIENCE_LOBBY: 'ambience_lobby',
  AMBIENCE_NIGHT: 'ambience_night',
  AMBIENCE_DAWN: 'ambience_dawn',
  AMBIENCE_MORNING: 'ambience_morning',
  AMBIENCE_DISCUSSION: 'ambience_discussion',
  MOD_GAME_START: 'mod_game_start',
  MOD_NIGHT_FALLS: 'mod_night_falls',
  MOD_MAFIA_WAKE: 'mod_mafia_wake',
  MOD_MAFIA_SLEEP: 'mod_mafia_sleep',
  MOD_DOCTOR_WAKE: 'mod_doctor_wake',
  MOD_DOCTOR_SLEEP: 'mod_doctor_sleep',
  MOD_POLICE_WAKE: 'mod_police_wake',
  MOD_POLICE_SLEEP: 'mod_police_sleep',
  MOD_MORNING: 'mod_morning',
  MOD_PLAYER_ELIMINATED: 'mod_player_eliminated',
  MOD_NO_ELIMINATION: 'mod_no_elimination',
  MOD_TOWN_WINS: 'mod_town_wins',
  MOD_MAFIA_WINS: 'mod_mafia_wins',
  MOD_ASSASSIN_WINS: 'mod_assassin_wins',
  MOD_DRAW: 'mod_draw',
} as const;
