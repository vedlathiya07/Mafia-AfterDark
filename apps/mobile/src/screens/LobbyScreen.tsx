/**
 * Mafia: After Dark - Lobby Screen
 * The gathering place before the game begins
 */

import React, { useEffect, useRef, useState } from 'react';
import { View, FlatList, Keyboard, TouchableOpacity, ImageSourcePropType, Share, Alert, Modal } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  Easing,
  interpolate,
} from 'react-native-reanimated';
import { Box, Text, Button, Icon, Avatar, PlayerRow, PhaseIndicator, Dropdown } from '../components';
import { Theme, AnimationPresets, Easings } from '../theme';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { useNavigation, useRoute } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { socketService } from '../services/socketService';
import { voiceService } from '../services/voiceService';
import { Room, RoomPlayer, GameMode, GamePhase } from '@mafia-after-dark/shared';
import { RootStackParamList } from '../navigation/types';
import { RouteProp } from '@react-navigation/native';

type RouteParams = RouteProp<RootStackParamList, 'Lobby'>;

export function LobbyScreen(): React.ReactElement {
  const navigation = useNavigation();
  const route = useRoute<RouteParams>();
  const insets = useSafeAreaInsets();
  const { profile } = useProfileStore();
  const {
    currentRoom,
    currentPhase,
    myPlayerId,
    isHost,
    microphoneMuted,
    setMicrophoneMuted,
    toggleReady,
    startGame,
    leaveRoom,
  } = useGameStore();

  const [showSettings, setShowSettings] = useState(false);
  const [settingsExpanded, setSettingsExpanded] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);

  const lobbyOpacity = useSharedValue(0);
  const playersOpacity = useSharedValue(0);
  const headerTranslateY = useSharedValue(-30);

  const animatedLobbyStyle = useAnimatedStyle(() => ({
    opacity: lobbyOpacity.value,
  }));

  const animatedHeaderStyle = useAnimatedStyle(() => ({
    transform: [{ translateY: headerTranslateY.value }],
    opacity: lobbyOpacity.value,
  }));

  const animatedPlayersStyle = useAnimatedStyle(() => ({
    opacity: playersOpacity.value,
    transform: [{ translateY: interpolate(playersOpacity.value, [0, 1], [30, 0]) }],
  }));

  useEffect(() => {
    lobbyOpacity.value = withTiming(1, { duration: 500, easing: Easings.smoothOut });
    headerTranslateY.value = withSpring(0, { damping: 18, stiffness: 150 });
    playersOpacity.value = withDelay(200, withTiming(1, { duration: 600, easing: Easings.smoothOut }));

    // Join voice chat automatically
    if (currentRoom) {
      voiceService.joinVoiceRoom(currentRoom.id);
    }

    // Set up socket listeners for lobby updates
    const unsubscribers = [
      socketService.on('room:player-joined', (data) => {
        // Handled by game store
      }),
      socketService.on('room:player-left', (data) => {
        // Handled by game store
      }),
      socketService.on('room:player-updated', (data) => {
        // Handled by game store
      }),
      socketService.on('game:phase-changed', (data: { phase: GamePhase; round: number; phaseEndsAt: number }) => {
        if (data.phase !== 'lobby') {
          navigation.navigate('Gameplay');
        }
      }),
    ];

    return () => {
      voiceService.leaveVoiceRoom();
      unsubscribers.forEach(unsub => unsub());
    };
  }, []);

  const roomCode = route.params.roomCode;
  const room = currentRoom;
  const players = room ? Array.from(room.players.values()) : [];
  const alivePlayers = players.filter(p => p.alive);
  const isMyTurn = myPlayerId && room?.hostId === myPlayerId;

  const handleCopyCode = () => {
    Share.share({
      message: roomCode,
      title: 'Mafia: After Dark Room Code',
    }).catch(() => {
      Alert.alert('Room Code', `Share code: ${roomCode}`);
    });
  };

  const handleShare = () => {
    const deepLink = `mafiaafterdark://join/${roomCode}`;
    Share.share({
      message: `Join my Mafia: After Dark room (${roomCode}): ${deepLink}`,
      title: 'Join Mafia: After Dark',
    }).catch(() => {});
  };

  const handleLeave = () => {
    leaveRoom();
    navigation.goBack();
  };

  const handleStartGame = () => {
    if (!isHost) return;
    startGame();
  };

  const handleToggleReady = () => {
    toggleReady();
  };

  const handleMicToggle = () => {
    setMicrophoneMuted(!microphoneMuted);
    voiceService.setMuted(!microphoneMuted);
  };

  const handleSettingsToggle = () => {
    setSettingsExpanded(!settingsExpanded);
  };

  const renderPlayer = ({ item }: { item: RoomPlayer }) => (
    <PlayerRow
      playerId={item.id}
      name={item.nickname}
      avatar={item.avatar as ImageSourcePropType | undefined}
      initials={item.initials}
      status={item.isHost ? 'host' : item.isReady ? 'ready' : 'not-ready'}
      variant="lobby"
      showMic={false}
      showReady={true}
      ready={item.isReady}
      onReadyToggle={item.id === myPlayerId ? handleToggleReady : undefined}
      testID={`player-${item.id}`}
    />
  );

  if (!room) {
    return (
      <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background, justifyContent: 'center', alignItems: 'center' }}>
        <Text variant="body" style={{ color: Theme.semanticColors.textMuted }}>Loading lobby...</Text>
      </View>
    );
  }

  return (
    <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      <Animated.View style={[animatedLobbyStyle, { flex: 1 }]}>
        {/* Header */}
        <Animated.View style={animatedHeaderStyle}>
          <Box style={{ paddingHorizontal: Theme.spacing.lg, paddingVertical: Theme.spacing.lg, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md }}>
              <TouchableOpacity onPress={handleLeave}>
                <Box w={44} h={44} rounded="round" bg="surfaceElevated" align="center" justify="center">
                  <Icon name="exit-to-app" size="lg" color="textPrimary" />
                </Box>
              </TouchableOpacity>
              <Box>
                <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
                  <Text variant="screenTitle" style={{ color: Theme.semanticColors.textPrimary }}>
                    Lobby
                  </Text>
                  <Box
                    style={{
                      flexDirection: 'row',
                      alignItems: 'center',
                      gap: 4,
                      paddingHorizontal: Theme.spacing.xs,
                      paddingVertical: 2,
                      backgroundColor: Theme.semanticColors.brandPrimary + '20',
                      borderRadius: Theme.borderRadius.xs,
                    }}
                  >
                    <Icon name="code-braces" size="xs" color="brandPrimary" />
                    <Text variant="labelXSmall" style={{ color: Theme.semanticColors.brandPrimary, fontFamily: Theme.fontFamilies.monoMedium }}>
                      {roomCode}
                    </Text>
                  </Box>
                </Box>
                <Text variant="labelSmall" style={{ color: Theme.semanticColors.textMuted }}>
                  {alivePlayers.length}/{room.settings.maxPlayers} players
                </Text>
              </Box>
            </Box>

            <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.sm }}>
              <Button
                variant="outline"
                size="sm"
                icon={<Icon name="qr-code" size="sm" color="brandPrimary" />}
                label="QR"
                onPress={() => setShowQrModal(true)}
              />
              <Button
                variant="outline"
                size="sm"
                icon={<Icon name="content-copy" size="sm" color="brandPrimary" />}
                label="Copy"
                onPress={handleCopyCode}
              />
              <Button
                variant="outline"
                size="sm"
                icon={<Icon name="share-variant" size="sm" color="brandPrimary" />}
                label="Share"
                onPress={handleShare}
              />
              <TouchableOpacity onPress={handleSettingsToggle}>
                <Box w={44} h={44} rounded="round" bg="surfaceElevated" align="center" justify="center">
                  <Animated.View
                    style={{
                      transform: [{ rotate: settingsExpanded ? '180deg' : '0deg' }],
                    }}
                  >
                    <Icon name="cog" size="lg" color="textPrimary" />
                  </Animated.View>
                </Box>
              </TouchableOpacity>
            </Box>
          </Box>
        </Animated.View>

        {/* Room settings panel */}
        {settingsExpanded && (
          <Animated.View
            style={[
              {
                height: 280,
              },
            ]}
          >
            <Box style={{ paddingHorizontal: Theme.spacing.lg, paddingVertical: Theme.spacing.md, backgroundColor: Theme.semanticColors.surface, borderBottomWidth: Theme.borderWidth.hairline, borderBottomColor: Theme.semanticColors.borderDefault }}>
              <Text variant="sectionHeading" style={{ marginBottom: Theme.spacing.lg, color: Theme.semanticColors.textPrimary }}>
                Room Settings
              </Text>
              <Box style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.md }}>
                <SettingItem label="Mode" value={GAME_MODE_LABELS[room.settings.gameMode] || room.settings.gameMode} />
                <SettingItem label="Night" value={`${room.settings.nightDuration}s`} />
                <SettingItem label="Discussion" value={`${room.settings.discussionDuration}s`} />
                <SettingItem label="Voting" value={`${room.settings.votingDuration}s`} />
                <SettingItem label="Reveal" value={room.settings.roleReveal} />
                <SettingItem label="Spectators" value={room.settings.spectatorLevel} />
              </Box>
              {room.settings.randomEvents && <Badge label="Random Events" color="brandPrimary" />}
              {room.settings.secretMissions && <Badge label="Secret Missions" color="faction-neutral-primary" />}
            </Box>
          </Animated.View>
        )}

        {/* Player list */}
        <Animated.View style={[animatedPlayersStyle, { flex: 1 }]}>
          <FlatList
            data={players}
            renderItem={renderPlayer}
            keyExtractor={item => item.id}
            contentContainerStyle={{ paddingHorizontal: Theme.spacing.lg, paddingVertical: Theme.spacing.md, gap: Theme.spacing.sm }}
            showsVerticalScrollIndicator={false}
            ListEmptyComponent={
              <Box align="center" style={{ paddingVertical: Theme.spacing.xxl }}>
                <Icon name="account-group" size="xxl" color="textMuted" />
                <Text variant="body" style={{ color: Theme.semanticColors.textMuted, marginTop: Theme.spacing.md, textAlign: 'center' }}>
                  Waiting for players...
                </Text>
              </Box>
            }
          />
        </Animated.View>

        {/* Bottom actions */}
        <Box style={{ paddingHorizontal: Theme.spacing.lg, paddingVertical: Theme.spacing.lg, borderTopWidth: Theme.borderWidth.hairline, borderTopColor: Theme.semanticColors.borderDefault }}>
          <Box style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: Theme.spacing.md }}>
            {/* Microphone button */}
            <Button
              variant={microphoneMuted ? 'ghost' : 'primary'}
              size="lg"
              icon={<Icon name={microphoneMuted ? 'microphone-off' : 'microphone'} size="lg" color={microphoneMuted ? 'textTertiary' : 'textInverse'} />}
              onPress={handleMicToggle}
              accessibilityLabel={microphoneMuted ? 'Unmute microphone' : 'Mute microphone'}
            />

            {/* Ready/Start button */}
            {isHost ? (
              <Button
                variant="primary"
                size="xl"
                fullWidth
                label={alivePlayers.length < 5 ? `Need ${5 - alivePlayers.length} more` : 'Start Game'}
                onPress={handleStartGame}
                disabled={alivePlayers.length < 5}
                loading={currentPhase !== 'lobby'}
              />
            ) : (
              <Button
                variant="primary"
                size="xl"
                fullWidth
                label={room.players.get(myPlayerId!)?.isReady ? 'Ready' : 'Not Ready'}
                icon={<Icon name={room.players.get(myPlayerId!)?.isReady ? 'check' : 'clock-outline'} size="lg" color="textInverse" />}
                onPress={handleToggleReady}
              />
            )}
          </Box>

          {/* Host actions */}
          {isHost && (
            <Box style={{ flexDirection: 'row', gap: Theme.spacing.md, justifyContent: 'center' }}>
              <Button variant="secondary" size="sm" label="Game Mode" onPress={() => navigation.navigate('GameModeSelection', { roomCode, isHost: true })} />
              <Button variant="secondary" size="sm" label="Roles" onPress={() => navigation.navigate('RoleConfiguration', { roomCode })} />
            </Box>
          )}
        </Box>
      </Animated.View>

      {/* QR Code Invite Modal */}
      <Modal
        visible={showQrModal}
        transparent
        animationType="fade"
        onRequestClose={() => setShowQrModal(false)}
      >
        <View style={{ flex: 1, backgroundColor: 'rgba(13, 14, 17, 0.88)', alignItems: 'center', justifyContent: 'center', padding: Theme.spacing.xl }}>
          <Box style={{ width: '100%', maxWidth: 320, backgroundColor: Theme.semanticColors.surface, borderRadius: Theme.borderRadius.xl, borderWidth: Theme.borderWidth.thin, borderColor: Theme.semanticColors.borderDefault, padding: Theme.spacing.xl, alignItems: 'center', gap: Theme.spacing.lg }}>
            <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
              Room {roomCode}
            </Text>
            <Box style={{ padding: Theme.spacing.md, backgroundColor: Theme.colors.ivory, borderRadius: Theme.borderRadius.md }}>
              <QRCode
                value={`mafiaafterdark://join/${roomCode}`}
                size={180}
                color={Theme.colors.obsidian}
                backgroundColor={Theme.colors.ivory}
              />
            </Box>
            <Text variant="labelSmall" style={{ color: Theme.semanticColors.textTertiary, textAlign: 'center' }}>
              Scan to join this table directly
            </Text>
            <Button variant="secondary" size="md" fullWidth label="Close" onPress={() => setShowQrModal(false)} />
          </Box>
        </View>
      </Modal>
    </View>
  );
}

