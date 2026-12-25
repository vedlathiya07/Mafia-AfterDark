/**
 * Mafia: After Dark - Match Header & Objective Strip
 * Isolates 1-second countdown ticks from the rest of GameplayScreen.
 */

import React, { useEffect, useState } from 'react';
import { TouchableOpacity, View } from 'react-native';
import { Box, Icon, Text } from '../../../components/primitives';
import { Theme } from '../../../theme';
import { Faction, GamePhase, RoleId } from '@mafia-after-dark/shared';
import { getRoleData, getFactionColor } from '../../../utils/roleDisplay';
import { IconName } from '../../../components/primitives/Icon';

interface MatchHeaderProps {
  phase: GamePhase;
  round: number;
  phaseEndsAt: number;
  myRole: RoleId | null;
  myFaction: Faction | null;
  alive: boolean;
  objectiveHint: string;
  onPressRole: () => void;
}

function formatMMSS(seconds: number): string {
  const s = Math.max(0, Math.floor(seconds));
  const mins = Math.floor(s / 60);
  const secs = s % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

function getPhaseTitle(phase: GamePhase, round: number): string {
  switch (phase) {
    case 'role-assignment':
    case 'role-reveal':
      return 'Role Assignment';
    case 'night':
      return `Night ${round}`;
    case 'dawn':
      return `Dawn — Day ${round}`;
    case 'morning':
      return `Morning — Day ${round}`;
    case 'discussion':
      return `Discussion — Day ${round}`;
    case 'voting':
      return `Town Vote — Day ${round}`;
    case 'revoting':
      return `Revote — Day ${round}`;
    case 'elimination':
      return `Verdict — Day ${round}`;
    case 'results':
      return 'Match Complete';
    default:
      return 'Active Match';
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
  myRole,
  myFaction,
  alive,
  objectiveHint,
  onPressRole,
}: MatchHeaderProps): React.ReactElement {
  const [secondsLeft, setSecondsLeft] = useState<number>(() =>
    phaseEndsAt > 0 ? Math.max(0, Math.ceil((phaseEndsAt - Date.now()) / 1000)) : 0
  );

  useEffect(() => {
    const update = () => {
      setSecondsLeft(phaseEndsAt > 0 ? Math.max(0, Math.ceil((phaseEndsAt - Date.now()) / 1000)) : 0);
    };
    update();
    const id = setInterval(update, 500);
    return () => clearInterval(id);
  }, [phaseEndsAt]);

  const isCritical = secondsLeft > 0 && secondsLeft <= 5;
  const isWarning = secondsLeft > 5 && secondsLeft <= 10;
  const timerColor = isCritical
    ? '#E07A5F'
    : isWarning
    ? '#E5A93B'
    : Theme.semanticColors.textPrimary;

  return (
    <View>
      <Box
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: Theme.spacing.md,
          paddingHorizontal: Theme.spacing.lg,
          paddingVertical: Theme.spacing.md,
          backgroundColor: Theme.semanticColors.surface,
          borderBottomWidth: Theme.borderWidth.hairline,
          borderBottomColor: Theme.semanticColors.borderSubtle,
        }}
      >
        <Box
          w={36}
          h={36}
          rounded="sm"
          bg={Theme.semanticColors.surfaceOverlay}
          align="center"
          justify="center"
        >
          <Icon name={getPhaseIcon(phase)} size="md" color="brandPrimary" />
        </Box>

        <View style={{ flex: 1, minWidth: 0 }}>
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }} numberOfLines={1}>
            {getPhaseTitle(phase, round)}
          </Text>
          <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
            {alive ? 'Living Participant' : 'Spectating'}
          </Text>
        </View>

        <View
          style={{
            paddingHorizontal: Theme.spacing.md,
            paddingVertical: Theme.spacing.xs,
            backgroundColor: Theme.semanticColors.surfaceOverlay,
            borderRadius: Theme.borderRadius.xs,
            borderWidth: Theme.borderWidth.thin,
            borderColor: isCritical ? '#E07A5F' : isWarning ? '#E5A93B' : Theme.semanticColors.borderDefault,
            flexShrink: 0,
          }}
        >
          <Text
            style={{
              fontSize: 18,
              fontFamily: Theme.fontFamilies.monoMedium,
              fontWeight: '700',
              fontVariant: ['tabular-nums'],
              color: timerColor,
            }}
          >
            {formatMMSS(secondsLeft)}
          </Text>
        </View>
      </Box>

      {myRole && (
        <TouchableOpacity
          onPress={onPressRole}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="View my role and objective"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: Theme.spacing.sm,
            paddingHorizontal: Theme.spacing.lg,
            paddingVertical: Theme.spacing.sm,
            backgroundColor: Theme.semanticColors.surfaceOverlay,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <View
            style={{
              width: 3,
              height: 18,
              backgroundColor: getFactionColor(myFaction || 'town'),
              borderRadius: 1,
            }}
          />
          <Text variant="labelSmall" style={{ color: Theme.semanticColors.brandPrimary, fontWeight: '600' }}>
            {getRoleData(myRole).name}
          </Text>
          <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textSecondary, flex: 1 }} numberOfLines={1}>
            {objectiveHint}
          </Text>
          <Icon name="chevron-right" size={14} color="textTertiary" />
        </TouchableOpacity>
      )}
    </View>
  );
}
