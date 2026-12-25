/**
 * Mafia: After Dark - Authoritative Audio Scene Manager
 * Single source of truth mapping authoritative game phases to background music/ambience scenes.
 * Prevents Home from restarting home music during an active match, prevents stale cleanup
 * from stopping newer playback, and records structured audio diagnostics.
 */

import { Faction, GamePhase } from '@mafia-after-dark/shared';
import { audioService, SOUND_KEYS } from './audioService';

export type AudioSceneId =
  | 'home'
  | 'lobby'
  | 'role-reveal'
  | 'night'
  | 'morning'
  | 'discussion'
  | 'voting'
  | 'elimination'
  | 'results-town'
  | 'results-mafia'
  | 'results-neutral'
  | 'results-draw';

export interface AudioSceneSpec {
  sceneId: AudioSceneId;
  cueKey: string;
  sceneGain: number;
}

export interface AudioDiagnosticEntry {
  timestamp: string;
  authoritativePhase: string;
  inRoom: boolean;
  requestedCue: string;
  resolvedResource: string;
  previousTrack: string | null;
  currentTrack: string;
  requestedGain: number;
  effectiveGain: number;
  voiceConnectionState: string;
  event: 'scene_switch' | 'scene_skipped_same' | 'home_blocked_in_match' | 'duck_change';
}

const SCENE_SPECS: Record<AudioSceneId, AudioSceneSpec> = {
  home: { sceneId: 'home', cueKey: SOUND_KEYS.MUSIC_HOME, sceneGain: 1.0 },
  lobby: { sceneId: 'lobby', cueKey: SOUND_KEYS.AMBIENCE_LOBBY, sceneGain: 0.78 },
  'role-reveal': { sceneId: 'role-reveal', cueKey: SOUND_KEYS.MUSIC_ROLE_REVEAL, sceneGain: 0.85 },
  night: { sceneId: 'night', cueKey: SOUND_KEYS.AMBIENCE_NIGHT, sceneGain: 0.90 },
  morning: { sceneId: 'morning', cueKey: SOUND_KEYS.AMBIENCE_MORNING, sceneGain: 0.82 },
  discussion: { sceneId: 'discussion', cueKey: SOUND_KEYS.AMBIENCE_DISCUSSION, sceneGain: 0.45 },
  voting: { sceneId: 'voting', cueKey: SOUND_KEYS.MUSIC_TENSION, sceneGain: 0.88 },
  elimination: { sceneId: 'elimination', cueKey: SOUND_KEYS.AMBIENCE_NIGHT, sceneGain: 0.55 },
  'results-town': { sceneId: 'results-town', cueKey: SOUND_KEYS.MUSIC_VICTORY_TOWN, sceneGain: 0.92 },
  'results-mafia': { sceneId: 'results-mafia', cueKey: SOUND_KEYS.MUSIC_VICTORY_MAFIA, sceneGain: 0.92 },
  'results-neutral': { sceneId: 'results-neutral', cueKey: SOUND_KEYS.MUSIC_VICTORY_ASSASSIN, sceneGain: 0.92 },
  'results-draw': { sceneId: 'results-draw', cueKey: SOUND_KEYS.MUSIC_DRAW, sceneGain: 0.85 },
};

export function resolveAudioScene(
  inRoom: boolean,
  phase: GamePhase | 'home',
  winningFaction?: Faction | 'draw' | null
): AudioSceneId {
  if (!inRoom || phase === 'home') {
    return 'home';
  }
  switch (phase) {
    case 'lobby':
    case 'rematch':
      return 'lobby';
    case 'role-assignment':
    case 'role-reveal':
      return 'role-reveal';
    case 'night':
      return 'night';
    case 'dawn':
    case 'morning':
      return 'morning';
    case 'discussion':
      return 'discussion';
    case 'voting':
    case 'revoting':
      return 'voting';
    case 'elimination':
    case 'win-evaluation':
      return 'elimination';
    case 'results':
      if (winningFaction === 'town') return 'results-town';
      if (winningFaction === 'mafia') return 'results-mafia';
      if (winningFaction === 'neutral') return 'results-neutral';
      return 'results-draw';
    default:
      return 'lobby';
  }
}

class AudioSceneManager {
  private currentSceneId: AudioSceneId | null = null;
  private sceneToken = 0;
  private diagnostics: AudioDiagnosticEntry[] = [];
  private voiceState = 'idle';

  setVoiceState(state: string): void {
    this.voiceState = state;
  }

  getCurrentScene(): AudioSceneId | null {
    return this.currentSceneId;
  }

  getDiagnostics(): ReadonlyArray<AudioDiagnosticEntry> {
    return this.diagnostics;
  }

  private record(entry: AudioDiagnosticEntry): void {
    this.diagnostics.push(entry);
    if (this.diagnostics.length > 100) {
      this.diagnostics.shift();
    }
    if (typeof __DEV__ !== 'undefined' && __DEV__) {
      console.log('[AUDIO_SCENE]', JSON.stringify(entry));
    }
  }

  async syncToAppState(
    inRoom: boolean,
    phase: GamePhase | 'home',
    winningFaction?: Faction | 'draw' | null
  ): Promise<AudioSceneId> {
    const targetScene = resolveAudioScene(inRoom, phase, winningFaction);
    const spec = SCENE_SPECS[targetScene];
    const resolvedResource = audioService.resolveMusicResource(spec.cueKey);

    // Prevent Home mount from restarting home music if already in a room/match
    if (phase === 'home' && inRoom) {
      this.record({
        timestamp: new Date().toISOString(),
        authoritativePhase: phase,
        inRoom,
        requestedCue: spec.cueKey,
        resolvedResource,
        previousTrack: this.currentSceneId,
        currentTrack: this.currentSceneId || 'none',
        requestedGain: spec.sceneGain,
        effectiveGain: audioService.getEffectiveMusicGain(spec.sceneGain),
        voiceConnectionState: this.voiceState,
        event: 'home_blocked_in_match',
      });
      return this.currentSceneId || targetScene;
    }

    if (this.currentSceneId === targetScene) {
      return targetScene;
    }

    const prevScene = this.currentSceneId;
    const token = ++this.sceneToken;
    this.currentSceneId = targetScene;

    await audioService.playMusic(spec.cueKey, spec.sceneGain);

    // Guard against stale async completion
    if (token !== this.sceneToken) {
      return this.currentSceneId;
    }

    this.record({
      timestamp: new Date().toISOString(),
      authoritativePhase: phase,
      inRoom,
      requestedCue: spec.cueKey,
      resolvedResource,
      previousTrack: prevScene,
      currentTrack: targetScene,
      requestedGain: spec.sceneGain,
      effectiveGain: audioService.getEffectiveMusicGain(spec.sceneGain),
      voiceConnectionState: this.voiceState,
      event: 'scene_switch',
    });

    return targetScene;
  }

  resetForTests(): void {
    this.currentSceneId = null;
    this.sceneToken = 0;
    this.diagnostics = [];
  }
}

export const audioSceneManager = new AudioSceneManager();
