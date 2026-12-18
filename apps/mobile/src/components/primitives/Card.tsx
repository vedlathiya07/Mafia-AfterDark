/**
 * Mafia: After Dark - Card Primitive
 * Elevated surface with consistent styling
 */

import React from 'react';
import { ViewStyle, StyleProp, TouchableOpacity } from 'react-native';
import { Box } from './Box';
import { Theme } from '../../theme';

export type CardVariant = 'default' | 'elevated' | 'outlined' | 'filled' | 'faction-mafia' | 'faction-town' | 'faction-neutral';

export interface CardProps {
  /** Card variant */
  variant?: CardVariant;
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Children */
  children?: React.ReactNode;
  /** Test ID */
  testID?: string;
  /** onPress handler */
  onPress?: () => void;
  /** Pressable */
  pressable?: boolean;
  /** Padding */
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const PADDING_MAP = {
  none: 0,
  sm: 12,
  md: 16,
  lg: 24,
};

const getVariantStyles = (variant: CardVariant, theme: typeof Theme) => {
  switch (variant) {
    case 'elevated':
      return {
        backgroundColor: theme.semanticColors.surfaceElevated,
        borderWidth: 0,
        shadowColor: theme.semanticColors.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.3,
        shadowRadius: 12,
        elevation: 8,
      };
    case 'outlined':
      return {
        backgroundColor: theme.semanticColors.surface,
        borderWidth: theme.borderWidth.thin,
        borderColor: theme.semanticColors.borderDefault,
      };
    case 'filled':
      return {
        backgroundColor: theme.semanticColors.surfaceOverlay,
        borderWidth: 0,
      };
    case 'faction-mafia':
      return {
        backgroundColor: theme.semanticColors.faction.mafia.transparent,
        borderWidth: theme.borderWidth.thin,
        borderColor: theme.semanticColors.faction.mafia.primary,
      };
    case 'faction-town':
      return {
        backgroundColor: theme.semanticColors.faction.town.transparent,
        borderWidth: theme.borderWidth.thin,
        borderColor: theme.semanticColors.faction.town.primary,
      };
    case 'faction-neutral':
      return {
        backgroundColor: theme.semanticColors.faction.neutral.transparent,
        borderWidth: theme.borderWidth.thin,
        borderColor: theme.semanticColors.faction.neutral.primary,
      };
    default:
      return {
        backgroundColor: theme.semanticColors.surface,
        borderWidth: 0,
      };
  }
};

export const Card = ({
  variant = 'default',
  style,
  children,
  testID,
  onPress,
  pressable = false,
  padding = 'md',
}: CardProps) => {
  const theme = Theme as any;
  const paddingValue = PADDING_MAP[padding];

  const variantStyles = getVariantStyles(variant, theme);

  const containerStyle: ViewStyle = {
    borderRadius: theme.borderRadius.lg,
    padding: paddingValue,
    ...variantStyles,
  };

  // Merge custom style
  const mergedStyle = style ? [containerStyle, style] : containerStyle;

  const content = (
    <Box style={mergedStyle} testID={testID}>
      {children}
    </Box>
  );

  if (pressable && onPress) {
    return (
      <TouchableOpacity
        onPress={onPress}
        activeOpacity={0.8}
        accessibilityRole="button"
        testID={testID}
      >
        {content}
      </TouchableOpacity>
    );
  }

  return content;
};

Card.displayName = 'Card';

export default Card;