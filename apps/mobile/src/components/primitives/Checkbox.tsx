/**
 * Mafia: After Dark - Checkbox & CheckboxGroup Primitives
 * Theme-aware checkbox selection
 */

import React, { forwardRef } from 'react';
import { ViewStyle, StyleProp, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withSpring,
  interpolate,
  interpolateColor,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Text } from './Text';
import { Icon } from './Icon';
import { Theme, AnimationPresets } from '../../theme';

export interface CheckboxOption<T = string> {
  value: T;
  label: string;
  description?: string;
  disabled?: boolean;
}

export interface CheckboxProps<T = string> {
  /** Option value */
  value: T;
  /** Currently selected values */
  selectedValues: T[];
  /** Selection change handler */
  onChange: (values: T[]) => void;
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

export const Checkbox = forwardRef<any, CheckboxProps<any>>(
  ({ value, selectedValues, onChange, label, description, disabled = false, style, testID }) => {
    const theme = Theme as any;
    const isSelected = selectedValues.includes(value);
    const progress = useSharedValue(isSelected ? 1 : 0);
    const checkProgress = useSharedValue(isSelected ? 1 : 0);

    const animatedBoxStyle = useAnimatedStyle(() => ({
      backgroundColor: interpolateColor(
        progress.value,
        [0, 1],
        ['transparent', theme.semanticColors.brandPrimary]
      ),
      borderColor: interpolateColor(
        progress.value,
        [0, 1],
        [theme.semanticColors.borderSubtle, theme.semanticColors.brandPrimary]
      ),
    }));

    const animatedCheckStyle = useAnimatedStyle(() => ({
      transform: [
        { scale: checkProgress.value },
        { rotate: `${interpolate(checkProgress.value, [0, 1], [-45, 0])}deg` },
      ],
      opacity: checkProgress.value,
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
      const newValues = isSelected
        ? selectedValues.filter(v => v !== value)
        : [...selectedValues, value];

      progress.value = withSpring(isSelected ? 0 : 1, AnimationPresets.checkboxToggle);
      checkProgress.value = withSpring(isSelected ? 0 : 1, AnimationPresets.checkboxToggle);

      onChange(newValues);
    };

    React.useEffect(() => {
      progress.value = withSpring(isSelected ? 1 : 0, AnimationPresets.checkboxToggle);
      checkProgress.value = withSpring(isSelected ? 1 : 0, AnimationPresets.checkboxToggle);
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
        accessibilityRole="checkbox"
        accessibilityState={{ checked: isSelected, disabled }}
        testID={testID}
      >
        {/* Checkbox square */}
        <Animated.View style={[
          {
            width: 22,
            height: 22,
            borderRadius: theme.borderRadius.sm,
            borderWidth: 2,
            alignItems: 'center',
            justifyContent: 'center',
            marginTop: 2,
            flexShrink: 0,
          },
          animatedBoxStyle,
        ]}>
          <Animated.View style={animatedCheckStyle}>
            <Icon name="check" size="sm" color="textInverse" />
          </Animated.View>
        </Animated.View>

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

Checkbox.displayName = 'Checkbox';

// CheckboxGroup Component
export interface CheckboxGroupProps<T = string> {
  /** Options array */
  options: CheckboxOption<T>[];
  /** Currently selected values */
  value: T[];
  /** Selection change handler */
  onChange: (values: T[]) => void;
  /** Label for the group */
  label?: string;
  /** Error message */
  error?: string;
  /** Helper text */
  helperText?: string;
  /** Required indicator */
  required?: boolean;
  /** Minimum selections */
  minSelections?: number;
  /** Maximum selections */
  maxSelections?: number;
  /** Disabled state for entire group */
  disabled?: boolean;
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
}

export const CheckboxGroup = <T,>({
  options,
  value,
  onChange,
  label,
  error,
  helperText,
  required = false,
  minSelections,
  maxSelections,
  disabled = false,
  style,
  testID,
  accessibilityLabel,
}: CheckboxGroupProps<T>) => {
  const theme = Theme as any;

  const handleChange = (newValues: T[]) => {
    if (minSelections !== undefined && newValues.length < minSelections) return;
    if (maxSelections !== undefined && newValues.length > maxSelections) return;
    onChange(newValues);
  };

  return (
    <Box style={style} testID={testID ? `${testID}-group` : undefined}>
      {label && (
        <Box style={{ marginBottom: theme.spacing.sm }}>
          <Text variant="label" style={{ color: theme.semanticColors.textSecondary }}>
            {label}
            {required && <Text variant="label" style={{ color: theme.semanticColors.status.error, marginLeft: 4 }}>✱</Text>}
            {(minSelections !== undefined || maxSelections !== undefined) && (
              <Text variant="labelSmall" style={{ color: theme.semanticColors.textMuted, marginLeft: theme.spacing.sm }}>
                ({value.length}/{maxSelections ?? options.length})
              </Text>
            )}
          </Text>
        </Box>
      )}
      <Box
        style={{
          flexDirection: 'column',
          gap: theme.spacing.sm,
        }}
        accessibilityRole="radiogroup"
        accessibilityLabel={accessibilityLabel}
      >
        {options.map((option) => (
          <Checkbox
            key={String(option.value)}
            value={option.value}
            selectedValues={value}
            onChange={handleChange}
            label={option.label}
            description={option.description}
            disabled={disabled || option.disabled || (maxSelections !== undefined && value.length >= maxSelections && !value.includes(option.value))}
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

CheckboxGroup.displayName = 'CheckboxGroup';

export default Checkbox;