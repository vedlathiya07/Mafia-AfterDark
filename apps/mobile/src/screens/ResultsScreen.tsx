/**
 * Mafia: After Dark - Results Screen
 * Cinematic match results with faction-specific presentation
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  withSequence,
  Easing,
  interpolateColor,
  runOnJS,
} from 'react-native-reanimated';
import {
  Box,
  Text,
  Button,
  Icon,
  Avatar,
  RoleCard,
} from '../components';
import { Theme, AnimationPresets, Easings } from '../theme';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { useNavigation } from '@react-navigation/native';
import { socketService } from '../services/socketService';
import { audioService } from '../services/audioService';
import { moderatorService } from '../services/moderatorService';
import { Faction, GamePlayer, PersonalVictory, RoleId } from '@mafia-after-dark/shared';
import { roleRegistry } from '@mafia-after-dark/game-engine';
import { SOUND_KEYS } from '../services/audioService';
import { IconName } from '../components/primitives/Icon';
import { RootStackParamList } from '../navigation/types';
import { RouteProp } from '@react-navigation/native';

type RouteParams = RouteProp<RootStackParamList, 'Results'>;

export function ResultsScreen(): React.ReactElement {
  const navigation = useNavigation();
  const { profile } = useProfileStore();

  const {
    gameResults,
    gameState,
    currentPhase,
    resetGame,
    clearGameResults,
  } = useGameStore();

  const [showFullReveal, setShowFullReveal] = useState(false);
  const [selectedPlayer, setSelectedPlayer] = useState<string | null>(null);

  // Animations
  const backgroundOpacity = useSharedValue(0);
  const victoryIconScale = useSharedValue(0.3);
  const victoryIconRotate = useSharedValue(-30);
  const titleTranslateY = useSharedValue(50);
  const titleOpacity = useSharedValue(0);
  const subtitleOpacity = useSharedValue(0);
  const statsOpacity = useSharedValue(0);
  const statsTranslateY = useSharedValue(30);
  const personalVictoriesOpacity = useSharedValue(0);
  const personalVictoriesTranslateY = useSharedValue(30);
  const playersOpacity = useSharedValue(0);
  const playersTranslateY = useSharedValue(30);
  const buttonsOpacity = useSharedValue(0);
  const buttonsTranslateY = useSharedValue(30);
  const overlayOpacity = useSharedValue(0);
  const revealPanelTranslateY = useSharedValue(300);

  const animatedBackgroundStyle = useAnimatedStyle(() => ({
    opacity: backgroundOpacity.value,
  }));

  const animatedVictoryIconStyle = useAnimatedStyle(() => ({
    transform: [
      { scale: victoryIconScale.value },
      { rotate: `${victoryIconRotate.value}deg` },
    ],
    opacity: victoryIconScale.value,
  }));

  const animatedTitleStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: titleTranslateY.value }],
    opacity: titleOpacity.value,
  }));

  const animatedSubtitleStyle = useAnimatedStyle(() => ({
    opacity: subtitleOpacity.value,
  }));

  const animatedStatsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: statsTranslateY.value }],
    opacity: statsOpacity.value,
  }));

  const animatedPersonalVictoriesStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: personalVictoriesTranslateY.value }],
    opacity: personalVictoriesOpacity.value,
  }));

  const animatedPlayersStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: playersTranslateY.value }],
    opacity: playersOpacity.value,
  }));

  const animatedButtonsStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: buttonsTranslateY.value }],
    opacity: buttonsOpacity.value,
  }));

  const animatedOverlayStyle = useAnimatedStyle(() => ({
    opacity: overlayOpacity.value,
  }));

  const animatedRevealPanelStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: revealPanelTranslateY.value }],
  }));

  // Helper to convert RoleId to RoleCard RoleData
  const getRoleData = (roleId: RoleId): {
    id: string;
    name: string;
    faction: Faction;
    objective: string;
    ability: string;
    restrictions?: string;
    difficulty: 'easy' | 'medium' | 'hard';
    icon: string;
    portrait?: any;
  } => {
    const role = roleRegistry.getRole(roleId);
    if (!role) {
      return {
        id: roleId,
        name: 'Unknown',
        faction: 'town',
        objective: 'Unknown',
        ability: 'Unknown',
        difficulty: 'medium',
        icon: 'help-circle',
      };
    }
    return {
      id: role.id,
      name: role.name,
      faction: role.faction,
      objective: role.objective,
      ability: role.ability,
      restrictions: role.restrictions,
      difficulty: role.difficulty,
      icon: role.icon,
    };
  };

  const winningFaction = gameResults?.winningFaction;
  const isDraw = !winningFaction;
  const personalVictories = gameResults?.personalVictories || [];
  const finalState = gameResults?.finalState;

  // Victory colors and icons
  const victoryColor = getVictoryColor(winningFaction);
  const victoryIcon = getVictoryIcon(winningFaction);
  const victoryTitle = getVictoryTitle(winningFaction);
  const victorySubtitle = getVictorySubtitle(winningFaction);

  useEffect(() => {
    // Play victory/defeat music
    playVictoryAudio();

    // Animate entrance sequence
    backgroundOpacity.value = withTiming(1, { duration: 600, easing: Easings.smoothOut });

    victoryIconScale.value = withDelay(200, withSpring(1, { damping: 12, stiffness: 120 }));
    victoryIconRotate.value = withDelay(200, withSpring(0, { damping: 15, stiffness: 150 }));

    titleTranslateY.value = withDelay(500, withSpring(0, { damping: 18, stiffness: 150 }));
    titleOpacity.value = withDelay(500, withTiming(1, { duration: 400, easing: Easings.smoothOut }));

    subtitleOpacity.value = withDelay(700, withTiming(1, { duration: 400, easing: Easings.smoothOut }));

    statsTranslateY.value = withDelay(900, withSpring(0, { damping: 18, stiffness: 150 }));
    statsOpacity.value = withDelay(900, withTiming(1, { duration: 400, easing: Easings.smoothOut }));

    personalVictoriesTranslateY.value = withDelay(1100, withSpring(0, { damping: 18, stiffness: 150 }));
    personalVictoriesOpacity.value = withDelay(1100, withTiming(1, { duration: 400, easing: Easings.smoothOut }));

    playersTranslateY.value = withDelay(1300, withSpring(0, { damping: 18, stiffness: 150 }));
    playersOpacity.value = withDelay(1300, withTiming(1, { duration: 400, easing: Easings.smoothOut }));

    buttonsTranslateY.value = withDelay(1500, withSpring(0, { damping: 18, stiffness: 150 }));
    buttonsOpacity.value = withDelay(1500, withTiming(1, { duration: 400, easing: Easings.smoothOut }));

    // Announce victory via moderator
    if (winningFaction) {
      moderatorService.announceResult(winningFaction === 'town' ? 'town' : winningFaction === 'mafia' ? 'mafia' : 'assassin');
    } else {
      moderatorService.announceResult('draw');
    }
  }, []);

  const playVictoryAudio = () => {
    if (winningFaction === 'town') {
      audioService.playMusic(SOUND_KEYS.MUSIC_VICTORY_TOWN);
    } else if (winningFaction === 'mafia') {
      audioService.playMusic(SOUND_KEYS.MUSIC_VICTORY_MAFIA);
    } else if (winningFaction === 'neutral') {
      audioService.playMusic(SOUND_KEYS.MUSIC_VICTORY_ASSASSIN);
    } else {
      audioService.playMusic(SOUND_KEYS.MUSIC_DRAW);
    }
  };

  const handleFullRevealToggle = () => {
    setShowFullReveal(!showFullReveal);
    if (showFullReveal) {
      revealPanelTranslateY.value = withTiming(300, { duration: 300, easing: Easings.smoothIn });
      overlayOpacity.value = withTiming(0, { duration: 300, easing: Easings.smoothIn });
    } else {
      overlayOpacity.value = withTiming(0.7, { duration: 300, easing: Easings.smoothOut });
      revealPanelTranslateY.value = withSpring(0, { damping: 20, stiffness: 180 });
    }
  };

  const handlePlayerPress = (playerId: string) => {
    setSelectedPlayer(playerId);
    overlayOpacity.value = withTiming(0.7, { duration: 300, easing: Easings.smoothOut });
    revealPanelTranslateY.value = withSpring(0, { damping: 20, stiffness: 180 });
  };

  const handleRematch = () => {
    clearGameResults();
    resetGame();
    socketService.requestRematch();
    navigation.goBack();
  };

  const handleLobby = () => {
    clearGameResults();
    resetGame();
    navigation.goBack();
  };

  const getAllPlayers = (): GamePlayer[] => {
    if (!finalState) return [];
    return Array.from(finalState.players.values());
  };

  const getPlayerPersonalVictory = (playerId: string): PersonalVictory | undefined => {
    return personalVictories.find(pv => pv.playerId === playerId);
  };

  return (
    <View style={styles.container}>
      {/* Animated atmospheric background */}
      <Animated.View style={[animatedBackgroundStyle, styles.backgroundOverlay]}>
        <Box style={StyleSheet.absoluteFillObject}>
          {winningFaction === 'town' && (
            <>
              <Icon name="weather-sunny" size="xxl" color="faction-town-primary" style={{ opacity: 0.15, position: 'absolute', top: 80, right: 40 }} />
              <Icon name="city" size="xxl" color="faction-town-primary" style={{ opacity: 0.1, position: 'absolute', bottom: 100, left: 20 }} />
            </>
          )}
          {winningFaction === 'mafia' && (
            <>
              <Icon name="weather-night" size="xxl" color="faction-mafia-primary" style={{ opacity: 0.15, position: 'absolute', top: 80, right: 40 }} />
              <Icon name="city" size="xxl" color="faction-mafia-primary" style={{ opacity: 0.1, position: 'absolute', bottom: 100, left: 20 }} />
            </>
          )}
          {winningFaction === 'neutral' && (
            <>
              <Icon name="skull" size="xxl" color="faction-neutral-primary" style={{ opacity: 0.15, position: 'absolute', top: 80, right: 40 }} />
              <Icon name="city" size="xxl" color="faction-neutral-primary" style={{ opacity: 0.1, position: 'absolute', bottom: 100, left: 20 }} />
            </>
          )}
          {!winningFaction && (
            <>
              <Icon name="balance" size="xxl" color="brandPrimary" style={{ opacity: 0.15, position: 'absolute', top: 80, right: 40 }} />
              <Icon name="city" size="xxl" color="brandPrimary" style={{ opacity: 0.1, position: 'absolute', bottom: 100, left: 20 }} />
            </>
          )}
        </Box>

        {/* Gold decorative line */}
        <Animated.View
          style={[
            styles.goldLine,
            {
              opacity: backgroundOpacity.value,
              width: backgroundOpacity.value > 0.5 ? 200 : 0,
            },
          ]}
        />

        {/* Main content */}
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          {/* Victory icon */}
          <Animated.View style={animatedVictoryIconStyle}>
            <Box
              w={120}
              h={120}
              rounded="round"
              bg="surfaceElevated"
              align="center"
              justify="center"
              style={{
                shadowColor: victoryColor,
                shadowOffset: { width: 0, height: 0 },
                shadowOpacity: 0.5,
                shadowRadius: 40,
                elevation: 20,
              }}
            >
              <Icon name={victoryIcon} size="xxl" color={victoryColor} />
            </Box>
          </Animated.View>

          {/* Victory title */}
          <Animated.View style={animatedTitleStyle}>
            <Text
              variant="brandTitle"
              style={{
                color: victoryColor,
                textAlign: 'center',
                letterSpacing: Theme.letterSpacing.wide,
              }}
            >
              {victoryTitle}
            </Text>
          </Animated.View>

          {/* Victory subtitle */}
          <Animated.View style={animatedSubtitleStyle}>
            <Text
              variant="cinematicSubtext"
              style={{
                color: victoryColor,
                textAlign: 'center',
                letterSpacing: Theme.letterSpacing.widest,
                marginTop: Theme.spacing.md,
              }}
            >
              {victorySubtitle}
            </Text>
          </Animated.View>

          {/* Match stats */}
          <Animated.View style={animatedStatsStyle}>
            <Box style={styles.statsContainer}>
              <Box style={styles.statItem}>
                <Text variant="numericLarge" style={{ color: victoryColor }}>
                  {gameState?.round || 1}
                </Text>
                <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, textTransform: 'uppercase' }}>
                  Rounds
                </Text>
              </Box>
              <Box style={styles.statItem}>
                <Text variant="numericLarge" style={{ color: Theme.semanticColors.textPrimary }}>
                  {getAllPlayers().filter(p => !p.alive).length}
                </Text>
                <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, textTransform: 'uppercase' }}>
                  Eliminated
                </Text>
              </Box>
              <Box style={styles.statItem}>
                <Text variant="numericLarge" style={{ color: Theme.semanticColors.faction.town.primary }}>
                  {getAllPlayers().filter(p => p.faction === 'town' && p.alive).length}
                </Text>
                <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, textTransform: 'uppercase' }}>
                  Town Survived
                </Text>
              </Box>
              <Box style={styles.statItem}>
                <Text variant="numericLarge" style={{ color: Theme.semanticColors.faction.mafia.primary }}>
                  {getAllPlayers().filter(p => p.faction === 'mafia' && p.alive).length}
                </Text>
                <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, textTransform: 'uppercase' }}>
                  Mafia Survived
                </Text>
              </Box>
            </Box>
          </Animated.View>

          {/* Personal victories */}
          {personalVictories.length > 0 && (
            <Animated.View style={animatedPersonalVictoriesStyle}>
              <Box style={{ marginHorizontal: Theme.spacing.lg, marginTop: Theme.spacing.xl }}>
                <Text variant="sectionHeading" style={{ color: Theme.semanticColors.brandPrimary, marginBottom: Theme.spacing.lg, textAlign: 'center' }}>
                  Personal Victories
                </Text>
                <Box style={{ gap: Theme.spacing.md }}>
                  {personalVictories.map((pv, i) => {
                    const player = getAllPlayers().find(p => p.id === pv.playerId);
                    const isCurrentPlayer = player?.id === profile?.id;
                    return (
                      <Box
                        key={i}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          padding: Theme.spacing.md,
                          backgroundColor: isCurrentPlayer
                            ? Theme.semanticColors.brandPrimary + '20'
                            : Theme.semanticColors.surface,
                          borderRadius: Theme.borderRadius.lg,
                          borderWidth: Theme.borderWidth.thin,
                          borderColor: isCurrentPlayer
                            ? Theme.semanticColors.brandPrimary
                            : Theme.semanticColors.borderDefault,
                        }}
                      >
                        <Avatar
                          size="md"
                          initials={player?.initials || '??'}
                          faction={player?.faction || 'neutral'}
                          status={player?.alive ? 'alive' : 'eliminated'}
                        />
                        <Box style={{ flex: 1, marginLeft: Theme.spacing.md }}>
                          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
                            <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
                              {player?.nickname || 'Player'}
                              {isCurrentPlayer && (
                                <Text variant="labelXSmall" style={{ color: Theme.semanticColors.brandPrimary, backgroundColor: Theme.semanticColors.brandPrimary + '20', paddingHorizontal: Theme.spacing.xs, paddingVertical: 2, borderRadius: Theme.borderRadius.xs }}>
                                  You
                                </Text>
                              )}
                            </Text>
                          </Box>
                          <Box style={{ alignItems: 'flex-end' }}>
                            <Text variant="labelSmall" style={{ color: Theme.semanticColors.brandPrimary, fontWeight: '600', textTransform: 'uppercase' }}>
                              {getPersonalVictoryLabel(pv.condition)}
                            </Text>
                            <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                              {getFactionLabel(player?.faction || 'neutral')}
                            </Text>
                          </Box>
                        </Box>
                      </Box>
                    );
                  })}
                </Box>
              </Box>
            </Animated.View>
          )}

          {/* All players reveal */}
          <Animated.View style={animatedPlayersStyle}>
            <Box style={{ marginHorizontal: Theme.spacing.lg, marginTop: Theme.spacing.xl }}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Theme.spacing.lg }}>
                <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
                  Final Roles
                </Text>
                <Button
                  variant={showFullReveal ? 'primary' : 'ghost'}
                  size="sm"
                  label={showFullReveal ? 'Hide Roles' : 'Reveal All Roles'}
                  icon={<Icon name={showFullReveal ? 'eye-off' : 'eye'} size="sm" />}
                  onPress={handleFullRevealToggle}
                />
              </Box>

              <ScrollView horizontal={false} showsVerticalScrollIndicator={false}>
                <Box style={{ gap: Theme.spacing.sm }}>
                  {getAllPlayers()
                    .sort((a, b) => {
                      // Sort by faction: Town, Mafia, Neutral
                      const factionOrder: Record<Faction, number> = { town: 0, mafia: 1, neutral: 2 };
                      return (factionOrder[a.faction] || 3) - (factionOrder[b.faction] || 3);
                    })
                    .map((player, index) => (
                      <TouchableOpacity
                        key={player.id}
                        onPress={() => handlePlayerPress(player.id)}
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          padding: Theme.spacing.md,
                          backgroundColor: Theme.semanticColors.surface,
                          borderRadius: Theme.borderRadius.lg,
                          borderWidth: Theme.borderWidth.thin,
                          borderColor: getFactionColor(player.faction) + '40',
                        }}
                      >
                        <Avatar
                          size="md"
                          avatar={player.avatar as any}
                          initials={player.initials}
                          faction={player.faction}
                          status={player.alive ? 'alive' : 'eliminated'}
                        />
                        <Box style={{ flex: 1, marginLeft: Theme.spacing.md }}>
                          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm, flexWrap: 'wrap' }}>
                            <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
                              {player.nickname}
                            </Text>
                            {showFullReveal && (
                              <>
                                <Box
                                  style={{
                                    paddingHorizontal: Theme.spacing.sm,
                                    paddingVertical: 2,
                                    backgroundColor: getFactionColor(player.faction) + '20',
                                    borderRadius: Theme.borderRadius.xs,
                                    borderWidth: Theme.borderWidth.hairline,
                                    borderColor: getFactionColor(player.faction),
                                  }}
                                >
                                  <Text variant="labelXSmall" style={{ color: getFactionColor(player.faction), fontWeight: '600', textTransform: 'uppercase' }}>
                                    {getFactionLabel(player.faction)}
                                  </Text>
                                </Box>
                                <Box
                                  style={{
                                    paddingHorizontal: Theme.spacing.sm,
                                    paddingVertical: 2,
                                    backgroundColor: getFactionColor(player.faction) + '20',
                                    borderRadius: Theme.borderRadius.xs,
                                    borderWidth: Theme.borderWidth.hairline,
                                    borderColor: getFactionColor(player.faction),
                                  }}
                                >
                                  <Text variant="labelXSmall" style={{ color: getFactionColor(player.faction), fontWeight: '600' }}>
                                    {getRoleLabel(player.role)}
                                  </Text>
                                </Box>
                              </>
                            )}
                            {!showFullReveal && (
                              <Icon name="chevron-right" size="md" color="textMuted" />
                            )}
                          </Box>
                          {getPlayerPersonalVictory(player.id) && (
                            <Icon name="trophy" size="md" color="brandPrimary" />
                          )}
                        </Box>
                      </TouchableOpacity>
                    ))}
                </Box>
              </ScrollView>
            </Box>
          </Animated.View>

          {/* Action buttons */}
          <Animated.View style={animatedButtonsStyle}>
            <Box style={styles.buttonContainer}>
              <Button
                variant="primary"
                size="xl"
                fullWidth
                label="Rematch"
                icon={<Icon name="replay" size="lg" />}
                onPress={handleRematch}
              />
              <Button
                variant="secondary"
                size="lg"
                fullWidth
                label="Return to Lobby"
                icon={<Icon name="home" size="lg" />}
                onPress={handleLobby}
              />
            </Box>
          </Animated.View>

          {/* Version info */}
          <Box style={{ marginTop: Theme.spacing.xxl, alignItems: 'center' }}>
            <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
              Mafia: After Dark v1.0.0
            </Text>
          </Box>
        </ScrollView>
      </Animated.View>

      {/* Full reveal overlay */}
      <Animated.View style={[animatedOverlayStyle, styles.overlay, { opacity: overlayOpacity.value }]} />
      <Animated.View style={[animatedRevealPanelStyle, styles.revealPanel]}>
        {selectedPlayer && renderFullReveal(selectedPlayer)}
      </Animated.View>
    </View>
  );

  function renderFullReveal(playerId: string) {
    const player = getAllPlayers().find(p => p.id === playerId);
    if (!player) return null;

    return (
      <Box style={styles.revealContent}>
        <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Theme.spacing.lg }}>
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
            {player.nickname}
          </Text>
          <TouchableOpacity onPress={handleFullRevealToggle}>
            <Icon name="close" size="xl" color="textSecondary" />
          </TouchableOpacity>
        </Box>

        <RoleCard
          role={getRoleData(player.role)}
          variant="results"
          reveal={true}
        />

        <Box style={{ marginTop: Theme.spacing.xl, gap: Theme.spacing.md }}>
          <Box
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: Theme.spacing.md,
              backgroundColor: Theme.semanticColors.surfaceOverlay,
              borderRadius: Theme.borderRadius.lg,
              borderWidth: Theme.borderWidth.thin,
              borderColor: getFactionColor(player.faction),
            }}
          >
            <Avatar size="md" initials={player.initials} faction={player.faction} status={player.alive ? 'alive' : 'eliminated'} />
            <Box style={{ flex: 1, marginLeft: Theme.spacing.md }}>
              <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>Final Status</Text>
              <Text variant="labelSmall" style={{ color: getFactionColor(player.faction), textTransform: 'uppercase' }}>
                {getFactionLabel(player.faction)} • {getRoleLabel(player.role)}
              </Text>
            </Box>
            <Box style={{ alignItems: 'flex-end' }}>
              <Text variant="labelSmall" style={{ color: player.alive ? Theme.semanticColors.faction.town.primary : Theme.semanticColors.status.error }}>
                {player.alive ? 'Survived' : 'Eliminated'}
              </Text>
              {getPlayerPersonalVictory(player.id) && (
                <Text variant="labelXSmall" style={{ color: Theme.semanticColors.brandPrimary, marginTop: 2 }}>
                  {getPersonalVictoryLabel(getPlayerPersonalVictory(player.id)!.condition)}
                </Text>
              )}
            </Box>
          </Box>

          {getPlayerPersonalVictory(player.id) && (
            <Box
              style={{
                padding: Theme.spacing.md,
                backgroundColor: Theme.semanticColors.brandPrimary + '15',
                borderRadius: Theme.borderRadius.lg,
                borderWidth: Theme.borderWidth.thin,
                borderColor: Theme.semanticColors.brandPrimary,
                alignItems: 'center',
              }}
            >
              <Icon name="trophy" size="lg" color="brandPrimary" />
              <Text variant="body" style={{ color: Theme.semanticColors.brandPrimary, marginTop: Theme.spacing.sm, textAlign: 'center', fontWeight: '600' }}>
                Personal Victory: {getPersonalVictoryLabel(getPlayerPersonalVictory(player.id)!.condition)}
              </Text>
            </Box>
          )}
        </Box>
      </Box>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: Theme.semanticColors.background,
  },
  backgroundOverlay: {
    ...StyleSheet.absoluteFillObject,
  },
  goldLine: {
    position: 'absolute',
    top: '20%',
    alignSelf: 'center',
    height: 2,
    borderRadius: 1,
    backgroundColor: Theme.semanticColors.brandPrimary,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: Theme.spacing.lg,
    paddingBottom: Theme.spacing.xxxl,
    alignItems: 'center',
  },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'center',
    gap: Theme.spacing.lg,
    marginHorizontal: Theme.spacing.lg,
    width: '100%',
  },
  statItem: {
    alignItems: 'center',
    minWidth: 80,
  },
  buttonContainer: {
    width: '100%',
    maxWidth: 300,
    gap: Theme.spacing.md,
    marginTop: Theme.spacing.lg,
  },
  overlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: 'rgba(0,0,0,0.7)',
    zIndex: 90,
  },
  revealPanel: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    maxHeight: '85%',
    backgroundColor: Theme.semanticColors.surface,
    borderTopLeftRadius: Theme.borderRadius.xxl,
    borderTopRightRadius: Theme.borderRadius.xxl,
    zIndex: 100,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: -10 },
    shadowOpacity: 0.5,
    shadowRadius: 20,
    elevation: 20,
  },
  revealContent: {
    padding: Theme.spacing.xl,
    paddingBottom: Theme.spacing.xxxl,
    maxHeight: '80%',
  },
});

