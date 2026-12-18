/**
 * Mafia: After Dark - Splash Screen
 * Cinematic brand introduction
 */

import React, { useEffect, useRef } from 'react';
import { View, StatusBar } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSpring,
  withSequence,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { Box, Text, Icon } from '../components/primitives';
import { Theme, AnimationPresets, Duration, Easings } from '../theme';
import { useProfileStore } from '../store/profileStore';
import { useNavigation } from '@react-navigation/native';

export function SplashScreen(): React.ReactElement {
  const navigation = useNavigation();
  const { initialized } = useProfileStore();

  const logoScale = useSharedValue(0.5);
  const logoOpacity = useSharedValue(0);
  const taglineOpacity = useSharedValue(0);
  const taglineTranslateY = useSharedValue(30);
  const goldLineWidth = useSharedValue(0);
  const goldLineOpacity = useSharedValue(0);
  const bgOpacity = useSharedValue(0);

  const animatedLogoStyle = useAnimatedStyle(() => ({
    transform: [{ scale: logoScale.value }],
    opacity: logoOpacity.value,
  }));

  const animatedTaglineStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: taglineTranslateY.value }],
    opacity: taglineOpacity.value,
  }));

  const animatedGoldLineStyle = useAnimatedStyle(() => ({
    width: goldLineWidth.value,
    opacity: goldLineOpacity.value,
  }));

  const animatedBgStyle = useAnimatedStyle(() => ({
    opacity: bgOpacity.value,
  }));

  useEffect(() => {
    // Start animation sequence
    bgOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });

    logoScale.value = withDelay(200, withSpring(1, { damping: 12, stiffness: 150 }));
    logoOpacity.value = withDelay(200, withTiming(1, { duration: 500, easing: Easings.smoothOut }));

    taglineTranslateY.value = withDelay(600, withSpring(0, { damping: 15, stiffness: 150 }));
    taglineOpacity.value = withDelay(600, withTiming(1, { duration: 500, easing: Easings.smoothOut }));

    goldLineWidth.value = withDelay(800, withTiming(120, { duration: 600, easing: Easings.smoothOut }));
    goldLineOpacity.value = withDelay(800, withTiming(1, { duration: 400, easing: Easings.smoothOut }));

    // Navigate after animation
    const timer = setTimeout(() => {
      runOnJS(navigateToNext)();
    }, 2500);

    return () => clearTimeout(timer);
  }, []);

  const navigateToNext = () => {
    if (initialized) {
      navigation.navigate('Home');
    } else {
      navigation.navigate('Onboarding');
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
      <StatusBar barStyle="light-content" backgroundColor={Theme.semanticColors.background} />

      <Animated.View style={animatedBgStyle}>
        {/* Atmospheric background */}
        <Box style={{ ...StyleSheet.absoluteFillObject }}>
          <Icon name="weather-night" size="xxl" color="faction-mafia-primary" style={{ opacity: 0.1, position: 'absolute', top: 60, right: 40 }} />
          <Icon name="city" size="xxl" color="faction-town-primary" style={{ opacity: 0.08, position: 'absolute', bottom: 100, left: 20 }} />
        </Box>

        <Box style={{ flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: Theme.spacing.xl }}>
          {/* Logo */}
          <Animated.View style={animatedLogoStyle}>
            <Box
              w={100}
              h={100}
              rounded="round"
              bg="surfaceElevated"
              align="center"
              justify="center"
              style={{
                shadowColor: Theme.semanticColors.brandPrimary,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.4,
                shadowRadius: 30,
                elevation: 15,
              }}
            >
              <Icon name="mask" size="xxl" color="brandPrimary" />
            </Box>
          </Animated.View>

          {/* Title */}
          <Animated.View style={animatedTaglineStyle}>
            <Box style={{ marginTop: Theme.spacing.lg, alignItems: 'center' }}>
              <Text variant="brandTitle" style={{ color: Theme.semanticColors.textPrimary }}>
                Mafia: After Dark
              </Text>
              <Animated.View style={animatedGoldLineStyle}>
                <Box
                  h={2}
                  rounded="round"
                  bg="brandPrimary"
                  style={{ marginTop: Theme.spacing.md }}
                />
              </Animated.View>
              <Text
                variant="cinematicSubtext"
                style={{
                  color: Theme.semanticColors.brandPrimary,
                  marginTop: Theme.spacing.md,
                  letterSpacing: Theme.letterSpacing.widest,
                }}
              >
                Trust no one. Survive the night.
              </Text>
            </Box>
          </Animated.View>

          {/* Version */}
          <Box style={{ position: 'absolute', bottom: Theme.spacing.xxl, alignItems: 'center' }}>
            <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
              Version 1.0.0
            </Text>
          </Box>
        </Box>
      </Animated.View>
    </View>
  );
}

// Import StyleSheet for absoluteFillObject
import { StyleSheet } from 'react-native';