/**
 * Mafia: After Dark - Gameplay Screen
 * Portrait-first, server-authoritative gameplay shell orchestrating all match phases.
 */

import React, { useEffect, useMemo, useState } from 'react';
import { Alert, BackHandler, Modal, StyleSheet, TouchableOpacity, View } from 'react-native';
import { useIsFocused, useNavigation } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import Animated, { useAnimatedStyle, useSharedValue, withTiming } from 'react-native-reanimated';
import Svg, { Defs, LinearGradient, Stop, Rect } from 'react-native-svg';
import { Box, Button, Icon, Text } from '../components/primitives';
import { ChatPanel } from '../components/game/ChatPanel';
import { GameplayControlBar } from '../components/game/GameplayControlBar';
import { RoleCard } from '../components/game/RoleCard';
import { NoirScene, AtmosphericVfx } from '../artwork';
import { MatchHeader } from '../features/gameplay/components/MatchHeader';
import { RoleRevealView } from '../features/gameplay/phases/RoleRevealView';
import { NightPhaseView } from '../features/gameplay/phases/NightPhaseView';
import { MorningPhaseView } from '../features/gameplay/phases/MorningPhaseView';
import { DiscussionPhaseView } from '../features/gameplay/phases/DiscussionPhaseView';
import { VotingPhaseView } from '../features/gameplay/phases/VotingPhaseView';
import { EliminationPhaseView } from '../features/gameplay/phases/EliminationPhaseView';
import { Theme, Easings } from '../theme';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { socketService } from '../services/socketService';
import { voiceService } from '../services/voiceService';
import { audioService } from '../services/audioService';
import { handleContextualMicToggle } from '../services/micToggleHelper';
import { getRoleData } from '../utils/roleDisplay';
import { ChatChannel, NightActionType } from '@mafia-after-dark/shared';

