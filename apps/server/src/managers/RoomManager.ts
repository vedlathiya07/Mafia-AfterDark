/**
 * Mafia: After Dark - Room Manager
 * Manages room lifecycle, creation, joining, and cleanup
 */

import { EventEmitter } from 'events';
import {
  Room,
  RoomSettings,
  RoomState,
  RoomPlayer,
  Player,
  GameMode,
  SpectatorLevel,
  VoicePermissions,
  Faction,
  RoleId,
  RoomLobbySummary,
  computeRoomLobbySummary,
  validateModePlayerCount,
} from '@mafia-after-dark/shared';
import { ServerRoom, CreateRoomOptions, JoinRoomOptions, RoomSummary, PlayerSummary, ConnectedPlayer } from '../types';
import { generateRoomId, generateRoomCode, generatePlayerId, generateSessionToken, normalizeRoomCode, isValidRoomCode, deepClone } from '../utils';
import { config } from '../config';
import { logger } from '../services/logger';

export interface RoomManagerEvents {
  'room:created': [ServerRoom];
  'room:deleted': [string]; // roomId
  'room:player-joined': [string, ConnectedPlayer]; // roomId, player
  'room:player-left': [string, string]; // roomId, playerId
  'room:host-changed': [string, string]; // roomId, newHostId
  'room:state-changed': [string, RoomState]; // roomId, newState
}

export class RoomManager extends EventEmitter<RoomManagerEvents> {
  private rooms: Map<string, ServerRoom> = new Map();
  private codeToRoomId: Map<string, string> = new Map();
  private cleanupInterval: NodeJS.Timeout | null = null;

  constructor() {
    super();
    // Don't start cleanup interval in test environment
    if (process.env.NODE_ENV !== 'test') {
      this.startCleanupInterval();
    }
  }

  /**
   * Start cleanup interval (for test environment control)
   */
  startCleanupIntervalForTest(): void {
    this.startCleanupInterval();
  }

