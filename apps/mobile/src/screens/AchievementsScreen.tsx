/**
 * Mafia: After Dark - Achievements Screen
 * Structured gallery of medals tied strictly to real player stats and unlocks.
 */

import React, { useMemo } from 'react';
import { View, TouchableOpacity } from 'react-native';
import { useNavigation } from '@react-navigation/native';
import { Text, Icon, ScreenContainer, IconName } from '../components/primitives';
import { Theme } from '../theme';
import { useProfileStore } from '../store/profileStore';

interface AchievementDefinition {
  id: string;
  name: string;
  description: string;
  icon: IconName;
  category: 'general' | 'victory' | 'faction' | 'role' | 'special';
  rarity: 'common' | 'uncommon' | 'rare' | 'epic' | 'legendary';
  target?: number;
  getProgress?: (stats: ReturnType<typeof useProfileStore.getState>['stats']) => number;
}

const ACHIEVEMENTS: AchievementDefinition[] = [
  { id: 'first_match', name: 'Initiate', description: 'Complete your first match', icon: 'account-plus', category: 'general', rarity: 'common', target: 1, getProgress: (s) => s?.matchesPlayed ?? 0 },
  { id: 'ten_matches', name: 'Veteran', description: 'Complete 10 matches', icon: 'star', category: 'general', rarity: 'uncommon', target: 10, getProgress: (s) => s?.matchesPlayed ?? 0 },
  { id: 'fifty_matches', name: 'Legend', description: 'Complete 50 matches', icon: 'trophy', category: 'general', rarity: 'rare', target: 50, getProgress: (s) => s?.matchesPlayed ?? 0 },
  { id: 'hundred_matches', name: 'Immortal', description: 'Complete 100 matches', icon: 'award', category: 'general', rarity: 'legendary', target: 100, getProgress: (s) => s?.matchesPlayed ?? 0 },

  { id: 'first_win', name: 'First Blood', description: 'Win your first match', icon: 'shield-check', category: 'victory', rarity: 'common', target: 1, getProgress: (s) => s?.wins ?? 0 },
  { id: 'five_wins', name: 'Dominator', description: 'Win 5 matches', icon: 'trophy', category: 'victory', rarity: 'uncommon', target: 5, getProgress: (s) => s?.wins ?? 0 },
  { id: 'twenty_wins', name: 'Conqueror', description: 'Win 20 matches', icon: 'crown', category: 'victory', rarity: 'rare', target: 20, getProgress: (s) => s?.wins ?? 0 },

  { id: 'town_wins', name: 'Guardian', description: 'Win 5 times as Town', icon: 'shield', category: 'faction', rarity: 'uncommon', target: 5, getProgress: (s) => s?.factionStats?.town?.won ?? 0 },
  { id: 'mafia_wins', name: 'Don', description: 'Win 5 times as Mafia', icon: 'dagger', category: 'faction', rarity: 'uncommon', target: 5, getProgress: (s) => s?.factionStats?.mafia?.won ?? 0 },
  { id: 'neutral_wins', name: 'Lone Wolf', description: 'Win 5 times as Neutral', icon: 'target-account', category: 'faction', rarity: 'rare', target: 5, getProgress: (s) => s?.factionStats?.neutral?.won ?? 0 },

  { id: 'police_master', name: 'Detective', description: 'Win 10 times as Police', icon: 'police-badge', category: 'role', rarity: 'uncommon', target: 10, getProgress: (s) => s?.roleStats?.police?.won ?? 0 },
  { id: 'doctor_master', name: 'Surgeon', description: 'Win 10 times as Doctor', icon: 'stethoscope', category: 'role', rarity: 'uncommon', target: 10, getProgress: (s) => s?.roleStats?.doctor?.won ?? 0 },
  { id: 'mayor_master', name: 'Statesman', description: 'Win 10 times as Mayor', icon: 'gavel', category: 'role', rarity: 'uncommon', target: 10, getProgress: (s) => s?.roleStats?.mayor?.won ?? 0 },
  { id: 'vigilante_master', name: 'Marksman', description: 'Win 10 times as Vigilante', icon: 'crossbow', category: 'role', rarity: 'rare', target: 10, getProgress: (s) => s?.roleStats?.vigilante?.won ?? 0 },
  { id: 'spy_master', name: 'Spymaster', description: 'Win 10 times as Spy', icon: 'spy', category: 'role', rarity: 'rare', target: 10, getProgress: (s) => s?.roleStats?.spy?.won ?? 0 },
  { id: 'mafia_master', name: 'Godfather', description: 'Win 10 times as Mafia', icon: 'mask', category: 'role', rarity: 'rare', target: 10, getProgress: (s) => s?.roleStats?.mafia?.won ?? 0 },
  { id: 'jester_master', name: 'Fool', description: 'Win 5 times as Jester', icon: 'theater', category: 'role', rarity: 'epic', target: 5, getProgress: (s) => s?.roleStats?.jester?.won ?? 0 },
  { id: 'assassin_master', name: 'Shadow', description: 'Win 5 times as Assassin', icon: 'crosshairs', category: 'role', rarity: 'epic', target: 5, getProgress: (s) => s?.roleStats?.assassin?.won ?? 0 },
  { id: 'survivor_master', name: 'Endurer', description: 'Win 5 times as Survivor', icon: 'run', category: 'role', rarity: 'uncommon', target: 5, getProgress: (s) => s?.roleStats?.survivor?.won ?? 0 },
  { id: 'executioner_master', name: 'Judge', description: 'Win 5 times as Executioner', icon: 'target-account', category: 'role', rarity: 'epic', target: 5, getProgress: (s) => s?.roleStats?.executioner?.won ?? 0 },

  { id: 'jester_win', name: 'The Fool', description: 'Achieve Jester personal victory', icon: 'theater', category: 'special', rarity: 'epic' },
  { id: 'executioner_win', name: 'Justice', description: 'Achieve Executioner personal victory', icon: 'gavel', category: 'special', rarity: 'epic' },
  { id: 'survivor_win', name: 'Outlast', description: 'Achieve Survivor personal victory', icon: 'run', category: 'special', rarity: 'rare' },
  { id: 'mayor_reveal', name: 'Public Figure', description: 'Reveal as Mayor and win', icon: 'badge-account', category: 'special', rarity: 'uncommon' },
  { id: 'doctor_self_save', name: 'Miracle', description: 'Self-protect and win', icon: 'heart', category: 'special', rarity: 'rare' },
];