function getVictoryColor(faction?: Faction): string {
  switch (faction) {
    case 'town': return Theme.semanticColors.faction.town.primary;
    case 'mafia': return Theme.semanticColors.faction.mafia.primary;
    case 'neutral': return Theme.semanticColors.faction.neutral.primary;
    default: return Theme.semanticColors.brandPrimary;
  }
}

function getVictoryIcon(faction?: Faction): IconName {
  switch (faction) {
    case 'town': return 'shield-check';
    case 'mafia': return 'dagger';
    case 'neutral': return 'skull';
    default: return 'balance';
  }
}

function getVictoryTitle(faction?: Faction): string {
  switch (faction) {
    case 'town': return 'Town Victory';
    case 'mafia': return 'Mafia Victory';
    case 'neutral': return 'Assassin Victory';
    default: return 'Draw';
  }
}

function getVictorySubtitle(faction?: Faction): string {
  switch (faction) {
    case 'town': return 'Justice prevails in the city';
    case 'mafia': return 'The shadows consume all';
    case 'neutral': return 'The lone wolf survives';
    default: return 'No victors this night';
  }
}

function getPersonalVictoryLabel(condition: string): string {
  switch (condition) {
    case 'jester': return 'Jester — Voted Out';
    case 'survivor': return 'Survivor — Endured';
    case 'executioner': return 'Executioner — Target Eliminated';
    default: return condition;
  }
}

function getFactionLabel(faction: Faction): string {
  switch (faction) {
    case 'town': return 'Town';
    case 'mafia': return 'Mafia';
    case 'neutral': return 'Neutral';
    default: return 'Unknown';
  }
}

function getRoleLabel(role: RoleId): string {
  const labels: Record<RoleId, string> = {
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
  return labels[role] || role;
}

function getFactionColor(faction: Faction): string {
  switch (faction) {
    case 'town': return Theme.semanticColors.faction.town.primary;
    case 'mafia': return Theme.semanticColors.faction.mafia.primary;
    case 'neutral': return Theme.semanticColors.faction.neutral.primary;
    default: return Theme.semanticColors.brandPrimary;
  }

}