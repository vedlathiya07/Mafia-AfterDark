/**
 * Mafia: After Dark - Role Library Screen
 * Comprehensive character dossiers with cinematic presentation
 */

import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, StatusBar, FlatList } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Card, Avatar } from '../components/primitives';
import { RoleCard } from '../components/game/RoleCard';
import { RolePortrait } from '../artwork';
import { Theme, AnimationPresets, Easings } from '../theme';
import { roleRegistry, ROLES } from '@mafia-after-dark/game-engine';
import { RoleId, Faction } from '@mafia-after-dark/shared';
import { useNavigation } from '@react-navigation/native';
import { IconName } from '../components/primitives/Icon';

const FACTION_ORDER: Faction[] = ['town', 'mafia', 'neutral'];
const FACTION_LABELS: Record<Faction, string> = {
  town: 'Town',
  mafia: 'Mafia',
  neutral: 'Neutral',
};

const FACTION_COLORS: Record<Faction, string> = {
  town: 'faction-town-primary',
  mafia: 'faction-mafia-primary',
  neutral: 'faction-neutral-primary',
};

const FACTION_ICONS: Record<Faction, IconName> = {
  town: 'shield',
  mafia: 'mask',
  neutral: 'target-account',
};

// Helper to get semantic color by key
const getSemanticColor = (key: string): string => {
  const value = Theme.semanticColors[key as keyof typeof Theme.semanticColors];
  return typeof value === 'string' ? value : Theme.semanticColors.textPrimary;
};

