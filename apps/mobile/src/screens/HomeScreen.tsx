/**
 * Mafia: After Dark - Home Screen
 * Immersive entrance to the game world
 */

import React, { useEffect, useRef } from 'react';
import { View, ScrollView, StatusBar } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
  interpolate,
  useDerivedValue,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Avatar, Card } from '../components/primitives';
import { PhaseIndicator } from '../components/game/PhaseIndicator';
import { Theme, AnimationPresets, Easings, PhaseColors } from '../theme';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { useNavigation } from '@react-navigation/native';
import { socketService } from '../services/socketService';
import { voiceService } from '../services/voiceService';

export function HomeScreen(): React.ReactElement {
  const navigation = useNavigation();
  const { profile, stats, initialized } = useProfileStore();
  const { currentRoom, currentPhase, resetGame } = useGameStore();

  const bgOpacity = useSharedValue(0);
  const cityTranslateY = useSharedValue(50);
  const cityOpacity = useSharedValue(0);
  const titleOpacity = useSharedValue(0);
  const titleTranslateY = useSharedValue(40);
  const buttonOpacity = useSharedValue(0);
  const buttonTranslateY = useSharedValue(30);
  const statsOpacity = useSharedValue(0);
  const scrollY = useSharedValue(0);

  const animatedBgStyle = useAnimatedStyle(() => ({
    opacity: bgOpacity.value,
  }));

  const animatedCityStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: cityTranslateY.value }],
    opacity: cityOpacity.value,
  }));

  const animatedTitleStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: titleTranslateY.value }],
    opacity: titleOpacity.value,
  }));

  const animatedButtonStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: buttonTranslateY.value }],
    opacity: buttonOpacity.value,
  }));

  const animatedStatsStyle = useAnimatedStyle(() => ({
    opacity: statsOpacity.value,
  }));

  const parallaxOffset = useDerivedValue(() => {
    return interpolate(scrollY.value, [0, 200], [0, -30]);
  });

  useEffect(() => {
    // Entrance animation
    bgOpacity.value = withTiming(1, { duration: 600, easing: Easings.smoothOut });

    cityTranslateY.value = withDelay(200, withSpring(0, { damping: 15, stiffness: 100 }));
    cityOpacity.value = withDelay(200, withTiming(1, { duration: 800, easing: Easings.smoothOut }));

    titleTranslateY.value = withDelay(400, withSpring(0, { damping: 18, stiffness: 150 }));
    titleOpacity.value = withDelay(400, withTiming(1, { duration: 600, easing: Easings.smoothOut }));

    buttonTranslateY.value = withDelay(600, withSpring(0, { damping: 18, stiffness: 150 }));
    buttonOpacity.value = withDelay(600, withTiming(1, { duration: 600, easing: Easings.smoothOut }));

    statsOpacity.value = withDelay(800, withTiming(1, { duration: 600, easing: Easings.smoothOut }));

    // Check for active room
    if (currentRoom && currentPhase !== 'lobby') {
      navigation.navigate('Lobby', { roomCode: currentRoom.code });
    } else if (currentRoom && currentPhase === 'lobby') {
      // Already in lobby, navigation will handle it
    }
  }, []);

  const handleCreateRoom = () => {
    navigation.navigate('CreateRoom');
  };

  const handleJoinRoom = () => {
    navigation.navigate('JoinRoom');
  };

  const handleResumeMatch = () => {
    if (currentRoom) {
      navigation.navigate('Lobby', { roomCode: currentRoom.code });
    }
  };

  const handleRoleLibrary = () => {
    navigation.navigate('RoleLibrary');
  };

  const handleProfile = () => {
    navigation.navigate('Profile');
  };

  const handleSettings = () => {
    navigation.navigate('Settings');
  };

  const handleHowToPlay = () => {
    navigation.navigate('HowToPlay');
  };

  return (
    <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
      <StatusBar barStyle="light-content" backgroundColor={Theme.semanticColors.background} translucent />

      {/* Animated background */}
      <Animated.View style={animatedBgStyle}>
        <Box style={StyleSheet.absoluteFill}>
          {/* Fog layers */}
          <Animated.View
            style={[
              {
                position: 'absolute',
                top: 0,
                left: 0,
                right: 0,
                bottom: 0,
              },
              {
                transform: [{ translateY: parallaxOffset.value * 0.5 }],
              },
            ]}
          >
            <Box
              style={{
                position: 'absolute',
                top: '10%',
                left: '-20%',
                width: '140%',
                height: 200,
                backgroundColor: Theme.semanticColors.faction.mafia.transparent,
                opacity: 0.15,
                borderRadius: 100,
              }}
            />
            <Box
              style={{
                position: 'absolute',
                top: '40%',
                right: '-30%',
                width: '160%',
                height: 150,
                backgroundColor: Theme.semanticColors.faction.town.transparent,
                opacity: 0.1,
                borderRadius: 100,
              }}
            />
          </Animated.View>

          {/* City silhouette */}
          <Animated.View style={animatedCityStyle}>
            <Box style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '60%' }}>
              <View style={{ flex: 1, flexDirection: 'row', justifyContent: 'space-around', alignItems: 'flex-end', paddingBottom: 20, paddingHorizontal: 20 }}>
                {/* Building silhouettes */}
                {Array.from({ length: 8 }).map((_, i) => (
                  <Box
                    key={i}
                    w={30 + (i % 3) * 20}
                    h={80 + (i % 5) * 60}
                    bg="background"
                    style={{
                      borderTopLeftRadius: i % 2 === 0 ? 8 : 0,
                      borderTopRightRadius: i % 2 === 1 ? 8 : 0,
                    }}
                  >
                    {/* Windows */}
                    <View style={{ flex: 1, flexDirection: 'column', justifyContent: 'space-around', paddingHorizontal: 4, paddingTop: 12 }}>
                      {Array.from({ length: 5 }).map((_, j) => (
                        <Box
                          key={j}
                          h={3}
                          rounded={1}
                          bg={j % 3 === 0 ? 'faction-mafia-glow' : j % 3 === 1 ? 'faction-town-glow' : 'brandPrimary'}
                          style={{ opacity: 0.3, width: '80%', alignSelf: 'center' }}
                        />
                      ))}
                    </View>
                  </Box>
                ))}
              </View>
            </Box>
          </Animated.View>

          {/* Street lamps */}
          <Animated.View style={animatedCityStyle}>
            <Box style={{ position: 'absolute', bottom: '18%', left: Theme.spacing.lg, right: Theme.spacing.lg, flexDirection: 'row', justifyContent: 'space-between' }}>
              {[1, 2, 3].map((i) => (
                <Box key={i} style={{ alignItems: 'center' }}>
                  <Box w={2} h={60} bg="borderDefault" />
                  <Box w={20} h={20} rounded="round" bg="brandPrimary" style={{ marginTop: -4, shadowColor: Theme.semanticColors.brandPrimary, shadowOpacity: 0.5, shadowRadius: 10, elevation: 5 }} />
                </Box>
              ))}
            </Box>
          </Animated.View>
        </Box>

        {/* Main content */}
        <ScrollView
          style={{ flex: 1 }}
          onScroll={({ nativeEvent }) => { scrollY.value = nativeEvent.contentOffset.y; }}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: Theme.spacing.xl, paddingTop: Theme.spacing.xxl, paddingBottom: Theme.spacing.xxxl }}
        >
          {/* Title section */}
          <Animated.View style={animatedTitleStyle}>
            <Box style={{ alignItems: 'center', marginBottom: Theme.spacing.xl }}>
              <Text variant="brandTitle" style={{ color: Theme.semanticColors.textPrimary }}>
                Mafia: After Dark
              </Text>
              <Box
                w={80}
                h={2}
                rounded="round"
                bg="brandPrimary"
                style={{ marginTop: Theme.spacing.md, marginBottom: Theme.spacing.md }}
              />
              <Text variant="cinematicSubtext" style={{ color: Theme.semanticColors.brandPrimary, letterSpacing: Theme.letterSpacing.widest }}>
                Trust no one. Survive the night.
              </Text>
            </Box>
          </Animated.View>

          {/* Primary actions */}
          <Animated.View style={animatedButtonStyle}>
            <Box style={{ gap: Theme.spacing.md, marginBottom: Theme.spacing.xl }}>
              <Button
                variant="primary"
                size="xl"
                fullWidth
                label="Create Room"
                icon={<Icon name="plus" size="lg" color="textInverse" />}
                onPress={handleCreateRoom}
              />
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                label="Join Room"
                icon={<Icon name="login" size="lg" color="brandPrimary" />}
                onPress={handleJoinRoom}
              />
            </Box>

            {/* Resume match if active */}
            {currentRoom && currentPhase === 'lobby' && (
              <Box style={{ marginBottom: Theme.spacing.xl }}>
                <Card variant="outlined" style={{ padding: Theme.spacing.md }}>
                  <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md }}>
                      <Icon name="gamepad-variant" size="lg" color="brandPrimary" />
                      <Box>
                        <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '500' }}>
                          Active Lobby
                        </Text>
                        <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                          Room {currentRoom.code} • {currentRoom.players.size} players
                        </Text>
                      </Box>
                    </Box>
                    <Button
                      variant="primary"
                      size="sm"
                      label="Resume"
                      onPress={handleResumeMatch}
                    />
                  </Box>
                </Card>
              </Box>
            )}
          </Animated.View>

          {/* Quick stats */}
          <Animated.View style={animatedStatsStyle}>
            <Card variant="elevated" style={{ padding: Theme.spacing.lg }}>
              <Text variant="sectionHeading" style={{ marginBottom: Theme.spacing.lg, color: Theme.semanticColors.textPrimary }}>
                Your Dossier
              </Text>
              <Box style={{ flexDirection: 'row', justifyContent: 'space-around' }}>
                <RenderStat label="Matches" value={stats?.matchesPlayed || 0} />
                <RenderStat label="Wins" value={stats?.wins || 0} />
                <RenderStat label="Win Rate" value={stats?.matchesPlayed && stats?.matchesPlayed > 0 ? `${Math.round((stats.wins / stats.matchesPlayed) * 100)}%` : '0%'} />
                <RenderStat label="Titles" value={stats?.titles?.length || 0} />
              </Box>
            </Card>
          </Animated.View>

          {/* Secondary navigation */}
          <Animated.View style={animatedStatsStyle}>
            <Box style={{ flexDirection: 'row', gap: Theme.spacing.md, flexWrap: 'wrap', justifyContent: 'center' }}>
              <SecondaryAction
                icon="book-open"
                label="Role Library"
                onPress={handleRoleLibrary}
              />
              <SecondaryAction
                icon="trophy"
                label="Achievements"
                onPress={() => navigation.navigate('Achievements')}
              />
              <SecondaryAction
                icon="clock-outline"
                label="Match History"
                onPress={() => navigation.navigate('MatchHistory')}
              />
              <SecondaryAction
                icon="help-circle"
                label="How to Play"
                onPress={handleHowToPlay}
              />
            </Box>
          </Animated.View>
        </ScrollView>
      </Animated.View>
    </View>
  );
}

interface RenderStatProps {
  label: string;
  value: string | number;
}

function RenderStat({ label, value }: RenderStatProps) {
  return (
    <Box align="center">
      <Text variant="numericLarge" style={{ color: Theme.semanticColors.brandPrimary, fontWeight: '700' }}>
        {value}
      </Text>
      <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: Theme.spacing.xs }}>
        {label}
      </Text>
    </Box>
  );
}

import { IconName } from '../components/primitives/Icon';

function SecondaryAction({ icon, label, onPress }: { icon: IconName; label: string; onPress: () => void }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={{
        width: 80,
        alignItems: 'center',
        paddingVertical: Theme.spacing.md,
      }}
    >
      <Box
        w={56}
        h={56}
        rounded="round"
        bg="surfaceElevated"
        align="center"
        justify="center"
        style={{ marginBottom: Theme.spacing.sm, borderWidth: Theme.borderWidth.thin, borderColor: Theme.semanticColors.borderDefault }}
      >
        <Icon name={icon} size="lg" color="textSecondary" />
      </Box>
      <Text variant="labelSmall" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

// Imports
import { StyleSheet, TouchableOpacity } from 'react-native';