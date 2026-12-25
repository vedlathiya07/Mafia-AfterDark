/**
 * Mafia: After Dark - Room Socket Handler
 * Handles Socket.IO events for room creation, joining, leaving, and lobby management
 */

import { Server as SocketIOServer, Socket } from 'socket.io';
import { roomManager } from '../managers/RoomManager';
import { sessionManager } from '../managers/SessionManager';
import { matchManager } from '../managers/MatchManager';
import { logger } from '../services/logger';
import {
  ServerRoom,
  ConnectedPlayer,
  PlayerSession,
  CreateRoomOptions,
  JoinRoomOptions,
  ExtendedSocketData,
} from '../types';
import {
  ServerToClientEvents,
  ClientToServerEvents,
  RoomSettings,
  RoomState,
  Faction,
  RoleId,
  validateModePlayerCount,
  PublicRoomDTO,
  PublicPlayerDTO,
  RoomPlayerDTO,
} from '@mafia-after-dark/shared';
import { isNonEmptyString, sanitizeString } from '../utils';

/**
 * Room error codes for typed error responses
 */
export type RoomErrorCode =
  | 'ROOM_NOT_FOUND'
  | 'ROOM_FULL'
  | 'GAME_IN_PROGRESS'
  | 'NICKNAME_TAKEN'
  | 'INVALID_ROOM_CODE'
  | 'INVALID_NICKNAME'
  | 'NOT_HOST'
  | 'INVALID_SETTINGS'
  | 'SESSION_EXPIRED'
  | 'PLAYER_NOT_IN_ROOM'
  | 'ALREADY_IN_ROOM';

/**
 * Convert internal ConnectedPlayer to PublicPlayerDTO for network transmission
 * Never exposes sessionToken, connected, lastPing
 * Omits private fields: role, faction, voteTarget, nightAction, executionerTarget
 */
function toPublicPlayerDTO(player: ConnectedPlayer): PublicPlayerDTO {
  return {
    id: player.id,
    socketId: player.socketId,
    nickname: player.nickname,
    avatar: player.avatar,
    initials: player.initials,
    isHost: player.isHost,
    isReady: player.isReady,
    isConnected: player.isConnected,
    joinedAt: player.joinedAt,
    alive: player.alive,
    isMuted: player.isMuted,
    isSpeaking: player.isSpeaking,
    spectatorInfo: player.spectatorInfo,
  };
}

/**
 * Convert internal ConnectedPlayer to RoomPlayerDTO for player-joined events
 * Includes role/faction for host/game-start context but still omits server-only fields
 * Note: executionerTarget is not available in lobby phase (only during active game)
 */
function toRoomPlayerDTO(player: ConnectedPlayer): RoomPlayerDTO {
  return {
    id: player.id,
    socketId: player.socketId,
    nickname: player.nickname,
    avatar: player.avatar,
    initials: player.initials,
    isHost: player.isHost,
    isReady: player.isReady,
    isConnected: player.isConnected,
    joinedAt: player.joinedAt,
    alive: player.alive,
    isMuted: player.isMuted,
    isSpeaking: player.isSpeaking,
    spectatorInfo: player.spectatorInfo,
    role: player.role,
    faction: player.faction,
    voteTarget: player.voteTarget,
    nightAction: player.nightAction,
  };
}

/**
 * Convert internal ServerRoom to PublicRoomDTO for network transmission
 * Players array instead of Map, omits all server-only fields
 */
function toPublicRoomDTO(room: ServerRoom): PublicRoomDTO {
  const playersArray: PublicPlayerDTO[] = [];
  for (const player of room.players.values()) {
    playersArray.push(toPublicPlayerDTO(player));
  }
  return {
    id: room.id,
    code: room.code,
    name: room.name,
    hostId: room.hostId,
    settings: room.settings,
    players: playersArray,
    state: room.state,
    createdAt: room.createdAt,
    startedAt: room.startedAt,
    endedAt: room.endedAt,
    revision: room.revision || 1,
    summary: roomManager.getLobbySummary(room),
  };
}

/**
 * Validate and sanitize nickname
 */
