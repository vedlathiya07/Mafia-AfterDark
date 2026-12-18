/**
 * Mafia: After Dark - Create Room Screen
 * Fast and straightforward room creation
 */

import React, { useState, useEffect } from 'react';
import { View, ScrollView, Keyboard, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  Easing,
} from 'react-native-reanimated';
import { Box, Text, Input, Button, Icon, Dropdown, Switch, Card } from '../components/primitives';
import { Theme, AnimationPresets, Easings } from '../theme';
import { useNavigation, useRoute } from '@react-navigation/native';
import { socketService } from '../services/socketService';
import { useProfileStore } from '../store/profileStore';
import { RoomSettings, GameMode } from '@mafia-after-dark/shared';

const GAME_MODES: { value: GameMode; label: string; description: string; complexity: string }[] = [
  { value: 'classic', label: 'Classic Mafia', description: 'Balanced standard game with all roles', complexity: 'Standard' },
  { value: 'quick', label: 'Quick Match', description: 'Fast-paced 5-7 player game', complexity: 'Simple' },
  { value: 'mystery', label: 'Mystery Mode', description: 'Roles hidden until revealed', complexity: 'Moderate' },
  { value: 'advanced', label: 'Advanced Mode', description: 'Full role set with complex interactions', complexity: 'Complex' },
  { value: 'chaos', label: 'Chaos Mode', description: 'Maximum roles, unpredictable gameplay', complexity: 'Chaotic' },
  { value: 'custom', label: 'Custom Mode', description: 'Build your own role configuration', complexity: 'Custom' },
];

const PLAYER_COUNTS = [5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15];

