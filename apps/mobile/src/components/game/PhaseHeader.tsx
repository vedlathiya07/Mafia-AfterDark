/**
 * Mafia: After Dark - Phase Header
 * Displays current phase, round, and countdown
 */

import React from 'react';
import { Box, Text, Icon } from '../primitives';
import { Countdown } from '../primitives/Countdown';
import { Theme } from '../../theme';
import { GamePhase } from '@mafia-after-dark/shared';
import { IconName } from '../primitives/Icon';

interface PhaseHeaderProps {
  phase: GamePhase;
  round: number;
  timeRemaining: number;
  title?: string;
  showRound?: boolean;
}

export function PhaseHeader({
  phase,
  round,
  timeRemaining,
  title,
  showRound = true,
}: PhaseHeaderProps): React.ReactElement {
  const phaseColor = getPhaseColor(phase);
  const phaseIcon = getPhaseIcon(phase);
  const phaseLabel = title || getPhaseLabel(phase);

  return (
    <Box
      style={{
        paddingHorizontal: Theme.spacing.lg,
        paddingVertical: Theme.spacing.md,
        backgroundColor: phaseColor + '15',
        borderBottomWidth: Theme.borderWidth.hairline,
        borderBottomColor: phaseColor + '40',
      }}
    >
      <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.sm }}>
        <Box
          w={36}
          h={36}
          rounded="round"
          bg={phaseColor + '20'}
          align="center"
          justify="center"
        >
          <Icon name={phaseIcon} size="lg" color={phaseColor} />
        </Box>
        <Box style={{ flex: 1 }}>
          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm, flexWrap: 'wrap' }}>
            <Text variant="screenTitle" style={{ color: phaseColor }}>
              {phaseLabel}
            </Text>
            {showRound && round > 0 && (
              <Box
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: Theme.spacing.sm,
                  paddingVertical: 2,
                  backgroundColor: phaseColor + '20',
                  borderRadius: Theme.borderRadius.xs,
                  borderWidth: Theme.borderWidth.thin,
                  borderColor: phaseColor,
                }}
              >
                <Icon name="numeric-1-box" size="xs" color={phaseColor} />
                <Text variant="labelXSmall" style={{ color: phaseColor, fontFamily: Theme.fontFamilies.monoMedium }}>
                  Round {round}
                </Text>
              </Box>
            )}
          </Box>
        </Box>
        <Countdown duration={timeRemaining} variant="compact" />
      </Box>
    </Box>
  );
}

function getPhaseColor(phase: GamePhase): string {
  switch (phase) {
    case 'night':
    case 'dawn':
      return Theme.semanticColors.faction.mafia.primary;
    case 'morning':
    case 'discussion':
      return Theme.semanticColors.faction.town.primary;
    case 'voting':
    case 'revoting':
      return Theme.semanticColors.brandPrimary;
    case 'elimination':
      return Theme.semanticColors.status.error;
    case 'results':
      return Theme.semanticColors.brandPrimary;
    case 'role-reveal':
      return Theme.semanticColors.faction.neutral.primary;
    default:
      return Theme.semanticColors.brandPrimary;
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
    case 'results':
      return 'trophy';
    case 'role-reveal':
      return 'mask';
    case 'role-assignment':
      return 'account-search';
    default:
      return 'clock';
  }
}

function getPhaseLabel(phase: GamePhase): string {
  const labels: Record<GamePhase, string> = {
    'lobby': 'Lobby',
    'role-assignment': 'Assigning Roles',
    'role-reveal': 'Role Reveal',
    'night': 'Night Phase',
    'dawn': 'Dawn',
    'morning': 'Morning',
    'discussion': 'Discussion',
    'voting': 'Voting',
    'revoting': 'Revoting',
    'elimination': 'Elimination',
    'win-evaluation': 'Evaluating',
    'results': 'Results',
    'rematch': 'Rematch',
  };
  return labels[phase] || phase;
}