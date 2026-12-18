/**
 * Mafia: After Dark - Game Mode Selection Screen
 * Editorial selection of the six game modes, syncing directly to room settings.
 */

import React, { useState, useEffect } from 'react';
import { View, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import { Text, Button, Icon, ScreenContainer, IconName } from '../components/primitives';
import { Theme, Easings } from '../theme';
import { GameMode } from '@mafia-after-dark/shared';
import { RootStackParamList } from '../navigation/types';
import { useGameStore } from '../store/gameStore';
import { socketService } from '../services/socketService';

type RouteParams = RouteProp<RootStackParamList, 'GameModeSelection'>;

interface ModeDefinition {
  id: GameMode;
  label: string;
  tagline: string;
  description: string;
  icon: IconName;
  players: string;
  duration: string;
  complexity: string;
}

const GAME_MODES_DATA: ModeDefinition[] = [
  {
    id: 'classic',
    label: 'Classic Mafia',
    tagline: 'Balanced Deduction',
    description: 'Traditional Mafia rules with Citizen, Police, Doctor, Mafia, and Jester.',
    icon: 'shield-check',
    players: '7–15',
    duration: '20–40m',
    complexity: 'Standard',
  },
  {
    id: 'quick',
    label: 'Quick Match',
    tagline: 'Rapid Session',
    description: 'Fast-paced 5–7 player games with brisk night and discussion timers.',
    icon: 'timer',
    players: '5–7',
    duration: '10–15m',
    complexity: 'Simple',
  },
  {
    id: 'mystery',
    label: 'Mystery Mode',
    tagline: 'Uncharted Roster',
    description: 'Roles remain concealed until revealed; no two nights read alike.',
    icon: 'help-circle',
    players: '7–12',
    duration: '15–25m',
    complexity: 'Moderate',
  },
  {
    id: 'advanced',
    label: 'Advanced Mode',
    tagline: 'Full 11-Role Pool',
    description: 'Vigilante, Spy, Mayor, Assassin, Survivor, and Executioner enter play.',
    icon: 'crown',
    players: '9–15',
    duration: '30–50m',
    complexity: 'Complex',
  },
  {
    id: 'chaos',
    label: 'Chaos Mode',
    tagline: 'High Variance',
    description: 'Expanded special role counts and unpredictable faction dynamics.',
    icon: 'sparkles',
    players: '10–16',
    duration: '25–40m',
    complexity: 'Chaotic',
  },
  {
    id: 'custom',
    label: 'Custom Mode',
    tagline: 'Host Handcrafted',
    description: 'Set exact counts for every role in the Role Configuration screen.',
    icon: 'cog',
    players: '5–16',
    duration: 'Variable',
    complexity: 'Custom',
  },
];

export function GameModeSelectionScreen(): React.ReactElement {
  const navigation = useNavigation();
  const route = useRoute<RouteParams>();
  const { isHost, roomCode } = route.params;
  const currentMode = useGameStore((s) => s.currentRoom?.settings?.gameMode || 'classic');
  const [selectedMode, setSelectedMode] = useState<GameMode>(currentMode);

  const listOpacity = useSharedValue(0);
  const listTranslateY = useSharedValue(16);

  const animatedListStyle = useAnimatedStyle(() => ({
    opacity: listOpacity.value,
    transform: [{ translateY: listTranslateY.value }],
  }));

  useEffect(() => {
    listOpacity.value = withTiming(1, { duration: 350, easing: Easings.smoothOut });
    listTranslateY.value = withSpring(0, { damping: 20, stiffness: 180 });
  }, [listOpacity, listTranslateY]);

  const handleConfirm = () => {
    if (isHost && roomCode) {
      socketService.updateRoomSettings({ gameMode: selectedMode });
    }
    if (selectedMode === 'custom' && roomCode) {
      navigation.navigate('RoleConfiguration', { roomCode });
    } else {
      navigation.goBack();
    }
  };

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
              Game Mode
            </Text>
            <Text variant="bodySmall" color="textSecondary">
              Select the ruleset for this gathering
            </Text>
          </View>
        </View>
      }
      footer={
        isHost ? (
          <View
            style={{
              paddingHorizontal: Theme.spacing.lg,
              paddingTop: Theme.spacing.md,
              paddingBottom: Theme.spacing.sm,
              borderTopWidth: Theme.borderWidth.hairline,
              borderTopColor: Theme.semanticColors.borderDefault,
              backgroundColor: Theme.semanticColors.background,
            }}
          >
            <Button
              variant="primary"
              size="lg"
              fullWidth
              label={selectedMode === 'custom' ? 'Configure Custom Roles' : 'Apply Game Mode'}
              onPress={handleConfirm}
            />
          </View>
        ) : undefined
      }
    >
      <Animated.View style={animatedListStyle}>
        {GAME_MODES_DATA.map((mode, index) => {
          const isSelected = selectedMode === mode.id;
          return (
            <TouchableOpacity
              key={mode.id}
              activeOpacity={0.75}
              disabled={!isHost}
              onPress={() => setSelectedMode(mode.id)}
              style={{
                paddingVertical: Theme.spacing.lg,
                paddingHorizontal: Theme.spacing.md,
                borderBottomWidth: index < GAME_MODES_DATA.length - 1 ? Theme.borderWidth.hairline : 0,
                borderBottomColor: Theme.semanticColors.borderSubtle,
                borderLeftWidth: 3,
                borderLeftColor: isSelected ? Theme.semanticColors.brandPrimary : 'transparent',
                backgroundColor: isSelected
                  ? Theme.semanticColors.brandPrimary + '12'
                  : 'transparent',
              }}
              testID={`mode-option-${mode.id}`}
            >
              <View style={{ flexDirection: 'row', alignItems: 'flex-start', gap: Theme.spacing.md }}>
                <View
                  style={{
                    width: 40,
                    height: 40,
                    borderRadius: Theme.borderRadius.md,
                    backgroundColor: isSelected
                      ? Theme.semanticColors.brandPrimary + '24'
                      : Theme.semanticColors.surface,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Icon
                    name={mode.icon}
                    size={20}
                    color={isSelected ? 'brandPrimary' : 'textSecondary'}
                  />
                </View>

                <View style={{ flex: 1 }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                    <Text
                      variant="sectionHeadingSmall"
                      style={{
                        color: isSelected
                          ? Theme.semanticColors.brandPrimary
                          : Theme.semanticColors.textPrimary,
                      }}
                    >
                      {mode.label}
                    </Text>
                    {isSelected ? (
                      <Icon name="check-circle" size={18} color="brandPrimary" />
                    ) : null}
                  </View>

                  <Text variant="labelXSmall" color="textMuted" style={{ marginTop: 2 }}>
                    {mode.tagline} • {mode.players} players • {mode.duration}
                  </Text>

                  <Text variant="bodySmall" color="textSecondary" style={{ marginTop: Theme.spacing.xs }}>
                    {mode.description}
                  </Text>
                </View>
              </View>
            </TouchableOpacity>
          );
        })}
      </Animated.View>
    </ScreenContainer>
  );
}

export default GameModeSelectionScreen;
