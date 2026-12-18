/**
 * Mafia: After Dark - Achievements Screen
 * Unlockable medals and progression tracking
 */

import React, { useEffect, useRef } from 'react';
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
import { Theme, AnimationPresets, Easings } from '../theme';
import { useProfileStore } from '../store/profileStore';
import { useNavigation } from '@react-navigation/native';
import { Achievement as SharedAchievement } from '@mafia-after-dark/shared';

const ACHIEVEMENTS = [
  // General
  { id: 'first_match', name: 'Initiate', description: 'Complete your first match', icon: 'account-plus' as const, category: 'general', rarity: 'common', unlocked: true },
  { id: 'ten_matches', name: 'Veteran', description: 'Complete 10 matches', icon: 'star' as const, category: 'general', rarity: 'uncommon', unlocked: true },
  { id: 'fifty_matches', name: 'Legend', description: 'Complete 50 matches', icon: 'trophy' as const, category: 'general', rarity: 'rare', unlocked: false },
  { id: 'hundred_matches', name: 'Immortal', description: 'Complete 100 matches', icon: 'award' as const, category: 'general', rarity: 'legendary', unlocked: false },

  // Victory
  { id: 'first_win', name: 'First Blood', description: 'Win your first match', icon: 'shield-check' as const, category: 'victory', rarity: 'common', unlocked: true },
  { id: 'five_wins', name: 'Dominator', description: 'Win 5 matches', icon: 'trophy' as const, category: 'victory', rarity: 'uncommon', unlocked: false },
  { id: 'twenty_wins', name: 'Conqueror', description: 'Win 20 matches', icon: 'crown' as const, category: 'victory', rarity: 'rare', unlocked: false },
  { id: 'perfect_game', name: 'Flawless', description: 'Win without any town casualties', icon: 'shield' as const, category: 'victory', rarity: 'epic', unlocked: false },

  // Faction
  { id: 'town_wins', name: 'Guardian', description: 'Win 5 times as Town', icon: 'shield' as const, category: 'faction', rarity: 'uncommon', unlocked: false },
  { id: 'mafia_wins', name: 'Don', description: 'Win 5 times as Mafia', icon: 'dagger' as const, category: 'faction', rarity: 'uncommon', unlocked: false },
  { id: 'neutral_wins', name: 'Lone Wolf', description: 'Win 5 times as Neutral', icon: 'target-account' as const, category: 'faction', rarity: 'rare', unlocked: false },

  // Role-specific
  { id: 'police_master', name: 'Detective', description: 'Win 10 times as Police', icon: 'police-badge' as const, category: 'role', rarity: 'uncommon', unlocked: false },
  { id: 'doctor_master', name: 'Surgeon', description: 'Win 10 times as Doctor', icon: 'stethoscope' as const, category: 'role', rarity: 'uncommon', unlocked: false },
  { id: 'mayor_master', name: 'Statesman', description: 'Win 10 times as Mayor', icon: 'gavel' as const, category: 'role', rarity: 'uncommon', unlocked: false },
  { id: 'vigilante_master', name: 'Executioner', description: 'Win 10 times as Vigilante', icon: 'crossbow' as const, category: 'role', rarity: 'rare', unlocked: false },
  { id: 'spy_master', name: 'Spymaster', description: 'Win 10 times as Spy', icon: 'spy' as const, category: 'role', rarity: 'rare', unlocked: false },
  { id: 'mafia_master', name: 'Godfather', description: 'Win 10 times as Mafia', icon: 'mask' as const, category: 'role', rarity: 'rare', unlocked: false },
  { id: 'jester_master', name: 'Fool', description: 'Win 5 times as Jester', icon: 'theater' as const, category: 'role', rarity: 'epic', unlocked: false },
  { id: 'assassin_master', name: 'Shadow', description: 'Win 5 times as Assassin', icon: 'crosshairs' as const, category: 'role', rarity: 'epic', unlocked: false },
  { id: 'survivor_master', name: 'Endurer', description: 'Win 5 times as Survivor', icon: 'run' as const, category: 'role', rarity: 'uncommon', unlocked: false },
  { id: 'executioner_master', name: 'Judge', description: 'Win 5 times as Executioner', icon: 'target-account' as const, category: 'role', rarity: 'epic', unlocked: false },

  // Special
  { id: 'jester_win', name: 'The Fool', description: 'Achieve Jester personal victory', icon: 'theater' as const, category: 'special', rarity: 'epic', unlocked: false },
  { id: 'executioner_win', name: 'Justice', description: 'Achieve Executioner personal victory', icon: 'gavel' as const, category: 'special', rarity: 'epic', unlocked: false },
  { id: 'survivor_win', name: 'Survivor', description: 'Achieve Survivor personal victory', icon: 'run' as const, category: 'special', rarity: 'rare', unlocked: false },
  { id: 'mayor_reveal', name: 'Public Figure', description: 'Reveal as Mayor and win', icon: 'badge-account' as const, category: 'special', rarity: 'uncommon', unlocked: false },
  { id: 'vigilante_perfect', name: 'Justice Served', description: 'Kill only Mafia as Vigilante', icon: 'crossbow' as const, category: 'special', rarity: 'rare', unlocked: false },
  { id: 'doctor_self_save', name: 'Miracle', description: 'Self-protect and win', icon: 'heart' as const, category: 'special', rarity: 'rare', unlocked: false },
];