function validateNickname(nickname: unknown): { valid: boolean; sanitized?: string; error?: string } {
  if (!isNonEmptyString(nickname)) {
    return { valid: false, error: 'Nickname is required' };
  }
  const sanitized = sanitizeString(nickname, 32);
  if (sanitized.length < 1) {
    return { valid: false, error: 'Nickname cannot be empty' };
  }
  if (sanitized.length > 32) {
    return { valid: false, error: 'Nickname too long (max 32 characters)' };
  }
  // Check for potentially problematic characters
  if (/[\x00-\x1F\x7F]/.test(sanitized)) {
    return { valid: false, error: 'Nickname contains invalid characters' };
  }
  return { valid: true, sanitized };
}

/**
 * Validate room settings (host only)
 */
function validateRoomSettings(settings: Partial<RoomSettings>): { valid: boolean; error?: string } {
  if (settings.maxPlayers !== undefined) {
    if (!Number.isInteger(settings.maxPlayers) || settings.maxPlayers < 2 || settings.maxPlayers > 50) {
      return { valid: false, error: 'Max players must be between 2 and 50' };
    }
  }
  if (settings.nightDuration !== undefined) {
    if (!Number.isInteger(settings.nightDuration) || settings.nightDuration < 15 || settings.nightDuration > 300) {
      return { valid: false, error: 'Night duration must be between 15 and 300 seconds' };
    }
  }
  if (settings.discussionDuration !== undefined) {
    if (!Number.isInteger(settings.discussionDuration) || settings.discussionDuration < 30 || settings.discussionDuration > 600) {
      return { valid: false, error: 'Discussion duration must be between 30 and 600 seconds' };
    }
  }
  if (settings.votingDuration !== undefined) {
    if (!Number.isInteger(settings.votingDuration) || settings.votingDuration < 15 || settings.votingDuration > 300) {
      return { valid: false, error: 'Voting duration must be between 15 and 300 seconds' };
    }
  }
  if (settings.revoteDuration !== undefined) {
    if (!Number.isInteger(settings.revoteDuration) || settings.revoteDuration < 10 || settings.revoteDuration > 120) {
      return { valid: false, error: 'Revote duration must be between 10 and 120 seconds' };
    }
  }
  if (settings.gameMode !== undefined) {
    const validModes: RoomSettings['gameMode'][] = ['classic', 'quick', 'mystery', 'advanced', 'chaos', 'custom'];
    if (!validModes.includes(settings.gameMode)) {
      return { valid: false, error: 'Invalid game mode' };
    }
    if (settings.maxPlayers !== undefined) {
      const modeCheck = validateModePlayerCount(settings.gameMode, settings.maxPlayers);
      if (!modeCheck.valid) {
        return { valid: false, error: modeCheck.error };
      }
    }
  }
  if (settings.spectatorLevel !== undefined) {
    const validLevels: RoomSettings['spectatorLevel'][] = ['limited', 'full', 'none'];
    if (!validLevels.includes(settings.spectatorLevel)) {
      return { valid: false, error: 'Invalid spectator level' };
    }
  }
  if (settings.roleReveal !== undefined) {
    const validReveals: RoomSettings['roleReveal'][] = ['all', 'faction', 'none'];
    if (!validReveals.includes(settings.roleReveal)) {
      return { valid: false, error: 'Invalid role reveal setting' };
    }
  }
  return { valid: true };
}

/**
 * Get authenticated session from socket
 * Derives player identity and authorization from server-side session
 * Never trusts client-supplied player IDs or host permissions
 */
export function getAuthenticatedSession(socket: Socket<ClientToServerEvents, ServerToClientEvents, any, ExtendedSocketData>): PlayerSession | null {
  const sessionToken = socket.data.sessionToken;
  if (!sessionToken) return null;

  const session = sessionManager.getSession(sessionToken);
  if (!session) return null;

  // Verify session still matches this socket
  if (session.socketId !== socket.id) return null;

  return session;
}

/**
 * Get player's room and verify membership
 */
export function getPlayerRoom(session: PlayerSession): { room: ServerRoom; player: ConnectedPlayer } | null {
  const room = roomManager.getRoom(session.roomId);
  if (!room) return null;

  const player = room.players.get(session.playerId);
  if (!player) return null;

  return { room, player };
}

