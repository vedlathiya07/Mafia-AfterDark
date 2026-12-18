/**
 * Mafia: After Dark - Moderator Service
 * Text-to-speech narration for game phases and events
 */

import { EventEmitter } from './SimpleEventEmitter';
import { NativeModules } from 'react-native';
import { audioService, SOUND_KEYS } from './audioService';
import { useProfileStore } from '../store/profileStore';
import { GamePhase, RoleId, Faction } from '@mafia-after-dark/shared';

type Language = 'en' | 'hi' | 'gu';

interface NarrationConfig {
  language: Language;
  voice?: string;
  rate: number;
  pitch: number;
  volume: number;
}

const DEFAULT_CONFIG: NarrationConfig = {
  language: 'en',
  rate: 0.95,
  pitch: 1.0,
  volume: 0.9,
};

// Pre-recorded narration keys (would be bundled audio files)
const NARRATION_KEYS: Record<string, string> = {
  // Phase announcements
  'phase.night': 'mod_night_falls',
  'phase.dawn': 'mod_dawn',
  'phase.morning': 'mod_morning',
  'phase.discussion': 'mod_discussion_starts',
  'phase.voting': 'mod_voting_begins',
  'phase.revote': 'mod_revote',
  'phase.elimination': 'mod_elimination',

  // Role calls
  'role.mafia.wake': 'mod_mafia_wake',
  'role.mafia.sleep': 'mod_mafia_sleep',
  'role.doctor.wake': 'mod_doctor_wake',
  'role.doctor.sleep': 'mod_doctor_sleep',
  'role.police.wake': 'mod_police_wake',
  'role.police.sleep': 'mod_police_sleep',

  // Results
  'result.town': 'mod_town_wins',
  'result.mafia': 'mod_mafia_wins',
  'result.assassin': 'mod_assassin_wins',
  'result.draw': 'mod_draw',
  'result.no_elimination': 'mod_no_elimination',
  'result.player_eliminated': 'mod_player_eliminated',

  // Game start/end
  'game.start': 'mod_game_start',
  'game.end': 'mod_game_end',
};

class ModeratorService extends EventEmitter {
  private config: NarrationConfig = DEFAULT_CONFIG;
  private enabled = true;
  private queue: Array<{ key: string; params?: Record<string, string>; priority: number }> = [];
  private playing = false;
  private useTTS = false; // Fallback to TTS if audio files not available

  constructor() {
    super();
    this.setMaxListeners(50);
    this.loadSettings();
  }

  private loadSettings(): void {
    const state = useProfileStore.getState();
    this.config.language = state.profile?.language || 'en';
  }

  setLanguage(language: Language): void {
    this.config.language = language;
    this.emit('language-changed', { language });
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    this.emit('enabled-changed', { enabled });
  }

  setUseTTS(useTTS: boolean): void {
    this.useTTS = useTTS;
  }

  setVolume(volume: number): void {
    this.config.volume = Math.max(0, Math.min(1, volume));
  }

  // ============================================
  // NARRATION PLAYBACK
  // ============================================

  async announce(key: string, params?: Record<string, string>, priority: number = 0): Promise<void> {
    if (!this.enabled) return;

    this.queue.push({ key, params, priority });
    this.queue.sort((a, b) => b.priority - a.priority);
    this.processQueue();
  }

  private async processQueue(): Promise<void> {
    if (this.playing || this.queue.length === 0) return;

    this.playing = true;
    const item = this.queue.shift()!;

    try {
      await this.playNarration(item.key, item.params);
    } catch (error) {
      console.warn('Narration playback failed:', error);
    }

    this.playing = false;
    this.processQueue();
  }

