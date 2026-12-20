/**
 * Mafia: After Dark - Profile Screen
 * Personal character dossier with statistics and achievements
 */

import React, { useEffect, useState } from 'react';
import { View, ScrollView, StyleSheet, StatusBar, Modal, Pressable, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Avatar, Input, ScreenContainer } from '../components/primitives';
import { Theme, Easings } from '../theme';
import { useProfileStore } from '../store/profileStore';
import { COSMETIC_AVATARS } from './OnboardingScreen';
import { resetColdSplashForTests } from './SplashScreen';
import { useNavigation } from '@react-navigation/native';
import { IconName } from '../components/primitives/Icon';

// Helper to get semantic color by key
const getSemanticColor = (key: string): string => {
  const value = Theme.semanticColors[key as keyof typeof Theme.semanticColors];
  return typeof value === 'string' ? value : Theme.semanticColors.textPrimary;
};

export function ProfileScreen(): React.ReactElement {
  const navigation = useNavigation();
  const insets = useSafeAreaInsets();
  const { profile, stats, updateNickname, updateAvatar, resetProfile } = useProfileStore();
  const [showEditModal, setShowEditModal] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [draftName, setDraftName] = useState(profile?.nickname || '');
  const [draftAvatar, setDraftAvatar] = useState(profile?.avatar || COSMETIC_AVATARS[0].icon);
  const [editError, setEditError] = useState('');

  const bgOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(30);
  const headerOpacity = useSharedValue(0);
  const statsOpacity = useSharedValue(0);
  const statsTranslateY = useSharedValue(20);
  const rolesOpacity = useSharedValue(0);
  const rolesTranslateY = useSharedValue(20);
  const actionsOpacity = useSharedValue(0);
  const actionsTranslateY = useSharedValue(20);

  const animatedBgStyle = useAnimatedStyle(() => ({ opacity: bgOpacity.value }));
  const animatedHeaderStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: headerTranslateY.value }],
    opacity: headerOpacity.value,
  }));
  const animatedStatsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: statsTranslateY.value }],
    opacity: statsOpacity.value,
  }));
  const animatedRolesStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: rolesTranslateY.value }],
    opacity: rolesOpacity.value,
  }));
  const animatedActionsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: actionsTranslateY.value }],
    opacity: actionsOpacity.value,
  }));

  useEffect(() => {
    bgOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });
    headerTranslateY.value = withDelay(100, withSpring(0, { damping: 18, stiffness: 150 }));
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
    statsTranslateY.value = withDelay(300, withSpring(0, { damping: 18, stiffness: 150 }));
    statsOpacity.value = withDelay(300, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
    rolesTranslateY.value = withDelay(500, withSpring(0, { damping: 18, stiffness: 150 }));
    rolesOpacity.value = withDelay(500, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
    actionsTranslateY.value = withDelay(700, withSpring(0, { damping: 18, stiffness: 150 }));
    actionsOpacity.value = withDelay(700, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
  }, []);

  const handleEditProfile = () => {
    setDraftName(profile?.nickname || '');
    setDraftAvatar(profile?.avatar || COSMETIC_AVATARS[0].icon);
    setEditError('');
    setShowEditModal(true);
  };

  const handleSaveProfile = () => {
    const trimmed = draftName.trim();
    if (trimmed.length < 2 || trimmed.length > 20) {
      setEditError('Name must be between 2 and 20 characters');
      return;
    }
    updateNickname(trimmed);
    updateAvatar(draftAvatar);
    setShowEditModal(false);
  };

  const handleConfirmReset = () => {
    setShowResetModal(false);
    resetColdSplashForTests();
    resetProfile();
  };

  const getWinRate = () => {
    if (!stats || stats.matchesPlayed === 0) return '0%';
    return `${Math.round((stats.wins / stats.matchesPlayed) * 100)}%`;
  };

  const getMostPlayedRole = () => {
    if (!stats || !stats.roleStats) return '—';
    const roles = Object.entries(stats.roleStats);
    if (roles.length === 0) return '—';
    return roles.reduce((a, b) => (a[1].played > b[1].played ? a : b))[0];
  };

  const formatRoleName = (roleId: string) => {
    const names: Record<string, string> = {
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
    return names[roleId] || roleId;
  };

  const getFactionColor = (roleId: string) => {
    const townRoles = ['citizen', 'police', 'doctor', 'mayor', 'vigilante', 'spy'];
    const mafiaRoles = ['mafia'];
    if (townRoles.includes(roleId)) return Theme.semanticColors.faction.town.primary;
    if (mafiaRoles.includes(roleId)) return Theme.semanticColors.faction.mafia.primary;
    return Theme.semanticColors.faction.neutral.primary;
  };

  return (
    <ScreenContainer edges={['top']} horizontalPadding={0} keyboardAvoiding={false}>
      <Animated.View style={[animatedBgStyle, styles.background]}>
        {/* Decorative elements */}
        <Box style={StyleSheet.absoluteFillObject}>
          <Box
            style={{
              position: 'absolute',
              top: -60,
              right: -60,
              width: 180,
              height: 180,
              borderRadius: 90,
              backgroundColor: Theme.semanticColors.brandPrimary + '10',
            }}
          />
          <Box
            style={{
              position: 'absolute',
              bottom: -80,
              left: -80,
              width: 200,
              height: 200,
              borderRadius: 100,
              backgroundColor: Theme.semanticColors.faction.town.primary + '08',
            }}
          />
        </Box>

        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Profile Header */}
          <Animated.View style={animatedHeaderStyle}>
            <Box style={styles.headerCard}>
              <Avatar
                size="xxl"
                initials={profile?.initials || '?'}
                source={profile?.avatar ? { uri: profile.avatar } : undefined}
                faction="town"
                status="alive"
                style={{ marginBottom: Theme.spacing.lg, alignSelf: 'center' }}
              />
              <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary, textAlign: 'center', marginBottom: Theme.spacing.xs }}>
                {profile?.nickname || 'Agent'}
              </Text>
              <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, textAlign: 'center', marginBottom: Theme.spacing.lg, textTransform: 'uppercase', letterSpacing: Theme.letterSpacing.wide }}>
                Field Operative
              </Text>

              <Box style={{ flexDirection: 'row', justifyContent: 'center', gap: Theme.spacing.xl }}>
                <Box align="center">
                  <Text variant="numericMedium" style={{ color: Theme.semanticColors.brandPrimary, fontWeight: '700' }}>
                    {stats?.matchesPlayed || 0}
                  </Text>
                  <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: 2 }}>Matches</Text>
                </Box>
                <Box align="center">
                  <Text variant="numericMedium" style={{ color: Theme.semanticColors.faction.town.primary, fontWeight: '700' }}>
                    {stats?.wins || 0}
                  </Text>
                  <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: 2 }}>Wins</Text>
                </Box>
                <Box align="center">
                  <Text variant="numericMedium" style={{ color: Theme.semanticColors.brandPrimary, fontWeight: '700' }}>
                    {getWinRate()}
                  </Text>
                  <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: 2 }}>Win Rate</Text>
                </Box>
              </Box>
            </Box>
          </Animated.View>

          {/* Statistics */}
          <Animated.View style={animatedStatsStyle}>
            <Box style={styles.sectionCard}>
              <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, marginBottom: Theme.spacing.lg }}>
                Dossier Statistics
              </Text>

              <Box style={styles.statGrid}>
                <StatItem label="Total Matches" value={stats?.matchesPlayed || 0} icon="gamepad-variant" />
                <StatItem label="Victories" value={stats?.wins || 0} icon="trophy" color={Theme.semanticColors.faction.town.primary} />
                <StatItem label="Defeats" value={(stats?.matchesPlayed || 0) - (stats?.wins || 0)} icon="skull" color={Theme.semanticColors.faction.mafia.primary} />
                <StatItem label="Draws" value={stats?.draws || 0} icon="balance" color="brandPrimary" />
                <StatItem label="Win Rate" value={getWinRate()} icon="chart-line" color="brandPrimary" />
                <StatItem label="Favorite Role" value={getMostPlayedRole()} icon="account" color={Theme.semanticColors.faction.neutral.primary} />
                <StatItem label="Titles Earned" value={stats?.titles?.length || 0} icon="star" color="brandPrimary" />
                <StatItem label="Roles Mastered" value={Object.keys(stats?.roleStats || {}).length} icon="book-open" color={Theme.semanticColors.faction.town.primary} />
              </Box>
            </Box>
          </Animated.View>

          {/* Role Mastery */}
          <Animated.View style={animatedRolesStyle}>
            <Box style={styles.sectionCard}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Theme.spacing.lg }}>
                <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
                  Role Mastery
                </Text>
              </Box>

              <Box style={{ gap: Theme.spacing.sm }}>
                {Object.entries(stats?.roleStats || {}).map(([roleId, roleStat]: [string, any]) => (
                  <Box
                    key={roleId}
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      padding: Theme.spacing.md,
                      backgroundColor: Theme.semanticColors.surface,
                      borderRadius: Theme.borderRadius.lg,
                      borderWidth: Theme.borderWidth.thin,
                      borderColor: getFactionColor(roleId) + '40',
                    }}
                  >
                    <Box
                      w={44}
                      h={44}
                      rounded="round"
                      bg={getFactionColor(roleId) + '20'}
                      align="center"
                      justify="center"
                      style={{ marginRight: Theme.spacing.md }}
                    >
                      <Text variant="labelSmall" style={{ color: getFactionColor(roleId), fontWeight: '700', textTransform: 'uppercase' }}>
                        {roleId.charAt(0).toUpperCase()}
                      </Text>
                    </Box>
                    <Box style={{ flex: 1 }}>
                      <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '600' }}>
                        {formatRoleName(roleId)}
                      </Text>
                      <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                        Played: {roleStat.played || 0} • Won: {roleStat.won || 0} • Win Rate: {roleStat.played ? Math.round((roleStat.won / roleStat.played) * 100) : 0}%
                      </Text>
                    </Box>
                    <Box
                      w={8}
                      h={8}
                      rounded="round"
                      bg={getFactionColor(roleId)}
                    />
                  </Box>
                ))}
                {(stats?.roleStats === undefined || Object.keys(stats?.roleStats || {}).length === 0) && (
                  <Box style={{ alignItems: 'center', padding: Theme.spacing.xl }}>
                    <Icon name="account-search" size="xl" color="textMuted" />
                    <Text variant="body" style={{ color: Theme.semanticColors.textMuted, marginTop: Theme.spacing.md, textAlign: 'center' }}>
                      Play matches to unlock role mastery
                    </Text>
                  </Box>
                )}
              </Box>
            </Box>
          </Animated.View>

          {/* Actions */}
          <Animated.View style={animatedActionsStyle}>
            <Box style={styles.sectionCard}>
              <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary, marginBottom: Theme.spacing.lg }}>
                Actions
              </Text>

              <Box style={{ gap: Theme.spacing.md }}>
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  label="Edit Profile"
                  icon={<Icon name="account-edit" size="lg" color="textInverse" />}
                  onPress={handleEditProfile}
                />
                <Button
                  variant="secondary"
                  size="lg"
                  fullWidth
                  label="View Achievements"
                  icon={<Icon name="trophy" size="lg" color="brandPrimary" />}
                  onPress={() => navigation.navigate('Achievements')}
                />
                <Button
                  variant="secondary"
                  size="lg"
                  fullWidth
                  label="Match History"
                  icon={<Icon name="clock-outline" size="lg" color="textSecondary" />}
                  onPress={() => navigation.navigate('MatchHistory')}
                />
                <Button
                  variant="ghost"
                  size="md"
                  fullWidth
                  label="Reset Profile"
                  onPress={() => setShowResetModal(true)}
                />
              </Box>
            </Box>
          </Animated.View>

          {/* Bottom spacing */}
          <Box h={Theme.spacing.xxxl} />
        </ScrollView>
      </Animated.View>

      {/* Edit Profile Modal */}
      <Modal
        visible={showEditModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowEditModal(false)}
      >
        <View style={{ flex: 1, justifyContent: 'flex-end' }}>
          <Pressable
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: Theme.semanticColors.overlay }}
            onPress={() => setShowEditModal(false)}
          />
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
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
              <Text variant="sectionHeading" color="textPrimary">Edit Identity</Text>
              <TouchableOpacity onPress={() => setShowEditModal(false)}>
                <Icon name="close" size={20} color="textSecondary" />
              </TouchableOpacity>
            </View>
            <Input
              label="Player Name"
              value={draftName}
              onChangeText={(t) => {
                setDraftName(t);
                if (editError) setEditError('');
              }}
              maxLength={20}
              error={editError || undefined}
            />
            <Text variant="labelSmall" color="textSecondary">Avatar</Text>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.xs }}>
              {COSMETIC_AVATARS.map((item) => {
                const selected = draftAvatar === item.icon;
                return (
                  <TouchableOpacity
                    key={item.id}
                    onPress={() => setDraftAvatar(item.icon)}
                    style={{
                      width: '23.5%',
                      paddingVertical: Theme.spacing.sm,
                      borderRadius: Theme.borderRadius.md,
                      borderWidth: 1,
                      borderColor: selected ? Theme.semanticColors.brandPrimary : Theme.semanticColors.borderSubtle,
                      backgroundColor: selected ? Theme.semanticColors.brandPrimary + '1A' : Theme.semanticColors.background,
                      alignItems: 'center',
                    }}
                  >
                    <Icon name={item.icon} size={18} color={selected ? 'brandPrimary' : 'textSecondary'} />
                    <Text variant="labelXSmall" numberOfLines={1} color={selected ? 'brandPrimary' : 'textMuted'} style={{ marginTop: 4 }}>
                      {item.name}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
            <Button variant="primary" size="lg" fullWidth label="Save Changes" onPress={handleSaveProfile} />
          </View>
        </View>
      </Modal>

      {/* Reset Profile Confirmation Modal */}
      <Modal
        visible={showResetModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowResetModal(false)}
      >
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xl }}>
          <Pressable
            style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, backgroundColor: Theme.semanticColors.overlay }}
            onPress={() => setShowResetModal(false)}
          />
          <View
            style={{
              backgroundColor: Theme.semanticColors.surface,
              borderRadius: Theme.borderRadius.xl,
              padding: Theme.spacing.xl,
              gap: Theme.spacing.md,
              width: '100%',
              maxWidth: 340,
            }}
          >
            <Text variant="sectionHeading" color="textPrimary">Reset Profile?</Text>
            <Text variant="bodySmall" color="textSecondary">
              This clears your local name, avatar, statistics, and match history, and returns you to first-time onboarding.
            </Text>
            <View style={{ flexDirection: 'row', gap: Theme.spacing.sm }}>
              <View style={{ flex: 1 }}>
                <Button variant="secondary" size="md" fullWidth label="Cancel" onPress={() => setShowResetModal(false)} />
              </View>
              <View style={{ flex: 1 }}>
                <Button variant="destructive" size="md" fullWidth label="Reset" onPress={handleConfirmReset} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

