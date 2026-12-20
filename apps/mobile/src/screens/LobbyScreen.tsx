/**
 * Mafia: After Dark - Lobby Screen
 * Immersive midnight gathering room with adaptive roster, invitation panel,
 * integrated match setup, and server-authoritative start eligibility.
 */

import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  View,
  FlatList,
  TouchableOpacity,
  Share,
  Modal,
  Pressable,
  useWindowDimensions,
} from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import Animated, {
  FadeInDown,
  FadeOutUp,
  Layout,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation, useRoute, RouteProp } from '@react-navigation/native';
import {
  Text,
  Button,
  Icon,
  Avatar,
  PlayerRow,
  ScreenContainer,
  IconName,
} from '../components/primitives';
import { NoirScene, AtmosphericVfx } from '../artwork';
import { Theme } from '../theme';
import { useGameStore } from '../store/gameStore';
import { socketService } from '../services/socketService';
import { voiceService } from '../services/voiceService';
import { audioService, SOUND_KEYS } from '../services/audioService';
import { RoomPlayer, getModeConfig } from '@mafia-after-dark/shared';
import { RootStackParamList } from '../navigation/types';

type RouteParams = RouteProp<RootStackParamList, 'Lobby'>;

export function LobbyScreen(): React.ReactElement {
  const navigation = useNavigation();
  const route = useRoute<RouteParams>();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const { roomCode } = route.params;

  const {
    currentRoom,
    currentPhase,
    myPlayerId,
    isHost,
    microphoneMuted,
    microphoneConnected,
    speakingPlayers,
    setMicrophoneMuted,
    leaveRoom: leaveGameStore,
  } = useGameStore();

  const [copiedCode, setCopiedCode] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [startingMatch, setStartingMatch] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const prevCountRef = useRef<number>(0);

  const playersList: RoomPlayer[] = useMemo(() => {
    if (!currentRoom?.players) return [];
    if (currentRoom.players instanceof Map) {
      return Array.from(currentRoom.players.values());
    }
    return Object.values(currentRoom.players as Record<string, RoomPlayer>);
  }, [currentRoom]);

  const myPlayer = playersList.find((p) => p.id === myPlayerId);
  const modeConfig = getModeConfig(currentRoom?.settings?.gameMode || 'classic');
  const maxPlayers = currentRoom?.settings?.maxPlayers || modeConfig.maxPlayers;
  const expectedPlayers = currentRoom?.settings?.playerCount || maxPlayers;
  const distributionMethod =
    currentRoom?.settings?.distributionMethod ||
    (currentRoom?.settings?.gameMode === 'custom' ? 'manual' : 'automatic');

  useEffect(() => {
    if (currentPhase !== 'lobby' && currentPhase !== 'rematch') {
      navigation.navigate('Gameplay');
    }
  }, [currentPhase, navigation]);

  useEffect(() => {
    if (prevCountRef.current > 0 && playersList.length > prevCountRef.current) {
      audioService.playSfx(SOUND_KEYS.PLAYER_JOIN).catch(() => {});
    } else if (prevCountRef.current > 0 && playersList.length < prevCountRef.current) {
      audioService.playSfx(SOUND_KEYS.PLAYER_LEAVE).catch(() => {});
    }
    prevCountRef.current = playersList.length;
  }, [playersList.length]);

  useEffect(() => {
    const unsubError = socketService.on('room:error', (err) => {
      setStartingMatch(false);
      setLobbyError(err?.message || 'Unable to start match.');
    });
    return () => {
      unsubError();
    };
  }, []);

  const readyCount = playersList.filter((p) => p.isReady || p.isHost).length;
  const connectedCount = playersList.filter((p) => p.isConnected !== false).length;

  const startBlockerMessage = useMemo(() => {
    if (connectedCount < modeConfig.minPlayers) {
      const needed = modeConfig.minPlayers - connectedCount;
      return `Waiting for ${needed} more ${needed === 1 ? 'player' : 'players'} (minimum ${modeConfig.minPlayers} for ${modeConfig.label})`;
    }
    const unready = playersList.filter((p) => !p.isHost && !p.isReady).length;
    if (unready > 0) {
      return `Waiting for ${unready} ${unready === 1 ? 'player' : 'players'} to ready up`;
    }
    if (distributionMethod === 'manual') {
      const customTotal = Object.values(currentRoom?.settings?.customRoles || {}).reduce(
        (sum, n) => sum + (n || 0),
        0
      );
      if (customTotal !== connectedCount) {
        return `Manual role setup (${customTotal}) must match connected players (${connectedCount})`;
      }
    }
    return null;
  }, [connectedCount, modeConfig, playersList, distributionMethod, currentRoom?.settings?.customRoles]);

  const canStart = isHost && startBlockerMessage === null && !startingMatch;

  const handleLeave = () => {
    socketService.leaveRoom();
    voiceService.leaveVoiceRoom();
    leaveGameStore();
    navigation.navigate('Home');
  };

  const handleCopyCode = () => {
    try {
      const Clipboard = require('react-native').Clipboard;
      Clipboard?.setString?.(roomCode);
    } catch {
      // Fallback share if Clipboard API unavailable
    }
    setCopiedCode(true);
    audioService.playSfx(SOUND_KEYS.COPY).catch(() => {});
    setTimeout(() => setCopiedCode(false), 2000);
  };

  const handleShareInvite = async () => {
    const inviteUrl = `https://mafia-after-dark.app/join/${roomCode}`;
    try {
      await Share.share({
        message: `Join my Mafia: After Dark table! Room code: ${roomCode}\n${inviteUrl}`,
      });
    } catch {
      // Cancelled
    }
  };

  const handleToggleReady = () => {
    audioService.playSfx(SOUND_KEYS.TOGGLE).catch(() => {});
    socketService.toggleReady();
  };

  const handleMicToggle = () => {
    const nextMuted = !microphoneMuted;
    setMicrophoneMuted(nextMuted);
    voiceService.setMuted(nextMuted);
    audioService.playSfx(SOUND_KEYS.TOGGLE).catch(() => {});
  };

  const handleStartMatch = () => {
    if (!canStart) return;
    setLobbyError(null);
    setStartingMatch(true);
    audioService.playSfx(SOUND_KEYS.PHASE_NIGHT).catch(() => {});
    socketService.startGame();
  };

  const useCompactList = maxPlayers > 8 || playersList.length > 8;
  const seatColumns = width < 360 ? 2 : 3;
  const openSeatsPreview = useCompactList
    ? 0
    : Math.max(0, Math.min(3, maxPlayers - playersList.length));

  if (!currentRoom) {
    return (
      <ScreenContainer>
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', gap: Theme.spacing.md }}>
          <Text variant="body" color="textSecondary">
            Entering the gathering room...
          </Text>
          <Button variant="secondary" size="md" label="Back to Home" onPress={() => navigation.navigate('Home')} />
        </View>
      </ScreenContainer>
    );
  }

  return (
    <ScreenContainer
      scroll={!useCompactList}
      horizontalPadding={0}
      header={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: Theme.spacing.lg,
            paddingVertical: Theme.spacing.sm,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <TouchableOpacity
            onPress={handleLeave}
            hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
            style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
            accessibilityLabel="Leave room"
          >
            <Icon name="exit-to-app" size={20} color="textPrimary" />
          </TouchableOpacity>

          <View style={{ flex: 1, alignItems: 'center', paddingHorizontal: Theme.spacing.sm }}>
            <Text variant="sectionHeadingSmall" color="textPrimary" numberOfLines={1}>
              {currentRoom.name || 'Secret Gathering'}
            </Text>
            <Text variant="labelXSmall" color="textMuted">
              {connectedCount} / {maxPlayers} seated • {microphoneConnected ? 'Voice ready' : 'Connecting voice'}
            </Text>
          </View>

          {isHost ? (
            <TouchableOpacity
              onPress={() => navigation.navigate('RoleConfiguration', { roomCode })}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}
              accessibilityLabel="Configure roles"
            >
              <Icon name="cog" size={20} color="brandPrimary" />
            </TouchableOpacity>
          ) : (
            <View style={{ width: 44 }} />
          )}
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
            gap: Theme.spacing.sm,
          }}
        >
          {lobbyError ? (
            <Text variant="bodyXSmall" style={{ color: Theme.semanticColors.status.error, textAlign: 'center' }}>
              {lobbyError}
            </Text>
          ) : startBlockerMessage ? (
            <Text variant="bodyXSmall" color="textSecondary" style={{ textAlign: 'center' }}>
              {startBlockerMessage}
            </Text>
          ) : (
            <Text variant="bodyXSmall" color="brandPrimary" style={{ textAlign: 'center' }}>
              All players ready ({readyCount}/{connectedCount})
            </Text>
          )}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md }}>
            <TouchableOpacity
              onPress={handleMicToggle}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={microphoneMuted ? 'Unmute microphone' : 'Mute microphone'}
              style={{
                width: 52,
                height: 52,
                borderRadius: 26,
                backgroundColor: microphoneMuted
                  ? Theme.semanticColors.surface
                  : Theme.semanticColors.brandPrimary + '24',
                borderWidth: Theme.borderWidth.thin,
                borderColor: microphoneMuted
                  ? Theme.semanticColors.borderDefault
                  : Theme.semanticColors.brandPrimary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              testID="lobby-mic-toggle"
            >
              <Icon
                name={microphoneMuted ? 'microphone-off' : 'microphone'}
                size={22}
                color={microphoneMuted ? 'textSecondary' : 'brandPrimary'}
              />
            </TouchableOpacity>

            <View style={{ flex: 1 }}>
              {isHost ? (
                <Button
                  variant="primary"
                  size="lg"
                  fullWidth
                  label={startingMatch ? 'Starting Match...' : 'Start Match'}
                  loading={startingMatch}
                  disabled={!canStart}
                  onPress={handleStartMatch}
                  testID="lobby-start-match"
                />
              ) : (
                <Button
                  variant={myPlayer?.isReady ? 'secondary' : 'primary'}
                  size="lg"
                  fullWidth
                  label={myPlayer?.isReady ? 'Ready (Tap to Cancel)' : 'Ready Up'}
                  onPress={handleToggleReady}
                  testID="lobby-ready-toggle"
                />
              )}
            </View>
          </View>
        </View>
      }
    >
      {/* Atmospheric Midnight Gathering Table */}
      <View style={{ position: 'relative' }}>
        <NoirScene variant="gathering-table" height={150} />
        <AtmosphericVfx variant="motes" height={150} />
      </View>

      <View style={{ paddingHorizontal: Theme.spacing.lg, paddingTop: Theme.spacing.md, gap: Theme.spacing.lg }}>
        {/* Invitation Panel */}
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingVertical: Theme.spacing.md,
            paddingHorizontal: Theme.spacing.md,
            borderRadius: Theme.borderRadius.md,
            backgroundColor: Theme.semanticColors.surface,
            borderWidth: Theme.borderWidth.hairline,
            borderColor: Theme.semanticColors.borderDefault,
          }}
        >
          <View>
            <Text variant="labelXSmall" color="textMuted">
              ROOM CODE
            </Text>
            <Text
              variant="screenTitleSmall"
              style={{ color: Theme.semanticColors.brandPrimary, letterSpacing: 2, marginTop: 2 }}
            >
              {roomCode}
            </Text>
            {copiedCode ? (
              <Text variant="labelXSmall" style={{ color: Theme.semanticColors.brandPrimary }}>
                Copied to clipboard
              </Text>
            ) : null}
          </View>

          <View style={{ flexDirection: 'row', gap: Theme.spacing.xs }}>
            <TouchableOpacity
              onPress={handleCopyCode}
              style={{
                width: 44,
                height: 44,
                borderRadius: Theme.borderRadius.md,
                backgroundColor: Theme.semanticColors.background,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Copy room code"
            >
              <Icon name={copiedCode ? 'check' : 'content-copy'} size={18} color="textPrimary" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={() => setShowQrModal(true)}
              style={{
                width: 44,
                height: 44,
                borderRadius: Theme.borderRadius.md,
                backgroundColor: Theme.semanticColors.background,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Show QR invite"
            >
              <Icon name="qr-code" size={18} color="textPrimary" />
            </TouchableOpacity>
            <TouchableOpacity
              onPress={handleShareInvite}
              style={{
                width: 44,
                height: 44,
                borderRadius: Theme.borderRadius.md,
                backgroundColor: Theme.semanticColors.background,
                alignItems: 'center',
                justifyContent: 'center',
              }}
              accessibilityLabel="Share room invite"
            >
              <Icon name="share-variant" size={18} color="brandPrimary" />
            </TouchableOpacity>
          </View>
        </View>

        {/* Match Setup Summary */}
        <View
          style={{
            paddingVertical: Theme.spacing.sm,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
            gap: Theme.spacing.xs,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Text variant="label" color="textPrimary">
              {modeConfig.label}
            </Text>
            <Text variant="bodyXSmall" color="textSecondary" style={{ textTransform: 'capitalize' }}>
              {distributionMethod} • Target {expectedPlayers} / Max {maxPlayers}
            </Text>
          </View>
          {isHost ? (
            <View style={{ flexDirection: 'row', gap: Theme.spacing.md, marginTop: 4 }}>
              <TouchableOpacity
                onPress={() => navigation.navigate('GameModeSelection', { roomCode, isHost: true })}
                style={{ paddingVertical: 6 }}
              >
                <Text variant="bodySmall" color="brandPrimary">
                  Change Mode
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={() => navigation.navigate('RoleConfiguration', { roomCode })}
                style={{ paddingVertical: 6 }}
              >
                <Text variant="bodySmall" color="brandPrimary">
                  Configure Roles
                </Text>
              </TouchableOpacity>
            </View>
          ) : null}
        </View>

        {/* Player Roster */}
        <View style={{ flex: useCompactList ? 1 : undefined }}>
          <Text variant="labelSmall" color="textSecondary" style={{ marginBottom: Theme.spacing.sm }}>
            Seated Players ({connectedCount})
          </Text>

          {useCompactList ? (
            <FlatList
              data={playersList}
              keyExtractor={(item) => item.id}
              showsVerticalScrollIndicator={false}
              renderItem={({ item }) => (
                <PlayerRow
                  playerId={item.id}
                  name={item.nickname}
                  initials={item.initials}
                  status={
                    speakingPlayers?.has(item.id)
                      ? 'speaking'
                      : item.isHost
                      ? 'host'
                      : item.isReady
                      ? 'ready'
                      : 'not-ready'
                  }
                  variant="lobby"
                  showMic={true}
                  showReady={true}
                  ready={item.isReady}
                />
              )}
            />
          ) : (
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: Theme.spacing.sm }}>
              {playersList.map((player) => {
                const isSpeaking = Boolean(speakingPlayers?.has(player.id));
                const seatWidth = seatColumns === 2 ? '48%' : '31.5%';
                return (
                  <Animated.View
                    key={player.id}
                    entering={FadeInDown.duration(220)}
                    exiting={FadeOutUp.duration(180)}
                    layout={Layout.springify()}
                    style={{
                      width: seatWidth,
                      paddingVertical: Theme.spacing.md,
                      paddingHorizontal: Theme.spacing.sm,
                      borderRadius: Theme.borderRadius.md,
                      backgroundColor: Theme.semanticColors.surface,
                      borderWidth: isSpeaking ? 1.5 : Theme.borderWidth.hairline,
                      borderColor: isSpeaking
                        ? Theme.semanticColors.brandPrimary
                        : Theme.semanticColors.borderSubtle,
                      alignItems: 'center',
                      gap: 6,
                    }}
                  >
                    <View style={{ position: 'relative' }}>
                      <Avatar
                        initials={player.initials}
                        size="md"
                        isSpeaking={isSpeaking}
                        status={player.isMuted ? 'muted' : 'alive'}
                      />
                      {player.isHost ? (
                        <View
                          style={{
                            position: 'absolute',
                            top: -4,
                            right: -4,
                            width: 18,
                            height: 18,
                            borderRadius: 9,
                            backgroundColor: Theme.semanticColors.background,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon name="crown" size={12} color="brandPrimary" />
                        </View>
                      ) : null}
                    </View>

                    <Text
                      variant="bodySmall"
                      color="textPrimary"
                      numberOfLines={1}
                      style={{ textAlign: 'center', fontWeight: '500' }}
                    >
                      {player.nickname}
                    </Text>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Icon
                        name={player.isHost || player.isReady ? 'check-circle' : 'clock-outline'}
                        size={13}
                        color={player.isHost || player.isReady ? 'brandPrimary' : 'textMuted'}
                      />
                      <Text
                        variant="labelXSmall"
                        color={player.isHost || player.isReady ? 'brandPrimary' : 'textMuted'}
                      >
                        {player.isHost ? 'Host' : player.isReady ? 'Ready' : 'Waiting'}
                      </Text>
                    </View>
                  </Animated.View>
                );
              })}

              {Array.from({ length: openSeatsPreview }).map((_, idx) => (
                <View
                  key={`open-${idx}`}
                  style={{
                    width: seatColumns === 2 ? '48%' : '31.5%',
                    paddingVertical: Theme.spacing.md,
                    paddingHorizontal: Theme.spacing.sm,
                    borderRadius: Theme.borderRadius.md,
                    borderWidth: Theme.borderWidth.hairline,
                    borderStyle: 'dashed',
                    borderColor: Theme.semanticColors.borderSubtle,
                    alignItems: 'center',
                    justifyContent: 'center',
                    minHeight: 102,
                  }}
                >
                  <Icon name="account-plus" size={18} color="textMuted" />
                  <Text variant="labelXSmall" color="textMuted" style={{ marginTop: 6 }}>
                    Open Seat
                  </Text>
                </View>
              ))}
            </View>
          )}
        </View>
      </View>

      {/* QR Invitation Modal */}
      <Modal
        visible={showQrModal}
        transparent
        animationType="fade"
        statusBarTranslucent
        onRequestClose={() => setShowQrModal(false)}
      >
        <View style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xl }}>
          <Pressable
            style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              backgroundColor: Theme.semanticColors.overlay,
            }}
            onPress={() => setShowQrModal(false)}
          />
          <View
            style={{
              backgroundColor: Theme.semanticColors.surface,
              borderRadius: Theme.borderRadius.xl,
              padding: Theme.spacing.xl,
              alignItems: 'center',
              gap: Theme.spacing.md,
              width: '100%',
              maxWidth: 320,
              marginBottom: insets.bottom,
            }}
          >
            <Text variant="sectionHeading" color="textPrimary">
              Scan to Join
            </Text>
            <View style={{ padding: Theme.spacing.md, backgroundColor: '#FFFFFF', borderRadius: Theme.borderRadius.md }}>
              <QRCode value={`mafiaafterdark://join/${roomCode}`} size={180} />
            </View>
            <Text variant="screenTitleSmall" color="brandPrimary" style={{ letterSpacing: 2 }}>
              {roomCode}
            </Text>
            <Button variant="secondary" size="md" fullWidth label="Close" onPress={() => setShowQrModal(false)} />
          </View>
        </View>
      </Modal>
    </ScreenContainer>
  );
}

export default LobbyScreen;
