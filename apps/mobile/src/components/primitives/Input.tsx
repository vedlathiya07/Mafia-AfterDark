/**
 * Mafia: After Dark - Input Primitive
 * Theme-aware text input with label, error, and helper text
 */

import React, { forwardRef } from 'react';
import {
  TextInput,
  TextInputProps,
  ViewStyle,
  TextStyle,
  StyleProp,
  KeyboardTypeOptions,
  ReturnKeyTypeOptions,
} from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  interpolateColor,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Text } from './Text';
import { Theme, AnimationPresets, SemanticSpacingKey } from '../../theme';

export interface InputProps extends Omit<TextInputProps, 'style' | 'onChangeText'> {
  /** Input label */
  label?: string;
  /** Placeholder text */
  placeholder?: string;
  /** Current value */
  value?: string;
  /** Value change handler */
  onChangeText?: (text: string) => void;
  /** Error message */
  error?: string;
  /** Helper text */
  helperText?: string;
  /** Input variant */
  variant?: 'default' | 'outlined' | 'filled';
  /** Input size */
  size?: 'sm' | 'md' | 'lg';
  /** Disabled state */
  disabled?: boolean;
  /** Required indicator */
  required?: boolean;
  /** Leading icon */
  leftIcon?: React.ReactNode;
  /** Trailing icon */
  rightIcon?: React.ReactNode;
  /** Keyboard type */
  keyboardType?: KeyboardTypeOptions;
  /** Return key type */
  returnKeyType?: ReturnKeyTypeOptions;
  /** Auto capitalize */
  autoCapitalize?: 'none' | 'sentences' | 'words' | 'characters';
  /** Auto correct */
  autoCorrect?: boolean;
  /** Secure text entry */
  secureTextEntry?: boolean;
  /** Max length */
  maxLength?: number;
  /** Custom container style */
  style?: StyleProp<ViewStyle>;
  /** Custom input style */
  inputStyle?: StyleProp<TextStyle>;
  /** Custom label style */
  labelStyle?: StyleProp<TextStyle>;
  /** Custom error style */
  errorStyle?: StyleProp<TextStyle>;
  /** Custom helper style */
  helperStyle?: StyleProp<TextStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
  /** Blur on submit */
  blurOnSubmit?: boolean;
}

const getInputStyles = (props: {
  variant: InputProps['variant'];
  size: InputProps['size'];
  disabled: boolean;
  error: boolean;
  focused: boolean;
  theme: typeof Theme;
}) => {
  const { variant = 'outlined', size = 'md', disabled, error, focused, theme } = props;

  const sizeTokens = {
    sm: {
      height: theme.heights.inputSM,
      paddingHorizontal: theme.spacing.md,
      fontSize: theme.fontSizes.bodySM,
      borderRadius: theme.borderRadius.sm,
      labelGap: theme.spacing.xs,
    },
    md: {
      height: theme.heights.inputMD,
      paddingHorizontal: theme.spacing.md,
      fontSize: theme.fontSizes.bodyMD,
      borderRadius: theme.borderRadius.md,
      labelGap: theme.spacing.sm,
    },
    lg: {
      height: theme.heights.inputLG,
      paddingHorizontal: theme.spacing.lg,
      fontSize: theme.fontSizes.bodyLG,
      borderRadius: theme.borderRadius.md,
      labelGap: theme.spacing.sm,
    },
  }[size];

  const borderColor = error
    ? theme.semanticColors.borderError
    : focused
    ? theme.semanticColors.borderFocus
    : disabled
    ? theme.semanticColors.borderDefault
    : theme.semanticColors.borderSubtle;

  const backgroundColor = variant === 'filled'
    ? theme.semanticColors.surfaceOverlay
    : 'transparent';

  const containerStyle: ViewStyle = {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor,
    borderWidth: theme.borderWidth.thin,
    borderColor,
    borderRadius: sizeTokens.borderRadius,
    height: sizeTokens.height,
    paddingHorizontal: sizeTokens.paddingHorizontal,
    opacity: disabled ? 0.6 : 1,
  };

  const inputStyle: TextStyle = {
    flex: 1,
    fontSize: sizeTokens.fontSize,
    fontFamily: theme.typography.body.fontFamily,
    color: theme.semanticColors.textPrimary,
    paddingVertical: 0,
  };

  const labelStyle: TextStyle = {
    fontSize: theme.fontSizes.labelSM,
    fontFamily: theme.typography.label.fontFamily,
    fontWeight: theme.typography.label.fontWeight,
    letterSpacing: theme.typography.label.letterSpacing,
    color: error
      ? theme.semanticColors.status.error
      : focused
      ? theme.semanticColors.brandPrimary
      : theme.semanticColors.textTertiary,
    marginBottom: sizeTokens.labelGap,
  };

  return { containerStyle, inputStyle, labelStyle, sizeTokens };
};