interface StatItemProps {
  label: string;
  value: string | number;
  icon: IconName;
  color?: string;
}

function StatItem({ label, value, icon, color = 'textPrimary' }: StatItemProps) {
  return (
    <Box style={styles.statCard}>
      <Box
        w={48}
        h={48}
        rounded="round"
        bg={getSemanticColor(color) + '15'}
        align="center"
        justify="center"
        style={{ marginBottom: Theme.spacing.sm, alignSelf: 'center' }}
      >
        <Icon name={icon} size="lg" color={color} />
      </Box>
      <Text variant="numericMedium" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '700', textAlign: 'center' }}>
        {value}
      </Text>
      <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted, textAlign: 'center', marginTop: 2 }}>
        {label}
      </Text>
    </Box>
  );
}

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
    padding: Theme.spacing.xl,
    alignItems: 'center',
  },
  sectionCard: {
    padding: Theme.spacing.lg,
    backgroundColor: Theme.semanticColors.surface,
    borderRadius: Theme.borderRadius.xl,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    marginBottom: Theme.spacing.lg,
  },
  statGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: Theme.spacing.md,
  },
  statCard: {
    flex: 1,
    minWidth: '45%',
    padding: Theme.spacing.md,
    backgroundColor: Theme.semanticColors.surfaceOverlay,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: Theme.borderWidth.hairline,
    borderColor: Theme.semanticColors.borderDefault,
    alignItems: 'center',
  },
});