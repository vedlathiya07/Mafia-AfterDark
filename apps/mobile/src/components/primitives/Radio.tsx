/**
 * Mafia: After Dark - Radio & RadioGroup Primitives
 * Theme-aware radio button selection
 */

import React, { forwardRef, useState } from 'react';
import { ViewStyle, StyleProp, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolateColor,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Text } from './Text';
import { Theme, AnimationPresets } from '../../theme';

export interface RadioOption<T = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface RadioProps<T = string> {
  /** Option value */
  value: T;
  /** Currently selected value */
  selectedValue: T | null;
  /** Selection change handler */
  onChange: (value: T) => void;
  /** Option label */
  label: string;
  /** Option description */
  description?: string;
  /** Disabled state */
  disabled?: boolean;
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
}

export const Radio = forwardRef<any, RadioProps>(
  ({ value, selectedValue, onChange, label, description, disabled = false, style, testID }) => {
    const theme = Theme as any;
    const isSelected = selectedValue === value;
    const progress = useSharedValue(isSelected ? 1 : 0);

    const animatedOuterStyle = useAnimatedStyle(() => ({
      borderColor: interpolateColor(
        progress.value,
        [0, 1],
        [theme.semanticColors.borderSubtle, theme.semanticColors.brandPrimary]
      ),
    }));

    const animatedInnerStyle = useAnimatedStyle(() => ({
      transform: [{ scale: progress.value }],
      opacity: progress.value,
    }));

    const animatedLabelStyle = useAnimatedStyle(() => ({
      color: interpolateColor(
        progress.value,
        [0, 1],
        [theme.semanticColors.textPrimary, theme.semanticColors.brandPrimary]
      ),
    }));

    const handlePress = () => {
      if (disabled) return;
      progress.value = withSpring(1, AnimationPresets.checkboxToggle);
      onChange(value);
    };

    React.useEffect(() => {
      progress.value = withSpring(isSelected ? 1 : 0, AnimationPresets.checkboxToggle);
    }, [isSelected]);

    return (
      <TouchableOpacity
        style={[
          {
            flexDirection: 'row',
            alignItems: 'flex-start',
            gap: theme.spacing.md,
            paddingVertical: theme.spacing.xs,
          },
          style,
        ]}
        onPress={handlePress}
        disabled={disabled}
        accessibilityRole="radio"
        accessibilityState={{ checked: isSelected, disabled }}
        testID={testID}
      >
        {/* Radio circle */}
        <Box
          w={22}
          h={22}
          rounded="round"
          borderWidth={2}
          style={{ marginTop: 2, flexShrink: 0 }}
        >
          <Animated.View style={animatedOuterStyle}>
            <Animated.View style={[
              {
                width: '100%',
                height: '100%',
                borderRadius: 11,
                alignItems: 'center',
                justifyContent: 'center',
              },
              animatedInnerStyle,
            ]}>
              <Box
                w={10}
                h={10}
                rounded="round"
                bg="brandPrimary"
              />
            </Animated.View>
          </Animated.View>
        </Box>

        {/* Label & Description */}
        <Box flex={1}>
          <Text
            variant="body"
            style={[
              {
                fontSize: theme.fontSizes.bodyMD,
                fontFamily: theme.typography.body.fontFamily,
                color: theme.semanticColors.textPrimary,
              },
              animatedLabelStyle,
            ]}
          >
            {label}
          </Text>
          {description && (
            <Text
              variant="bodySmall"
              style={{
                color: disabled ? theme.semanticColors.textDisabled : theme.semanticColors.textMuted,
                marginTop: theme.spacing.xs,
              }}
            >
              {description}
            </Text>
          )}
        </Box>
      </TouchableOpacity>
    );
  }
);

Radio.displayName = 'Radio';

// RadioGroup Component
export interface RadioGroupProps<T = string> {
  /** Options array */
  options: RadioOption<T>[];
  /** Currently selected value */
  value: T | null;
  /** Selection change handler */
  onChange: (value: T) => void;
  /** Label for the group */
  label?: string;
  /** Error message */
  error?: string;
  /** Helper text */
  helperText?: string;
  /** Required indicator */
  required?: boolean;
  /** Disabled state for entire group */
  disabled?: boolean;
  /** Orientation */
  orientation?: 'vertical' | 'horizontal';
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
}

export const RadioGroup = <T extends string>({
  options,
  value,
  onChange,
  label,
  error,
  helperText,
  required = false,
  disabled = false,
  orientation = 'vertical',
  style,
  testID,
  accessibilityLabel,
}: RadioGroupProps<T>) => {
  const theme = Theme as any;

  return (
    <Box style={style} testID={testID ? `${testID}-group` : undefined}>
      {label && (
        <Box style={{ marginBottom: theme.spacing.sm }}>
          <Text variant="label" style={{ color: theme.semanticColors.textSecondary }}>
            {label}
            {required && <Text variant="label" style={{ color: theme.semanticColors.status.error, marginLeft: 4 }}>✱</Text>}
          </Text>
        </Box>
      )}
      <Box
        style={{
          flexDirection: orientation === 'horizontal' ? 'row' : 'column',
          gap: orientation === 'horizontal' ? theme.spacing.lg : theme.spacing.sm,
          flexWrap: orientation === 'horizontal' ? 'wrap' : 'nowrap',
        }}
        accessibilityRole="radiogroup"
        accessibilityLabel={accessibilityLabel}
      >
        {options.map((option) => (
          <Radio
            key={String(option.value)}
            value={option.value}
            selectedValue={value}
            onChange={onChange as (value: string) => void}
            label={option.label}
            description={option.description}
            disabled={disabled || option.disabled}
            testID={testID ? `${testID}-${String(option.value)}` : undefined}
          />
        ))}
      </Box>
      {(error || helperText) && (
        <Text
          variant="bodyXSmall"
          style={{
            color: error
              ? theme.semanticColors.status.error
              : theme.semanticColors.textMuted,
            marginTop: theme.spacing.xs,
          }}
        >
          {error || helperText}
        </Text>
      )}
    </Box>
  );
};

RadioGroup.displayName = 'RadioGroup';

export default Radio;