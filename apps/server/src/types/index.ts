/**
 * Mafia: After Dark - Server Types
 * Server-specific type definitions extending shared types
 */

import {
  Room,
  RoomPlayer,
  RoomSettings,
  RoomState,
  GameState,
  GamePlayer,
  GamePhase,
  NightAction,
  NightActionType,
  Vote,
  Faction,
  RoleId,
  GameEvent,
  PersonalVictory,
  RandomEvent,
  SecretMission,
  ChatMessage,
  ChatChannel,
  VoicePermissions,
  SocketData,
} from '@mafia-after-dark/shared';

// Re-export MatchState for use in socket handlers
export type { MatchState } from '../managers/MatchManager';

// ============================================
// SERVER-SPECIFIC TYPES
// ============================================

/**
 * Extended room with server-only fields
 */
export interface ServerRoom extends Omit<Room, 'players'> {
  matchId?: string;
  gameState?: ServerGameState;
  phaseTimer?: NodeJS.Timeout;
  phaseDeadline: number;
  sessionTokens: Map<string, string>; // playerId -> sessionToken
  pendingActions: Map<string, NightAction>; // playerId -> action (for validation)
  pendingVotes: Map<string, Vote>; // playerId -> vote
  voiceChannels: Map<string, Set<string>>; // channelName -> Set<playerId>
  chatHistory: ChatMessage[];
  createdAt: number;
  updatedAt: number;
  players: Map<string, ConnectedPlayer>;
}

/**
 * Extended game state with server-only fields
 */
export interface ServerGameState extends GameState {
  matchId: string;
  startedAt: number;
  roundStartTimes: number[];
  nightActionsSubmitted: Set<string>;
  votesSubmitted: Set<string>;
  executionerTargets: Map<string, string>; // executionerId -> targetId
  doctorLastProtected: Map<string, string>; // doctorId -> targetId
  mayorRevealed: Set<string>;
  vigilanteLostAbility: Set<string>;
  randomEvent?: RandomEvent;
  secretMissions: Map<string, SecretMission>; // playerId -> mission
}

/**
 * Player session information
 */
export interface PlayerSession {
  playerId: string;
  roomId: string;
  sessionToken: string;
  socketId: string;
  connectedAt: number;
  lastActivity: number;
  reconnecting: boolean;
}

/**
 * Server-side player with connection info
 */
export interface ConnectedPlayer extends RoomPlayer {
  socketId: string;
  sessionToken: string;
  connected: boolean;
  lastPing: number;
}

/**
 * Room creation options
 */
export interface CreateRoomOptions {
  name?: string;
  settings: Partial<RoomSettings>;
  hostNickname: string;
  hostAvatar?: string;
  hostSocketId: string;
}

/**
 * Room join options
 */
export interface JoinRoomOptions {
  code: string;
  nickname: string;
  avatar?: string;
  socketId: string;
  sessionToken?: string; // For reconnection
}

/**
 * Game start options
 */
export interface StartGameOptions {
  roomId: string;
  hostId: string;
}

/**
 * Night action submission
 */
export interface SubmitNightActionOptions {
  roomId: string;
  playerId: string;
  action: NightAction;
}

/**
 * Vote submission
 */
export interface SubmitVoteOptions {
  roomId: string;
  playerId: string;
  targetId: string | 'abstain';
}

/**
 * Chat message submission
 */
export interface SubmitChatMessageOptions {
  roomId: string;
  playerId: string;
  channel: ChatChannel;
  message: string;
}

/**
 * Voice signaling
 */
export interface VoiceSignalOptions {
  roomId: string;
  fromPlayerId: string;
  toPlayerId: string;
  signalType: 'offer' | 'answer' | 'ice-candidate';
  payload: any;
}

/**
 * Server events for internal communication
 */
export type ServerEventType =
  | 'room:created'
  | 'room:deleted'
  | 'room:player-joined'
  | 'room:player-left'
  | 'room:host-changed'
  | 'game:phase-changed'
  | 'game:started'
  | 'game:ended'
  | 'game:win'
  | 'game:draw'
  | 'player:reconnected'
  | 'player:disconnected'
  | 'voice:channel-changed';

export interface ServerEvent<T = any> {
  type: ServerEventType;
  timestamp: number;
  roomId?: string;
  playerId?: string;
  data: T;
}

/**
 * Health check response
 */
export interface HealthCheckResponse {
  status: 'healthy' | 'degraded' | 'unhealthy';
  timestamp: number;
  uptime: number;
  rooms: number;
  players: number;
  memoryUsage: NodeJS.MemoryUsage;
  version: string;
}

/**
 * Room summary for listings
 */
export interface RoomSummary {
  id: string;
  code: string;
  name?: string;
  hostId: string;
  playerCount: number;
  maxPlayers: number;
  gameMode: RoomSettings['gameMode'];
  state: RoomState;
  createdAt: number;
  hasPassword: boolean;
}

/**
 * Player summary for room view
 */
export interface PlayerSummary {
  id: string;
  nickname: string;
  avatar?: string;
  initials: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  alive?: boolean;
  role?: RoleId;
  faction?: Faction;
  isMuted: boolean;
  isSpeaking: boolean;
}

/**
 * Game state summary for clients
 */
export interface GameStateSummary {
  phase: GamePhase;
  round: number;
  maxRounds: number;
  phaseEndsAt: number;
  alivePlayers: PlayerSummary[];
  eliminatedPlayers: PlayerSummary[];
  timeRemaining: number;
  myRole?: RoleId;
  myFaction?: Faction;
  myAlive: boolean;
  myVoteWeight: number;
  validVoteTargets?: string[];
  validNightTargets?: string[];
  availableNightActions?: NightActionType[];
}

/**
 * Action validation result
 */
export interface ActionValidationResult {
  valid: boolean;
  error?: string;
  validTargets: string[];
}

/**
 * Vote resolution result
 */
export interface VoteResolutionResult {
  eliminatedId: string | null;
  votes: Map<string, number>;
  revote: boolean;
  tiedCandidates: string[];
}

/**
 * Win evaluation result
 */
export interface WinEvaluationResult {
  gameOver: boolean;
  winningFaction?: Faction;
  personalVictories: PersonalVictory[];
  draw: boolean;
  reason: string;
}

/**
 * Phase transition result
 */
export interface PhaseTransitionResult {
  nextPhase: GamePhase;
  duration: number;
  actionsRequired: string[]; // Player IDs who need to act
}

/**
 * Reconnection result
 */
export interface ReconnectionResult {
  success: boolean;
  room?: ServerRoom;
  player?: ConnectedPlayer;
  gameState?: GameStateSummary;
  error?: string;
}

// ============================================
// SOCKET.IO EXTENSIONS
// ============================================

/**
 * Extended socket data with session info
 */
export interface ExtendedSocketData extends SocketData {
  sessionToken: string;
  authenticated: boolean;
  rateLimited: boolean;
}

/**
 * Authenticated socket interface
 */
export interface AuthenticatedSocket {
  id: string;
  data: ExtendedSocketData;
  emit<K extends string>(event: K, ...args: any[]): boolean;
  on<K extends string>(event: K, listener: (...args: any[]) => void): this;
  off<K extends string>(event: K, listener: (...args: any[]) => void): this;
  disconnect(): void;
  join(room: string): this;
  leave(room: string): this;
  to(room: string): AuthenticatedSocket;
  in(room: string): AuthenticatedSocket;
}