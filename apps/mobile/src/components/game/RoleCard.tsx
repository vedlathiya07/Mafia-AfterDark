/**
 * Mafia: After Dark - Role Card
 * Cinematic role display with reveal animation
 */

import React, { memo, useEffect, useState } from 'react';
import { ViewStyle, StyleProp, ImageSourcePropType } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
  interpolate,
  runOnJS,
} from 'react-native-reanimated';
import { Box } from '../primitives';
import { Text } from '../primitives';
import { Icon } from '../primitives';
import { Button } from '../primitives';
import { Avatar } from '../primitives';
import { Theme, AnimationPresets, PhaseColors, SemanticColors } from '../../theme';
import { RolePortrait } from '../../artwork';
import { RoleId } from '@mafia-after-dark/shared';

export type Faction = 'mafia' | 'town' | 'neutral';

export interface RoleData {
  id: string;
  name: string;
  faction: Faction;
  objective: string;
  ability: string;
  restrictions?: string;
  difficulty?: 'easy' | 'medium' | 'hard';
  icon: string;
  portrait?: ImageSourcePropType;
}

interface RoleCardProps {
  /** Role data */
  role: RoleData;
  /** Variant */
  variant?: 'reveal' | 'library' | 'gameplay' | 'results' | 'compact';
  /** Reveal animation trigger */
  reveal?: boolean;
  /** On reveal complete */
  onRevealComplete?: () => void;
  /** Show faction badge */
  showFaction?: boolean;
  /** Show difficulty */
  showDifficulty?: boolean;
  /** Custom action */
  action?: {
    label: string;
    onPress: () => void;
    variant?: 'primary' | 'secondary' | 'destructive';
  };
  /** Custom style */
  style?: StyleProp<ViewStyle>;
  /** Test ID */
  testID?: string;
  /** Accessibility label */
  accessibilityLabel?: string;
}

const FACTION_CONFIG = {
  mafia: {
    primary: SemanticColors.faction.mafia.primary,
    light: SemanticColors.faction.mafia.light,
    glow: SemanticColors.faction.mafia.glow,
    transparent: SemanticColors.faction.mafia.transparent,
    text: SemanticColors.faction.mafia.text,
    icon: 'mask',
    label: 'Mafia',
    gradient: ['#54252D', '#7A3A45', '#9B4A58'],
  },
  town: {
    primary: SemanticColors.faction.town.primary,
    light: SemanticColors.faction.town.light,
    glow: SemanticColors.faction.town.glow,
    transparent: SemanticColors.faction.town.transparent,
    text: SemanticColors.faction.town.text,
    icon: 'shield',
    label: 'Town',
    gradient: ['#536779', '#6B8AA3', '#8AA4C8'],
  },
  neutral: {
    primary: SemanticColors.faction.neutral.primary,
    light: SemanticColors.faction.neutral.light,
    glow: SemanticColors.faction.neutral.glow,
    transparent: SemanticColors.faction.neutral.transparent,
    text: SemanticColors.faction.neutral.text,
    icon: 'target-account',
    label: 'Neutral',
    gradient: ['#8D7757', '#A69273', '#C4AD8A'],
  },
};