const GAME_MODE_LABELS: Record<string, string> = {
  classic: 'Classic',
  quick: 'Quick',
  mystery: 'Mystery',
  advanced: 'Advanced',
  chaos: 'Chaos',
  custom: 'Custom',
};

function SettingItem({ label, value }: { label: string; value: string }) {
  return (
    <Box style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.xs, paddingHorizontal: Theme.spacing.md, paddingVertical: Theme.spacing.xs, backgroundColor: Theme.semanticColors.surfaceOverlay, borderRadius: Theme.borderRadius.md }}>
      <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textMuted, textTransform: 'uppercase' }}>
        {label}
      </Text>
      <Text variant="bodySmall" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '500' }}>
        {value}
      </Text>
    </Box>
  );
}

function Badge({ label, color }: { label: string; color: string }) {
  const colorValue = (Theme.semanticColors as any)[color] || color;
  return (
    <Box
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: Theme.spacing.xs,
        paddingHorizontal: Theme.spacing.md,
        paddingVertical: Theme.spacing.xs,
        backgroundColor: colorValue + '20',
        borderRadius: Theme.borderRadius.md,
        borderWidth: Theme.borderWidth.thin,
        borderColor: colorValue,
      }}
    >
      <Text variant="labelXSmall" style={{ color: colorValue, fontWeight: '600' }}>
        {label}
      </Text>
    </Box>
  );
}