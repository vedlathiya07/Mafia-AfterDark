/**
 * Mafia: After Dark - Button Primitive
 * Premium button component with multiple variants, states, and animations
 */

import React, { forwardRef } from 'react';
import {
  TouchableOpacity,
  TouchableOpacityProps,
  ViewStyle,
  TextStyle,
  StyleProp,
  ActivityIndicator,
} from 'react-native';
import { GestureResponderEvent } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  runOnJS,
} from 'react-native-reanimated';
import { Box } from './Box';
import { Text } from './Text';
import { Theme, AnimationPresets, SemanticColors } from '../../theme';

export type ButtonVariant = 'primary' | 'secondary' | 'tertiary' | 'destructive' | 'outline' | 'ghost' | 'faction-mafia' | 'faction-town' | 'faction-neutral';
export type ButtonSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

interface ButtonStyleProps {
  variant: ButtonVariant;
  size: ButtonSize;
  disabled: boolean;
  loading: boolean;
  fullWidth: boolean;
  theme: typeof Theme;
}

const getButtonStyles = ({
  variant,
  size,
  disabled,
  loading,
  fullWidth,
  theme,
}: ButtonStyleProps) => {
  const isFaction = variant.startsWith('faction-');
  const faction = variant.replace('faction-', '') as 'mafia' | 'town' | 'neutral';

  // Base colors per variant
  const variantColors = {
    primary: {
      bg: theme.semanticColors.brandPrimary,
      bgPressed: theme.semanticColors.brandHighlight,
      bgDisabled: theme.semanticColors.surfaceHigh,
      text: theme.semanticColors.textInverse,
      textDisabled: theme.semanticColors.textMuted,
      border: 'transparent',
    },
    secondary: {
      bg: theme.semanticColors.surfaceElevated,
      bgPressed: theme.semanticColors.surfaceHigh,
      bgDisabled: theme.semanticColors.surfaceOverlay,
      text: theme.semanticColors.textPrimary,
      textDisabled: theme.semanticColors.textDisabled,
      border: theme.semanticColors.borderDefault,
    },
    tertiary: {
      bg: 'transparent',
      bgPressed: theme.semanticColors.surfaceOverlay,
      bgDisabled: 'transparent',
      text: theme.semanticColors.brandPrimary,
      textDisabled: theme.semanticColors.textDisabled,
      border: 'transparent',
    },
    destructive: {
      bg: theme.semanticColors.faction.mafia.primary,
      bgPressed: theme.semanticColors.faction.mafia.light,
      bgDisabled: theme.semanticColors.faction.mafia.transparent,
      text: theme.semanticColors.faction.mafia.text,
      textDisabled: theme.semanticColors.textDisabled,
      border: 'transparent',
    },
    outline: {
      bg: 'transparent',
      bgPressed: theme.semanticColors.surfaceOverlay,
      bgDisabled: 'transparent',
      text: theme.semanticColors.brandPrimary,
      textDisabled: theme.semanticColors.textDisabled,
      border: theme.semanticColors.brandPrimary,
    },
    ghost: {
      bg: 'transparent',
      bgPressed: theme.semanticColors.surfaceOverlay,
      bgDisabled: 'transparent',
      text: theme.semanticColors.textSecondary,
      textDisabled: theme.semanticColors.textDisabled,
      border: 'transparent',
    },
    'faction-mafia': {
      bg: theme.semanticColors.faction.mafia.primary,
      bgPressed: theme.semanticColors.faction.mafia.light,
      bgDisabled: theme.semanticColors.faction.mafia.transparent,
      text: theme.semanticColors.faction.mafia.text,
      textDisabled: theme.semanticColors.textDisabled,
      border: 'transparent',
    },
    'faction-town': {
      bg: theme.semanticColors.faction.town.primary,
      bgPressed: theme.semanticColors.faction.town.light,
      bgDisabled: theme.semanticColors.faction.town.transparent,
      text: theme.semanticColors.faction.town.text,
      textDisabled: theme.semanticColors.textDisabled,
      border: 'transparent',
    },
    'faction-neutral': {
      bg: theme.semanticColors.faction.neutral.primary,
      bgPressed: theme.semanticColors.faction.neutral.light,
      bgDisabled: theme.semanticColors.faction.neutral.transparent,
      text: theme.semanticColors.faction.neutral.text,
      textDisabled: theme.semanticColors.textDisabled,
      border: 'transparent',
    },
  }[variant];

  // Size tokens
  const sizeTokens = {
    xs: {
      height: theme.heights.buttonXS,
      paddingHorizontal: theme.spacing.md,
      fontSize: theme.fontSizes.buttonSM,
      borderRadius: theme.borderRadius.sm,
      iconSize: theme.iconSizes.sm,
      gap: theme.spacing.xs,
    },
    sm: {
      height: theme.heights.buttonSM,
      paddingHorizontal: theme.spacing.lg,
      fontSize: theme.fontSizes.buttonMD,
      borderRadius: theme.borderRadius.md,
      iconSize: theme.iconSizes.md,
      gap: theme.spacing.sm,
    },
    md: {
      height: theme.heights.buttonMD,
      paddingHorizontal: theme.spacing.xl,
      fontSize: theme.fontSizes.buttonLG,
      borderRadius: theme.borderRadius.md,
      iconSize: theme.iconSizes.md,
      gap: theme.spacing.sm,
    },
    lg: {
      height: theme.heights.buttonLG,
      paddingHorizontal: theme.spacing.xxl,
      fontSize: theme.fontSizes.buttonLG,
      borderRadius: theme.borderRadius.lg,
      iconSize: theme.iconSizes.lg,
      gap: theme.spacing.md,
    },
    xl: {
      height: theme.heights.buttonXL,
      paddingHorizontal: theme.spacing.huge,
      fontSize: theme.fontSizes.h5,
      borderRadius: theme.borderRadius.lg,
      iconSize: theme.iconSizes.xl,
      gap: theme.spacing.md,
    },
  }[size];

  const colors = disabled
    ? {
        bg: variantColors.bgDisabled,
        text: variantColors.textDisabled,
        border:
          variant === 'outline' || variant === 'primary'
            ? theme.semanticColors.borderDefault
            : 'transparent',
      }
    : loading
    ? {
        bg: variantColors.bg,
        text: variantColors.text,
        border: variantColors.border,
      }
    : {
        bg: variantColors.bg,
        text: variantColors.text,
        border: variantColors.border,
      };

  const containerStyle: ViewStyle = {
    height: sizeTokens.height,
    paddingHorizontal: sizeTokens.paddingHorizontal,
    borderRadius: sizeTokens.borderRadius,
    backgroundColor: colors.bg,
    borderWidth:
      variant === 'outline' || variant === 'ghost' || (variant === 'primary' && disabled)
        ? theme.borderWidth.thin
        : 0,
    borderColor: colors.border,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: sizeTokens.gap,
    width: fullWidth ? '100%' : undefined,
    minWidth: theme.widths.buttonMin,
    opacity: disabled ? 0.82 : loading ? 0.8 : 1,
  };

  const textStyle: TextStyle = {
    fontSize: sizeTokens.fontSize,
    fontFamily: theme.typography.buttonMedium.fontFamily,
    fontWeight: theme.typography.buttonMedium.fontWeight,
    letterSpacing: theme.typography.buttonMedium.letterSpacing,
    lineHeight: theme.typography.buttonMedium.lineHeight,
    color: colors.text,
    textAlign: 'center',
  };

  return { containerStyle, textStyle, sizeTokens, variantColors };
};

