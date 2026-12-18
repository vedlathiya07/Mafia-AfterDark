/**
 * Mafia: After Dark - Animation & Motion Design System
 * Centralized motion tokens for consistent, premium feel
 */

import { Easing } from 'react-native-reanimated';

// Duration tokens (milliseconds)
export const Duration = {
  instant: 0,
  micro: 80,
  fast: 120,
  normal: 180,
  moderate: 240,
  slow: 320,
  slower: 400,
  cinematic: 600,
  cinematicLong: 900,
  cinematicExtra: 1200,
  phaseTransition: 500,
  reveal: 800,
  revealLong: 1100,
} as const;

// Easing curves - carefully selected for premium feel
export const Easings = {
  // Standard material-style
  standard: Easing.out(Easing.cubic),
  standardIn: Easing.in(Easing.cubic),
  standardInOut: Easing.inOut(Easing.cubic),

  // Spring-like but with easing
  easeOutBack: Easing.out(Easing.back(1.2)),
  easeOutBackStrong: Easing.out(Easing.back(1.5)),
  easeInBack: Easing.in(Easing.back(1.2)),

  // Smooth, premium curves
  smooth: Easing.bezier(0.25, 0.1, 0.25, 1),
  smoothOut: Easing.bezier(0, 0, 0.2, 1),
  smoothIn: Easing.bezier(0.4, 0, 1, 1),
  smoothInOut: Easing.bezier(0.4, 0, 0.2, 1),

  // Snappy, responsive
  snappy: Easing.bezier(0.2, 0, 0, 1),
  snappyOut: Easing.bezier(0, 0, 0.2, 1),
  snappyIn: Easing.bezier(0.4, 0, 1, 1),

  // Cinematic, dramatic
  cinematic: Easing.bezier(0.16, 1, 0.3, 1),
  cinematicOut: Easing.bezier(0, 0.55, 0.45, 1),
  cinematicIn: Easing.bezier(0.55, 0, 1, 0.45),
  dramatic: Easing.bezier(0.23, 1, 0.32, 1),

  // Spring configurations (for Reanimated withSpring)
  spring: {
    gentle: { damping: 20, stiffness: 150, mass: 1 },
    smooth: { damping: 18, stiffness: 180, mass: 1 },
    snappy: { damping: 15, stiffness: 220, mass: 1 },
    bouncy: { damping: 12, stiffness: 200, mass: 1 },
    veryBouncy: { damping: 10, stiffness: 250, mass: 1 },
    stiff: { damping: 25, stiffness: 300, mass: 1 },
    heavy: { damping: 30, stiffness: 200, mass: 1.5 },
  },

  // Decay for momentum
  decay: { deceleration: 0.998 },
} as const;

// Stagger timing
export const Stagger = {
  fast: 30,
  normal: 50,
  slow: 80,
  cinematic: 100,
  listItem: 40,
  gridItem: 60,
} as const;

// Reduced motion alternatives
export const ReducedMotion = {
  duration: Duration.fast,
  easing: Easings.smoothOut,
  stagger: 0,
  spring: { damping: 100, stiffness: 1000, mass: 1 }, // Nearly instant
} as const;

