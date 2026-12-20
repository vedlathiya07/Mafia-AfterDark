/**
 * Mafia: After Dark - Centralized Motion Primitives
 * UI-thread Reanimated components with numeric-only transforms,
 * automatic reduced-motion support, and unmount animation cleanup.
 */

import React, { useEffect } from 'react';
import { Pressable, StyleProp, ViewStyle } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withRepeat,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { useProfileStore } from '../../store/profileStore';
import { Theme } from '../../theme';

export const MotionTokens = {
  durations: {
    press: 100,
    state: 160,
    entrance: 240,
    navigation: 260,
    sheet: 280,
    phase: 520,
    reveal: 900,
  },
  staggerMs: 45,
  spring: {
    snappy: { damping: 18, stiffness: 260, mass: 0.9 },
    gentle: { damping: 20, stiffness: 170, mass: 1 },
  },
} as const;

export function useReducedMotionPreference(): boolean {
  return useProfileStore(
    (s) => Boolean(s.reducedMotion || s.audioSettings?.reducedMotion)
  );
}

interface AnimatedPressProps {
  children: React.ReactNode;
  onPress?: () => void;
  disabled?: boolean;
  scaleTo?: number;
  style?: StyleProp<ViewStyle>;
  accessibilityRole?: 'button' | 'menuitem' | 'tab';
  accessibilityLabel?: string;
  testID?: string;
}

export function AnimatedPress({
  children,
  onPress,
  disabled = false,
  scaleTo = 0.97,
  style,
  accessibilityRole = 'button',
  accessibilityLabel,
  testID,
}: AnimatedPressProps): React.ReactElement {
  const reducedMotion = useReducedMotionPreference();
  const scale = useSharedValue(1);

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  useEffect(() => {
    return () => cancelAnimation(scale);
  }, [scale]);

  return (
    <Pressable
      onPress={onPress}
      disabled={disabled}
      onPressIn={() => {
        if (!reducedMotion && !disabled) {
          scale.value = withTiming(scaleTo, { duration: MotionTokens.durations.press });
        }
      }}
      onPressOut={() => {
        if (!reducedMotion) {
          scale.value = withSpring(1, MotionTokens.spring.snappy);
        }
      }}
      accessibilityRole={accessibilityRole}
      accessibilityLabel={accessibilityLabel}
      testID={testID}
    >
      <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>
    </Pressable>
  );
}

interface FadeSlideInProps {
  children: React.ReactNode;
  delay?: number;
  offsetY?: number;
  duration?: number;
  style?: StyleProp<ViewStyle>;
}

export function FadeSlideIn({
  children,
  delay = 0,
  offsetY = 12,
  duration = MotionTokens.durations.entrance,
  style,
}: FadeSlideInProps): React.ReactElement {
  const reducedMotion = useReducedMotionPreference();
  const opacity = useSharedValue(reducedMotion ? 1 : 0);
  const translateY = useSharedValue(reducedMotion ? 0 : offsetY);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 1;
      translateY.value = 0;
      return;
    }
    opacity.value = withDelay(
      delay,
      withTiming(1, { duration, easing: Easing.out(Easing.cubic) })
    );
    translateY.value = withDelay(
      delay,
      withSpring(0, MotionTokens.spring.gentle)
    );
    return () => {
      cancelAnimation(opacity);
      cancelAnimation(translateY);
    };
    // Mount-only entrance animation so state updates never replay it
  }, []);

  return <Animated.View style={[animatedStyle, style]}>{children}</Animated.View>;
}

interface SkeletonPulseProps {
  width?: number | `${number}%`;
  height: number;
  borderRadius?: number;
  style?: StyleProp<ViewStyle>;
}

export function SkeletonPulse({
  width = '100%',
  height,
  borderRadius = Theme.borderRadius.md,
  style,
}: SkeletonPulseProps): React.ReactElement {
  const reducedMotion = useReducedMotionPreference();
  const opacity = useSharedValue(0.45);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: opacity.value,
  }));

  useEffect(() => {
    if (reducedMotion) {
      opacity.value = 0.5;
      return;
    }
    opacity.value = withRepeat(
      withTiming(0.75, { duration: 750, easing: Easing.inOut(Easing.quad) }),
      -1,
      true
    );
    return () => cancelAnimation(opacity);
  }, [reducedMotion, opacity]);

  return (
    <Animated.View
      style={[
        {
          width,
          height,
          borderRadius,
          backgroundColor: Theme.semanticColors.surface,
        },
        animatedStyle,
        style,
      ]}
    />
  );
}