export const Input = forwardRef<TextInput, InputProps>(
  (
    {
      label,
      placeholder,
      value = '',
      onChangeText,
      error,
      helperText,
      variant = 'outlined',
      size = 'md',
      disabled = false,
      required = false,
      leftIcon,
      rightIcon,
      keyboardType,
      returnKeyType,
      autoCapitalize = 'none',
      autoCorrect = false,
      secureTextEntry = false,
      maxLength,
      style,
      inputStyle,
      labelStyle,
      errorStyle,
      helperStyle,
      testID,
      accessibilityLabel,
      blurOnSubmit = false,
      ...rest
    },
    ref
  ) => {
    const theme = Theme as any;
    const focused = useSharedValue(0);
    const hasError = !!error;

    const { containerStyle, inputStyle: baseInputStyle, labelStyle: baseLabelStyle } = getInputStyles({
      variant,
      size,
      disabled,
      error: hasError,
      focused: focused.value === 1,
      theme,
    });

    const animatedContainerStyle = useAnimatedStyle(() => {
      const borderColor = interpolateColor(
        focused.value ? 1 : 0,
        [0, 1],
        [
          hasError
            ? theme.semanticColors.borderError
            : disabled
            ? theme.semanticColors.borderDefault
            : theme.semanticColors.borderSubtle,
          hasError ? theme.semanticColors.borderError : theme.semanticColors.borderFocus,
        ]
      );
      return { borderColor };
    });

    const handleFocus = () => {
      focused.value = withTiming(1, { duration: AnimationPresets.inputFocus.duration || 150 });
    };

    const handleBlur = () => {
      focused.value = withTiming(0, { duration: AnimationPresets.inputFocus.duration || 150 });
    };

    const handleChangeText = (text: string) => {
      onChangeText?.(text);
    };

    return (
      <Box
        style={style}
        testID={testID ? `${testID}-container` : undefined}
      >
        {label && (
          <Text variant="labelSmall" style={[baseLabelStyle, labelStyle]}>
            {label}
            {required && <Text variant="labelSmall" style={{ color: theme.semanticColors.status.error, marginLeft: 4 }}>✱</Text>}
          </Text>
        )}
        <Animated.View style={[containerStyle, animatedContainerStyle]}>
          {leftIcon && (
            <Box style={{ marginRight: theme.spacing.sm, flexShrink: 0 }}>
              {leftIcon}
            </Box>
          )}
          <TextInput
            ref={ref}
            value={value}
            onChangeText={handleChangeText}
            onFocus={handleFocus}
            onBlur={handleBlur}
            placeholder={placeholder}
            placeholderTextColor={theme.semanticColors.textMuted}
            style={[baseInputStyle, inputStyle]}
            editable={!disabled}
            keyboardType={keyboardType}
            returnKeyType={returnKeyType}
            autoCapitalize={autoCapitalize}
            autoCorrect={autoCorrect}
            secureTextEntry={secureTextEntry}
            maxLength={maxLength}
            blurOnSubmit={blurOnSubmit}
            accessibilityLabel={accessibilityLabel || label}
            accessibilityState={{ disabled }}
            accessibilityLiveRegion={hasError ? 'assertive' : 'polite'}
            testID={testID}
            {...rest}
          />
          {rightIcon && (
            <Box style={{ marginLeft: theme.spacing.sm, flexShrink: 0 }}>
              {rightIcon}
            </Box>
          )}
        </Animated.View>
        {(error || helperText) && (
          <Text
            variant="bodyXSmall"
            style={[
              {
                color: error
                  ? theme.semanticColors.status.error
                  : theme.semanticColors.textMuted,
                marginTop: theme.spacing.xs,
              },
              error ? errorStyle : helperStyle,
            ]}
          >
            {error || helperText}
          </Text>
        )}
      </Box>
    );
  }
);

Input.displayName = 'Input';

export default Input;