// Animation presets for common interactions
export const AnimationPresets = {
  // Micro-interactions
  buttonPress: {
    duration: Duration.micro,
    easing: Easings.snappy,
    scale: 0.96,
  },
  buttonRelease: {
    duration: Duration.fast,
    easing: Easings.easeOutBack,
    scale: 1,
  },
  iconTap: {
    duration: Duration.micro,
    easing: Easings.snappy,
    scale: 0.9,
  },
  quantityIncrement: {
    duration: Duration.micro,
    easing: Easings.snappy,
    scale: 0.96,
  },
  checkboxToggle: {
    duration: Duration.normal,
    easing: Easings.easeOutBack,
  },
  toggleSwitch: {
    duration: Duration.moderate,
    easing: Easings.smooth,
  },
  dropdownChevron: {
    duration: Duration.normal,
    easing: Easings.smooth,
  },
  dropdownTransition: {
    duration: Duration.moderate,
    easing: Easings.smoothOut,
  },
  tabSwitch: {
    duration: Duration.normal,
    easing: Easings.smooth,
  },
  inputFocus: {
    duration: Duration.fast,
    easing: Easings.smoothOut,
    borderColor: true,
    shadow: true,
  },
  inputBlur: {
    duration: Duration.normal,
    easing: Easings.smoothIn,
  },

  // Screen transitions
  screenPush: {
    duration: Duration.slow,
    easing: Easings.smooth,
  },
  screenPop: {
    duration: Duration.normal,
    easing: Easings.smoothOut,
  },
  screenReplace: {
    duration: Duration.moderate,
    easing: Easings.smooth,
  },
  modalEnter: {
    duration: Duration.moderate,
    easing: Easings.smoothOut,
    overlayDuration: Duration.fast,
  },
  modalExit: {
    duration: Duration.fast,
    easing: Easings.smoothIn,
    overlayDuration: Duration.fast,
  },
  bottomSheetEnter: {
    duration: Duration.slower,
    easing: Easings.smoothOut,
    overlayDuration: Duration.normal,
  },
  bottomSheetExit: {
    duration: Duration.moderate,
    easing: Easings.smoothIn,
    overlayDuration: Duration.fast,
  },

  // Lists and items
  listItemEnter: {
    duration: Duration.moderate,
    easing: Easings.smoothOut,
    stagger: Stagger.listItem,
  },
  listItemExit: {
    duration: Duration.fast,
    easing: Easings.smoothIn,
  },
  listItemReorder: {
    duration: Duration.normal,
    easing: Easings.smooth,
  },

  // Gameplay specific
  phaseTransition: {
    duration: Duration.phaseTransition,
    easing: Easings.cinematic,
  },
  phaseTransitionOverlay: {
    duration: Duration.cinematic,
    easing: Easings.cinematicOut,
  },
  roleReveal: {
    duration: Duration.reveal,
    easing: Easings.dramatic,
    stagger: Stagger.cinematic,
  },
  roleRevealLong: {
    duration: Duration.revealLong,
    easing: Easings.dramatic,
    stagger: Stagger.cinematic,
  },
  targetSelect: {
    duration: Duration.fast,
    easing: Easings.snappy,
    scale: 1.02,
  },
  targetDeselect: {
    duration: Duration.normal,
    easing: Easings.smoothOut,
    scale: 1,
  },
  voteConfirm: {
    duration: Duration.moderate,
    easing: Easings.easeOutBack,
  },
  elimination: {
    duration: Duration.cinematicLong,
    easing: Easings.cinematic,
  },
  resultsReveal: {
    duration: Duration.cinematicExtra,
    easing: Easings.cinematic,
  },
  rematchTransition: {
    duration: Duration.slower,
    easing: Easings.smooth,
  },

  // Atmospheric
  fogDrift: {
    duration: 20000,
    easing: Easing.linear,
  },
  lightPulse: {
    duration: 3000,
    easing: Easing.inOut(Easing.quad),
  },
  shadowShift: {
    duration: 15000,
    easing: Easing.inOut(Easing.quad),
  },
  parallaxSlow: {
    duration: 8000,
    easing: Easing.inOut(Easing.quad),
  },
} as const;

// Shared transition configurations for Reanimated
export const SharedTransitions = {
  // For shared element transitions between screens
  roleCard: {
    duration: Duration.reveal,
    easing: Easings.dramatic,
  },
  playerAvatar: {
    duration: Duration.moderate,
    easing: Easings.smoothOut,
  },
  phaseIndicator: {
    duration: Duration.phaseTransition,
    easing: Easings.cinematic,
  },
} as const;

// Keyframe definitions for complex animations
export const Keyframes = {
  // Breathing/pulse animation
  breathe: [
    { transform: [{ scale: 1 }] },
    { transform: [{ scale: 1.02 }] },
    { transform: [{ scale: 1 }] },
  ],
  // Subtle glow pulse
  glowPulse: [
    { opacity: 0.3 },
    { opacity: 0.6 },
    { opacity: 0.3 },
  ],
  // Shimmer effect (numeric offsets in dp for RN 0.74.5 native transform compatibility)
  shimmer: [
    { transform: [{ translateX: -200 }] },
    { transform: [{ translateX: 200 }] },
  ],
  // Fade in up
  fadeInUp: [
    { opacity: 0, transform: [{ translateY: 20 }] },
    { opacity: 1, transform: [{ translateY: 0 }] },
  ],
  // Fade in down
  fadeInDown: [
    { opacity: 0, transform: [{ translateY: -20 }] },
    { opacity: 1, transform: [{ translateY: 0 }] },
  ],
  // Scale in
  scaleIn: [
    { opacity: 0, transform: [{ scale: 0.9 }] },
    { opacity: 1, transform: [{ scale: 1 }] },
  ],
  // Flip card
  flipIn: [
    { transform: [{ rotateY: '90deg' }] },
    { transform: [{ rotateY: '0deg' }] },
  ],
  flipOut: [
    { transform: [{ rotateY: '0deg' }] },
    { transform: [{ rotateY: '-90deg' }] },
  ],
} as const;

export type DurationKey = keyof typeof Duration;
export type EasingKey = keyof typeof Easings;
export type StaggerKey = keyof typeof Stagger;
export type AnimationPresetKey = keyof typeof AnimationPresets;