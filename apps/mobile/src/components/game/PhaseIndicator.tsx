/**
 * Mafia: After Dark - Phase Indicator
 * Animated phase display with faction-specific theming
 */

import React, { memo } from 'react';
import { ViewStyle, StyleProp } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import { Box } from '../primitives';
import { Text } from '../primitives';
import { Icon } from '../primitives';
import { Theme, AnimationPresets, PhaseColors } from '../../theme';

export type GamePhase =
  | 'lobby'
  | 'role-assignment'
  | 'role-reveal'
  | 'night'
  | 'dawn'
  | 'morning'
  | 'discussion'
  | 'voting'
  | 'revoting'
  | 'elimination'
  | 'win-evaluation'
  | 'results'
  | 'rematch';

export interface PhaseIndicatorProps {
  /** Current game phase */
  phase: GamePhase;
  /** Current round number */
  round?: number;
  /** Total rounds */
  totalRounds?: number;
  /** Variant */
  variant?: 'full' | 'compact' | 'minimal' | 'cinematic';
  /** Show round counter */
  showRound?: boolean;
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
}

const PHASE_CONFIG: Record<GamePhase, { label: string; shortLabel: string; icon: string; color: string }> = {
  lobby: { label: 'Lobby', shortLabel: 'Lobby', icon: 'account-group', color: 'brandPrimary' },
  'role-assignment': { label: 'Assigning Roles', shortLabel: 'Assign', icon: 'account-cog', color: 'brandPrimary' },
  'role-reveal': { label: 'Role Reveal', shortLabel: 'Reveal', icon: 'mask', color: 'brandPrimary' },
  night: { label: 'Night Phase', shortLabel: 'Night', icon: 'weather-night', color: 'faction-mafia-primary' },
  dawn: { label: 'Dawn', shortLabel: 'Dawn', icon: 'weather-sunset', color: 'faction-neutral-primary' },
  morning: { label: 'Morning', shortLabel: 'Morning', icon: 'weather-sunny', color: 'faction-town-primary' },
  discussion: { label: 'Discussion', shortLabel: 'Discuss', icon: 'chat', color: 'faction-town-primary' },
  voting: { label: 'Voting', shortLabel: 'Vote', icon: 'ballot', color: 'brandPrimary' },
  revoting: { label: 'Revoting', shortLabel: 'Revote', icon: 'ballot-recount', color: 'status-warning' },
  elimination: { label: 'Elimination', shortLabel: 'Eliminate', icon: 'skull', color: 'faction-mafia-primary' },
  'win-evaluation': { label: 'Evaluating', shortLabel: 'Evaluate', icon: 'scale-balance', color: 'brandPrimary' },
  results: { label: 'Results', shortLabel: 'Results', icon: 'trophy', color: 'brandPrimary' },
  rematch: { label: 'Rematch', shortLabel: 'Rematch', icon: 'replay', color: 'brandPrimary' },
};