export function CreateRoomScreen(): React.ReactElement {
  const navigation = useNavigation();
  const [roomName, setRoomName] = useState('');
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [playerCount, setPlayerCount] = useState(7);
  const [nightDuration, setNightDuration] = useState(60);
  const [discussionDuration, setDiscussionDuration] = useState(120);
  const [votingDuration, setVotingDuration] = useState(60);
  const [randomEvents, setRandomEvents] = useState(false);
  const [secretMissions, setSecretMissions] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [creating, setCreating] = useState(false);

  const formOpacity = useSharedValue(0);
  const formTranslateY = useSharedValue(30);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: formTranslateY.value }],
  }));

  useEffect(() => {
    formOpacity.value = withTiming(1, { duration: 600, easing: Easings.smoothOut });
    formTranslateY.value = withSpring(0, { damping: 18, stiffness: 150 });

    const unsubCreated = socketService.on('room:created', ({ room }) => {
      setCreating(false);
      navigation.navigate('Lobby', { roomCode: room.code });
    });

    const unsubError = socketService.on('room:error', () => {
      setCreating(false);
    });

    return () => {
      unsubCreated();
      unsubError();
    };
  }, [navigation]);

  const handleCreate = async () => {
    Keyboard.dismiss();
    setCreating(true);

    const settings: Partial<RoomSettings> = {
      gameMode,
      playerCount,
      maxPlayers: playerCount,
      nightDuration,
      discussionDuration,
      votingDuration,
      revoteDuration: 30,
      roleReveal: 'faction',
      spectatorLevel: 'limited',
      voicePermissions: {
        lobby: 'public',
        roleReveal: 'restricted',
        night: 'mafia-only',
        morning: 'moderator',
        discussion: 'living-public',
        voting: 'configured',
        spectator: 'separate',
        results: 'public',
      },
      customRoles: {},
      randomEvents,
      secretMissions,
    };

    try {
      await socketService.connect();
      const profile = useProfileStore.getState().profile;
      const nickname = profile?.nickname || `Host_${Math.random().toString(36).slice(2, 6)}`;
      socketService.createRoom(settings, nickname, profile?.avatar);
    } catch (error) {
      console.error('Failed to create room:', error);
      setCreating(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
      <Box style={{ flex: 1, paddingHorizontal: Theme.spacing.xl, paddingVertical: Theme.spacing.xl }}>
        {/* Header */}
        <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Theme.spacing.xl }}>
          <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md }}>
            <TouchableOpacity onPress={() => navigation.goBack()}>
              <Box w={44} h={44} rounded="round" bg="surfaceElevated" align="center" justify="center">
                <Icon name="chevron-left" size="lg" color="textPrimary" />
              </Box>
            </TouchableOpacity>
            <Box>
              <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
                Create Room
              </Text>
              <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                Set up your game
              </Text>
            </Box>
          </Box>
        </Box>

        <Animated.View style={animatedStyle}>
          <ScrollView
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ gap: Theme.spacing.xl }}
            keyboardShouldPersistTaps="handled"
          >
            {/* Room name */}
            <Card variant="elevated" style={{ padding: Theme.spacing.lg }}>
              <Text variant="sectionHeading" style={{ marginBottom: Theme.spacing.lg, color: Theme.semanticColors.textPrimary }}>
                Room Identity
              </Text>
              <Input
                label="Room Name (Optional)"
                placeholder="Midnight Meeting"
                value={roomName}
                onChangeText={setRoomName}
                maxLength={30}
              />
            </Card>

            {/* Game mode selection */}
            <Card variant="elevated" style={{ padding: Theme.spacing.lg }}>
              <Text variant="sectionHeading" style={{ marginBottom: Theme.spacing.lg, color: Theme.semanticColors.textPrimary }}>
                Game Mode
              </Text>
              <Dropdown<GameMode>
                value={gameMode}
                options={GAME_MODES.map(m => ({
                  value: m.value,
                  label: m.label,
                  description: `${m.description} • ${m.complexity}`,
                }))}
                onValueChange={(value) => value !== null && setGameMode(value)}
                placeholder="Select game mode"
              />
              {GAME_MODES.find(m => m.value === gameMode) && (
                <Box style={{ marginTop: Theme.spacing.md, padding: Theme.spacing.md, backgroundColor: Theme.semanticColors.surfaceOverlay, borderRadius: Theme.borderRadius.md }}>
                  <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary }}>
                    {GAME_MODES.find(m => m.value === gameMode)!.description}
                  </Text>
                </Box>
              )}
            </Card>

            {/* Player count */}
            <Card variant="elevated" style={{ padding: Theme.spacing.lg }}>
              <Text variant="sectionHeading" style={{ marginBottom: Theme.spacing.lg, color: Theme.semanticColors.textPrimary }}>
                Players
              </Text>
              <Dropdown<number>
                value={playerCount}
                options={PLAYER_COUNTS.map(p => ({ value: p, label: `${p} players` }))}
                onValueChange={(value) => value !== null && setPlayerCount(value)}
                placeholder="Select player count"
              />
            </Card>

            {/* Advanced settings toggle */}
            <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
              <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
                Advanced Settings
              </Text>
              <Button
                variant="ghost"
                size="sm"
                label={showAdvanced ? 'Hide' : 'Show'}
                icon={<Icon name={showAdvanced ? 'chevron-up' : 'chevron-down'} size="sm" color="brandPrimary" />}
                onPress={() => setShowAdvanced(!showAdvanced)}
              />
            </Box>

            {showAdvanced && (
              <Card variant="outlined" style={{ padding: Theme.spacing.lg }}>
                <Box style={{ gap: Theme.spacing.lg }}>
                  <Input
                    label="Night Duration (seconds)"
                    placeholder="60"
                    value={nightDuration.toString()}
                    onChangeText={v => setNightDuration(Math.max(15, Math.min(300, parseInt(v) || 60)))}
                    keyboardType="numeric"
                  />
                  <Input
                    label="Discussion Duration (seconds)"
                    placeholder="120"
                    value={discussionDuration.toString()}
                    onChangeText={v => setDiscussionDuration(Math.max(30, Math.min(600, parseInt(v) || 120)))}
                    keyboardType="numeric"
                  />
                  <Input
                    label="Voting Duration (seconds)"
                    placeholder="60"
                    value={votingDuration.toString()}
                    onChangeText={v => setVotingDuration(Math.max(15, Math.min(180, parseInt(v) || 60)))}
                    keyboardType="numeric"
                  />

                  <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: Theme.spacing.sm }}>
                    <Box>
                      <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>Random Events</Text>
                      <Text variant="bodySmall" style={{ color: Theme.semanticColors.textMuted }}>Unexpected twists during gameplay</Text>
                    </Box>
                    <Switch value={randomEvents} onValueChange={setRandomEvents} />
                  </Box>

                  <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: Theme.spacing.sm }}>
                    <Box>
                      <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>Secret Missions</Text>
                      <Text variant="bodySmall" style={{ color: Theme.semanticColors.textMuted }}>Hidden personal objectives</Text>
                    </Box>
                    <Switch value={secretMissions} onValueChange={setSecretMissions} />
                  </Box>
                </Box>
              </Card>
            )}

            {/* Create button */}
            <Button
              variant="primary"
              size="xl"
              fullWidth
              label="Create Room"
              loading={creating}
              onPress={handleCreate}
              disabled={creating}
            />
          </ScrollView>
        </Animated.View>
      </Box>
    </View>
  );
}