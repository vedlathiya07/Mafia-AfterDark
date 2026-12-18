/**
 * Mafia: After Dark - Game Mode Selection Screen
 * Choose from six distinct game modes
 */

import React, { useEffect } from 'react';
import { View, FlatList, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
  interpolateColor,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Card } from '../components/primitives';
import { Theme, AnimationPresets, Easings } from '../theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { GameMode } from '@mafia-after-dark/shared';
import { RootStackParamList } from '../navigation/types';
import { RouteProp } from '@react-navigation/native';

type RouteParams = RouteProp<RootStackParamList, 'GameModeSelection'>;

const GAME_MODES_DATA = [
  {
    id: 'classic',
    label: 'Classic Mafia',
    description: 'The traditional experience. Balanced roles, standard phases, pure deduction.',
    icon: 'cards-club',
    color: 'brandPrimary',
    players: '7-15',
    duration: '20-40 min',
    complexity: 'Standard',
    roles: ['Citizen', 'Police', 'Doctor', 'Mafia', 'Jester'],
  },
  {
    id: 'quick',
    label: 'Quick Match',
    description: 'Fast-paced games for 5-7 players. Short phases, immediate action.',
    icon: 'timer-sand',
    color: 'faction-town-primary',
    players: '5-7',
    duration: '10-15 min',
    complexity: 'Simple',
    roles: ['Citizen', 'Police', 'Doctor', 'Mafia'],
  },
  {
    id: 'mystery',
    label: 'Mystery Mode',
    description: 'Roles hidden until revealed. Uncertainty and surprise every round.',
    icon: 'question-mark',
    color: 'faction-neutral-primary',
    players: '7-12',
    duration: '15-25 min',
    complexity: 'Moderate',
    roles: ['Random Town', 'Random Mafia', 'Random Neutral'],
  },
  {
    id: 'advanced',
    label: 'Advanced Mode',
    description: 'Full role set with complex interactions. For experienced players.',
    icon: 'chess-king',
    color: 'faction-mafia-primary',
    players: '9-15',
    duration: '30-50 min',
    complexity: 'Complex',
    roles: ['All 11 roles available'],
  },
  {
    id: 'chaos',
    label: 'Chaos Mode',
    description: 'Maximum roles, unpredictable gameplay. Anything can happen.',
    icon: 'atom',
    color: 'status-warning',
    players: '10-15',
    duration: '25-40 min',
    complexity: 'Chaotic',
    roles: ['All roles, increased counts'],
  },
  {
    id: 'custom',
    label: 'Custom Mode',
    description: 'Build your own game. Select roles, counts, and rules.',
    icon: 'cog',
    color: 'textTertiary',
    players: '5-15',
    duration: 'Variable',
    complexity: 'Custom',
    roles: ['Your choice'],
  },
];

export function GameModeSelectionScreen(): React.ReactElement {
  const navigation = useNavigation();
  const route = useRoute<RouteParams>();
  const { isHost, roomCode } = route.params;

  const listOpacity = useSharedValue(0);
  const listTranslateY = useSharedValue(40);

  const animatedListStyle = useAnimatedStyle(() => ({
    opacity: listOpacity.value,
    transform: [{ translateY: listTranslateY.value }],
  }));

  useEffect(() => {
    listOpacity.value = withTiming(1, { duration: 600, easing: Easings.smoothOut });
    listTranslateY.value = withSpring(0, { damping: 18, stiffness: 150 });
  }, []);

  const handleSelectMode = (modeId: string) => {
    if (modeId === 'custom') {
      navigation.navigate('RoleConfiguration', { roomCode: roomCode || '' });
    } else {
      // Apply mode and go to role configuration
      navigation.navigate('RoleConfiguration', { roomCode: roomCode || '' });
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
      <Box style={{ flex: 1, paddingHorizontal: Theme.spacing.xl, paddingVertical: Theme.spacing.xl }}>
        {/* Header */}
        <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md, marginBottom: Theme.spacing.xl }}>
          <TouchableOpacity onPress={() => navigation.goBack()}>
            <Box w={44} h={44} rounded="round" bg="surfaceElevated" align="center" justify="center">
              <Icon name="chevron-left" size="lg" color="textPrimary" />
            </Box>
          </TouchableOpacity>
          <Box>
            <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
              Game Mode
            </Text>
            <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
              Choose your experience
            </Text>
          </Box>
        </Box>

        {/* Mode list */}
        <Animated.FlatList
          style={animatedListStyle}
          data={GAME_MODES_DATA}
          renderItem={({ item, index }) => (
            <ModeCard
              key={item.id}
              mode={item}
              index={index}
              onPress={() => handleSelectMode(item.id)}
            />
          )}
          keyExtractor={item => item.id}
          contentContainerStyle={{ gap: Theme.spacing.md, paddingBottom: Theme.spacing.xl }}
          showsVerticalScrollIndicator={false}
        />
      </Box>
    </View>
  );
}

