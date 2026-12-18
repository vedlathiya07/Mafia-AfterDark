/**
 * Mafia: After Dark - Color System
 * Cinematic noir color palette with faction-specific accents
 */

export const Colors = {
  // Core noir surfaces
  obsidian: '#0D0E11',        // Deep background
  midnight: '#14151A',        // Primary surface
  graphite: '#202127',        // Elevated surfaces
  charcoal: '#2A2B32',        // Higher elevation surfaces
  slate: '#34353D',           // Dividers, borders

  // Brand accents
  antiqueGold: '#C4A36A',     // Primary brand accent
  champagne: '#DCC7A0',       // Refined highlights
  paleGold: '#E8D5B7',        // Subtle gold text
  mutedGold: '#A68B5A',       // Disabled gold

  // Text
  ivory: '#E8E2D7',           // Primary text
  ivoryDim: '#C8C2B7',        // Secondary text
  ash: '#99989D',             // Tertiary text
  ashDim: '#7A7980',          // Muted text
  charcoalText: '#4A4B52',    // Disabled text

  // Faction identities
  deepWine: '#54252D',        // Mafia visual identity
  deepWineLight: '#7A3A45',   // Mafia highlight
  deepWineGlow: '#9B4A58',    // Mafia glow accent
  steelBlue: '#536779',       // Town visual identity
  steelBlueLight: '#6B8AA3',  // Town highlight
  steelBlueGlow: '#8AA4C8',   // Town glow accent
  mutedBronze: '#8D7757',     // Neutral visual identity
  mutedBronzeLight: '#A69273', // Neutral highlight
  mutedBronzeGlow: '#C4AD8A',  // Neutral glow accent

  // Semantic colors (restrained, not generic)
  success: '#6B8E5E',         // Muted green for confirmations
  successLight: '#8AB87A',
  warning: '#B8954E',         // Gold-amber for warnings
  warningLight: '#D4B36E',
  error: '#8B4A4A',           // Muted wine for errors
  errorLight: '#A85E5E',
  info: '#5A7A9A',            // Muted blue for info
  infoLight: '#7A9CC8',

  // Overlay and shadows
  overlay: 'rgba(13, 14, 17, 0.85)',
  overlayLight: 'rgba(13, 14, 17, 0.6)',
  shadow: 'rgba(0, 0, 0, 0.4)',
  shadowStrong: 'rgba(0, 0, 0, 0.6)',

  // Transparent variants
  transparent: 'transparent',
  goldTransparent: 'rgba(196, 163, 106, 0.15)',
  wineTransparent: 'rgba(84, 37, 45, 0.15)',
  blueTransparent: 'rgba(83, 103, 121, 0.15)',
  bronzeTransparent: 'rgba(141, 119, 87, 0.15)',
} as const;

export type ColorKey = keyof typeof Colors;

// Semantic color mappings for easier usage
export const SemanticColors = {
  // Backgrounds
  background: Colors.obsidian,
  surface: Colors.midnight,
  surfaceElevated: Colors.graphite,
  surfaceHigh: Colors.charcoal,
  surfaceOverlay: Colors.slate,

  // Text
  textPrimary: Colors.ivory,
  textSecondary: Colors.ivoryDim,
  textTertiary: Colors.ash,
  textMuted: Colors.ashDim,
  textDisabled: Colors.charcoalText,
  textInverse: Colors.obsidian,

  // Brand
  brandPrimary: Colors.antiqueGold,
  brandHighlight: Colors.champagne,
  brandSubtle: Colors.paleGold,
  brandDisabled: Colors.mutedGold,

  // Borders
  borderSubtle: Colors.slate,
  borderDefault: Colors.charcoal,
  borderFocus: Colors.antiqueGold,
  borderError: Colors.error,

  // Faction colors
  faction: {
    mafia: {
      primary: Colors.deepWine,
      light: Colors.deepWineLight,
      glow: Colors.deepWineGlow,
      transparent: Colors.wineTransparent,
      text: Colors.champagne,
    },
    town: {
      primary: Colors.steelBlue,
      light: Colors.steelBlueLight,
      glow: Colors.steelBlueGlow,
      transparent: Colors.blueTransparent,
      text: Colors.champagne,
    },
    neutral: {
      primary: Colors.mutedBronze,
      light: Colors.mutedBronzeLight,
      glow: Colors.mutedBronzeGlow,
      transparent: Colors.bronzeTransparent,
      text: Colors.champagne,
    },
  },

  // Status (restrained)
  status: {
    success: Colors.success,
    successLight: Colors.successLight,
    warning: Colors.warning,
    warningLight: Colors.warningLight,
    error: Colors.error,
    errorLight: Colors.errorLight,
    info: Colors.info,
    infoLight: Colors.infoLight,
  },

  // Overlays
  overlay: Colors.overlay,
  overlayLight: Colors.overlayLight,

  // Shadows
  shadow: Colors.shadow,
  shadowStrong: Colors.shadowStrong,
} as const;

export type SemanticColorKey = keyof typeof SemanticColors;

// Phase-specific atmospheric colors
export const PhaseColors = {
  lobby: {
    background: Colors.obsidian,
    surface: Colors.midnight,
    accent: Colors.antiqueGold,
    glow: Colors.champagne,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  'role-assignment': {
    background: Colors.obsidian,
    surface: Colors.midnight,
    accent: Colors.antiqueGold,
    glow: Colors.champagne,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  'role-reveal': {
    background: '#1A1618',
    surface: '#241E20',
    accent: Colors.antiqueGold,
    glow: Colors.champagne,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  night: {
    background: Colors.obsidian,
    surface: Colors.midnight,
    accent: Colors.deepWine,
    glow: Colors.deepWineGlow,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  dawn: {
    background: '#1A1816',
    surface: '#24211E',
    accent: Colors.mutedBronze,
    glow: Colors.mutedBronzeGlow,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  morning: {
    background: '#1E1D1A',
    surface: '#282622',
    accent: Colors.steelBlue,
    glow: Colors.steelBlueGlow,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  discussion: {
    background: '#1A1C20',
    surface: '#24262C',
    accent: Colors.steelBlue,
    glow: Colors.steelBlueGlow,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  voting: {
    background: '#181618',
    surface: '#221E20',
    accent: Colors.antiqueGold,
    glow: Colors.champagne,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  revoting: {
    background: '#181618',
    surface: '#221E20',
    accent: Colors.warning,
    glow: Colors.warningLight,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  elimination: {
    background: '#1A1010',
    surface: '#241818',
    accent: Colors.error,
    glow: Colors.errorLight,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  'win-evaluation': {
    background: '#161816',
    surface: '#1E241E',
    accent: Colors.success,
    glow: Colors.successLight,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  results: {
    background: Colors.obsidian,
    surface: Colors.midnight,
    accent: Colors.antiqueGold,
    glow: Colors.champagne,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
  rematch: {
    background: Colors.obsidian,
    surface: Colors.midnight,
    accent: Colors.antiqueGold,
    glow: Colors.champagne,
    text: Colors.ivory,
    textMuted: Colors.ash,
  },
} as const;

export type PhaseKey = keyof typeof PhaseColors;