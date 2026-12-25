/**
 * Mafia: After Dark - Private Role Reveal View
 * Renders inside GameplayScreen during role-assignment / role-reveal so the screen is never blank.
 */

import React from 'react';
import { ScrollView } from 'react-native';
import { Box, Button, Text } from '../../../components/primitives';
import { RoleCard } from '../../../components/game/RoleCard';
import { Theme } from '../../../theme';
import { RoleId } from '@mafia-after-dark/shared';
import { getRoleData } from '../../../utils/roleDisplay';

interface RoleRevealViewProps {
  myRole: RoleId | null;
  acknowledged: boolean;
  onAcknowledge: () => void;
}

export function RoleRevealView({
  myRole,
  acknowledged,
  onAcknowledge,
}: RoleRevealViewProps): React.ReactElement {
  if (!myRole) {
    return (
      <Box style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xl, gap: Theme.spacing.md }}>
        <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
          Dealing Identities...
        </Text>
        <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
          Assigning secret roles for this match.
        </Text>
      </Box>
    );
  }

  return (
    <ScrollView
      contentContainerStyle={{
        padding: Theme.spacing.lg,
        alignItems: 'center',
        gap: Theme.spacing.lg,
        paddingBottom: Theme.spacing.xxl,
      }}
      showsVerticalScrollIndicator={false}
    >
      <Text variant="labelSmall" style={{ color: Theme.semanticColors.brandPrimary, letterSpacing: 1.2 }}>
        CONFIDENTIAL DOSSIER — KEEP SCREEN PRIVATE
      </Text>

      <RoleCard role={getRoleData(myRole)} variant="reveal" reveal={true} />

      <Button
        variant={acknowledged ? 'secondary' : 'primary'}
        size="lg"
        fullWidth
        label={acknowledged ? 'Waiting for Night Phase...' : 'I Understand My Role'}
        onPress={onAcknowledge}
      />
    </ScrollView>
  );
}