export const PhaseIndicator = memo(
  ({
    phase,
    round,
    totalRounds,
    variant = 'full',
    showRound = true,
    style,
    testID,
  }: PhaseIndicatorProps) => {
    const theme = Theme as any;
    const config = PHASE_CONFIG[phase];
    const phaseColors = PhaseColors[phase === 'dawn' || phase === 'morning' ? 'dawn' : phase] || PhaseColors.night;

    const opacity = useSharedValue(0);
    const translateY = useSharedValue(20);
    const scale = useSharedValue(0.95);
    const bgOpacity = useSharedValue(0);

    const animatedStyle = useAnimatedStyle(() => ({
      opacity: opacity.value,
      transform: [{ translateY: translateY.value }, { scale: scale.value }],
      backgroundColor: interpolateColor(bgOpacity.value, [0, 1], ['transparent', phaseColors.surface]),
    }));

    const animatedTextStyle = useAnimatedStyle(() => ({
      color: interpolateColor(opacity.value, [0, 1], [theme.semanticColors.textMuted, phaseColors.accent]),
    }));

    React.useEffect(() => {
      opacity.value = withDelay(100, withTiming(1, { duration: AnimationPresets.phaseTransition.duration, easing: AnimationPresets.phaseTransition.easing }));
      translateY.value = withDelay(100, withSpring(0, AnimationPresets.phaseTransition));
      scale.value = withDelay(100, withSpring(1, AnimationPresets.phaseTransition));
      bgOpacity.value = withDelay(100, withTiming(1, { duration: AnimationPresets.phaseTransition.duration }));
    }, [phase]);

    if (variant === 'minimal') {
      return (
        <Animated.View style={animatedStyle}>
          <Box
            style={[
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.sm,
                paddingHorizontal: theme.spacing.md,
                paddingVertical: theme.spacing.xs,
                backgroundColor: phaseColors.surface,
                borderRadius: theme.borderRadius.md,
                borderWidth: theme.borderWidth.thin,
                borderColor: phaseColors.accent,
              },
              style,
            ]}
            testID={testID}
          >
            <Icon name={config.icon as any} size="sm" color={config.color as any} />
            <Text variant="labelSmall" style={{ color: phaseColors.accent, fontWeight: '600' }}>
              {config.shortLabel}
            </Text>
            {showRound && round && (
              <Text variant="labelSmall" style={{ color: theme.semanticColors.textMuted }}>
                Round {round}{totalRounds ? ` / ${totalRounds}` : ''}
              </Text>
            )}
          </Box>
        </Animated.View>
      );
    }

    if (variant === 'compact') {
      return (
        <Animated.View style={animatedStyle}>
          <Box
            style={[
              {
                flexDirection: 'row',
                alignItems: 'center',
                gap: theme.spacing.md,
                paddingHorizontal: theme.spacing.lg,
                paddingVertical: theme.spacing.sm,
                backgroundColor: phaseColors.surface,
                borderRadius: theme.borderRadius.lg,
                borderWidth: theme.borderWidth.thin,
                borderColor: phaseColors.accent,
              },
              style,
            ]}
            testID={testID}
          >
            <Box
              w={theme.heights.phaseIndicator}
              h={theme.heights.phaseIndicator}
              rounded="round"
              bg={config.color as any}
              align="center"
              justify="center"
            >
              <Icon name={config.icon as any} size="md" color="textInverse" />
            </Box>

            <Box flex={1}>
              <Text variant="sectionHeadingSmall" style={{ color: phaseColors.text }}>
                {config.label}
              </Text>
              {showRound && round && (
                <Text variant="labelSmall" style={{ color: phaseColors.textMuted, marginTop: 2 }}>
                  Round {round}{totalRounds ? ` of ${totalRounds}` : ''}
                </Text>
              )}
            </Box>

            {/* Phase progress indicator */}
            <Box
              w={60}
              h={4}
              rounded="round"
              bg="borderDefault"
              overflow="hidden"
            >
              <Box
                w={`${(round || 1) / (totalRounds || 1) * 100}%`}
                h="100%"
                rounded="round"
                bg={config.color as any}
              />
            </Box>
          </Box>
        </Animated.View>
      );
    }

    if (variant === 'cinematic') {
      return (
        <Animated.View style={animatedStyle}>
          <Box
            style={[
              {
                alignItems: 'center',
                paddingHorizontal: theme.spacing.xxl,
                paddingVertical: theme.spacing.xl,
              },
              style,
            ]}
            testID={testID}
          >
            {/* Phase icon with glow */}
            <Box
              w={100}
              h={100}
              rounded="round"
              bg={config.color as any}
              align="center"
              justify="center"
              style={{
                shadowColor: config.color,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.5,
                shadowRadius: 20,
                elevation: 10,
              }}
            >
              <Icon name={config.icon as any} size="xxl" color="textInverse" />
            </Box>

            <Box style={{ marginTop: theme.spacing.lg, alignItems: 'center' }}>
              <Animated.Text style={[
                {
                  fontSize: theme.fontSizes.displayMD,
                  fontFamily: theme.typography.cinematicAnnouncement.fontFamily,
                  fontWeight: theme.typography.cinematicAnnouncement.fontWeight,
                  letterSpacing: theme.typography.cinematicAnnouncement.letterSpacing,
                  color: phaseColors.text,
                },
                animatedTextStyle,
              ]}>
                {config.label}
              </Animated.Text>

              {showRound && round && (
                <Text
                  variant="cinematicSubtext"
                  style={{
                    color: phaseColors.textMuted,
                    marginTop: theme.spacing.sm,
                  }}
                >
                  Round {round}{totalRounds ? ` of ${totalRounds}` : ''}
                </Text>
              )}
            </Box>

            {/* Atmospheric line */}
            <Box
              style={{
                marginTop: theme.spacing.lg,
                width: '60%',
                height: 1,
                backgroundColor: phaseColors.accent,
                opacity: 0.3,
              }}
            />
          </Box>
        </Animated.View>
      );
    }

    // Full variant (default)
    return (
      <Animated.View style={animatedStyle}>
        <Box
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.lg,
              paddingHorizontal: theme.spacing.xl,
              paddingVertical: theme.spacing.lg,
              backgroundColor: phaseColors.surface,
              borderRadius: theme.borderRadius.xl,
              borderWidth: theme.borderWidth.thin,
              borderColor: phaseColors.accent,
              shadowColor: theme.shadow,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.2,
              shadowRadius: 12,
              elevation: 6,
            },
            style,
          ]}
          testID={testID}
        >
          {/* Phase icon container */}
          <Box
            w={theme.heights.phaseIndicator + 16}
            h={theme.heights.phaseIndicator + 16}
            rounded="round"
            bg={config.color as any}
            align="center"
            justify="center"
            style={{
              shadowColor: config.color,
              shadowOffset: { width: 0, height: 4 },
              shadowOpacity: 0.3,
              shadowRadius: 12,
              elevation: 8,
            }}
          >
            <Icon name={config.icon as any} size="xl" color="textInverse" />
          </Box>

          {/* Phase info */}
          <Box flex={1}>
            <Text variant="label" style={{ color: phaseColors.textMuted, textTransform: 'uppercase', letterSpacing: theme.letterSpacing.wider }}>
              Current Phase
            </Text>
            <Text variant="sectionHeading" style={{ color: phaseColors.text, marginTop: 2 }}>
              {config.label}
            </Text>
            {showRound && round && (
              <Text variant="bodySmall" style={{ color: phaseColors.textMuted, marginTop: 4 }}>
                Round {round}{totalRounds ? ` of ${totalRounds}` : ''}
              </Text>
            )}
          </Box>

          {/* Phase progress bar */}
          {showRound && totalRounds && totalRounds > 1 && (
            <Box style={{ width: 80, marginLeft: theme.spacing.lg }}>
              <Box
                h={6}
                rounded="round"
                bg="borderDefault"
                overflow="hidden"
              >
                <Box
                  w={`${round && totalRounds && totalRounds > 1 ? (round - 1) / (totalRounds - 1) * 100 : 0}%`}
                  h="100%"
                  rounded="round"
                  bg={config.color as any}
                />
              </Box>
              <Text variant="labelXSmall" style={{ color: phaseColors.textMuted, textAlign: 'right', marginTop: 4 }}>
                Progress
              </Text>
            </Box>
          )}
        </Box>
      </Animated.View>
    );
  }
);

PhaseIndicator.displayName = 'PhaseIndicator';

export default PhaseIndicator;