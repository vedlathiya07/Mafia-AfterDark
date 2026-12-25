/**
 * Mafia: After Dark - Game Store
 * Zustand store for game state management
 */

import { create } from 'zustand';
import { subscribeWithSelector } from 'zustand/middleware';
import { GameState, GamePhase, GamePlayer, Room, RoomSettings, RoleId, Faction, NightAction, NightActionType, Vote, GameEvent, PersonalVictory, ChatMessage, ChatChannel, ActiveMatchSnapshotDTO } from '@mafia-after-dark/shared';
import { socketService } from '../services/socketService';

export type VoiceConnectionStatus =
  | 'idle'
  | 'connecting'
  | 'connected'
  | 'reconnecting'
  | 'permission-required'
  | 'unavailable';

export interface GameStoreState {
  // Room state
  currentRoom: Room | null;
  roomCode: string | null;
  isHost: boolean;
  myPlayerId: string | null;

  // Game state
  gameState: GameState | null;
  matchSnapshot: ActiveMatchSnapshotDTO | null;
  currentPhase: GamePhase;
  phaseEndsAt: number;
  timeRemaining: number;
  availableNightActions: NightActionType[];
  validNightTargets: string[];
  actionSubmissionState: 'idle' | 'selected' | 'submitting' | 'accepted' | 'rejected' | 'expired';
  actionFeedback: string | null;
  voteLocked: boolean;
  mafiaTeammateIds: string[];
  investigationResults: Array<{ targetId: string; targetName: string; faction: Faction; round: number }>;
  morningAnnouncement: ActiveMatchSnapshotDTO['morningAnnouncement'] | null;
  latestElimination: ActiveMatchSnapshotDTO['latestElimination'] | null;

  // Player state
  myRole: RoleId | null;
  myFaction: Faction | null;
  alive: boolean;
  myVoteTarget: string | null;
  myNightAction: NightAction | null;
  voteWeight: number;

  // Aliases for backward compatibility
  nightAction: NightAction | null;
  vote: string | null;
  phaseDeadline: number;
  messages: Map<string, ChatMessage[]>;
  addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => void;
  setActiveChannel: (channel: ChatChannel) => void;
  toggleReady: () => void;
  startGame: () => void;
  leaveRoom: () => void;

  // UI state
  showRoleReveal: boolean;
  roleRevealComplete: boolean;
  selectedTarget: string | null;
  votingCandidates: string[];
  revoteActive: boolean;
  tiedCandidates: string[];

  // Communication
  microphoneMuted: boolean;
  microphoneConnected: boolean;
  voiceConnectionState: VoiceConnectionStatus;
  speakingPlayers: Set<string>;
  chatMessages: Map<string, ChatMessage[]>;
  activeChannel: ChatChannel;
  voicePermission: 'public' | 'private' | 'restricted' | 'moderator';

  // Results
  gameResults: {
    winningFaction?: Faction;
    personalVictories: PersonalVictory[];
    finalState: GameState | null;
    eliminatedPlayer?: { id: string; role: RoleId; faction: Faction; votes: number };
  } | null;

  // Actions
  setRoom: (room: Room) => void;
  setRoomCode: (code: string) => void;
  setHost: (isHost: boolean) => void;
  setMyPlayerId: (id: string) => void;
  updateRoomSettings: (settings: Partial<RoomSettings>) => void;
  addPlayer: (player: any) => void;
  removePlayer: (playerId: string) => void;
  updatePlayer: (playerId: string, updates: Partial<any>) => void;
  setPlayerReady: (playerId: string, ready: boolean) => void;

  setGameState: (state: GameState) => void;
  applyMatchSnapshot: (snapshot: ActiveMatchSnapshotDTO) => void;
  setActionSubmissionState: (state: 'idle' | 'selected' | 'submitting' | 'accepted' | 'rejected' | 'expired', feedback?: string | null) => void;
  setAvailableNightActions: (actions: NightActionType[], validTargets: string[]) => void;
  setMorningAnnouncement: (announcement: ActiveMatchSnapshotDTO['morningAnnouncement'] | null) => void;
  setVoteLocked: (locked: boolean) => void;
  setPhase: (phase: GamePhase) => void;
  setPhaseEndsAt: (timestamp: number) => void;
  setTimeRemaining: (seconds: number) => void;
  tickTimer: () => void;

