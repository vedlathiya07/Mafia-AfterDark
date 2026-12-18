/**
 * Mafia: After Dark - Text Primitive
 * Theme-aware typography component with full design system integration
 */

import React from 'react';
import { Text as RNText, TextStyle, StyleProp } from 'react-native';
import { Theme, TypographyKey } from '../../theme';

export interface TextProps extends React.ComponentPropsWithoutRef<typeof RNText> {
  /** Typography variant from design system */
  variant?: TypographyKey;
  /** Theme-aware text color */
  color?: keyof Theme['semanticColors'] | string;
  /** Custom font family */
  fontFamily?: string;
  /** Custom font size */
  fontSize?: number;
  /** Custom line height */
  lineHeight?: number;
  /** Custom letter spacing */
  letterSpacing?: number;
  /** Font weight */
  fontWeight?: TextStyle['fontWeight'];
  /** Text align */
  align?: 'left' | 'center' | 'right' | 'justify';
  /** Text decoration */
  decoration?: 'none' | 'underline' | 'line-through';
  /** Number of lines */
  numberOfLines?: number;
  /** Ellipsize mode */
  ellipsizeMode?: 'head' | 'middle' | 'tail' | 'clip';
  /** Custom style (merged last) */
  style?: StyleProp<TextStyle>;
  /** Test ID */
  testID?: string;
  /** Children */
  children?: React.ReactNode;
}

const resolveColor = (color: keyof Theme['semanticColors'] | string | undefined, theme: Theme): string | undefined => {
  if (color === undefined) return undefined;
  if (color in theme.semanticColors) {
    const value = theme.semanticColors[color as keyof Theme['semanticColors']];
    if (typeof value === 'string') return value;
    // Handle faction color objects - return primary color
    if (value && typeof value === 'object' && 'primary' in value) {
      return (value as { primary: string }).primary;
    }
    return undefined;
  }
  return color;
};

const resolveVariant = (variant: TypographyKey | undefined, theme: Theme): TextStyle | undefined => {
  if (!variant) return undefined;
  if (variant in theme.typography) {
    return theme.typography[variant] as TextStyle;
  }
  return undefined;
};

export const Text = React.forwardRef<RNText, TextProps>(
  (
    {
      variant,
      color,
      fontFamily,
      fontSize,
      lineHeight,
      letterSpacing,
      fontWeight,
      align,
      decoration,
      numberOfLines,
      ellipsizeMode,
      style,
      testID,
      children,
      ...rest
    },
    ref
  ) => {
    const theme = Theme as any; // Will be replaced with context in real usage

    const variantStyle = resolveVariant(variant, theme);
    const resolvedColor = resolveColor(color, theme);

    const resolvedStyle: TextStyle = {
      ...variantStyle,
      color: resolvedColor,
      fontFamily: fontFamily || variantStyle?.fontFamily,
      fontSize: fontSize ?? variantStyle?.fontSize,
      lineHeight: lineHeight ?? variantStyle?.lineHeight,
      letterSpacing: letterSpacing ?? variantStyle?.letterSpacing,
      fontWeight: fontWeight ?? variantStyle?.fontWeight,
      textAlign: align,
      textDecorationLine: decoration,
    };

    // Remove undefined values
    Object.keys(resolvedStyle).forEach(
      key => resolvedStyle[key as keyof TextStyle] === undefined && delete resolvedStyle[key as keyof TextStyle]
    );

    return (
      <RNText
        ref={ref}
        style={[resolvedStyle, style]}
        testID={testID}
        numberOfLines={numberOfLines}
        ellipsizeMode={ellipsizeMode}
        {...rest}
      >
        {children}
      </RNText>
    );
  }
);

Text.displayName = 'Text';

export default Text;