/**
 * Mafia: After Dark - Discussion Phase View
 * Full-width portrait player roster (surviving + eliminated), previous-night summary,
 * and dedicated Chat trigger (no squeezed 280dp sidebar).
 */

import React from 'react';
import { ScrollView, View } from 'react-native';
import { Avatar, Box, Button, Icon, Text } from '../../../components/primitives';
import { Theme } from '../../../theme';
import { ActiveMatchSnapshotDTO, PublicMatchPlayerDTO } from '@mafia-after-dark/shared';
import { getRoleData } from '../../../utils/roleDisplay';

interface DiscussionPhaseViewProps {
  players: PublicMatchPlayerDTO[];
  speakingPlayers: Set<string>;
  myPlayerId: string | null;
  morningAnnouncement: ActiveMatchSnapshotDTO['morningAnnouncement'] | null;
  onOpenChat: () => void;
  unreadChatCount?: number;
}

export function DiscussionPhaseView({
  players,
  speakingPlayers,
  myPlayerId,
  morningAnnouncement,
  onOpenChat,
  unreadChatCount = 0,
}: DiscussionPhaseViewProps): React.ReactElement {
  const alivePlayers = players.filter((p) => p.alive);
  const deadPlayers = players.filter((p) => !p.alive);
  const eliminatedLastNight = morningAnnouncement?.eliminated || [];

  return (
    <ScrollView
      contentContainerStyle={{ padding: Theme.spacing.lg, gap: Theme.spacing.lg, paddingBottom: Theme.spacing.xxl }}
      showsVerticalScrollIndicator={false}
    >
      {/* Previous-night outcome summary */}
      <Box
        style={{
          padding: Theme.spacing.md,
          backgroundColor: Theme.semanticColors.surface,
          borderRadius: Theme.borderRadius.md,
          borderWidth: Theme.borderWidth.hairline,
          borderColor: Theme.semanticColors.borderDefault,
          flexDirection: 'row',
          alignItems: 'center',
          gap: Theme.spacing.sm,
        }}
      >
        <Icon name="weather-sunrise" size="md" color="brandPrimary" />
        <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary, flex: 1 }}>
          {eliminatedLastNight.length > 0
            ? `Last night: ${eliminatedLastNight.map((e) => e.nickname).join(', ')} eliminated.`
            : 'Last night: No one was eliminated.'}
        </Text>
      </Box>

      {/* Surviving players: 2-column social gathering grid for <=6, compact list for 7+ */}
      <Box style={{ gap: Theme.spacing.sm }}>
        <Text variant="sectionHeadingSmall" style={{ color: Theme.semanticColors.textPrimary }}>
          Surviving Players ({alivePlayers.length})
        </Text>

        <View
          style={
            alivePlayers.length <= 6
              ? { flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm }
              : { gap: Theme.spacing.sm }
          }
        >
          {alivePlayers.map((player) => {
            const isSpeaking = player.isSpeaking || speakingPlayers.has(player.id);
            const isSelf = player.id === myPlayerId;
            const useGrid = alivePlayers.length <= 6;
            return (
              <Box
                key={player.id}
                style={{
                  width: useGrid ? '48.5%' : '100%',
                  flexDirection: useGrid ? 'column' : 'row',
                  alignItems: 'center',
                  gap: useGrid ? Theme.spacing.sm : Theme.spacing.md,
                  paddingHorizontal: Theme.spacing.md,
                  paddingVertical: useGrid ? Theme.spacing.lg : Theme.spacing.md,
                  backgroundColor: Theme.semanticColors.surface,
                  borderRadius: Theme.borderRadius.md,
                  borderWidth: isSpeaking ? Theme.borderWidth.default : Theme.borderWidth.hairline,
                  borderColor: isSpeaking
                    ? Theme.semanticColors.brandPrimary
                    : Theme.semanticColors.borderDefault,
                }}
              >
                <Avatar
                  size={useGrid ? 'lg' : 'sm'}
                  initials={player.initials}
                  avatar={player.avatar as any}
                  status="alive"
                  isSpeaking={isSpeaking}
                />
                <View style={{ flex: useGrid ? 0 : 1, minWidth: 0, alignItems: useGrid ? 'center' : 'flex-start' }}>
                  <Text
                    variant="body"
                    style={{
                      color: Theme.semanticColors.textPrimary,
                      fontWeight: '600',
                      textAlign: useGrid ? 'center' : 'left',
                    }}
                    numberOfLines={1}
                  >
                    {player.nickname}
                    {isSelf ? ' (You)' : ''}
                  </Text>
                  <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: 2 }}>
                    {!player.isConnected
                      ? 'Reconnecting'
                      : isSpeaking
                      ? 'Speaking'
                      : player.isMuted
                      ? 'Muted'
                      : 'Voice ready'}
                  </Text>
                </View>
                <View style={useGrid ? { position: 'absolute', top: 10, right: 10 } : undefined}>
                  <Icon
                    name={player.isMuted ? 'microphone-off' : 'microphone'}
                    size="sm"
                    color={isSpeaking ? 'brandPrimary' : 'textMuted'}
                  />
                </View>
              </Box>
            );
          })}
        </View>
      </Box>

      {/* Eliminated players */}
      {deadPlayers.length > 0 && (
        <Box style={{ gap: Theme.spacing.sm }}>
          <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
            Eliminated ({deadPlayers.length})
          </Text>
          <View style={{ gap: Theme.spacing.xs }}>
            {deadPlayers.map((player) => (
                <Box
                key={player.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Theme.spacing.md,
                  paddingHorizontal: Theme.spacing.md,
                  paddingVertical: Theme.spacing.sm,
                  backgroundColor: 'rgba(25, 30, 36, 0.72)',
                  borderRadius: Theme.borderRadius.md,
                  borderWidth: Theme.borderWidth.hairline,
                  borderColor: Theme.semanticColors.borderSubtle,
                }}
              >
                <Avatar
                  size="sm"
                  initials={player.initials}
                  avatar={player.avatar as any}
                  status="eliminated"
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="bodySmall" style={{ color: Theme.semanticColors.textPrimary }} numberOfLines={1}>
                    {player.nickname}
                  </Text>
                  {player.revealedRole && (
                    <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textSecondary }}>
                      {getRoleData(player.revealedRole).name}
                    </Text>
                  )}
                </View>
                <Icon name="skull" size="sm" color="textSecondary" />
              </Box>
            ))}
          </View>
        </Box>
      )}
    </ScrollView>
  );
}
