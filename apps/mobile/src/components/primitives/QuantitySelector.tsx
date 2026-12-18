/**
 * Mafia: After Dark - Quantity Selector
 * Refined increment/decrement control for role configuration
 */

import React, { forwardRef } from 'react';
import { ViewStyle, StyleProp, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Text } from './Text';
import { Icon } from './Icon';
import { Button } from './Button';
import { Theme, AnimationPresets } from '../../theme';

export interface QuantitySelectorProps {
  /** Current value */
  value: number;
  /** Minimum value */
  min?: number;
  /** Maximum value */
  max?: number;
  /** Step size */
  step?: number;
  /** Value change handler */
  onChange: (value: number) => void;
  /** Label */
  label?: string;
  /** Unit suffix */
  unit?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Error state */
  error?: boolean;
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
}

export const QuantitySelector = forwardRef<any, QuantitySelectorProps>(
  (
    {
      value,
      min = 0,
      max = 99,
      step = 1,
      onChange,
      label,
      unit,
      disabled = false,
      error = false,
      style,
      testID,
      accessibilityLabel,
    },
    ref
  ) => {
    const theme = Theme as any;
    const [focused, setFocused] = React.useState(false);

    const pressScale = useSharedValue(1);
    const valueScale = useSharedValue(1);
    const valueColor = useSharedValue(theme.semanticColors.textPrimary);

    const animatedButtonStyle = (isDecrement: boolean) => useAnimatedStyle(() => ({
      transform: [{ scale: pressScale.value }],
      opacity: disabled ? 0.5 : 1,
    }));

    const animatedValueStyle = useAnimatedStyle(() => ({
      transform: [{ scale: valueScale.value }],
      color: valueColor.value,
    }));

    const handleDecrement = () => {
      if (disabled || value <= min) return;
      pressScale.value = withSpring(0.9, AnimationPresets.quantityIncrement);
      valueScale.value = withSpring(1.1, AnimationPresets.quantityIncrement);
      valueColor.value = withSpring(theme.semanticColors.brandPrimary, AnimationPresets.quantityIncrement);
      onChange(Math.max(min, value - step));
      setTimeout(() => {
        pressScale.value = withSpring(1, AnimationPresets.quantityIncrement);
        valueScale.value = withSpring(1, AnimationPresets.quantityIncrement);
        valueColor.value = withSpring(theme.semanticColors.textPrimary, AnimationPresets.quantityIncrement);
      }, 100);
    };

    const handleIncrement = () => {
      if (disabled || value >= max) return;
      pressScale.value = withSpring(0.9, AnimationPresets.quantityIncrement);
      valueScale.value = withSpring(1.1, AnimationPresets.quantityIncrement);
      valueColor.value = withSpring(theme.semanticColors.brandPrimary, AnimationPresets.quantityIncrement);
      onChange(Math.min(max, value + step));
      setTimeout(() => {
        pressScale.value = withSpring(1, AnimationPresets.quantityIncrement);
        valueScale.value = withSpring(1, AnimationPresets.quantityIncrement);
        valueColor.value = withSpring(theme.semanticColors.textPrimary, AnimationPresets.quantityIncrement);
      }, 100);
    };

    const canDecrement = value > min && !disabled;
    const canIncrement = value < max && !disabled;

    return (
      <Box
        style={[{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.md }, style]}
        testID={testID}
      >
        {label && (
          <Box style={{ minWidth: 100 }}>
            <Text variant="label" style={{ color: theme.semanticColors.textSecondary }}>
              {label}
            </Text>
          </Box>
        )}

        <Box
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            backgroundColor: theme.semanticColors.surfaceElevated,
            borderWidth: theme.borderWidth.thin,
            borderColor: error
              ? theme.semanticColors.borderError
              : focused || (canDecrement || canIncrement)
              ? theme.semanticColors.borderFocus
              : theme.semanticColors.borderSubtle,
            borderRadius: theme.borderRadius.md,
            overflow: 'hidden',
            minWidth: 120,
          }}
        >
          {/* Decrement button */}
          <Animated.View style={animatedButtonStyle(true)}>
            <TouchableOpacity
              onPress={handleDecrement}
              disabled={!canDecrement}
              accessibilityRole="button"
              accessibilityLabel={accessibilityLabel ? `${accessibilityLabel}, decrease` : 'Decrease'}
              testID={testID ? `${testID}-decrement` : undefined}
              style={{
                padding: theme.spacing.md,
                minWidth: 48,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              activeOpacity={0.7}
            >
              <Icon
                name="minus"
                size="md"
                color={canDecrement ? 'textPrimary' : 'textDisabled'}
              />
            </TouchableOpacity>
          </Animated.View>

          {/* Divider */}
          <Box
            w={1}
            h="100%"
            bg="borderSubtle"
            style={{ opacity: 0.5 }}
          />

          {/* Value display */}
          <Animated.View style={animatedValueStyle}>
            <Box
              style={{
                flex: 1,
                minWidth: 60,
                alignItems: 'center',
                justifyContent: 'center',
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.sm,
              }}
            >
              <Text
                variant="numericLarge"
                style={{
                  color: theme.semanticColors.textPrimary,
                  fontWeight: '600',
                  textAlign: 'center',
                }}
              >
                {value}
                {unit && <Text variant="labelSmall" style={{ color: theme.semanticColors.textTertiary, marginLeft: 4 }}>{unit}</Text>}
              </Text>
            </Box>
          </Animated.View>

          {/* Divider */}
          <Box
            w={1}
            h="100%"
            bg="borderSubtle"
            style={{ opacity: 0.5 }}
          />

          {/* Increment button */}
          <Animated.View style={animatedButtonStyle(false)}>
            <TouchableOpacity
              onPress={handleIncrement}
              disabled={!canIncrement}
              accessibilityRole="button"
              accessibilityLabel={accessibilityLabel ? `${accessibilityLabel}, increase` : 'Increase'}
              testID={testID ? `${testID}-increment` : undefined}
              style={{
                padding: theme.spacing.md,
                minWidth: 48,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              activeOpacity={0.7}
            >
              <Icon
                name="plus"
                size="md"
                color={canIncrement ? 'textPrimary' : 'textDisabled'}
              />
            </TouchableOpacity>
          </Animated.View>
        </Box>
      </Box>
    );
  }
);

QuantitySelector.displayName = 'QuantitySelector';

export default QuantitySelector;