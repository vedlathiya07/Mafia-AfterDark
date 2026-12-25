/**
 * Mafia: After Dark - ScreenContainer Primitive
 * Unified edge-to-edge layout shell:
 * - Full-window backgroundLayer renders edge-to-edge behind Android system bars & cutouts.
 * - Foreground content layer independently applies top, bottom, and horizontal safe-area insets.
 * - Subtle top readability scrim keeps system status bar icons legible without any hard seam.
 */

import React from 'react';
import {
  View,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  StyleProp,
  ViewStyle,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { Theme } from '../../theme';

export type SafeAreaEdge = 'top' | 'bottom' | 'left' | 'right';

export interface ScreenContainerProps {
  children: React.ReactNode;
  /** Which safe-area edges to pad for foreground content (default: ['top', 'bottom', 'left', 'right']) */
  edges?: SafeAreaEdge[];
  /** Enable vertical scrolling (default: false) */
  scroll?: boolean;
  /** Horizontal padding (default: 20dp) */
  horizontalPadding?: number;
  /** Optional sticky header rendered above scroll area */
  header?: React.ReactNode;
  /** Optional sticky footer rendered above bottom safe area */
  footer?: React.ReactNode;
  /** Optional atmospheric background layer rendered full-bleed behind system bars */
  backgroundLayer?: React.ReactNode;
  /** Background color override */
  backgroundColor?: string;
  /** Show subtle top status-bar readability scrim when backgroundLayer is present (default: true) */
  topScrim?: boolean;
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
  edges = ['top', 'bottom', 'left', 'right'],
  scroll = false,
  horizontalPadding = Theme.spacing.lg,
  header,
  footer,
  backgroundLayer,
  backgroundColor = Theme.semanticColors.background,
  topScrim = true,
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

  const scrimHeight = Math.max(insets.top + 36, 64);

  const inner = (
    <View style={[{ flex: 1, backgroundColor }, style]} testID={testID}>
      {/* Full-window edge-to-edge background layer behind system bars */}
      {backgroundLayer ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="none">
          {backgroundLayer}
          {topScrim && (
            <View
              style={{
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                height: scrimHeight,
              }}
              pointerEvents="none"
            >
              <Svg width="100%" height={scrimHeight}>
                <Defs>
                  <LinearGradient id="edge_top_scrim" x1="0%" y1="0%" x2="0%" y2="100%">
                    <Stop offset="0%" stopColor="#08090C" stopOpacity="0.68" />
                    <Stop offset="55%" stopColor="#08090C" stopOpacity="0.28" />
                    <Stop offset="100%" stopColor="#08090C" stopOpacity="0" />
                  </LinearGradient>
                </Defs>
                <Rect x="0" y="0" width="100%" height={scrimHeight} fill="url(#edge_top_scrim)" />
              </Svg>
            </View>
          )}
        </View>
      ) : null}

      {/* Foreground content layer independently respecting safe-area insets */}
      <View
        style={{
          flex: 1,
          paddingTop: padTop,
          paddingBottom: padBottom,
          paddingLeft: padLeft,
          paddingRight: padRight,
        }}
      >
        {header}
        {body}
        {footer}
      </View>
    </View>
  );

  if (!keyboardAvoiding) {
    return inner;
  }

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={0}
    >
      {inner}
    </KeyboardAvoidingView>
  );
}

export default ScreenContainer;
