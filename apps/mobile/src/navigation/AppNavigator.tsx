/**
 * Mafia: After Dark - App Navigator
 * Main navigation container with stack and tab navigators
 */

import React from 'react';
import { View } from 'react-native';
import { NavigationContainer, DarkTheme as NavigationDarkTheme } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useProfileStore, selectIsOnboarded } from '../store/profileStore';
import { useGameStore } from '../store/gameStore';
import { Theme } from '../theme';
import { Icon, Box, Text } from '../components/primitives';
import { RootStackParamList, GameTabParamList } from './types';

// Screen imports
import { SplashScreen, getHasPlayedColdSplash } from '../screens/SplashScreen';
import { OnboardingScreen } from '../screens/OnboardingScreen';
import { HomeScreen } from '../screens/HomeScreen';
import { CreateRoomScreen } from '../screens/CreateRoomScreen';
import { JoinRoomScreen } from '../screens/JoinRoomScreen';
import { LobbyScreen } from '../screens/LobbyScreen';
import { GameModeSelectionScreen } from '../screens/GameModeSelectionScreen';
import { RoleConfigurationScreen } from '../screens/RoleConfigurationScreen';
import { RoleRevealScreen } from '../screens/RoleRevealScreen';
import { GameplayScreen } from '../screens/GameplayScreen';
import { ResultsScreen } from '../screens/ResultsScreen';
import { ProfileScreen } from '../screens/ProfileScreen';
import { SettingsScreen } from '../screens/SettingsScreen';
import { RoleLibraryScreen } from '../screens/RoleLibraryScreen';
import { AchievementsScreen } from '../screens/AchievementsScreen';
import { MatchHistoryScreen } from '../screens/MatchHistoryScreen';
import { HowToPlayScreen } from '../screens/HowToPlayScreen';
import { IconDiagnosticScreen } from '../screens/IconDiagnosticScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();
const Tab = createBottomTabNavigator<GameTabParamList>();

const darkTheme = {
  ...NavigationDarkTheme,
  colors: {
    ...NavigationDarkTheme.colors,
    primary: Theme.semanticColors.brandPrimary,
    background: Theme.semanticColors.background,
    card: Theme.semanticColors.surface,
    text: Theme.semanticColors.textPrimary,
    border: Theme.semanticColors.borderDefault,
    notification: Theme.semanticColors.status.warning,
  },
};

