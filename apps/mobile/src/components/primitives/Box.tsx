/**
 * Mafia: After Dark - Box Primitive
 * Foundational layout component with theme-aware styling
 */

import React from 'react';
import { View, ViewStyle, StyleProp } from 'react-native';
import { Theme, SemanticSpacingKey, BorderRadiusKey, BorderWidthKey } from '../../theme';

export interface BoxProps extends React.ComponentPropsWithoutRef<typeof View> {
  /** Theme-aware background color */
  bg?: keyof Theme['semanticColors'] | string;
  /** Custom background color */
  backgroundColor?: string;
  /** Theme-aware padding (semantic spacing) */
  p?: SemanticSpacingKey | number;
  /** Padding horizontal */
  px?: SemanticSpacingKey | number;
  /** Padding vertical */
  py?: SemanticSpacingKey | number;
  /** Padding top */
  pt?: SemanticSpacingKey | number;
  /** Padding bottom */
  pb?: SemanticSpacingKey | number;
  /** Padding left */
  pl?: SemanticSpacingKey | number;
  /** Padding right */
  pr?: SemanticSpacingKey | number;
  /** Theme-aware margin */
  m?: SemanticSpacingKey | number;
  /** Margin horizontal */
  mx?: SemanticSpacingKey | number;
  /** Margin vertical */
  my?: SemanticSpacingKey | number;
  /** Margin top */
  mt?: SemanticSpacingKey | number;
  /** Margin bottom */
  mb?: SemanticSpacingKey | number;
  /** Margin left */
  ml?: SemanticSpacingKey | number;
  /** Margin right */
  mr?: SemanticSpacingKey | number;
  /** Theme-aware border radius */
  rounded?: BorderRadiusKey | number;
  /** Border radius top-left */
  roundedTL?: BorderRadiusKey | number;
  /** Border radius top-right */
  roundedTR?: BorderRadiusKey | number;
  /** Border radius bottom-left */
  roundedBL?: BorderRadiusKey | number;
  /** Border radius bottom-right */
  roundedBR?: BorderRadiusKey | number;
  /** Theme-aware border width */
  border?: BorderWidthKey | number;
  /** Border width (direct) */
  borderWidth?: number;
  /** Theme-aware border color */
  borderColor?: keyof Theme['semanticColors'] | string;
  /** Border color (direct) */
  borderColorDirect?: string;
  /** Width */
  w?: number | string;
  /** Height */
  h?: number | string;
  /** Min width */
  minW?: number | string;
  /** Max width */
  maxW?: number | string;
  /** Min height */
  minH?: number | string;
  /** Max height */
  maxH?: number | string;
  /** Flex */
  flex?: number;
  /** Flex shrink */
  flexShrink?: number;
  /** Flex grow */
  flexGrow?: number;
  /** Flex basis */
  flexBasis?: number | string;
  /** Flex direction */
  flexDir?: 'row' | 'column' | 'row-reverse' | 'column-reverse';
  /** Align items */
  align?: 'flex-start' | 'center' | 'flex-end' | 'stretch';
  /** Justify content */
  justify?: 'flex-start' | 'center' | 'flex-end' | 'space-between' | 'space-around' | 'space-evenly';
  /** Gap between children */
  gap?: SemanticSpacingKey | number;
  /** Overflow */
  overflow?: 'visible' | 'hidden' | 'scroll';
  /** Position */
  position?: 'absolute' | 'relative';
  /** Top position */
  top?: number;
  /** Right position */
  right?: number;
  /** Bottom position */
  bottom?: number;
  /** Left position */
  left?: number;
  /** Z-index */
  zIndex?: number;
  /** Opacity */
  opacity?: number;
  /** Custom style (merged last) */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Children */
  children?: React.ReactNode;
}

const resolveSpacing = (value: SemanticSpacingKey | number | undefined, theme: Theme): number | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return value;
  return theme.semanticSpacing[value];
};

const resolveBorderRadius = (value: BorderRadiusKey | number | undefined, theme: Theme): number | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return value;
  return theme.borderRadius[value];
};

