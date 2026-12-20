/**
 * Mafia: After Dark - Role Configuration Screen
 * Character-selection experience using authoritative game-engine distribution,
 * compact portraits, modal dossier inspection, and real backend persistence.
 */

import React, { useState, useEffect, useMemo } from 'react';
import { View, TouchableOpacity, Modal, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import {
  Text,
  Button,
  Icon,
  QuantitySelector,
  Dropdown,
  ScreenContainer,
} from '../components/primitives';
import { RolePortrait } from '../artwork';
import { Theme } from '../theme';
import {
  roleRegistry,
  ROLES,
  calculateAutomaticDistribution,
  calculateHybridDistribution,
  RoleSelection,
} from '@mafia-after-dark/game-engine';
import {
  RoleId,
  Faction,
  RoomSettings,
  GameMode,
  Role,
  getModeConfig,
  clampPlayerCountForMode,
} from '@mafia-after-dark/shared';
import { useGameStore } from '../store/gameStore';
import { socketService } from '../services/socketService';

const DISTRIBUTION_OPTIONS: {
  value: 'automatic' | 'hybrid' | 'manual';
  label: string;
  description: string;
}[] = [
  {
    value: 'automatic',
    label: 'Automatic',
    description: 'Server builds a balanced cast automatically for connected players',
  },
  {
    value: 'hybrid',
    label: 'Hybrid',
    description: 'Lock your chosen roles and auto-fill remaining slots at match start',
  },
  {
    value: 'manual',
    label: 'Manual',
    description: 'Exact role counts configured by the host (must match player count)',
  },
];

const FACTION_FILTERS: { value: Faction | 'all'; label: string }[] = [
  { value: 'all', label: 'All Factions (11)' },
  { value: 'town', label: 'Town Faction (6)' },
  { value: 'mafia', label: 'Mafia Syndicate (1)' },
  { value: 'neutral', label: 'Neutral Agents (4)' },
];

const FACTION_COLORS: Record<Faction, string> = {
  town: Theme.semanticColors.faction.town.primary,
  mafia: Theme.semanticColors.faction.mafia.primary,
  neutral: Theme.semanticColors.faction.neutral.primary,
};

function computeBalancedCounts(
  targetPlayers: number,
  mode: GameMode,
  settings: RoomSettings
): Partial<Record<RoleId, number>> {
  const result = calculateAutomaticDistribution(targetPlayers, mode, settings);
  const clean: Partial<Record<RoleId, number>> = {};
  for (const [id, count] of Object.entries(result.roleCounts)) {
    if (count > 0) clean[id as RoleId] = count;
  }
  return clean;
}

export function RoleConfigurationScreen(): React.ReactElement {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const currentRoom = useGameStore((s) => s.currentRoom);
  const roomSettings = currentRoom?.settings;

  const gameMode: GameMode = roomSettings?.gameMode || 'classic';
  const modeConfig = getModeConfig(gameMode);

  const initialExpectedPlayers = clampPlayerCountForMode(
    gameMode,
    roomSettings?.playerCount || roomSettings?.maxPlayers || modeConfig.defaultPlayers
  );

  const [distributionMethod, setDistributionMethod] = useState<'automatic' | 'hybrid' | 'manual'>(
    roomSettings?.distributionMethod || (gameMode === 'custom' ? 'manual' : 'automatic')
  );
  const [expectedPlayers, setExpectedPlayers] = useState<number>(initialExpectedPlayers);
  const [factionFilter, setFactionFilter] = useState<Faction | 'all'>('all');
  const [inspectRole, setInspectRole] = useState<Role | null>(null);
  const [saving, setSaving] = useState(false);

  const fallbackSettings: RoomSettings = useMemo(
    () => ({
      gameMode,
      playerCount: expectedPlayers,
      maxPlayers: roomSettings?.maxPlayers || modeConfig.maxPlayers,
      nightDuration: roomSettings?.nightDuration || modeConfig.defaultDurations.night,
      discussionDuration: roomSettings?.discussionDuration || modeConfig.defaultDurations.discussion,
      votingDuration: roomSettings?.votingDuration || modeConfig.defaultDurations.voting,
      revoteDuration: roomSettings?.revoteDuration || modeConfig.defaultDurations.revote,
      roleReveal: roomSettings?.roleReveal || 'faction',
      spectatorLevel: roomSettings?.spectatorLevel || 'limited',
      voicePermissions: roomSettings?.voicePermissions || {
        lobby: 'public',
        roleReveal: 'restricted',
        night: 'mafia-only',
        morning: 'moderator',
        discussion: 'living-public',
        voting: 'configured',
        spectator: 'separate',
        results: 'public',
      },
      distributionMethod,
      customRoles: roomSettings?.customRoles || {},
      randomEvents: roomSettings?.randomEvents ?? false,
      secretMissions: roomSettings?.secretMissions ?? false,
    }),
    [gameMode, expectedPlayers, roomSettings, modeConfig, distributionMethod]
  );

  const [roleCounts, setRoleCounts] = useState<Partial<Record<RoleId, number>>>(() => {
    const saved = roomSettings?.customRoles;
    if (saved && Object.values(saved).some((v) => (v || 0) > 0)) {
      return { ...saved };
    }
    return computeBalancedCounts(initialExpectedPlayers, gameMode, fallbackSettings);
  });

  useEffect(() => {
    if (distributionMethod === 'automatic') {
      setRoleCounts(computeBalancedCounts(expectedPlayers, gameMode, fallbackSettings));
    }
  }, [distributionMethod, expectedPlayers, gameMode, fallbackSettings]);

  const totalAssigned = useMemo(
    () => Object.values(roleCounts).reduce((sum, count) => sum + (count || 0), 0),
    [roleCounts]
  );

  const slotDelta = expectedPlayers - totalAssigned;

  const validation = useMemo(() => {
    if (distributionMethod === 'automatic') {
      return { valid: true, errors: [] as string[] };
    }
    if (distributionMethod === 'hybrid') {
      const selections: RoleSelection[] = Object.entries(roleCounts)
        .filter(([, count]) => (count || 0) > 0)
        .map(([roleId, count]) => ({ roleId: roleId as RoleId, count: count || 0, locked: true }));
      const res = calculateHybridDistribution(selections, expectedPlayers, gameMode, fallbackSettings);
      return { valid: res.valid, errors: res.errors };
    }
    return roleRegistry.validateConfiguration(roleCounts, expectedPlayers);
  }, [distributionMethod, roleCounts, expectedPlayers, gameMode, fallbackSettings]);

  const visibleRoles = useMemo(
    () =>
      Object.values(ROLES).filter((r) => factionFilter === 'all' || r.faction === factionFilter),
    [factionFilter]
  );

  const handleMethodChange = (next: 'automatic' | 'hybrid' | 'manual') => {
    setDistributionMethod(next);
    if (next === 'automatic') {
      setRoleCounts(computeBalancedCounts(expectedPlayers, gameMode, fallbackSettings));
    } else if (totalAssigned === 0) {
      setRoleCounts(computeBalancedCounts(expectedPlayers, gameMode, fallbackSettings));
    }
  };

  const handleRoleCountChange = (roleId: RoleId, count: number) => {
    if (distributionMethod === 'automatic') {
      setDistributionMethod('hybrid');
    }
    setRoleCounts((prev) => ({ ...prev, [roleId]: count }));
  };

  const handleSave = () => {
    if (!validation.valid || saving) return;
    setSaving(true);
    const cleanRoles: Partial<Record<RoleId, number>> = {};
    if (distributionMethod !== 'automatic') {
      for (const [id, c] of Object.entries(roleCounts)) {
        if (c && c > 0) cleanRoles[id as RoleId] = c;
      }
    }
    socketService.updateRoomSettings({
      gameMode,
      playerCount: expectedPlayers,
      maxPlayers: Math.max(roomSettings?.maxPlayers || expectedPlayers, expectedPlayers),
      distributionMethod,
      customRoles: cleanRoles,
    });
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
              Build Your Cast
            </Text>
            <Text variant="bodySmall" color="textSecondary">
              {totalAssigned} / {expectedPlayers} roles •{' '}
              {slotDelta === 0
                ? 'Balanced'
                : slotDelta > 0
                ? `${slotDelta} slots open`
                : `${Math.abs(slotDelta)} excess roles`}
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
            label={saving ? 'Saving...' : 'Save Role Setup'}
            disabled={!validation.valid || saving}
            loading={saving}
            onPress={handleSave}
            testID="role-config-save"
          />
        </View>
      }
    >
      <View style={{ gap: Theme.spacing.md }}>
        {/* Distribution Method & Expected Players */}
        <Dropdown
          label="Distribution Method"
          value={distributionMethod}
          options={DISTRIBUTION_OPTIONS}
          onValueChange={(val) => {
            if (val) handleMethodChange(val);
          }}
          helperText={DISTRIBUTION_OPTIONS.find((d) => d.value === distributionMethod)?.description}
          testID="role-config-method-dropdown"
        />

        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: Theme.spacing.sm,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <View style={{ flex: 1, marginRight: Theme.spacing.md }}>
            <Text variant="label" color="textPrimary">
              Expected Match Players
            </Text>
            <Text variant="bodyXSmall" color="textMuted">
              {modeConfig.label} supports {modeConfig.minPlayers}–{modeConfig.maxPlayers} players
            </Text>
          </View>
          <QuantitySelector
            value={expectedPlayers}
            min={modeConfig.minPlayers}
            max={modeConfig.maxPlayers}
            onChange={setExpectedPlayers}
            testID="role-config-player-stepper"
          />
        </View>

        {/* Faction Filter + Quick Actions */}
        <Dropdown
          label="Filter by Faction"
          value={factionFilter}
          options={FACTION_FILTERS}
          onValueChange={(val) => {
            if (val) setFactionFilter(val);
          }}
        />

        {distributionMethod !== 'automatic' ? (
          <View style={{ flexDirection: 'row', gap: Theme.spacing.sm }}>
            <View style={{ flex: 1 }}>
              <Button
                variant="secondary"
                size="sm"
                fullWidth
                label="Balanced Preset"
                onPress={() =>
                  setRoleCounts(computeBalancedCounts(expectedPlayers, gameMode, fallbackSettings))
                }
              />
            </View>
            <View style={{ flex: 1 }}>
              <Button
                variant="ghost"
                size="sm"
                fullWidth
                label="Clear All"
                onPress={() => setRoleCounts({})}
              />
            </View>
          </View>
        ) : null}

        {/* Character Roster */}
        <View>
          {visibleRoles.map((role, idx) => {
            const count = roleCounts[role.id] || 0;
            const maxForRole =
              role.id === 'citizen' ? expectedPlayers : Math.min(role.maxCount || 4, expectedPlayers);
            const factionColor = FACTION_COLORS[role.faction];

            return (
              <View
                key={role.id}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: Theme.spacing.md,
                  borderBottomWidth: idx < visibleRoles.length - 1 ? Theme.borderWidth.hairline : 0,
                  borderBottomColor: Theme.semanticColors.borderSubtle,
                  gap: Theme.spacing.sm,
                }}
              >
                <TouchableOpacity
                  onPress={() => setInspectRole(role)}
                  style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md }}
                  activeOpacity={0.75}
                >
                  <RolePortrait roleId={role.id} size={46} />
                  <View style={{ flex: 1 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Text variant="body" color="textPrimary" style={{ fontWeight: '600' }}>
                        {role.name}
                      </Text>
                      <Text
                        variant="labelXSmall"
                        style={{ color: factionColor, textTransform: 'capitalize' }}
                      >
                        {role.faction}
                      </Text>
                    </View>
                    <Text variant="bodyXSmall" color="textMuted" numberOfLines={1}>
                      {role.ability}
                    </Text>
                  </View>
                </TouchableOpacity>

                <QuantitySelector
                  value={count}
                  min={0}
                  max={maxForRole}
                  onChange={(val) => handleRoleCountChange(role.id, val)}
                  disabled={distributionMethod === 'automatic'}
                  testID={`role-count-${role.id}`}
                />
              </View>
            );
          })}
        </View>
      </View>

      {/* Role Dossier Inspection Sheet */}
      <Modal
        visible={inspectRole !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setInspectRole(null)}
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
            onPress={() => setInspectRole(null)}
          />
          {inspectRole ? (
            <View
              style={{
                backgroundColor: Theme.semanticColors.surface,
                borderTopLeftRadius: Theme.borderRadius.xl,
                borderTopRightRadius: Theme.borderRadius.xl,
                paddingHorizontal: Theme.spacing.lg,
                paddingTop: Theme.spacing.lg,
                paddingBottom: Math.max(insets.bottom, Theme.spacing.lg),
                maxHeight: '75%',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.md }}>
                <RolePortrait roleId={inspectRole.id} size={64} />
                <View style={{ flex: 1 }}>
                  <Text variant="sectionHeading" color="textPrimary">
                    {inspectRole.name}
                  </Text>
                  <Text
                    variant="labelSmall"
                    style={{ color: FACTION_COLORS[inspectRole.faction], textTransform: 'capitalize' }}
                  >
                    {inspectRole.faction} Faction
                  </Text>
                </View>
                <TouchableOpacity onPress={() => setInspectRole(null)}>
                  <Icon name="close" size={20} color="textSecondary" />
                </TouchableOpacity>
              </View>
              <ScrollView showsVerticalScrollIndicator={false}>
                <Text variant="label" color="brandPrimary" style={{ marginBottom: 4 }}>
                  Ability
                </Text>
                <Text variant="bodySmall" color="textSecondary" style={{ marginBottom: Theme.spacing.md }}>
                  {inspectRole.ability}
                </Text>
                <Text variant="label" color="brandPrimary" style={{ marginBottom: 4 }}>
                  Victory Condition
                </Text>
                <Text variant="bodySmall" color="textSecondary" style={{ marginBottom: Theme.spacing.md }}>
                  {inspectRole.objective}
                </Text>
                {inspectRole.restrictions ? (
                  <>
                    <Text variant="label" color="brandPrimary" style={{ marginBottom: 4 }}>
                      Restrictions
                    </Text>
                    <Text variant="bodySmall" color="textSecondary">
                      {inspectRole.restrictions}
                    </Text>
                  </>
                ) : null}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
    </ScreenContainer>
  );
}

export default RoleConfigurationScreen;
