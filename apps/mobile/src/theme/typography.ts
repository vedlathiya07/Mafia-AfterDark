/**
 * Mafia: After Dark - Typography System
 * Cinematic editorial serif for headings, clean sans-serif for UI
 */

import { Platform } from 'react-native';

// Font families - using system fonts as fallback, custom fonts loaded via expo-font or native
export const FontFamilies = {
  // Display/Heading - Cormorant Garamond editorial serif
  display: Platform.select({
    ios: 'CormorantGaramond-Regular',
    android: 'CormorantGaramond-Regular',
    default: 'serif',
  }),
  displayBold: Platform.select({
    ios: 'CormorantGaramond-Regular',
    android: 'CormorantGaramond-Regular',
    default: 'serif',
  }),
  displayMedium: Platform.select({
    ios: 'CormorantGaramond-Regular',
    android: 'CormorantGaramond-Regular',
    default: 'serif',
  }),

  // UI/Body - Inter clean sans-serif
  ui: Platform.select({
    ios: 'Inter-Regular',
    android: 'Inter-Regular',
    default: 'sans-serif',
  }),
  uiMedium: Platform.select({
    ios: 'Inter-Regular',
    android: 'Inter-Regular',
    default: 'sans-serif-medium',
  }),
  uiSemiBold: Platform.select({
    ios: 'Inter-Regular',
    android: 'Inter-Regular',
    default: 'sans-serif-medium',
  }),
  uiBold: Platform.select({
    ios: 'Inter-Regular',
    android: 'Inter-Regular',
    default: 'sans-serif-bold',
  }),

  // Monospace / tabular numbers
  mono: Platform.select({
    ios: 'Inter-Regular',
    android: 'Inter-Regular',
    default: 'monospace',
  }),
  monoMedium: Platform.select({
    ios: 'Inter-Regular',
    android: 'Inter-Regular',
    default: 'monospace',
  }),
  monoBold: Platform.select({
    ios: 'Inter-Regular',
    android: 'Inter-Regular',
    default: 'monospace',
  }),

  // Hindi/Gujarati support
  indic: Platform.select({
    ios: 'NotoSansDevanagari-Regular',
    android: 'NotoSansDevanagari-Regular',
    default: 'sans-serif',
  }),
  indicMedium: Platform.select({
    ios: 'NotoSansDevanagari-Regular',
    android: 'NotoSansDevanagari-Regular',
    default: 'sans-serif-medium',
  }),
  indicBold: Platform.select({
    ios: 'NotoSansDevanagari-Regular',
    android: 'NotoSansDevanagari-Regular',
    default: 'sans-serif-bold',
  }),
  gujarati: Platform.select({
    ios: 'NotoSansGujarati-Regular',
    android: 'NotoSansGujarati-Regular',
    default: 'sans-serif',
  }),
  gujaratiMedium: Platform.select({
    ios: 'NotoSansGujarati-Regular',
    android: 'NotoSansGujarati-Regular',
    default: 'sans-serif-medium',
  }),
  gujaratiBold: Platform.select({
    ios: 'NotoSansGujarati-Regular',
    android: 'NotoSansGujarati-Regular',
    default: 'sans-serif-bold',
  }),
} as const;

// Font sizes - modular scale
export const FontSizes = {
  // Display sizes
  displayXL: 40,
  displayLG: 32,
  displayMD: 26,
  displaySM: 22,

  // Heading sizes
  h1: 28,
  h2: 24,
  h3: 20,
  h4: 18,
  h5: 16,
  h6: 14,

  // Body sizes
  bodyLG: 18,
  bodyMD: 16,
  bodySM: 14,
  bodyXS: 12,

  // UI sizes
  buttonLG: 16,
  buttonMD: 14,
  buttonSM: 13,
  labelMD: 13,
  labelSM: 12,
  labelXS: 11,

  // Special
  timerLG: 48,
  timerMD: 36,
  timerSM: 24,
  codeLG: 18,
  codeMD: 14,
  codeSM: 12,
} as const;

// Line heights
export const LineHeights = {
  displayXL: 48,
  displayLG: 40,
  displayMD: 34,
  displaySM: 28,
  h1: 36,
  h2: 32,
  h3: 28,
  h4: 26,
  h5: 24,
  h6: 22,
  bodyLG: 28,
  bodyMD: 24,
  bodySM: 21,
  bodyXS: 18,
  buttonLG: 22,
  buttonMD: 20,
  buttonSM: 18,
  labelMD: 18,
  labelSM: 16,
  labelXS: 14,
  timerLG: 56,
  timerMD: 44,
  timerSM: 32,
  codeLG: 26,
  codeMD: 20,
  codeSM: 18,
  tight: 1.2,
  normal: 1.5,
  relaxed: 1.75,
} as const;

