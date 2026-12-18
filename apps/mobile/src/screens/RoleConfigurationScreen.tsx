/**
 * Mafia: After Dark - Role Configuration Screen
 * Compact faction-grouped role setup with live slot tracking and authoritative sync.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import {
  Text,
  Button,
  Icon,
  QuantitySelector,
  RadioGroup,
  ScreenContainer,
  IconName,
} from '../components/primitives';
import { Theme, Easings } from '../theme';
import { roleRegistry, ROLES } from '@mafia-after-dark/game-engine';
import { RoleId, Faction, RoomSettings, GameMode } from '@mafia-after-dark/shared';
import { useGameStore } from '../store/gameStore';
import { socketService } from '../services/socketService';

const FACTION_GROUPS: { faction: Faction; label: string; icon: IconName }[] = [
  { faction: 'town', label: 'Town Faction', icon: 'shield' },
  { faction: 'mafia', label: 'Mafia Syndicate', icon: 'mask' },
  { faction: 'neutral', label: 'Neutral Agents', icon: 'target' },
];

function buildAutoCounts(targetPlayers: number, mode: GameMode): Partial<Record<RoleId, number>> {
  const counts: Partial<Record<RoleId, number>> = {};
  for (const role of Object.values(ROLES)) {
    const def = roleRegistry.getDefaultCount(role.id, targetPlayers, mode);
    if (def > 0) {
      counts[role.id] = def;
    }
  }
  return counts;
}

export function RoleConfigurationScreen(): React.ReactElement {
  const navigation = useNavigation();
  const currentRoom = useGameStore((s) => s.currentRoom);
  const roomSettings = currentRoom?.settings;

  const [distributionMethod, setDistributionMethod] = useState<'auto' | 'manual' | 'hybrid'>(
    roomSettings?.gameMode === 'custom' ? 'manual' : 'auto'
  );
  const [gameMode] = useState<GameMode>(roomSettings?.gameMode || 'classic');
  const [playerCount, setPlayerCount] = useState<number>(
    roomSettings?.playerCount || roomSettings?.maxPlayers || 7
  );
  const [roleCounts, setRoleCounts] = useState<Partial<Record<RoleId, number>>>(() => {
    if (roomSettings?.customRoles && Object.keys(roomSettings.customRoles).length > 0) {
      return { ...roomSettings.customRoles };
    }
    return buildAutoCounts(roomSettings?.playerCount || 7, roomSettings?.gameMode || 'classic');
  });

  const formOpacity = useSharedValue(0);
  const formTranslateY = useSharedValue(16);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: formTranslateY.value }],
  }));

  useEffect(() => {
    formOpacity.value = withTiming(1, { duration: 350, easing: Easings.smoothOut });
    formTranslateY.value = withSpring(0, { damping: 20, stiffness: 180 });
  }, [formOpacity, formTranslateY]);

  const totalAssigned = useMemo(
    () => Object.values(roleCounts).reduce((sum, count) => sum + (count || 0), 0),
    [roleCounts]
  );

  const validation = useMemo(
    () => roleRegistry.validateConfiguration(roleCounts, playerCount),
    [roleCounts, playerCount]
  );

  const handleMethodChange = (method: 'auto' | 'manual' | 'hybrid') => {
    setDistributionMethod(method);
    if (method === 'auto') {
      setRoleCounts(buildAutoCounts(playerCount, gameMode));
    }
  };

  const handlePlayerCountChange = (count: number) => {
    setPlayerCount(count);
    if (distributionMethod === 'auto') {
      setRoleCounts(buildAutoCounts(count, gameMode));
    }
  };

  const handleRoleCountChange = (roleId: RoleId, count: number) => {
    if (distributionMethod === 'auto') {
      setDistributionMethod('hybrid');
    }
    setRoleCounts((prev) => ({
      ...prev,
      [roleId]: count,
    }));
  };

  const handleSave = () => {
    if (!validation.valid) return;
    const settings: Partial<RoomSettings> = {
      gameMode: distributionMethod === 'manual' ? 'custom' : gameMode,
      playerCount,
      maxPlayers: playerCount,
      customRoles: roleCounts,
    };
    socketService.updateRoomSettings(settings);
    navigation.goBack();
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
              Role Configuration
            </Text>
            <Text variant="bodySmall" color="textSecondary">
              {totalAssigned} / {playerCount} slots assigned
            </Text>
          </View>
        </View>
      }
      footer={
        <View
          style={{
            paddingHorizontal: Theme.spacing.lg,
            paddingTop: Theme.spacing.md,
            paddingBottom: Theme.spacing.sm,
            borderTopWidth: Theme.borderWidth.hairline,
            borderTopColor: Theme.semanticColors.borderDefault,
            backgroundColor: Theme.semanticColors.background,
            gap: Theme.spacing.sm,
          }}
        >
          {!validation.valid && validation.errors.length > 0 ? (
            <Text variant="bodyXSmall" style={{ color: Theme.semanticColors.status.error }}>
              {validation.errors[0]}
            </Text>
          ) : null}
          <Button
            variant="primary"
            size="lg"
            fullWidth
            label="Save Role Setup"
            disabled={!validation.valid}
            onPress={handleSave}
            testID="role-config-save"
          />
        </View>
      }
    >
      <Animated.View style={[animatedStyle, { gap: Theme.spacing.lg }]}>
        {/* Distribution Method */}
        <View
          style={{
            paddingBottom: Theme.spacing.lg,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <Text variant="sectionHeadingSmall" color="textPrimary" style={{ marginBottom: Theme.spacing.md }}>
            Distribution Mode
          </Text>
          <RadioGroup
            value={distributionMethod}
            onChange={(val) => handleMethodChange(val as 'auto' | 'manual' | 'hybrid')}
            options={[
              { value: 'auto', label: 'Automatic', description: 'Balanced preset for current player count' },
              { value: 'hybrid', label: 'Hybrid', description: 'Start from preset and adjust individual roles' },
              { value: 'manual', label: 'Manual', description: 'Full custom control over every slot' },
            ]}
          />
        </View>

        {/* Target Player Count */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingBottom: Theme.spacing.lg,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <View>
            <Text variant="sectionHeadingSmall" color="textPrimary">
              Target Players
            </Text>
            <Text variant="bodyXSmall" color="textMuted">
              Remaining slots: {Math.max(0, playerCount - totalAssigned)}
            </Text>
          </View>
          <QuantitySelector
            value={playerCount}
            min={5}
            max={16}
            onChange={handlePlayerCountChange}
            testID="role-config-player-stepper"
          />
        </View>

        {/* Faction Role Lists */}
        {FACTION_GROUPS.map((group) => {
          const factionRoles = Object.values(ROLES).filter((r) => r.faction === group.faction);
          return (
            <View key={group.faction} style={{ gap: Theme.spacing.xs }}>
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: Theme.spacing.sm,
                  paddingVertical: Theme.spacing.xs,
                }}
              >
                <Icon name={group.icon} size={18} color="brandPrimary" />
                <Text variant="sectionHeadingSmall" color="textPrimary">
                  {group.label}
                </Text>
              </View>

              {factionRoles.map((role, idx) => {
                const count = roleCounts[role.id] || 0;
                const maxForRole = role.id === 'citizen' ? playerCount : Math.min(4, playerCount);
                return (
                  <View
                    key={role.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      paddingVertical: Theme.spacing.md,
                      borderBottomWidth: idx < factionRoles.length - 1 ? Theme.borderWidth.hairline : 0,
                      borderBottomColor: Theme.semanticColors.borderSubtle,
                    }}
                  >
                    <View style={{ flex: 1, marginRight: Theme.spacing.md }}>
                      <Text variant="body" color="textPrimary">
                        {role.name}
                      </Text>
                      <Text variant="bodyXSmall" color="textMuted" numberOfLines={2}>
                        {role.ability}
                      </Text>
                    </View>
                    <QuantitySelector
                      value={count}
                      min={0}
                      max={maxForRole}
                      onChange={(val) => handleRoleCountChange(role.id, val)}
                      disabled={distributionMethod === 'auto'}
                      testID={`role-count-${role.id}`}
                    />
                  </View>
                );
              })}
            </View>
          );
        })}
      </Animated.View>
    </ScreenContainer>
  );
}

export default RoleConfigurationScreen;
