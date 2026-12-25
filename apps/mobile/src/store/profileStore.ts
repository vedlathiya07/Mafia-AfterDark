/**
 * Mafia: After Dark - Profile Store
 * Local profile, stats, achievements, and settings persistence
 */

import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import { LocalProfile, LocalStats, Achievement, Title, MatchHistoryEntry, RoomSettings, GameMode, AudioSettings, SupportedLanguage, RoleId, Faction } from '@mafia-after-dark/shared';
import { DurableProfileStorage, SessionStorage } from '../storage/MMKVStorage';

export interface ProfileStoreState {
  // Profile
  profile: LocalProfile | null;
  stats: LocalStats;
  initialized: boolean;
  onboardingCompleted: boolean;
  _hasHydrated: boolean;
  setHasHydrated: (hydrated: boolean) => void;
  resetProfile: () => void;

  // Aliases for backward compatibility
  achievements: Achievement[];
  updateProfile: (updates: Partial<LocalProfile>) => void;

  // Actions
  initializeProfile: (nickname: string, avatar?: string) => void;
  updateNickname: (nickname: string) => void;
  updateAvatar: (avatar: string) => void;
  updateLanguage: (language: SupportedLanguage) => void;

  // Stats
  recordMatch: (entry: MatchHistoryEntry) => void;
  updateRoleStats: (roleId: RoleId, won: boolean) => void;
  incrementStat: (key: keyof LocalStats, amount?: number) => void;

  // Achievements
  unlockAchievement: (achievement: Achievement) => void;
  updateAchievementProgress: (id: string, progress: number) => void;

  // Titles
  unlockTitle: (title: Title) => void;
  equipTitle: (titleId: string) => void;

  // Avatars
  unlockAvatar: (avatarId: string) => void;

  // Favorite configs
  addFavoriteConfig: (config: RoomSettings) => void;
  removeFavoriteConfig: (index: number) => void;

  // Settings
  audioSettings: AudioSettings;
  updateAudioSettings: (settings: Partial<AudioSettings>) => void;
  notificationsEnabled: boolean;
  setNotificationsEnabled: (enabled: boolean) => void;
  autoJoinVoice: boolean;
  setAutoJoinVoice: (enabled: boolean) => void;
  showTutorial: boolean;
  setShowTutorial: (show: boolean) => void;
  reducedMotion: boolean;
  setReducedMotion: (enabled: boolean) => void;
  animationIntensity: 'low' | 'medium' | 'high';
  setAnimationIntensity: (intensity: 'low' | 'medium' | 'high') => void;

  // Data management
  exportData: () => string;
  importData: (json: string) => boolean;
  clearAllData: () => void;
}

const defaultStats: LocalStats = {
  matchesPlayed: 0,
  wins: 0,
  losses: 0,
  draws: 0,
  roleStats: {},
  factionStats: {},
  achievements: [],
  titles: [],
  unlockedAvatars: ['default'],
  favoriteConfigs: [],
  matchHistory: [],
};

const defaultAudioSettings: AudioSettings = {
  musicVolume: 0.7,
  sfxVolume: 0.8,
  moderatorVolume: 0.9,
  voiceVolume: 1.0,
  hapticsEnabled: true,
  reducedMotion: false,
  animationIntensity: 'high',
};

const defaultProfile: LocalProfile = {
  id: '',
  nickname: '',
  avatar: undefined,
  initials: '',
  language: 'en',
  createdAt: 0,
  updatedAt: 0,
};