export function GameplayScreen(): React.ReactElement {
  const navigation = useNavigation<any>();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();
  const reducedMotion = useProfileStore((s) => s.audioSettings?.reducedMotion ?? false);

  const currentRoom = useGameStore((s) => s.currentRoom);
  const matchSnapshot = useGameStore((s) => s.matchSnapshot);
  const currentPhase = useGameStore((s) => s.currentPhase);
  const phaseEndsAt = useGameStore((s) => s.phaseEndsAt);
  const myPlayerId = useGameStore((s) => s.myPlayerId);
  const myRole = useGameStore((s) => s.myRole);
  const myFaction = useGameStore((s) => s.myFaction);
  const alive = useGameStore((s) => s.alive);
  const availableNightActions = useGameStore((s) => s.availableNightActions);
  const validNightTargets = useGameStore((s) => s.validNightTargets);
  const myNightAction = useGameStore((s) => s.myNightAction);
  const myVoteTarget = useGameStore((s) => s.myVoteTarget);
  const voteLocked = useGameStore((s) => s.voteLocked);
  const actionSubmissionState = useGameStore((s) => s.actionSubmissionState);
  const actionFeedback = useGameStore((s) => s.actionFeedback);
  const votingCandidates = useGameStore((s) => s.votingCandidates);
  const revoteActive = useGameStore((s) => s.revoteActive);
  const mafiaTeammateIds = useGameStore((s) => s.mafiaTeammateIds);
  const investigationResults = useGameStore((s) => s.investigationResults);
  const morningAnnouncement = useGameStore((s) => s.morningAnnouncement);
  const latestElimination = useGameStore((s) => s.latestElimination);
  const microphoneMuted = useGameStore((s) => s.microphoneMuted);
  const microphoneConnected = useGameStore((s) => s.microphoneConnected);
  const speakingPlayers = useGameStore((s) => s.speakingPlayers);
  const chatMessages = useGameStore((s) => s.chatMessages);
  const activeChannel = useGameStore((s) => s.activeChannel);
  const voicePermission = useGameStore((s) => s.voicePermission);
  const voiceConnectionState = useGameStore((s) => s.voiceConnectionState);
  const setMicrophoneMuted = useGameStore((s) => s.setMicrophoneMuted);
  const setActiveChannel = useGameStore((s) => s.setActiveChannel);
  const setActionSubmissionState = useGameStore((s) => s.setActionSubmissionState);

  const [showRoleModal, setShowRoleModal] = useState(false);
  const [showChatModal, setShowChatModal] = useState(false);
  const [roleAcknowledged, setRoleAcknowledged] = useState(false);
  const [chatInput, setChatInput] = useState('');

  const phaseOpacity = useSharedValue(1);
  const animatedPhaseStyle = useAnimatedStyle(() => ({
    opacity: phaseOpacity.value,
  }));

  useEffect(() => {
    if (!reducedMotion) {
      phaseOpacity.value = 0.35;
      phaseOpacity.value = withTiming(1, { duration: 240, easing: Easings.smoothOut });
    }
  }, [currentPhase, reducedMotion, phaseOpacity]);

  // Android hardware Back guard: close modals first, never exit an active match accidentally
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (showChatModal) {
        setShowChatModal(false);
        return true;
      }
      if (showRoleModal) {
        setShowRoleModal(false);
        return true;
      }
      Alert.alert(
        'Leave Match?',
        'Your match is still in progress. Are you sure you want to return to Home?',
        [
          { text: 'Stay', style: 'cancel' },
          {
            text: 'Leave',
            style: 'destructive',
            onPress: () => {
              useGameStore.getState().leaveRoom();
              navigation.replace('Home');
            },
          },
        ]
      );
      return true;
    });
    return () => sub.remove();
  }, [showChatModal, showRoleModal, navigation]);

  // Request authoritative match snapshot on mount if not yet hydrated
  useEffect(() => {
    if (!matchSnapshot && currentPhase !== 'lobby') {
      socketService.requestMatchSync();
    }
  }, [matchSnapshot, currentPhase]);

  // Navigate to Results when match ends, or back to Lobby on rematch
  useEffect(() => {
    if (currentPhase === 'results') {
      navigation.replace('Results');
    } else if (currentPhase === 'lobby') {
      navigation.replace('Lobby', { roomCode: currentRoom?.code });
    }
  }, [currentPhase, currentRoom?.code, navigation]);

  // Ensure voice room is active
  useEffect(() => {
    const roomId = matchSnapshot?.roomId || currentRoom?.id;
    if (roomId && !voiceService.isConnected()) {
      voiceService.joinVoiceRoom(roomId).catch(() => {});
    }
  }, [matchSnapshot?.roomId, currentRoom?.id]);

  // Speech-aware music ducking
  useEffect(() => {
    audioService.duckMusic(speakingPlayers.size > 0);
    return () => {
      audioService.duckMusic(false);
    };
  }, [speakingPlayers.size]);

  const players = useMemo(() => {
    if (matchSnapshot?.players?.length) return matchSnapshot.players;
    if (!currentRoom) return [];
    return Array.from(currentRoom.players.values()).map((p) => ({
      id: p.id,
      nickname: p.nickname,
      avatar: p.avatar || 'detective',
      initials: p.initials,
      alive: p.alive,
      isConnected: p.isConnected,
      isHost: p.isHost,
      isMuted: p.isMuted,
      isSpeaking: p.isSpeaking,
    }));
  }, [matchSnapshot?.players, currentRoom]);

  const objectiveHint = useMemo(() => {
    if (!alive) return 'You are watching from the shadows.';
    switch (currentPhase) {
      case 'role-assignment':
      case 'role-reveal':
        return 'Unseal your dossier before nightfall.';
      case 'night':
        return availableNightActions.length > 0
          ? 'Choose your target under cover of night.'
          : 'The city sleeps. Await daybreak.';
      case 'dawn':
      case 'morning':
        return 'A new day breaks over the city.';
      case 'discussion':
        return 'Discuss who might be responsible.';
      case 'voting':
        return 'Who do you suspect?';
      case 'revoting':
        return 'Break the tie among the remaining suspects.';
      case 'elimination':
        return 'The town has reached its verdict.';
      default:
        return 'Gather your thoughts.';
    }
  }, [alive, currentPhase, availableNightActions.length]);

  const handleSubmitNightAction = (actionType: NightActionType, targetId: string) => {
    if (!myPlayerId) return;
    setActionSubmissionState('submitting', null);
    socketService.submitNightAction({
      type: actionType,
      actorId: myPlayerId,
      targetId,
      timestamp: Date.now(),
      resolved: false,
    });
  };

  const handleSubmitVote = (targetId: string | 'abstain') => {
    setActionSubmissionState('submitting', null);
    socketService.castVote(targetId);
  };

  const handleLockVote = () => {
    socketService.confirmVote();
    useGameStore.getState().setVoteLocked(true);
  };

  const handleSendChat = () => {
    const trimmed = chatInput.trim();
    if (!trimmed) return;
    socketService.sendChatMessage(activeChannel, trimmed);
    setChatInput('');
  };

  const availableChannels = useMemo<ChatChannel[]>(() => {
    if (!alive) return ['spectator', 'public'];
    if (currentPhase === 'night' && myFaction === 'mafia') return ['mafia', 'public'];
    return ['public'];
  }, [alive, currentPhase, myFaction]);

  const currentMessages = chatMessages.get(activeChannel) || [];
  const totalPublicMessages = (chatMessages.get('public') || []).length;

  const round = matchSnapshot?.round ?? 1;
  const sceneVariant =
    currentPhase === 'night' || currentPhase === 'dawn'
      ? 'night'
      : currentPhase === 'morning' || currentPhase === 'discussion'
      ? 'morning'
      : 'city-skyline';

  const renderPhaseBody = () => {
    if (!matchSnapshot && currentPhase !== 'role-reveal' && currentPhase !== 'role-assignment') {
      return (
        <Box style={{ flex: 1, justifyContent: 'center', alignItems: 'center', padding: Theme.spacing.xl, gap: Theme.spacing.md }}>
          <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
            Synchronizing Match...
          </Text>
          <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
            Fetching authoritative match state from server.
          </Text>
          <Button
            variant="secondary"
            size="sm"
            label="Refresh State"
            onPress={() => socketService.requestMatchSync()}
          />
        </Box>
      );
    }

    switch (currentPhase) {
      case 'role-assignment':
      case 'role-reveal':
        return (
          <RoleRevealView
            myRole={myRole}
            acknowledged={roleAcknowledged}
            onAcknowledge={() => setRoleAcknowledged(true)}
          />
        );
      case 'night':
        return (
          <NightPhaseView
            myRole={myRole}
            myFaction={myFaction}
            alive={alive}
            players={players}
            availableActions={availableNightActions}
            validTargets={validNightTargets}
            submittedAction={myNightAction}
            submissionState={actionSubmissionState}
            feedback={actionFeedback}
            mafiaTeammateIds={mafiaTeammateIds}
            investigationResults={investigationResults}
            onSubmitAction={handleSubmitNightAction}
          />
        );
      case 'dawn':
      case 'morning':
        return (
          <MorningPhaseView
            phase={currentPhase}
            round={round}
            players={players}
            announcement={morningAnnouncement}
          />
        );
      case 'discussion':
        return (
          <DiscussionPhaseView
            players={players}
            speakingPlayers={speakingPlayers}
            myPlayerId={myPlayerId}
            morningAnnouncement={morningAnnouncement}
            onOpenChat={() => setShowChatModal(true)}
            unreadChatCount={totalPublicMessages}
          />
        );
      case 'voting':
      case 'revoting':
        return (
          <VotingPhaseView
            alive={alive}
            myPlayerId={myPlayerId}
            players={players}
            candidates={votingCandidates}
            revoteActive={revoteActive || currentPhase === 'revoting'}
            submittedVoteTarget={myVoteTarget}
            voteLocked={voteLocked}
            submissionState={actionSubmissionState}
            feedback={actionFeedback}
            onSubmitVote={handleSubmitVote}
            onLockVote={handleLockVote}
          />
        );
      case 'elimination':
        return (
          <EliminationPhaseView
            elimination={latestElimination}
            remainingAliveCount={players.filter((p) => p.alive).length}
          />
        );
      default:
        return (
          <DiscussionPhaseView
            players={players}
            speakingPlayers={speakingPlayers}
            myPlayerId={myPlayerId}
            morningAnnouncement={morningAnnouncement}
            onOpenChat={() => setShowChatModal(true)}
            unreadChatCount={totalPublicMessages}
          />
        );
    }
  };

  const scrimHeight = Math.max(insets.top + 48, 84);

  return (
    <View
      style={{
        flex: 1,
        backgroundColor: Theme.semanticColors.background,
      }}
    >
      {/* Full-window edge-to-edge atmospheric backdrop */}
      <View style={[StyleSheet.absoluteFillObject, { opacity: 0.34 }]} pointerEvents="none">
        <NoirScene variant={sceneVariant} height={280} />
        <AtmosphericVfx
          variant={currentPhase === 'night' ? 'rain' : 'motes'}
          height={280}
          paused={!isFocused || reducedMotion}
        />
      </View>

      {/* Subtle continuous top scrim for status-bar icon legibility (no horizontal seam) */}
      <View
        style={{
          position: 'absolute',
          top: 0,
          left: 0,
          right: 0,
          height: scrimHeight,
        }}
        pointerEvents="none"
      >
        <Svg width="100%" height={scrimHeight}>
          <Defs>
            <LinearGradient id="gameplay_top_scrim" x1="0%" y1="0%" x2="0%" y2="100%">
              <Stop offset="0%" stopColor="#08090C" stopOpacity="0.72" />
              <Stop offset="60%" stopColor="#08090C" stopOpacity="0.26" />
              <Stop offset="100%" stopColor="#08090C" stopOpacity="0" />
            </LinearGradient>
          </Defs>
          <Rect x="0" y="0" width="100%" height={scrimHeight} fill="url(#gameplay_top_scrim)" />
        </Svg>
      </View>

      {/* Top authoritative header */}
      <MatchHeader
        phase={currentPhase}
        round={round}
        phaseEndsAt={phaseEndsAt}
        alive={alive}
        objectiveHint={objectiveHint}
      />

      {/* Main phase body */}
      <Animated.View style={[animatedPhaseStyle, { flex: 1 }]}>
        {renderPhaseBody()}
      </Animated.View>

      {/* Unified shared GameplayControlBar */}
      <GameplayControlBar
        micMuted={microphoneMuted}
        micConnected={microphoneConnected}
        micSpeaking={myPlayerId ? speakingPlayers.has(myPlayerId) : false}
        voicePermission={voicePermission}
        voiceConnectionState={voiceConnectionState}
        unreadChatCount={totalPublicMessages}
        hasRole={Boolean(myRole)}
        onToggleMic={() => handleContextualMicToggle(setMicrophoneMuted).catch(() => {})}
        onOpenChat={() => setShowChatModal(true)}
        onOpenRole={() => setShowRoleModal(true)}
        reducedMotion={reducedMotion}
      />

      {/* Private Role Dossier Modal */}
      <Modal
        visible={showRoleModal && Boolean(myRole)}
        transparent
        animationType="fade"
        onRequestClose={() => setShowRoleModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: 'rgba(13, 14, 17, 0.92)',
            justifyContent: 'center',
            alignItems: 'center',
            padding: Theme.spacing.lg,
            gap: Theme.spacing.lg,
          }}
        >
          {myRole && <RoleCard role={getRoleData(myRole)} variant="gameplay" reveal={true} />}
          <Button
            variant="primary"
            size="md"
            label="Close Dossier"
            onPress={() => setShowRoleModal(false)}
          />
        </View>
      </Modal>

      {/* Dedicated Full-Screen Chat Modal (replaces squeezed 280dp sidebar) */}
      <Modal
        visible={showChatModal}
        animationType="slide"
        onRequestClose={() => setShowChatModal(false)}
      >
        <View
          style={{
            flex: 1,
            backgroundColor: Theme.semanticColors.background,
            paddingTop: insets.top,
            paddingBottom: insets.bottom,
          }}
        >
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'space-between',
              paddingHorizontal: Theme.spacing.lg,
              paddingVertical: Theme.spacing.md,
              borderBottomWidth: Theme.borderWidth.hairline,
              borderBottomColor: Theme.semanticColors.borderSubtle,
            }}
          >
            <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textPrimary }}>
              Table Chat
            </Text>
            <TouchableOpacity
              onPress={() => setShowChatModal(false)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
              accessibilityLabel="Close chat"
            >
              <Icon name="close" size="lg" color="textPrimary" />
            </TouchableOpacity>
          </View>

          <ChatPanel
            messages={currentMessages}
            activeChannel={activeChannel}
            onChannelChange={setActiveChannel}
            onSendMessage={handleSendChat}
            inputValue={chatInput}
            onInputChange={setChatInput}
            voicePermission={voicePermission}
            myPlayerId={myPlayerId}
            speakingPlayers={speakingPlayers}
            microphoneMuted={microphoneMuted}
            onMicToggle={() => handleContextualMicToggle(setMicrophoneMuted).catch(() => {})}
          />
        </View>
      </Modal>
    </View>
  );
}

export default GameplayScreen;
