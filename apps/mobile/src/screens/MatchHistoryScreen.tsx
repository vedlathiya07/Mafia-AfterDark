/**
 * Mafia: After Dark - Match History Screen
 * Chronological record of past matches with details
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
import { IconName } from '../components/primitives/Icon';

const MOCK_MATCHES = [
  {
    id: 'match_001',
    date: Date.now() - 86400000 * 2,
    gameMode: 'classic',
    duration: 1845,
    round: 6,
    playerCount: 10,
    myRole: 'police',
    myFaction: 'town',
    winningFaction: 'town',
    personalVictory: null,
    eliminated: false,
    players: [
      { nickname: 'Shadow', role: 'mafia', faction: 'mafia', alive: false },
      { nickname: 'Detective', role: 'police', faction: 'town', alive: true },
      { nickname: 'Healer', role: 'doctor', faction: 'town', alive: true },
      { nickname: 'Mayor', role: 'mayor', faction: 'town', alive: true },
      { nickname: 'Vigilante', role: 'vigilante', faction: 'town', alive: false },
      { nickname: 'Spy', role: 'spy', faction: 'town', alive: true },
      { nickname: 'Mafia2', role: 'mafia', faction: 'mafia', alive: false },
      { nickname: 'Jester', role: 'jester', faction: 'neutral', alive: false },
      { nickname: 'Assassin', role: 'assassin', faction: 'neutral', alive: false },
      { nickname: 'Survivor', role: 'survivor', faction: 'neutral', alive: true },
    ],
  },
  {
    id: 'match_002',
    date: Date.now() - 86400000 * 5,
    gameMode: 'quick',
    duration: 923,
    round: 4,
    playerCount: 8,
    myRole: 'mafia',
    myFaction: 'mafia',
    winningFaction: 'mafia',
    personalVictory: null,
    eliminated: false,
    players: [
      { nickname: 'Don', role: 'mafia', faction: 'mafia', alive: true },
      { nickname: 'Enforcer', role: 'mafia', faction: 'mafia', alive: true },
      { nickname: 'Officer', role: 'police', faction: 'town', alive: false },
      { nickname: 'Medic', role: 'doctor', faction: 'town', alive: false },
      { nickname: 'Citizen1', role: 'citizen', faction: 'town', alive: false },
      { nickname: 'Citizen2', role: 'citizen', faction: 'town', alive: false },
      { nickname: 'Jester', role: 'jester', faction: 'neutral', alive: false },
      { nickname: 'Survivor', role: 'survivor', faction: 'neutral', alive: false },
    ],
  },
  {
    id: 'match_003',
    date: Date.now() - 86400000 * 12,
    gameMode: 'advanced',
    duration: 2156,
    round: 8,
    playerCount: 12,
    myRole: 'jester',
    myFaction: 'neutral',
    winningFaction: 'town',
    personalVictory: 'jester',
    eliminated: true,
    players: [
      { nickname: 'Sheriff', role: 'police', faction: 'town', alive: true },
      { nickname: 'Doc', role: 'doctor', faction: 'town', alive: true },
      { nickname: 'Mayor', role: 'mayor', faction: 'town', alive: true },
      { nickname: 'Vigilante', role: 'vigilante', faction: 'town', alive: true },
      { nickname: 'Spy', role: 'spy', faction: 'town', alive: false },
      { nickname: 'Mafia1', role: 'mafia', faction: 'mafia', alive: false },
      { nickname: 'Mafia2', role: 'mafia', faction: 'mafia', alive: false },
      { nickname: 'Mafia3', role: 'mafia', faction: 'mafia', alive: false },
      { nickname: 'Fool', role: 'jester', faction: 'neutral', alive: false },
      { nickname: 'Assassin', role: 'assassin', faction: 'neutral', alive: false },
      { nickname: 'Survivor', role: 'survivor', faction: 'neutral', alive: true },
      { nickname: 'Executioner', role: 'executioner', faction: 'neutral', alive: true },
    ],
  },
];

const formatDuration = (seconds: number) => {
  const mins = Math.floor(seconds / 60);
  const secs = seconds % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
};

const formatDate = (timestamp: number) => {
  const date = new Date(timestamp);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
};

const getGameModeLabel = (mode: string) => {
  const labels: Record<string, string> = {
    classic: 'Classic',
    quick: 'Quick Match',
    mystery: 'Mystery',
    advanced: 'Advanced',
    chaos: 'Chaos',
    custom: 'Custom',
  };
  return labels[mode] || mode;
};

const getFactionColor = (faction: string) => {
  switch (faction) {
    case 'town': return Theme.semanticColors.faction.town.primary;
    case 'mafia': return Theme.semanticColors.faction.mafia.primary;
    case 'neutral': return Theme.semanticColors.faction.neutral.primary;
    default: return Theme.semanticColors.brandPrimary;
  }
};

export function MatchHistoryScreen(): React.ReactElement {
  const navigation = useNavigation();

  const bgOpacity = useSharedValue(0);
  const headerOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(30);
  const listOpacity = useSharedValue(0);

  const animatedBgStyle = useAnimatedStyle(() => ({ opacity: bgOpacity.value }));
  const animatedHeaderStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: headerTranslateY.value }],
    opacity: headerOpacity.value,
  }));
  const animatedListStyle = useAnimatedStyle(() => ({ opacity: listOpacity.value }));

  useEffect(() => {
    bgOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });
    headerTranslateY.value = withDelay(100, withSpring(0, { damping: 18, stiffness: 150 }));
    headerOpacity.value = withDelay(100, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
    listOpacity.value = withDelay(300, withTiming(1, { duration: 500, easing: Easings.smoothOut }));
  }, []);

  const renderMatch = ({ item }: { item: typeof MOCK_MATCHES[0] }) => {
    const isVictory = item.winningFaction === item.myFaction;
    const isPersonalVictory = item.personalVictory !== null;
    const isDraw = !item.winningFaction;
    const resultColor = isDraw
      ? Theme.semanticColors.brandPrimary
      : isVictory
      ? Theme.semanticColors.faction.town.primary
      : Theme.semanticColors.faction.mafia.primary;
    const resultIcon = isDraw ? 'balance' : isVictory ? 'shield-check' : 'skull';
    const resultLabel = isDraw ? 'Draw' : isVictory ? 'Victory' : 'Defeat';

    return (
      <TouchableOpacity
        key={item.id}
        onPress={() => navigation.navigate('MatchDetail', { matchId: item.id })}
        style={styles.matchCard}
        activeOpacity={0.8}
      >
        {/* Result indicator */}
        <Box style={[
          styles.resultBadge,
          { backgroundColor: resultColor + '20', borderColor: resultColor },
        ]}>
          <Icon name={resultIcon} size="md" color={resultColor} />
          <Text variant="labelXSmall" style={{ color: resultColor, fontWeight: '700', textTransform: 'uppercase', marginLeft: Theme.spacing.xs }}>
            {resultLabel}
          </Text>
          {isPersonalVictory && (
            <Box style={{ marginLeft: Theme.spacing.sm }}>
              <Icon name="trophy" size="sm" color="brandPrimary" />
            </Box>
          )}
        </Box>

        {/* Match info */}
        <Box style={{ flex: 1, marginLeft: Theme.spacing.md }}>
          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm, flexWrap: 'wrap', marginBottom: Theme.spacing.xs }}>
            <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '600' }}>
              {getGameModeLabel(item.gameMode)}
            </Text>
            <Box
              style={{
                paddingHorizontal: Theme.spacing.xs,
                paddingVertical: 1,
                backgroundColor: Theme.semanticColors.surfaceOverlay,
                borderRadius: Theme.borderRadius.xs,
              }}
            >
              <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted, textTransform: 'uppercase' }}>
                Round {item.round}
              </Text>
            </Box>
            <Box
              style={{
                paddingHorizontal: Theme.spacing.xs,
                paddingVertical: 1,
                backgroundColor: Theme.semanticColors.surfaceOverlay,
                borderRadius: Theme.borderRadius.xs,
              }}
            >
              <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                {formatDuration(item.duration)}
              </Text>
            </Box>
          </Box>

          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, flexWrap: 'wrap' }}>
            <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
              {formatDate(item.date)}
            </Text>
            <Box
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 2,
                paddingHorizontal: Theme.spacing.xs,
                paddingVertical: 1,
                backgroundColor: getFactionColor(item.myFaction) + '20',
                borderRadius: Theme.borderRadius.xs,
                borderWidth: Theme.borderWidth.hairline,
                borderColor: getFactionColor(item.myFaction),
              }}
            >
              <Icon name="account" size="xs" color={getFactionColor(item.myFaction)} />
              <Text variant="labelXSmall" style={{ color: getFactionColor(item.myFaction), fontWeight: '600', textTransform: 'capitalize' }}>
                {item.myRole}
              </Text>
            </Box>
          </Box>
        </Box>

        {/* Players preview */}
        <Box style={{ marginTop: Theme.spacing.md, paddingTop: Theme.spacing.md, borderTopWidth: Theme.borderWidth.hairline, borderTopColor: Theme.semanticColors.borderDefault }}>
          <Box style={{ flexDirection: 'row', gap: Theme.spacing.xs, flexWrap: 'wrap' }}>
            {item.players.slice(0, 5).map((player, idx) => (
              <Box
                key={idx}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  paddingHorizontal: Theme.spacing.sm,
                  paddingVertical: Theme.spacing.xs,
                  backgroundColor: Theme.semanticColors.surfaceOverlay,
                  borderRadius: Theme.borderRadius.round,
                  borderWidth: Theme.borderWidth.hairline,
                  borderColor: getFactionColor(player.faction) + '40',
                }}
              >
                <Icon
                  name={player.faction === 'mafia' ? 'mask' : player.faction === 'town' ? 'shield' : 'target-account'}
                  size="xs"
                  color={getFactionColor(player.faction)}
                />
                <Text variant="labelXSmall" style={{ color: getFactionColor(player.faction), marginLeft: Theme.spacing.xs, fontWeight: '600' }}>
                  {player.nickname}
                </Text>
                {!player.alive && (
                  <Icon name="skull" size="xs" color="status-error" style={{ marginLeft: Theme.spacing.xs }} />
                )}
              </Box>
            ))}
            {item.players.length > 5 && (
              <Box style={{ flexDirection: 'row', alignItems: 'center', paddingHorizontal: Theme.spacing.sm, paddingVertical: Theme.spacing.xs }}>
                <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                  +{item.players.length - 5} more
                </Text>
              </Box>
            )}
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
                  <Icon name="clock-outline" size="xl" color="brandPrimary" />
                </Box>
                <Box>
                  <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
                    Match History
                  </Text>
                  <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: 2 }}>
                    {MOCK_MATCHES.length} recorded operations
                  </Text>
                </Box>
              </Box>

              {/* Summary stats */}
              <Box style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Theme.spacing.md }}>
                <HistoryStat label="Total" value={MOCK_MATCHES.length} icon="gamepad-variant" />
                <HistoryStat label="Wins" value={MOCK_MATCHES.filter(m => m.winningFaction === m.myFaction).length} icon="trophy" color={Theme.semanticColors.faction.town.primary} />
                <HistoryStat label="Personal Victories" value={MOCK_MATCHES.filter(m => m.personalVictory).length} icon="star" color="brandPrimary" />
                <HistoryStat label="Avg Duration" value={`${Math.round(MOCK_MATCHES.reduce((a, b) => a + b.duration, 0) / MOCK_MATCHES.length / 60)}m`} icon="clock" color={Theme.semanticColors.faction.neutral.primary} />
              </Box>
            </Box>
          </Animated.View>

          {/* Match List */}
          <Animated.View style={[animatedListStyle, { marginTop: Theme.spacing.md }]}>
            <FlatList
              data={MOCK_MATCHES}
              renderItem={renderMatch}
              keyExtractor={item => item.id}
              contentContainerStyle={styles.listContent}
              showsVerticalScrollIndicator={false}
              ListEmptyComponent={
                <Box style={styles.emptyState} align="center">
                  <Icon name="clock-outline" size="xl" color="textMuted" />
                  <Text variant="body" style={{ color: Theme.semanticColors.textMuted, marginTop: Theme.spacing.md, textAlign: 'center' }}>
                    No matches recorded yet
                  </Text>
                  <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted, marginTop: Theme.spacing.xs, textAlign: 'center' }}>
                    Complete your first match to see history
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