export const useProfileStore = create<ProfileStoreState>()(
  persist(
    (set, get) => ({
      profile: null,
      stats: defaultStats,
      initialized: false,
      onboardingCompleted: false,
      _hasHydrated: false,

      setHasHydrated: (hydrated) => set({ _hasHydrated: hydrated }),

      resetProfile: () => {
        SessionStorage.clearSession();
        set({
          profile: null,
          stats: defaultStats,
          initialized: false,
          onboardingCompleted: false,
        });
      },

      audioSettings: defaultAudioSettings,
      notificationsEnabled: true,
      autoJoinVoice: true,
      showTutorial: true,
      reducedMotion: false,
      animationIntensity: 'high',

      // Profile actions
      initializeProfile: (nickname, avatar) => {
        const now = Date.now();
        const existingId = get().profile?.id;
        const id = existingId || `player_${now}_${Math.random().toString(36).substr(2, 9)}`;
        const initials = nickname.slice(0, 2).toUpperCase();

        set({
          profile: {
            id,
            nickname,
            avatar,
            initials,
            language: get().profile?.language || 'en',
            createdAt: get().profile?.createdAt || now,
            updatedAt: now,
          },
          initialized: true,
          onboardingCompleted: true,
        });
      },

      updateNickname: (nickname) => set((state) => ({
        profile: state.profile ? { ...state.profile, nickname, initials: nickname.slice(0, 2).toUpperCase(), updatedAt: Date.now() } : null,
      })),

      updateAvatar: (avatar) => set((state) => ({
        profile: state.profile ? { ...state.profile, avatar, updatedAt: Date.now() } : null,
      })),

      updateLanguage: (language) => set((state) => ({
        profile: state.profile ? { ...state.profile, language, updatedAt: Date.now() } : null,
      })),

      updateProfile: (updates) => set((state) => ({
        profile: state.profile ? { ...state.profile, ...updates, updatedAt: Date.now() } : null,
      })),

      // Aliases for backward compatibility
      get achievements() {
        return get().stats.achievements;
      },

      // Stats actions
      recordMatch: (entry) => set((state) => ({
        stats: {
          ...state.stats,
          matchesPlayed: state.stats.matchesPlayed + 1,
          wins: state.stats.wins + (entry.won ? 1 : 0),
          losses: state.stats.losses + (entry.won ? 0 : 1),
          draws: state.stats.draws + (entry.won === undefined ? 1 : 0),
          matchHistory: [entry, ...state.stats.matchHistory].slice(0, 100),
        },
      })),

      updateRoleStats: (roleId, won) => set((state) => {
        const current = state.stats.roleStats[roleId] || { played: 0, won: 0, lost: 0, winRate: 0, masteries: [] };
        const played = current.played + 1;
        const newWon = current.won + (won ? 1 : 0);
        const newLost = current.lost + (won ? 0 : 1);
        const winRate = newWon / played;

        // Determine mastery
        let mastery = current.masteries[current.masteries.length - 1] || 'novice';
        if (played >= 100 && winRate >= 0.6) mastery = 'grandmaster';
        else if (played >= 50 && winRate >= 0.55) mastery = 'master';
        else if (played >= 25 && winRate >= 0.5) mastery = 'expert';
        else if (played >= 10 && winRate >= 0.45) mastery = 'adept';
        else if (played >= 5) mastery = 'apprentice';

        const masteries = [...new Set([...current.masteries, mastery])];

        return {
          stats: {
            ...state.stats,
            roleStats: {
              ...state.stats.roleStats,
              [roleId]: { played, won: newWon, lost: newLost, winRate, masteries },
            },
          },
        };
      }),

      incrementStat: (key, amount = 1) => set((state) => ({
        stats: {
          ...state.stats,
          [key]: (state.stats[key] as number) + amount,
        },
      })),

      // Achievements
      unlockAchievement: (achievement) => set((state) => {
        if (state.stats.achievements.find(a => a.id === achievement.id)) return state;
        return {
          stats: {
            ...state.stats,
            achievements: [...state.stats.achievements, { ...achievement, unlockedAt: Date.now() }],
          },
        };
      }),

      updateAchievementProgress: (id, progress) => set((state) => ({
        stats: {
          ...state.stats,
          achievements: state.stats.achievements.map(a =>
            a.id === id ? { ...a, progress } : a
          ),
        },
      })),

      // Titles
      unlockTitle: (title) => set((state) => {
        if (state.stats.titles.find(t => t.id === title.id)) return state;
        return {
          stats: {
            ...state.stats,
            titles: [...state.stats.titles, { ...title, unlockedAt: Date.now(), equipped: false }],
          },
        };
      }),

      equipTitle: (titleId) => set((state) => ({
        stats: {
          ...state.stats,
          titles: state.stats.titles.map(t => ({ ...t, equipped: t.id === titleId })),
        },
      })),

      // Avatars
      unlockAvatar: (avatarId) => set((state) => ({
        stats: {
          ...state.stats,
          unlockedAvatars: [...new Set([...state.stats.unlockedAvatars, avatarId])],
        },
      })),

      // Favorite configs
      addFavoriteConfig: (config) => set((state) => ({
        stats: {
          ...state.stats,
          favoriteConfigs: [config, ...state.stats.favoriteConfigs.filter((_, i) => i < 9)],
        },
      })),

      removeFavoriteConfig: (index) => set((state) => ({
        stats: {
          ...state.stats,
          favoriteConfigs: state.stats.favoriteConfigs.filter((_, i) => i !== index),
        },
      })),

      // Settings
      updateAudioSettings: (settings) => set((state) => ({
        audioSettings: { ...state.audioSettings, ...settings },
      })),

      setNotificationsEnabled: (enabled) => set({ notificationsEnabled: enabled }),
      setAutoJoinVoice: (enabled) => set({ autoJoinVoice: enabled }),
      setShowTutorial: (show) => set({ showTutorial: show }),
      setReducedMotion: (enabled) => set({ reducedMotion: enabled }),
      setAnimationIntensity: (intensity) => set({ animationIntensity: intensity }),

      // Data management
      exportData: () => {
        const state = get();
        return JSON.stringify({
          profile: state.profile,
          stats: state.stats,
          audioSettings: state.audioSettings,
          notificationsEnabled: state.notificationsEnabled,
          autoJoinVoice: state.autoJoinVoice,
          showTutorial: state.showTutorial,
          reducedMotion: state.reducedMotion,
          animationIntensity: state.animationIntensity,
          exportedAt: Date.now(),
          version: 1,
        }, null, 2);
      },

      importData: (json) => {
        try {
          const data = JSON.parse(json);
          if (data.version !== 1) return false;

          set({
            profile: data.profile,
            stats: data.stats || defaultStats,
            audioSettings: data.audioSettings || defaultAudioSettings,
            notificationsEnabled: data.notificationsEnabled ?? true,
            autoJoinVoice: data.autoJoinVoice ?? true,
            showTutorial: data.showTutorial ?? true,
            reducedMotion: data.reducedMotion ?? false,
            animationIntensity: data.animationIntensity || 'high',
          });
          return true;
        } catch {
          return false;
        }
      },

      clearAllData: () => {
        SessionStorage.clearSession();
        set({
          profile: null,
          stats: defaultStats,
          initialized: false,
          onboardingCompleted: false,
          audioSettings: defaultAudioSettings,
          notificationsEnabled: true,
          autoJoinVoice: true,
          showTutorial: true,
          reducedMotion: false,
          animationIntensity: 'high',
        });
      },
    }),
    {
      name: 'mafia-after-dark-profile',
      storage: createJSONStorage(() => DurableProfileStorage),
      version: 2,
      partialize: (state) => ({
        profile: state.profile,
        stats: state.stats,
        initialized: state.initialized,
        onboardingCompleted: state.onboardingCompleted,
        audioSettings: state.audioSettings,
        notificationsEnabled: state.notificationsEnabled,
        autoJoinVoice: state.autoJoinVoice,
        showTutorial: state.showTutorial,
        reducedMotion: state.reducedMotion,
        animationIntensity: state.animationIntensity,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          if (state.profile?.nickname && (!state.initialized || !state.onboardingCompleted)) {
            state.initialized = true;
            state.onboardingCompleted = true;
          }
          state.setHasHydrated(true);
        } else {
          queueMicrotask(() => {
            useProfileStore.setState({ _hasHydrated: true });
          });
        }
      },
      migrate: (persistedState: any, version: number) => {
        if (!persistedState || typeof persistedState !== 'object') {
          return persistedState;
        }
        const hasValidProfile = Boolean(
          persistedState.profile?.id && persistedState.profile?.nickname
        );
        if (version < 2) {
          return {
            ...persistedState,
            initialized: persistedState.initialized || hasValidProfile,
            onboardingCompleted:
              persistedState.onboardingCompleted ?? (persistedState.initialized || hasValidProfile),
            stats: {
              ...defaultStats,
              ...(persistedState.stats || {}),
            },
            audioSettings: {
              ...defaultAudioSettings,
              ...(persistedState.audioSettings || {}),
            },
          };
        }
        return persistedState;
      },
    }
  )
);

export const selectIsOnboarded = (state: ProfileStoreState): boolean =>
  Boolean(
    state.initialized &&
      state.onboardingCompleted &&
      state.profile?.id &&
      state.profile?.nickname
  );

// Guarantee _hasHydrated flips true even if synchronous MMKV hydration completed during create()
if (useProfileStore.persist?.hasHydrated?.()) {
  useProfileStore.setState({ _hasHydrated: true });
}
useProfileStore.persist?.onFinishHydration?.(() => {
  useProfileStore.setState({ _hasHydrated: true });
});

// Selectors
export const selectProfile = () => useProfileStore.getState().profile;
export const selectStats = () => useProfileStore.getState().stats;
export const selectAudioSettings = () => useProfileStore.getState().audioSettings;
export const selectEquippedTitle = () => useProfileStore.getState().stats.titles.find(t => t.equipped);
export const selectAchievements = () => useProfileStore.getState().stats.achievements;
export const selectUnlockedAvatars = () => useProfileStore.getState().stats.unlockedAvatars;
export const selectFavoriteConfigs = () => useProfileStore.getState().stats.favoriteConfigs;
export const selectMatchHistory = () => useProfileStore.getState().stats.matchHistory;