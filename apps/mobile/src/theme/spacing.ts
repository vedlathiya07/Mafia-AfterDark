/**
 * Mafia: After Dark - Spacing, Sizing & Layout Tokens
 * Consistent spacing system based on 4dp baseline grid
 */

// Base unit: 4dp
export const BaseUnit = 4;

// Spacing scale
export const Spacing = {
  none: 0,
  xs: BaseUnit * 1,      // 4
  sm: BaseUnit * 2,      // 8
  md: BaseUnit * 3,      // 12
  lg: BaseUnit * 4,      // 16
  xl: BaseUnit * 5,      // 20
  xxl: BaseUnit * 6,     // 24
  xxxl: BaseUnit * 8,    // 32
  huge: BaseUnit * 10,   // 40
  massive: BaseUnit * 12, // 48
  giant: BaseUnit * 16,  // 64
} as const;

// Semantic spacing
export const SemanticSpacing = {
  // Component internal padding
  paddingXS: Spacing.xs,
  paddingSM: Spacing.sm,
  paddingMD: Spacing.md,
  paddingLG: Spacing.lg,
  paddingXL: Spacing.xl,

  // Screen padding
  screenPaddingHorizontal: Spacing.lg,
  screenPaddingVertical: Spacing.lg,
  screenPaddingHorizontalLarge: Spacing.xl,
  screenPaddingVerticalLarge: Spacing.xxl,

  // Component gaps
  gapXS: Spacing.xs,
  gapSM: Spacing.sm,
  gapMD: Spacing.md,
  gapLG: Spacing.lg,
  gapXL: Spacing.xl,

  // Section spacing
  sectionGap: Spacing.xxl,
  sectionGapLarge: Spacing.huge,

  // Element spacing
  elementGap: Spacing.md,
  elementGapSmall: Spacing.sm,
  elementGapLarge: Spacing.lg,

  // Inset spacing
  insetSM: Spacing.sm,
  insetMD: Spacing.md,
  insetLG: Spacing.lg,

  // List/item spacing
  listItemGap: Spacing.md,
  listSectionGap: Spacing.xl,
} as const;

// Border radius - restrained, not fully rounded
export const BorderRadius = {
  none: 0,
  xs: 4,    // Small controls
  sm: 6,    // Inputs, small buttons
  md: 8,    // Main buttons
  lg: 10,   // Panels, cards
  xl: 12,   // Large panels
  xxl: 16,  // Modals, bottom sheets
  round: 9999, // Circular only: avatars, mic button
} as const;

// Border widths
export const BorderWidth = {
  none: 0,
  hairline: 0.5,
  thin: 1,
  default: 1.5,
  thick: 2,
  focus: 2,
} as const;

// Component heights
export const Heights = {
  // Buttons
  buttonXS: 36,
  buttonSM: 40,
  buttonMD: 48,
  buttonLG: 56,
  buttonXL: 64,

  // Inputs
  inputSM: 40,
  inputMD: 48,
  inputLG: 56,

  // Navigation
  tabBar: 64,
  header: 56,
  headerLarge: 72,

  // Bottom sheets
  bottomSheetHandle: 24,
  bottomSheetPeek: 120,

  // Avatars
  avatarXS: 24,
  avatarSM: 32,
  avatarMD: 40,
  avatarLG: 56,
  avatarXL: 72,
  avatarXXL: 96,

  // Icons
  iconXS: 16,
  iconSM: 20,
  iconMD: 24,
  iconLG: 28,
  iconXL: 32,
  iconXXL: 40,

  // Special
  micButton: 56,
  phaseIndicator: 32,
} as const;

// Component widths
export const Widths = {
  // Buttons
  buttonMin: 88,
  buttonMinLarge: 120,

  // Inputs
  inputMin: 120,

  // Avatars (same as heights for circular)
  avatarXS: Heights.avatarXS,
  avatarSM: Heights.avatarSM,
  avatarMD: Heights.avatarMD,
  avatarLG: Heights.avatarLG,
  avatarXL: Heights.avatarXL,
  avatarXXL: Heights.avatarXXL,

  // Dropdown
  dropdownMin: 160,

  // Modal/Bottom sheet
  modalMaxWidth: '90%',
  bottomSheetMaxWidth: '100%',
} as const;

// Icon sizes (separate from heights for clarity)
export const IconSizes = {
  xs: 14,
  sm: 18,
  md: 22,
  lg: 26,
  xl: 30,
  xxl: 36,
} as const;

// Touch targets - minimum 48x48dp for accessibility
export const TouchTargets = {
  minimum: 48,
  comfortable: 52,
  generous: 56,
} as const;

// Z-index layers
export const ZIndex = {
  base: 0,
  dropdown: 100,
  sticky: 200,
  modal: 300,
  bottomSheet: 400,
  toast: 500,
  tooltip: 600,
  loading: 700,
  overlay: 800,
} as const;

// Screen breakpoints (for responsive design)
export const Breakpoints = {
  sm: 360,
  md: 480,
  lg: 768,
  xl: 1024,
} as const;

// Safe area insets (will be populated at runtime)
export const SafeArea = {
  top: 0,
  bottom: 0,
  left: 0,
  right: 0,
} as const;

export type SpacingKey = keyof typeof Spacing;
export type SemanticSpacingKey = keyof typeof SemanticSpacing;
export type BorderRadiusKey = keyof typeof BorderRadius;
export type BorderWidthKey = keyof typeof BorderWidth;
export type HeightKey = keyof typeof Heights;
export type WidthKey = keyof typeof Widths;
export type IconSizeKey = keyof typeof IconSizes;