const CATEGORY_ORDER = ['general', 'victory', 'faction', 'role', 'special'];
const CATEGORY_LABELS: Record<string, string> = {
  general: 'General',
  victory: 'Victories',
  faction: 'Faction Mastery',
  role: 'Role Mastery',
  special: 'Special Feats',
};

const RARITY_COLORS: Record<string, string> = {
  common: '#99989D',
  uncommon: '#536779',
  rare: '#C4A36A',
  epic: '#8D7757',
  legendary: '#DCC7A0',
};

const RARITY_LABELS: Record<string, string> = {
  common: 'Common',
  uncommon: 'Uncommon',
  rare: 'Rare',
  epic: 'Epic',
  legendary: 'Legendary',
};

export function AchievementsScreen(): React.ReactElement {
  const navigation = useNavigation();
  const { stats, achievements } = useProfileStore();

  const bgOpacity = useSharedValue(0);
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(30);
  const statsOpacity = useSharedValue(0);
  const listOpacity = useSharedValue(0);

  const animatedBgStyle = useAnimatedStyle(() => ({ opacity: bgOpacity.value }));
  const animatedHeaderStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: headerTranslateY.value }],
    opacity: headerOpacity.value,
  }));
  const animatedStatsStyle = useAnimatedStyle(() => ({ opacity: statsOpacity.value }));
  const animatedListStyle = useAnimatedStyle(() => ({ opacity: listOpacity.value }));

  useEffect(() => {
    bgOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });
    headerTranslateY.value = withDelay(100, withSpring(0, { damping: 18, stiffness: 150 }));
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
    statsOpacity.value = withDelay(300, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
    listOpacity.value = withDelay(500, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
  }, []);

  const unlockedCount = ACHIEVEMENTS.filter(a => a.unlocked).length;
  const totalCount = ACHIEVEMENTS.length;
  const progress = unlockedCount / totalCount;

  const getCategoryAchievements = (category: string) => {
    return ACHIEVEMENTS.filter(a => a.category === category);
  };

  const isUnlocked = (achievementId: string) => {
    return achievements?.some(a => a.id === achievementId) || ACHIEVEMENTS.find(a => a.id === achievementId)?.unlocked || false;
  };

  const renderCategory = ({ item }: { item: string }) => {
    const categoryAchievements = getCategoryAchievements(item);
    const unlockedInCategory = categoryAchievements.filter(a => isUnlocked(a.id)).length;

    return (
      <Box key={item} style={styles.categorySection}>
        <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Theme.spacing.md }}>
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
            {CATEGORY_LABELS[item]}
          </Text>
          <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
            {unlockedInCategory}/{categoryAchievements.length}
          </Text>
        </Box>

        <FlatList
          data={categoryAchievements}
          renderItem={({ item }) => renderAchievement(item)}
          keyExtractor={item => item.id}
          contentContainerStyle={styles.achievementList}
          showsVerticalScrollIndicator={false}
        />
      </Box>
    );
  };

  const renderAchievement = (achievement: typeof ACHIEVEMENTS[0]) => {
    const unlocked = isUnlocked(achievement.id);
    const rarityColor = RARITY_COLORS[achievement.rarity];

    return (
      <TouchableOpacity
        key={achievement.id}
        style={[
          styles.achievementCard,
          unlocked ? styles.achievementUnlocked : styles.achievementLocked,
          { borderColor: rarityColor + '60' },
        ]}
        activeOpacity={0.8}
      >
        <Box style={styles.achievementIconContainer}>
          <Box
            w={56}
            h={56}
            rounded="round"
            bg={unlocked ? rarityColor + '20' : Theme.semanticColors.surfaceOverlay}
            align="center"
            justify="center"
            borderWidth={Theme.borderWidth.thin}
            borderColor={unlocked ? rarityColor : Theme.semanticColors.borderDefault}
          >
            <Icon name={achievement.icon} size="xl" color={unlocked ? rarityColor : Theme.semanticColors.textMuted} />
          </Box>
          {unlocked && (
            <Box
              position="absolute"
              top={-4}
              right={-4}
              w={20}
              h={20}
              rounded="round"
              bg={rarityColor}
              align="center"
              justify="center"
              borderWidth={2}
              borderColor={Theme.semanticColors.background}
            >
              <Icon name="check" size="xs" color="textInverse" />
            </Box>
          )}
        </Box>

        <Box style={styles.achievementInfo}>
          <Text variant="body" style={{ color: unlocked ? Theme.semanticColors.textPrimary : Theme.semanticColors.textMuted, fontWeight: '600' }}>
            {achievement.name}
          </Text>
          <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: 2 }}>
            {achievement.description}
          </Text>
          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm, marginTop: Theme.spacing.xs }}>
            <Box
              w={6}
              h={6}
              rounded="round"
              bg={rarityColor}
            />
            <Text variant="labelXSmall" style={{ color: rarityColor, fontWeight: '600', textTransform: 'uppercase' }}>
              {RARITY_LABELS[achievement.rarity]}
            </Text>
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
            <Box style={styles.headerCard}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.md }}>
                <Box
                  w={48}
                  h={48}
                  rounded="round"
                  bg={Theme.semanticColors.brandPrimary + '15'}
                  align="center"
                  justify="center"
                >
                  <Icon name="trophy" size="xl" color="brandPrimary" />
                </Box>
                <Box>
                  <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
                    Achievements
                  </Text>
                  <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: 2 }}>
                    Medals and commendations
                  </Text>
                </Box>
              </Box>

              {/* Progress */}
              <Box style={styles.progressContainer}>
                <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Theme.spacing.sm }}>
                  <Text variant="body" style={{ color: Theme.semanticColors.textSecondary }}>
                    Overall Progress
                  </Text>
                  <Text variant="body" style={{ color: Theme.semanticColors.brandPrimary, fontWeight: '700' }}>
                    {unlockedCount}/{totalCount}
                  </Text>
                </Box>
                <Box
                  h={8}
                  rounded="round"
                  bg={Theme.semanticColors.surfaceOverlay}
                  overflow="hidden"
                >
                  <Animated.View
                    style={{
                      width: `${progress * 100}%`,
                      height: '100%',
                      backgroundColor: Theme.semanticColors.brandPrimary,
                      borderRadius: 4,
                    }}
                  />
                </Box>
                <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: Theme.spacing.xs, textAlign: 'right' }}>
                  {Math.round(progress * 100)}% Complete
                </Text>
              </Box>
            </Box>
          </Animated.View>

          {/* Categories */}
          <Animated.View style={animatedListStyle}>
            <FlatList
              data={CATEGORY_ORDER}
              renderItem={renderCategory}
              keyExtractor={item => item}
              contentContainerStyle={styles.categoriesContent}
              showsVerticalScrollIndicator={false}
            />
          </Animated.View>

          <Box h={Theme.spacing.xxxl} />
        </ScrollView>
      </Animated.View>
    </View>
  );
}

