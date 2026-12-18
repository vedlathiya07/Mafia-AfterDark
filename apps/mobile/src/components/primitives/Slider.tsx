/**
 * Mafia: After Dark - Slider Primitive
 * Native SeekBar wrapper using @react-native-community/slider for accurate
 * thumb positioning, filled track alignment, and accessible interaction.
 */

import React, { forwardRef } from 'react';
import { View, ViewStyle, StyleProp } from 'react-native';
import CommunitySlider from '@react-native-community/slider';
import { Text } from './Text';
import { Theme } from '../../theme';

export interface SliderProps {
  /** Current value (normalized 0..1 by default) */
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
    _ref
  ) => {
    const safeRange = max > min ? max - min : 1;
    const clampedValue = Math.max(min, Math.min(max, Number.isFinite(value) ? value : min));
    const displayValue = formatValue
      ? formatValue(clampedValue)
      : `${Math.round(((clampedValue - min) / safeRange) * 100)}%`;

    return (
      <View
        style={[{ width: '100%', paddingVertical: Theme.spacing.xs }, style]}
        testID={testID}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', minHeight: 40 }}>
          {leftIcon ? <View style={{ marginRight: Theme.spacing.sm }}>{leftIcon}</View> : null}

          <View style={{ flex: 1 }}>
            <CommunitySlider
              value={clampedValue}
              minimumValue={min}
              maximumValue={max}
              step={step}
              disabled={disabled}
              onValueChange={(next) => {
                const bounded = Math.max(min, Math.min(max, Number(next.toFixed(2))));
                onValueChange(bounded);
              }}
              minimumTrackTintColor={trackColor?.active || Theme.semanticColors.brandPrimary}
              maximumTrackTintColor={trackColor?.inactive || Theme.semanticColors.borderDefault}
              thumbTintColor={thumbColor || Theme.semanticColors.brandPrimary}
              accessibilityLabel={accessibilityLabel}
              style={{ width: '100%', height: 40 }}
            />
          </View>

          {rightIcon ? <View style={{ marginLeft: Theme.spacing.sm }}>{rightIcon}</View> : null}

          {showValue ? (
            <Text
              variant="labelSmall"
              style={{
                color: Theme.semanticColors.textSecondary,
                marginLeft: Theme.spacing.sm,
                minWidth: 42,
                textAlign: 'right',
              }}
            >
              {displayValue}
            </Text>
          ) : null}
        </View>
      </View>
    );
  }
);

Slider.displayName = 'Slider';

export default Slider;
