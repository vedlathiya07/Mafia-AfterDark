/**
 * Mafia: After Dark - Splash Screen
 * Short, restrained editorial introduction coordinated with MMKV hydration.
 * Never replays on background resume and never leaks stale closures.
 */

import React, { useEffect, useRef } from 'react';
import { StatusBar, Pressable, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Box, Text } from '../components/primitives';
import { Theme, Easings } from '../theme';
import { useProfileStore, selectIsOnboarded } from '../store/profileStore';
import { SessionStorage, restoreProfileBackupIfMissing } from '../storage/MMKVStorage';
import { socketService } from '../services/socketService';

let hasPlayedColdSplash = false;

export function markColdSplashPlayed(): void {
  hasPlayedColdSplash = true;
}

export function getHasPlayedColdSplash(): boolean {
  return hasPlayedColdSplash;
}

export function resetColdSplashForTests(): void {
  hasPlayedColdSplash = false;
}

export function SplashScreen(): React.ReactElement {
  const navigation = useNavigation<any>();
  const { t } = useTranslation();
  const hasHydrated = useProfileStore(
    (s) => s._hasHydrated || useProfileStore.persist?.hasHydrated?.()
  );
  const reducedMotion = useProfileStore((s) => s.audioSettings?.reducedMotion ?? false);
  const navigatedRef = useRef(false);

  const titleOpacity = useSharedValue(reducedMotion ? 1 : 0.25);
  const titleScale = useSharedValue(reducedMotion ? 1 : 0.96);
  const lineWidth = useSharedValue(reducedMotion ? 96 : 24);
  const subtitleOpacity = useSharedValue(reducedMotion ? 1 : 0.25);

  const animatedTitleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
    transform: [{ scale: titleScale.value }],
  }));

  const animatedLineStyle = useAnimatedStyle(() => ({
    width: lineWidth.value,
  }));

  const animatedSubtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
  }));

  const navigateNext = () => {
    if (navigatedRef.current) return;
    navigatedRef.current = true;
    hasPlayedColdSplash = true;

    const state = useProfileStore.getState();
    const onboarded = selectIsOnboarded(state);

    if (!onboarded) {
      navigation.replace('Onboarding');
      return;
    }

    const session = SessionStorage.getSession();
    if (session && SessionStorage.isSessionValid()) {
      socketService.connect().catch(() => {});
    }
    navigation.replace('Home');
  };

  useEffect(() => {
    if (!hasHydrated) return;

    const runSplash = async () => {
      if (!selectIsOnboarded(useProfileStore.getState())) {
        const backupState = await restoreProfileBackupIfMissing();
        if (backupState) {
          useProfileStore.setState({
            ...backupState,
            _hasHydrated: true,
          });
        }
      }

      if (hasPlayedColdSplash) {
        navigateNext();
        return;
      }

      if (!reducedMotion) {
        titleOpacity.value = withTiming(1, { duration: 380, easing: Easings.smoothOut });
        titleScale.value = withTiming(1, { duration: 420, easing: Easings.cinematic });
        lineWidth.value = withDelay(120, withTiming(96, { duration: 380, easing: Easings.cinematic }));
        subtitleOpacity.value = withDelay(220, withTiming(1, { duration: 340, easing: Easings.smoothOut }));
      }

      const delayMs = reducedMotion ? 100 : 320;
      setTimeout(() => {
        navigateNext();
      }, delayMs);
    };

    runSplash();
  }, [hasHydrated]);

  return (
    <Pressable
      style={styles.container}
      onPress={navigateNext}
      accessibilityRole="button"
      accessibilityLabel="Skip intro"
    >
      <StatusBar barStyle="light-content" backgroundColor="transparent" translucent />
      <Box style={styles.center}>
        <Animated.View style={animatedTitleStyle}>
          <Text variant="brandTitle" style={styles.wordmark}>
            {t('app.name')}
          </Text>
        </Animated.View>

        <Animated.View style={[styles.hairline, animatedLineStyle]} />

        <Animated.View style={animatedSubtitleStyle}>
          <Text variant="cinematicSubtext" style={styles.tagline}>
            {t('app.tagline')}
          </Text>
        </Animated.View>
      </Box>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.semanticColors.background,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.xl,
  },
  center: {
    alignItems: 'center',
  },
  wordmark: {
    color: Theme.semanticColors.textPrimary,
    textAlign: 'center',
  },
  hairline: {
    height: 1,
    backgroundColor: Theme.semanticColors.brandPrimary,
    marginVertical: Theme.spacing.md,
  },
  tagline: {
    color: Theme.semanticColors.textSecondary,
    textAlign: 'center',
    letterSpacing: 1.5,
  },
});

export default SplashScreen;
