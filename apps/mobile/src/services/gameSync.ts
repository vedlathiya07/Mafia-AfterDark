/**
 * Mafia: After Dark - Game Sync Service
 * Bridges Socket.IO events to Zustand stores, audio, voice, haptics, and moderator narration
 */

import ReactNativeHapticFeedback from 'react-native-haptic-feedback';
import {
  Faction,
  GamePhase,
  GameState,
  PersonalVictory,
  PublicRoomDTO,
  RoleId,
  Room,
  RoomPlayer,
  RoomPlayerDTO,
} from '@mafia-after-dark/shared';
import { socketService } from './socketService';
import { moderatorService } from './moderatorService';
import { audioService, SOUND_KEYS } from './audioService';
import { audioSceneManager } from './audioSceneManager';
import { voiceService } from './voiceService';
import { useGameStore } from '../store/gameStore';
import { useProfileStore } from '../store/profileStore';

let initialized = false;
let unsubscribers: Array<() => void> = [];
let lastAnnouncedPhaseKey: string | null = null;

function dtoToRoom(dto: PublicRoomDTO): Room {
  const players = new Map<string, RoomPlayer>();
  for (const p of dto.players) {
    players.set(p.id, dtoToRoomPlayer(p));
  }
  return {
    id: dto.id,
    code: dto.code,
    name: dto.name,
    hostId: dto.hostId,
    settings: dto.settings,
    players,
    state: dto.state,
    revision: dto.revision,
    summary: dto.summary,
    createdAt: dto.createdAt,
  };
}

function dtoToRoomPlayer(p: RoomPlayerDTO): RoomPlayer {
  return {
    id: p.id,
    socketId: p.socketId,
    nickname: p.nickname,
    avatar: p.avatar,
    initials: p.initials,
    isHost: p.isHost,
    isReady: p.isReady,
    isConnected: p.isConnected,
    joinedAt: p.joinedAt,
    alive: p.alive,
    isMuted: p.isMuted,
    isSpeaking: p.isSpeaking,
    spectatorInfo: p.spectatorInfo,
    role: p.role,
    faction: p.faction,
    voteTarget: p.voteTarget,
    nightAction: p.nightAction,
  };
}

function triggerHaptic(type: 'impactLight' | 'impactMedium' | 'notificationSuccess' | 'notificationWarning'): void {
  const { audioSettings } = useProfileStore.getState();
  if (!audioSettings.hapticsEnabled) return;
  try {
    ReactNativeHapticFeedback.trigger(type, {
      enableVibrateFallback: true,
      ignoreAndroidSystemSettings: false,
    });
  } catch {
    // Ignore on unsupported environments/tests
  }
}

