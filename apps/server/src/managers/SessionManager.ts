/**
 * Mafia: After Dark - Session Manager
 * Handles player sessions, reconnection, and authentication
 */

import { EventEmitter } from 'events';
import { ServerRoom, PlayerSession, ReconnectionResult } from '../types';
import { roomManager } from './RoomManager';
import { generateSessionToken } from '../utils';
import { config } from '../config';
import { logger } from '../services/logger';

export interface SessionManagerEvents {
  'session:created': [PlayerSession];
  'session:destroyed': [string]; // sessionToken
  'session:reconnected': [PlayerSession];
  'session:expired': [string]; // sessionToken
}

export class SessionManager extends EventEmitter<SessionManagerEvents> {
  private sessions: Map<string, PlayerSession> = new Map(); // sessionToken -> session
  private playerToSession: Map<string, string> = new Map(); // playerId -> sessionToken
  private socketToSession: Map<string, string> = new Map(); // socketId -> sessionToken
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
   * Create a new session for a player
   */
  createSession(roomId: string, playerId: string, socketId: string): PlayerSession {
    const sessionToken = generateSessionToken();

    const session: PlayerSession = {
      playerId,
      roomId,
      sessionToken,
      socketId,
      connectedAt: Date.now(),
      lastActivity: Date.now(),
      reconnecting: false,
    };

    this.sessions.set(sessionToken, session);
    this.playerToSession.set(`${roomId}:${playerId}`, sessionToken);
    this.socketToSession.set(socketId, sessionToken);

    this.emit('session:created', session);
    logger.debug('Session created', { roomId, playerId, socketId });

    return session;
  }

  /**
   * Get session by token
   */
  getSession(sessionToken: string): PlayerSession | undefined {
    return this.sessions.get(sessionToken);
  }

  /**
   * Get session by socket ID
   */
  getSessionBySocketId(socketId: string): PlayerSession | undefined {
    const sessionToken = this.socketToSession.get(socketId);
    return sessionToken ? this.sessions.get(sessionToken) : undefined;
  }

  /**
   * Get session by room and player ID
   */
  getSessionByPlayer(roomId: string, playerId: string): PlayerSession | undefined {
    const sessionToken = this.playerToSession.get(`${roomId}:${playerId}`);
    return sessionToken ? this.sessions.get(sessionToken) : undefined;
  }

  /**
   * Update session activity timestamp
   */
  updateActivity(sessionToken: string): void {
    const session = this.sessions.get(sessionToken);
    if (session) {
      session.lastActivity = Date.now();
    }
  }

  /**
   * Update socket ID for a session (reconnection)
   */
  updateSocketId(sessionToken: string, newSocketId: string): boolean {
    const session = this.sessions.get(sessionToken);
    if (!session) return false;

    // Remove old socket mapping
    this.socketToSession.delete(session.socketId);

    // Add new socket mapping
    session.socketId = newSocketId;
    session.lastActivity = Date.now();
    session.reconnecting = false;
    this.socketToSession.set(newSocketId, sessionToken);

    this.emit('session:reconnected', session);
    logger.info('Session socket updated', { newSocketId });

    return true;
  }

  /**
   * Mark session as reconnecting
   */
  setReconnecting(sessionToken: string, reconnecting: boolean): void {
    const session = this.sessions.get(sessionToken);
    if (session) {
      session.reconnecting = reconnecting;
      session.lastActivity = Date.now();
    }
  }

  /**
   * Destroy a session
   */
  destroySession(sessionToken: string): boolean {
    const session = this.sessions.get(sessionToken);
    if (!session) return false;

    this.sessions.delete(sessionToken);
    this.playerToSession.delete(`${session.roomId}:${session.playerId}`);
    this.socketToSession.delete(session.socketId);

    this.emit('session:destroyed', sessionToken);
    logger.debug('Session destroyed');

    return true;
  }

  /**
   * Destroy session by socket ID
   */
  destroySessionBySocketId(socketId: string): boolean {
    const sessionToken = this.socketToSession.get(socketId);
    if (!sessionToken) return false;
    return this.destroySession(sessionToken);
  }

  /**
   * Destroy all sessions for a room
   */
  destroyRoomSessions(roomId: string): number {
    let count = 0;
    for (const [key, sessionToken] of this.playerToSession.entries()) {
      if (key.startsWith(`${roomId}:`)) {
        this.destroySession(sessionToken);
        count++;
      }
    }
    return count;
  }

  /**
   * Validate a session token and return room/player info
   */
  validateAndGetSession(sessionToken: string): ReconnectionResult {
    const session = this.sessions.get(sessionToken);
    if (!session) {
      return { success: false, error: 'Invalid session token' };
    }

    const room = roomManager.getRoom(session.roomId);
    if (!room) {
      return { success: false, error: 'Room no longer exists' };
    }

    const player = room.players.get(session.playerId);
    if (!player) {
      return { success: false, error: 'Player no longer in room' };
    }

    return {
      success: true,
      room,
      player: player as any,
    };
  }

  /**
   * Handle player reconnection
   */
  handleReconnection(sessionToken: string, newSocketId: string): ReconnectionResult {
    const session = this.sessions.get(sessionToken);
    if (!session) {
      return { success: false, error: 'Invalid session token' };
    }

    const room = roomManager.getRoom(session.roomId);
    if (!room) {
      return { success: false, error: 'Room no longer exists' };
    }

    const player = room.players.get(session.playerId);
    if (!player) {
      return { success: false, error: 'Player no longer in room' };
    }

    // Update session with new socket
    this.updateSocketId(sessionToken, newSocketId);
    session.reconnecting = false;
    session.lastActivity = Date.now();

    // Update player connection status in room
    roomManager.updateConnectionStatus(session.roomId, session.playerId, true, newSocketId);

    logger.info('Player reconnected', { roomId: session.roomId, playerId: session.playerId });

    return {
      success: true,
      room,
      player: player as any,
    };
  }

  /**
   * Get all active sessions
   */
  getAllSessions(): PlayerSession[] {
    return Array.from(this.sessions.values());
  }

  /**
   * Get session count
   */
  getSessionCount(): number {
    return this.sessions.size;
  }

  /**
   * Shutdown - cleanup all sessions
   */
  shutdown(): void {
    if (this.cleanupInterval) {
      clearInterval(this.cleanupInterval);
      this.cleanupInterval = null;
    }

    this.sessions.clear();
    this.playerToSession.clear();
    this.socketToSession.clear();

    logger.info('Session manager shutdown complete');
  }

  // ============================================
  // PRIVATE METHODS
  // ============================================

  private startCleanupInterval(): void {
    this.cleanupInterval = setInterval(() => {
      this.cleanupStaleSessions();
    }, 60000); // Every minute
  }

  private cleanupStaleSessions(): void {
    const now = Date.now();
    const maxAge = 3600000; // 1 hour
    const staleTokens: string[] = [];

    for (const [token, session] of this.sessions.entries()) {
      // Clean up sessions that haven't been active for too long
      if (now - session.lastActivity > maxAge && !session.reconnecting) {
        staleTokens.push(token);
      }
    }

    for (const token of staleTokens) {
      this.destroySession(token);
      this.emit('session:expired', token);
    }

    if (staleTokens.length > 0) {
      logger.info('Cleaned up stale sessions', { count: staleTokens.length });
    }
  }
}

// Singleton instance
export const sessionManager = new SessionManager();