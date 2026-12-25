/**
 * Mafia: After Dark - Countdown Primitive
 * Animated timer with phase-specific styling
 */

import React, { memo, useEffect, useState } from 'react';
import { ViewStyle, StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  useAnimatedProps,
  withTiming,
  withSpring,
  withRepeat,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import Svg, { Circle } from 'react-native-svg';
import { Box } from './Box';
import { Text } from './Text';
import { Theme, AnimationPresets } from '../../theme';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);

// Hook for animated circle props
const useAnimatedCircleProps = (strokeColor: any, strokeWidth: number, radius: number, circumference: number, strokeDashoffset: any) => {
  return useAnimatedProps(() => ({
    cx: radius,
    cy: radius,
    r: radius - strokeWidth,
    strokeWidth,
    stroke: strokeColor.value,
    fill: 'none',
    strokeLinecap: 'round' as const,
    strokeDasharray: circumference,
    strokeDashoffset: strokeDashoffset.value,
    transform: [{ rotate: '-90deg' }],
  }));
};

export type CountdownVariant = 'default' | 'large' | 'cinematic' | 'phase' | 'compact';
export type CountdownShape = 'linear' | 'circular';

export interface CountdownProps {
  /** Duration in seconds */
  duration: number;
  /** Auto start */
  autoStart?: boolean;
  /** Countdown variant */
  variant?: CountdownVariant;
  /** Shape */
  shape?: CountdownShape;
  /** Phase for theming */
  phase?: 'night' | 'dawn' | 'morning' | 'day' | 'voting' | 'results';
  /** Warning threshold (seconds) */
  warningThreshold?: number;
  /** Critical threshold (seconds) */
  criticalThreshold?: number;
  /** On complete callback */
  onComplete?: () => void;
  /** On tick callback */
  onTick?: (remaining: number) => void;
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Paused state */
  paused?: boolean;
}

const getPhaseColors = (phase: CountdownProps['phase']) => {
  const theme = Theme as any;
  switch (phase) {
    case 'night':
      return {
        primary: theme.semanticColors.faction.mafia.primary,
        glow: theme.semanticColors.faction.mafia.glow,
        bg: theme.semanticColors.faction.mafia.transparent,
      };
    case 'dawn':
      return {
        primary: theme.semanticColors.faction.neutral.primary,
        glow: theme.semanticColors.faction.neutral.glow,
        bg: theme.semanticColors.faction.neutral.transparent,
      };
    case 'morning':
    case 'day':
      return {
        primary: theme.semanticColors.faction.town.primary,
        glow: theme.semanticColors.faction.town.glow,
        bg: theme.semanticColors.faction.town.transparent,
      };
    case 'voting':
      return {
        primary: theme.semanticColors.brandPrimary,
        glow: theme.semanticColors.brandHighlight,
        bg: theme.semanticColors.goldTransparent,
      };
    case 'results':
      return {
        primary: theme.semanticColors.brandPrimary,
        glow: theme.semanticColors.brandHighlight,
        bg: theme.semanticColors.goldTransparent,
      };
    default:
      return {
        primary: theme.semanticColors.brandPrimary,
        glow: theme.semanticColors.brandHighlight,
        bg: theme.semanticColors.goldTransparent,
      };
  }
};

