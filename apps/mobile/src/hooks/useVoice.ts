/**
 * Mafia: After Dark - Voice Hook
 * Voice communication state and actions backed by voiceService (initially muted)
 */

import { useCallback } from 'react';
import { useGameStore } from '../store/gameStore';
import { voiceService } from '../services/voiceService';

export interface VoiceState {
  isConnected: boolean;
  isMuted: boolean;
  isSpeaking: boolean;
}

export interface VoiceActions {
  toggleMute: () => void;
  requestPermission: () => Promise<void>;
}

export type UseVoiceReturn = VoiceState & VoiceActions;

/**
 * Hook for voice communication state and controls
 * Wraps gameStore microphone state and delegates to voiceService
 */
export const useVoice = (): UseVoiceReturn => {
  const {
    microphoneMuted,
    microphoneConnected,
    speakingPlayers,
    myPlayerId,
    currentRoom,
    setMicrophoneMuted,
    setMicrophoneConnected,
  } = useGameStore();

  const isMuted = microphoneMuted;
  const isConnected = microphoneConnected;
  const isSpeaking = myPlayerId ? speakingPlayers.has(myPlayerId) : false;

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;
    setMicrophoneMuted(nextMuted);
    voiceService.setMuted(nextMuted);
  }, [isMuted, setMicrophoneMuted]);

  const requestPermission = useCallback(async () => {
    if (currentRoom?.id) {
      await voiceService.joinVoiceRoom(currentRoom.id);
    }
    // Always remain initially muted until user explicitly unmutes
    voiceService.setMuted(true);
    setMicrophoneMuted(true);
    setMicrophoneConnected(true);
  }, [currentRoom?.id, setMicrophoneConnected, setMicrophoneMuted]);

  return {
    isConnected,
    isMuted,
    isSpeaking,
    toggleMute,
    requestPermission,
  };
};

export default useVoice;
