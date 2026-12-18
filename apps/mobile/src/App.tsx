import React, { useEffect } from 'react';
import { StatusBar } from 'react-native';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AppNavigator } from './navigation/AppNavigator';
import { Theme } from './theme';
import { initLocalization } from './localization';
import { initGameSync, teardownGameSync } from './services/gameSync';
import { useProfileStore } from './store/profileStore';

export function App(): React.ReactElement {
  const language = useProfileStore((state) => state.profile?.language || 'en');

  useEffect(() => {
    initLocalization(language);
  }, [language]);

  useEffect(() => {
    initGameSync();
    return () => {
      teardownGameSync();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
      <SafeAreaProvider>
        <StatusBar
          barStyle="light-content"
          backgroundColor={Theme.semanticColors.background}
          translucent
        />
        <AppNavigator />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}

export default App;
