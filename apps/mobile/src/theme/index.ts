/**
 * Mafia: After Dark - Design System Theme
 * Complete export of all design tokens
 */

export * from './colors';
export * from './typography';
export * from './spacing';
export * from './animations';

// Complete theme object for easy access
import { Colors, SemanticColors, PhaseColors } from './colors';
import { Typography, FontFamilies, FontSizes, LineHeights, FontWeights, LetterSpacing } from './typography';
import { Spacing, SemanticSpacing, BorderRadius, BorderWidth, Heights, Widths, IconSizes, TouchTargets, ZIndex, Breakpoints } from './spacing';
import { Duration, Easings, Stagger, AnimationPresets, ReducedMotion, SharedTransitions, Keyframes } from './animations';

export const Theme = {
  colors: Colors,
  semanticColors: SemanticColors,
  phaseColors: PhaseColors,
  typography: Typography,
  fontFamilies: FontFamilies,
  fontSizes: FontSizes,
  lineHeights: LineHeights,
  fontWeights: FontWeights,
  letterSpacing: LetterSpacing,
  spacing: Spacing,
  semanticSpacing: SemanticSpacing,
  borderRadius: BorderRadius,
  borderWidth: BorderWidth,
  heights: Heights,
  widths: Widths,
  iconSizes: IconSizes,
  touchTargets: TouchTargets,
  zIndex: ZIndex,
  breakpoints: Breakpoints,
  duration: Duration,
  easings: Easings,
  stagger: Stagger,
  animationPresets: AnimationPresets,
  reducedMotion: ReducedMotion,
  sharedTransitions: SharedTransitions,
  keyframes: Keyframes,
} as const;

export type Theme = typeof Theme;

// Theme context type for React context
export interface ThemeContextType {
  theme: Theme;
  isDark: boolean; // Always true for noir theme
  reducedMotion: boolean;
  setReducedMotion: (enabled: boolean) => void;
}

// Default theme instance
export const defaultTheme = Theme;