export interface ButtonProps extends Omit<TouchableOpacityProps, 'style' | 'children'> {
  /** Button variant */
  variant?: ButtonVariant;
  /** Button size */
  size?: ButtonSize;
  /** Button label */
  label?: string;
  /** Leading icon (React Node) */
  icon?: React.ReactNode;
  /** Trailing icon */
  trailingIcon?: React.ReactNode;
  /** Loading state */
  loading?: boolean;
  /** Disabled state */
  disabled?: boolean;
  /** Full width */
  fullWidth?: boolean;
  /** Press handler */
  onPress?: (event: GestureResponderEvent) => void;
  /** Custom container style */
  style?: StyleProp<ViewStyle>;
  /** Custom text style */
  textStyle?: StyleProp<TextStyle>;
  /** Accessibility label */
  accessibilityLabel?: string;
  /** Test ID */
  testID?: string;
  /** Children (alternative to label) */
  children?: React.ReactNode;
}

export const Button = forwardRef<TouchableOpacity, ButtonProps>(
  (
    {
      variant = 'primary',
      size = 'md',
      label,
      icon,
      trailingIcon,
      loading = false,
      disabled = false,
      fullWidth = false,
      onPress,
      style,
      textStyle,
      accessibilityLabel,
      testID,
      children,
      ...rest
    },
    ref
  ) => {
    const theme = Theme as any;
    const { containerStyle, textStyle: baseTextStyle, sizeTokens, variantColors } = getButtonStyles({
      variant,
      size,
      disabled,
      loading,
      fullWidth,
      theme,
    });

    // Press animation
    const pressScale = useSharedValue(1);
    const pressOpacity = useSharedValue(1);

    const animatedStyle = useAnimatedStyle(() => ({
      transform: [{ scale: pressScale.value }],
      opacity: pressOpacity.value,
    }));

    const handlePressIn = () => {
      if (disabled || loading) return;
      pressScale.value = withSpring(AnimationPresets.buttonPress.scale, AnimationPresets.buttonPress);
      pressOpacity.value = withTiming(0.8, { duration: AnimationPresets.buttonPress.duration });
    };

    const handlePressOut = () => {
      if (disabled || loading) return;
      pressScale.value = withSpring(1, AnimationPresets.buttonRelease);
      pressOpacity.value = withTiming(1, { duration: AnimationPresets.buttonRelease.duration });
    };

    const handlePress = (event: GestureResponderEvent) => {
      if (disabled || loading) return;
      onPress?.(event);
    };

    const content = (
      <>
        {loading ? (
          <ActivityIndicator
            size="small"
            color={baseTextStyle.color}
            style={{ marginRight: sizeTokens.gap }}
          />
        ) : icon ? (
          <Box align="center" justify="center" style={{ width: sizeTokens.iconSize, height: sizeTokens.iconSize }}>
            {icon}
          </Box>
        ) : null}
        {label ? (
          <Text variant="buttonMedium" style={[baseTextStyle, textStyle]}>
            {label}
          </Text>
        ) : children ? (
          <Text variant="buttonMedium" style={[baseTextStyle, textStyle]}>
            {children}
          </Text>
        ) : null}
        {trailingIcon && !loading ? (
          <Box align="center" justify="center" style={{ width: sizeTokens.iconSize, height: sizeTokens.iconSize }}>
            {trailingIcon}
          </Box>
        ) : null}
      </>
    );

    return (
      <Animated.View style={[animatedStyle, fullWidth ? { width: '100%' } : undefined]}>
        <TouchableOpacity
          ref={ref}
          style={[containerStyle, style]}
          onPressIn={handlePressIn}
          onPressOut={handlePressOut}
          onPress={handlePress}
          disabled={disabled || loading}
          activeOpacity={1} // We handle opacity via animation
          accessibilityLabel={accessibilityLabel || label}
          accessibilityRole="button"
          accessibilityState={{ disabled: disabled || loading, busy: loading }}
          testID={testID}
          {...rest}
        >
          {content}
        </TouchableOpacity>
      </Animated.View>
    );
  }
);

Button.displayName = 'Button';

export default Button;