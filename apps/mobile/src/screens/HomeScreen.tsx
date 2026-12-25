/**
 * Mafia: After Dark - Home Screen
 * Atmospheric noir entrance with compact identity bar, skyline hero,
 * immediate Create/Join/Resume actions, and streamlined secondary links.
 */

import React, { useEffect } from 'react';
import { View, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { useNavigation, useIsFocused } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Text, Button, Icon, Avatar, ScreenContainer } from '../components/primitives';
import { NoirScene, AtmosphericVfx } from '../artwork';
import { Theme, Easings } from '../theme';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { SessionStorage } from '../storage/MMKVStorage';
import { socketService } from '../services/socketService';

export function HomeScreen(): React.ReactElement {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const { t } = useTranslation();
  const { profile } = useProfileStore();
  const reducedMotion = useProfileStore((s) => s.audioSettings?.reducedMotion ?? false);
  const { currentRoom, currentPhase } = useGameStore();

  const headerOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const contentOpacity = useSharedValue(reducedMotion ? 1 : 0);
  const contentTranslateY = useSharedValue(reducedMotion ? 0 : 12);

  const animatedHeaderStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
  }));

  const animatedContentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ translateY: contentTranslateY.value }],
  }));

  useEffect(() => {
    if (reducedMotion) return;
    headerOpacity.value = withTiming(1, { duration: 320, easing: Easings.smoothOut });
    contentOpacity.value = withDelay(90, withTiming(1, { duration: 340, easing: Easings.smoothOut }));
    contentTranslateY.value = withDelay(90, withTiming(0, { duration: 340, easing: Easings.cinematic }));
  }, [reducedMotion]);

  const savedSession = SessionStorage.getSession();
  const hasRecoverableSession = Boolean(
    currentRoom || (savedSession && SessionStorage.isSessionValid())
  );

  const handleResumeMatch = async () => {
    if (currentRoom) {
      if (currentPhase !== 'lobby') {
        navigation.navigate('Gameplay');
      } else {
        navigation.navigate('Lobby', { roomCode: currentRoom.code });
      }
      return;
    }
    if (savedSession) {
      try {
        await socketService.connect();
        socketService.reconnectWithSession(savedSession.sessionToken);
        navigation.navigate('Lobby', { roomCode: savedSession.roomCode });
      } catch {
        navigation.navigate('JoinRoom', { roomCode: savedSession.roomCode });
      }
    }
  };

  return (
    <ScreenContainer edges={['top']} scroll horizontalPadding={0} keyboardAvoiding={false}>
      {/* Top Bar: Compact Player Identity & Settings */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.identityButton}
          onPress={() => navigation.navigate('ProfileTab')}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Open player profile"
          testID="home-profile-btn"
        >
          <Avatar
            size="sm"
            avatar={profile?.avatar}
            initials={profile?.initials || profile?.nickname?.slice(0, 2) || 'P'}
          />
          <Text variant="bodySmall" style={styles.identityName} numberOfLines={1}>
            {profile?.nickname || 'Player'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.settingsButton}
          onPress={() => navigation.navigate('SettingsTab')}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          testID="home-settings-btn"
        >
          <Icon name="cog" size="md" color="textSecondary" />
        </TouchableOpacity>
      </View>

      {/* Hero: Atmospheric Midnight City Skyline */}
      <Animated.View style={[styles.heroContainer, animatedHeaderStyle]}>
        <NoirScene variant="city-skyline" height={200} />
        <AtmosphericVfx variant="rain" height={200} paused={!isFocused} />
        <View style={styles.heroOverlay}>
          <Text variant="brandTitle" style={styles.wordmark}>
            {t('app.name')}
          </Text>
          <View style={styles.goldRule} />
          <Text variant="bodySmall" style={styles.tagline}>
            {t('app.tagline')}
          </Text>
        </View>
      </Animated.View>

      {/* Primary & Secondary Actions */}
      <Animated.View style={[styles.body, animatedContentStyle]}>
        {hasRecoverableSession && (
          <Button
            variant="primary"
            size="lg"
            fullWidth
            label={`Resume Match (${currentRoom?.code || savedSession?.roomCode})`}
            icon={<Icon name="refresh" size="md" color="textInverse" />}
            onPress={handleResumeMatch}
            testID="home-resume-btn"
          />
        )}

        <View style={styles.actions}>
          <Button
            variant={hasRecoverableSession ? 'secondary' : 'primary'}
            size="lg"
            fullWidth
            label={t('home.createRoom')}
            icon={
              <Icon
                name="plus"
                size="md"
                color={hasRecoverableSession ? 'ivory' : 'textInverse'}
              />
            }
            onPress={() => navigation.navigate('CreateRoom')}
            testID="home-create-room-btn"
          />
          <Button
            variant="secondary"
            size="lg"
            fullWidth
            label={t('home.joinRoom')}
            icon={<Icon name="login" size="md" color="ivory" />}
            onPress={() => navigation.navigate('JoinRoom')}
            testID="home-join-room-btn"
          />
        </View>

        <View style={styles.sectionHeader}>
          <Text variant="labelSmall" style={styles.sectionLabel}>
            Learn & Prepare
          </Text>
        </View>

        <TouchableOpacity
          style={styles.navRow}
          onPress={() => navigation.navigate('HowToPlay')}
          activeOpacity={0.7}
          testID="home-how-to-play-btn"
        >
          <View style={styles.navRowLeft}>
            <Icon name="help-circle" size="md" color="brandPrimary" />
            <View>
              <Text variant="body" style={styles.navRowTitle}>
                {t('home.howToPlay')}
              </Text>
              <Text variant="bodyXSmall" style={styles.navRowSub}>
                Quick interactive guide for new players
              </Text>
            </View>
          </View>
          <Icon name="chevron-right" size="sm" color="textMuted" />
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.navRow, styles.navRowLast]}
          onPress={() => navigation.navigate('RoleLibrary')}
          activeOpacity={0.7}
          testID="home-role-library-btn"
        >
          <View style={styles.navRowLeft}>
            <Icon name="book-open" size="md" color="textSecondary" />
            <View>
              <Text variant="body" style={styles.navRowTitle}>
                {t('home.roleLibrary')}
              </Text>
              <Text variant="bodyXSmall" style={styles.navRowSub}>
                All 11 roles, abilities, and win conditions
              </Text>
            </View>
          </View>
          <Icon name="chevron-right" size="sm" color="textMuted" />
        </TouchableOpacity>
      </Animated.View>
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Theme.spacing.lg,
    paddingVertical: Theme.spacing.sm,
  },
  identityButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.sm,
    minHeight: 48,
    paddingRight: Theme.spacing.md,
    maxWidth: '75%',
  },
  identityName: {
    color: Theme.semanticColors.textPrimary,
    fontWeight: '500',
  },
  settingsButton: {
    width: 48,
    height: 48,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Theme.borderRadius.md,
  },
  heroContainer: {
    position: 'relative',
    width: '100%',
    height: 200,
    overflow: 'hidden',
    borderBottomWidth: Theme.borderWidth.hairline,
    borderBottomColor: Theme.semanticColors.borderDefault,
  },
  heroOverlay: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: Theme.spacing.xl,
    paddingBottom: Theme.spacing.xl,
  },
  wordmark: {
    color: Theme.semanticColors.textPrimary,
  },
  goldRule: {
    width: 48,
    height: 1.5,
    backgroundColor: Theme.semanticColors.brandPrimary,
    marginVertical: Theme.spacing.sm,
  },
  tagline: {
    color: Theme.semanticColors.textSecondary,
  },
  body: {
    paddingHorizontal: Theme.spacing.xl,
    paddingTop: Theme.spacing.xl,
    gap: Theme.spacing.md,
  },
  actions: {
    gap: Theme.spacing.md,
  },
  sectionHeader: {
    marginTop: Theme.spacing.lg,
    paddingBottom: Theme.spacing.xs,
    borderBottomWidth: Theme.borderWidth.hairline,
    borderBottomColor: Theme.semanticColors.borderDefault,
  },
  sectionLabel: {
    color: Theme.semanticColors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 56,
    paddingVertical: Theme.spacing.sm,
    borderBottomWidth: Theme.borderWidth.hairline,
    borderBottomColor: Theme.semanticColors.borderDefault,
  },
  navRowLast: {
    borderBottomWidth: 0,
  },
  navRowLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
    flex: 1,
  },
  navRowTitle: {
    color: Theme.semanticColors.textPrimary,
  },
  navRowSub: {
    color: Theme.semanticColors.textTertiary,
    marginTop: 2,
  },
});

export default HomeScreen;
