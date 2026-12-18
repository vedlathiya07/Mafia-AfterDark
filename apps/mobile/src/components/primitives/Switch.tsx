/**
 * Mafia: After Dark - Switch Primitive
 * Theme-aware toggle switch with smooth animations
 */

import React, { forwardRef } from 'react';
import {
  TouchableOpacity,
  ViewStyle,
  StyleProp,
  AccessibilityProps,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  interpolateColor,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Theme, AnimationPresets } from '../../theme';

export interface SwitchProps extends AccessibilityProps {
  /** Current value */
  value: boolean;
  /** Value change handler */
  onValueChange: (value: boolean) => void;
  /** Disabled state */
  disabled?: boolean;
  /** Switch size */
  size?: 'sm' | 'md' | 'lg';
  /** Custom track colors */
  trackColor?: { true: string; false: string };
  /** Custom thumb colors */
  thumbColor?: { true: string; false: string };
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
}

const SIZE_CONFIG = {
  sm: { width: 36, height: 20, thumbSize: 16, padding: 2 },
  md: { width: 48, height: 28, thumbSize: 22, padding: 3 },
  lg: { width: 60, height: 34, thumbSize: 28, padding: 3 },
} as const;

export const Switch = forwardRef<TouchableOpacity, SwitchProps>(
  (
    {
      value,
      onValueChange,
      disabled = false,
      size = 'md',
      trackColor,
      thumbColor,
      style,
      testID,
      accessibilityLabel,
      ...rest
    },
    ref
  ) => {
    const theme = Theme as any;
    const config = SIZE_CONFIG[size];
    const progress = useSharedValue(value ? 1 : 0);

    const animatedTrackStyle = useAnimatedStyle(() => {
      const bgColor = interpolateColor(
        progress.value,
        [0, 1],
        [
          trackColor?.false || theme.semanticColors.borderDefault,
          trackColor?.true || theme.semanticColors.brandPrimary,
        ]
      );
      return { backgroundColor: bgColor };
    });

    const animatedThumbStyle = useAnimatedStyle(() => {
      const translateX = interpolate(
        progress.value,
        [0, 1],
        [0, config.width - config.thumbSize - config.padding * 2]
      );
      const bgColor = interpolateColor(
        progress.value,
        [0, 1],
        [
          thumbColor?.false || theme.semanticColors.textPrimary,
          thumbColor?.true || theme.semanticColors.textInverse,
        ]
      );
      return {
        transform: [{ translateX }],
        backgroundColor: bgColor,
      };
    });

    const handlePress = () => {
      if (disabled) return;
      const newValue = !value;
      progress.value = withSpring(newValue ? 1 : 0, AnimationPresets.toggleSwitch);
      onValueChange(newValue);
    };

    // Update animation when value changes externally
    React.useEffect(() => {
      progress.value = withSpring(value ? 1 : 0, AnimationPresets.toggleSwitch);
    }, [value]);

    const trackStyle: ViewStyle = {
      width: config.width,
      height: config.height,
      borderRadius: config.height / 2,
      borderWidth: 0,
      ...(typeof style === 'object' && style !== null && !Array.isArray(style) ? style : {}),
    };

    const thumbStyle: ViewStyle = {
      width: config.thumbSize,
      height: config.thumbSize,
      borderRadius: config.thumbSize / 2,
      position: 'absolute',
      top: config.padding,
      left: config.padding,
      shadowColor: theme.semanticColors.shadow,
      shadowOffset: { width: 0, height: 2 },
      shadowOpacity: 0.3,
      shadowRadius: 4,
      elevation: 3,
    };

    const containerStyle: ViewStyle = {
      flexDirection: 'row',
      alignItems: 'center',
      opacity: disabled ? 0.5 : 1,
    };

    return (
      <TouchableOpacity
        ref={ref}
        style={containerStyle}
        onPress={handlePress}
        disabled={disabled}
        accessibilityRole="switch"
        accessibilityState={{ checked: value, disabled }}
        accessibilityLabel={accessibilityLabel}
        testID={testID}
        {...rest}
      >
        <Animated.View style={[trackStyle, animatedTrackStyle]}>
          <Animated.View style={[thumbStyle, animatedThumbStyle]} />
        </Animated.View>
      </TouchableOpacity>
    );
  }
);

Switch.displayName = 'Switch';

export default Switch;