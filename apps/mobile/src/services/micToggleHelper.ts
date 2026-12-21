/**
 * Mafia: After Dark - Contextual Microphone Toggle Helper
 * Handles permission-aware unmuting with clear explanation and Open Settings fallback.
 */

import { Alert } from 'react-native';
import { voiceService } from './voiceService';
import { permissionService } from './permissionService';
import { audioService, SOUND_KEYS } from './audioService';

export async function handleContextualMicToggle(
  setMicrophoneMuted: (muted: boolean) => void
): Promise<void> {
  try {
    const result = await voiceService.toggleMuteWithPermission();
    setMicrophoneMuted(result.muted);

    if (result.muted && result.permissionStatus === 'blocked') {
      Alert.alert(
        'Microphone Permission Needed',
        'Microphone access is currently blocked in Android Settings. Enable Microphone permission to speak in voice chat.',
        [
          { text: 'Stay Muted', style: 'cancel' },
          {
            text: 'Open Settings',
            onPress: () => {
              permissionService.openAppSettings().catch(() => {});
            },
          },
        ]
      );
      return;
    }

    if (result.muted && result.permissionStatus === 'denied') {
      Alert.alert(
        'Microphone Muted',
        'Allow microphone access when prompted to speak. You can still hear other players while muted.'
      );
      return;
    }

    audioService.playSfx(SOUND_KEYS.TOGGLE).catch(() => {});
  } catch {
    setMicrophoneMuted(true);
    voiceService.setMuted(true);
  }
}
