/**
 * Mafia: After Dark - MMKV Storage Adapter
 * High-performance local storage for React Native
 */

import { MMKV } from 'react-native-mmkv';
import AsyncStorage from '@react-native-async-storage/async-storage';

// Use unencrypted MMKV instance for non-sensitive profile/settings to avoid AES key truncation issues on x86_64/Android 14
export const storage = new MMKV({
  id: 'mafia-after-dark-plain',
});

export const secureStorage = new MMKV({
  id: 'mafia-after-dark-secure-plain',
});

export const cacheStorage = new MMKV({
  id: 'mafia-after-dark-cache',
});

const isReactNative =
  typeof (globalThis as any).navigator !== 'undefined' &&
  (globalThis as any).navigator?.product === 'ReactNative';

// Storage interface compatible with Zustand persist (with AsyncStorage mirror for durability across force-stop)
export const MMKVStorage = {
  getItem: (name: string): string | null => {
    try {
      const value = storage.getString(name);
      if (value != null) return value;
    } catch {
      // Fallback handled by async rehydration
    }
    return null;
  },
  setItem: (name: string, value: string): void => {
    try {
      storage.set(name, value);
    } catch {
      // Ignore MMKV write error
    }
    if (isReactNative) {
      AsyncStorage.setItem(`@mad_${name}`, value).catch(() => {});
    }
  },
  removeItem: (name: string): void => {
    try {
      storage.delete(name);
    } catch {
      // Ignore
    }
    if (isReactNative) {
      AsyncStorage.removeItem(`@mad_${name}`).catch(() => {});
    }
  },
};

export const DurableProfileStorage = {
  getItem: async (name: string): Promise<string | null> => {
    try {
      const value = storage.getString(name);
      if (value != null) return value;
    } catch {
      // Ignore
    }
    if (isReactNative) {
      try {
        const backup = await AsyncStorage.getItem(`@mad_${name}`);
        if (backup != null) {
          try { storage.set(name, backup); } catch {}
          return backup;
        }
      } catch {
        // Ignore
      }
    }
    return null;
  },
  setItem: async (name: string, value: string): Promise<void> => {
    try {
      storage.set(name, value);
    } catch {
      // Ignore
    }
    if (isReactNative) {
      try {
        await AsyncStorage.setItem(`@mad_${name}`, value);
      } catch {
        // Ignore
      }
    }
  },
  removeItem: async (name: string): Promise<void> => {
    try {
      storage.delete(name);
    } catch {
      // Ignore
    }
    if (isReactNative) {
      try {
        await AsyncStorage.removeItem(`@mad_${name}`);
      } catch {
        // Ignore
      }
    }
  },
};

export async function restoreProfileBackupIfMissing(): Promise<Record<string, any> | null> {
  try {
    const existing = storage.getString('mafia-after-dark-profile');
    if (existing) {
      const parsed = JSON.parse(existing);
      return parsed?.state ?? null;
    }
    const backup = await AsyncStorage.getItem('@mad_mafia-after-dark-profile');
    if (backup) {
      try {
        storage.set('mafia-after-dark-profile', backup);
      } catch {
        // Ignore MMKV error
      }
      const parsed = JSON.parse(backup);
      return parsed?.state ?? null;
    }
  } catch {
    // Ignore
  }
  return null;
}

// Secure storage for sensitive data
export const SecureMMKVStorage = {
  getItem: (name: string): string | null => {
    const value = secureStorage.getString(name);
    return value ?? null;
  },
  setItem: (name: string, value: string): void => {
    secureStorage.set(name, value);
  },
  removeItem: (name: string): void => {
    secureStorage.delete(name);
  },
};

// Cache storage with TTL support
export const CacheStorage = {
  getItem: (name: string): string | null => {
    const value = cacheStorage.getString(name);
    if (!value) return null;

    try {
      const { data, expiresAt } = JSON.parse(value);
      if (Date.now() > expiresAt) {
        cacheStorage.delete(name);
        return null;
      }
      return data;
    } catch {
      return value; // Legacy format
    }
  },
  setItem: (name: string, value: string, ttlMs: number = 24 * 60 * 60 * 1000): void => {
    const expiresAt = Date.now() + ttlMs;
    cacheStorage.set(name, JSON.stringify({ data: value, expiresAt }));
  },
  removeItem: (name: string): void => {
    cacheStorage.delete(name);
  },
  clear: (): void => {
    cacheStorage.clearAll();
  },
};

// Session recovery storage
export const SessionStorage = {
  saveSession: (roomCode: string, sessionToken: string, playerId: string): void => {
    secureStorage.set('session_room_code', roomCode);
    secureStorage.set('session_token', sessionToken);
    secureStorage.set('session_player_id', playerId);
    secureStorage.set('session_timestamp', Date.now().toString());
  },

  getSession: (): { roomCode: string; sessionToken: string; playerId: string; timestamp: number } | null => {
    const roomCode = secureStorage.getString('session_room_code');
    const sessionToken = secureStorage.getString('session_token');
    const playerId = secureStorage.getString('session_player_id');
    const timestamp = secureStorage.getString('session_timestamp');

    if (!roomCode || !sessionToken || !playerId || !timestamp) return null;

    return { roomCode, sessionToken, playerId, timestamp: parseInt(timestamp, 10) };
  },

  clearSession: (): void => {
    secureStorage.delete('session_room_code');
    secureStorage.delete('session_token');
    secureStorage.delete('session_player_id');
    secureStorage.delete('session_timestamp');
  },

  isSessionValid: (maxAgeMs: number = 24 * 60 * 60 * 1000): boolean => {
    const timestamp = secureStorage.getString('session_timestamp');
    if (!timestamp) return false;
    return Date.now() - parseInt(timestamp, 10) < maxAgeMs;
  },
};

// Key-value helpers for common data types
export const StorageKeys = {
  // Profile
  PROFILE: 'profile',
  STATS: 'stats',

  // Settings
  AUDIO_SETTINGS: 'audio_settings',
  NOTIFICATIONS: 'notifications',
  AUTO_JOIN_VOICE: 'auto_join_voice',
  SHOW_TUTORIAL: 'show_tutorial',
  REDUCED_MOTION: 'reduced_motion',
  ANIMATION_INTENSITY: 'animation_intensity',
  LANGUAGE: 'language',

  // Session
  SESSION_ROOM_CODE: 'session_room_code',
  SESSION_TOKEN: 'session_token',
  SESSION_PLAYER_ID: 'session_player_id',
  SESSION_TIMESTAMP: 'session_timestamp',

  // Cache
  ROOM_LIST_CACHE: 'room_list_cache',
  ACHIEVEMENT_DEFINITIONS: 'achievement_definitions',
  ROLE_DEFINITIONS: 'role_definitions',
} as const;

// Typed storage helpers
export function setTyped<T>(key: string, value: T): void {
  storage.set(key, JSON.stringify(value));
}

export function getTyped<T>(key: string, defaultValue: T): T {
  const value = storage.getString(key);
  if (!value) return defaultValue;
  try {
    return JSON.parse(value);
  } catch {
    return defaultValue;
  }
}

export function removeTyped(key: string): void {
  storage.delete(key);
}

// Batch operations for performance
export function setBatch(items: Record<string, string>): void {
  for (const [key, value] of Object.entries(items)) {
    storage.set(key, value);
  }
}

export function getBatch(keys: string[]): Record<string, string | null> {
  const result: Record<string, string | null> = {};
  for (const key of keys) {
    result[key] = storage.getString(key) ?? null;
  }
  return result;
}

export function removeBatch(keys: string[]): void {
  for (const key of keys) {
    storage.delete(key);
  }
}