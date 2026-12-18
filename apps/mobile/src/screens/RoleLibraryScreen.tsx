/**
 * Mafia: After Dark - Role Library Screen
 * Compact character dossier rows with faction dropdown filter and detail modal sheet.
 */

import React, { useState, useMemo } from 'react';
import { View, TouchableOpacity, Modal, Pressable, ScrollView } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Text, Icon, Input, Dropdown, ScreenContainer } from '../components/primitives';
import { RolePortrait } from '../artwork';
import { Theme } from '../theme';
import { ROLES } from '@mafia-after-dark/game-engine';
import { Faction, Role } from '@mafia-after-dark/shared';

const FACTION_FILTER_OPTIONS: { value: Faction | 'all'; label: string }[] = [
  { value: 'all', label: 'All Factions (11 Roles)' },
  { value: 'town', label: 'Town Faction (6)' },
  { value: 'mafia', label: 'Mafia Syndicate (1)' },
  { value: 'neutral', label: 'Neutral Agents (4)' },
];

const FACTION_COLOR_MAP: Record<Faction, string> = {
  town: Theme.semanticColors.faction.town.primary,
  mafia: Theme.semanticColors.faction.mafia.primary,
  neutral: Theme.semanticColors.faction.neutral.primary,
};

export function RoleLibraryScreen(): React.ReactElement {
  const insets = useSafeAreaInsets();
  const [selectedFaction, setSelectedFaction] = useState<Faction | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedRole, setSelectedRole] = useState<Role | null>(null);

  const filteredRoles = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return Object.values(ROLES).filter((role) => {
      const matchesFaction = selectedFaction === 'all' || role.faction === selectedFaction;
      const matchesQuery =
        !query ||
        role.name.toLowerCase().includes(query) ||
        role.ability.toLowerCase().includes(query) ||
        role.objective.toLowerCase().includes(query);
      return matchesFaction && matchesQuery;
    });
  }, [selectedFaction, searchQuery]);

  return (
    <ScreenContainer
      edges={['top']}
      scroll
      header={
        <View
          style={{
            paddingHorizontal: Theme.spacing.lg,
            paddingTop: Theme.spacing.md,
            paddingBottom: Theme.spacing.md,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <Text variant="screenTitleSmall" color="textPrimary">
            Role Dossiers
          </Text>
          <Text variant="bodySmall" color="textSecondary" style={{ marginTop: 2 }}>
            Confidential character intelligence across all 11 roles
          </Text>
        </View>
      }
    >
      <View style={{ gap: Theme.spacing.md }}>
        <Dropdown
          label="Faction Filter"
          value={selectedFaction}
          options={FACTION_FILTER_OPTIONS}
          onValueChange={(val) => {
            if (val) setSelectedFaction(val);
          }}
          testID="role-library-faction-dropdown"
        />

        <Input
          placeholder="Search roles by name or ability..."
          value={searchQuery}
          onChangeText={setSearchQuery}
          leftIcon={<Icon name="search" size={18} color="textMuted" />}
          rightIcon={
            searchQuery.length > 0 ? (
              <TouchableOpacity onPress={() => setSearchQuery('')} hitSlop={8}>
                <Icon name="close" size={16} color="textMuted" />
              </TouchableOpacity>
            ) : undefined
          }
          testID="role-library-search"
        />

        <View style={{ marginTop: Theme.spacing.xs }}>
          {filteredRoles.map((role, index) => {
            const factionColor = FACTION_COLOR_MAP[role.faction];
            return (
              <TouchableOpacity
                key={role.id}
                activeOpacity={0.75}
                onPress={() => setSelectedRole(role)}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingVertical: Theme.spacing.md,
                  borderBottomWidth:
                    index < filteredRoles.length - 1 ? Theme.borderWidth.hairline : 0,
                  borderBottomColor: Theme.semanticColors.borderSubtle,
                  gap: Theme.spacing.md,
                }}
                testID={`role-row-${role.id}`}
              >
                <RolePortrait roleId={role.id} size={52} />

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
                    <Text variant="sectionHeadingSmall" color="textPrimary">
                      {role.name}
                    </Text>
                    <Text
                      variant="labelXSmall"
                      style={{ color: factionColor, fontWeight: '600', textTransform: 'capitalize' }}
                    >
                      {role.faction}
                    </Text>
                  </View>
                  <Text variant="bodyXSmall" color="textSecondary" numberOfLines={2} style={{ marginTop: 2 }}>
                    {role.ability}
                  </Text>
                </View>

                <Icon name="chevron-right" size={18} color="textMuted" />
              </TouchableOpacity>
            );
          })}

          {filteredRoles.length === 0 ? (
            <View style={{ alignItems: 'center', paddingVertical: Theme.spacing.xxl }}>
              <Icon name="search" size={28} color="textMuted" />
              <Text variant="body" color="textSecondary" style={{ marginTop: Theme.spacing.sm }}>
                No roles match your filter
              </Text>
            </View>
          ) : null}
        </View>
      </View>

      <Modal
        visible={selectedRole !== null}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setSelectedRole(null)}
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
            onPress={() => setSelectedRole(null)}
          />
          {selectedRole ? (
            <View
              style={{
                backgroundColor: Theme.semanticColors.surface,
                borderTopLeftRadius: Theme.borderRadius.xl,
                borderTopRightRadius: Theme.borderRadius.xl,
                borderTopWidth: Theme.borderWidth.hairline,
                borderTopColor: Theme.semanticColors.borderDefault,
                paddingHorizontal: Theme.spacing.lg,
                paddingTop: Theme.spacing.lg,
                paddingBottom: Math.max(insets.bottom, Theme.spacing.lg),
                maxHeight: '80%',
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.lg }}>
                <RolePortrait roleId={selectedRole.id} size={72} />
                <View style={{ flex: 1 }}>
                  <Text variant="screenTitleSmall" color="textPrimary">
                    {selectedRole.name}
                  </Text>
                  <Text
                    variant="labelSmall"
                    style={{
                      color: FACTION_COLOR_MAP[selectedRole.faction],
                      textTransform: 'capitalize',
                      marginTop: 2,
                    }}
                  >
                    {selectedRole.faction} Faction • {selectedRole.difficulty}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => setSelectedRole(null)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Icon name="close" size={22} color="textSecondary" />
                </TouchableOpacity>
              </View>

              <ScrollView showsVerticalScrollIndicator={false}>
                <View style={{ marginBottom: Theme.spacing.md }}>
                  <Text variant="label" color="brandPrimary" style={{ marginBottom: 4 }}>
                    Ability
                  </Text>
                  <Text variant="body" color="textSecondary">
                    {selectedRole.ability}
                  </Text>
                </View>

                <View style={{ marginBottom: Theme.spacing.md }}>
                  <Text variant="label" color="brandPrimary" style={{ marginBottom: 4 }}>
                    Victory Objective
                  </Text>
                  <Text variant="body" color="textSecondary">
                    {selectedRole.objective}
                  </Text>
                </View>

                {selectedRole.restrictions ? (
                  <View style={{ marginBottom: Theme.spacing.md }}>
                    <Text variant="label" color="brandPrimary" style={{ marginBottom: 4 }}>
                      Restrictions
                    </Text>
                    <Text variant="body" color="textSecondary">
                      {selectedRole.restrictions}
                    </Text>
                  </View>
                ) : null}
              </ScrollView>
            </View>
          ) : null}
        </View>
      </Modal>
    </ScreenContainer>
  );
}

export default RoleLibraryScreen;