const CATEGORY_ORDER: AchievementDefinition['category'][] = ['general', 'victory', 'faction', 'role', 'special'];
const CATEGORY_LABELS: Record<AchievementDefinition['category'], string> = {
  general: 'General Milestones',
  victory: 'Match Victories',
  faction: 'Faction Mastery',
  role: 'Role Mastery',
  special: 'Special Feats',
};

const RARITY_COLORS: Record<AchievementDefinition['rarity'], string> = {
  common: '#99989D',
  uncommon: '#536779',
  rare: '#C4A36A',
  epic: '#8D7757',
  legendary: '#DCC7A0',
};

export function AchievementsScreen(): React.ReactElement {
  const navigation = useNavigation();
  const { stats, achievements } = useProfileStore();

  const unlockedSet = useMemo(() => {
    const ids = new Set<string>();
    if (Array.isArray(achievements)) {
      for (const a of achievements) {
        if (a?.unlockedAt) ids.add(a.id);
      }
    }
    return ids;
  }, [achievements]);

  const unlockedCount = useMemo(
    () =>
      ACHIEVEMENTS.filter((item) => {
        if (unlockedSet.has(item.id)) return true;
        if (item.target && item.getProgress) {
          return item.getProgress(stats) >= item.target;
        }
        return false;
      }).length,
    [unlockedSet, stats]
  );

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
              Achievements
            </Text>
            <Text variant="bodySmall" color="textSecondary">
              {unlockedCount} of {ACHIEVEMENTS.length} unlocked
            </Text>
          </View>
        </View>
      }
    >
      <View style={{ gap: Theme.spacing.xl }}>
        {CATEGORY_ORDER.map((category) => {
          const items = ACHIEVEMENTS.filter((a) => a.category === category);
          return (
            <View key={category}>
              <Text
                variant="sectionHeadingSmall"
                color="brandPrimary"
                style={{ marginBottom: Theme.spacing.sm }}
              >
                {CATEGORY_LABELS[category]}
              </Text>

              {items.map((item, idx) => {
                const progress = item.getProgress ? item.getProgress(stats) : 0;
                const isUnlocked =
                  unlockedSet.has(item.id) || (item.target !== undefined && progress >= item.target);
                const rarityColor = RARITY_COLORS[item.rarity];
                const clampedProgress = item.target ? Math.min(progress, item.target) : 0;

                return (
                  <View
                    key={item.id}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      paddingVertical: Theme.spacing.md,
                      borderBottomWidth: idx < items.length - 1 ? Theme.borderWidth.hairline : 0,
                      borderBottomColor: Theme.semanticColors.borderSubtle,
                      gap: Theme.spacing.md,
                    }}
                  >
                    <View
                      style={{
                        width: 42,
                        height: 42,
                        borderRadius: Theme.borderRadius.md,
                        backgroundColor: isUnlocked
                          ? rarityColor + '24'
                          : Theme.semanticColors.surface,
                        borderWidth: Theme.borderWidth.thin,
                        borderColor: isUnlocked ? rarityColor : Theme.semanticColors.borderSubtle,
                        alignItems: 'center',
                        justifyContent: 'center',
                      }}
                    >
                      <Icon
                        name={item.icon}
                        size={20}
                        color={isUnlocked ? rarityColor : Theme.semanticColors.textSecondary}
                      />
                    </View>

                    <View style={{ flex: 1 }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                        <Text
                          variant="body"
                          style={{
                            color: isUnlocked
                              ? Theme.semanticColors.textPrimary
                              : Theme.semanticColors.textSecondary,
                            fontWeight: '600',
                          }}
                        >
                          {item.name}
                        </Text>
                        <Text
                          variant="labelXSmall"
                          style={{ color: isUnlocked ? rarityColor : Theme.semanticColors.textMuted }}
                        >
                          {isUnlocked
                            ? 'Unlocked'
                            : item.target
                            ? `${clampedProgress}/${item.target}`
                            : 'Locked'}
                        </Text>
                      </View>
                      <Text variant="bodyXSmall" color="textMuted" style={{ marginTop: 2 }}>
                        {item.description}
                      </Text>
                    </View>
                  </View>
                );
              })}
            </View>
          );
        })}
      </View>
    </ScreenContainer>
  );
}

export default AchievementsScreen;
