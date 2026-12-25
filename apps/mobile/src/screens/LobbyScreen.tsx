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
import { useIsFocused, useNavigation, useRoute, RouteProp } from '@react-navigation/native';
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
import { computeLobbySeatingLayout } from '../features/lobby/lobbySeating';
import { Theme } from '../theme';
import { useGameStore } from '../store/gameStore';
import { socketService } from '../services/socketService';
import { voiceService } from '../services/voiceService';
import { audioService, SOUND_KEYS } from '../services/audioService';
import { audioSceneManager } from '../services/audioSceneManager';
import { RoomPlayer, getModeConfig, computeRoomLobbySummary } from '@mafia-after-dark/shared';
import { RootStackParamList } from '../navigation/types';

type RouteParams = RouteProp<RootStackParamList, 'Lobby'>;

export function LobbyScreen(): React.ReactElement {
  const navigation = useNavigation();
  const isFocused = useIsFocused();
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
    voiceConnectionState,
    speakingPlayers,
    setMicrophoneMuted,
    leaveRoom: leaveGameStore,
  } = useGameStore();

  const [copiedCode, setCopiedCode] = useState(false);
  const [showQrModal, setShowQrModal] = useState(false);
  const [startingMatch, setStartingMatch] = useState(false);
  const [lobbyError, setLobbyError] = useState<string | null>(null);
  const [tableLayout, setTableLayout] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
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
  const distributionMethod =
    currentRoom?.settings?.distributionMethod ||
    (currentRoom?.settings?.gameMode === 'custom' ? 'manual' : 'automatic');

  const summary = useMemo(() => {
    if (!currentRoom) return null;
    return computeRoomLobbySummary({
      revision: currentRoom.revision,
      state: currentRoom.state,
      settings: currentRoom.settings,
      participants: playersList,
    });
  }, [currentRoom, playersList]);

  const maxPlayers = summary?.maxPlayers || currentRoom?.settings?.maxPlayers || modeConfig.maxPlayers;
  const seatedCount = summary?.seatedPlayerCount ?? playersList.length;
  const connectedCount = summary?.connectedPlayerCount ?? playersList.length;
  const readyCount = summary?.readyPlayerCount ?? playersList.filter((p) => p.isReady || p.isHost).length;
  const openSeats = summary?.openSeatCount ?? Math.max(0, maxPlayers - seatedCount);
  const startBlockerMessage = summary?.startBlockers?.[0] ?? null;
  const canStart = Boolean(isHost && (summary?.canStart ?? false) && !startingMatch);

  const voiceStatusLabel =
    voiceConnectionState === 'connected'
      ? microphoneMuted
        ? 'Voice muted'
        : 'Voice connected'
      : voiceConnectionState === 'permission-required'
      ? 'Mic permission needed'
      : voiceConnectionState === 'unavailable'
      ? 'Voice unavailable'
      : 'Connecting voice';

  useEffect(() => {
    if (currentPhase === 'lobby') {
      setStartingMatch(false);
    } else if (currentPhase !== 'rematch') {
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

  const handleLeave = () => {
    voiceService.leaveVoiceRoom();
    leaveGameStore();
    audioSceneManager.syncToAppState(false, 'home').catch(() => {});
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
    const { handleContextualMicToggle } = require('../services/micToggleHelper');
    handleContextualMicToggle(setMicrophoneMuted).catch(() => {});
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
  const neededForMin = Math.max(0, (summary?.minPlayers ?? modeConfig.minPlayers) - seatedCount);
  const openSeatsPreview = useCompactList ? 0 : Math.min(2, neededForMin);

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
      backgroundLayer={
        <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background }}>
          <NoirScene variant="gathering-table" height={260} />
          <AtmosphericVfx variant="motes" height={260} paused={!isFocused} />
        </View>
      }
      header={
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            paddingHorizontal: Theme.spacing.lg,
            paddingVertical: Theme.spacing.sm,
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
              {seatedCount} / {maxPlayers} seated • {readyCount}/{connectedCount} ready • {voiceStatusLabel}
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
              {openSeats > 0
                ? `Ready to start with ${summary?.eligiblePlayerCount ?? connectedCount} players. ${openSeats} ${openSeats === 1 ? 'seat' : 'seats'} available.`
                : `All ${maxPlayers} seats ready (${readyCount}/${connectedCount}).`}
            </Text>
          )}

          <View style={{ flexDirection: 'row', alignItems: 'center', gap: Theme.spacing.md }}>
            <TouchableOpacity
              onPress={handleMicToggle}
              activeOpacity={0.75}
              accessibilityRole="button"
              accessibilityLabel={microphoneMuted ? 'Unmute microphone' : 'Mute microphone'}
              style={{
                minWidth: 88,
                height: 52,
                paddingHorizontal: Theme.spacing.md,
                borderRadius: Theme.borderRadius.md,
                backgroundColor: microphoneMuted
                  ? Theme.semanticColors.surface
                  : Theme.semanticColors.brandPrimary + '24',
                borderWidth: Theme.borderWidth.thin,
                borderColor: microphoneMuted
                  ? Theme.semanticColors.borderDefault
                  : Theme.semanticColors.brandPrimary,
                flexDirection: 'row',
                alignItems: 'center',
                justifyContent: 'center',
                gap: Theme.spacing.xs,
              }}
              testID="lobby-mic-toggle"
            >
              <Icon
                name={microphoneMuted ? 'microphone-off' : 'microphone'}
                size={20}
                color={microphoneMuted ? 'textSecondary' : 'brandPrimary'}
              />
              <Text
                variant="labelSmall"
                style={{
                  color: microphoneMuted
                    ? Theme.semanticColors.textSecondary
                    : Theme.semanticColors.brandPrimary,
                  fontWeight: '600',
                }}
              >
                {microphoneMuted ? 'Unmute' : 'Mute'}
              </Text>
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
      {/* Interactive Social Gathering Table for 1-6 players (deterministic measured seating, no central pill) */}
      {(() => {
        const seating =
          playersList.length <= 6
            ? computeLobbySeatingLayout(playersList.length, tableLayout.width, tableLayout.height)
            : { mode: 'grid' as const, seats: [] };
        const showTable = playersList.length <= 6 && (tableLayout.width === 0 || seating.mode === 'table');

        if (!showTable) {
          return null;
        }

        return (
          <View style={{ paddingHorizontal: Theme.spacing.lg, paddingTop: Theme.spacing.sm }}>
            <View
              onLayout={(e) => {
                const { width: w, height: h } = e.nativeEvent.layout;
                if (w > 0 && h > 0 && (Math.abs(w - tableLayout.width) > 2 || Math.abs(h - tableLayout.height) > 2)) {
                  setTableLayout({ width: w, height: h });
                }
              }}
              style={{
                height: 264,
                borderRadius: Theme.borderRadius.lg,
                backgroundColor: 'rgba(14, 15, 20, 0.52)',
                borderWidth: Theme.borderWidth.hairline,
                borderColor: 'rgba(203, 166, 106, 0.18)',
                position: 'relative',
                overflow: 'hidden',
                justifyContent: 'center',
                alignItems: 'center',
              }}
              testID="lobby-interactive-table"
            >
              {/* Subtle mahogany table silhouette (no overlapping pill text) */}
              <View
                pointerEvents="none"
                style={{
                  width: 96,
                  height: 44,
                  borderRadius: 12,
                  backgroundColor: 'rgba(30, 21, 17, 0.72)',
                  borderWidth: 1,
                  borderColor: 'rgba(203, 166, 106, 0.28)',
                }}
              />

              {/* Render seats only after container is measured */}
              {tableLayout.width > 0 &&
                seating.seats.map((seat, idx) => {
                  const player = playersList[idx];
                  if (!player) return null;
                  const isSpeaking = Boolean(speakingPlayers?.has(player.id));
                  return (
                    <View
                      key={player.id}
                      style={{
                        position: 'absolute',
                        left: seat.left,
                        top: seat.top,
                        width: seat.width,
                        height: seat.height,
                        alignItems: 'center',
                        justifyContent: 'flex-start',
                      }}
                    >
                      <View style={{ position: 'relative' }}>
                        <Avatar
                          avatar={player.avatar}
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
                              borderWidth: 1,
                              borderColor: Theme.semanticColors.brandPrimary,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Icon name="crown" size={11} color="brandPrimary" />
                          </View>
                        ) : null}
                      </View>
                      <Text
                        variant="labelXSmall"
                        color="textPrimary"
                        numberOfLines={1}
                        style={{ marginTop: 3, fontWeight: '600', textAlign: 'center', maxWidth: seat.width }}
                      >
                        {player.id === myPlayerId ? `${player.nickname} (You)` : player.nickname}
                      </Text>
                      <Text
                        variant="labelXSmall"
                        color={player.isConnected === false ? 'textMuted' : player.isHost || player.isReady ? 'brandPrimary' : 'textMuted'}
                        numberOfLines={1}
                        style={{ fontSize: 10, lineHeight: 13 }}
                      >
                        {player.isConnected === false
                          ? 'Reconnecting'
                          : player.isHost
                          ? 'Host'
                          : player.isReady
                          ? 'Ready'
                          : 'Waiting'}
                      </Text>
                    </View>
                  );
                })}
            </View>
          </View>
        );
      })()}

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
              {modeConfig.label} • Minimum {summary?.minPlayers ?? modeConfig.minPlayers} players
            </Text>
            <Text variant="bodyXSmall" color="textSecondary" style={{ textTransform: 'capitalize' }}>
              {distributionMethod === 'automatic' ? 'Auto roles' : `${distributionMethod} roles`} • {seatedCount} of {maxPlayers} seats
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

        {/* Expanded Roster for 7+ players OR grid fallback when table space is too narrow */}
        {playersList.length > 6 || (tableLayout.width > 0 && computeLobbySeatingLayout(playersList.length, tableLayout.width, tableLayout.height).mode === 'grid') ? (
        <View style={{ flex: useCompactList ? 1 : undefined }}>
          <Text variant="labelSmall" color="textSecondary" style={{ marginBottom: Theme.spacing.sm }}>
            Seated Players ({seatedCount} / {maxPlayers})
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
                        avatar={player.avatar}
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
                            borderWidth: 1,
                            borderColor: Theme.semanticColors.brandPrimary,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Icon name="crown" size={11} color="brandPrimary" />
                        </View>
                      ) : null}
                    </View>

                    <Text
                      variant="bodySmall"
                      color="textPrimary"
                      numberOfLines={1}
                      style={{ textAlign: 'center', fontWeight: '500' }}
                    >
                      {player.id === myPlayerId ? `${player.nickname} (You)` : player.nickname}
                    </Text>

                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                      <Icon
                        name={
                          player.isConnected === false
                            ? 'refresh'
                            : player.isHost || player.isReady
                            ? 'check-circle'
                            : 'clock-outline'
                        }
                        size={13}
                        color={
                          player.isConnected === false
                            ? 'textMuted'
                            : player.isHost || player.isReady
                            ? 'brandPrimary'
                            : 'textMuted'
                        }
                      />
                      <Text
                        variant="labelXSmall"
                        color={
                          player.isConnected === false
                            ? 'textMuted'
                            : player.isHost || player.isReady
                            ? 'brandPrimary'
                            : 'textMuted'
                        }
                      >
                        {player.isConnected === false
                          ? 'Reconnecting'
                          : player.isHost
                          ? 'Host'
                          : player.isReady
                          ? 'Ready'
                          : 'Waiting'}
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
        ) : null}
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
