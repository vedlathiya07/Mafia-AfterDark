/**
 * Mafia: After Dark - Game Mode Selection Screen
 * Distinctive editorial mode gallery powered by authoritative MODE_CONFIG_REGISTRY.
 */

import React, { useState } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Text, Button, Icon, ScreenContainer, IconName } from '../components/primitives';
import { Theme } from '../theme';
import {
  GameMode,
  MODE_CONFIG_REGISTRY,
  getModeConfig,
  clampPlayerCountForMode,
} from '@mafia-after-dark/shared';
import { RootStackParamList } from '../navigation/types';
import { useGameStore } from '../store/gameStore';
import { socketService } from '../services/socketService';

type RouteParams = RouteProp<RootStackParamList, 'GameModeSelection'>;

const MODE_ICONS: Record<GameMode, IconName> = {
  classic: 'shield-check',
  quick: 'timer',
  mystery: 'help-circle',
  advanced: 'crown',
  chaos: 'sparkles',
  custom: 'cog',
};

export function GameModeSelectionScreen(): React.ReactElement {
  const navigation = useNavigation();
  const route = useRoute<RouteParams>();
  const { isHost, roomCode } = route.params;
  const currentSettings = useGameStore((s) => s.currentRoom?.settings);
  const [selectedMode, setSelectedMode] = useState<GameMode>(currentSettings?.gameMode || 'classic');

  const modes = Object.values(MODE_CONFIG_REGISTRY);

  const handleConfirm = () => {
    if (isHost && roomCode) {
      const cfg = getModeConfig(selectedMode);
      const nextPlayers = clampPlayerCountForMode(
        selectedMode,
        currentSettings?.playerCount || cfg.defaultPlayers
      );
      socketService.updateRoomSettings({
        gameMode: selectedMode,
        playerCount: nextPlayers,
        maxPlayers: Math.max(nextPlayers, Math.min(cfg.maxPlayers, currentSettings?.maxPlayers || cfg.maxPlayers)),
        nightDuration: cfg.defaultDurations.night,
        discussionDuration: cfg.defaultDurations.discussion,
        votingDuration: cfg.defaultDurations.voting,
        revoteDuration: cfg.defaultDurations.revote,
        distributionMethod: cfg.distributionRule === 'manual' ? 'manual' : 'automatic',
      });
    }
    if (selectedMode === 'custom' && roomCode) {
      navigation.navigate('RoleConfiguration', { roomCode });
    } else {
      navigation.goBack();
    }
  };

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
              Game Mode
            </Text>
            <Text variant="bodySmall" color="textSecondary">
              Authoritative rulesets & player capacities
            </Text>
          </View>
        </View>
      }
      footer={
        isHost ? (
          <View
            style={{
              paddingHorizontal: Theme.spacing.lg,
              paddingTop: Theme.spacing.md,
              paddingBottom: Theme.spacing.sm,
              borderTopWidth: Theme.borderWidth.hairline,
              borderTopColor: Theme.semanticColors.borderDefault,
              backgroundColor: Theme.semanticColors.background,
            }}
          >
            <Button
              variant="primary"
              size="lg"
              fullWidth
              label={selectedMode === 'custom' ? 'Configure Custom Cast' : 'Apply Game Mode'}
              onPress={handleConfirm}
            />
          </View>
        ) : undefined
      }
    >
      <View>
        {modes.map((mode, index) => {
          const isSelected = selectedMode === mode.id;
          return (
            <TouchableOpacity
              key={mode.id}
              activeOpacity={0.75}
              disabled={!isHost}
              onPress={() => setSelectedMode(mode.id)}
              style={{
                paddingVertical: Theme.spacing.lg,
                paddingHorizontal: Theme.spacing.md,
                borderBottomWidth: index < modes.length - 1 ? Theme.borderWidth.hairline : 0,
                borderBottomColor: Theme.semanticColors.borderSubtle,
                borderLeftWidth: 3,
                borderLeftColor: isSelected ? Theme.semanticColors.brandPrimary : 'transparent',
                backgroundColor: isSelected
                  ? Theme.semanticColors.brandPrimary + '14'
                  : 'transparent',
              }}
              testID={`mode-option-${mode.id}`}
            >
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Theme.spacing.md }}>
                <View
                  style={{
                    width: 42,
                    height: 42,
                    borderRadius: Theme.borderRadius.md,
                    backgroundColor: isSelected
                      ? Theme.semanticColors.brandPrimary + '24'
                      : Theme.semanticColors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon
                    name={MODE_ICONS[mode.id]}
                    size={20}
                    color={isSelected ? 'brandPrimary' : 'textSecondary'}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text
                      variant="sectionHeadingSmall"
                      style={{
                        color: isSelected
                          ? Theme.semanticColors.brandPrimary
                          : Theme.semanticColors.textPrimary,
                      }}
                    >
                      {mode.label}
                    </Text>
                    {isSelected ? (
                      <Icon name="check-circle" size={18} color="brandPrimary" />
                    ) : null}
                  </View>

                  <Text variant="labelXSmall" color="textMuted" style={{ marginTop: 2 }}>
                    {mode.tagline} • {mode.minPlayers}–{mode.maxPlayers} players • Night {mode.defaultDurations.night}s / Vote {mode.defaultDurations.voting}s
                  </Text>

                  <Text variant="bodySmall" color="textSecondary" style={{ marginTop: Theme.spacing.xs }}>
                    {mode.description}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </View>
    </ScreenContainer>
  );
}

export default GameModeSelectionScreen;
