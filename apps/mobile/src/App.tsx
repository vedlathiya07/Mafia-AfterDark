import React, { useEffect } from 'react';
import { AccessibilityInfo, AppState, StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './navigation/AppNavigator';
import { Theme } from './theme';
import { initLocalization } from './localization';
import { initGameSync, teardownGameSync } from './services/gameSync';
import { audioService, SOUND_KEYS } from './services/audioService';
import { useProfileStore } from './store/profileStore';

export function App(): React.ReactElement {
  const language = useProfileStore((state) => state.profile?.language || 'en');

  useEffect(() => {
    initLocalization(language);
  }, [language]);

  useEffect(() => {
    initGameSync();
    audioService.playMusic(SOUND_KEYS.MUSIC_LOBBY).catch(() => {});

    // Sync device accessibility reduced-motion preference
    AccessibilityInfo.isReduceMotionEnabled()
      .then((enabled) => {
        if (enabled) {
          useProfileStore.getState().setReducedMotion(true);
        }
      })
      .catch(() => {});

    const reduceMotionSub = AccessibilityInfo.addEventListener(
      'reduceMotionChanged',
      (enabled) => {
        useProfileStore.getState().setReducedMotion(enabled);
      }
    );

    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') {
        audioService.resumeMusic();
      } else if (state === 'background' || state === 'inactive') {
        audioService.pauseMusic();
      }
    });

    return () => {
      reduceMotionSub.remove();
      sub.remove();
      audioService.cleanup();
      teardownGameSync();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
      <SafeAreaProvider>
        <StatusBar
          barStyle="light-content"
          backgroundColor="transparent"
          translucent
        />
        <AppNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