// Font weights
export const FontWeights = {
  light: '300' as const,
  regular: '400' as const,
  medium: '500' as const,
  semiBold: '600' as const,
  bold: '700' as const,
  extraBold: '800' as const,
};

// Letter spacing - restrained editorial spacing, normal for UI readability
export const LetterSpacing = {
  tight: -0.25,
  normal: 0,
  wide: 0.25,
  wider: 0.5,
  widest: 1,
  display: 0.75,
  button: 0.2,
  code: 0,
  timer: 1,
} as const;

// Typography tokens - complete style definitions
export const Typography = {
  // Brand/Logo
  brandTitle: {
    fontFamily: FontFamilies.displayBold,
    fontSize: FontSizes.displayLG,
    lineHeight: LineHeights.displayLG,
    letterSpacing: LetterSpacing.display,
    fontWeight: FontWeights.bold,
  },
  brandTitleSmall: {
    fontFamily: FontFamilies.displayMedium,
    fontSize: FontSizes.displaySM,
    lineHeight: LineHeights.displaySM,
    letterSpacing: LetterSpacing.display,
    fontWeight: FontWeights.semiBold,
  },

  // Screen titles
  screenTitle: {
    fontFamily: FontFamilies.displayMedium,
    fontSize: FontSizes.h1,
    lineHeight: LineHeights.h1,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.semiBold,
  },
  screenTitleSmall: {
    fontFamily: FontFamilies.displayMedium,
    fontSize: FontSizes.h2,
    lineHeight: LineHeights.h2,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.semiBold,
  },

  // Cinematic announcements
  cinematicAnnouncement: {
    fontFamily: FontFamilies.displayBold,
    fontSize: FontSizes.displayMD,
    lineHeight: LineHeights.displayMD,
    letterSpacing: LetterSpacing.wide,
    fontWeight: FontWeights.bold,
  },
  cinematicSubtext: {
    fontFamily: FontFamilies.displayMedium,
    fontSize: FontSizes.h4,
    lineHeight: LineHeights.h4,
    letterSpacing: LetterSpacing.wider,
    fontWeight: FontWeights.medium,
  },

  // Section headings
  sectionHeading: {
    fontFamily: FontFamilies.uiSemiBold,
    fontSize: FontSizes.h4,
    lineHeight: LineHeights.h4,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.semiBold,
  },
  sectionHeadingSmall: {
    fontFamily: FontFamilies.uiSemiBold,
    fontSize: FontSizes.h5,
    lineHeight: LineHeights.h5,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.semiBold,
  },

  // Body text
  body: {
    fontFamily: FontFamilies.ui,
    fontSize: FontSizes.bodyMD,
    lineHeight: LineHeights.bodyMD,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.regular,
  },
  bodyLarge: {
    fontFamily: FontFamilies.ui,
    fontSize: FontSizes.bodyLG,
    lineHeight: LineHeights.bodyLG,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.regular,
  },
  bodySmall: {
    fontFamily: FontFamilies.ui,
    fontSize: FontSizes.bodySM,
    lineHeight: LineHeights.bodySM,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.regular,
  },
  bodyXSmall: {
    fontFamily: FontFamilies.ui,
    fontSize: FontSizes.bodyXS,
    lineHeight: LineHeights.bodyXS,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.regular,
  },

  // Secondary/muted text
  secondary: {
    fontFamily: FontFamilies.ui,
    fontSize: FontSizes.bodySM,
    lineHeight: LineHeights.bodySM,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.regular,
  },
  tertiary: {
    fontFamily: FontFamilies.ui,
    fontSize: FontSizes.bodyXS,
    lineHeight: LineHeights.bodyXS,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.regular,
  },

  // Button text
  buttonLarge: {
    fontFamily: FontFamilies.uiSemiBold,
    fontSize: FontSizes.buttonLG,
    lineHeight: LineHeights.buttonLG,
    letterSpacing: LetterSpacing.button,
    fontWeight: FontWeights.semiBold,
  },
  buttonMedium: {
    fontFamily: FontFamilies.uiSemiBold,
    fontSize: FontSizes.buttonMD,
    lineHeight: LineHeights.buttonMD,
    letterSpacing: LetterSpacing.button,
    fontWeight: FontWeights.semiBold,
  },
  buttonSmall: {
    fontFamily: FontFamilies.uiMedium,
    fontSize: FontSizes.buttonSM,
    lineHeight: LineHeights.buttonSM,
    letterSpacing: LetterSpacing.button,
    fontWeight: FontWeights.medium,
  },

  // Numeric / Timer
  timerLarge: {
    fontFamily: FontFamilies.monoBold,
    fontSize: FontSizes.timerLG,
    lineHeight: LineHeights.timerLG,
    letterSpacing: LetterSpacing.timer,
    fontWeight: FontWeights.bold,
  },
  timerMedium: {
    fontFamily: FontFamilies.monoBold,
    fontSize: FontSizes.timerMD,
    lineHeight: LineHeights.timerMD,
    letterSpacing: LetterSpacing.timer,
    fontWeight: FontWeights.bold,
  },
  timerSmall: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: FontSizes.timerSM,
    lineHeight: LineHeights.timerSM,
    letterSpacing: LetterSpacing.timer,
    fontWeight: FontWeights.medium,
  },
  numericLarge: {
    fontFamily: FontFamilies.monoBold,
    fontSize: FontSizes.codeLG,
    lineHeight: LineHeights.codeLG,
    letterSpacing: LetterSpacing.code,
    fontWeight: FontWeights.bold,
  },
  numericMedium: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: FontSizes.codeMD,
    lineHeight: LineHeights.codeMD,
    letterSpacing: LetterSpacing.code,
    fontWeight: FontWeights.medium,
  },
  numericSmall: {
    fontFamily: FontFamilies.monoMedium,
    fontSize: FontSizes.codeSM,
    lineHeight: LineHeights.codeSM,
    letterSpacing: LetterSpacing.code,
    fontWeight: FontWeights.medium,
  },

  // Labels and metadata
  label: {
    fontFamily: FontFamilies.uiMedium,
    fontSize: FontSizes.labelMD,
    lineHeight: LineHeights.labelMD,
    letterSpacing: LetterSpacing.wide,
    fontWeight: FontWeights.medium,
  },
  labelSmall: {
    fontFamily: FontFamilies.uiMedium,
    fontSize: FontSizes.labelSM,
    lineHeight: LineHeights.labelSM,
    letterSpacing: LetterSpacing.wide,
    fontWeight: FontWeights.medium,
  },
  labelXSmall: {
    fontFamily: FontFamilies.uiMedium,
    fontSize: FontSizes.labelXS,
    lineHeight: LineHeights.labelXS,
    letterSpacing: LetterSpacing.wide,
    fontWeight: FontWeights.medium,
  },

  // Role descriptions
  roleName: {
    fontFamily: FontFamilies.displayMedium,
    fontSize: FontSizes.h3,
    lineHeight: LineHeights.h3,
    letterSpacing: LetterSpacing.wide,
    fontWeight: FontWeights.semiBold,
  },
  roleDescription: {
    fontFamily: FontFamilies.ui,
    fontSize: FontSizes.bodySM,
    lineHeight: LineHeights.bodySM,
    letterSpacing: LetterSpacing.normal,
    fontWeight: FontWeights.regular,
  },

  // Indic language variants
  indic: {
    body: {
      fontFamily: FontFamilies.indic,
      fontSize: FontSizes.bodyMD,
      lineHeight: LineHeights.bodyMD,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeights.regular,
    },
    bodySmall: {
      fontFamily: FontFamilies.indic,
      fontSize: FontSizes.bodySM,
      lineHeight: LineHeights.bodySM,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeights.regular,
    },
    heading: {
      fontFamily: FontFamilies.indicBold,
      fontSize: FontSizes.h4,
      lineHeight: LineHeights.h4,
      letterSpacing: LetterSpacing.wide,
      fontWeight: FontWeights.bold,
    },
    button: {
      fontFamily: FontFamilies.indicMedium,
      fontSize: FontSizes.buttonMD,
      lineHeight: LineHeights.buttonMD,
      letterSpacing: LetterSpacing.button,
      fontWeight: FontWeights.medium,
    },
  },
  gujarati: {
    body: {
      fontFamily: FontFamilies.gujarati,
      fontSize: FontSizes.bodyMD,
      lineHeight: LineHeights.bodyMD,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeights.regular,
    },
    bodySmall: {
      fontFamily: FontFamilies.gujarati,
      fontSize: FontSizes.bodySM,
      lineHeight: LineHeights.bodySM,
      letterSpacing: LetterSpacing.normal,
      fontWeight: FontWeights.regular,
    },
    heading: {
      fontFamily: FontFamilies.gujaratiBold,
      fontSize: FontSizes.h4,
      lineHeight: LineHeights.h4,
      letterSpacing: LetterSpacing.wide,
      fontWeight: FontWeights.bold,
    },
    button: {
      fontFamily: FontFamilies.gujaratiMedium,
      fontSize: FontSizes.buttonMD,
      lineHeight: LineHeights.buttonMD,
      letterSpacing: LetterSpacing.button,
      fontWeight: FontWeights.medium,
    },
  },
} as const;

export type TypographyKey = keyof typeof Typography;
export type FontFamilyKey = keyof typeof FontFamilies;