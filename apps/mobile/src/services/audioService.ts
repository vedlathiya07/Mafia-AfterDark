/**
 * Mafia: After Dark - Audio Service
 * Sound effects (SoundPool), looping noir music/ambience (MediaPlayer),
 * separate volume channels, ducking, and Android audio focus management.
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

const SFX_RESOURCE_MAP: Record<string, string> = {
  app_open: 'sfx_app_open',
  button_press: 'sfx_button_press',
  button_release: 'sfx_button_press',
  select: 'sfx_select',
  toggle: 'sfx_toggle',
  notification: 'sfx_player_join',
  error: 'sfx_elimination',
  success: 'sfx_achievement',
  copy: 'sfx_select',
  phase_night: 'sfx_match_start',
  phase_dawn: 'sfx_phase_morning',
  phase_morning: 'sfx_phase_morning',
  phase_discussion: 'sfx_phase_morning',
  phase_voting: 'sfx_vote_confirm',
  phase_elimination: 'sfx_elimination',
  role_reveal: 'sfx_role_reveal',
  target_select: 'sfx_select',
  action_confirm: 'sfx_vote_confirm',
  vote_cast: 'sfx_vote_confirm',
  elimination: 'sfx_elimination',
  player_join: 'sfx_player_join',
  player_leave: 'sfx_player_leave',
  achievement_unlock: 'sfx_achievement',
  countdown_warning: 'sfx_vote_tick',
  countdown_critical: 'sfx_vote_tick',
  countdown_end: 'sfx_vote_confirm',
  music_victory_town: 'sfx_win_town',
  music_victory_mafia: 'sfx_win_mafia',
  music_victory_assassin: 'sfx_win_assassin',
  music_draw: 'sfx_draw',
  rematch: 'sfx_rematch',
};

const MUSIC_RESOURCE_MAP: Record<string, string> = {
  music_home: 'music_home',
  music_lobby: 'ambience_lobby',
  music_role_reveal: 'music_role_reveal',
  music_day: 'music_morning',
  music_night: 'ambience_night',
  music_tension: 'music_voting',
  music_victory_town: 'sfx_win_town',
  music_victory_mafia: 'sfx_win_mafia',
  music_victory_assassin: 'sfx_win_assassin',
  music_draw: 'sfx_draw',
  ambience_lobby: 'ambience_lobby',
  ambience_night: 'ambience_night',
  ambience_dawn: 'music_morning',
  ambience_morning: 'music_morning',
  ambience_discussion: 'ambience_discussion',
};

class AudioService extends EventEmitter {
  private settings: AudioSettings;
  private loaded = false;

  constructor() {
    super();
    this.settings = { ...useProfileStore.getState().audioSettings };
    this.setMaxListeners(50);
  }

  async initialize(): Promise<void> {
    if (this.loaded) return;
    this.settings = { ...useProfileStore.getState().audioSettings };
    try {
      await NativeModules?.AudioModule?.requestAudioFocus?.();
      const uniqueSfx = Array.from(new Set(Object.values(SFX_RESOURCE_MAP)));
      await NativeModules?.AudioModule?.preloadSfx?.(uniqueSfx);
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
    const vol = Math.max(0, Math.min(1, this.settings.sfxVolume));
    if (vol <= 0) return;

    const resourceName = SFX_RESOURCE_MAP[key] || 'sfx_select';
    try {
      if (NativeModules?.AudioModule?.playSfx) {
        await NativeModules.AudioModule.playSfx(resourceName, vol);
      } else {
        await NativeModules?.AudioModule?.playTone?.(24, 60, Math.round(vol * 100));
      }
    } catch {
      // Ignore in test/non-native environments
    }
    this.emit('sfx-played', { key });
  }

  resolveMusicResource(key: string): string {
    return MUSIC_RESOURCE_MAP[key] || 'music_home';
  }

  getEffectiveMusicGain(sceneGain = 1.0): number {
    return Math.max(0, Math.min(1, this.settings.musicVolume * sceneGain));
  }

  async playMusic(key: string, sceneGain = 1.0): Promise<void> {
    await this.initialize();
    const vol = this.getEffectiveMusicGain(sceneGain);
    const resourceName = this.resolveMusicResource(key);
    const isOneShotResult =
      key === SOUND_KEYS.MUSIC_VICTORY_TOWN ||
      key === SOUND_KEYS.MUSIC_VICTORY_MAFIA ||
      key === SOUND_KEYS.MUSIC_VICTORY_ASSASSIN ||
      key === SOUND_KEYS.MUSIC_DRAW;
    try {
      await NativeModules?.AudioModule?.playMusic?.(resourceName, vol, !isOneShotResult);
    } catch {
      // Ignore in non-native environments
    }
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

  pauseMusic(): void {
    try {
      NativeModules?.AudioModule?.pauseMusic?.();
    } catch {
      // Ignore
    }
  }

  resumeMusic(): void {
    try {
      NativeModules?.AudioModule?.resumeMusic?.();
    } catch {
      // Ignore
    }
  }

  duckMusic(ducked: boolean): void {
    try {
      NativeModules?.AudioModule?.duckMusic?.(ducked);
    } catch {
      // Ignore
    }
  }

  async playAmbience(key: string): Promise<void> {
    await this.playMusic(key);
    this.emit('ambience-started', { key });
  }

  async stopAmbience(): Promise<void> {
    await this.stopMusic();
    this.emit('ambience-stopped');
  }

  async playNarration(key: string): Promise<void> {
    await this.initialize();
    // Pre-recorded narration assets are not bundled; throw so ModeratorService falls back to native TTS
    throw new Error(`No pre-recorded narration asset for ${key}`);
  }

  async setMusicVolume(volume: number): Promise<void> {
    const clamped = Math.max(0, Math.min(1, volume));
    this.settings.musicVolume = clamped;
    try {
      NativeModules?.AudioModule?.setMusicVolume?.(clamped);
    } catch {
      // Ignore
    }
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

  cleanup(): void {
    this.stopMusic();
    try {
      NativeModules?.AudioModule?.abandonAudioFocus?.();
    } catch {
      // Ignore
    }
  }
}

export const audioService = new AudioService();

export function useAudioService() {
  return audioService;
}

export const SOUND_KEYS = {
  APP_OPEN: 'app_open',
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
  REMATCH: 'rematch',
  MUSIC_HOME: 'music_home',
  MUSIC_LOBBY: 'music_lobby',
  MUSIC_ROLE_REVEAL: 'music_role_reveal',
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