export const RoleCard = memo(
  ({
    role,
    variant = 'library',
    reveal = false,
    onRevealComplete,
    showFaction = true,
    showDifficulty = true,
    action,
    style,
    testID,
    accessibilityLabel,
  }: RoleCardProps) => {
    const theme = Theme as any;
    const faction = FACTION_CONFIG[role.faction];
    const phaseColors = PhaseColors[role.faction === 'mafia' ? 'night' : role.faction === 'town' ? 'discussion' : 'results'];

    const revealProgress = useSharedValue(0);
    const cardFlip = useSharedValue(0);
    const contentOpacity = useSharedValue(0);
    const bgScale = useSharedValue(0.8);
    const particleProgress = useSharedValue(0);

    const animatedContainerStyle = useAnimatedStyle(() => ({
      opacity: reveal ? contentOpacity.value : 1,
      transform: [{ scale: interpolate(revealProgress.value, [0, 1], [1, 1.02]) }],
    }));

    const animatedFlipStyle = useAnimatedStyle(() => ({
      transform: [{ rotateY: `${cardFlip.value * 180}deg` }],
    }));

    const animatedBgStyle = useAnimatedStyle(() => ({
      transform: [{ scale: bgScale.value }],
      opacity: revealProgress.value,
    }));

    const animatedContentStyle = useAnimatedStyle(() => ({
      opacity: contentOpacity.value,
      transform: [{ translateY: interpolate(contentOpacity.value, [0, 1], [30, 0]) }],
    }));

    const animatedParticleStyle = useAnimatedStyle(() => ({
      opacity: interpolate(particleProgress.value, [0, 0.5, 1], [0, 1, 0]),
      transform: [
        { translateY: interpolate(particleProgress.value, [0, 1], [0, -50]) },
        { scale: interpolate(particleProgress.value, [0, 1], [0.5, 1]) },
      ],
    }));

    useEffect(() => {
      if (reveal && variant === 'reveal') {
        // Cinematic reveal sequence
        cardFlip.value = withDelay(200, withSpring(1, { damping: 12, stiffness: 180 }));
        bgScale.value = withDelay(300, withSpring(1, { damping: 15, stiffness: 150 }));
        revealProgress.value = withDelay(400, withTiming(1, { duration: 600, easing: Easing.out(Easing.quad) }));
        contentOpacity.value = withDelay(600, withTiming(1, { duration: 400, easing: Easing.out(Easing.quad) }));
        particleProgress.value = withDelay(800, withTiming(1, { duration: 800, easing: Easing.out(Easing.quad) }));

        // Complete callback
        setTimeout(() => {
          if (onRevealComplete) {
            runOnJS(onRevealComplete)();
          }
        }, 1800);
      } else if (!reveal) {
        // Reset
        cardFlip.value = 0;
        bgScale.value = 0.8;
        revealProgress.value = 0;
        contentOpacity.value = 0;
        particleProgress.value = 0;
      }
    }, [reveal, variant]);

    if (variant === 'compact') {
      return (
        <Box
          style={[
            {
              flexDirection: 'row',
              alignItems: 'center',
              gap: theme.spacing.md,
              padding: theme.spacing.md,
              backgroundColor: theme.semanticColors.surfaceElevated,
              borderRadius: theme.borderRadius.md,
              borderWidth: theme.borderWidth.thin,
              borderColor: faction.primary,
            },
            style,
          ]}
          testID={testID}
        >
          <Avatar
            size="sm"
            initials={role.name.slice(0, 2).toUpperCase()}
            faction={role.faction}
            status="alive"
          />
          <Box flex={1}>
            <Text variant="bodySmall" style={{ color: faction.text, fontWeight: '600' }}>
              {role.name}
            </Text>
            <Text variant="labelXSmall" style={{ color: theme.semanticColors.textMuted, marginTop: 2 }}>
              {faction.label}
            </Text>
          </Box>
          <Icon name={faction.icon as any} size="md" color={faction.primary as any} />
        </Box>
      );
    }

    if (variant === 'reveal') {
      return (
        <Animated.View style={animatedContainerStyle}>
          <Box
            style={[
              {
                padding: theme.spacing.xl,
                borderRadius: theme.borderRadius.xl,
                backgroundColor: phaseColors.surface,
                borderWidth: theme.borderWidth.thin,
                borderColor: faction.primary,
                overflow: 'hidden',
                position: 'relative',
              },
              style,
            ]}
            testID={testID}
          >
            {/* Animated background particles */}
            <Animated.View style={animatedParticleStyle}>
              <Box
                style={{
                  position: 'absolute',
                  top: 0,
                  left: 0,
                  right: 0,
                  bottom: 0,
                  opacity: 0.1,
                }}
              >
                {Array.from({ length: 8 }).map((_, i) => (
                  <Box
                    key={i}
                    style={{
                      position: 'absolute',
                      top: `${10 + i * 10}%`,
                      left: `${5 + (i * 12) % 90}%`,
                      width: 4,
                      height: 4,
                      borderRadius: 2,
                      backgroundColor: faction.glow,
                    }}
                  />
                ))}
              </Box>
            </Animated.View>

            {/* Faction glow overlay */}
            <Animated.View style={animatedBgStyle}>
              <Box
                style={{
                  position: 'absolute',
                  top: -50,
                  left: -50,
                  width: 200,
                  height: 200,
                  borderRadius: 100,
                  backgroundColor: faction.glow,
                  opacity: 0.15,
                }}
              />
            </Animated.View>

            {/* Card content */}
            <Animated.View style={animatedContentStyle}>
              {/* Role Portrait */}
              <Box style={{ alignItems: 'center', marginBottom: theme.spacing.md }}>
                {role.portrait ? (
                  <Box
                    w={108}
                    h={108}
                    rounded="round"
                    overflow="hidden"
                    borderWidth={2}
                    borderColor={faction.primary}
                  >
                    <Animated.Image
                      source={role.portrait}
                      style={{ width: '100%', height: '100%', resizeMode: 'cover' }}
                    />
                  </Box>
                ) : (
                  <RolePortrait roleId={role.id as RoleId} size={104} />
                )}
              </Box>

              {/* Role name */}
              <Text
                variant="roleName"
                style={{
                  color: theme.semanticColors.textPrimary,
                  textAlign: 'center',
                  marginBottom: theme.spacing.xs,
                }}
              >
                {role.name}
              </Text>

              {/* Faction badge */}
              {showFaction && (
                <Box
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: theme.spacing.sm,
                    marginBottom: theme.spacing.lg,
                    paddingHorizontal: theme.spacing.md,
                    paddingVertical: theme.spacing.xs,
                    backgroundColor: theme.semanticColors.surfaceOverlay,
                    borderRadius: theme.borderRadius.xs,
                    borderWidth: theme.borderWidth.thin,
                    borderColor: theme.semanticColors.brandPrimary,
                    alignSelf: 'center',
                  }}
                >
                  <Icon name={faction.icon as any} size="sm" color="brandPrimary" />
                  <Text variant="labelSmall" style={{ color: theme.semanticColors.textPrimary, fontWeight: '600' }}>
                    {faction.label}
                  </Text>
                </Box>
              )}

              {/* Difficulty */}
              {showDifficulty && role.difficulty && (
                <Box
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    justifyContent: 'center',
                    gap: theme.spacing.xs,
                    marginBottom: theme.spacing.lg,
                  }}
                >
                  <Text variant="labelXSmall" style={{ color: theme.semanticColors.textMuted }}>
                    Difficulty:
                  </Text>
                  <Box
                    style={{
                      flexDirection: 'row',
                      gap: 2,
                    }}
                  >
                    {['easy', 'medium', 'hard'].map((level, i) => (
                      <Box
                        key={level}
                        w={6}
                        h={6}
                        rounded="round"
                        bg={
                          (role.difficulty === 'easy' && i === 0) ||
                          (role.difficulty === 'medium' && i <= 1) ||
                          (role.difficulty === 'hard')
                            ? faction.primary
                            : theme.semanticColors.borderSubtle
                        }
                      />
                    ))}
                  </Box>
                  <Text variant="labelXSmall" style={{ color: faction.text, textTransform: 'capitalize' }}>
                    {role.difficulty}
                  </Text>
                </Box>
              )}

              {/* Divider */}
              <Box
                h={1}
                bg="borderSubtle"
                style={{ marginBottom: theme.spacing.lg, opacity: 0.5 }}
              />

              {/* Objective */}
              <Box style={{ marginBottom: theme.spacing.md }}>
                <Text variant="labelSmall" style={{ color: theme.semanticColors.textTertiary, textTransform: 'uppercase', letterSpacing: theme.letterSpacing.wider, marginBottom: theme.spacing.xs }}>
                  Objective
                </Text>
                <Text variant="roleDescription" style={{ color: theme.semanticColors.textSecondary }}>
                  {role.objective}
                </Text>
              </Box>

              {/* Ability */}
              <Box style={{ marginBottom: theme.spacing.md }}>
                <Text variant="labelSmall" style={{ color: theme.semanticColors.textTertiary, textTransform: 'uppercase', letterSpacing: theme.letterSpacing.wider, marginBottom: theme.spacing.xs }}>
                  Ability
                </Text>
                <Text variant="roleDescription" style={{ color: theme.semanticColors.textSecondary }}>
                  {role.ability}
                </Text>
              </Box>

              {/* Restrictions */}
              {role.restrictions && (
                <Box>
                  <Text variant="labelSmall" style={{ color: theme.semanticColors.textTertiary, textTransform: 'uppercase', letterSpacing: theme.letterSpacing.wider, marginBottom: theme.spacing.xs }}>
                    Restrictions
                  </Text>
                  <Text variant="roleDescription" style={{ color: theme.semanticColors.textMuted }}>
                    {role.restrictions}
                  </Text>
                </Box>
              )}
            </Animated.View>

            {/* Action button */}
            {action && (
              <Box style={{ marginTop: theme.spacing.xl, paddingTop: theme.spacing.lg, borderTopWidth: theme.borderWidth.hairline, borderTopColor: theme.semanticColors.borderSubtle }}>
                <Button
                  variant={action.variant || 'primary'}
                  size="lg"
                  fullWidth
                  label={action.label}
                  onPress={action.onPress}
                  testID={testID ? `${testID}-action` : undefined}
                />
              </Box>
            )}
          </Box>
        </Animated.View>
      );
    }

    // Library, gameplay, results variants
    const variantStyles = {
      library: {
        padding: theme.spacing.lg,
        backgroundColor: theme.semanticColors.surfaceElevated,
        borderRadius: theme.borderRadius.lg,
        borderWidth: theme.borderWidth.thin,
        borderColor: faction.primary,
      },
      gameplay: {
        padding: theme.spacing.md,
        backgroundColor: faction.transparent,
        borderRadius: theme.borderRadius.md,
        borderWidth: theme.borderWidth.thin,
        borderColor: faction.primary,
      },
      results: {
        padding: theme.spacing.lg,
        backgroundColor: theme.semanticColors.surface,
        borderRadius: theme.borderRadius.lg,
        borderWidth: theme.borderWidth.default,
        borderColor: faction.primary,
      },
    }[variant];

    return (
      <Box
        style={[{ ...variantStyles }, style]}
        testID={testID}
      >
        <Box style={{ flexDirection: 'row', alignItems: 'flex-start', gap: theme.spacing.md }}>
          {/* Portrait */}
          {role.portrait ? (
            <Box
              w={64}
              h={64}
              rounded="round"
              overflow="hidden"
              borderWidth={2}
              borderColor={faction.primary}
            >
              <Animated.Image source={role.portrait} style={{ width: '100%', height: '100%', resizeMode: 'cover' }} />
            </Box>
          ) : (
            <RolePortrait roleId={role.id as RoleId} size={64} />
          )}

          {/* Info */}
          <Box flex={1} style={{ minWidth: 0 }}>
            <Box style={{ flexDirection: 'row', alignItems: 'center', gap: theme.spacing.sm, flexWrap: 'wrap' }}>
              <Text
                variant={variant === 'results' ? 'roleName' : 'body'}
                style={{
                  color: faction.text,
                  fontWeight: '600',
                  flexShrink: 1,
                }}
              >
                {role.name}
              </Text>

              {showFaction && (
                <Box
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: theme.spacing.xs,
                    paddingVertical: 2,
                    backgroundColor: faction.transparent,
                    borderRadius: theme.borderRadius.xs,
                    borderWidth: theme.borderWidth.hairline,
                    borderColor: faction.primary,
                  }}
                >
                  <Icon name={faction.icon as any} size="xs" color={faction.primary as any} />
                  <Text variant="labelXSmall" style={{ color: faction.text }}>
                    {faction.label}
                  </Text>
                </Box>
              )}

              {showDifficulty && role.difficulty && (
                <Box
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 4,
                    paddingHorizontal: theme.spacing.xs,
                    paddingVertical: 2,
                    backgroundColor: theme.semanticColors.surfaceOverlay,
                    borderRadius: theme.borderRadius.xs,
                  }}
                >
                  <Text variant="labelXSmall" style={{ color: theme.semanticColors.textMuted, textTransform: 'capitalize' }}>
                    {role.difficulty}
                  </Text>
                </Box>
              )}
            </Box>

            {/* Library, gameplay, results variants show full details */}
            <>
              <Text variant="bodySmall" style={{ color: theme.semanticColors.textSecondary, marginTop: theme.spacing.xs, flexShrink: 1 }}>
                {role.objective}
              </Text>
              {role.ability && (
                <Text variant="bodyXSmall" style={{ color: theme.semanticColors.textMuted, marginTop: theme.spacing.xs }}>
                  {role.ability}
                </Text>
              )}
            </>
          </Box>

          {/* Arrow for navigation */}
          {variant === 'library' && (
            <Icon name="chevron-right" size="md" color="textMuted" />
          )}
        </Box>
      </Box>
    );
  }
);

RoleCard.displayName = 'RoleCard';

export default RoleCard;