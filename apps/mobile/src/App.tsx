import React, { useEffect } from 'react';
import { AccessibilityInfo, AppState, InteractionManager, StatusBar, View, Text as RNText, TouchableOpacity } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './navigation/AppNavigator';
import { Theme } from './theme';
import { initLocalization } from './localization';
import { audioService } from './services/audioService';
import { audioSceneManager } from './services/audioSceneManager';
import { socketService } from './services/socketService';
import { SessionStorage } from './storage/MMKVStorage';
import { useProfileStore } from './store/profileStore';
import { markStartup } from './services/startupMetrics';

markStartup('app_module_eval');

class AppErrorBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean; recoveryKey: number; recovering: boolean }
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, recoveryKey: 0, recovering: false };
  }

  static getDerivedStateFromError(error: Error) {
    if (__DEV__) {
      console.error('[AppErrorBoundary] Display error caught:', error);
    }
    return { hasError: true };
  }

  handleRetry = async () => {
    this.setState({ recovering: true });
    try {
      const session = SessionStorage.getSession();
      if (session && SessionStorage.isSessionValid()) {
        await socketService.connect().catch(() => {});
        if (socketService.isConnected()) {
          socketService.reconnectWithSession(session.sessionToken);
        }
      }
    } finally {
      this.setState((prev) => ({
        hasError: false,
        recovering: false,
        recoveryKey: prev.recoveryKey + 1,
      }));
    }
  };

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
            Display Interrupted
          </RNText>
          <RNText style={{ color: '#99989D', fontSize: 14, textAlign: 'center', marginBottom: 20 }}>
            Your match session is still active. Tap Retry to restore the current screen.
          </RNText>
          <TouchableOpacity
            disabled={this.state.recovering}
            onPress={this.handleRetry}
            style={{
              backgroundColor: '#C4A36A',
              paddingHorizontal: 24,
              paddingVertical: 12,
              borderRadius: 8,
              opacity: this.state.recovering ? 0.6 : 1,
            }}
          >
            <RNText style={{ color: '#0D0E11', fontWeight: '600' }}>
              {this.state.recovering ? 'Restoring...' : 'Retry'}
            </RNText>
          </TouchableOpacity>
        </View>
      );
    }
    return <React.Fragment key={this.state.recoveryKey}>{this.props.children}</React.Fragment>;
  }
}

export function App(): React.ReactElement {
  const language = useProfileStore((state) => state.profile?.language || 'en');

  useEffect(() => {
    initLocalization(language);
  }, [language]);

  useEffect(() => {
    markStartup('root_mounted');
    let cancelled = false;
    let gameSyncLoaded = false;

    const interactionTask = InteractionManager.runAfterInteractions(() => {
      if (cancelled) return;
      const { initGameSync } = require('./services/gameSync');
      initGameSync();
      gameSyncLoaded = true;
      markStartup('background_services_ready');
      const { useGameStore } = require('./store/gameStore');
      const gs = useGameStore.getState();
      audioSceneManager.syncToAppState(Boolean(gs.currentRoom), gs.currentRoom ? gs.currentPhase : 'home').catch(() => {});
    });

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
        // Recheck mic permission when returning from Android Settings
        const { useGameStore } = require('./store/gameStore');
        if (useGameStore.getState().voiceConnectionState === 'permission-required') {
          const { permissionService } = require('./services/permissionService');
          permissionService.checkMicrophonePermission().then((status: string) => {
            if (status === 'granted') {
              useGameStore.getState().setVoiceConnectionState('connected');
            }
          }).catch(() => {});
        }
      } else if (state === 'background' || state === 'inactive') {
        audioService.pauseMusic();
      }
    });

    return () => {
      cancelled = true;
      interactionTask.cancel();
      reduceMotionSub.remove();
      sub.remove();
      audioService.cleanup();
      if (gameSyncLoaded) {
        const { teardownGameSync } = require('./services/gameSync');
        teardownGameSync();
      }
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