  /**
   * Stop cleanup interval (for test environment cleanup)
   */
  stopCleanupInterval(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }
  }

  /**
   * Create a new room
   */
  createRoom(options: CreateRoomOptions): ServerRoom {
    if (this.rooms.size >= config.maxRooms) {
      throw new Error('Maximum number of rooms reached');
    }

    const roomId = generateRoomId();
    let roomCode: string;
    let attempts = 0;

    // Generate unique room code
    do {
      roomCode = generateRoomCode();
      attempts++;
      if (attempts > 10) {
        throw new Error('Failed to generate unique room code');
      }
    } while (this.codeToRoomId.has(roomCode));

    const hostId = generatePlayerId();
    const sessionToken = generateSessionToken();
    const now = Date.now();

    const hostPlayer: ConnectedPlayer = {
      id: hostId,
      socketId: options.hostSocketId,
      nickname: options.hostNickname,
      avatar: options.hostAvatar,
      initials: this.getInitials(options.hostNickname),
      isHost: true,
      isReady: true,
      isConnected: true,
      joinedAt: now,
      alive: true,
      isMuted: true,
      isSpeaking: false,
      spectatorInfo: 'none',
      sessionToken,
      connected: true,
      lastPing: now,
    };

    const maxPlayers = options.settings.maxPlayers || config.maxPlayersPerRoom;
    const expectedPlayers = options.settings.playerCount || maxPlayers;
    const defaultSettings: RoomSettings = {
      gameMode: options.settings.gameMode || 'classic',
      playerCount: Math.min(expectedPlayers, maxPlayers),
      maxPlayers,
      nightDuration: options.settings.nightDuration || 60,
      discussionDuration: options.settings.discussionDuration || 120,
      votingDuration: options.settings.votingDuration || 60,
      revoteDuration: options.settings.revoteDuration || 30,
      roleReveal: options.settings.roleReveal || 'faction',
      spectatorLevel: options.settings.spectatorLevel || 'limited',
      voicePermissions: options.settings.voicePermissions || this.getDefaultVoicePermissions(),
      distributionMethod: options.settings.distributionMethod || (options.settings.gameMode === 'custom' ? 'manual' : 'automatic'),
      customRoles: options.settings.customRoles || {},
      randomEvents: options.settings.randomEvents ?? false,
      secretMissions: options.settings.secretMissions ?? false,
    };

    const room: ServerRoom = {
      id: roomId,
      code: roomCode,
      name: options.name,
      hostId,
      settings: defaultSettings,
      players: new Map([[hostId, hostPlayer]]),
      state: 'lobby',
      createdAt: Date.now(),
      sessionTokens: new Map([[hostId, sessionToken]]),
      pendingActions: new Map(),
      pendingVotes: new Map(),
      voiceChannels: new Map(),
      chatHistory: [],
      phaseDeadline: 0,
      updatedAt: Date.now(),
      revision: 1,
    };

    this.rooms.set(roomId, room);
    this.codeToRoomId.set(roomCode, roomId);

    logger.info('Room created', { roomId, roomCode, hostId, gameMode: defaultSettings.gameMode });
    this.emit('room:created', room);

    return room;
  }

  /**
   * Join an existing room
   */
  joinRoom(options: JoinRoomOptions): { room: ServerRoom; player: ConnectedPlayer; sessionToken: string } {
    const normalizedCode = normalizeRoomCode(options.code);
    const roomId = this.codeToRoomId.get(normalizedCode);

    if (!roomId) {
      throw new Error('Room not found');
    }

    const room = this.rooms.get(roomId);
    if (!room) {
      throw new Error('Room not found');
    }

    // Check if reconnecting with session token
    if (options.sessionToken) {
      const existingPlayerId = this.findPlayerBySessionToken(room, options.sessionToken);
      if (existingPlayerId) {
        const existingPlayer = room.players.get(existingPlayerId);
        if (existingPlayer) {
          // Update connection info
          existingPlayer.socketId = options.socketId;
          existingPlayer.isConnected = true;
          existingPlayer.lastPing = Date.now();
          room.sessionTokens.set(existingPlayerId, options.sessionToken);
          room.updatedAt = Date.now();

          logger.info('Player reconnected', { roomId, playerId: existingPlayerId });
          return { room, player: existingPlayer, sessionToken: options.sessionToken };
        }
      }
    }

    // Check room state
    if (room.state !== 'lobby') {
      throw new Error('Game already in progress');
    }

    // Check player limit
    if (room.players.size >= room.settings.maxPlayers) {
      throw new Error('Room is full');
    }

    // Check if nickname is taken
    const nicknameTaken = Array.from(room.players.values()).some(
      p => p.nickname.toLowerCase() === options.nickname.toLowerCase()
    );
    if (nicknameTaken) {
      throw new Error('Nickname already taken in this room');
    }

    const playerId = generatePlayerId();
    const sessionToken = generateSessionToken();
    const now = Date.now();

    const player: ConnectedPlayer = {
      id: playerId,
      socketId: options.socketId,
      nickname: options.nickname,
      avatar: options.avatar,
      initials: this.getInitials(options.nickname),
      isHost: false,
      isReady: false,
      isConnected: true,
      joinedAt: now,
      alive: true,
      isMuted: true,
      isSpeaking: false,
      spectatorInfo: room.settings.spectatorLevel,
      sessionToken,
      connected: true,
      lastPing: now,
    };

    room.players.set(playerId, player);
    room.sessionTokens.set(playerId, sessionToken);
    room.revision = (room.revision || 1) + 1;
    room.updatedAt = now;

    logger.info('Player joined room', { roomId, roomCode: room.code, playerId, nickname: options.nickname });
    this.emit('room:player-joined', roomId, player);

    return { room, player, sessionToken };
  }

  /**
   * Leave a room
   * Returns true if room still exists after player leaves, false if room was deleted
   */
  leaveRoom(roomId: string, playerId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    const player = room.players.get(playerId);
    if (!player) return false;

    const wasHost = player.isHost;

    room.players.delete(playerId);
    room.sessionTokens.delete(playerId);
    room.revision = (room.revision || 1) + 1;
    room.updatedAt = Date.now();

    this.emit('room:player-left', roomId, playerId);

    // Handle host migration
    if (wasHost && room.players.size > 0) {
      const newHostId = this.selectNewHost(room);
      if (newHostId) {
        const newHost = room.players.get(newHostId);
        if (newHost) {
          newHost.isHost = true;
          room.hostId = newHostId;
          this.emit('room:host-changed', roomId, newHostId);
          logger.info('Host migrated', { roomId, newHostId });
        }
      }
    }

    // Clean up empty rooms
    if (room.players.size === 0) {
      this.deleteRoom(roomId);
      return false; // Room was deleted
    }

    return true; // Room still exists
  }

  /**
   * Delete a room
   */
  deleteRoom(roomId: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    // Clear phase timer
    if (room.phaseTimer) {
      clearTimeout(room.phaseTimer);
      room.phaseTimer = undefined;
    }

    this.codeToRoomId.delete(room.code);
    this.rooms.delete(roomId);

    logger.info('Room deleted', { roomId, roomCode: room.code });
    this.emit('room:deleted', roomId);

    return true;
  }

  /**
   * Get room by ID
   */
  getRoom(roomId: string): ServerRoom | undefined {
    return this.rooms.get(roomId);
  }

  /**
   * Get room by code
   */
  getRoomByCode(code: string): ServerRoom | undefined {
    const roomId = this.codeToRoomId.get(normalizeRoomCode(code));
    return roomId ? this.rooms.get(roomId) : undefined;
  }

  /**
   * Get all rooms (summary)
   */
  getAllRooms(): RoomSummary[] {
    return Array.from(this.rooms.values()).map(room => ({
      id: room.id,
      code: room.code,
      name: room.name,
      hostId: room.hostId,
      playerCount: room.players.size,
      maxPlayers: room.settings.maxPlayers,
      gameMode: room.settings.gameMode,
      state: room.state,
      createdAt: room.createdAt,
      hasPassword: false, // Not implemented yet
    }));
  }

  /**
   * Get room players as summary
   */
  getRoomPlayers(roomId: string): PlayerSummary[] {
    const room = this.rooms.get(roomId);
    if (!room) return [];

    return Array.from(room.players.values()).map(player => ({
      id: player.id,
      nickname: player.nickname,
      avatar: player.avatar,
      initials: player.initials,
      isHost: player.isHost,
      isReady: player.isReady,
      isConnected: player.isConnected,
      alive: player.alive,
      role: player.role,
      faction: player.faction,
      isMuted: player.isMuted,
      isSpeaking: player.isSpeaking,
    }));
  }

  /**
   * Update player in room
   */
  updatePlayer(roomId: string, playerId: string, updates: Partial<RoomPlayer>): RoomPlayer | null {
    const room = this.rooms.get(roomId);
    if (!room) return null;

    const player = room.players.get(playerId);
    if (!player) return null;

    const updatedPlayer = { ...player, ...updates };
    room.players.set(playerId, updatedPlayer);
    room.revision = (room.revision || 1) + 1;
    room.updatedAt = Date.now();

    return updatedPlayer;
  }

  /**
   * Compute canonical authoritative lobby summary for a room
   */
  getLobbySummary(room: ServerRoom): RoomLobbySummary {
    return computeRoomLobbySummary({
      revision: room.revision || 1,
      state: room.state,
      settings: room.settings,
      participants: Array.from(room.players.values()),
      spectatorCount: 0,
    });
  }

  /**
   * Update room settings (host only)
   */
  updateRoomSettings(roomId: string, hostId: string, settings: Partial<RoomSettings>): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    const host = room.players.get(hostId);
    if (!host || !host.isHost) return false;

    if (room.state !== 'lobby') return false;

    const nextMode = settings.gameMode ?? room.settings.gameMode;
    const nextMaxPlayers = settings.maxPlayers ?? room.settings.maxPlayers;

    if (nextMaxPlayers < room.players.size) {
      return false;
    }

    const modeCheck = validateModePlayerCount(nextMode, nextMaxPlayers);
    if (!modeCheck.valid) {
      return false;
    }

    room.settings = { ...room.settings, ...settings };
    room.revision = (room.revision || 1) + 1;
    room.updatedAt = Date.now();

    logger.info('Room settings updated', { roomId, settings, revision: room.revision });
    return true;
  }

  /**
   * Set room state
   */
  setRoomState(roomId: string, state: RoomState): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    room.state = state;
    room.revision = (room.revision || 1) + 1;
    room.updatedAt = Date.now();
    this.emit('room:state-changed', roomId, state);
    return true;
  }

  /**
   * Set phase timer
   */
  setPhaseTimer(roomId: string, deadline: number, callback: () => void): void {
    const room = this.rooms.get(roomId);
    if (!room) return;

    if (room.phaseTimer) {
      clearTimeout(room.phaseTimer);
    }

    const delay = Math.max(0, deadline - Date.now());
    room.phaseDeadline = deadline;
    room.phaseTimer = setTimeout(callback, delay);
  }

  /**
   * Clear phase timer
   */
  clearPhaseTimer(roomId: string): void {
    const room = this.rooms.get(roomId);
    if (!room || !room.phaseTimer) return;

    clearTimeout(room.phaseTimer);
    room.phaseTimer = undefined;
    room.phaseDeadline = 0;
  }

  /**
   * Get session token for player
   */
  getSessionToken(roomId: string, playerId: string): string | undefined {
    const room = this.rooms.get(roomId);
    return room?.sessionTokens.get(playerId);
  }

  /**
   * Validate session token
   */
  validateSessionToken(roomId: string, playerId: string, token: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    const storedToken = room.sessionTokens.get(playerId);
    return storedToken === token;
  }

  /**
   * Update player connection status
   */
  updateConnectionStatus(roomId: string, playerId: string, connected: boolean, socketId?: string): boolean {
    const room = this.rooms.get(roomId);
    if (!room) return false;

    const player = room.players.get(playerId);
    if (!player) return false;

    player.isConnected = connected;
    if (socketId) {
      player.socketId = socketId;
    }
    player.lastPing = Date.now();
    room.revision = (room.revision || 1) + 1;
    room.updatedAt = Date.now();

    return true;
  }

  /**
   * Get player by socket ID
   */
  getPlayerBySocketId(roomId: string, socketId: string): RoomPlayer | undefined {
    const room = this.rooms.get(roomId);
    if (!room) return undefined;

    return Array.from(room.players.values()).find(p => p.socketId === socketId);
  }

  /**
   * Get room count
   */
  getRoomCount(): number {
    return this.rooms.size;
  }

  /**
   * Get total player count across all rooms
   */
  getTotalPlayerCount(): number {
    let total = 0;
    for (const room of this.rooms.values()) {
      total += room.players.size;
    }
    return total;
  }

  /**
   * Shutdown - cleanup all rooms
   */
  shutdown(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    for (const roomId of this.rooms.keys()) {
      this.deleteRoom(roomId);
    }

    logger.info('Room manager shutdown complete');
  }

  // ============================================
  // PRIVATE METHODS
  // ============================================

  private selectNewHost(room: ServerRoom): string | null {
    // Prefer longest-connected player
    let oldestPlayerId: string | null = null;
    let oldestTime = Infinity;

    for (const [playerId, player] of room.players.entries()) {
      if (player.isConnected && player.joinedAt < oldestTime) {
        oldestTime = player.joinedAt;
        oldestPlayerId = playerId;
      }
    }

    return oldestPlayerId;
  }

  private findPlayerBySessionToken(room: ServerRoom, token: string): string | null {
    for (const [playerId, sessionToken] of room.sessionTokens.entries()) {
      if (sessionToken === token) {
        return playerId;
      }
    }
    return null;
  }

  private getInitials(nickname: string): string {
    const words = nickname.trim().split(/\s+/);
    if (words.length === 1) {
      return words[0].slice(0, 2).toUpperCase();
    }
    return (words[0][0] + words[words.length - 1][0]).toUpperCase();
  }

  private getDefaultVoicePermissions(): VoicePermissions {
    return {
      lobby: 'public',
      roleReveal: 'restricted',
      night: 'mafia-only',
      morning: 'moderator',
      discussion: 'living-public',
      voting: 'configured',
      spectator: 'separate',
      results: 'public',
    };
  }

  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleRooms();
    }, config.roomCleanupIntervalMs);
  }

  private cleanupStaleRooms(): void {
    const now = Date.now();
    const staleRooms: string[] = [];

    for (const [roomId, room] of this.rooms.entries()) {
      // Clean up rooms that have been in lobby too long with no players
      if (room.state === 'lobby' && room.players.size === 0) {
        staleRooms.push(roomId);
        continue;
      }

      // Clean up rooms that have exceeded max age
      if (now - room.createdAt > config.roomMaxAgeMs) {
        staleRooms.push(roomId);
        continue;
      }

      // Clean up disconnected players in lobby
      if (room.state === 'lobby') {
        for (const [playerId, player] of room.players.entries()) {
          if (!player.isConnected && now - player.lastPing > 300000) { // 5 minutes
            this.leaveRoom(roomId, playerId);
          }
        }
      }
    }

    for (const roomId of staleRooms) {
      this.deleteRoom(roomId);
    }

    if (staleRooms.length > 0) {
      logger.info('Cleaned up stale rooms', { count: staleRooms.length });
    }
  }
}

// Singleton instance
export const roomManager = new RoomManager();