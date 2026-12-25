/**
 * Mafia: After Dark - Morning Phase View
 * Displays overnight eliminations, surviving player count, and public night events.
 */

import React from 'react';
import { ScrollView, View } from 'react-native';
import { Avatar, Box, Icon, Text } from '../../../components/primitives';
import { Theme } from '../../../theme';
import { ActiveMatchSnapshotDTO, PublicMatchPlayerDTO } from '@mafia-after-dark/shared';
import { getFactionColor, getRoleData } from '../../../utils/roleDisplay';

interface MorningPhaseViewProps {
  phase?: string;
  round: number;
  players: PublicMatchPlayerDTO[];
  announcement: ActiveMatchSnapshotDTO['morningAnnouncement'] | null;
}

export function MorningPhaseView({
  phase = 'morning',
  round,
  players,
  announcement,
}: MorningPhaseViewProps): React.ReactElement {
  const aliveCount = players.filter((p) => p.alive).length;
  const eliminated = announcement?.eliminated || [];
  const publicEvents = (announcement?.events || []).filter(
    (e) => e.public && e.type !== 'player-died'
  );

  return (
    <ScrollView
      contentContainerStyle={{ padding: Theme.spacing.lg, gap: Theme.spacing.lg, paddingBottom: Theme.spacing.xxl }}
      showsVerticalScrollIndicator={false}
    >
      <Box style={{ gap: Theme.spacing.xs }}>
        <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
          Morning — Day {round}
        </Text>
        <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary }}>
          {aliveCount} {aliveCount === 1 ? 'player remains' : 'players remain'} alive. Discussion begins shortly.
        </Text>
      </Box>

      {phase === 'dawn' && eliminated.length === 0 ? (
        <Box
          style={{
            padding: Theme.spacing.xl,
            backgroundColor: Theme.semanticColors.surface,
            borderRadius: Theme.borderRadius.lg,
            borderWidth: Theme.borderWidth.thin,
            borderColor: Theme.semanticColors.borderDefault,
            alignItems: 'center',
            gap: Theme.spacing.sm,
          }}
        >
          <Icon name="weather-sunrise" size="xxl" color="brandPrimary" />
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, textAlign: 'center' }}>
            Dawn Breaks
          </Text>
          <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
            Resolving the night’s events...
          </Text>
        </Box>
      ) : eliminated.length > 0 ? (
        <Box style={{ gap: Theme.spacing.md }}>
          {eliminated.map((person) => (
            <Box
              key={person.playerId}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: Theme.spacing.md,
                padding: Theme.spacing.lg,
                backgroundColor: Theme.semanticColors.surface,
                borderRadius: Theme.borderRadius.lg,
                borderWidth: Theme.borderWidth.thin,
                borderColor: person.faction
                  ? getFactionColor(person.faction)
                  : Theme.semanticColors.borderDefault,
              }}
            >
              <Avatar
                size="lg"
                avatar={person.avatar as any}
                initials={person.initials}
                status="eliminated"
              />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '600' }}>
                  {person.nickname} was eliminated during the night.
                </Text>
                {person.role && (
                  <Text
                    variant="labelSmall"
                    style={{
                      color: person.faction ? getFactionColor(person.faction) : Theme.semanticColors.textSecondary,
                      marginTop: 4,
                    }}
                  >
                    Role: {getRoleData(person.role).name}
                  </Text>
                )}
              </View>
              <Icon name="skull" size="lg" color="status.error" />
            </Box>
          ))}
        </Box>
      ) : (
        <Box
          style={{
            padding: Theme.spacing.xl,
            backgroundColor: Theme.semanticColors.surface,
            borderRadius: Theme.borderRadius.lg,
            borderWidth: Theme.borderWidth.thin,
            borderColor: Theme.semanticColors.faction.town.primary,
            alignItems: 'center',
            gap: Theme.spacing.sm,
          }}
        >
          <Icon name="shield-check" size="xxl" color="faction-town-primary" />
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, textAlign: 'center' }}>
            Peaceful Night
          </Text>
          <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
            No one was eliminated during the night.
          </Text>
        </Box>
      )}

      {publicEvents.length > 0 && (
        <Box style={{ gap: Theme.spacing.sm }}>
          <Text variant="labelSmall" style={{ color: Theme.semanticColors.textSecondary }}>
            Overnight Report
          </Text>
          {publicEvents.map((ev) => (
            <Box
              key={ev.id}
              style={{
                padding: Theme.spacing.md,
                backgroundColor: Theme.semanticColors.surfaceOverlay,
                borderRadius: Theme.borderRadius.md,
                borderWidth: Theme.borderWidth.hairline,
                borderColor: Theme.semanticColors.borderDefault,
              }}
            >
              <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary }}>
                {(ev.data?.message as string) || ev.type.replace(/-/g, ' ')}
              </Text>
            </Box>
          ))}
        </Box>
      )}
    </ScrollView>
  );
}
