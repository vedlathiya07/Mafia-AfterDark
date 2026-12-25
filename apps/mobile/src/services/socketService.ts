/**
 * Mafia: After Dark - Socket Service
 * Socket.IO client wrapper with reconnection, event handling, and typed events
 */

import { io, Socket } from 'socket.io-client';
import {
  ServerToClientEvents,
  ClientToServerEvents,
  SocketData,
  Room,
  RoomSettings,
  GamePhase,
  NightAction,
  GameState,
  GamePlayer,
  ChatMessage,
  ChatChannel,
  VoicePermissions,
  PublicRoomDTO,
  PublicPlayerDTO,
  RoomPlayerDTO,
  ActiveMatchSnapshotDTO,
} from '@mafia-after-dark/shared';
import { SessionStorage, MMKVStorage } from '../storage/MMKVStorage';

export const DEFAULT_DEV_SERVER_URL = 'http://10.45.100.228:3000';
const SERVER_URL_STORAGE_KEY = 'server_url';

export type ConnectionState =
  | 'idle'
  | 'connecting'
  | 'waking-up'
  | 'connected'
  | 'reconnecting'
  | 'unavailable'
  | 'invalid-url'
  | 'timeout';

export function validateServerUrl(rawUrl: string): { valid: boolean; normalized: string; reason?: string } {
  const trimmed = rawUrl.trim().replace(/\/+$/, '');
  if (!trimmed) {
    return { valid: false, normalized: '', reason: 'Server address cannot be empty.' };
  }
  if (!/^https?:\/\/[^\s/$.?#].[^\s]*$/i.test(trimmed)) {
    return { valid: false, normalized: trimmed, reason: 'Invalid server address. Use http:// or https://.' };
  }
  return { valid: true, normalized: trimmed };
}

export function formatConnectionError(state: ConnectionState, rawMessage?: string): string {
  switch (state) {
    case 'invalid-url':
      return 'Invalid server address. Check the server URL in Settings → Advanced Connection.';
    case 'timeout':
      return 'Server took too long to respond. If using free hosting, it may still be waking up—please retry.';
    case 'waking-up':
      return 'Waking up multiplayer server… this can take up to 30 seconds.';
    case 'unavailable':
      return 'Multiplayer server is unreachable right now. Check your internet connection or server URL in Settings.';
    default:
      if (rawMessage && /timeout/i.test(rawMessage)) {
        return 'Connection timed out while reaching the server. Please tap Retry.';
      }
      if (rawMessage && /websocket|xhr poll|network|ECONNREFUSED|ENOTFOUND/i.test(rawMessage)) {
        return 'Unable to reach the multiplayer server. Verify your internet connection or configure the server URL in Settings.';
      }
      return rawMessage || 'Could not connect to the multiplayer server.';
  }
}

// Socket.IO v4 types: Socket<ListenEvents, EmitEvents>
type TypedSocket = Socket<ServerToClientEvents, ClientToServerEvents>;

// React Native WebRTC MediaStream type (different from browser)
type NativeMediaStream = {
  id: string;
  getAudioTracks: () => Array<{ enabled: boolean }>;
  getTracks: () => Array<{ kind: string; enabled: boolean; stop: () => void }>;
};

// Event type definitions
interface SocketEventMap {
  connected: [];
  disconnected: [reason: string];
  connection_error: [error: Error];
  connection_state: [state: ConnectionState, message?: string];
  reconnecting: [{ attempt: number; delay: number }];
  reconnect_failed: [];
  'room:created': [data: { room: PublicRoomDTO; player: PublicPlayerDTO }];
  'room:joined': [data: { room: PublicRoomDTO; player: PublicPlayerDTO }];
  'room:left': [data: { playerId: string }];
  'room:updated': [data: { room: Partial<PublicRoomDTO> }];
  'room:player-joined': [data: { player: RoomPlayerDTO }];
  'room:player-left': [data: { playerId: string }];
  'room:player-updated': [data: { player: Partial<RoomPlayerDTO> & { id: string } }];
  'room:host-changed': [data: { newHostId: string }];
  'room:error': [data: { code: string; message: string }];
  'room:closed': [];
  'game:state-sync': [data: { snapshot: ActiveMatchSnapshotDTO }];
  'game:phase-changed': [data: { phase: GamePhase; round: number; phaseEndsAt: number }];
  'game:role-reveal': [data: { role: string; faction: string }];
  'game:night-action-request': [data: { actions: string[]; validTargets: string[]; timeRemaining: number }];
  'game:night-action-confirmed': [data: { action: NightAction }];
  'game:morning-announcement': [data: { events: GameEvent[]; eliminated: string[] }];
  'game:discussion-start': [data: { timeRemaining: number }];
  'game:voting-start': [data: { candidates: string[]; timeRemaining: number; revote: boolean }];
  'game:vote-cast': [data: { voterId: string; targetId: string | 'abstain' }];
  'game:elimination': [data: { playerId: string; role: string; faction: string; votes: number }];
  'game:win': [data: { winningFaction: string; personalVictories: PersonalVictory[]; finalState: GameState }];
  'game:draw': [data: { reason: string }];
  'game:rematch': [data: { room: PublicRoomDTO }];
  'voice:user-joined': [data: { userId: string; stream: NativeMediaStream }];
  'voice:user-left': [data: { userId: string }];
  'voice:user-speaking': [data: { userId: string; speaking: boolean }];
  'voice:permission-changed': [data: { permissions: VoicePermissions }];
  'voice:offer': [data: { fromId: string; offer: any }];
  'voice:answer': [data: { fromId: string; answer: any }];
  'voice:ice-candidate': [data: { fromId: string; candidate: any }];
  'chat:message': [data: ChatMessage];
  'chat:history': [data: { messages: ChatMessage[] }];
  'system:reconnect': [data: { sessionToken: string }];
  'system:error': [data: { code: string; message: string }];
}

// Type helpers for Room player
type RoomPlayer = Room['players'] extends Map<string, infer P> ? P : never;
type GameEvent = {
  id: string;
  type: string;
  round: number;
  phase: GamePhase;
  timestamp: number;
  actorId?: string;
  targetId?: string;
  data: Record<string, unknown>;
  public: boolean;
};
type PersonalVictory = {
  playerId: string;
  roleId: string;
  condition: string;
  achieved: boolean;
};

// Simple event emitter implementation to avoid complex generics
type EventListener = (...args: unknown[]) => void;
type ListenerMap = Map<string, Set<EventListener>>;

class SimpleEventEmitter {
  private listeners: ListenerMap = new Map();

  on(event: string, listener: EventListener): this {
    if (!this.listeners.has(event)) {
      this.listeners.set(event, new Set());
    }
    this.listeners.get(event)!.add(listener);
    return this;
  }

  off(event: string, listener: EventListener): this {
    this.listeners.get(event)?.delete(listener);
    return this;
  }

  once(event: string, listener: EventListener): this {
    const onceListener: EventListener = (...args: unknown[]) => {
      this.off(event, onceListener);
      listener(...args);
    };
    return this.on(event, onceListener);
  }

  emit(event: string, ...args: unknown[]): boolean {
    const listeners = this.listeners.get(event);
    if (!listeners) return false;
    for (const listener of listeners) {
      listener(...args);
    }
    return true;
  }

  removeAllListeners(event?: string): this {
    if (event) {
      this.listeners.delete(event);
    } else {
      this.listeners.clear();
    }
    return this;
  }

  setMaxListeners(_n: number): this {
    // No-op for compatibility
    return this;
  }
}

class SocketService {
  private emitter = new SimpleEventEmitter();
  private socket: TypedSocket | null = null;
  private serverUrl: string;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 10;
  private reconnectDelay = 1000;
  private maxReconnectDelay = 30000;
  private connected = false;
  private connecting = false;
  private connectionState: ConnectionState = 'idle';
  private sessionToken: string | null = null;
  private roomCode: string | null = null;
  private playerId: string | null = null;
  private heartbeatInterval: ReturnType<typeof setInterval> | null = null;
  private connectTimeoutTimer: ReturnType<typeof setTimeout> | null = null;
  private wakingUpTimer: ReturnType<typeof setTimeout> | null = null;

  constructor(serverUrl?: string) {
    const savedUrl = MMKVStorage.getItem(SERVER_URL_STORAGE_KEY);
    this.serverUrl = serverUrl || savedUrl || DEFAULT_DEV_SERVER_URL;
  }

  private setConnectionState(state: ConnectionState, message?: string): void {
    this.connectionState = state;
    this.emit('connection_state', state, message);
  }

  public getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  // Subscribe to events with proper cleanup function
  public subscribe<K extends keyof SocketEventMap>(
    event: K,
    listener: (...args: SocketEventMap[K]) => void
  ): () => void {
    this.emitter.on(event, listener as EventListener);
    return () => this.emitter.off(event, listener as EventListener);
  }

  // Expose emitter methods for backward compatibility - return unsubscribe function
  public on<K extends keyof SocketEventMap>(event: K, listener: (...args: SocketEventMap[K]) => void): () => void {
    this.emitter.on(event, listener as EventListener);
    return () => this.emitter.off(event, listener as EventListener);
  }

  public off<K extends keyof SocketEventMap>(event: K, listener: (...args: SocketEventMap[K]) => void): void {
    this.emitter.off(event, listener as EventListener);
  }

  public once<K extends keyof SocketEventMap>(event: K, listener: (...args: SocketEventMap[K]) => void): () => void {
    const onceListener: EventListener = (...args: unknown[]) => {
      this.emitter.off(event, onceListener);
      listener(...args as SocketEventMap[K]);
    };
    this.emitter.on(event, onceListener);
    return () => this.emitter.off(event, onceListener);
  }

  // Emit to local listeners (server-to-client events)
  public emit<K extends keyof SocketEventMap>(event: K, ...args: SocketEventMap[K]): boolean {
    return this.emitter.emit(event, ...args);
  }

  // Emit to server (client-to-server events)
  public emitToServer<K extends keyof ClientToServerEvents>(
    event: K,
    ...args: Parameters<ClientToServerEvents[K]>
  ): void {
    this.socket?.emit(event, ...args);
  }

  // ============================================
  // CONNECTION MANAGEMENT
  // ============================================

  private clearConnectionTimers(): void {
    if (this.connectTimeoutTimer) {
      clearTimeout(this.connectTimeoutTimer);
      this.connectTimeoutTimer = null;
    }
    if (this.wakingUpTimer) {
      clearTimeout(this.wakingUpTimer);
      this.wakingUpTimer = null;
    }
  }

  connect(): Promise<void> {
    return new Promise((resolve, reject) => {
      if (this.socket?.connected) {
        this.setConnectionState('connected');
        resolve();
        return;
      }

      const validation = validateServerUrl(this.serverUrl);
      if (!validation.valid) {
        this.setConnectionState('invalid-url', validation.reason);
        reject(new Error(formatConnectionError('invalid-url', validation.reason)));
        return;
      }
      this.serverUrl = validation.normalized;

      if (this.connecting) {
        // Wait for existing connection attempt
        const checkConnection = setInterval(() => {
          if (this.socket?.connected) {
            clearInterval(checkConnection);
            resolve();
          } else if (!this.connecting) {
            clearInterval(checkConnection);
            reject(new Error(formatConnectionError(this.connectionState)));
          }
        }, 100);
        return;
      }

      // Clean up any stale disconnected socket instance before creating a new one
      if (this.socket) {
        this.socket.removeAllListeners();
        this.socket.disconnect();
        this.socket = null;
      }

      this.connecting = true;
      this.setConnectionState('connecting');

      // Try to restore session
      const session = SessionStorage.getSession();
      if (session && SessionStorage.isSessionValid()) {
        this.sessionToken = session.sessionToken;
        this.roomCode = session.roomCode;
        this.playerId = session.playerId;
      }

      this.socket = io(this.serverUrl, {
        path: '/socket.io',
        transports: ['polling', 'websocket'],
        upgrade: true,
        timeout: 45000,
        autoConnect: true,
        reconnection: false, // We handle reconnection manually
        auth: this.sessionToken ? { sessionToken: this.sessionToken } : undefined,
        query: this.playerId ? { playerId: this.playerId } : undefined,
      });

      this.setupEventHandlers();

      let settled = false;

      this.wakingUpTimer = setTimeout(() => {
        if (this.connecting && !this.connected) {
          this.setConnectionState('waking-up', formatConnectionError('waking-up'));
        }
      }, 4000);

      this.socket.on('connect', () => {
        this.clearConnectionTimers();
        this.connected = true;
        this.connecting = false;
        this.reconnectAttempts = 0;
        this.reconnectDelay = 1000;
        this.startHeartbeat();
        this.setConnectionState('connected');
        this.emit('connected');
        if (!settled) {
          settled = true;
          resolve();
        }
      });

      this.socket.on('connect_error', (error: Error) => {
        this.clearConnectionTimers();
        this.connecting = false;
        this.setConnectionState('unavailable', formatConnectionError('unavailable', error.message));
        this.emit('connection_error', error);
        if (!this.connected && !settled) {
          settled = true;
          reject(new Error(formatConnectionError('unavailable', error.message)));
        }
      });

      this.socket.on('disconnect', (reason: string) => {
        this.clearConnectionTimers();
        this.connected = false;
        this.stopHeartbeat();
        this.setConnectionState('reconnecting');
        this.emit('disconnected', reason);
        this.handleReconnect(reason);
      });

      // Set connection timeout (45s to allow free-tier server cold start)
      this.connectTimeoutTimer = setTimeout(() => {
        if (this.connecting && !this.connected) {
          this.clearConnectionTimers();
          this.connecting = false;
          this.socket?.disconnect();
          this.setConnectionState('timeout', formatConnectionError('timeout'));
          if (!settled) {
            settled = true;
            reject(new Error(formatConnectionError('timeout')));
          }
        }
      }, 45000);
    });
  }

  disconnect(): void {
    this.clearConnectionTimers();
    this.stopHeartbeat();
    if (this.socket) {
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
    }
    this.connected = false;
    this.connecting = false;
    this.setConnectionState('idle');
    SessionStorage.clearSession();
  }

  private handleReconnect(reason: string): void {
    if (reason === 'io server disconnect') {
      // Server initiated disconnect, don't reconnect automatically
      return;
    }

    if (this.reconnectAttempts >= this.maxReconnectAttempts) {
      this.emit('reconnect_failed');
      return;
    }

    this.reconnectAttempts++;
    const delay = Math.min(
      this.reconnectDelay * Math.pow(1.5, this.reconnectAttempts - 1),
      this.maxReconnectDelay
    );

    this.emit('reconnecting', { attempt: this.reconnectAttempts, delay });

    setTimeout(() => {
      this.connect().catch(() => {
        // Reconnection will be retried
      });
    }, delay);
  }

  private startHeartbeat(): void {
    this.heartbeatInterval = setInterval(() => {
      if (this.socket?.connected) {
        // Use type assertion for client-to-server event
        (this.socket as Socket<ClientToServerEvents, ServerToClientEvents>).emit('system:ping');
      }
    }, 25000);
  }

  private stopHeartbeat(): void {
    if (this.heartbeatInterval) {
      clearInterval(this.heartbeatInterval);
      this.heartbeatInterval = null;
    }
  }

  // ============================================
  // EVENT HANDLERS
  // ============================================

  private setupEventHandlers(): void {
    if (!this.socket) return;

    // Room events
    this.socket.on('room:created', (data: { room: PublicRoomDTO; player: PublicPlayerDTO }) => {
      this.roomCode = data.room.code;
      this.playerId = data.player.id;
      SessionStorage.saveSession(data.room.code, this.sessionToken || '', data.player.id);
      this.emit('room:created', data);
    });
    this.socket.on('room:joined', (data: { room: PublicRoomDTO; player: PublicPlayerDTO }) => {
      this.roomCode = data.room.code;
      this.playerId = data.player.id;
      SessionStorage.saveSession(data.room.code, this.sessionToken || '', data.player.id);
      this.emit('room:joined', data);
    });
    this.socket.on('room:left', (data: { playerId: string }) => this.emit('room:left', data));
    this.socket.on('room:updated', (data: { room: Partial<PublicRoomDTO> }) => this.emit('room:updated', data));
    this.socket.on('room:player-joined', (data: { player: RoomPlayerDTO }) => this.emit('room:player-joined', data));
    this.socket.on('room:player-left', (data: { playerId: string }) => this.emit('room:player-left', data));
    this.socket.on('room:player-updated', (data: { player: Partial<RoomPlayerDTO> & { id: string } }) => this.emit('room:player-updated', data));
    this.socket.on('room:host-changed', (data: { newHostId: string }) => this.emit('room:host-changed', data));
    this.socket.on('room:error', (data: { code: string; message: string }) => this.emit('room:error', data));
    this.socket.on('room:closed', () => {
      SessionStorage.clearSession();
      this.emit('room:closed');
    });

    // Game events
    this.socket.on('game:state-sync', (data: { snapshot: ActiveMatchSnapshotDTO }) => this.emit('game:state-sync', data));
    this.socket.on('game:phase-changed', (data: { phase: GamePhase; round: number; phaseEndsAt: number }) => this.emit('game:phase-changed', data));
    this.socket.on('game:role-reveal', (data: { role: string; faction: string }) => this.emit('game:role-reveal', data));
    this.socket.on('game:night-action-request', (data: { actions: string[]; validTargets: string[]; timeRemaining: number }) => this.emit('game:night-action-request', data));
    this.socket.on('game:night-action-confirmed', (data: { action: NightAction }) => this.emit('game:night-action-confirmed', data));
    this.socket.on('game:morning-announcement', (data: { events: GameEvent[]; eliminated: string[] }) => this.emit('game:morning-announcement', data));
    this.socket.on('game:discussion-start', (data: { timeRemaining: number }) => this.emit('game:discussion-start', data));
    this.socket.on('game:voting-start', (data: { candidates: string[]; timeRemaining: number; revote: boolean }) => this.emit('game:voting-start', data));
    this.socket.on('game:vote-cast', (data: { voterId: string; targetId: string | 'abstain' }) => this.emit('game:vote-cast', data));
    this.socket.on('game:elimination', (data: { playerId: string; role: string; faction: string; votes: number }) => this.emit('game:elimination', data));
    this.socket.on('game:win', (data: { winningFaction: string; personalVictories: PersonalVictory[]; finalState: GameState }) => this.emit('game:win', data));
    this.socket.on('game:draw', (data: { reason: string }) => this.emit('game:draw', data));
    this.socket.on('game:rematch', (data: { room: PublicRoomDTO }) => this.emit('game:rematch', data));

    // Voice events
    this.socket.on('voice:user-joined', (data: { userId: string; stream: NativeMediaStream }) => this.emit('voice:user-joined', data));
    this.socket.on('voice:user-left', (data: { userId: string }) => this.emit('voice:user-left', data));
    this.socket.on('voice:user-speaking', (data: { userId: string; speaking: boolean }) => this.emit('voice:user-speaking', data));
    this.socket.on('voice:permission-changed', (data: { permissions: VoicePermissions }) => this.emit('voice:permission-changed', data));
    // Use type assertion for voice signaling events due to Socket.IO type constraints
    (this.socket as any).on('voice:offer', (data: { fromId: string; offer: any }) => this.emit('voice:offer', data));
    (this.socket as any).on('voice:answer', (data: { fromId: string; answer: any }) => this.emit('voice:answer', data));
    (this.socket as any).on('voice:ice-candidate', (data: { fromId: string; candidate: any }) => this.emit('voice:ice-candidate', data));

    // Chat events
    this.socket.on('chat:message', (data: ChatMessage) => this.emit('chat:message', data));
    this.socket.on('chat:history', (data: { messages: ChatMessage[] }) => this.emit('chat:history', data));

    // System events
    // Note: system:pong is a server-to-client event we listen for - use any to bypass Socket.IO type restrictions
    (this.socket as any).on('system:pong', () => { /* Heartbeat response */ });
    this.socket.on('system:reconnect', (data: { sessionToken: string }) => {
      this.sessionToken = data.sessionToken;
      this.emit('system:reconnect', data);
    });
    this.socket.on('system:error', (data: { code: string; message: string }) => this.emit('system:error', data));
  }

  // ============================================
  // ROOM ACTIONS
  // ============================================

  createRoom(settings: Partial<RoomSettings>, nickname: string, avatar?: string): void {
    this.socket?.emit('room:create', { settings, nickname, avatar });
  }

  joinRoom(code: string, nickname: string, avatar?: string): void {
    this.socket?.emit('room:join', { code: code.toUpperCase(), nickname, avatar });
  }

  leaveRoom(): void {
    this.socket?.emit('room:leave');
    SessionStorage.clearSession();
  }

  updateRoomSettings(settings: Partial<RoomSettings>): void {
    this.socket?.emit('room:update-settings', settings);
  }

  kickPlayer(playerId: string): void {
    this.socket?.emit('room:kick-player', { playerId });
  }

  toggleReady(): void {
    this.socket?.emit('room:toggle-ready');
  }

  startGame(): void {
    this.socket?.emit('room:start-game');
  }

  // ============================================
  // GAME ACTIONS
  // ============================================

  submitNightAction(action: NightAction): void {
    this.socket?.emit('game:night-action', action);
  }

  castVote(targetId: string | 'abstain'): void {
    this.socket?.emit('game:vote', { targetId });
  }

  confirmVote(): void {
    this.socket?.emit('game:confirm-vote');
  }

  requestRematch(): void {
    this.socket?.emit('game:request-rematch');
  }

  requestMatchSync(): void {
    this.socket?.emit('game:request-sync');
  }

  // ============================================
  // VOICE ACTIONS
  // ============================================

  joinVoice(roomId: string): void {
    this.socket?.emit('voice:join', { roomId });
  }

  leaveVoice(): void {
    this.socket?.emit('voice:leave');
  }

  setMuted(muted: boolean): void {
    this.socket?.emit('voice:mute', { muted });
  }

  setSpeaking(speaking: boolean): void {
    this.socket?.emit('voice:speaking', { speaking });
  }

  // ============================================
  // CHAT ACTIONS
  // ============================================

  sendChatMessage(channel: ChatChannel, message: string): void {
    this.socket?.emit('chat:send', { channel, message });
  }

  // ============================================
  // SYSTEM
  // ============================================

  reconnectWithSession(sessionToken: string): void {
    this.sessionToken = sessionToken;
    this.socket?.emit('system:reconnect', { sessionToken });
  }

  // ============================================
  // GETTERS
  // ============================================

  isConnected(): boolean {
    return this.connected;
  }

  getSocket(): TypedSocket | null {
    return this.socket;
  }

  getRoomCode(): string | null {
    return this.roomCode;
  }

  getPlayerId(): string | null {
    return this.playerId;
  }

  getSessionToken(): string | null {
    return this.sessionToken;
  }

  // ============================================
  // UTILITY
  // ============================================

  setServerUrl(url: string): void {
    const validation = validateServerUrl(url);
    const normalized = validation.normalized || url.trim();
    if (this.socket) {
      this.clearConnectionTimers();
      this.stopHeartbeat();
      this.socket.removeAllListeners();
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;
      this.connecting = false;
      this.setConnectionState('idle');
    }
    this.serverUrl = normalized;
    MMKVStorage.setItem(SERVER_URL_STORAGE_KEY, normalized);
  }

  getServerUrl(): string {
    return this.serverUrl;
  }
}

// Singleton instance
export const socketService = new SocketService();

// React hook for using socket service
export function useSocketService() {
  return socketService;
}

// Alias for backward compatibility
export const useSocket = useSocketService;

// Initialize socket connection on app start
export async function initializeSocket(serverUrl?: string): Promise<void> {
  if (serverUrl) {
    socketService.setServerUrl(serverUrl);
  }
  try {
    await socketService.connect();
  } catch (error) {
    console.warn('Socket connection failed:', error);
  }
}