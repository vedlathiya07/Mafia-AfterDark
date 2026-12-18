/**
 * Mafia: After Dark - Create Room Screen
 * Clean editorial configuration layout without nested card clutter.
 */

import React, { useState, useEffect, useRef } from 'react';
import { View, Keyboard, TouchableOpacity } from 'react-native';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
} from 'react-native-reanimated';
import { useNavigation } from '@react-navigation/native';
import {
  Text,
  Input,
  Button,
  Icon,
  Dropdown,
  Switch,
  ScreenContainer,
  QuantitySelector,
} from '../components/primitives';
import { Theme, Easings } from '../theme';
import { socketService, formatConnectionError, ConnectionState } from '../services/socketService';
import { useProfileStore } from '../store/profileStore';
import {
  RoomSettings,
  GameMode,
  SpectatorLevel,
  MODE_CONFIG_REGISTRY,
  getModeConfig,
  clampPlayerCountForMode,
} from '@mafia-after-dark/shared';

const GAME_MODES: { value: GameMode; label: string; description: string }[] = (
  Object.values(MODE_CONFIG_REGISTRY)
).map((m) => ({
  value: m.id,
  label: m.label,
  description: `${m.minPlayers}–${m.maxPlayers} players • ${m.description}`,
}));

const ROLE_REVEAL_OPTIONS: { value: 'all' | 'faction' | 'none'; label: string; description: string }[] = [
  { value: 'faction', label: 'Faction Only', description: 'Reveal whether eliminated players were Town, Mafia, or Neutral' },
  { value: 'all', label: 'Full Role', description: 'Reveal exact role on elimination' },
  { value: 'none', label: 'Hidden', description: 'Keep eliminated players’ identities secret' },
];

const SPECTATOR_OPTIONS: { value: SpectatorLevel; label: string; description: string }[] = [
  { value: 'limited', label: 'Limited', description: 'Spectators follow public phases without hidden night info' },
  { value: 'full', label: 'Full Observer', description: 'Spectators can view all roles and night activity' },
  { value: 'none', label: 'Disabled', description: 'Eliminated players cannot observe private channels' },
];

const DURATION_OPTIONS = [
  { value: 30, label: '30 seconds' },
  { value: 45, label: '45 seconds' },
  { value: 60, label: '60 seconds' },
  { value: 90, label: '90 seconds' },
  { value: 120, label: '2 minutes' },
  { value: 180, label: '3 minutes' },
];

