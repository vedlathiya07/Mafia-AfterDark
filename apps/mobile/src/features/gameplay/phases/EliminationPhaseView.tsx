/**
 * Mafia: After Dark - Elimination Phase View
 */

import React from 'react';
import { Avatar, Box, Icon, Text } from '../../../components/primitives';
import { Theme } from '../../../theme';
import { ActiveMatchSnapshotDTO } from '@mafia-after-dark/shared';
import { getFactionColor, getRoleData } from '../../../utils/roleDisplay';

interface EliminationPhaseViewProps {
  elimination: ActiveMatchSnapshotDTO['latestElimination'] | null;
  remainingAliveCount?: number;
}

export function EliminationPhaseView({
  elimination,
  remainingAliveCount,
}: EliminationPhaseViewProps): React.ReactElement {
  if (!elimination) {
    return (
      <Box style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xl, gap: Theme.spacing.md }}>
        <Icon name="gavel" size="xxl" color="brandPrimary" />
        <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, textAlign: 'center' }}>
          No Elimination
        </Text>
        <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
          The town could not reach a majority decision. Night falls shortly.
        </Text>
      </Box>
    );
  }

  return (
    <Box style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xl, gap: Theme.spacing.md }}>
      <Avatar
        size="xl"
        avatar={elimination.avatar as any}
        initials={elimination.initials}
        status="eliminated"
      />
      <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary, textAlign: 'center' }}>
        {elimination.nickname} Eliminated
      </Text>
      <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
        Voted out by the town ({elimination.votes} {elimination.votes === 1 ? 'vote' : 'votes'}).
      </Text>
      {typeof remainingAliveCount === 'number' && (
        <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, textAlign: 'center' }}>
          {remainingAliveCount} {remainingAliveCount === 1 ? 'player remains' : 'players remain'} • Night falls shortly
        </Text>
      )}
      {elimination.role && (
        <Text
          variant="labelSmall"
          style={{
            color: elimination.faction ? getFactionColor(elimination.faction) : Theme.semanticColors.brandPrimary,
          }}
        >
          Revealed Role: {getRoleData(elimination.role).name}
        </Text>
      )}
    </Box>
  );
}
