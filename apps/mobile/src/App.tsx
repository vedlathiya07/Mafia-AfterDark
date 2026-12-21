import React, { useEffect } from 'react';
import { AccessibilityInfo, AppState, StatusBar, View, Text as RNText, TouchableOpacity } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './navigation/AppNavigator';
import { Theme } from './theme';
import { initLocalization } from './localization';
import { initGameSync, teardownGameSync } from './services/gameSync';
import { audioService, SOUND_KEYS } from './services/audioService';
import { useProfileStore } from './store/profileStore';

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; errorMessage: string }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, errorMessage: error?.message || 'Unexpected render error' };
  }

  render() {
    if (this.state.hasError) {
      return (
        <View
          style={{
            flex: 1,
            backgroundColor: Theme.semanticColors.background,
            justifyContent: 'center',
            alignItems: 'center',
            padding: 24,
          }}
        >
          <RNText style={{ color: '#E8E2D7', fontSize: 20, fontWeight: '600', marginBottom: 8 }}>
            Display Recovery
          </RNText>
          <RNText style={{ color: '#99989D', fontSize: 13, textAlign: 'center', marginBottom: 20 }}>
            {this.state.errorMessage}
          </RNText>
          <TouchableOpacity
            onPress={() => this.setState({ hasError: false, errorMessage: '' })}
            style={{
              backgroundColor: '#C4A36A',
              paddingHorizontal: 20,
              paddingVertical: 12,
              borderRadius: 8,
            }}
          >
            <RNText style={{ color: '#0D0E11', fontWeight: '600' }}>Retry</RNText>
          </TouchableOpacity>
        </View>
      );
    }
    return this.props.children;
  }
}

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
        <AppErrorBoundary>
          <AppNavigator />
        </AppErrorBoundary>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