export function RoleLibraryScreen(): React.ReactElement {
  const navigation = useNavigation();
  const [selectedFaction, setSelectedFaction] = useState<Faction | 'all'>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const bgOpacity = useSharedValue(0);
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(30);
  const filterOpacity = useSharedValue(0);
  const listOpacity = useSharedValue(0);

  const animatedBgStyle = useAnimatedStyle(() => ({ opacity: bgOpacity.value }));
  const animatedHeaderStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: headerTranslateY.value }],
    opacity: headerOpacity.value,
  }));
  const animatedFilterStyle = useAnimatedStyle(() => ({ opacity: filterOpacity.value }));
  const animatedListStyle = useAnimatedStyle(() => ({ opacity: listOpacity.value }));

  useEffect(() => {
    bgOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });
    headerTranslateY.value = withDelay(100, withSpring(0, { damping: 18, stiffness: 150 }));
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
    filterOpacity.value = withDelay(300, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
    listOpacity.value = withDelay(500, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
  }, []);

  const allRoles = Object.values(ROLES);
  const filteredRoles = allRoles.filter(role => {
    const matchesFaction = selectedFaction === 'all' || role.faction === selectedFaction;
    const matchesSearch = searchQuery === '' ||
      role.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      role.faction.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesFaction && matchesSearch;
  });

  const getDifficultyLabel = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return 'Beginner';
      case 'medium': return 'Intermediate';
      case 'hard': return 'Advanced';
      default: return difficulty;
    }
  };

  const getDifficultyColor = (difficulty: string) => {
    switch (difficulty) {
      case 'easy': return Theme.semanticColors.faction.town.primary;
      case 'medium': return Theme.semanticColors.faction.neutral.primary;
      case 'hard': return Theme.semanticColors.faction.mafia.primary;
      default: return Theme.semanticColors.textMuted;
    }
  };

  const renderRoleItem = ({ item }: { item: typeof ROLES[keyof typeof ROLES] }) => {
    const roleData = {
      id: item.id,
      name: item.name,
      faction: item.faction,
      objective: item.objective,
      ability: item.ability,
      restrictions: item.restrictions,
      difficulty: item.difficulty as 'easy' | 'medium' | 'hard',
      icon: item.icon,
    };

    return (
      <TouchableOpacity
        key={item.id}
        onPress={() => navigation.navigate('RoleDetail', { roleId: item.id })}
        style={styles.roleItem}
        activeOpacity={0.8}
      >
        <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md }}>
          <RolePortrait roleId={item.id as RoleId} size={64} />
          <Box style={{ flex: 1 }}>
            <RoleCard
              role={roleData}
              variant="library"
              showFaction={true}
              showDifficulty={true}
            />
          </Box>
        </Box>
      </TouchableOpacity>
    );
  };

  return (
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Theme.semanticColors.background} translucent />

      <Animated.View style={[animatedBgStyle, styles.background]}>
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Header */}
          <Animated.View style={animatedHeaderStyle}>
            <Box style={styles.header}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.md }}>
                <Box
                  w={48}
                  h={48}
                  rounded="round"
                  bg={Theme.semanticColors.brandPrimary + '15'}
                  align="center"
                  justify="center"
                >
                  <Icon name="book-open" size="xl" color="brandPrimary" />
                </Box>
                <Box>
                  <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
                    Role Library
                  </Text>
                  <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: 2 }}>
                    {filteredRoles.length} of {allRoles.length} operatives
                  </Text>
                </Box>
              </Box>

              {/* Search */}
              <Box style={styles.searchBar}>
                <Icon name="magnify" size="md" color="textMuted" />
                <TextInput
                  placeholder="Search roles..."
                  value={searchQuery}
                  onChangeText={setSearchQuery}
                  style={styles.searchInput}
                  placeholderTextColor={Theme.semanticColors.textMuted}
                />
              </Box>
            </Box>
          </Animated.View>

          {/* Faction Filters */}
          <Animated.View style={animatedFilterStyle}>
            <Box style={styles.filterBar}>
              {(['all', 'town', 'mafia', 'neutral'] as const).map((faction) => (
                <TouchableOpacity
                  key={faction}
                  onPress={() => setSelectedFaction(faction)}
                  style={[
                    styles.filterChip,
                    selectedFaction === faction && styles.filterChipActive,
                    faction !== 'all' && { borderColor: getSemanticColor(FACTION_COLORS[faction as Faction]) },
                  ]}
                >
                  <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.xs }}>
                    {faction !== 'all' && (
                      <Icon name={FACTION_ICONS[faction as Faction]} size="sm" color={selectedFaction === faction ? getSemanticColor(FACTION_COLORS[faction as Faction]) : 'textMuted'} />
                    )}
                    <Text
                      variant="labelSmall"
                      style={{
                        color: selectedFaction === faction
                          ? (faction !== 'all' ? getSemanticColor(FACTION_COLORS[faction as Faction]) : Theme.semanticColors.textInverse)
                          : Theme.semanticColors.textSecondary,
                        fontWeight: selectedFaction === faction ? '600' : '400',
                        textTransform: 'uppercase',
                      }}
                    >
                      {faction === 'all' ? 'All' : FACTION_LABELS[faction as Faction]}
                    </Text>
                  </Box>
                </TouchableOpacity>
              ))}
            </Box>
          </Animated.View>

          {/* Role List */}
          <Animated.View style={[animatedListStyle, { marginTop: Theme.spacing.md }]}>
            <FlatList
              data={filteredRoles}
              renderItem={renderRoleItem}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <Box style={styles.emptyState} align="center">
                  <Icon name="account-search" size="xl" color="textMuted" />
                  <Text variant="body" style={{ color: Theme.semanticColors.textMuted, marginTop: Theme.spacing.md, textAlign: 'center' }}>
                    No roles match your search
                  </Text>
                </Box>
              }
            />
          </Animated.View>

          <Box h={Theme.spacing.xxxl} />
        </ScrollView>
      </Animated.View>
    </View>
  );
}

import { TextInput, TouchableOpacity } from 'react-native';

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.semanticColors.background,
  },
  background: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Theme.spacing.lg,
    paddingBottom: Theme.spacing.xxxl,
  },
  header: {
    paddingBottom: Theme.spacing.lg,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.sm,
    backgroundColor: Theme.semanticColors.surface,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
  },
  searchInput: {
    flex: 1,
    color: Theme.semanticColors.textPrimary,
    fontSize: Theme.fontSizes.bodyMD,
  },
  filterBar: {
    flexDirection: 'row',
    gap: Theme.spacing.sm,
    paddingHorizontal: Theme.spacing.md,
  },
  filterChip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: Theme.spacing.md,
    paddingVertical: Theme.spacing.xs,
    backgroundColor: Theme.semanticColors.surface,
    borderRadius: Theme.borderRadius.round,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
  },
  filterChipActive: {
    backgroundColor: Theme.semanticColors.brandPrimary + '15',
  },
  listContent: {
    paddingBottom: Theme.spacing.xxxl,
    gap: Theme.spacing.md,
  },
  roleItem: {
    width: '100%',
  },
  emptyState: {
    padding: Theme.spacing.xxxl,
  },
});