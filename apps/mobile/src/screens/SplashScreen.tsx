/**
 * Mafia: After Dark - Splash Screen
 * Short, restrained editorial introduction with zero artificial delay
 */

import React, { useEffect, useRef } from 'react';
import { View, StatusBar, Pressable, StyleSheet } from 'react-native';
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
import { useProfileStore } from '../store/profileStore';
import { SessionStorage } from '../storage/MMKVStorage';
import { socketService } from '../services/socketService';

export function SplashScreen(): React.ReactElement {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { initialized } = useProfileStore();
  const navigatedRef = useRef(false);

  const titleOpacity = useSharedValue(0);
  const lineWidth = useSharedValue(0);
  const subtitleOpacity = useSharedValue(0);

  const animatedTitleStyle = useAnimatedStyle(() => ({
    opacity: titleOpacity.value,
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

    const session = SessionStorage.getSession();
    if (initialized && session && SessionStorage.isSessionValid()) {
      socketService.connect().catch(() => {});
      navigation.navigate('Home');
      return;
    }

    if (initialized) {
      navigation.navigate('Home');
    } else {
      navigation.navigate('Onboarding');
    }
  };

  useEffect(() => {
    titleOpacity.value = withTiming(1, { duration: 420, easing: Easings.smoothOut });
    lineWidth.value = withDelay(160, withTiming(96, { duration: 450, easing: Easings.cinematic }));
    subtitleOpacity.value = withDelay(260, withTiming(1, { duration: 400, easing: Easings.smoothOut }));

    const timer = setTimeout(navigateNext, 1100);
    return () => clearTimeout(timer);
  }, []);

  return (
    <Pressable style={styles.container} onPress={navigateNext} accessibilityRole="button" accessibilityLabel="Skip intro">
      <StatusBar barStyle="light-content" backgroundColor={Theme.semanticColors.background} translucent />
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
  },
  center: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Theme.spacing.xxl,
  },
  wordmark: {
    color: Theme.semanticColors.textPrimary,
    textAlign: 'center',
  },
  hairline: {
    height: 1,
    backgroundColor: Theme.semanticColors.brandPrimary,
    marginVertical: Theme.spacing.lg,
  },
  tagline: {
    color: Theme.semanticColors.textTertiary,
    textAlign: 'center',
  },
});
