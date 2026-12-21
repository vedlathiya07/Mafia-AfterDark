/**
 * Mafia: After Dark - Contextual Permission Service
 * Checks and requests Android/iOS runtime permissions only when the user invokes
 * the corresponding feature (never at app startup).
 */

import { Linking, PermissionsAndroid, Platform } from 'react-native';

export type PermissionStatus = 'granted' | 'denied' | 'blocked' | 'unavailable';

function mapRnPermissionsResult(result: string): PermissionStatus {
  switch (result) {
    case 'granted':
    case 'limited':
      return 'granted';
    case 'blocked':
      return 'blocked';
    case 'unavailable':
      return 'unavailable';
    default:
      return 'denied';
  }
}

function getRnPermissions(): any | null {
  try {
    return require('react-native-permissions');
  } catch {
    return null;
  }
}

export const permissionService = {
  async checkMicrophonePermission(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') {
      const rnp = getRnPermissions();
      if (!rnp?.check || !rnp?.PERMISSIONS?.IOS?.MICROPHONE) return 'granted';
      return mapRnPermissionsResult(await rnp.check(rnp.PERMISSIONS.IOS.MICROPHONE));
    }

    const rnp = getRnPermissions();
    if (rnp?.check && rnp?.PERMISSIONS?.ANDROID?.RECORD_AUDIO) {
      try {
        const res = await rnp.check(rnp.PERMISSIONS.ANDROID.RECORD_AUDIO);
        return mapRnPermissionsResult(res);
      } catch {
        // Fallback to PermissionsAndroid
      }
    }

    try {
      const granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
      return granted ? 'granted' : 'denied';
    } catch {
      return 'unavailable';
    }
  },

  async requestMicrophonePermission(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') {
      const rnp = getRnPermissions();
      if (!rnp?.request || !rnp?.PERMISSIONS?.IOS?.MICROPHONE) return 'granted';
      return mapRnPermissionsResult(await rnp.request(rnp.PERMISSIONS.IOS.MICROPHONE));
    }

    const rnp = getRnPermissions();
    if (rnp?.request && rnp?.PERMISSIONS?.ANDROID?.RECORD_AUDIO) {
      try {
        const current = await rnp.check(rnp.PERMISSIONS.ANDROID.RECORD_AUDIO);
        if (current === 'granted') return 'granted';
        if (current === 'blocked') return 'blocked';
        const res = await rnp.request(rnp.PERMISSIONS.ANDROID.RECORD_AUDIO);
        return mapRnPermissionsResult(res);
      } catch {
        // Fallback to PermissionsAndroid
      }
    }

    try {
      const already = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO);
      if (already) return 'granted';

      const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.RECORD_AUDIO, {
        title: 'Microphone Access',
        message: 'Mafia: After Dark uses your microphone only when you unmute during multiplayer voice chat.',
        buttonNeutral: 'Ask Later',
        buttonNegative: 'Deny',
        buttonPositive: 'Allow',
      });
      if (res === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
      if (res === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'blocked';
      return 'denied';
    } catch {
      return 'unavailable';
    }
  },

  async checkCameraPermission(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') return 'granted';
    const rnp = getRnPermissions();
    if (rnp?.check && rnp?.PERMISSIONS?.ANDROID?.CAMERA) {
      try {
        return mapRnPermissionsResult(await rnp.check(rnp.PERMISSIONS.ANDROID.CAMERA));
      } catch {
        // Fallback
      }
    }
    try {
      const granted = await PermissionsAndroid.check(PermissionsAndroid.PERMISSIONS.CAMERA);
      return granted ? 'granted' : 'denied';
    } catch {
      return 'unavailable';
    }
  },

  async requestCameraPermission(): Promise<PermissionStatus> {
    if (Platform.OS !== 'android') return 'granted';
    const rnp = getRnPermissions();
    if (rnp?.request && rnp?.PERMISSIONS?.ANDROID?.CAMERA) {
      try {
        const current = await rnp.check(rnp.PERMISSIONS.ANDROID.CAMERA);
        if (current === 'granted') return 'granted';
        if (current === 'blocked') return 'blocked';
        return mapRnPermissionsResult(await rnp.request(rnp.PERMISSIONS.ANDROID.CAMERA));
      } catch {
        // Fallback
      }
    }
    try {
      const res = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA, {
        title: 'Camera Access',
        message: 'Mafia: After Dark needs camera access only when scanning a room QR code.',
        buttonNegative: 'Deny',
        buttonPositive: 'Allow',
      });
      if (res === PermissionsAndroid.RESULTS.GRANTED) return 'granted';
      if (res === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) return 'blocked';
      return 'denied';
    } catch {
      return 'unavailable';
    }
  },

  async openAppSettings(): Promise<void> {
    const rnp = getRnPermissions();
    if (rnp?.openSettings) {
      try {
        await rnp.openSettings();
        return;
      } catch {
        // Fallback
      }
    }
    await Linking.openSettings();
  },
};
