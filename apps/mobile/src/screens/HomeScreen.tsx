/**
 * Mafia: After Dark - Home Screen
 * Editorial noir entrance with atmospheric skyline, clear hierarchy, and direct actions
 */

import React, { useEffect } from 'react';
import { View, ScrollView, StatusBar, TouchableOpacity, StyleSheet } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withDelay,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import { useTranslation } from 'react-i18next';
import { Box, Text, Button, Icon } from '../components/primitives';
import { NoirScene } from '../artwork';
import { Theme, Easings } from '../theme';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { SessionStorage } from '../storage/MMKVStorage';
import { socketService } from '../services/socketService';

export function HomeScreen(): React.ReactElement {
  const navigation = useNavigation();
  const { t } = useTranslation();
  const { profile } = useProfileStore();
  const { currentRoom, currentPhase } = useGameStore();

  const headerOpacity = useSharedValue(0);
  const contentOpacity = useSharedValue(0);
  const contentTranslateY = useSharedValue(16);

  const animatedHeaderStyle = useAnimatedStyle(() => ({
    opacity: headerOpacity.value,
  }));

  const animatedContentStyle = useAnimatedStyle(() => ({
    opacity: contentOpacity.value,
    transform: [{ translateY: contentTranslateY.value }],
  }));

  useEffect(() => {
    headerOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });
    contentOpacity.value = withDelay(120, withTiming(1, { duration: 420, easing: Easings.smoothOut }));
    contentTranslateY.value = withDelay(120, withTiming(0, { duration: 420, easing: Easings.cinematic }));
  }, []);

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
    <View style={styles.container}>
      <StatusBar barStyle="light-content" backgroundColor={Theme.semanticColors.background} translucent />

      <ScrollView
        style={styles.scroll}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Atmospheric full-width noir skyline */}
        <Animated.View style={[styles.heroContainer, animatedHeaderStyle]}>
          <NoirScene variant="city-skyline" height={230} />
          <View style={styles.heroOverlay}>
            <Text variant="labelSmall" style={styles.editionLabel}>
              {profile?.nickname ? `Welcome back, ${profile.nickname}` : 'Secret Society'}
            </Text>
            <Text variant="brandTitle" style={styles.wordmark}>
              {t('app.name')}
            </Text>
            <View style={styles.goldRule} />
            <Text variant="bodySmall" style={styles.tagline}>
              {t('app.tagline')}
            </Text>
          </View>
        </Animated.View>

        <Animated.View style={[styles.body, animatedContentStyle]}>
          {/* Primary actions */}
          <View style={styles.actions}>
            <Button
              variant="primary"
              size="lg"
              fullWidth
              label={t('home.createRoom')}
              icon={<Icon name="plus" size="md" color="textInverse" />}
              onPress={() => navigation.navigate('CreateRoom')}
            />
            <Button
              variant="secondary"
              size="lg"
              fullWidth
              label={t('home.joinRoom')}
              icon={<Icon name="login" size="md" color="ivory" />}
              onPress={() => navigation.navigate('JoinRoom')}
            />
          </View>

          {/* Recoverable match banner (only when active) */}
          {hasRecoverableSession && (
            <TouchableOpacity
              onPress={handleResumeMatch}
              activeOpacity={0.75}
              style={styles.resumeRow}
              accessibilityRole="button"
              accessibilityLabel="Resume active match"
            >
              <View style={styles.resumeLeft}>
                <Icon name="refresh" size="md" color="brandPrimary" />
                <View>
                  <Text variant="body" style={styles.resumeTitle}>
                    Resume Match
                  </Text>
                  <Text variant="labelSmall" style={styles.resumeMeta}>
                    Room {currentRoom?.code || savedSession?.roomCode}
                  </Text>
                </View>
              </View>
              <Icon name="chevron-right" size="md" color="brandPrimary" />
            </TouchableOpacity>
          )}

          {/* Editorial navigation list */}
          <View style={styles.sectionHeader}>
            <Text variant="labelSmall" style={styles.sectionLabel}>
              Dossier & Rules
            </Text>
          </View>

          <TouchableOpacity
            style={styles.navRow}
            onPress={() => navigation.navigate('RoleLibrary')}
            activeOpacity={0.7}
          >
            <View style={styles.navRowLeft}>
              <Icon name="book-open" size="md" color="textSecondary" />
              <Text variant="body" style={styles.navRowTitle}>{t('home.roleLibrary')}</Text>
            </View>
            <Icon name="chevron-right" size="sm" color="textMuted" />
          </TouchableOpacity>

          <TouchableOpacity
            style={styles.navRow}
            onPress={() => navigation.navigate('HowToPlay')}
            activeOpacity={0.7}
          >
            <View style={styles.navRowLeft}>
              <Icon name="help-circle" size="md" color="textSecondary" />
              <Text variant="body" style={styles.navRowTitle}>{t('home.howToPlay')}</Text>
            </View>
            <Icon name="chevron-right" size="sm" color="textMuted" />
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.navRow, styles.navRowLast]}
            onPress={() => navigation.navigate('Achievements')}
            activeOpacity={0.7}
          >
            <View style={styles.navRowLeft}>
              <Icon name="trophy-outline" size="md" color="textSecondary" />
              <Text variant="body" style={styles.navRowTitle}>Achievements</Text>
            </View>
            <Icon name="chevron-right" size="sm" color="textMuted" />
          </TouchableOpacity>
        </Animated.View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.semanticColors.background,
  },
  scroll: {
    flex: 1,
  },
  scrollContent: {
    paddingBottom: Theme.spacing.xxxl,
  },
  heroContainer: {
    position: 'relative',
    width: '100%',
    height: 230,
    justifyContent: 'flex-end',
  },
  heroOverlay: {
    ...StyleSheet.absoluteFillObject,
    justifyContent: 'flex-end',
    paddingHorizontal: Theme.spacing.xl,
    paddingBottom: Theme.spacing.xl,
    backgroundColor: 'rgba(13, 14, 17, 0.35)',
  },
  editionLabel: {
    color: Theme.semanticColors.brandPrimary,
    letterSpacing: 1.5,
    textTransform: 'uppercase',
    marginBottom: Theme.spacing.xs,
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
  },
  actions: {
    gap: Theme.spacing.md,
    marginBottom: Theme.spacing.xl,
  },
  resumeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Theme.spacing.md,
    paddingHorizontal: Theme.spacing.lg,
    backgroundColor: Theme.semanticColors.surface,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.brandPrimary,
    borderRadius: Theme.borderRadius.md,
    marginBottom: Theme.spacing.xl,
  },
  resumeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.md,
  },
  resumeTitle: {
    color: Theme.semanticColors.textPrimary,
  },
  resumeMeta: {
    color: Theme.semanticColors.textTertiary,
  },
  sectionHeader: {
    paddingBottom: Theme.spacing.sm,
    borderBottomWidth: Theme.borderWidth.hairline,
    borderBottomColor: Theme.semanticColors.borderDefault,
  },
  sectionLabel: {
    color: Theme.semanticColors.textMuted,
    textTransform: 'uppercase',
    letterSpacing: 1.2,
  },
  navRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: Theme.spacing.lg,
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
  },
  navRowTitle: {
    color: Theme.semanticColors.textPrimary,
  },
});
