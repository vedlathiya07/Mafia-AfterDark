/**
 * Mafia: After Dark - Slider Primitive
 * Theme-aware slider for volume, duration, etc.
 */

import React, { forwardRef, useRef } from 'react';
import { ViewStyle, StyleProp, PanResponder, PanResponderGestureState, LayoutChangeEvent } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor,
  useDerivedValue,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Text } from './Text';
import { Theme, AnimationPresets } from '../../theme';

export interface SliderProps {
  /** Current value (0-1) */
  value: number;
  /** Value change handler */
  onValueChange: (value: number) => void;
  /** Minimum value */
  min?: number;
  /** Maximum value */
  max?: number;
  /** Step size */
  step?: number;
  /** Disabled state */
  disabled?: boolean;
  /** Show value label */
  showValue?: boolean;
  /** Value formatter */
  formatValue?: (value: number) => string;
  /** Leading icon */
  leftIcon?: React.ReactNode;
  /** Trailing icon */
  rightIcon?: React.ReactNode;
  /** Track colors */
  trackColor?: { active: string; inactive: string };
  /** Thumb color */
  thumbColor?: string;
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
}

export const Slider = forwardRef<any, SliderProps>(
  (
    {
      value,
      onValueChange,
      min = 0,
      max = 1,
      step = 0.01,
      disabled = false,
      showValue = false,
      formatValue,
      leftIcon,
      rightIcon,
      trackColor,
      thumbColor,
      style,
      testID,
      accessibilityLabel,
    },
    ref
  ) => {
    const theme = Theme as any;
    const [isDragging, setIsDragging] = React.useState(false);
    const [trackWidth, setTrackWidth] = React.useState(0);
    const progress = useSharedValue((value - min) / (max - min));
    const thumbPress = useSharedValue(0);

    const clampedProgress = useDerivedValue(() => {
      return Math.max(0, Math.min(1, progress.value));
    });

    const animatedTrackStyle = useAnimatedStyle(() => ({
      width: `${clampedProgress.value * 100}%`,
      backgroundColor: trackColor?.active || theme.semanticColors.brandPrimary,
    }));

    const animatedThumbStyle = useAnimatedStyle(() => ({
      transform: [
        { translateX: clampedProgress.value * trackWidth },
        { scale: interpolateColor(thumbPress.value, [0, 1], [1, 1.3]) },
      ],
    }));

    const panResponder = React.useMemo(
      () =>
        PanResponder.create({
          onStartShouldSetPanResponder: () => !disabled,
          onMoveShouldSetPanResponder: () => !disabled,
          onPanResponderGrant: () => {
            setIsDragging(true);
            thumbPress.value = withSpring(1, AnimationPresets.buttonPress);
          },
          onPanResponderMove: (_, gesture: PanResponderGestureState) => {
            if (trackWidth === 0) return;
            const locationX = gesture.moveX;
            const newProgress = Math.max(0, Math.min(1, locationX / trackWidth));
            const steppedProgress = Math.round(newProgress / (step / (max - min))) * (step / (max - min));
            const newValue = min + steppedProgress * (max - min);
            progress.value = steppedProgress;
            onValueChange(Math.max(min, Math.min(max, newValue)));
          },
          onPanResponderRelease: () => {
            setIsDragging(false);
            thumbPress.value = withSpring(0, AnimationPresets.buttonRelease);
          },
          onPanResponderTerminate: () => {
            setIsDragging(false);
            thumbPress.value = withSpring(0, AnimationPresets.buttonRelease);
          },
        }),
      [disabled, trackWidth]
    );

    const formattedValue = formatValue
      ? formatValue(value)
      : showValue
      ? `${Math.round(value * 100)}%`
      : '';

    return (
      <Box
        style={[{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }, style]}
        testID={testID}
      >
        {leftIcon && (
          <Box style={{ flexShrink: 0 }}>
            {leftIcon}
          </Box>
        )}

        <Box
          style={{
            flex: 1,
            flexDirection: 'row',
            alignItems: 'center',
            gap: theme.spacing.md,
          }}
          {...panResponder.panHandlers}
        >
          <Box
            style={{
              flex: 1,
              height: 4,
              borderRadius: 2,
              backgroundColor: trackColor?.inactive || theme.semanticColors.borderDefault,
              overflow: 'hidden',
            }}
            onLayout={(e: LayoutChangeEvent) => {
              setTrackWidth(e.nativeEvent.layout.width);
            }}
          >
            <Animated.View style={[
              {
                position: 'absolute',
                top: 0,
                left: 0,
                bottom: 0,
                borderRadius: 2,
              },
              animatedTrackStyle,
            ]} />
          </Box>

          <Animated.View style={animatedThumbStyle}>
            <Box
              w={20}
              h={20}
              rounded="round"
              bg={thumbColor || theme.semanticColors.brandPrimary}
              style={{
                position: 'absolute',
                left: -10,
                top: -8,
                shadowColor: theme.semanticColors.shadow,
                shadowOffset: { width: 0, height: 2 },
                shadowOpacity: 0.3,
                shadowRadius: 4,
                elevation: 4,
              }}
            />
          </Animated.View>
        </Box>

        {rightIcon && (
          <Box style={{ flexShrink: 0 }}>
            {rightIcon}
          </Box>
        )}

        {showValue && (
          <Box style={{ minWidth: 50, alignItems: 'flex-end' }}>
            <Text variant="numericMedium" style={{ color: theme.semanticColors.textPrimary }}>
              {formattedValue}
            </Text>
          </Box>
        )}
      </Box>
    );
  }
);

Slider.displayName = 'Slider';

export default Slider;