export function CreateRoomScreen(): React.ReactElement {
  const navigation = useNavigation();
  const [roomName, setRoomName] = useState('');
  const [gameMode, setGameMode] = useState<GameMode>('classic');
  const [playerCount, setPlayerCount] = useState(7);
  const [nightDuration, setNightDuration] = useState(60);
  const [discussionDuration, setDiscussionDuration] = useState(120);
  const [votingDuration, setVotingDuration] = useState(60);
  const [roleReveal, setRoleReveal] = useState<'all' | 'faction' | 'none'>('faction');
  const [spectatorLevel, setSpectatorLevel] = useState<SpectatorLevel>('limited');
  const [randomEvents, setRandomEvents] = useState(false);
  const [secretMissions, setSecretMissions] = useState(false);
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [creating, setCreating] = useState(false);
  const [connectionHint, setConnectionHint] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const isSubmittingRef = useRef(false);
  const hasCustomTimersRef = useRef(false);

  const activeModeConfig = getModeConfig(gameMode);

  const handleModeChange = (nextMode: GameMode) => {
    const cfg = getModeConfig(nextMode);
    setGameMode(nextMode);
    setPlayerCount((prev) => clampPlayerCountForMode(nextMode, prev));
    if (!hasCustomTimersRef.current) {
      setNightDuration(cfg.defaultDurations.night);
      setDiscussionDuration(cfg.defaultDurations.discussion);
      setVotingDuration(cfg.defaultDurations.voting);
    }
    if (!cfg.allowSecretMissions) {
      setSecretMissions(false);
    }
  };

  const formOpacity = useSharedValue(0);
  const formTranslateY = useSharedValue(16);

  const animatedStyle = useAnimatedStyle(() => ({
    opacity: formOpacity.value,
    transform: [{ translateY: formTranslateY.value }],
  }));

  useEffect(() => {
    formOpacity.value = withTiming(1, { duration: 350, easing: Easings.smoothOut });
    formTranslateY.value = withSpring(0, { damping: 20, stiffness: 180 });

    const unsubCreated = socketService.on('room:created', ({ room }) => {
      isSubmittingRef.current = false;
      setCreating(false);
      setErrorMessage(null);
      navigation.navigate('Lobby', { roomCode: room.code });
    });

    const unsubError = socketService.on('room:error', (payload) => {
      isSubmittingRef.current = false;
      setCreating(false);
      setErrorMessage(payload?.message || 'Unable to create room. Please try again.');
    });

    const unsubConnState = socketService.on('connection_state', (state: ConnectionState, msg?: string) => {
      if (state === 'waking-up' || state === 'connecting') {
        setConnectionHint(msg || 'Connecting to multiplayer server...');
      } else {
        setConnectionHint(null);
      }
    });

    return () => {
      unsubCreated();
      unsubError();
      unsubConnState();
    };
  }, [navigation, formOpacity, formTranslateY]);

  const handleCreate = async () => {
    if (isSubmittingRef.current || creating) return;
    Keyboard.dismiss();
    isSubmittingRef.current = true;
    setCreating(true);
    setErrorMessage(null);

    const settings: Partial<RoomSettings> = {
      gameMode,
      playerCount,
      maxPlayers: playerCount,
      nightDuration,
      discussionDuration,
      votingDuration,
      revoteDuration: 30,
      roleReveal,
      spectatorLevel,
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
      const trimmedRoom = roomName.trim();
      const nickname =
        profile?.nickname?.trim() || `Host_${Math.random().toString(36).slice(2, 6)}`;
      socketService.createRoom(
        {
          ...settings,
          ...(trimmedRoom ? { roomName: trimmedRoom } : {}),
        } as Partial<RoomSettings>,
        nickname,
        profile?.avatar
      );
    } catch (error) {
      isSubmittingRef.current = false;
      setCreating(false);
      setConnectionHint(null);
      const connState = socketService.getConnectionState();
      setErrorMessage(
        error instanceof Error
          ? error.message
          : formatConnectionError(connState)
      );
    }
  };

  const selectedModeMeta = GAME_MODES.find((m) => m.value === gameMode);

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
            style={{
              width: 44,
              height: 44,
              alignItems: 'center',
              justifyContent: 'center',
              marginRight: Theme.spacing.sm,
            }}
            accessibilityLabel="Back"
          >
            <Icon name="arrow-left" size={22} color="textPrimary" />
          </TouchableOpacity>
          <View style={{ flex: 1 }}>
            <Text variant="screenTitleSmall" color="textPrimary">
              Create Room
            </Text>
            <Text variant="bodySmall" color="textSecondary">
              Configure your gathering before inviting players
            </Text>
          </View>
        </View>
      }
      footer={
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
          <View
            style={{
              flexDirection: 'row',
              justifyContent: 'space-between',
              marginBottom: Theme.spacing.sm,
            }}
          >
            <Text variant="bodySmall" color="textSecondary">
              {selectedModeMeta?.label} • {playerCount} players
            </Text>
            <Text variant="bodySmall" color="brandPrimary">
              {nightDuration}s / {discussionDuration}s / {votingDuration}s
            </Text>
          </View>
          <Button
            variant="primary"
            size="lg"
            fullWidth
            label={creating ? 'Creating Room...' : 'Create Room'}
            loading={creating}
            onPress={handleCreate}
            disabled={creating}
            testID="create-room-submit"
          />
        </View>
      }
    >
      <Animated.View style={[animatedStyle, { gap: Theme.spacing.lg }]}>
        {connectionHint && creating ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              padding: Theme.spacing.md,
              borderRadius: Theme.borderRadius.md,
              backgroundColor: Theme.semanticColors.brandPrimary + '1A',
              borderWidth: Theme.borderWidth.hairline,
              borderColor: Theme.semanticColors.brandPrimary,
              gap: Theme.spacing.sm,
            }}
          >
            <Icon name="clock-outline" size={18} color="brandPrimary" />
            <Text variant="bodySmall" style={{ flex: 1, color: Theme.semanticColors.textPrimary }}>
              {connectionHint}
            </Text>
          </View>
        ) : null}

        {errorMessage ? (
          <View
            style={{
              padding: Theme.spacing.md,
              borderRadius: Theme.borderRadius.md,
              backgroundColor: Theme.semanticColors.status.error + '1F',
              borderWidth: Theme.borderWidth.thin,
              borderColor: Theme.semanticColors.status.error,
              gap: Theme.spacing.sm,
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
              <Icon name="alert-circle" size={18} color={Theme.semanticColors.status.error} />
              <Text variant="bodySmall" style={{ flex: 1, color: Theme.semanticColors.textPrimary }}>
                {errorMessage}
              </Text>
            </View>
            <View style={{ flexDirection: 'row', gap: Theme.spacing.sm, justifyContent: 'flex-end' }}>
              <Button
                variant="secondary"
                size="sm"
                label="Connection Settings"
                onPress={() => navigation.navigate('Settings')}
              />
              <Button
                variant="primary"
                size="sm"
                label="Retry"
                onPress={handleCreate}
              />
            </View>
          </View>
        ) : null}

        {/* Room Identity */}
        <View
          style={{
            paddingBottom: Theme.spacing.lg,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <Input
            label="Room Name (Optional)"
            placeholder="Midnight Parlour"
            value={roomName}
            onChangeText={setRoomName}
            maxLength={32}
            testID="create-room-name-input"
          />
        </View>

        {/* Core Match Configuration */}
        <View
          style={{
            gap: Theme.spacing.lg,
            paddingBottom: Theme.spacing.lg,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <Dropdown
            label="Game Mode"
            value={gameMode}
            options={GAME_MODES}
            onValueChange={(val) => {
              if (val) handleModeChange(val);
            }}
            helperText={selectedModeMeta?.description}
            testID="create-room-mode-dropdown"
          />

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: Theme.spacing.xs,
            }}
          >
            <View style={{ flex: 1, marginRight: Theme.spacing.md }}>
              <Text variant="label" color="textPrimary">
                Maximum Players
              </Text>
              <Text variant="bodyXSmall" color="textMuted" style={{ marginTop: 2 }}>
                Supports {activeModeConfig.minPlayers} to {activeModeConfig.maxPlayers} players
              </Text>
            </View>
            <QuantitySelector
              value={playerCount}
              min={activeModeConfig.minPlayers}
              max={activeModeConfig.maxPlayers}
              onChange={setPlayerCount}
              testID="create-room-player-stepper"
            />
          </View>
        </View>

        {/* Collapsible Advanced Settings */}
        <View>
          <TouchableOpacity
            onPress={() => setShowAdvanced((prev) => !prev)}
            activeOpacity={0.7}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingVertical: Theme.spacing.sm,
              minHeight: 48,
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded: showAdvanced }}
            testID="create-room-advanced-toggle"
          >
            <View>
              <Text variant="sectionHeadingSmall" color="textPrimary">
                Advanced Rules & Timers
              </Text>
              <Text variant="bodyXSmall" color="textMuted">
                Phase durations, role reveal, spectators & twists
              </Text>
            </View>
            <Icon
              name={showAdvanced ? 'chevron-up' : 'chevron-down'}
              size={20}
              color="textSecondary"
            />
          </TouchableOpacity>

          {showAdvanced ? (
            <View style={{ gap: Theme.spacing.md, paddingTop: Theme.spacing.md }}>
              <Dropdown
                label="Night Phase Duration"
                value={nightDuration}
                options={DURATION_OPTIONS}
                onValueChange={(val) => {
                  if (val !== null) {
                    hasCustomTimersRef.current = true;
                    setNightDuration(val);
                  }
                }}
                testID="create-room-night-duration"
              />

              <Dropdown
                label="Discussion Duration"
                value={discussionDuration}
                options={DURATION_OPTIONS}
                onValueChange={(val) => {
                  if (val !== null) {
                    hasCustomTimersRef.current = true;
                    setDiscussionDuration(val);
                  }
                }}
                testID="create-room-discussion-duration"
              />

              <Dropdown
                label="Voting Duration"
                value={votingDuration}
                options={DURATION_OPTIONS}
                onValueChange={(val) => {
                  if (val !== null) {
                    hasCustomTimersRef.current = true;
                    setVotingDuration(val);
                  }
                }}
                testID="create-room-voting-duration"
              />

              <Dropdown
                label="Elimination Role Reveal"
                value={roleReveal}
                options={ROLE_REVEAL_OPTIONS}
                onValueChange={(val) => {
                  if (val) setRoleReveal(val);
                }}
                testID="create-room-role-reveal"
              />

              <Dropdown
                label="Spectator Permissions"
                value={spectatorLevel}
                options={SPECTATOR_OPTIONS}
                onValueChange={(val) => {
                  if (val) setSpectatorLevel(val);
                }}
                testID="create-room-spectator-level"
              />

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: Theme.spacing.sm,
                  borderTopWidth: Theme.borderWidth.hairline,
                  borderTopColor: Theme.semanticColors.borderSubtle,
                }}
              >
                <View style={{ flex: 1, marginRight: Theme.spacing.md }}>
                  <Text variant="body" color="textPrimary">
                    Random Events
                  </Text>
                  <Text variant="bodyXSmall" color="textMuted">
                    City-wide twists that alter night or voting conditions
                  </Text>
                </View>
                <Switch
                  value={randomEvents}
                  onValueChange={setRandomEvents}
                  accessibilityLabel="Random Events"
                  testID="create-room-random-events-switch"
                />
              </View>

              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  justifyContent: 'space-between',
                  paddingVertical: Theme.spacing.sm,
                  borderTopWidth: Theme.borderWidth.hairline,
                  borderTopColor: Theme.semanticColors.borderSubtle,
                }}
              >
                <View style={{ flex: 1, marginRight: Theme.spacing.md }}>
                  <Text variant="body" color="textPrimary">
                    Secret Missions
                  </Text>
                  <Text variant="bodyXSmall" color="textMuted">
                    Optional secondary objectives assigned to players
                  </Text>
                </View>
                <Switch
                  value={secretMissions}
                  onValueChange={setSecretMissions}
                  accessibilityLabel="Secret Missions"
                  testID="create-room-secret-missions-switch"
                />
              </View>
            </View>
          ) : null}
        </View>
      </Animated.View>
    </ScreenContainer>
  );
}

export default CreateRoomScreen;
