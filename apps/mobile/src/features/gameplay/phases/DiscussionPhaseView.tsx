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

      {/* Surviving players roster */}
      <Box style={{ gap: Theme.spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <Text variant="sectionHeadingSmall" style={{ color: Theme.semanticColors.textPrimary }}>
            Surviving Players ({alivePlayers.length})
          </Text>
          <Button
            variant="secondary"
            size="sm"
            label={unreadChatCount > 0 ? `Chat (${unreadChatCount})` : 'Open Chat'}
            icon={<Icon name="forum" size="sm" color="ivory" />}
            onPress={onOpenChat}
          />
        </View>

        <View style={{ gap: Theme.spacing.xs }}>
          {alivePlayers.map((player) => {
            const isSpeaking = player.isSpeaking || speakingPlayers.has(player.id);
            const isSelf = player.id === myPlayerId;
            return (
              <Box
                key={player.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Theme.spacing.md,
                  paddingHorizontal: Theme.spacing.md,
                  paddingVertical: Theme.spacing.sm,
                  backgroundColor: Theme.semanticColors.surface,
                  borderRadius: Theme.borderRadius.md,
                  borderWidth: isSpeaking ? Theme.borderWidth.default : Theme.borderWidth.hairline,
                  borderColor: isSpeaking
                    ? Theme.semanticColors.brandPrimary
                    : Theme.semanticColors.borderDefault,
                }}
              >
                <Avatar
                  size="sm"
                  initials={player.initials}
                  avatar={player.avatar as any}
                  status="alive"
                  isSpeaking={isSpeaking}
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }} numberOfLines={1}>
                    {player.nickname}
                    {isSelf ? ' (You)' : ''}
                  </Text>
                  <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                    {!player.isConnected
                      ? 'Reconnecting'
                      : isSpeaking
                      ? 'Speaking'
                      : player.isMuted
                      ? 'Muted'
                      : 'Voice ready'}
                  </Text>
                </View>
                <Icon
                  name={player.isMuted ? 'microphone-off' : 'microphone'}
                  size="sm"
                  color={isSpeaking ? 'brandPrimary' : 'textMuted'}
                />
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
                  backgroundColor: Theme.semanticColors.surfaceOverlay,
                  borderRadius: Theme.borderRadius.md,
                  opacity: 0.72,
                }}
              >
                <Avatar
                  size="sm"
                  initials={player.initials}
                  avatar={player.avatar as any}
                  status="eliminated"
                />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary }} numberOfLines={1}>
                    {player.nickname}
                  </Text>
                  {player.revealedRole && (
                    <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                      {getRoleData(player.revealedRole).name}
                    </Text>
                  )}
                </View>
                <Icon name="skull" size="sm" color="textMuted" />
              </Box>
            ))}
          </View>
        </Box>
      )}
    </ScrollView>
  );
}