  setMyRole: (role: RoleId, faction: Faction) => void;
  setAlive: (alive: boolean) => void;
  setVoteWeight: (weight: number) => void;
  setMyVoteTarget: (targetId: string | null) => void;
  setMyNightAction: (action: NightAction | null) => void;
  confirmVote: () => void;

  // Aliases for backward compatibility
  submitNightAction: (action: NightAction) => void;
  submitVote: (targetId: string | 'abstain') => void;
  clearVote: () => void;

  setShowRoleReveal: (show: boolean) => void;
  setRoleRevealComplete: (complete: boolean) => void;
  setSelectedTarget: (targetId: string | null) => void;
  setVotingCandidates: (candidates: string[]) => void;
  setRevoteActive: (active: boolean, tied?: string[]) => void;

  setMicrophoneMuted: (muted: boolean) => void;
  setMicrophoneConnected: (connected: boolean) => void;
  setVoiceConnectionState: (state: VoiceConnectionStatus) => void;
  setSpeaking: (playerId: string, speaking: boolean) => void;

  addChatMessage: (channel: string, message: ChatMessage) => void;
  setChatHistory: (channel: string, messages: ChatMessage[]) => void;
  setVoicePermission: (permission: 'public' | 'private' | 'restricted' | 'moderator') => void;

  setGameResults: (results: any) => void;
  clearGameResults: () => void;

  resetGame: () => void;
  resetAll: () => void;
}

const initialState = {
  currentRoom: null,
  roomCode: null,
  isHost: false,
  myPlayerId: null,
  gameState: null,
  matchSnapshot: null,
  currentPhase: 'lobby' as GamePhase,
  phaseEndsAt: 0,
  timeRemaining: 0,
  availableNightActions: [] as NightActionType[],
  validNightTargets: [] as string[],
  actionSubmissionState: 'idle' as 'idle' | 'selected' | 'submitting' | 'accepted' | 'rejected' | 'expired',
  actionFeedback: null as string | null,
  voteLocked: false,
  mafiaTeammateIds: [] as string[],
  investigationResults: [] as Array<{ targetId: string; targetName: string; faction: Faction; round: number }>,
  morningAnnouncement: null as ActiveMatchSnapshotDTO['morningAnnouncement'] | null,
  latestElimination: null as ActiveMatchSnapshotDTO['latestElimination'] | null,
  myRole: null,
  myFaction: null,
  alive: true,
  myVoteTarget: null,
  myNightAction: null,
  voteWeight: 1,
  showRoleReveal: false,
  roleRevealComplete: false,
  selectedTarget: null,
  votingCandidates: [],
  revoteActive: false,
  tiedCandidates: [],
  microphoneMuted: true,
  microphoneConnected: false,
  voiceConnectionState: 'idle' as VoiceConnectionStatus,
  speakingPlayers: new Set<string>(),
  chatMessages: new Map<string, ChatMessage[]>(),
  activeChannel: 'public' as ChatChannel,
  voicePermission: 'public' as 'public' | 'private' | 'restricted' | 'moderator',
  gameResults: null,
  // Aliases
  nightAction: null,
  vote: null,
  phaseDeadline: 0,
  messages: new Map<string, ChatMessage[]>(),
};

