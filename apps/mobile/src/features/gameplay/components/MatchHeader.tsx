/**
 * Mafia: After Dark - Match Header
 * Seamless edge-to-edge phase header with clean editorial hierarchy:
 * - Primary phase title (22-26sp) + supporting round/day label (14-16sp)
 * - Unboxed tabular countdown (26-30sp) with warm amber emphasis in final seconds
 * - One contextual objective line (16sp)
 * - Restrained progress hairline; no opaque rectangular cut, no duplicate role strip.
 */

import React, { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import { Icon, Text } from '../../../components/primitives';
import { Theme } from '../../../theme';
import { GamePhase } from '@mafia-after-dark/shared';
import { IconName } from '../../../components/primitives/Icon';

interface MatchHeaderProps {
  phase: GamePhase;
  round: number;
  phaseEndsAt: number;
  alive: boolean;
  objectiveHint: string;
}

function formatMMSS(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getPhaseTitle(phase: GamePhase): string {
  switch (phase) {
    case 'role-assignment':
    case 'role-reveal':
      return 'Role Dossier';
    case 'night':
      return 'Night';
    case 'dawn':
      return 'Dawn';
    case 'morning':
      return 'Morning';
    case 'discussion':
      return 'Discussion';
    case 'voting':
      return 'Town Vote';
    case 'revoting':
      return 'Revote';
    case 'elimination':
      return 'Verdict';
    case 'results':
      return 'Match Complete';
    default:
      return 'Nightfall';
  }
}

function getRoundLabel(phase: GamePhase, round: number, alive: boolean): string {
  if (!alive) {
    return `Spectating · Day ${Math.max(1, round)}`;
  }
  switch (phase) {
    case 'role-assignment':
    case 'role-reveal':
      return 'Confidential';
    case 'night':
      return `Night ${Math.max(1, round)}`;
    default:
      return `Day ${Math.max(1, round)}`;
  }
}

function getPhaseIcon(phase: GamePhase): IconName {
  switch (phase) {
    case 'night':
    case 'dawn':
      return 'moon-waning-crescent';
    case 'morning':
      return 'weather-sunrise';
    case 'discussion':
      return 'forum';
    case 'voting':
    case 'revoting':
      return 'ballot';
    case 'elimination':
      return 'gavel';
    default:
      return 'shield';
  }
}

export function MatchHeader({
  phase,
  round,
  phaseEndsAt,
  alive,
  objectiveHint,
}: MatchHeaderProps): React.ReactElement {
  const insets = useSafeAreaInsets();
  const initialTotalRef = useRef<number>(60);
  const lastPhaseKeyRef = useRef<string>('');

  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    phaseEndsAt > 0 ? Math.max(0, Math.ceil((phaseEndsAt - Date.now()) / 1000)) : 0
  );

  const progress = useSharedValue(1);

  useEffect(() => {
    const phaseKey = `${phase}:${round}:${phaseEndsAt}`;
    if (lastPhaseKeyRef.current !== phaseKey) {
      lastPhaseKeyRef.current = phaseKey;
      const initial = phaseEndsAt > 0 ? Math.max(1, Math.ceil((phaseEndsAt - Date.now()) / 1000)) : 1;
      initialTotalRef.current = initial;
    }

    const update = () => {
      const rem = phaseEndsAt > 0 ? Math.max(0, Math.ceil((phaseEndsAt - Date.now()) / 1000)) : 0;
      setSecondsLeft(rem);
      const ratio = initialTotalRef.current > 0 ? Math.max(0, Math.min(1, rem / initialTotalRef.current)) : 0;
      progress.value = withTiming(ratio, { duration: 420 });
    };
    update();
    const id = setInterval(update, 500);
    return () => clearInterval(id);
  }, [phase, round, phaseEndsAt, progress]);

  const isCritical = secondsLeft > 0 && secondsLeft <= 5;
  const isWarning = secondsLeft > 5 && secondsLeft <= 12;
  const timerColor = isCritical
    ? Theme.colors.warningLight
    : isWarning
    ? Theme.colors.champagne
    : Theme.semanticColors.textPrimary;

  const progressStyle = useAnimatedStyle(() => ({
    width: `${Math.round(progress.value * 100)}%`,
  }));

  return (
    <View
      style={{
        paddingTop: insets.top + Theme.spacing.sm,
        paddingLeft: Math.max(insets.left, Theme.spacing.lg),
        paddingRight: Math.max(insets.right, Theme.spacing.lg),
        paddingBottom: Theme.spacing.md,
      }}
      testID="match-header"
    >
      {/* Top row: Phase title + supporting round + unboxed countdown */}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: Theme.spacing.md,
        }}
      >
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm, flex: 1, minWidth: 0 }}>
          <Icon
            name={getPhaseIcon(phase)}
            size="md"
            color={isCritical ? 'warning' : 'brandPrimary'}
          />
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text
              style={{
                fontSize: 24,
                lineHeight: 28,
                fontFamily: Theme.fontFamilies.displayBold,
                color: Theme.semanticColors.textPrimary,
                letterSpacing: 0.3,
              }}
              numberOfLines={1}
            >
              {getPhaseTitle(phase)}
            </Text>
            <Text
              style={{
                fontSize: 14,
                lineHeight: 18,
                fontFamily: Theme.fontFamilies.uiMedium,
                color: Theme.colors.champagne,
              }}
              numberOfLines={1}
            >
              {getRoundLabel(phase, round, alive)}
            </Text>
          </View>
        </View>

        {phaseEndsAt > 0 && (
          <Text
            testID="match-countdown"
            accessibilityLabel={`Time remaining ${secondsLeft} seconds`}
            style={{
              fontSize: 28,
              lineHeight: 32,
              fontFamily: Theme.fontFamilies.monoBold,
              fontWeight: '700',
              fontVariant: ['tabular-nums'],
              color: timerColor,
              flexShrink: 0,
            }}
          >
            {formatMMSS(secondsLeft)}
          </Text>
        )}
      </View>

      {/* Contextual objective */}
      <Text
        style={{
          marginTop: Theme.spacing.xs,
          fontSize: 16,
          lineHeight: 22,
          fontFamily: Theme.fontFamilies.ui,
          color: Theme.semanticColors.textSecondary,
        }}
        numberOfLines={2}
      >
        {objectiveHint}
      </Text>

      {/* Restrained phase progress hairline */}
      <View
        style={{
          marginTop: Theme.spacing.sm,
          height: 2,
          backgroundColor: 'rgba(203, 166, 106, 0.14)',
          overflow: 'hidden',
        }}
      >
        <Animated.View
          style={[
            {
              height: 2,
              backgroundColor: isCritical ? Theme.colors.warningLight : Theme.colors.antiqueGold,
            },
            progressStyle,
          ]}
        />
      </View>
    </View>
  );
}

export default MatchHeader;