export const Countdown = memo(
  ({
    duration,
    autoStart = true,
    variant = 'default',
    shape = 'linear',
    phase,
    warningThreshold = 10,
    criticalThreshold = 5,
    onComplete,
    onTick,
    style,
    testID,
    paused = false,
  }: CountdownProps) => {
    const theme = Theme as any;
    const [remaining, setRemaining] = useState(duration);
    const [active, setActive] = useState(autoStart);

    const progress = useSharedValue(0);
    const pulseScale = useSharedValue(1);
    const warningColor = useSharedValue(theme.semanticColors.textPrimary);

    const animatedProgressStyle = useAnimatedStyle(() => ({
      width: `${progress.value * 100}%`,
      backgroundColor: warningColor.value,
    }));

    const animatedPulseStyle = useAnimatedStyle(() => ({
      transform: [{ scale: pulseScale.value }],
    }));

    const animatedTextStyle = useAnimatedStyle(() => ({
      color: warningColor.value,
    }));

    // Sync remaining when external duration prop updates
    useEffect(() => {
      setRemaining(Math.max(0, Math.round(duration)));
    }, [duration]);

    // Update progress
    useEffect(() => {
      const safeDuration = Math.max(1, duration);
      progress.value = withTiming(Math.max(0, Math.min(1, 1 - remaining / safeDuration)), { duration: 150 });
    }, [remaining, duration]);

    // Warning/critical color changes (high-contrast on dark charcoal)
    useEffect(() => {
      if (remaining <= criticalThreshold) {
        warningColor.value = withTiming('#E07A5F', { duration: 200 });
        pulseScale.value = withRepeat(
          withTiming(1.06, { duration: 500, easing: Easing.inOut(Easing.quad) }),
          -1,
          true
        );
      } else if (remaining <= warningThreshold) {
        warningColor.value = withTiming('#E5A93B', { duration: 200 });
        pulseScale.value = withRepeat(
          withTiming(1.05, { duration: 800, easing: Easing.inOut(Easing.quad) }),
          -1,
          true
        );
      } else {
        const phaseColors = getPhaseColors(phase);
        warningColor.value = withSpring(phaseColors.primary, AnimationPresets.buttonPress);
        pulseScale.value = withSpring(1, AnimationPresets.buttonPress);
      }
    }, [remaining]);

    // Countdown timer
    useEffect(() => {
      if (!active || paused || remaining <= 0) return;

      const interval = setInterval(() => {
        setRemaining(prev => {
          const next = prev - 1;
          onTick?.(next);
          if (next <= 0) {
            setActive(false);
            onComplete?.();
            return 0;
          }
          return next;
        });
      }, 1000);

      return () => clearInterval(interval);
    }, [active, paused, remaining, onTick, onComplete]);

    // Reset when duration changes
    useEffect(() => {
      setRemaining(duration);
      setActive(autoStart);
    }, [duration, autoStart]);

    const formatTime = (seconds: number): string => {
      const mins = Math.floor(seconds / 60);
      const secs = seconds % 60;
      return `${mins}:${secs.toString().padStart(2, '0')}`;
    };

    const phaseColors = getPhaseColors(phase);

    // Variant configurations
    const variantConfig = {
      default: {
        fontSize: theme.fontSizes.timerMD,
        lineHeight: theme.lineHeights.timerMD,
        trackHeight: 6,
        showLabel: true,
      },
      large: {
        fontSize: theme.fontSizes.timerLG,
        lineHeight: theme.lineHeights.timerLG,
        trackHeight: 8,
        showLabel: true,
      },
      cinematic: {
        fontSize: theme.fontSizes.displayLG,
        lineHeight: theme.lineHeights.displayLG,
        trackHeight: 4,
        showLabel: false,
      },
      phase: {
        fontSize: theme.fontSizes.timerMD,
        lineHeight: theme.lineHeights.timerMD,
        trackHeight: 6,
        showLabel: true,
      },
      compact: {
        fontSize: theme.fontSizes.timerSM,
        lineHeight: theme.lineHeights.timerSM,
        trackHeight: 3,
        showLabel: false,
      },
    }[variant];

    if (shape === 'circular') {
      const radius = variant === 'large' ? 60 : variant === 'cinematic' ? 80 : 40;
      const strokeWidth = variantConfig.trackHeight;
      const circumference = 2 * Math.PI * (radius - strokeWidth);
      const strokeDashoffset = useSharedValue(circumference * (1 - progress.value));

      // Update strokeDashoffset when progress changes
      useEffect(() => {
        strokeDashoffset.value = withTiming(circumference * (1 - progress.value), { duration: 100 });
      }, [progress.value]);

      const animatedCircleProps = useAnimatedCircleProps(warningColor, strokeWidth, radius, circumference, strokeDashoffset);

      return (
        <Box
          style={[{ alignItems: 'center', justifyContent: 'center' }, style]}
          testID={testID}
        >
          <Animated.View style={animatedPulseStyle}>
            <Box
              w={radius * 2}
              h={radius * 2}
              style={{
                position: 'relative',
              }}
            >
              <Box
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                }}
              >
                <Svg width={radius * 2} height={radius * 2}>
                  <Circle
                    cx={radius}
                    cy={radius}
                    r={radius - strokeWidth}
                    strokeWidth={strokeWidth}
                    stroke={theme.semanticColors.borderSubtle}
                    fill="none"
                  />
                  <AnimatedCircle {...animatedCircleProps} />
                </Svg>
              </Box>

              <Box
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                <Animated.Text style={[
                  {
                    fontSize: variantConfig.fontSize,
                    fontFamily: theme.typography.timerMedium.fontFamily,
                    fontWeight: theme.typography.timerMedium.fontWeight,
                    letterSpacing: theme.typography.timerMedium.letterSpacing,
                    color: theme.semanticColors.textPrimary,
                  },
                  animatedTextStyle,
                ]}>
                  {formatTime(remaining)}
                </Animated.Text>
              </Box>
            </Box>
          </Animated.View>

          {variantConfig.showLabel && phase && (
            <Text
              variant="labelSmall"
              style={{
                color: phaseColors.primary,
                marginTop: theme.spacing.sm,
                textTransform: 'uppercase',
                letterSpacing: theme.letterSpacing.wider,
              }}
            >
              {phase.charAt(0).toUpperCase() + phase.slice(1)} Phase
            </Text>
          )}
        </Box>
      );
    }

    // Compact variant: clean, high-contrast tabular MM:SS readout for headers
    if (variant === 'compact') {
      return (
        <Box
          style={[
            {
              paddingHorizontal: theme.spacing.sm,
              paddingVertical: theme.spacing.xs,
              backgroundColor: theme.semanticColors.surfaceOverlay,
              borderRadius: theme.borderRadius.xs,
              borderWidth: theme.borderWidth.thin,
              borderColor:
                remaining <= criticalThreshold
                  ? '#E07A5F'
                  : remaining <= warningThreshold
                  ? '#E5A93B'
                  : theme.semanticColors.borderDefault,
              flexShrink: 0,
              alignItems: 'center',
              justifyContent: 'center',
            },
            style,
          ]}
          testID={testID}
        >
          <Animated.Text
            style={[
              {
                fontSize: 16,
                fontFamily: theme.typography.timerMedium.fontFamily,
                fontWeight: '700',
                fontVariant: ['tabular-nums'],
                color: theme.semanticColors.textPrimary,
              },
              animatedTextStyle,
            ]}
          >
            {formatTime(remaining)}
          </Animated.Text>
        </Box>
      );
    }

    // Linear variant
    return (
      <Box
        style={[{ width: '100%' }, style]}
        testID={testID}
      >
        <Box style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: theme.spacing.xs }}>
          {variantConfig.showLabel && phase && (
            <Text
              variant="labelSmall"
              style={{
                color: phaseColors.primary,
                textTransform: 'uppercase',
                letterSpacing: theme.letterSpacing.wider,
              }}
            >
              {phase.charAt(0).toUpperCase() + phase.slice(1)} Phase
            </Text>
          )}
          <Animated.Text style={[
            {
              fontSize: variantConfig.fontSize,
              fontFamily: theme.typography.timerMedium.fontFamily,
              fontWeight: theme.typography.timerMedium.fontWeight,
              fontVariant: ['tabular-nums'],
              letterSpacing: theme.typography.timerMedium.letterSpacing,
              color: theme.semanticColors.textPrimary,
            },
            animatedTextStyle,
          ]}>
            {formatTime(remaining)}
          </Animated.Text>
        </Box>

        <Box
          w="100%"
          h={variantConfig.trackHeight}
          rounded="xs"
          bg="borderDefault"
          overflow="hidden"
        >
          <Animated.View style={[
            {
              position: 'absolute',
              top: 0,
              left: 0,
              bottom: 0,
              borderRadius: variantConfig.trackHeight / 2,
            },
            animatedProgressStyle,
          ]} />
        </Box>
      </Box>
    );
  }
);

Countdown.displayName = 'Countdown';

export default Countdown;