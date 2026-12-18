/**
 * Mafia: After Dark - Role Reveal Screen
 * Cinematic role reveal with animation sequence
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
  withSequence,
  withSpring,
  interpolate,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Card } from '../components/primitives';
import { RoleCard } from '../components/game/RoleCard';
import { RolePortrait, AtmosphericVfx } from '../artwork';
import { Theme, AnimationPresets, Easings, Duration } from '../theme';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { roleRegistry, ROLES } from '@mafia-after-dark/game-engine';
import { RoleId, Role } from '@mafia-after-dark/shared';
import { moderatorService } from '../services/moderatorService';
import { RootStackParamList } from '../navigation/types';

type RoleRevealRouteProp = RouteProp<RootStackParamList, 'RoleReveal'>;

const REVEAL_PHASES = [
  { name: 'darkness', duration: 800 },
  { name: 'glitch', duration: 300 },
  { name: 'cardEnter', duration: 600 },
  { name: 'textReveal', duration: 500 },
  { name: 'abilityReveal', duration: 400 },
  { name: 'objectiveReveal', duration: 400 },
  { name: 'complete', duration: 0 },
] as const;

export function RoleRevealScreen(): React.ReactElement {
  const navigation = useNavigation();
  const route = useRoute<RoleRevealRouteProp>();
  const insets = useSafeAreaInsets();
  const { roleId, canSkip, onRevealComplete } = route.params;

  const roleFromRegistry = roleRegistry.getRole(roleId as any);
  const role = roleFromRegistry ?? {
    id: roleId,
    name: 'Unknown',
    faction: 'town' as const,
    objective: 'Unknown',
    ability: 'Unknown',
    restrictions: 'Unknown',
    difficulty: 'medium' as const,
    icon: 'help-circle',
    maxCount: 1,
    defaultCount: 1,
  };

  const factionColorKey = `faction-${role.faction}-primary` as keyof typeof Theme.semanticColors;
  const factionColor = Theme.semanticColors[factionColorKey] as string;

  const [currentPhase, setCurrentPhase] = useState<typeof REVEAL_PHASES[number]['name']>('darkness');
  const [revealComplete, setRevealComplete] = useState(false);

  // Map to RoleCard's RoleData
  const roleCardData = {
    id: role.id,
    name: role.name,
    faction: role.faction,
    objective: role.objective,
    ability: role.ability,
    restrictions: role.restrictions,
    difficulty: role.difficulty,
    icon: role.icon,
    portrait: undefined as any,
  };

  const darknessOpacity = useSharedValue(1);
  const glitchIntensity = useSharedValue(0);
  const cardScale = useSharedValue(0.8);
  const cardOpacity = useSharedValue(0);
  const cardRotateX = useSharedValue(90);
  const textOpacity = useSharedValue(0);
  const textTranslateY = useSharedValue(30);
  const abilityOpacity = useSharedValue(0);
  const objectiveOpacity = useSharedValue(0);
  const particlesProgress = useSharedValue(0);
  const vignetteOpacity = useSharedValue(0);

  const abilityAnimatedStyle = useAnimatedStyle(() => ({
    opacity: abilityOpacity.value,
  }));

  const objectiveAnimatedStyle = useAnimatedStyle(() => ({
    opacity: objectiveOpacity.value,
  }));

  const cardAnimatedStyle = useAnimatedStyle(() => ({
    opacity: cardOpacity.value,
    transform: [
      { scale: cardScale.value },
      { rotateX: `${cardRotateX.value}deg` },
    ],
  }));

  const textAnimatedStyle = useAnimatedStyle(() => ({
    opacity: textOpacity.value,
    transform: [{ translateY: textTranslateY.value }],
  }));

  const darknessAnimatedStyle = useAnimatedStyle(() => ({
    opacity: darknessOpacity.value,
  }));

  const glitchAnimatedStyle = useAnimatedStyle(() => ({
    opacity: glitchIntensity.value,
  }));

  const vignetteAnimatedStyle = useAnimatedStyle(() => ({
    opacity: vignetteOpacity.value,
  }));

  useEffect(() => {
    runRevealSequence();
  }, []);

  const runRevealSequence = async () => {
    // Phase 1: Darkness
    await animateWithDelay(darknessOpacity, 1, 0, REVEAL_PHASES[0].duration, Easings.cinematic as any);
    setCurrentPhase('glitch');

    // Phase 2: Glitch effect
    glitchIntensity.value = withSequence(
      withTiming(1, { duration: 100, easing: Easings.snappy }),
      withTiming(0, { duration: 200, easing: Easings.smoothOut })
    );
    await new Promise(r => setTimeout(r, REVEAL_PHASES[1].duration));
    setCurrentPhase('cardEnter');

    // Phase 3: Card enters with 3D flip
    await animateWithDelay(vignetteOpacity, 0, 0.6, REVEAL_PHASES[2].duration, Easings.cinematic as any);
    await animateSpring(cardScale, 1, 12, 100);
    await animateSpring(cardOpacity, 1, 15, 120);
    await animateSpring(cardRotateX, 0, 14, 110);
    setCurrentPhase('textReveal');

    // Phase 4: Role name reveals
    textOpacity.value = withTiming(1, { duration: REVEAL_PHASES[3].duration, easing: Easings.smoothOut });
    textTranslateY.value = withTiming(0, { duration: REVEAL_PHASES[3].duration, easing: Easings.smoothOut });
    await new Promise(r => setTimeout(r, REVEAL_PHASES[3].duration));
    setCurrentPhase('abilityReveal');

    // Phase 5: Ability reveals
    abilityOpacity.value = withTiming(1, { duration: REVEAL_PHASES[4].duration, easing: Easings.smoothOut });
    await new Promise(r => setTimeout(r, REVEAL_PHASES[4].duration));
    setCurrentPhase('objectiveReveal');

    // Phase 6: Objective reveals
    objectiveOpacity.value = withTiming(1, { duration: REVEAL_PHASES[5].duration, easing: Easings.smoothOut });
    await new Promise(r => setTimeout(r, REVEAL_PHASES[5].duration));
    setCurrentPhase('complete');
    setRevealComplete(true);

    // Play narration
    moderatorService.announcePhase('roleReveal' as any);

    // Call completion callback
    if (onRevealComplete) {
      runOnJS(onRevealComplete)();
    }
  };

  const animateWithDelay = (
    sharedValue: Animated.SharedValue<number>,
    from: number,
    to: number,
    duration: number,
    easing: (t: number) => number
  ): Promise<void> => {
    sharedValue.value = withTiming(to, { duration, easing });
    return new Promise(r => setTimeout(r, duration));
  };

  const animateSpring = (
    sharedValue: Animated.SharedValue<number>,
    to: number,
    damping: number,
    stiffness: number
  ): Promise<void> => {
    sharedValue.value = withSpring(to, { damping, stiffness });
    // Approximate spring duration
    return new Promise(r => setTimeout(r, 600));
  };

  const handleSkip = () => {
    if (!canSkip) return;
    // Fast-forward all animations
    darknessOpacity.value = withTiming(0, { duration: 200 });
    cardScale.value = withSpring(1, { damping: 15, stiffness: 150 });
    cardOpacity.value = withSpring(1, { damping: 15, stiffness: 150 });
    cardRotateX.value = withSpring(0, { damping: 15, stiffness: 150 });
    textOpacity.value = withTiming(1, { duration: 200 });
    textTranslateY.value = withTiming(0, { duration: 200 });
    abilityOpacity.value = withTiming(1, { duration: 200 });
    objectiveOpacity.value = withTiming(1, { duration: 200 });
    vignetteOpacity.value = withTiming(0.6, { duration: 200 });
    setRevealComplete(true);
    setCurrentPhase('complete');
    if (onRevealComplete) {
      runOnJS(onRevealComplete)();
    }
  };

  const handleContinue = () => {
    navigation.navigate('Gameplay');
  };

  if (!role) {
    return (
      <View style={styles.container}>
        <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
          Loading role...
        </Text>
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top, paddingBottom: insets.bottom }]}>
      {/* Background darkness layer */}
      <Animated.View
        style={[
          styles.darknessLayer,
          darknessAnimatedStyle,
        ]}
      />

      {/* Vignette overlay */}
      <Animated.View
        style={[
          styles.vignette,
          vignetteAnimatedStyle,
        ]}
      />
      <AtmosphericVfx variant="motes" height={320} />

      {/* Glitch effect layer */}
      <Animated.View
        style={[
          styles.glitchLayer,
          glitchAnimatedStyle,
        ]}
      >
        <Box style={styles.glitchLine} />
        <Box style={[styles.glitchLine, { top: '30%' }]} />
        <Box style={[styles.glitchLine, { top: '60%' }]} />
      </Animated.View>

      {/* Center content */}
      <Box style={styles.contentContainer}>
        {/* Original Noir Portrait + Role Card */}
        <Animated.View style={[cardAnimatedStyle, { alignItems: 'center', gap: Theme.spacing.md }]}>
          <RolePortrait roleId={role.id as RoleId} size={156} />
          <RoleCard
            role={roleCardData}
            variant="reveal"
            reveal={true}
            showFaction={true}
            showDifficulty={true}
          />
        </Animated.View>

        {/* Role name reveal */}
        <Animated.View style={[styles.revealText, textAnimatedStyle]}>
          <Text
            variant="cinematicAnnouncement"
            style={{
              color: factionColor,
              textAlign: 'center',
              textTransform: 'uppercase',
              letterSpacing: 8,
              fontWeight: '700',
              textShadowColor: `${factionColor}80`,
              textShadowOffset: { width: 0, height: 4 },
              textShadowRadius: 8,
            }}
          >
            {role.name}
          </Text>
          <Box h={4} />
          <Text
            variant="sectionHeading"
            style={{
              color: Theme.semanticColors.textSecondary,
              textAlign: 'center',
              textTransform: 'uppercase',
              letterSpacing: 4,
            }}
          >
            {role.faction.charAt(0).toUpperCase() + role.faction.slice(1)} Faction
          </Text>
        </Animated.View>

        {/* Ability reveal */}
        <Animated.View style={[styles.revealSection, abilityAnimatedStyle]}>
          <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Theme.spacing.sm, marginBottom: Theme.spacing.sm }}>
            <Icon name="sparkles" size="md" color={factionColor} />
            <Text
              variant="sectionHeading"
              style={{ color: Theme.semanticColors.textPrimary }}
            >
              Your Ability
            </Text>
          </Box>
          <Text
            variant="body"
            style={{
              color: Theme.semanticColors.textSecondary,
              textAlign: 'center',
              lineHeight: 24,
            }}
          >
            {role.ability}
          </Text>
        </Animated.View>

        {/* Objective reveal */}
        <Animated.View style={[styles.revealSection, objectiveAnimatedStyle]}>
          <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Theme.spacing.sm, marginBottom: Theme.spacing.sm }}>
            <Icon name="target" size="md" color={factionColor} />
            <Text
              variant="sectionHeading"
              style={{ color: Theme.semanticColors.textPrimary }}
            >
              Win Condition
            </Text>
          </Box>
          <Text
            variant="body"
            style={{
              color: Theme.semanticColors.textSecondary,
              textAlign: 'center',
              lineHeight: 24,
            }}
          >
            {role.objective}
          </Text>
        </Animated.View>

        {/* Continue button - only show after reveal complete */}
        <Animated.View
          style={{
            opacity: revealComplete ? 1 : 0,
            marginTop: Theme.spacing.xl,
          }}
        >
          <Button
            variant="primary"
            size="xl"
            fullWidth
            label="Begin Night"
            onPress={handleContinue}
            icon="moon-waxing-crescent"
          />
        </Animated.View>

        {/* Skip button */}
        {canSkip && !revealComplete && (
          <TouchableOpacity
            onPress={handleSkip}
            style={styles.skipButton}
            activeOpacity={0.7}
          >
            <Text variant="label" style={{ color: Theme.semanticColors.textMuted }}>
              Skip Animation
            </Text>
          </TouchableOpacity>
        )}
      </Box>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.colors.obsidian,
  },
  darknessLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: Theme.colors.obsidian,
  },
  vignette: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0,0,0,0.6)',
    pointerEvents: 'none',
  },
  glitchLayer: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    pointerEvents: 'none',
  },
  glitchLine: {
    position: 'absolute',
    left: 0,
    right: 0,
    height: 2,
    backgroundColor: Theme.colors.antiqueGold,
    opacity: 0.5,
  },
  contentContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.xl,
  },
  revealText: {
    marginTop: Theme.spacing.xl,
  },
  revealSection: {
    marginTop: Theme.spacing.xl,
    paddingHorizontal: Theme.spacing.lg,
  },
  skipButton: {
    position: 'absolute',
    bottom: Theme.spacing.xl,
    alignSelf: 'center',
  },
});