function GameTabNavigator(): React.ReactElement {
  const insets = useSafeAreaInsets();
  const bottomInset = Math.max(insets.bottom, 8);

  return (
    <Tab.Navigator
      screenOptions={{
        tabBarActiveTintColor: Theme.semanticColors.brandPrimary,
        tabBarInactiveTintColor: Theme.semanticColors.textTertiary,
        tabBarStyle: {
          backgroundColor: Theme.semanticColors.surface,
          borderTopWidth: Theme.borderWidth.hairline,
          borderTopColor: Theme.semanticColors.borderDefault,
          height: Theme.heights.tabBar + bottomInset,
          paddingTop: 6,
          paddingBottom: bottomInset,
        },
        tabBarLabelStyle: {
          fontSize: Theme.fontSizes.labelXS,
          fontFamily: Theme.typography.label.fontFamily,
          fontWeight: Theme.typography.label.fontWeight,
          letterSpacing: Theme.typography.label.letterSpacing,
        },
        headerShown: false,
      }}
    >
      <Tab.Screen
        name="HomeTab"
        component={HomeScreen}
        options={{
          tabBarLabel: 'Home',
          tabBarIcon: ({ focused, color }) => (
            <Icon name={focused ? 'home' : 'home'} size="md" color={color as any} />
          ),
        }}
      />
      <Tab.Screen
        name="RoleLibraryTab"
        component={RoleLibraryScreen}
        options={{
          tabBarLabel: 'Roles',
          tabBarIcon: ({ focused, color }) => (
            <Icon name={focused ? 'book-open' : 'book-open'} size="md" color={color as any} />
          ),
        }}
      />
      <Tab.Screen
        name="ProfileTab"
        component={ProfileScreen}
        options={{
          tabBarLabel: 'Profile',
          tabBarIcon: ({ focused, color }) => (
            <Icon name={focused ? 'account' : 'account'} size="md" color={color as any} />
          ),
        }}
      />
      <Tab.Screen
        name="SettingsTab"
        component={SettingsScreen}
        options={{
          tabBarLabel: 'Settings',
          tabBarIcon: ({ focused, color }) => (
            <Icon name={focused ? 'cog' : 'cog'} size="md" color={color as any} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const linking = {
  prefixes: ['mafiaafterdark://', 'https://mafia-after-dark.app'],
  config: {
    screens: {
      JoinRoom: 'join/:roomCode',
      Home: 'home',
      Lobby: 'lobby/:roomCode',
    },
  },
};

export function AppNavigator(): React.ReactElement {
  const storeHydrated = useProfileStore((s) => s._hasHydrated);
  const [hydrated, setHydrated] = React.useState<boolean>(
    () => storeHydrated || Boolean(useProfileStore.persist?.hasHydrated?.())
  );
  const isOnboarded = useProfileStore(selectIsOnboarded);
  const reducedMotion = useProfileStore((s) => s.audioSettings?.reducedMotion ?? false);
  const activeRoom = useGameStore((s) => s.currentRoom);
  const activePhase = useGameStore((s) => s.currentPhase);

  React.useEffect(() => {
    if (storeHydrated || useProfileStore.persist?.hasHydrated?.()) {
      setHydrated(true);
      return;
    }
    const unsub = useProfileStore.persist?.onFinishHydration?.(() => {
      setHydrated(true);
    });
    const fallback = setTimeout(() => setHydrated(true), 120);
    return () => {
      unsub?.();
      clearTimeout(fallback);
    };
  }, [storeHydrated]);

  if (!hydrated) {
    return <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background }} />;
  }

  const resolvedInitialRoute: keyof RootStackParamList = !isOnboarded
    ? 'Splash'
    : activeRoom && activePhase !== 'lobby'
    ? 'Gameplay'
    : activeRoom
    ? 'Lobby'
    : getHasPlayedColdSplash()
    ? 'Home'
    : 'Splash';

  return (
    <NavigationContainer theme={darkTheme} linking={linking}>
      <Stack.Navigator
        initialRouteName={resolvedInitialRoute}
        screenOptions={{
          headerShown: false,
          animation: reducedMotion ? 'none' : 'slide_from_right',
          contentStyle: { backgroundColor: Theme.semanticColors.background },
        }}
      >
        {!isOnboarded ? (
          <>
            <Stack.Screen name="Splash" component={SplashScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="Onboarding" component={OnboardingScreen} options={{ animation: 'fade' }} />
          </>
        ) : (
          <>
            <Stack.Screen name="Splash" component={SplashScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="Home" component={GameTabNavigator} options={{ animation: 'fade' }} />
            <Stack.Screen name="CreateRoom" component={CreateRoomScreen} />
            <Stack.Screen name="JoinRoom" component={JoinRoomScreen} />
            <Stack.Screen
              name="Lobby"
              component={LobbyScreen}
              initialParams={activeRoom ? { roomCode: activeRoom.code } : undefined}
            />
            <Stack.Screen
              name="GameModeSelection"
              component={GameModeSelectionScreen}
              options={{ animation: reducedMotion ? 'none' : 'slide_from_bottom' }}
            />
            <Stack.Screen
              name="RoleConfiguration"
              component={RoleConfigurationScreen}
              options={{ animation: reducedMotion ? 'none' : 'slide_from_bottom' }}
            />
            <Stack.Screen name="RoleReveal" component={RoleRevealScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="Gameplay" component={GameplayScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="Results" component={ResultsScreen} options={{ animation: 'fade' }} />
            <Stack.Screen name="Profile" component={ProfileScreen} />
            <Stack.Screen name="Settings" component={SettingsScreen} />
            <Stack.Screen name="RoleLibrary" component={RoleLibraryScreen} />
            <Stack.Screen name="Achievements" component={AchievementsScreen} />
            <Stack.Screen name="MatchHistory" component={MatchHistoryScreen} />
            <Stack.Screen name="HowToPlay" component={HowToPlayScreen} />
            {__DEV__ ? (
              <Stack.Screen name="IconDiagnostic" component={IconDiagnosticScreen} />
            ) : null}
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}