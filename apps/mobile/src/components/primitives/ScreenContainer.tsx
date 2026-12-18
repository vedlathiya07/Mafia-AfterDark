/**
 * Mafia: After Dark - ScreenContainer Primitive
 * Unified safe-area, keyboard-avoidance, scroll, and fixed-footer layout shell.
 * Ensures headers never sit behind the status bar and bottom actions never clip
 * behind Android 3-button or gesture navigation bars.
 */

import React from 'react';
import {
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Theme } from '../../theme';

export type SafeAreaEdge = 'top' | 'bottom' | 'left' | 'right';

export interface ScreenContainerProps {
  children: React.ReactNode;
  /** Which safe-area edges to pad (default: ['top', 'bottom']) */
  edges?: SafeAreaEdge[];
  /** Enable vertical scrolling (default: false) */
  scroll?: boolean;
  /** Horizontal padding (default: 20dp) */
  horizontalPadding?: number;
  /** Optional sticky header rendered above scroll area */
  header?: React.ReactNode;
  /** Optional sticky footer rendered above bottom safe area */
  footer?: React.ReactNode;
  /** Optional atmospheric background layer rendered behind content */
  backgroundLayer?: React.ReactNode;
  /** Background color override */
  backgroundColor?: string;
  /** Custom container style */
  style?: StyleProp<ViewStyle>;
  /** Custom content container style */
  contentContainerStyle?: StyleProp<ViewStyle>;
  /** Avoid keyboard overlap */
  keyboardAvoiding?: boolean;
  /** Test ID */
  testID?: string;
}

export function ScreenContainer({
  children,
  edges = ['top', 'bottom'],
  scroll = false,
  horizontalPadding = Theme.spacing.lg,
  header,
  footer,
  backgroundLayer,
  backgroundColor = Theme.semanticColors.background,
  style,
  contentContainerStyle,
  keyboardAvoiding = true,
  testID,
}: ScreenContainerProps): React.ReactElement {
  const insets = useSafeAreaInsets();

  const padTop = edges.includes('top') ? insets.top : 0;
  const padBottom = edges.includes('bottom') ? Math.max(insets.bottom, Theme.spacing.sm) : 0;
  const padLeft = edges.includes('left') ? insets.left : 0;
  const padRight = edges.includes('right') ? insets.right : 0;

  const body = scroll ? (
    <ScrollView
      style={{ flex: 1 }}
      contentContainerStyle={[
        {
          paddingHorizontal: horizontalPadding,
          paddingTop: header ? Theme.spacing.sm : Theme.spacing.md,
          paddingBottom: footer ? Theme.spacing.lg : Theme.spacing.xl,
          flexGrow: 1,
        },
        contentContainerStyle,
      ]}
      keyboardShouldPersistTaps="handled"
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  ) : (
    <View
      style={[
        {
          flex: 1,
          paddingHorizontal: horizontalPadding,
        },
        contentContainerStyle,
      ]}
    >
      {children}
    </View>
  );

  const inner = (
    <View
      style={[
        {
          flex: 1,
          backgroundColor,
          paddingTop: padTop,
          paddingBottom: padBottom,
          paddingLeft: padLeft,
          paddingRight: padRight,
        },
        style,
      ]}
      testID={testID}
    >
      {backgroundLayer}
      {header}
      {body}
      {footer}
    </View>
  );

  if (!keyboardAvoiding) {
    return inner;
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 0}
    >
      {inner}
    </KeyboardAvoidingView>
  );
}

export default ScreenContainer;
