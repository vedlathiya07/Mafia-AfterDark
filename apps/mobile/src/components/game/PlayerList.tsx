/**
 * Mafia: After Dark - Player List
 * Displays list of players with role, status, and speaking indicators
 */

import React from 'react';
import { FlatList, View, TouchableOpacity } from 'react-native';
import { Box, Text, Icon, Avatar, PlayerRow } from '../primitives';
import { Theme } from '../../theme';
import { GamePlayer, Faction, GamePhase, RoleId } from '@mafia-after-dark/shared';

interface PlayerListProps {
  players: GamePlayer[];
  myPlayerId: string | null;
  showRole?: boolean;
  showSpeaking?: boolean;
  speakingPlayers?: Set<string>;
  variant?: 'lobby' | 'gameplay' | 'compact' | 'results';
  onPlayerPress?: (playerId: string) => void;
  filterFaction?: Faction;
  filterAlive?: boolean;
}

export function PlayerList({
  players,
  myPlayerId,
  showRole = false,
  showSpeaking = false,
  speakingPlayers = new Set(),
  variant = 'gameplay',
  onPlayerPress,
  filterFaction,
  filterAlive = true,
}: PlayerListProps): React.ReactElement {
  const filteredPlayers = players.filter(p => {
    if (filterAlive && !p.alive) return false;
    if (filterFaction && p.faction !== filterFaction) return false;
    return true;
  });

  const renderPlayer = ({ item }: { item: GamePlayer }) => {
    const isSelf = item.id === myPlayerId;
    const isSpeaking = speakingPlayers.has(item.id);

    if (variant === 'compact') {
      return (
        <Box
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: Theme.spacing.md,
            paddingVertical: Theme.spacing.xs,
            backgroundColor: isSelf ? Theme.semanticColors.brandPrimary + '10' : 'transparent',
            borderRadius: Theme.borderRadius.md,
            marginHorizontal: Theme.spacing.md,
          }}
        >
          <Avatar
            size="xs"
            initials={item.initials}
            avatar={item.avatar as any}
            faction={item.faction}
            status={item.alive ? 'alive' : 'eliminated'}
            isSpeaking={isSpeaking}
          />
          <Text
            variant="bodySmall"
            style={{
              marginLeft: Theme.spacing.sm,
              color: isSelf ? Theme.semanticColors.brandPrimary : Theme.semanticColors.textPrimary,
              flex: 1,
            }}
          >
            {item.nickname}{isSelf && ' (You)'}
          </Text>
          {showRole && item.alive && (
            <Text variant="labelXSmall" style={{ color: getFactionColor(item.faction), textTransform: 'uppercase' }}>
              {getRoleLabel(item.role)}
            </Text>
          )}
          {isSpeaking && (
            <Icon name="volume-high" size="xs" color="brandPrimary" />
          )}
        </Box>
      );
    }

    if (variant === 'results') {
      return (
        <TouchableOpacity
          onPress={() => onPlayerPress?.(item.id)}
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            padding: Theme.spacing.md,
            backgroundColor: Theme.semanticColors.surface,
            borderRadius: Theme.borderRadius.lg,
            borderWidth: Theme.borderWidth.thin,
            borderColor: getFactionColor(item.faction) + '40',
            marginHorizontal: Theme.spacing.md,
            marginVertical: Theme.spacing.xs,
          }}
        >
          <Avatar
            size="md"
            initials={item.initials}
            avatar={item.avatar as any}
            faction={item.faction}
            status={item.alive ? 'alive' : 'eliminated'}
          />
          <Box style={{ flex: 1, marginLeft: Theme.spacing.md }}>
            <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm, flexWrap: 'wrap' }}>
              <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
                {item.nickname}{isSelf && ' (You)'}
              </Text>
              <Box
                style={{
                  paddingHorizontal: Theme.spacing.sm,
                  paddingVertical: 2,
                  backgroundColor: getFactionColor(item.faction) + '20',
                  borderRadius: Theme.borderRadius.xs,
                  borderWidth: Theme.borderWidth.hairline,
                  borderColor: getFactionColor(item.faction),
                }}
              >
                <Text variant="labelXSmall" style={{ color: getFactionColor(item.faction), fontWeight: '600', textTransform: 'uppercase' }}>
                  {getFactionLabel(item.faction)}
                </Text>
              </Box>
              <Box
                style={{
                  paddingHorizontal: Theme.spacing.sm,
                  paddingVertical: 2,
                  backgroundColor: getFactionColor(item.faction) + '20',
                  borderRadius: Theme.borderRadius.xs,
                  borderWidth: Theme.borderWidth.hairline,
                  borderColor: getFactionColor(item.faction),
                }}
              >
                <Text variant="labelXSmall" style={{ color: getFactionColor(item.faction), fontWeight: '600' }}>
                  {getRoleLabel(item.role)}
                </Text>
              </Box>
            </Box>
            <Text variant="labelSmall" style={{ color: item.alive ? Theme.semanticColors.faction.town.primary : Theme.semanticColors.status.error, marginTop: 2 }}>
              {item.alive ? 'Survived' : 'Eliminated'}
            </Text>
          </Box>
          <Icon name="chevron-right" size="md" color="textMuted" />
        </TouchableOpacity>
      );
    }

    // Map RoleId to PlayerRole for PlayerRow
        const roleToPlayerRole = (role: RoleId | undefined): 'mafia' | 'town' | 'neutral' | 'unknown' | 'spectator' | undefined => {
          if (!role) return undefined;
          if (role === 'mafia') return 'mafia';
          if (['citizen', 'police', 'doctor', 'mayor', 'vigilante', 'spy'].includes(role)) return 'town';
          if (['jester', 'assassin', 'survivor', 'executioner'].includes(role)) return 'neutral';
          return 'unknown';
        };

        const playerStatus = isSpeaking
            ? 'speaking'
            : item.isHost
            ? 'host'
            : item.alive
            ? 'alive'
            : 'eliminated';

          return (
            <PlayerRow
              playerId={item.id}
              name={item.nickname}
              avatar={item.avatar as any}
              initials={item.initials}
              status={playerStatus}
              variant="gameplay"
              showMic={showSpeaking}
              showReady={false}
              role={showRole && item.alive ? roleToPlayerRole(item.role) : undefined}
              onPress={onPlayerPress ? () => onPlayerPress!(item.id) : undefined}
              testID={`player-${item.id}`}
            />
          );
  };

  if (filteredPlayers.length === 0) {
    return (
      <Box style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: Theme.spacing.xl }}>
        <Icon name="account-off" size="xxl" color="textMuted" />
        <Text variant="body" style={{ color: Theme.semanticColors.textMuted, marginTop: Theme.spacing.md, textAlign: 'center' }}>
          No players found
        </Text>
      </Box>
    );
  }

  return (
    <FlatList
      data={filteredPlayers}
      renderItem={renderPlayer}
      keyExtractor={item => item.id}
      contentContainerStyle={{
        paddingHorizontal: variant === 'compact' ? 0 : Theme.spacing.md,
        paddingVertical: Theme.spacing.sm,
        gap: variant === 'compact' ? 0 : Theme.spacing.xs,
      }}
      showsVerticalScrollIndicator={false}
      ListEmptyComponent={
        <Box align="center" style={{ paddingVertical: Theme.spacing.xl }}>
          <Icon name="account-group" size="xxl" color="textMuted" />
          <Text variant="body" style={{ color: Theme.semanticColors.textMuted, marginTop: Theme.spacing.md, textAlign: 'center' }}>
            No players
          </Text>
        </Box>
      }
    />
  );
}

function getFactionColor(faction: Faction): string {
  switch (faction) {
    case 'town': return Theme.semanticColors.faction.town.primary;
    case 'mafia': return Theme.semanticColors.faction.mafia.primary;
    case 'neutral': return Theme.semanticColors.faction.neutral.primary;
    default: return Theme.semanticColors.brandPrimary;
  }
}

function getFactionLabel(faction: Faction): string {
  switch (faction) {
    case 'town': return 'Town';
    case 'mafia': return 'Mafia';
    case 'neutral': return 'Neutral';
    default: return 'Unknown';
  }
}

function getRoleLabel(role: string): string {
  const labels: Record<string, string> = {
    citizen: 'Citizen',
    police: 'Police',
    doctor: 'Doctor',
    mayor: 'Mayor',
    vigilante: 'Vigilante',
    spy: 'Spy',
    mafia: 'Mafia',
    jester: 'Jester',
    assassin: 'Assassin',
    survivor: 'Survivor',
    executioner: 'Executioner',
  };
  return labels[role] || role;
}