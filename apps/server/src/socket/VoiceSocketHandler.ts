/**
 * Mafia: After Dark - Voice & Chat Socket Handler
 * Handles WebRTC signaling, phase-specific voice permissions, and room chat channels
 */

import { Server as SocketIOServer, Socket } from 'socket.io';
import { logger } from '../services/logger';
import { matchManager } from '../managers/MatchManager';
import { roomManager } from '../managers/RoomManager';
import { getAuthenticatedSession, getPlayerRoom } from './RoomSocketHandler';
import { ServerRoom, MatchState } from '../types';
import {
  ChatChannel,
  ChatMessage,
  GamePhase,
  VoicePermissions,
} from '@mafia-after-dark/shared';
import { sanitizeString } from '../utils';

const DEFAULT_VOICE_PERMISSIONS: VoicePermissions = {
  lobby: 'public',
  roleReveal: 'restricted',
  night: 'mafia-only',
  morning: 'moderator',
  discussion: 'living-public',
  voting: 'configured',
  spectator: 'separate',
  results: 'public',
};

/**
 * Determine whether a player is permitted to transmit voice in the current phase
 */
export function isVoiceTransmitAllowed(
  room: ServerRoom,
  match: MatchState | undefined,
  playerId: string
): boolean {
  const phase = match?.currentPhase;
  if (!match || !phase || phase === 'lobby' || phase === 'results' || phase === 'rematch') {
    return true;
  }

  const matchPlayer = match.gameState.players.get(playerId);
  if (!matchPlayer) return false;

  switch (phase) {
    case 'role-assignment':
    case 'role-reveal':
    case 'dawn':
    case 'morning':
    case 'elimination':
    case 'win-evaluation':
      return false;
    case 'night':
      return matchPlayer.alive && matchPlayer.faction === 'mafia';
    case 'discussion':
    case 'voting':
    case 'revoting':
      if (matchPlayer.alive) return true;
      return room.settings.spectatorLevel !== 'none';
    default:
      return false;
  }
}

/**
 * Emit phase-appropriate voice permissions to each player in the room
 */
export function emitVoicePermissionsForPhase(matchId: string, io: SocketIOServer): void {
  const match = matchManager.getMatch(matchId);
  if (!match) return;

  const room = roomManager.getRoom(match.roomId);
  if (!room) return;

  const basePermissions: VoicePermissions = {
    ...DEFAULT_VOICE_PERMISSIONS,
    ...(room.settings.voicePermissions || {}),
  };

  for (const [playerId, roomPlayer] of room.players.entries()) {
    const matchPlayer = match.gameState.players.get(playerId);
    const socket = io.sockets.sockets.get(roomPlayer.socketId);
    if (!socket) continue;

    const nightPerm = matchPlayer?.alive && matchPlayer?.faction === 'mafia' ? 'mafia-only' : 'restricted';
    const discussionPerm = matchPlayer?.alive ? 'living-public' : 'restricted';

    const playerPermissions: VoicePermissions = {
      ...basePermissions,
      night: nightPerm as 'mafia-only',
      discussion: discussionPerm as 'living-public',
    };

    socket.emit('voice:permission-changed', { permissions: playerPermissions });
  }
}

/**
 * Get voice permission label for a given GamePhase
 */
export function getVoicePermissionForPhase(phase: GamePhase): keyof VoicePermissions {
  switch (phase) {
    case 'lobby':
      return 'lobby';
    case 'role-assignment':
    case 'role-reveal':
      return 'roleReveal';
    case 'night':
      return 'night';
    case 'dawn':
    case 'morning':
    case 'elimination':
    case 'win-evaluation':
      return 'morning';
    case 'discussion':
      return 'discussion';
    case 'voting':
    case 'revoting':
      return 'voting';
    case 'results':
    case 'rematch':
    default:
      return 'results';
  }
}