  private async playNarration(key: string, params?: Record<string, string>): Promise<void> {
    const soundKey = NARRATION_KEYS[key];
    if (!soundKey) {
      console.warn(`No narration key for: ${key}`);
      return;
    }

    // Try pre-recorded audio first
    if (!this.useTTS) {
      try {
        await audioService.playNarration(soundKey);
        return;
      } catch {
        // Fall through to TTS
      }
    }

    // Fallback to TTS
    await this.speakText(this.getLocalizedText(key, params));
  }

  private getLocalizedText(key: string, params?: Record<string, string>): string {
    const texts = this.getNarrationTexts(this.config.language);
    let text = texts[key] || key;

    if (params) {
      for (const [placeholder, value] of Object.entries(params)) {
        text = text.replace(new RegExp(`{${placeholder}}`, 'g'), value);
      }
    }

    return text;
  }

  private getNarrationTexts(language: Language): Record<string, string> {
    const texts: Record<Language, Record<string, string>> = {
      en: {
        'phase.night': 'Night falls. The city sleeps.',
        'phase.dawn': 'Dawn approaches. The night ends.',
        'phase.morning': 'Morning breaks. The town awakens.',
        'phase.discussion': 'Discussion begins. Share your thoughts.',
        'phase.voting': 'Voting begins. Choose wisely.',
        'phase.revote': 'A tie! Revote between the tied candidates.',
        'phase.elimination': 'The verdict is in.',

        'role.mafia.wake': 'Mafia, wake up. Choose your target.',
        'role.mafia.sleep': 'Mafia, go to sleep.',
        'role.doctor.wake': 'Doctor, wake up. Choose a player to protect.',
        'role.doctor.sleep': 'Doctor, go to sleep.',
        'role.police.wake': 'Police, wake up. Choose a player to investigate.',
        'role.police.sleep': 'Police, go to sleep.',

        'result.town': 'The Town has won! Justice prevails.',
        'result.mafia': 'The Mafia has won! The city falls to darkness.',
        'result.assassin': 'The Assassin stands alone. Victory!',
        'result.draw': 'The game ends in a draw.',
        'result.no_elimination': 'No one was eliminated.',
        'result.player_eliminated': '{player} was eliminated. They were {role}.',

        'game.start': 'Welcome to Mafia: After Dark. Good luck.',
        'game.end': 'Thank you for playing.',

        'night.action.mafia': 'Mafia has selected {target}.',
        'night.action.doctor': 'Doctor has protected {target}.',
        'night.action.police': 'Police investigated {target}. {result}.',
        'night.action.vigilante': 'Vigilante shot {target}.',
        'night.action.assassin': 'Assassin struck {target}.',
      },
      hi: {
        'phase.night': 'रात हो गई। शहर सो गया।',
        'phase.dawn': 'सुबह होने वाली है। रात खत्म हुई।',
        'phase.morning': 'सुबह हो गई। शहर जाग गया।',
        'phase.discussion': 'चर्चा शुरू होती है। अपने विचार साझा करें।',
        'phase.voting': 'मतदान शुरू होता है। बुद्धिमानी से चुनें।',
        'phase.revote': 'बराबरी! टाई हुए उम्मीदवारों के बीच पुनर्मतदान।',
        'phase.elimination': 'फैसला आ गया है।',

        'role.mafia.wake': 'माफिया, जागो। अपना लक्ष्य चुनो।',
        'role.mafia.sleep': 'माफिया, सो जाओ।',
        'role.doctor.wake': 'डॉक्टर, जागो। बचाने के लिए खिलाड़ी चुनो।',
        'role.doctor.sleep': 'डॉक्टर, सो जाओ।',
        'role.police.wake': 'पुलिस, जागो। जांच के लिए खिलाड़ी चुनो।',
        'role.police.sleep': 'पुलिस, सो जाओ।',

        'result.town': 'शहर जीत गया! न्याय की जीत।',
        'result.mafia': 'माफिया जीत गया! शहर अंधेरे में डूब गया।',
        'result.assassin': 'हत्यारा अकेला खड़ा है। जीत!',
        'result.draw': 'खेल ड्रॉ में समाप्त हुआ।',
        'result.no_elimination': 'कोई बाहर नहीं हुआ।',
        'result.player_eliminated': '{player} बाहर हो गए। वे {role} थे।',

        'game.start': 'माफिया: आफ्टर डार्क में आपका स्वागत है। शुभकामनाएं।',
        'game.end': 'खेलने के लिए धन्यवाद।',

        'night.action.mafia': 'माफिया ने {target} को चुना।',
        'night.action.doctor': 'डॉक्टर ने {target} को बचाया।',
        'night.action.police': 'पुलिस ने {target} की जांच की। {result}।',
        'night.action.vigilante': 'सतर्क ने {target} को गोली मारी।',
        'night.action.assassin': 'हत्यारे ने {target} पर वार किया।',
      },
      gu: {
        'phase.night': 'રાત થઈ ગઈ। શહેર સૂત્યું।',
        'phase.dawn': 'સવાર થઈ રહ્યું છે। રાત સમાપ્ત થઈ।',
        'phase.morning': 'સવાર થઈ ગઈ। શહેર જાગ્યુ।',
        'phase.discussion': 'ચર્ચા શરૂ થાય છે. آپના વિચાર શેર કરો.',

        'role.mafia.wake': 'માફિયા, જાગો. તમારો લક્ષ્ય પસંદ કરો.',
        'role.mafia.sleep': 'માફિયા, સૂત જાઓ.',

        'result.town': 'શહેર જીત્યુ! ન્યાયની વિજય.',
        'result.mafia': 'માફિયા જીત્યુ! શહેર અંધકારમાં ડૂબી ગયો.',
        'result.draw': 'ખેલ ડ્રૉમાં સમાપ્ત થયું.',
        'game.start': 'માફિયા: આફ્ટર ડાર્કમાં آپનો સ્વાગત છે. શુભેચ્છા.',
      },
    };

    return texts[language] || texts.en;
  }