interface HistoryStatProps {
  label: string;
  value: string | number;
  icon: IconName;
  color?: string;
}

function HistoryStat({ label, value, icon, color = 'textPrimary' }: HistoryStatProps) {
  const getSemanticColor = (key: string): string => {
    const value = Theme.semanticColors[key as keyof typeof Theme.semanticColors];
    return typeof value === 'string' ? value : Theme.semanticColors.textPrimary;
  };

  return (
    <Box style={styles.statCard}>
      <Box
        w={40}
        h={40}
        rounded="round"
        bg={getSemanticColor(color) + '15'}
        align="center"
        justify="center"
        style={{ marginBottom: Theme.spacing.xs, alignSelf: 'center' }}
      >
        <Icon name={icon} size="md" color={color} />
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

import { TouchableOpacity, TextInput } from 'react-native';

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
  statCard: {
    flex: 1,
    minWidth: 70,
    padding: Theme.spacing.md,
    backgroundColor: Theme.semanticColors.surfaceOverlay,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: Theme.borderWidth.hairline,
    borderColor: Theme.semanticColors.borderDefault,
    alignItems: 'center',
  },
  matchCard: {
    flexDirection: 'row',
    padding: Theme.spacing.md,
    backgroundColor: Theme.semanticColors.surface,
    borderRadius: Theme.borderRadius.lg,
    borderWidth: Theme.borderWidth.thin,
    borderColor: Theme.semanticColors.borderDefault,
    marginBottom: Theme.spacing.md,
  },
  resultBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Theme.spacing.xs,
    paddingHorizontal: Theme.spacing.sm,
    paddingVertical: Theme.spacing.xs,
    borderRadius: Theme.borderRadius.round,
    borderWidth: Theme.borderWidth.thin,
    alignSelf: 'flex-start',
    marginBottom: Theme.spacing.xs,
  },
  listContent: {
    paddingBottom: Theme.spacing.xxxl,
  },
  emptyState: {
    padding: Theme.spacing.xxxl,
  },
});