export function initializeVoiceSocketHandlers(io: SocketIOServer): void {
  io.on('connection', (socket: Socket) => {
    const resolveContext = () => {
      const session = getAuthenticatedSession(socket);
      if (!session) return null;
      const roomCtx = getPlayerRoom(session);
      if (!roomCtx) return null;
      return { session, room: roomCtx.room, player: roomCtx.player };
    };

    // Voice room join
    socket.on('voice:join', (data: { roomId?: string }) => {
      const ctx = resolveContext();
      if (!ctx) return;

      const voiceRoom = `voice:${ctx.room.id}`;
      socket.join(voiceRoom);
      socket.to(voiceRoom).emit('voice:user-joined', { userId: ctx.session.playerId });
      logger.debug('Player joined voice room', { roomId: ctx.room.id, playerId: ctx.session.playerId, requestedRoomId: data?.roomId });
    });

    // Voice room leave
    socket.on('voice:leave', () => {
      const ctx = resolveContext();
      if (!ctx) return;

      const voiceRoom = `voice:${ctx.room.id}`;
      socket.leave(voiceRoom);
      socket.to(voiceRoom).emit('voice:user-left', { userId: ctx.session.playerId });
    });

    // WebRTC signaling: offer / answer / ice-candidate
    const relaySignal = (event: 'voice:offer' | 'voice:answer' | 'voice:ice-candidate', payload: { toId: string; [key: string]: unknown }) => {
      const ctx = resolveContext();
      if (!ctx || !payload?.toId) return;

      const match = matchManager.getMatchByRoomId(ctx.room.id);
      if (!isVoiceTransmitAllowed(ctx.room, match, ctx.session.playerId)) {
        return;
      }

      const targetPlayer = ctx.room.players.get(payload.toId);
      if (!targetPlayer || !targetPlayer.socketId) return;

      const targetSocket = io.sockets.sockets.get(targetPlayer.socketId);
      if (!targetSocket) return;

      targetSocket.emit(event, {
        ...payload,
        fromId: ctx.session.playerId,
      });
    };

    socket.on('voice:offer', (data: { toId: string; offer: unknown }) => relaySignal('voice:offer', data));
    socket.on('voice:answer', (data: { toId: string; answer: unknown }) => relaySignal('voice:answer', data));
    socket.on('voice:ice-candidate', (data: { toId: string; candidate: unknown }) => relaySignal('voice:ice-candidate', data));

    // Mute state
    socket.on('voice:mute', (data: { muted: boolean }) => {
      const ctx = resolveContext();
      if (!ctx) return;

      ctx.player.isMuted = Boolean(data?.muted);
      io.to(ctx.room.id).emit('room:player-updated', {
        player: { id: ctx.session.playerId, isMuted: Boolean(data?.muted) },
      });
    });

    // Speaking indicator (enforces phase-specific voice permissions)
    socket.on('voice:speaking', (data: { speaking: boolean }) => {
      const ctx = resolveContext();
      if (!ctx) return;

      const match = matchManager.getMatchByRoomId(ctx.room.id);
      const allowed = isVoiceTransmitAllowed(ctx.room, match, ctx.session.playerId);
      const speaking = allowed ? Boolean(data?.speaking) : false;

      ctx.player.isSpeaking = speaking;
      io.to(ctx.room.id).emit('voice:user-speaking', {
        userId: ctx.session.playerId,
        speaking,
      });
    });

    // Room & phase-restricted chat
    socket.on('chat:send', (data: { channel: ChatChannel; content?: string; message?: string }) => {
      const ctx = resolveContext();
      if (!ctx) return;

      const rawText = data?.content ?? data?.message ?? '';
      const content = sanitizeString(rawText, 500).trim();
      if (!content) return;

      const channel: ChatChannel = data?.channel || 'public';
      const match = matchManager.getMatchByRoomId(ctx.room.id);
      const matchPlayer = match?.gameState.players.get(ctx.session.playerId);
      const phase = match?.currentPhase;

      // Enforce channel permissions during active match
      if (match && phase && phase !== 'lobby' && phase !== 'results' && phase !== 'rematch') {
        if (!matchPlayer) return;
        if (channel === 'mafia') {
          if (!matchPlayer.alive || matchPlayer.faction !== 'mafia') return;
        } else if (channel === 'spectator') {
          if (matchPlayer.alive || ctx.room.settings.spectatorLevel === 'none') return;
        } else if (channel === 'public') {
          if (!matchPlayer.alive) return;
        }
      }

      const message: ChatMessage = {
        id: `msg_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        senderId: ctx.player.id,
        senderName: ctx.player.nickname,
        channel,
        message: content,
        timestamp: Date.now(),
      };

      if (channel === 'mafia' && match) {
        for (const [pid, mp] of match.gameState.players.entries()) {
          if (mp.faction === 'mafia') {
            const rp = ctx.room.players.get(pid);
            if (rp?.socketId) {
              io.to(rp.socketId).emit('chat:message', message);
            }
          }
        }
      } else if (channel === 'spectator' && match) {
        for (const [pid, mp] of match.gameState.players.entries()) {
          if (!mp.alive) {
            const rp = ctx.room.players.get(pid);
            if (rp?.socketId) {
              io.to(rp.socketId).emit('chat:message', message);
            }
          }
        }
      } else {
        io.to(ctx.room.id).emit('chat:message', message);
      }
    });
  });
}