import { TouchableOpacity } from 'react-native';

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
  headerCard: {
    padding: Theme.spacing.lg,
    backgroundColor: Theme.semanticColors.surface,
    borderRadius: Theme.borderRadius.xl,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    marginBottom: Theme.spacing.lg,
  },
  progressContainer: {
    marginTop: Theme.spacing.lg,
    paddingTop: Theme.spacing.lg,
    borderTopWidth: Theme.borderWidth.hairline,
    borderTopColor: Theme.semanticColors.borderDefault,
  },
  categoriesContent: {
    paddingBottom: Theme.spacing.xxxl,
    gap: Theme.spacing.xl,
  },
  categorySection: {
    backgroundColor: Theme.semanticColors.surface,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    padding: Theme.spacing.lg,
  },
  achievementList: {
    gap: Theme.spacing.md,
    paddingBottom: Theme.spacing.md,
  },
  achievementCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    padding: Theme.spacing.md,
    backgroundColor: Theme.semanticColors.surfaceOverlay,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: Theme.borderWidth.thin,
  },
  achievementUnlocked: {
    backgroundColor: Theme.semanticColors.surface,
  },
  achievementLocked: {
    opacity: 0.6,
  },
  achievementIconContainer: {
    position: 'relative',
    width: 56,
    height: 56,
  },
  achievementInfo: {
    flex: 1,
    minWidth: 0,
  },
});