/**
 * Broadcast sanitized public lobby state to all players in a room
 * Uses PublicRoomDTO (array-based, no private data)
 */
function broadcastLobbyState(io: SocketIOServer, room: ServerRoom): void {
  const publicRoom = toPublicRoomDTO(room);
  io.to(room.id).emit('room:updated', { room: publicRoom });
  logger.debug('Lobby state broadcast', { roomId: room.id, playerCount: room.players.size });
}

/**
 * Send error response to client
 */
function sendError(
  socket: Socket<ClientToServerEvents, ServerToClientEvents, any, ExtendedSocketData>,
  code: RoomErrorCode,
  message: string
): void {
  socket.emit('room:error', { code, message });
  logger.warn('Room error sent', { socketId: socket.id, code, message });
}

/**
 * Initialize room socket handlers
 */
export function initializeRoomSocketHandlers(io: SocketIOServer): void {
  // Remove any existing listeners to prevent duplicates across test runs
  roomManager.removeAllListeners('room:player-joined');
  roomManager.removeAllListeners('room:player-left');
  roomManager.removeAllListeners('room:host-changed');

  // Listen to RoomManager events and forward to clients using DTOs
  // NOTE: We do NOT emit room:updated here to avoid duplicate broadcasts
  // The socket handlers themselves call broadcastLobbyState after mutations
  roomManager.on('room:player-joined', (roomId: string, player: ConnectedPlayer) => {
    const room = roomManager.getRoom(roomId);
    if (room) {
      io.to(roomId).emit('room:player-joined', { player: toRoomPlayerDTO(player) });
      logger.debug('Broadcasted room:player-joined', { roomId, playerId: player.id });
    }
  });

  roomManager.on('room:player-left', (roomId: string, playerId: string) => {
    io.to(roomId).emit('room:player-left', { playerId });
    logger.debug('Broadcasted room:player-left', { roomId, playerId });
  });

  roomManager.on('room:host-changed', (roomId: string, newHostId: string) => {
    io.to(roomId).emit('room:host-changed', { newHostId });
    logger.debug('Broadcasted room:host-changed', { roomId, newHostId });
  });

  function handleSessionReconnect(
    socket: Socket<ClientToServerEvents, ServerToClientEvents, any, ExtendedSocketData>,
    token: string
  ): void {
    const result = sessionManager.handleReconnection(token, socket.id);
    if (!result.success || !result.room || !result.player) {
      socket.emit('system:error', {
        code: 'UNAUTHORIZED_RECONNECT',
        message: result.error || 'Invalid or expired session token',
      });
      logger.warn('Rejected unauthorized reconnection attempt', { socketId: socket.id });
      return;
    }

    const room = result.room;
    const player = result.player as unknown as ConnectedPlayer;

    socket.data.sessionToken = token;
    socket.data.authenticated = true;
    socket.data.roomId = room.id;
    socket.data.player = player;

    socket.join(room.id);

    socket.emit('room:joined', {
      room: toPublicRoomDTO(room),
      player: toPublicPlayerDTO(player),
    });

    broadcastLobbyState(io, room);

    // Restore active match state & private role ONLY to this reconnecting socket
    const match = matchManager.getMatchByRoomId(room.id);
    if (match) {
      const matchPlayer = match.gameState.players.get(player.id);
      socket.emit('game:phase-changed', {
        phase: match.currentPhase,
        round: match.gameState.round,
        phaseEndsAt: match.gameState.phaseEndsAt,
      });
      if (matchPlayer) {
        socket.emit('game:role-reveal', {
          role: matchPlayer.role,
          faction: matchPlayer.faction,
        });
      }
      const { emitMatchSnapshotToPlayer } = require('./GameplaySocketHandler');
      emitMatchSnapshotToPlayer(match.matchId, io, player.id);
    }

    logger.info('Session recovered for reconnecting player', {
      roomId: room.id,
      playerId: player.id,
      socketId: socket.id,
    });
  }

  io.on('connection', (socket: Socket<ClientToServerEvents, ServerToClientEvents, any, ExtendedSocketData>) => {
    logger.debug('Socket connected, setting up room handlers', { socketId: socket.id });

    // Attempt automatic session recovery if auth.sessionToken is provided
    const handshakeToken = socket.handshake.auth?.sessionToken;
    if (typeof handshakeToken === 'string' && handshakeToken.length > 0) {
      handleSessionReconnect(socket, handshakeToken);
    }

    // Explicit reconnection event
    socket.on('system:reconnect', (data: { sessionToken: string }) => {
      if (!data?.sessionToken || typeof data.sessionToken !== 'string') {
        socket.emit('system:error', {
          code: 'UNAUTHORIZED_RECONNECT',
          message: 'Missing session token',
        });
        return;
      }
      handleSessionReconnect(socket, data.sessionToken);
    });

    // ============================================
    // ROOM CREATION
    // ============================================
    socket.on('room:create', async (data: { settings: Partial<RoomSettings>; nickname: string; avatar?: string }) => {
      logger.info('Room create request', { socketId: socket.id, nickname: data.nickname });

      // Validate nickname
      const nicknameValidation = validateNickname(data.nickname);
      if (!nicknameValidation.valid) {
        sendError(socket, 'INVALID_NICKNAME', nicknameValidation.error!);
        return;
      }

      // Validate settings
      const settingsValidation = validateRoomSettings(data.settings);
      if (!settingsValidation.valid) {
        sendError(socket, 'INVALID_SETTINGS', settingsValidation.error!);
        return;
      }

      try {
        // Create room via RoomManager
        const options: CreateRoomOptions = {
          name: data.settings.customRoles ? undefined : undefined,
          settings: data.settings,
          hostNickname: nicknameValidation.sanitized!,
          hostAvatar: data.avatar ? sanitizeString(data.avatar, 256) : undefined,
          hostSocketId: socket.id,
        };

        const room = roomManager.createRoom(options);

        // Create session for the host
        const session = sessionManager.createSession(room.id, room.hostId, socket.id);

        // Attach session to socket
        socket.data.sessionToken = session.sessionToken;
        socket.data.authenticated = true;
        socket.data.roomId = room.id;
        const hostPlayer = room.players.get(room.hostId)!;
        socket.data.player = hostPlayer;

        // Join the Socket.IO room
        socket.join(room.id);

        // Send success response with room data (PublicRoomDTO + PublicPlayerDTO)
        logger.info('Emitting room:created', { roomId: room.id, socketId: socket.id });
        socket.emit('system:reconnect', { sessionToken: session.sessionToken });
        socket.emit('room:created', {
          room: toPublicRoomDTO(room),
          player: toPublicPlayerDTO(hostPlayer),
        });

        logger.info('Room created and host joined', { roomId: room.id, roomCode: room.code, hostId: room.hostId });
      } catch (error) {
        logger.error('Room creation failed', { socketId: socket.id, error: String(error) });
        sendError(socket, 'ROOM_NOT_FOUND', 'Failed to create room');
      }
    });

    // ============================================
    // ROOM JOINING
    // ============================================
    socket.on('room:join', async (data: { code: string; nickname: string; avatar?: string }) => {
      logger.debug('Room join request', { socketId: socket.id, code: data.code, nickname: data.nickname });

      // Validate room code
      const normalizedCode = data.code.toUpperCase().trim();
      if (!normalizedCode || normalizedCode.length !== 6) {
        sendError(socket, 'INVALID_ROOM_CODE', 'Invalid room code format');
        return;
      }

      // Validate nickname
      const nicknameValidation = validateNickname(data.nickname);
      if (!nicknameValidation.valid) {
        sendError(socket, 'INVALID_NICKNAME', nicknameValidation.error!);
        return;
      }

      try {
        // Join room via RoomManager
        const options: JoinRoomOptions = {
          code: normalizedCode,
          nickname: nicknameValidation.sanitized!,
          avatar: data.avatar ? sanitizeString(data.avatar, 256) : undefined,
          socketId: socket.id,
        };

        const { room, player, sessionToken } = roomManager.joinRoom(options);

        // Create session for the player
        const session = sessionManager.createSession(room.id, player.id, socket.id);

        // Attach session to socket
        socket.data.sessionToken = session.sessionToken;
        socket.data.authenticated = true;
        socket.data.roomId = room.id;
        socket.data.player = player;

        // Join the Socket.IO room
        socket.join(room.id);

        // Send success response to joining player (PublicRoomDTO + PublicPlayerDTO)
        socket.emit('system:reconnect', { sessionToken: session.sessionToken });
        socket.emit('room:joined', {
          room: toPublicRoomDTO(room),
          player: toPublicPlayerDTO(player),
        });

        // Notify other players in the room about the new player
        const roomSockets = io.sockets.adapter.rooms.get(room.id);
        logger.info('Emitting room:player-joined', {
          roomId: room.id,
          senderId: socket.id,
          newPlayerId: player.id,
          socketsInRoom: roomSockets ? Array.from(roomSockets) : [],
          roomSize: roomSockets ? roomSockets.size : 0
        });
        io.to(room.id).emit('room:player-joined', { player: toRoomPlayerDTO(player) });

        // Broadcast updated lobby state to all players in room
        broadcastLobbyState(io, room);

        logger.info('Player joined room', { roomId: room.id, roomCode: room.code, playerId: player.id, nickname: player.nickname });
      } catch (error) {
        const errorMessage = String(error);
        logger.warn('Room join failed', { socketId: socket.id, code: normalizedCode, error: errorMessage });

        // Map internal errors to typed error codes
        if (errorMessage.includes('Room not found')) {
          sendError(socket, 'ROOM_NOT_FOUND', 'Room not found');
        } else if (errorMessage.includes('Game already in progress')) {
          sendError(socket, 'GAME_IN_PROGRESS', 'Game already in progress');
        } else if (errorMessage.includes('Room is full')) {
          sendError(socket, 'ROOM_FULL', 'Room is full');
        } else if (errorMessage.includes('Nickname already taken')) {
          sendError(socket, 'NICKNAME_TAKEN', 'Nickname already taken in this room');
        } else {
          sendError(socket, 'ROOM_NOT_FOUND', 'Failed to join room');
        }
      }
    });

    // ============================================
    // ROOM LEAVING
    // ============================================
    socket.on('room:leave', () => {
      logger.debug('Room leave request', { socketId: socket.id });

      const session = getAuthenticatedSession(socket);
      if (!session) {
        sendError(socket, 'SESSION_EXPIRED', 'No active session');
        return;
      }

      const roomPlayer = getPlayerRoom(session);
      if (!roomPlayer) {
        sendError(socket, 'PLAYER_NOT_IN_ROOM', 'Player not in room');
        return;
      }

      const { room, player } = roomPlayer;
      const playerId = player.id;
      const wasHost = player.isHost;

      // Leave the Socket.IO room
      socket.leave(room.id);

      // Notify other players
      socket.to(room.id).emit('room:player-left', { playerId });

      // Remove player from room
      const roomStillExists = roomManager.leaveRoom(room.id, playerId);

      // If host left and room still exists, notify about host migration
      if (wasHost && roomStillExists) {
        const updatedRoom = roomManager.getRoom(room.id);
        if (updatedRoom) {
          socket.to(room.id).emit('room:host-changed', { newHostId: updatedRoom.hostId });
        }
      }

      // Destroy session
      sessionManager.destroySession(session.sessionToken);

      // Clear socket data
      socket.data.sessionToken = '';
      socket.data.authenticated = false;
      socket.data.roomId = undefined;
      socket.data.player = undefined;

      // Send confirmation to leaving player
      socket.emit('room:left', { playerId });

      // If room still exists, broadcast updated lobby state
      const updatedRoom = roomManager.getRoom(room.id);
      if (updatedRoom) {
        broadcastLobbyState(io, updatedRoom);
      }

      logger.info('Player left room', { roomId: room.id, playerId, wasHost });
    });

    // ============================================
    // PLAYER READINESS TOGGLE
    // ============================================
    socket.on('room:toggle-ready', () => {
      logger.debug('Toggle ready request', { socketId: socket.id });

      const session = getAuthenticatedSession(socket);
      if (!session) {
        sendError(socket, 'SESSION_EXPIRED', 'No active session');
        return;
      }

      const roomPlayer = getPlayerRoom(session);
      if (!roomPlayer) {
        sendError(socket, 'PLAYER_NOT_IN_ROOM', 'Player not in room');
        return;
      }

      const { room, player } = roomPlayer;

      // Host is always ready, cannot toggle
      if (player.isHost) {
        return;
      }

      // Toggle readiness
      const newReadyState = !player.isReady;
      roomManager.updatePlayer(room.id, player.id, { isReady: newReadyState });

      // Broadcast updated lobby state
      broadcastLobbyState(io, room);

      logger.debug('Player readiness toggled', { roomId: room.id, playerId: player.id, isReady: newReadyState });
    });

    // ============================================
    // ROOM SETTINGS UPDATE (HOST ONLY)
    // ============================================
    socket.on('room:update-settings', (settings: Partial<RoomSettings>) => {
      logger.debug('Room settings update request', { socketId: socket.id, settings });

      const session = getAuthenticatedSession(socket);
      if (!session) {
        sendError(socket, 'SESSION_EXPIRED', 'No active session');
        return;
      }

      const roomPlayer = getPlayerRoom(session);
      if (!roomPlayer) {
        sendError(socket, 'PLAYER_NOT_IN_ROOM', 'Player not in room');
        return;
      }

      const { room, player } = roomPlayer;

      // Only host can update settings
      if (!player.isHost) {
        sendError(socket, 'NOT_HOST', 'Only the host can update room settings');
        return;
      }

      // Cannot update settings after game started
      if (room.state !== 'lobby') {
        sendError(socket, 'GAME_IN_PROGRESS', 'Cannot update settings after game started');
        return;
      }

      // Validate settings against current room capacity and mode rules
      const settingsValidation = validateRoomSettings(settings);
      if (!settingsValidation.valid) {
        sendError(socket, 'INVALID_SETTINGS', settingsValidation.error!);
        return;
      }

      const nextMaxPlayers = settings.maxPlayers ?? room.settings.maxPlayers;
      const nextMode = settings.gameMode ?? room.settings.gameMode;
      if (nextMaxPlayers < room.players.size) {
        sendError(
          socket,
          'INVALID_SETTINGS',
          `Cannot reduce capacity below ${room.players.size} seated players`
        );
        return;
      }
      const modeValidation = validateModePlayerCount(nextMode, nextMaxPlayers);
      if (!modeValidation.valid) {
        sendError(socket, 'INVALID_SETTINGS', modeValidation.error || 'Invalid capacity for selected mode');
        return;
      }

      // Update settings
      const success = roomManager.updateRoomSettings(room.id, player.id, settings);
      if (!success) {
        sendError(socket, 'INVALID_SETTINGS', 'Failed to update settings');
        return;
      }

      // Broadcast updated lobby state to all players
      broadcastLobbyState(io, room);

      logger.info('Room settings updated', { roomId: room.id, hostId: player.id, settings });
    });

    // ============================================
    // DISCONNECT HANDLING
    // ============================================
    socket.on('disconnect', (reason) => {
      logger.debug('Socket disconnected, handling session cleanup', { socketId: socket.id, reason });

      const sessionToken = socket.data.sessionToken;
      if (!sessionToken) return;

      const session = sessionManager.getSession(sessionToken);
      if (!session) return;

      // Mark session as reconnecting (preserves session for future reconnection)
      sessionManager.setReconnecting(sessionToken, true);

      // Update player connection status in room (but don't remove player yet)
      roomManager.updateConnectionStatus(session.roomId, session.playerId, false, undefined);

      // Broadcast updated lobby state (player shows as disconnected)
      const room = roomManager.getRoom(session.roomId);
      if (room) {
        broadcastLobbyState(io, room);
      }

      logger.info('Player disconnected, session preserved for reconnection', {
        roomId: session.roomId,
        playerId: session.playerId,
        reason,
      });
    });
  });
}

export { toPublicRoomDTO, toPublicPlayerDTO, toRoomPlayerDTO, validateNickname, validateRoomSettings };