export const useGameStore = create<GameStoreState>()(
  subscribeWithSelector((set, get) => ({
    ...initialState,

    // Room actions
    setRoom: (room) =>
      set((state) => {
        if (
          state.currentRoom &&
          state.currentRoom.id === room.id &&
          state.currentRoom.revision !== undefined &&
          room.revision !== undefined &&
          room.revision < state.currentRoom.revision
        ) {
          return state;
        }
        return {
          currentRoom: room,
          roomCode: room.code,
          isHost: room.hostId === state.myPlayerId,
        };
      }),
    setRoomCode: (code) => set({ roomCode: code }),
    setHost: (isHost) => set({ isHost }),
    setMyPlayerId: (id) => set({ myPlayerId: id }),
    updateRoomSettings: (settings) => set((state) => ({
      currentRoom: state.currentRoom ? { ...state.currentRoom, settings: { ...state.currentRoom.settings, ...settings } } : null,
    })),
    addPlayer: (player) => set((state) => ({
      currentRoom: state.currentRoom ? {
        ...state.currentRoom,
        players: new Map(state.currentRoom.players).set(player.id, player),
      } : null,
    })),
    removePlayer: (playerId) => set((state) => {
      if (!state.currentRoom) return state;
      const newPlayers = new Map(state.currentRoom.players);
      newPlayers.delete(playerId);
      return { currentRoom: { ...state.currentRoom, players: newPlayers } };
    }),
    updatePlayer: (playerId, updates) => set((state) => {
      if (!state.currentRoom) return state;
      const player = state.currentRoom.players.get(playerId);
      if (!player) return state;
      const newPlayers = new Map(state.currentRoom.players);
      newPlayers.set(playerId, { ...player, ...updates });
      return { currentRoom: { ...state.currentRoom, players: newPlayers } };
    }),
    setPlayerReady: (playerId, ready) => set((state) => {
      if (!state.currentRoom) return state;
      const player = state.currentRoom.players.get(playerId);
      if (!player) return state;
      const newPlayers = new Map(state.currentRoom.players);
      newPlayers.set(playerId, { ...player, isReady: ready });
      return { currentRoom: { ...state.currentRoom, players: newPlayers } };
    }),

    // Game actions
    setGameState: (gameState) => set({ gameState }),
    setPhase: (phase) => set({ currentPhase: phase }),
    setPhaseEndsAt: (timestamp) => set({ phaseEndsAt: timestamp, timeRemaining: Math.max(0, Math.ceil((timestamp - Date.now()) / 1000)) }),
    setTimeRemaining: (seconds) => set({ timeRemaining: seconds }),
    tickTimer: () => set((state) => ({ timeRemaining: Math.max(0, state.timeRemaining - 1) })),

    // Player actions
    setMyRole: (role, faction) => set({ myRole: role, myFaction: faction }),
    setAlive: (alive) => set({ alive }),
    setVoteWeight: (weight) => set({ voteWeight: weight }),
    setMyVoteTarget: (targetId) => set({ myVoteTarget: targetId }),
    setMyNightAction: (action) => set({ myNightAction: action }),
    confirmVote: () => set((state) => {
      if (state.gameState && state.myVoteTarget) {
        const newVotes = new Map(state.gameState.votes);
        newVotes.set(state.myPlayerId!, {
          voterId: state.myPlayerId!,
          targetId: state.myVoteTarget,
          weight: state.voteWeight,
          timestamp: Date.now(),
          locked: true,
        });
        return { gameState: { ...state.gameState, votes: newVotes } };
      }
      return state;
    }),

    // Aliases for backward compatibility
    submitNightAction: (action) => set({ myNightAction: action, nightAction: action }),
    submitVote: (targetId) => set({ myVoteTarget: targetId === 'abstain' ? null : targetId, vote: targetId === 'abstain' ? null : targetId }),
    clearVote: () => set({ myVoteTarget: null, vote: null }),

    // Alias methods
    addMessage: (message: Omit<ChatMessage, 'id' | 'timestamp'>) => set((state) => {
      const newMessages = new Map(state.chatMessages);
      const channelMessages = newMessages.get('public') || [];
      newMessages.set('public', [...channelMessages, { ...message, id: `msg-${Date.now()}`, timestamp: Date.now() } as ChatMessage]);
      return { chatMessages: newMessages, messages: newMessages };
    }),
    toggleReady: () => {
      socketService.toggleReady();
      set((state) => {
        if (!state.currentRoom || !state.myPlayerId) return state;
        const player = state.currentRoom.players.get(state.myPlayerId);
        if (!player) return state;
        const newPlayers = new Map(state.currentRoom.players);
        newPlayers.set(state.myPlayerId!, { ...player, isReady: !player.isReady });
        return { currentRoom: { ...state.currentRoom, players: newPlayers } };
      });
    },
    startGame: () => {
      socketService.startGame();
      set(() => ({ currentPhase: 'role-assignment' as GamePhase }));
    },
    leaveRoom: () => {
      socketService.leaveRoom();
      set(() => ({
        currentRoom: null,
        roomCode: null,
        currentPhase: 'lobby' as GamePhase,
        myPlayerId: null,
      }));
    },

    // UI actions
    setActionSubmissionState: (actionSubmissionState, feedback = null) =>
      set({ actionSubmissionState, actionFeedback: feedback }),
    setAvailableNightActions: (availableNightActions, validNightTargets) =>
      set({ availableNightActions, validNightTargets }),
    setMorningAnnouncement: (morningAnnouncement) => set({ morningAnnouncement }),
    setVoteLocked: (voteLocked) => set({ voteLocked }),
    applyMatchSnapshot: (snapshot) =>
      set((state) => {
        if (
          state.matchSnapshot &&
          state.matchSnapshot.matchId === snapshot.matchId &&
          snapshot.revision < state.matchSnapshot.revision
        ) {
          return state;
        }
        const phaseChanged =
          !state.matchSnapshot ||
          state.matchSnapshot.phase !== snapshot.phase ||
          state.matchSnapshot.round !== snapshot.round;

        const playersMap = new Map<string, GamePlayer>();
        for (const p of snapshot.players) {
          const isSelf = p.id === snapshot.self.playerId;
          playersMap.set(p.id, {
            id: p.id,
            nickname: p.nickname,
            avatar: p.avatar,
            initials: p.initials,
            role: (isSelf ? snapshot.self.role : p.revealedRole || 'citizen') as RoleId,
            faction: (isSelf ? snapshot.self.faction : p.revealedFaction || 'town') as Faction,
            alive: p.alive,
            voteWeight: isSelf ? snapshot.self.voteWeight : 1,
            abilitiesUsed: {},
            isHost: p.isHost,
            spectatorLevel: 'none',
          });
        }

        const nextGameState: GameState = {
          roomId: snapshot.roomId,
          phase: snapshot.phase,
          round: snapshot.round,
          maxRounds: state.gameState?.maxRounds ?? 8,
          phaseEndsAt: snapshot.phaseEndsAt,
          players: playersMap,
          nightActions: new Map(),
          votes: new Map(),
          eliminatedPlayers: snapshot.players.filter((p) => !p.alive).map((p) => p.id),
          personalVictories: state.gameState?.personalVictories ?? [],
          events: snapshot.morningAnnouncement?.events ?? state.gameState?.events ?? [],
          gameMode: state.currentRoom?.settings.gameMode ?? 'classic',
          revoteCandidates: snapshot.revoteActive ? snapshot.votingCandidates : undefined,
        };

        const remainingSec = Math.max(0, Math.ceil((snapshot.phaseEndsAt - Date.now()) / 1000));

        return {
          matchSnapshot: snapshot,
          gameState: nextGameState,
          myPlayerId: snapshot.self.playerId,
          currentPhase: snapshot.phase,
          phaseEndsAt: snapshot.phaseEndsAt,
          phaseDeadline: snapshot.phaseEndsAt,
          timeRemaining: remainingSec,
          myRole: snapshot.self.role,
          myFaction: snapshot.self.faction,
          alive: snapshot.self.alive,
          voteWeight: snapshot.self.voteWeight,
          availableNightActions: snapshot.self.availableActions,
          validNightTargets: snapshot.self.validTargets,
          myNightAction: snapshot.self.submittedNightAction,
          nightAction: snapshot.self.submittedNightAction,
          myVoteTarget: snapshot.self.submittedVoteTarget,
          vote: snapshot.self.submittedVoteTarget,
          voteLocked: snapshot.self.voteLocked,
          votingCandidates: snapshot.votingCandidates,
          revoteActive: snapshot.revoteActive,
          tiedCandidates: snapshot.revoteActive ? snapshot.votingCandidates : [],
          mafiaTeammateIds: snapshot.self.mafiaTeammateIds,
          investigationResults: snapshot.self.investigationResults,
          morningAnnouncement: snapshot.morningAnnouncement ?? (phaseChanged ? null : state.morningAnnouncement),
          latestElimination: snapshot.latestElimination ?? (phaseChanged ? null : state.latestElimination),
          selectedTarget: phaseChanged ? null : state.selectedTarget,
          actionSubmissionState: snapshot.self.submittedNightAction || snapshot.self.voteLocked
            ? 'accepted'
            : phaseChanged
            ? 'idle'
            : state.actionSubmissionState,
          actionFeedback: phaseChanged ? null : state.actionFeedback,
        };
      }),

    setShowRoleReveal: (show) => set({ showRoleReveal: show }),
    setRoleRevealComplete: (complete) => set({ roleRevealComplete: complete }),
    setSelectedTarget: (targetId) => set({ selectedTarget: targetId }),
    setVotingCandidates: (candidates) => set({ votingCandidates: candidates }),
    setRevoteActive: (active, tied = []) => set({ revoteActive: active, tiedCandidates: tied }),

    // Communication actions
    setMicrophoneMuted: (muted) => set({ microphoneMuted: muted }),
    setMicrophoneConnected: (connected) => set({ microphoneConnected: connected }),
    setVoiceConnectionState: (voiceConnectionState) =>
      set({
        voiceConnectionState,
        microphoneConnected: voiceConnectionState === 'connected',
      }),
    setSpeaking: (playerId, speaking) => set((state) => {
      const newSpeaking = new Set(state.speakingPlayers);
      if (speaking) newSpeaking.add(playerId);
      else newSpeaking.delete(playerId);
      return { speakingPlayers: newSpeaking };
    }),

    // Chat actions
    addChatMessage: (channel, message) => set((state) => {
      const newMessages = new Map(state.chatMessages);
      const channelMessages = newMessages.get(channel) || [];
      newMessages.set(channel, [...channelMessages, message]);
      return { chatMessages: newMessages };
    }),
    setChatHistory: (channel, messages) => set((state) => {
      const newMessages = new Map(state.chatMessages);
      newMessages.set(channel, messages);
      return { chatMessages: newMessages };
    }),
    setActiveChannel: (channel) => set({ activeChannel: channel }),
    setVoicePermission: (permission) => set({ voicePermission: permission }),

    // Results actions
    setGameResults: (results) => set({ gameResults: results }),
    clearGameResults: () => set({ gameResults: null }),

    // Reset actions
    resetGame: () => set((state) => ({
      gameState: null,
      matchSnapshot: null,
      currentPhase: 'lobby',
      phaseEndsAt: 0,
      timeRemaining: 0,
      myRole: null,
      myFaction: null,
      alive: true,
      myVoteTarget: null,
      myNightAction: null,
      voteWeight: 1,
      availableNightActions: [],
      validNightTargets: [],
      actionSubmissionState: 'idle',
      actionFeedback: null,
      voteLocked: false,
      mafiaTeammateIds: [],
      investigationResults: [],
      morningAnnouncement: null,
      latestElimination: null,
      showRoleReveal: false,
      roleRevealComplete: false,
      selectedTarget: null,
      votingCandidates: [],
      revoteActive: false,
      tiedCandidates: [],
      speakingPlayers: new Set(),
      chatMessages: new Map<string, ChatMessage[]>(),
      activeChannel: 'public' as ChatChannel,
      voicePermission: 'public' as 'public' | 'private' | 'restricted' | 'moderator',
      gameResults: null,
    })),
    resetAll: () => set(initialState),
  }))
);

// Selectors for common derived state
export const selectMyPlayer = () => {
  const { gameState, myPlayerId } = useGameStore.getState();
  return gameState?.players.get(myPlayerId!) || null;
};

export const selectAlivePlayers = () => {
  const { gameState } = useGameStore.getState();
  return Array.from(gameState?.players.values() || []).filter(p => p.alive);
};

export const selectPlayersByFaction = (faction: Faction) => {
  const { gameState } = useGameStore.getState();
  return Array.from(gameState?.players.values() || []).filter(p => p.faction === faction && p.alive);
};

export const selectMafiaPlayers = () => selectPlayersByFaction('mafia');
export const selectTownPlayers = () => selectPlayersByFaction('town');
export const selectNeutralPlayers = () => selectPlayersByFaction('neutral');

export const selectPhaseProgress = () => {
  const { phaseEndsAt, timeRemaining } = useGameStore.getState();
  if (phaseEndsAt <= 0) return 0;
  const total = phaseEndsAt - (Date.now() - timeRemaining * 1000);
  if (total <= 0) return 1;
  return 1 - timeRemaining / (total / 1000);
};