/**
 * Mafia: After Dark - Match History Screen
 * Chronological record of real completed matches stored locally.
 */

import React, { useState } from 'react';
import { View, TouchableOpacity, Modal, Pressable } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import { Text, Icon, ScreenContainer, Button } from '../components/primitives';
import { Theme } from '../theme';
import { useProfileStore } from '../store/profileStore';
import { MatchHistoryEntry } from '@mafia-after-dark/shared';

function formatDuration(seconds: number): string {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}m ${secs}s`;
}

export function MatchHistoryScreen(): React.ReactElement {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const matchHistory = useProfileStore((s) => s.stats?.matchHistory) || [];
  const [selectedMatch, setSelectedMatch] = useState<MatchHistoryEntry | null>(null);

  return (
    <ScreenContainer
      scroll
      header={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            paddingHorizontal: Theme.spacing.lg,
            paddingVertical: Theme.spacing.md,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <TouchableOpacity
            onPress={() => navigation.goBack()}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', marginRight: Theme.spacing.sm }}
          >
            <Icon name="arrow-left" size={22} color="textPrimary" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text variant="screenTitleSmall" color="textPrimary">
              Match History
            </Text>
            <Text variant="bodySmall" color="textSecondary">
              {matchHistory.length} completed {matchHistory.length === 1 ? 'match' : 'matches'}
            </Text>
          </View>
        </View>
      }
    >
      {matchHistory.length === 0 ? (
        <View style={{ alignItems: 'center', paddingVertical: Theme.spacing.xxxl, gap: Theme.spacing.md }}>
          <Icon name="clock-outline" size={36} color="textMuted" />
          <Text variant="sectionHeadingSmall" color="textPrimary">
            No Matches Recorded Yet
          </Text>
          <Text variant="bodySmall" color="textSecondary" style={{ textAlign: 'center', maxWidth: 280 }}>
            Complete a multiplayer match to view your role outcomes, rounds survived, and faction results here.
          </Text>
          <Button
            variant="primary"
            size="md"
            label="Create a Room"
            onPress={() => navigation.navigate('CreateRoom')}
          />
        </View>
      ) : (
        <View>
          {matchHistory.map((item, idx) => {
            const isWin = item.won;
            const accent = isWin
              ? Theme.semanticColors.faction.town.primary
              : Theme.semanticColors.faction.mafia.primary;

            return (
              <TouchableOpacity
                key={item.id}
                activeOpacity={0.75}
                onPress={() => setSelectedMatch(item)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: Theme.spacing.md,
                  borderBottomWidth: idx < matchHistory.length - 1 ? Theme.borderWidth.hairline : 0,
                  borderBottomColor: Theme.semanticColors.borderSubtle,
                  gap: Theme.spacing.md,
                }}
              >
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: Theme.borderRadius.md,
                    backgroundColor: accent + '20',
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon
                    name={isWin ? 'shield-check' : 'skull'}
                    size={20}
                    color={accent}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text variant="body" color="textPrimary" style={{ fontWeight: '600', textTransform: 'capitalize' }}>
                      {item.role} • {isWin ? 'Victory' : 'Defeat'}
                    </Text>
                    <Text variant="labelXSmall" color="textMuted">
                      {new Date(item.date).toLocaleDateString()}
                    </Text>
                  </View>
                  <Text variant="bodyXSmall" color="textSecondary" style={{ marginTop: 2 }}>
                    {item.gameMode} • {item.players.length} players • {formatDuration(item.duration)}
                  </Text>
                </View>

                <Icon name="chevron-right" size={18} color="textMuted" />
              </TouchableOpacity>
            );
          })}
        </View>
      )}

      <Modal
        visible={selectedMatch !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSelectedMatch(null)}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: Theme.semanticColors.overlay,
            }}
            onPress={() => setSelectedMatch(null)}
          />
          {selectedMatch ? (
            <View
              style={{
                backgroundColor: Theme.semanticColors.surface,
                borderTopLeftRadius: Theme.borderRadius.xl,
                borderTopRightRadius: Theme.borderRadius.xl,
                paddingHorizontal: Theme.spacing.lg,
                paddingTop: Theme.spacing.lg,
                paddingBottom: Math.max(insets.bottom, Theme.spacing.lg),
                gap: Theme.spacing.md,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                <Text variant="sectionHeading" color="textPrimary" style={{ textTransform: 'capitalize' }}>
                  {selectedMatch.role} ({selectedMatch.faction})
                </Text>
                <TouchableOpacity onPress={() => setSelectedMatch(null)}>
                  <Icon name="close" size={20} color="textSecondary" />
                </TouchableOpacity>
              </View>
              <Text variant="bodySmall" color="textSecondary">
                Outcome: {selectedMatch.won ? 'VICTORY' : 'DEFEAT'} • {selectedMatch.alive ? 'Survived' : 'Eliminated'}
              </Text>
              <Text variant="bodySmall" color="textSecondary">
                Mode: {selectedMatch.gameMode} • Players: {selectedMatch.players.length} • Duration: {formatDuration(selectedMatch.duration)}
              </Text>
              <Text variant="bodySmall" color="textSecondary">
                Final Round: {selectedMatch.round}
              </Text>
            </View>
          ) : null}
        </View>
      </Modal>
    </ScreenContainer>
  );
}

export default MatchHistoryScreen;