  // ============================================
  // TTS FALLBACK
  // ============================================

  private async speakText(text: string): Promise<void> {
    this.emit('tts-speak', { text, config: this.config });
    try {
      const ttsModule = NativeModules?.TtsModule;
      if (ttsModule?.speak) {
        await ttsModule.speak(text, this.config.language, this.config.rate, this.config.pitch);
      }
    } catch (error) {
      console.warn('Native TTS failed:', error);
    }
  }

  // ============================================
  // CONVENIENCE METHODS
  // ============================================

  announcePhase(phase: GamePhase): Promise<void> {
    return this.announce(`phase.${phase}`, {}, 10);
  }

  announceRoleCall(role: RoleId, action: 'wake' | 'sleep'): Promise<void> {
    return this.announce(`role.${role}.${action}`, {}, 8);
  }

  announceResult(result: string, params?: Record<string, string>): Promise<void> {
    return this.announce(`result.${result}`, params, 10);
  }

  announcePlayerEliminated(playerName: string, role: RoleId): void {
    this.announce('result.player_eliminated', { player: playerName, role }, 10);
  }

  announceNightAction(action: string, target: string, result?: string): void {
    this.announce(`night.action.${action}`, { target, result: result || '' }, 5);
  }

  announceGameStart(): void {
    this.announce('game.start', {}, 10);
  }

  announceGameEnd(): void {
    this.announce('game.end', {}, 10);
  }

  // ============================================
  // QUEUE MANAGEMENT
  // ============================================

  clearQueue(): void {
    this.queue = [];
  }

  pauseQueue(): void {
    this.playing = true;
  }

  resumeQueue(): void {
    this.playing = false;
    this.processQueue();
  }

  getQueueLength(): number {
    return this.queue.length;
  }

  isPlaying(): boolean {
    return this.playing;
  }
}

// Singleton instance
export const moderatorService = new ModeratorService();

// React hook
export function useModeratorService() {
  return moderatorService;
}