const resolveBorderWidth = (value: BorderWidthKey | number | undefined, theme: Theme): number | undefined => {
  if (value === undefined) return undefined;
  if (typeof value === 'number') return value;
  return theme.borderWidth[value];
};

const resolveFlexValue = (value: number | undefined): number | undefined => {
  return value;
};

const resolveColor = (color: string | undefined, theme: Theme): string | undefined => {
  if (color === undefined) return undefined;
  // Check if it's a semantic color key
  if (color in theme.semanticColors) {
    const value = theme.semanticColors[color as keyof Theme['semanticColors']];
    if (typeof value === 'string') return value;
  }
  // Return as-is if it's a direct color string
  return color;
};

export const Box = React.forwardRef<View, BoxProps>(
  (
    {
      bg,
      backgroundColor,
      p,
      px,
      py,
      pt,
      pb,
      pl,
      pr,
      m,
      mx,
      my,
      mt,
      mb,
      ml,
      mr,
      rounded,
      roundedTL,
      roundedTR,
      roundedBL,
      roundedBR,
      border,
      borderWidth,
      borderColor,
      borderColorDirect,
      w,
      h,
      minW,
      maxW,
      minH,
      maxH,
      flex,
      flexShrink,
      flexGrow,
      flexBasis,
      flexDir,
      align,
      justify,
      gap,
      overflow,
      position,
      top,
      right,
      bottom,
      left,
      zIndex,
      opacity,
      style,
      testID,
      children,
      ...rest
    },
    ref
  ) => {
    const theme = Theme as any; // Will be replaced with context in real usage

    const resolvedStyle: ViewStyle = {
      // Background
      backgroundColor: resolveColor(bg, theme) || backgroundColor,

      // Padding
      padding: resolveSpacing(p, theme),
      paddingHorizontal: resolveSpacing(px, theme),
      paddingVertical: resolveSpacing(py, theme),
      paddingTop: resolveSpacing(pt, theme),
      paddingBottom: resolveSpacing(pb, theme),
      paddingLeft: resolveSpacing(pl, theme),
      paddingRight: resolveSpacing(pr, theme),

      // Margin
      margin: resolveSpacing(m, theme),
      marginHorizontal: resolveSpacing(mx, theme),
      marginVertical: resolveSpacing(my, theme),
      marginTop: resolveSpacing(mt, theme),
      marginBottom: resolveSpacing(mb, theme),
      marginLeft: resolveSpacing(ml, theme),
      marginRight: resolveSpacing(mr, theme),

      // Border radius
      borderRadius: resolveBorderRadius(rounded, theme),
      borderTopLeftRadius: resolveBorderRadius(roundedTL, theme),
      borderTopRightRadius: resolveBorderRadius(roundedTR, theme),
      borderBottomLeftRadius: resolveBorderRadius(roundedBL, theme),
      borderBottomRightRadius: resolveBorderRadius(roundedBR, theme),

      // Border
      borderWidth: borderWidth ?? resolveBorderWidth(border, theme),
      borderColor: resolveColor(borderColor, theme) || borderColorDirect,

      // Dimensions
      width: w as any,
      height: h as any,
      minWidth: minW as any,
      maxWidth: maxW as any,
      minHeight: minH as any,
      maxHeight: maxH as any,

      // Flex
      flex,
      flexShrink: resolveFlexValue(flexShrink),
      flexGrow: resolveFlexValue(flexGrow),
      flexBasis: flexBasis as any,
      flexDirection: flexDir,
      alignItems: align,
      justifyContent: justify,
      gap: resolveSpacing(gap, theme),

      // Overflow
      overflow,

      // Position
      position,
      top,
      right,
      bottom,
      left,
      zIndex,

      // Opacity
      opacity,
    };

    // Remove undefined values
    Object.keys(resolvedStyle).forEach(
      key => resolvedStyle[key as keyof ViewStyle] === undefined && delete resolvedStyle[key as keyof ViewStyle]
    );

    return (
      <View
        ref={ref}
        style={[resolvedStyle, style]}
        testID={testID}
        {...rest}
      >
        {children}
      </View>
    );
  }
);

Box.displayName = 'Box';

export default Box;