function ModeCard({ mode, index, onPress }: { mode: typeof GAME_MODES_DATA[0]; index: number; onPress: () => void }) {
  const pressScale = useSharedValue(1);
  const animatedBorderColor = useSharedValue<string>(Theme.semanticColors.borderDefault);

  const colorMap: Record<string, string> = {
    brandPrimary: Theme.semanticColors.brandPrimary,
    'faction-town-primary': Theme.semanticColors.faction.town.primary,
    'faction-neutral-primary': Theme.semanticColors.faction.neutral.primary,
    'faction-mafia-primary': Theme.semanticColors.faction.mafia.primary,
    'status-warning': Theme.semanticColors.status.warning,
    textTertiary: Theme.semanticColors.textTertiary,
  };

  const modeColor = colorMap[mode.color] || Theme.semanticColors.brandPrimary;

  const animatedStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pressScale.value }],
    borderColor: animatedBorderColor.value,
  }));

  const handlePressIn = () => {
    pressScale.value = withSpring(0.98, AnimationPresets.buttonPress);
    animatedBorderColor.value = withTiming(modeColor, { duration: 150 });
  };

  const handlePressOut = () => {
    pressScale.value = withSpring(1, AnimationPresets.buttonRelease);
    animatedBorderColor.value = withTiming(Theme.semanticColors.borderDefault, { duration: 150 });
  };

  return (
    <Animated.View style={animatedStyle}>
      <TouchableOpacity
        onPress={onPress}
        onPressIn={handlePressIn}
        onPressOut={handlePressOut}
        activeOpacity={1}
        style={{ width: '100%' }}
      >
        <Card variant="outlined" style={{ padding: Theme.spacing.lg, flexDirection: 'row', gap: Theme.spacing.lg }}>
          {/* Mode icon */}
          <Box
            w={64}
            h={64}
            rounded="round"
            bg={modeColor + '20'}
            align="center"
            justify="center"
            style={{
              borderWidth: 2,
              borderColor: modeColor,
            }}
          >
            <Icon name={mode.icon as any} size="xl" color={modeColor as any} />
          </Box>

          {/* Mode info */}
          <Box flex={1} style={{ justifyContent: 'center', minWidth: 0 }}>
            <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm, marginBottom: Theme.spacing.xs }}>
              <Text variant="body" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '600', fontSize: Theme.fontSizes.h5 }}>
                {mode.label}
              </Text>
              <Box
                style={{
                  paddingHorizontal: Theme.spacing.xs,
                  paddingVertical: 2,
                  backgroundColor: Theme.semanticColors.surfaceOverlay,
                  borderRadius: Theme.borderRadius.xs,
                }}
              >
                <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted, textTransform: 'uppercase' }}>
                  {mode.complexity}
                </Text>
              </Box>
            </Box>

            <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary, marginBottom: Theme.spacing.md }}>
              {mode.description}
            </Text>

            <Box style={{ flexDirection: 'row', gap: Theme.spacing.lg }}>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.xs }}>
                <Icon name="account-group" size="sm" color="textMuted" />
                <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                  {mode.players}
                </Text>
              </Box>
              <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.xs }}>
                <Icon name="timer" size="sm" color="textMuted" />
                <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                  {mode.duration}
                </Text>
              </Box>
            </Box>

            {/* Key roles */}
            <Box style={{ marginTop: Theme.spacing.md, flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.xs }}>
              {mode.roles.slice(0, 5).map((role, i) => (
                <Box
                  key={i}
                  style={{
                    paddingHorizontal: Theme.spacing.xs,
                    paddingVertical: 2,
                    backgroundColor: Theme.semanticColors.surfaceOverlay,
                    borderRadius: Theme.borderRadius.xs,
                    borderWidth: Theme.borderWidth.hairline,
                    borderColor: Theme.semanticColors.borderDefault,
                  }}
                >
                  <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                    {role}
                  </Text>
                </Box>
              ))}
              {mode.roles.length > 5 && (
                <Box style={{ paddingHorizontal: Theme.spacing.xs, paddingVertical: 2, backgroundColor: Theme.semanticColors.surfaceOverlay, borderRadius: Theme.borderRadius.xs }}>
                  <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted }}>
                    +{mode.roles.length - 5} more
                  </Text>
                </Box>
              )}
            </Box>
          </Box>

          {/* Chevron */}
          <Icon name="chevron-right" size="lg" color="textMuted" />
        </Card>
      </TouchableOpacity>
    </Animated.View>
  );
}