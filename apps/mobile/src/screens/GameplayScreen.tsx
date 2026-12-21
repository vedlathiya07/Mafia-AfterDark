/**
 * Mafia: After Dark - Gameplay Screen
 * Main gameplay interface adapting to current phase
 */

import React, { useEffect, useRef, useState, useCallback } from 'react';
import { View, FlatList, Keyboard, ScrollView, StyleSheet, TouchableOpacity } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { NoirScene, AtmosphericVfx } from '../artwork';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
  withTiming,
  withSpring,
  withDelay,
  interpolate,
  Easing,
  runOnJS,
} from 'react-native-reanimated';
import {
  Box,
  Text,
  Button,
  Icon,
  Avatar,
  PlayerRow,
  PhaseIndicator,
  RoleCard,
  Countdown,
  PhaseHeader,
  GameActionButton,
  VotingCard,
  ActionPanel,
  ChatPanel,
  MicrophoneControl,
  PlayerList,
} from '../components';
import { Theme, AnimationPresets, Easings } from '../theme';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';
import { useNavigation, useRoute } from '@react-navigation/native';
import { socketService } from '../services/socketService';
import { voiceService } from '../services/voiceService';
import { moderatorService } from '../services/moderatorService';
import { audioService } from '../services/audioService';
import { GamePhase, GamePlayer, RoleId, Faction, NightActionType, ChatMessage, ChatChannel, PersonalVictory, VoicePermissions } from '@mafia-after-dark/shared';
import { Role } from '@mafia-after-dark/shared';
import { roleRegistry } from '@mafia-after-dark/game-engine';
import { IconName } from '../components/primitives/Icon';
import { RootStackParamList } from '../navigation/types';
import { RouteProp } from '@react-navigation/native';

type RouteParams = RouteProp<RootStackParamList, 'Gameplay'>;