export function initGameSync(): () => void {
  if (initialized) {
    return () => teardownGameSync();
  }
  initialized = true;

  unsubscribers = [
    socketService.on('room:created', ({ room, player }) => {
      const store = useGameStore.getState();
      store.setMyPlayerId(player.id);
      store.setRoom(dtoToRoom(room));
      store.setPhase('lobby');
      audioSceneManager.syncToAppState(true, 'lobby').catch(() => {});
      triggerHaptic('notificationSuccess');
      if (useProfileStore.getState().autoJoinVoice !== false) {
        voiceService.joinVoiceRoom(room.id).catch(() => {});
      }
    }),

    socketService.on('room:joined', ({ room, player }) => {
      const store = useGameStore.getState();
      store.setMyPlayerId(player.id);
      store.setRoom(dtoToRoom(room));
      audioSceneManager.syncToAppState(true, room.state === 'playing' ? 'night' : 'lobby').catch(() => {});
      triggerHaptic('impactLight');
      if (useProfileStore.getState().autoJoinVoice !== false) {
        voiceService.joinVoiceRoom(room.id).catch(() => {});
      }
    }),

    socketService.on('room:updated', ({ room }) => {
      const store = useGameStore.getState();
      if (
        store.currentRoom &&
        store.currentRoom.id === room.id &&
        store.currentRoom.revision !== undefined &&
        room.revision !== undefined &&
        room.revision < store.currentRoom.revision
      ) {
        return;
      }
      if (room.players && Array.isArray(room.players)) {
        store.setRoom(dtoToRoom(room as PublicRoomDTO));
      } else if (store.currentRoom && room) {
        if (room.settings) store.updateRoomSettings(room.settings);
        if (room.hostId) store.setHost(room.hostId === store.myPlayerId);
      }
    }),

    socketService.on('room:player-joined', ({ player }) => {
      useGameStore.getState().addPlayer(dtoToRoomPlayer(player));
      audioService.playSfx(SOUND_KEYS.PLAYER_JOIN).catch(() => {});
    }),

    socketService.on('room:player-left', ({ playerId }) => {
      useGameStore.getState().removePlayer(playerId);
      audioService.playSfx(SOUND_KEYS.PLAYER_LEAVE).catch(() => {});
    }),

    socketService.on('room:player-updated', ({ player }) => {
      useGameStore.getState().updatePlayer(player.id, player);
    }),

    socketService.on('room:host-changed', ({ newHostId }) => {
      const store = useGameStore.getState();
      store.setHost(newHostId === store.myPlayerId);
      if (store.currentRoom) {
        store.setRoom({ ...store.currentRoom, hostId: newHostId });
      }
    }),

    socketService.on('room:closed', () => {
      useGameStore.getState().resetAll();
      voiceService.leaveVoiceRoom();
    }),

    socketService.on('game:state-sync', ({ snapshot }) => {
      useGameStore.getState().applyMatchSnapshot(snapshot);
      audioSceneManager.syncToAppState(true, snapshot.phase).catch(() => {});
    }),

    socketService.on('game:phase-changed', ({ phase, round, phaseEndsAt }) => {
      const store = useGameStore.getState();
      store.setPhase(phase as GamePhase);
      store.setPhaseEndsAt(phaseEndsAt);
      voiceService.enforceMediaPermissions(phase, {
        alive: store.alive,
        faction: store.myFaction || undefined,
      });
      audioSceneManager.syncToAppState(true, phase as GamePhase).catch(() => {});

      const phaseKey = `${phase}:${round ?? 0}`;
      if (lastAnnouncedPhaseKey === phaseKey) {
        return;
      }
      lastAnnouncedPhaseKey = phaseKey;

      triggerHaptic('impactMedium');
      moderatorService.clearQueue();

      const phaseSfx: Partial<Record<GamePhase, string>> = {
        night: SOUND_KEYS.PHASE_NIGHT,
        morning: SOUND_KEYS.PHASE_MORNING,
        voting: SOUND_KEYS.PHASE_VOTING,
        elimination: SOUND_KEYS.ELIMINATION,
      };
      const sfx = phaseSfx[phase];
      if (sfx) {
        audioService.playSfx(sfx).catch(() => {});
      }
      moderatorService.announcePhase(phase).catch(() => {});
    }),

    socketService.on('game:role-reveal', ({ role, faction }) => {
      const store = useGameStore.getState();
      store.setMyRole(role as RoleId, faction as Faction);
      store.setShowRoleReveal(true);
      audioService.playSfx(SOUND_KEYS.ROLE_REVEAL).catch(() => {});
    }),

    socketService.on('game:night-action-request', ({ actions, validTargets }) => {
      const store = useGameStore.getState();
      store.setAvailableNightActions(actions as any, validTargets);
      store.setActionSubmissionState('idle', null);
    }),

    socketService.on('game:night-action-confirmed', ({ action }) => {
      const store = useGameStore.getState();
      store.setMyNightAction(action);
      store.setActionSubmissionState('accepted', 'Action confirmed');
      triggerHaptic('notificationSuccess');
      audioService.playSfx(SOUND_KEYS.ACTION_CONFIRM).catch(() => {});
    }),

    socketService.on('game:morning-announcement', ({ events, eliminated }) => {
      const store = useGameStore.getState();
      const playersMap = store.gameState?.players || store.currentRoom?.players;
      const eliminatedDtos = (eliminated || []).map((id) => {
        const p = playersMap?.get(id);
        return {
          playerId: id,
          nickname: p?.nickname || 'Player',
          avatar: p?.avatar || 'detective',
          initials: p?.initials || 'P',
        };
      });
      store.setMorningAnnouncement({
        round: store.gameState?.round || 1,
        eliminated: eliminatedDtos,
        events: (events || []) as any,
      });
    }),

    socketService.on('game:voting-start', ({ candidates, revote }) => {
      const store = useGameStore.getState();
      store.setVotingCandidates(candidates);
      store.setRevoteActive(revote, revote ? candidates : []);
      store.setVoteLocked(false);
      store.setActionSubmissionState('idle', null);
    }),

    socketService.on('game:vote-cast', ({ voterId, targetId }) => {
      const store = useGameStore.getState();
      if (voterId === store.myPlayerId) {
        store.setMyVoteTarget(targetId);
        store.setActionSubmissionState('accepted', 'Vote recorded');
      }
    }),

    socketService.on('system:error', ({ message }) => {
      const store = useGameStore.getState();
      if (store.actionSubmissionState === 'submitting') {
        store.setActionSubmissionState('rejected', message || 'Action rejected by server');
        triggerHaptic('notificationWarning');
      }
    }),

    socketService.on('game:elimination', ({ playerId, role, faction, votes }) => {
      const store = useGameStore.getState();
      if (playerId === store.myPlayerId) {
        store.setAlive(false);
      }
      store.updatePlayer(playerId, { alive: false, role: role as RoleId, faction: faction as Faction });
      triggerHaptic('notificationWarning');
      audioService.playSfx(SOUND_KEYS.ELIMINATION).catch(() => {});
    }),

    socketService.on('game:win', ({ winningFaction, personalVictories, finalState }) => {
      const store = useGameStore.getState();
      const normalizedPlayers = new Map<string, any>();
      const rawPlayers = (finalState as any)?.players;
      if (rawPlayers instanceof Map) {
        for (const [k, v] of rawPlayers.entries()) normalizedPlayers.set(k, v);
      } else if (Array.isArray(rawPlayers)) {
        for (const p of rawPlayers) {
          if (p?.id) normalizedPlayers.set(p.id, p);
        }
      }
      const normalizedFinalState: GameState = {
        ...(finalState as any),
        players: normalizedPlayers,
      };
      store.setGameState(normalizedFinalState);
      store.setPhase('results');
      store.setGameResults({
        winningFaction: winningFaction as Faction,
        personalVictories: personalVictories as PersonalVictory[],
        finalState: normalizedFinalState,
      });
      const winSfx =
        winningFaction === 'town'
          ? SOUND_KEYS.MUSIC_VICTORY_TOWN
          : winningFaction === 'mafia'
          ? SOUND_KEYS.MUSIC_VICTORY_MAFIA
          : SOUND_KEYS.MUSIC_VICTORY_ASSASSIN;
      audioService.playSfx(winSfx).catch(() => {});
      audioSceneManager.syncToAppState(true, 'results', winningFaction as Faction).catch(() => {});
      moderatorService.announceResult(winningFaction as Faction).catch(() => {});

      const profileStore = useProfileStore.getState();
      if (store.myRole && store.myFaction && store.roomCode) {
        const won = store.myFaction === winningFaction ||
          personalVictories.some((v) => v.playerId === store.myPlayerId && v.achieved);
        const myPersonalVictory = personalVictories.find(
          (v) => v.playerId === store.myPlayerId && v.achieved
        );
        profileStore.recordMatch({
          id: `match_${Date.now()}`,
          roomCode: store.roomCode,
          gameMode: store.currentRoom?.settings.gameMode || 'classic',
          date: Date.now(),
          duration: 0,
          round: finalState?.round || 1,
          role: store.myRole,
          faction: store.myFaction,
          alive: store.alive,
          won,
          personalVictory: myPersonalVictory?.condition as any,
          awards: [],
          players: store.currentRoom
            ? Array.from(store.currentRoom.players.values()).map((p) => ({
                id: p.id,
                nickname: p.nickname,
                role: p.role || 'citizen',
                faction: p.faction || 'town',
                alive: p.alive,
              }))
            : [],
        });
      }
    }),

    socketService.on('game:draw', ({ reason }) => {
      const store = useGameStore.getState();
      store.setPhase('results');
      store.setGameResults({
        personalVictories: [],
        finalState: store.gameState,
        drawReason: reason,
      });
      audioSceneManager.syncToAppState(true, 'results', 'draw').catch(() => {});
      moderatorService.announceResult('draw').catch(() => {});
    }),

    socketService.on('game:rematch', ({ room }) => {
      lastAnnouncedPhaseKey = null;
      audioSceneManager.syncToAppState(true, 'lobby').catch(() => {});
      const store = useGameStore.getState();
      store.resetGame();
      if (room) {
        store.setRoom(dtoToRoom(room));
      }
    }),

    socketService.on('chat:message', (message) => {
      useGameStore.getState().addChatMessage(message.channel, message);
    }),

    socketService.on('chat:history', ({ messages }) => {
      const grouped = new Map<string, typeof messages>();
      for (const msg of messages) {
        const list = grouped.get(msg.channel) || [];
        list.push(msg);
        grouped.set(msg.channel, list);
      }
      const store = useGameStore.getState();
      for (const [channel, list] of grouped.entries()) {
        store.setChatHistory(channel, list);
      }
    }),

    socketService.on('voice:user-speaking', ({ userId, speaking }) => {
      useGameStore.getState().setSpeaking(userId, speaking);
    }),

    socketService.on('voice:permission-changed', ({ permissions }) => {
      voiceService.setPermissions(permissions);
    }),
  ];

  return () => teardownGameSync();
}

export function teardownGameSync(): void {
  for (const unsub of unsubscribers) {
    unsub();
  }
  unsubscribers = [];
  lastAnnouncedPhaseKey = null;
  initialized = false;
}
