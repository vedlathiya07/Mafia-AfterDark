/**
 * Mafia: After Dark - Color System
 * Cinematic noir color palette with faction-specific accents
 */

export const Colors = {
  // Core noir surfaces
  obsidian: '#0B0D11',        // Midnight background
  midnight: '#11151A',        // Secondary background
  graphite: '#191E24',        // Elevated surface
  charcoal: '#222730',        // Higher elevation surfaces
  slate: '#30343B',           // Subtle borders, dividers

  // Brand accents
  antiqueGold: '#CBA66A',     // Antique gold primary accent
  champagne: '#E1C38B',       // Light gold highlights
  paleGold: '#EAE0CC',        // Subtle gold text
  mutedGold: '#7C6846',       // Muted gold border/accent

  // Text
  ivory: '#F3EFE6',           // Primary ivory text
  ivoryDim: '#B8B7B0',        // Secondary text
  ash: '#91959C',             // Muted text
  ashDim: '#7E828A',          // Subtle muted text
  charcoalText: '#91959C',    // Accessible disabled text on dark surfaces

  // Faction identities
  deepWine: '#82434B',        // Burgundy accent (Mafia)
  deepWineLight: '#9E5861',   // Mafia highlight
  deepWineGlow: '#B86E77',    // Mafia glow accent
  steelBlue: '#627D92',       // Steel blue accent (Town)
  steelBlueLight: '#7A97AD',  // Town highlight
  steelBlueGlow: '#95B1C7',   // Town glow accent
  mutedBronze: '#9A825E',     // Neutral visual identity
  mutedBronzeLight: '#B39B76', // Neutral highlight
  mutedBronzeGlow: '#CBB592',  // Neutral glow accent

  // Semantic colors (restrained, not generic)
  success: '#6E8F6B',         // Muted sage for confirmations
  successLight: '#8CB089',
  warning: '#C49A52',         // Warm amber-gold for warnings
  warningLight: '#DDB670',
  error: '#9E545B',           // Restrained burgundy for errors
  errorLight: '#B86E75',
  info: '#627D92',            // Steel blue for info
  infoLight: '#7F9BB0',

  // Overlay and shadows
  overlay: 'rgba(11, 13, 17, 0.88)',
  overlayLight: 'rgba(11, 13, 17, 0.65)',
  shadow: 'rgba(0, 0, 0, 0.45)',
  shadowStrong: 'rgba(0, 0, 0, 0.7)',

  // Transparent variants
  transparent: 'transparent',
  goldTransparent: 'rgba(203, 166, 106, 0.14)',
  wineTransparent: 'rgba(130, 67, 75, 0.16)',
  blueTransparent: 'rgba(98, 125, 146, 0.16)',
  bronzeTransparent: 'rgba(154, 130, 94, 0.16)',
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