export function GameplayScreen(): React.ReactElement {
  const navigation = useNavigation();
  const route = useRoute<RouteParams>();
  const insets = useSafeAreaInsets();
  const { profile } = useProfileStore();

  const {
    gameState,
    currentPhase,
    phaseEndsAt,
    timeRemaining,
    myPlayerId,
    myRole,
    myFaction,
    alive,
    myVoteTarget,
    myNightAction,
    voteWeight,
    showRoleReveal,
    setShowRoleReveal,
    setRoleRevealComplete,
    selectedTarget,
    setSelectedTarget,
    votingCandidates,
    setVotingCandidates,
    revoteActive,
    tiedCandidates,
    setRevoteActive,
    microphoneMuted,
    setMicrophoneMuted,
    microphoneConnected,
    setMicrophoneConnected,
    speakingPlayers,
    setSpeaking,
    chatMessages,
    activeChannel,
    setActiveChannel,
    addChatMessage,
    voicePermission,
    setVoicePermission,
    gameResults,
    clearGameResults,
    submitNightAction,
    submitVote,
    clearVote,
    confirmVote: confirmVoteStore,
    resetGame,
    setPhaseEndsAt,
    tickTimer,
  } = useGameStore();

  const [showChat, setShowChat] = useState(false);
  const [showRoleCard, setShowRoleCard] = useState(false);
  const [chatInput, setChatInput] = useState('');
  const [pendingAction, setPendingAction] = useState<NightActionType | null>(null);
  const [actionConfirmed, setActionConfirmed] = useState(false);

  // Animations
  const phaseOpacity = useSharedValue(0);
  const panelTranslateY = useSharedValue(50);
  const chatOpacity = useSharedValue(0);
  const roleCardScale = useSharedValue(0.8);

  const animatedPhaseStyle = useAnimatedStyle(() => ({
    opacity: phaseOpacity.value,
    transform: [{ translateY: interpolate(phaseOpacity.value, [0, 1], [30, 0]) }],
  }));

  const animatedPanelStyle = useAnimatedStyle(() => ({
    opacity: phaseOpacity.value,
    transform: [{ translateY: panelTranslateY.value }],
  }));

  const animatedChatStyle = useAnimatedStyle(() => ({
    opacity: chatOpacity.value,
    height: showChat ? 300 : 0,
  }));

  const animatedRoleCardStyle = useAnimatedStyle(() => ({
    transform: [{ scale: roleCardScale.value }],
    opacity: showRoleCard ? roleCardScale.value : 0,
  }));

  // Timer tick
  useEffect(() => {
    const interval = setInterval(() => {
      tickTimer();
    }, 1000);
    return () => clearInterval(interval);
  }, [tickTimer]);

  // Phase change handling
  useEffect(() => {
    if (gameState) {
      setPhaseEndsAt(gameState.phaseEndsAt);
    }

    // Animate phase transition
    phaseOpacity.value = withTiming(0, { duration: 200, easing: Easings.smoothIn });
    panelTranslateY.value = withTiming(50, { duration: 200, easing: Easings.smoothIn });

    setTimeout(() => {
      phaseOpacity.value = withTiming(1, { duration: 400, easing: Easings.smoothOut });
      panelTranslateY.value = withSpring(0, { damping: 18, stiffness: 150 });
    }, 200);

    // Update voice permissions based on phase
    updateVoicePermission(currentPhase);

    // Handle role reveal
    if (currentPhase === 'role-reveal' && !showRoleReveal) {
      setShowRoleReveal(true);
    }
  }, [currentPhase, gameState]);

  // Socket event handlers
  useEffect(() => {
    const unsubscribers = [
      socketService.on('game:phase-changed', (data: { phase: GamePhase; round: number; phaseEndsAt: number }) => {
        // Handled by game store via socket service
      }),
      socketService.on('game:role-reveal', (data: { role: string; faction: string }) => {
        // Handled by game store
      }),
      socketService.on('game:night-action-request', (data: { actions: string[]; validTargets: string[]; timeRemaining: number }) => {
        // Handled by game store
      }),
      socketService.on('game:night-action-confirmed', (data: { action: any }) => {
        setActionConfirmed(true);
        setTimeout(() => setActionConfirmed(false), 1000);
      }),
      socketService.on('game:morning-announcement', (data: { events: any[]; eliminated: string[] }) => {
        // Handled by game store
      }),
      socketService.on('game:discussion-start', (data: { timeRemaining: number }) => {
        // Handled by game store
      }),
      socketService.on('game:voting-start', (data: { candidates: string[]; timeRemaining: number; revote: boolean }) => {
        setVotingCandidates(data.candidates);
        setRevoteActive(data.revote, data.candidates);
      }),
      socketService.on('game:vote-cast', (data: { voterId: string; targetId: string | 'abstain' }) => {
        // Handled by game store
      }),
      socketService.on('game:elimination', (data: { playerId: string; role: string; faction: string; votes: number }) => {
        // Handled by game store
      }),
      socketService.on('game:win', (data: { winningFaction: string; personalVictories: any[]; finalState: any }) => {
        // Handled by game store
      }),
      socketService.on('game:draw', (data: { reason: string }) => {
        // Handled by game store
      }),
      socketService.on('game:rematch', (data: { room: any }) => {
        resetGame();
        navigation.goBack();
      }),
      socketService.on('voice:user-speaking', (data: { userId: string; speaking: boolean }) => {
        setSpeaking(data.userId, data.speaking);
      }),
      socketService.on('voice:permission-changed', (data: { permissions: any }) => {
        // Voice permissions handled by phase
      }),
      socketService.on('chat:message', (message: ChatMessage) => {
        addChatMessage(message.channel, message);
      }),
      socketService.on('system:error', (data: { code: string; message: string }) => {
        console.error('System error:', data);
      }),
    ];

    // Join voice room
    const roomId = gameState?.roomId;
    if (roomId) {
      voiceService.joinVoiceRoom(roomId);
      setMicrophoneConnected(true);
    }

    return () => {
      voiceService.leaveVoiceRoom();
      setMicrophoneConnected(false);
      unsubscribers.forEach(unsub => unsub());
    };
  }, [gameState?.roomId]);

  const updateVoicePermission = useCallback((phase: GamePhase) => {
    const nightPermission = myFaction === 'mafia' ? 'mafia-only' : 'restricted';
    const discussionPermission = alive ? 'living-public' : 'restricted';

    const permissions: VoicePermissions = {
      lobby: 'public',
      roleReveal: 'restricted',
      night: nightPermission as 'mafia-only',
      morning: 'moderator',
      discussion: discussionPermission as 'living-public',
      voting: 'configured',
      spectator: 'separate',
      results: 'public',
    };

    // Map GamePhase to VoicePermissions keys
    const phaseMap: Record<GamePhase, keyof VoicePermissions> = {
      'lobby': 'lobby',
      'role-assignment': 'roleReveal',
      'role-reveal': 'roleReveal',
      'night': 'night',
      'dawn': 'morning',
      'morning': 'morning',
      'discussion': 'discussion',
      'voting': 'voting',
      'revoting': 'voting',
      'elimination': 'morning',
      'win-evaluation': 'morning',
      'results': 'results',
      'rematch': 'results',
    };

    // Map VoicePermissions values to game store voicePermission type
    const permissionToStore = (perm: VoicePermissions[keyof VoicePermissions]): 'public' | 'private' | 'restricted' | 'moderator' => {
      switch (perm) {
        case 'public': return 'public';
        case 'restricted': return 'restricted';
        case 'moderator': return 'moderator';
        case 'mafia-only': return 'restricted';
        case 'living-public': return 'public';
        case 'configured': return 'public';
        case 'separate': return 'restricted';
        default: return 'restricted';
      }
    };

    const mappedPhase = phaseMap[phase] || 'roleReveal';
    setVoicePermission(permissionToStore(permissions[mappedPhase]));
    voiceService.setPermissions(permissions);
  }, [myFaction, alive, setVoicePermission]);

  const handleMicToggle = () => {
    const { handleContextualMicToggle } = require('../services/micToggleHelper');
    handleContextualMicToggle(setMicrophoneMuted).catch(() => {});
  };

  const handleSendChat = () => {
    if (chatInput.trim()) {
      socketService.sendChatMessage(activeChannel, chatInput.trim());
      setChatInput('');
    }
  };

  const handleConfirmAction = () => {
    if (pendingAction && selectedTarget) {
      const action = {
        type: pendingAction,
        actorId: myPlayerId!,
        targetId: selectedTarget,
        timestamp: Date.now(),
        resolved: false,
      };
      submitNightAction(action);
      socketService.submitNightAction(action);
      setPendingAction(null);
      setSelectedTarget(null);
      setActionConfirmed(true);
      setTimeout(() => setActionConfirmed(false), 1000);
    }
  };

  const handleVote = (targetId: string | 'abstain') => {
    submitVote(targetId);
    socketService.castVote(targetId);
    clearVote();
  };

  const handleConfirmVote = () => {
    if (myVoteTarget) {
      confirmVoteStore();
      socketService.confirmVote();
    }
  };

  const handleRoleCardPress = () => {
    setShowRoleCard(true);
    roleCardScale.value = withSpring(1, { damping: 15, stiffness: 150 });
  };

  const handleRoleCardClose = () => {
    roleCardScale.value = withTiming(0.8, { duration: 200, easing: Easings.smoothIn });
    setTimeout(() => setShowRoleCard(false), 200);
  };

  // Render phase-specific content
  const renderPhaseContent = () => {
    switch (currentPhase) {
      case 'role-reveal':
        return null; // Handled by RoleRevealScreen
      case 'night':
        return renderNightPhase();
      case 'dawn':
      case 'morning':
        return renderMorningPhase();
      case 'discussion':
        return renderDiscussionPhase();
      case 'voting':
      case 'revoting':
        return renderVotingPhase();
      case 'elimination':
        return renderEliminationPhase();
      case 'results':
        return renderResultsPhase();
      default:
        return renderWaitingPhase();
    }
  };

  const renderNightPhase = () => {
    if (!alive) {
      return (
        <Box style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: Theme.spacing.xl }}>
          <Icon name="account-off" size="xxl" color="textMuted" />
          <Text variant="sectionHeading" style={{ marginTop: Theme.spacing.lg, color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
            You have been eliminated
          </Text>
          <Text variant="body" style={{ color: Theme.semanticColors.textMuted, textAlign: 'center', marginTop: Theme.spacing.md }}>
            Watch as the night unfolds...
          </Text>
        </Box>
      );
    }

    const validActions = getValidNightActions();
    if (validActions.length === 0) {
      return (
        <Box style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: Theme.spacing.xl }}>
          <Icon name="moon-waning-crescent" size="xxl" color="brandPrimary" />
          <Text variant="sectionHeading" style={{ marginTop: Theme.spacing.lg, color: Theme.semanticColors.textPrimary, textAlign: 'center' }}>
            Night Falls
          </Text>
          <Text variant="body" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center', marginTop: Theme.spacing.md }}>
            You have no night action. Rest quietly.
          </Text>
        </Box>
      );
    }

    return (
      <ActionPanel
        phase="night"
        role={myRole!}
        validActions={validActions}
        validTargets={getValidTargets(validActions[0])}
        selectedTarget={selectedTarget}
        onTargetSelect={setSelectedTarget}
        onActionSelect={setPendingAction}
        pendingAction={pendingAction}
        actionConfirmed={actionConfirmed}
        onConfirm={handleConfirmAction}
        timeRemaining={timeRemaining}
        myFaction={myFaction!}
      />
    );
  };

  const renderMorningPhase = () => {
    const eliminated = gameState?.eliminatedPlayers.filter(id => {
      const event = gameState.events.find(e => e.targetId === id && e.type === 'player-died' && e.round === gameState!.round);
      return event;
    }) || [];

    return (
      <Box style={{ flex: 1, padding: Theme.spacing.lg }}>
        <PhaseHeader
          phase="morning"
          round={gameState?.round || 1}
          timeRemaining={timeRemaining}
          title="Morning Announcement"
        />

        <ScrollView style={{ flex: 1 }} showsVerticalScrollIndicator={false}>
          <Box style={{ gap: Theme.spacing.lg }}>

            {eliminated.length > 0 ? (
              <Box style={{ gap: Theme.spacing.md }}>
                <Text variant="sectionHeading" style={{ color: Theme.semanticColors.faction.mafia.primary }}>
                  Eliminated This Night
                </Text>
                {eliminated.map(playerId => {
                  const player = gameState?.players.get(playerId);
                  return player ? (
                    <Box
                      key={playerId}
                      style={{
                        flexDirection: 'row',
                        alignItems: 'center',
                        padding: Theme.spacing.md,
                        backgroundColor: Theme.semanticColors.surface,
                        borderRadius: Theme.borderRadius.lg,
                        borderWidth: Theme.borderWidth.thin,
                        borderColor: getFactionColor(player.faction),
                      }}
                    >
                      <Avatar
                        size="lg"
                        avatar={player.avatar as any}
                        initials={player.initials}
                        faction={player.faction}
                        status={player.alive ? 'alive' : 'eliminated'}
                      />
                      <Box style={{ flex: 1, marginLeft: Theme.spacing.md }}>
                        <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
                          {player.nickname}
                        </Text>
                        <Text variant="labelSmall" style={{ color: getFactionColor(player.faction), textTransform: 'uppercase' }}>
                          {getFactionLabel(player.faction)}
                        </Text>
                      </Box>
                      <Icon name="skull" size="lg" color="status.error" />
                    </Box>
                  ) : null;
                })}
              </Box>
            ) : (
              <Box
                style={{
                  padding: Theme.spacing.xl,
                  backgroundColor: Theme.semanticColors.faction.town.primary + '20',
                  borderRadius: Theme.borderRadius.lg,
                  borderWidth: Theme.borderWidth.thin,
                  borderColor: Theme.semanticColors.faction.town.primary,
                  alignItems: 'center',
                }}
              >
                <Icon name="shield-check" size="xxl" color="faction-town-primary" />
                <Text variant="sectionHeading" style={{ marginTop: Theme.spacing.md, color: Theme.semanticColors.faction.town.primary, textAlign: 'center' }}>
                  Peaceful Night
                </Text>
                <Text variant="body" style={{ color: Theme.semanticColors.textSecondary, textAlign: 'center', marginTop: Theme.spacing.sm }}>
                  No one was eliminated during the night.
                </Text>
              </Box>
            )}

            {/* Night events summary */}
            {gameState?.events
              .filter(e => e.round === gameState!.round && e.phase === 'night' && e.public)
              .map(event => (
                <Box
                  key={event.id}
                  style={{
                    padding: Theme.spacing.md,
                    backgroundColor: Theme.semanticColors.surfaceOverlay,
                    borderRadius: Theme.borderRadius.md,
                    borderWidth: Theme.borderWidth.hairline,
                    borderColor: Theme.semanticColors.borderDefault,
                  }}
                >
                  <Text variant="bodySmall" style={{ color: Theme.semanticColors.textSecondary }}>
                    {formatEventDescription(event)}
                  </Text>
                </Box>
              ))}

          </Box>
        </ScrollView>
      </Box>
    );
  };

  const renderDiscussionPhase = () => (
    <Box style={{ flex: 1, flexDirection: 'column' }}>
      <PhaseHeader
        phase="discussion"
        round={gameState?.round || 1}
        timeRemaining={timeRemaining}
        title="Discussion"
      />

      <Box style={{ flex: 1, flexDirection: 'row' }}>
        {/* Player list */}
        <Box style={{ width: 280, borderRightWidth: Theme.borderWidth.hairline, borderRightColor: Theme.semanticColors.borderDefault }}>
          <PlayerList
            players={getAlivePlayers()}
            myPlayerId={myPlayerId}
            showRole={false}
            showSpeaking={true}
            speakingPlayers={speakingPlayers}
            variant="gameplay"
          />
        </Box>

        {/* Chat panel */}
        <Box style={{ flex: 1, flexDirection: 'column' }}>
          <ChatPanel
            messages={getChatMessages()}
            activeChannel={activeChannel}
            onChannelChange={setActiveChannel}
            onSendMessage={handleSendChat}
            inputValue={chatInput}
            onInputChange={setChatInput}
            voicePermission={voicePermission}
            myPlayerId={myPlayerId}
            speakingPlayers={speakingPlayers}
            microphoneMuted={microphoneMuted}
            onMicToggle={handleMicToggle}
          />
        </Box>
      </Box>
    </Box>
  );

  const renderVotingPhase = () => (
    <Box style={{ flex: 1, padding: Theme.spacing.lg }}>
      <PhaseHeader
        phase={revoteActive ? 'revoting' : 'voting'}
        round={gameState?.round || 1}
        timeRemaining={timeRemaining}
        title={revoteActive ? 'Revoting - Tie Breaker' : 'Voting'}
      />

      <VotingCard
        candidates={votingCandidates.map(id => {
          const player = gameState?.players.get(id);
          return player ? {
            id: player.id,
            name: player.nickname,
            avatar: player.avatar,
            initials: player.initials,
            isSelf: player.id === myPlayerId,
            alive: player.alive,
          } : null;
        }).filter(Boolean) as any[]}
        myVote={myVoteTarget}
        voteWeight={voteWeight}
        revoteActive={revoteActive}
        tiedCandidates={tiedCandidates}
        onVote={handleVote}
        onConfirm={handleConfirmVote}
        timeRemaining={timeRemaining}
        disabled={!alive}
      />

      <Box style={{ marginTop: Theme.spacing.lg, flex: 1 }}>
        <Text variant="sectionHeading" style={{ color: Theme.semanticColors.textSecondary, marginBottom: Theme.spacing.md }}>
          Alive Players
        </Text>
        <PlayerList
          players={getAlivePlayers()}
          myPlayerId={myPlayerId}
          showRole={false}
          showSpeaking={true}
          speakingPlayers={speakingPlayers}
          variant="compact"
        />
      </Box>
    </Box>
  );

  const renderEliminationPhase = () => {
    const eliminatedPlayer = gameResults?.eliminatedPlayer;
    if (!eliminatedPlayer) return renderWaitingPhase();

    const roleData = getRoleData(eliminatedPlayer.role);

    return (
      <Box style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: Theme.spacing.xl }}>
        <RoleCard
          role={roleData}
          variant="results"
          reveal={true}
        />
        <Text variant="cinematicSubtext" style={{ marginTop: Theme.spacing.xl, color: Theme.semanticColors.brandPrimary, textAlign: 'center' }}>
          {eliminatedPlayer.votes} vote{eliminatedPlayer.votes !== 1 ? 's' : ''} cast
        </Text>
      </Box>
    );
  };

  const renderResultsPhase = () => {
    if (!gameResults) return renderWaitingPhase();

    return (
      <Box style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: Theme.spacing.xl }}>
        <Icon
          name={getVictoryIcon(gameResults.winningFaction)}
          size="xxl"
          color={getVictoryColor(gameResults.winningFaction)}
        />
        <Text
          variant="cinematicAnnouncement"
          style={{
            marginTop: Theme.spacing.lg,
            color: getVictoryColor(gameResults.winningFaction),
            textAlign: 'center',
          }}
        >
          {getVictoryTitle(gameResults.winningFaction)}
        </Text>

        {gameResults.personalVictories.length > 0 && (
          <Box style={{ marginTop: Theme.spacing.xl, gap: Theme.spacing.md, width: '100%', maxWidth: 300 }}>
            <Text variant="sectionHeading" style={{ color: Theme.semanticColors.brandPrimary, textAlign: 'center' }}>
              Personal Victories
            </Text>
            {gameResults.personalVictories.map((pv, i) => {
              const playersArray = gameResults.finalState?.players ? Array.from(gameResults.finalState.players.values()) : [];
              const player = playersArray.find((p: any) => p.id === pv.playerId);
              return (
                <Box
                  key={i}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    padding: Theme.spacing.md,
                    backgroundColor: Theme.semanticColors.surface,
                    borderRadius: Theme.borderRadius.lg,
                    borderWidth: Theme.borderWidth.thin,
                    borderColor: Theme.semanticColors.brandPrimary,
                  }}
                >
                  <Avatar
                    size="md"
                    initials={player?.initials || '??'}
                    faction={player?.faction || 'neutral'}
                  />
                  <Box style={{ flex: 1, marginLeft: Theme.spacing.md }}>
                    <Text variant="body" style={{ color: Theme.semanticColors.textPrimary }}>
                      {player?.nickname || 'Player'}
                    </Text>
                    <Text variant="labelSmall" style={{ color: Theme.semanticColors.brandPrimary, textTransform: 'uppercase' }}>
                      {getPersonalVictoryLabel(pv.condition)}
                    </Text>
                  </Box>
                  <Icon name="trophy" size="lg" color="brandPrimary" />
                </Box>
              );
            })}
          </Box>
        )}

        <Box style={{ marginTop: Theme.spacing.xl, flexDirection: 'row', gap: Theme.spacing.md }}>
          <Button variant="primary" size="lg" label="Rematch" onPress={() => socketService.requestRematch()} />
          <Button variant="secondary" size="lg" label="Lobby" onPress={() => { resetGame(); navigation.goBack(); }} />
        </Box>
      </Box>
    );
  };

  const renderWaitingPhase = () => (
    <Box style={{ flex: 1, alignItems: 'center', justifyContent: 'center', padding: Theme.spacing.xl }}>
      <PhaseIndicator phase={currentPhase} variant="full" />
      <Text variant="sectionHeading" style={{ marginTop: Theme.spacing.lg, color: Theme.semanticColors.textSecondary, textAlign: 'center' }}>
        {getPhaseLabel(currentPhase)}
      </Text>
      <Countdown duration={timeRemaining} variant="large" style={{ marginTop: Theme.spacing.lg }} />
      <Text variant="body" style={{ color: Theme.semanticColors.textMuted, textAlign: 'center', marginTop: Theme.spacing.md }}>
        Waiting for {currentPhase} phase...
      </Text>
    </Box>
  );

  const getValidNightActions = (): NightActionType[] => {
    if (!myRole) return [];
    const actions: Record<RoleId, NightActionType[]> = {
      citizen: [],
      police: ['police-investigate'],
      doctor: ['doctor-protect'],
      mayor: ['mayor-reveal'],
      vigilante: ['vigilante-kill'],
      spy: ['spy-intel'],
      mafia: ['mafia-kill'],
      jester: [],
      assassin: ['assassin-kill'],
      survivor: ['survivor-protect'],
      executioner: [],
    };
    return actions[myRole] || [];
  };

  const getValidTargets = (actionType: NightActionType): string[] => {
    if (!gameState) return [];
    const players = Array.from(gameState.players.values()).filter(p => p.alive && p.id !== myPlayerId);

    switch (actionType) {
      case 'mafia-kill':
        return players.filter(p => p.faction !== 'mafia').map(p => p.id);
      case 'assassin-kill':
      case 'vigilante-kill':
        return players.map(p => p.id);
      case 'doctor-protect':
        return Array.from(gameState.players.values()).filter(p => p.alive).map(p => p.id);
      case 'survivor-protect':
        return alive ? [myPlayerId!] : [];
      case 'police-investigate':
        return players.map(p => p.id);
      default:
        return [];
    }
  };

  const getAlivePlayers = (): GamePlayer[] => {
    if (!gameState) return [];
    return Array.from(gameState.players.values()).filter(p => p.alive);
  };

  const getChatMessages = (): ChatMessage[] => {
    return chatMessages.get(activeChannel) || [];
  };

  const getFactionColor = (faction: Faction): string => {
    switch (faction) {
      case 'town': return Theme.semanticColors.faction.town.primary;
      case 'mafia': return Theme.semanticColors.faction.mafia.primary;
      case 'neutral': return Theme.semanticColors.faction.neutral.primary;
      default: return Theme.semanticColors.brandPrimary;
    }
  };

  const getFactionLabel = (faction: Faction): string => {
    switch (faction) {
      case 'town': return 'Town';
      case 'mafia': return 'Mafia';
      case 'neutral': return 'Neutral';
      default: return 'Unknown';
    }
  };

  const formatEventDescription = (event: any): string => {
    const actor = gameState?.players.get(event.actorId || '');
    const target = gameState?.players.get(event.targetId || '');
    const actorName = actor?.nickname || 'Someone';
    const targetName = target?.nickname || 'someone';

    switch (event.type) {
      case 'player-died':
        return `${targetName} was eliminated during the night.`;
      case 'night-action':
        return `${actorName} performed a night action.`;
      default:
        return 'An event occurred.';
    }
  };

  const getVictoryIcon = (faction?: Faction): IconName => {
    switch (faction) {
      case 'town': return 'shield-check';
      case 'mafia': return 'dagger';
      case 'neutral': return 'skull';
      default: return 'help-circle';
    }
  };

  const getVictoryColor = (faction?: Faction): string => {
    switch (faction) {
      case 'town': return Theme.semanticColors.faction.town.primary;
      case 'mafia': return Theme.semanticColors.faction.mafia.primary;
      case 'neutral': return Theme.semanticColors.faction.neutral.primary;
      default: return Theme.semanticColors.brandPrimary;
    }
  };

  const getVictoryTitle = (faction?: Faction): string => {
    switch (faction) {
      case 'town': return 'Town Victory';
      case 'mafia': return 'Mafia Victory';
      case 'neutral': return 'Assassin Victory';
      default: return 'Draw';
    }
  };

  const getPersonalVictoryLabel = (condition: string): string => {
    switch (condition) {
      case 'jester': return 'Jester - Voted Out';
      case 'survivor': return 'Survivor - Survived';
      case 'executioner': return 'Executioner - Target Eliminated';
      default: return condition;
    }
  };

  const getPhaseLabel = (phase: GamePhase): string => {
    const labels: Record<GamePhase, string> = {
      'lobby': 'Lobby',
      'role-assignment': 'Assigning Roles',
      'role-reveal': 'Role Reveal',
      'night': 'Night Phase',
      'dawn': 'Dawn',
      'morning': 'Morning',
      'discussion': 'Discussion',
      'voting': 'Voting',
      'revoting': 'Revoting',
      'elimination': 'Elimination',
      'win-evaluation': 'Evaluating',
      'results': 'Results',
      'rematch': 'Rematch',
    };
    return labels[phase] || phase;
  };

  // Helper to convert Role to RoleCard RoleData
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

  // Render main layout
  const sceneVariant =
    currentPhase === 'night' || currentPhase === 'dawn'
      ? 'night'
      : currentPhase === 'morning' || currentPhase === 'discussion'
      ? 'morning'
      : 'city-skyline';

  return (
    <View style={{ flex: 1, backgroundColor: Theme.semanticColors.background, paddingTop: insets.top, paddingBottom: insets.bottom }}>
      {/* Subtle phase-specific atmospheric backdrop */}
      <View style={[StyleSheet.absoluteFillObject, { opacity: 0.25 }]} pointerEvents="none">
        <NoirScene variant={sceneVariant} height={240} />
        <AtmosphericVfx
          variant={currentPhase === 'night' ? 'rain' : 'motes'}
          height={240}
        />
      </View>

      {/* Spectator status banner when eliminated */}
      {!alive && currentPhase !== 'lobby' && currentPhase !== 'results' ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: Theme.spacing.sm,
            paddingHorizontal: Theme.spacing.lg,
            paddingVertical: Theme.spacing.xs,
            backgroundColor: Theme.semanticColors.surface,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <Icon name="eye" size={16} color="textSecondary" />
          <Text variant="labelXSmall" color="textSecondary" style={{ flex: 1 }}>
            Spectator Mode • Observing public phases only
          </Text>
        </View>
      ) : null}

      {/* Compact contextual role & phase objective strip */}
      {myRole && currentPhase !== 'lobby' && currentPhase !== 'role-reveal' && currentPhase !== 'results' ? (
        <TouchableOpacity
          onPress={() => setShowRoleCard(true)}
          activeOpacity={0.75}
          accessibilityRole="button"
          accessibilityLabel="View my role and objective"
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: Theme.spacing.sm,
            paddingHorizontal: Theme.spacing.lg,
            paddingVertical: Theme.spacing.xs,
            backgroundColor: Theme.semanticColors.surfaceOverlay,
            borderBottomWidth: Theme.borderWidth.hairline,
            borderBottomColor: Theme.semanticColors.borderSubtle,
          }}
        >
          <View
            style={{
              width: 3,
              height: 18,
              backgroundColor: getFactionColor(myFaction || 'town'),
              borderRadius: 1,
            }}
          />
          <Text variant="labelSmall" style={{ color: Theme.semanticColors.textPrimary, fontWeight: '600' }}>
            {getRoleData(myRole).name}
          </Text>
          <Text variant="labelXSmall" style={{ color: Theme.semanticColors.textSecondary, flex: 1 }} numberOfLines={1}>
            {!alive
              ? 'Eliminated — observing match'
              : currentPhase === 'night'
              ? getValidNightActions().length > 0
                ? 'Select a target for your night action'
                : 'No night action — wait for morning'
              : currentPhase === 'discussion'
              ? 'Discuss clues and share suspicions'
              : currentPhase === 'voting' || currentPhase === 'revoting'
              ? 'Cast your vote or abstain'
              : 'Review phase updates'}
          </Text>
          <Icon name="chevron-right" size={14} color="textTertiary" />
        </TouchableOpacity>
      ) : null}

      {/* Animated phase content */}
      <Animated.View style={[animatedPhaseStyle, { flex: 1 }]}>
        {renderPhaseContent()}
      </Animated.View>

      {/* Role card overlay */}
      {showRoleCard && myRole && (
        <Animated.View
          style={[
            StyleSheet.absoluteFillObject,
            animatedRoleCardStyle,
            { backgroundColor: 'rgba(0,0,0,0.85)', justifyContent: 'center', alignItems: 'center', zIndex: 100 }
          ]}
          onTouchStart={handleRoleCardClose}
        >
          <RoleCard
            role={getRoleData(myRole)}
            variant="gameplay"
            reveal={true}
          />
        </Animated.View>
      )}

      {/* Persistent non-overlapping footer bar */}
      {currentPhase !== 'lobby' && currentPhase !== 'role-reveal' && (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: Theme.spacing.md,
            paddingHorizontal: Theme.spacing.lg,
            paddingVertical: Theme.spacing.sm,
            borderTopWidth: Theme.borderWidth.hairline,
            borderTopColor: Theme.semanticColors.borderSubtle,
            backgroundColor: Theme.semanticColors.background,
          }}
        >
          <View style={{ flex: 1 }}>
            <MicrophoneControl
              muted={microphoneMuted}
              connected={microphoneConnected}
              speaking={speakingPlayers.has(myPlayerId!)}
              onToggle={handleMicToggle}
              permission={voicePermission}
            />
          </View>
          {myRole ? (
            <TouchableOpacity
              onPress={() => setShowRoleCard(true)}
              activeOpacity={0.75}
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: 6,
                paddingHorizontal: Theme.spacing.md,
                minHeight: 44,
                borderRadius: Theme.borderRadius.md,
                backgroundColor: Theme.semanticColors.surface,
                borderWidth: Theme.borderWidth.hairline,
                borderColor: Theme.semanticColors.borderDefault,
              }}
              accessibilityLabel="View my private role"
            >
              <Icon name="eye" size={16} color="brandPrimary" />
              <Text variant="labelSmall" color="brandPrimary">
                My Role
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}
    </View>
  );
}