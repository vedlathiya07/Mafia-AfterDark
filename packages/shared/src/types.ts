/**
 * Mafia: After Dark - Shared Types
 * Core type definitions shared between mobile and server
 */

// ============================================
// PLAYER & ROOM TYPES
// ============================================

export type Faction = 'mafia' | 'town' | 'neutral';

export type RoleId =
  | 'citizen'
  | 'police'
  | 'doctor'
  | 'mayor'
  | 'vigilante'
  | 'spy'
  | 'mafia'
  | 'jester'
  | 'assassin'
  | 'survivor'
  | 'executioner';

export interface Role {
  id: RoleId;
  name: string;
  faction: Faction;
  objective: string;
  ability: string;
  restrictions?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  icon: string;
  maxCount?: number;
  defaultCount?: number;
}

export interface Player {
  id: string;
  socketId: string;
  nickname: string;
  avatar?: string;
  initials: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  joinedAt: number;
}

export interface RoomPlayer extends Player {
  role?: RoleId;
  faction?: Faction;
  alive: boolean;
  voteTarget?: string;
  nightAction?: NightAction;
  isMuted: boolean;
  isSpeaking: boolean;
  spectatorInfo: SpectatorLevel;
}

export type SpectatorLevel = 'limited' | 'full' | 'none';

export interface RoomSettings {
  gameMode: GameMode;
  playerCount: number;
  maxPlayers: number;
  nightDuration: number; // seconds
  discussionDuration: number; // seconds
  votingDuration: number; // seconds
  revoteDuration: number; // seconds
  roleReveal: 'all' | 'faction' | 'none';
  spectatorLevel: SpectatorLevel;
  voicePermissions: VoicePermissions;
  distributionMethod?: 'automatic' | 'manual' | 'hybrid';
  customRoles: Partial<Record<RoleId, number>>;
  randomEvents: boolean;
  secretMissions: boolean;
}

export type GameMode = 'classic' | 'quick' | 'mystery' | 'advanced' | 'chaos' | 'custom';

export interface VoicePermissions {
  lobby: 'public';
  roleReveal: 'restricted';
  night: 'mafia-only';
  morning: 'moderator';
  discussion: 'living-public';
  voting: 'configured';
  spectator: 'separate';
  results: 'public';
}

export interface RoomLobbySummary {
  revision: number;
  minPlayers: number;
  maxPlayers: number;
  targetPlayers: number;
  seatedPlayerCount: number;
  connectedPlayerCount: number;
  readyPlayerCount: number;
  eligiblePlayerCount: number;
  spectatorCount: number;
  openSeatCount: number;
  canStart: boolean;
  startBlockers: string[];
}

export interface Room {
  id: string;
  code: string;
  name?: string;
  hostId: string;
  settings: RoomSettings;
  players: Map<string, RoomPlayer>;
  state: RoomState;
  createdAt: number;
  startedAt?: number;
  endedAt?: number;
  revision?: number;
  summary?: RoomLobbySummary;
}

export type RoomState = 'lobby' | 'role-assignment' | 'role-reveal' | 'playing' | 'ended';

// ============================================
// GAME ENGINE TYPES
// ============================================

export type GamePhase =
  | 'lobby'
  | 'role-assignment'
  | 'role-reveal'
  | 'night'
  | 'dawn'
  | 'morning'
  | 'discussion'
  | 'voting'
  | 'revoting'
  | 'elimination'
  | 'win-evaluation'
  | 'results'
  | 'rematch';

export interface GameState {
  roomId: string;
  phase: GamePhase;
  round: number;
  maxRounds: number;
  phaseEndsAt: number;
  players: Map<string, GamePlayer>;
  nightActions: Map<string, NightAction>;
  votes: Map<string, Vote>;
  eliminatedPlayers: string[];
  winningFaction?: Faction;
  personalVictories: PersonalVictory[];
  events: GameEvent[];
  randomEvent?: RandomEvent;
  revoteCandidates?: string[]; // Candidates eligible for revote (from initial vote tie)
  gameMode: GameMode;
}

export interface GamePlayer {
  id: string;
  nickname: string;
  avatar?: string;
  initials: string;
  role: RoleId;
  faction: Faction;
  alive: boolean;
  voteWeight: number;
  abilitiesUsed: Partial<Record<string, number>>;
  nightAction?: NightAction;
  voteTarget?: string;
  isHost: boolean;
  spectatorLevel: SpectatorLevel;
  executionerTarget?: string; // Only for Executioner: assigned Town target
}

export type NightActionType =
  | 'mafia-kill'
  | 'police-investigate'
  | 'doctor-protect'
  | 'vigilante-kill'
  | 'assassin-kill'
  | 'spy-intel'
  | 'mayor-reveal'
  | 'survivor-protect';

export interface NightAction {
  type: NightActionType;
  actorId: string;
  targetId?: string;
  timestamp: number;
  resolved: boolean;
  result?: NightActionResult;
}

export interface NightActionResult {
  success: boolean;
  message?: string;
  data?: Record<string, unknown>;
}

export interface Vote {
  voterId: string;
  targetId: string | 'abstain';
  weight: number;
  timestamp: number;
  locked: boolean;
}

export type WinCondition =
  | 'town'
  | 'mafia'
  | 'assassin'
  | 'jester'
  | 'survivor'
  | 'executioner'
  | 'draw';

export interface PersonalVictory {
  playerId: string;
  roleId: RoleId;
  condition: WinCondition;
  achieved: boolean;
}

export interface GameEvent {
  id: string;
  type: GameEventType;
  round: number;
  phase: GamePhase;
  timestamp: number;
  actorId?: string;
  targetId?: string;
  data: Record<string, unknown>;
  public: boolean;
}

export type GameEventType =
  | 'game-start'
  | 'role-assigned'
  | 'night-start'
  | 'night-action'
  | 'night-resolution'
  | 'morning-announcement'
  | 'player-eliminated'
  | 'player-died'
  | 'vote-cast'
  | 'vote-revoked'
  | 'revote-start'
  | 'phase-transition'
  | 'win-evaluation'
  | 'game-end'
  | 'random-event'
  | 'secret-mission-complete'
  | 'host-changed'
  | 'player-joined'
  | 'player-left'
  | 'player-reconnected';

export interface RandomEvent {
  id: string;
  type: RandomEventType;
  round: number;
  data: Record<string, unknown>;
  announced: boolean;
}

export type RandomEventType =
  | 'city-blackout'
  | 'emergency-trial'
  | 'anonymous-tip'
  | 'double-investigation'
  | 'silent-night';

export interface SecretMission {
  id: string;
  playerId: string;
  type: SecretMissionType;
  description: string;
  completed: boolean;
  reward?: MissionReward;
}

export type SecretMissionType =
  | 'accurate-vote'
  | 'protect-target'
  | 'investigate-mafia'
  | 'survive-rounds'
  | 'deceive-town'
  | 'eliminate-target';

export interface MissionReward {
  type: 'title' | 'avatar' | 'badge' | 'xp';
  value: string;
  amount?: number;
}

// ============================================
// NETWORK DTOs (JSON-serializable, no Maps)
// ============================================

/**
 * Sanitized public player data for network transmission
 * Uses array instead of Map, omits private fields (role, faction, executionerTarget, voteTarget, nightAction)
 */
export interface PublicPlayerDTO {
  id: string;
  socketId: string;
  nickname: string;
  avatar?: string;
  initials: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  joinedAt: number;
  alive: boolean;
  isMuted: boolean;
  isSpeaking: boolean;
  spectatorInfo: SpectatorLevel;
}

/**
 * Sanitized public room data for network transmission
 * Uses array of PublicPlayerDTO instead of Map, omits server-only fields
 */
export interface PublicRoomDTO {
  id: string;
  code: string;
  name?: string;
  hostId: string;
  settings: RoomSettings;
  players: PublicPlayerDTO[];
  state: RoomState;
  createdAt: number;
  startedAt?: number;
  endedAt?: number;
  revision?: number;
  summary?: RoomLobbySummary;
}

/**
 * Room player data for lobby events (includes role/faction for host/game start)
 * Still JSON-serializable (array-based)
 */
export interface RoomPlayerDTO {
  id: string;
  socketId: string;
  nickname: string;
  avatar?: string;
  initials: string;
  isHost: boolean;
  isReady: boolean;
  isConnected: boolean;
  joinedAt: number;
  alive: boolean;
  isMuted: boolean;
  isSpeaking: boolean;
  spectatorInfo: SpectatorLevel;
  role?: RoleId;
  faction?: Faction;
  voteTarget?: string;
  nightAction?: NightAction;
  executionerTarget?: string;
}

// ============================================
// NETWORK TYPES
// ============================================

export interface ServerToClientEvents {
  // Room events - use DTOs for JSON serialization
  'room:created': (data: { room: PublicRoomDTO; player: PublicPlayerDTO }) => void;
  'room:joined': (data: { room: PublicRoomDTO; player: PublicPlayerDTO }) => void;
  'room:left': (data: { playerId: string }) => void;
  'room:updated': (data: { room: Partial<PublicRoomDTO> }) => void;
  'room:player-joined': (data: { player: RoomPlayerDTO }) => void;
  'room:player-left': (data: { playerId: string }) => void;
  'room:player-updated': (data: { player: Partial<RoomPlayerDTO> & { id: string } }) => void;
  'room:host-changed': (data: { newHostId: string }) => void;
  'room:error': (data: { code: string; message: string }) => void;
  'room:closed': () => void;

  // Game events
  'game:state-sync': (data: { snapshot: ActiveMatchSnapshotDTO }) => void;
  'game:phase-changed': (data: { phase: GamePhase; round: number; phaseEndsAt: number }) => void;
  'game:role-reveal': (data: { role: RoleId; faction: Faction }) => void;
  'game:night-action-request': (data: { actions: NightActionType[]; validTargets: string[]; timeRemaining: number }) => void;
  'game:night-action-confirmed': (data: { action: NightAction }) => void;
  'game:morning-announcement': (data: { events: GameEvent[]; eliminated: string[] }) => void;
  'game:discussion-start': (data: { timeRemaining: number }) => void;
  'game:voting-start': (data: { candidates: string[]; timeRemaining: number; revote: boolean }) => void;
  'game:vote-cast': (data: { voterId: string; targetId: string | 'abstain' }) => void;
  'game:elimination': (data: { playerId: string; role: RoleId; faction: Faction; votes: number }) => void;
  'game:win': (data: { winningFaction: Faction; personalVictories: PersonalVictory[]; finalState: GameState }) => void;
  'game:draw': (data: { reason: string }) => void;
  'game:rematch': (data: { room: PublicRoomDTO }) => void;

  // Voice events
  'voice:user-joined': (data: { userId: string; stream: any }) => void;
  'voice:user-left': (data: { userId: string }) => void;
  'voice:user-speaking': (data: { userId: string; speaking: boolean }) => void;
  'voice:permission-changed': (data: { permissions: VoicePermissions }) => void;
  'voice:offer': (data: { fromId: string; offer: any }) => void;
  'voice:answer': (data: { fromId: string; answer: any }) => void;
  'voice:ice-candidate': (data: { fromId: string; candidate: any }) => void;

  // Chat events
  'chat:message': (data: ChatMessage) => void;
  'chat:history': (data: { messages: ChatMessage[] }) => void;

  // System events
  'system:ping': () => void;
  'system:reconnect': (data: { sessionToken: string }) => void;
  'system:error': (data: { code: string; message: string }) => void;
}

export interface ClientToServerEvents {
  // Room events
  'room:create': (data: { settings: Partial<RoomSettings>; nickname: string; avatar?: string }) => void;
  'room:join': (data: { code: string; nickname: string; avatar?: string }) => void;
  'room:leave': () => void;
  'room:update-settings': (data: Partial<RoomSettings>) => void;
  'room:kick-player': (data: { playerId: string }) => void;
  'room:toggle-ready': () => void;
  'room:start-game': () => void;

  // Game events
  'game:request-sync': () => void;
  'game:night-action': (data: NightAction) => void;
  'game:vote': (data: { targetId: string | 'abstain' }) => void;
  'game:confirm-vote': () => void;
  'game:request-rematch': () => void;

  // Voice events
  'voice:join': (data: { roomId: string }) => void;
  'voice:leave': () => void;
  'voice:mute': (data: { muted: boolean }) => void;
  'voice:speaking': (data: { speaking: boolean }) => void;
  'voice:offer': (data: { targetId: string; offer: any }) => void;
  'voice:answer': (data: { targetId: string; answer: any }) => void;
  'voice:ice-candidate': (data: { targetId: string; candidate: any }) => void;

  // Chat events
  'chat:send': (data: { channel: ChatChannel; message: string }) => void;

  // System events
  'system:pong': () => void;
  'system:reconnect': (data: { sessionToken: string }) => void;
}

export type ChatChannel = 'lobby' | 'public' | 'mafia' | 'spectator' | 'system';

export interface ChatMessage {
  id: string;
  channel: ChatChannel;
  senderId: string;
  senderName: string;
  senderRole?: RoleId;
  message: string;
  timestamp: number;
  system?: boolean;
}

export interface InterServerEvents {
  ping: () => void;
}

export interface PublicMatchPlayerDTO {
  id: string;
  nickname: string;
  avatar: string;
  initials: string;
  alive: boolean;
  isConnected: boolean;
  isHost: boolean;
  isMuted: boolean;
  isSpeaking: boolean;
  revealedRole?: RoleId;
  revealedFaction?: Faction;
}

export interface MorningEliminationDTO {
  playerId: string;
  nickname: string;
  avatar: string;
  initials: string;
  role?: RoleId;
  faction?: Faction;
}

export interface ActiveMatchSnapshotDTO {
  matchId: string;
  roomId: string;
  revision: number;
  phase: GamePhase;
  round: number;
  phaseStartedAt: number;
  phaseEndsAt: number;
  players: PublicMatchPlayerDTO[];
  self: {
    playerId: string;
    role: RoleId;
    faction: Faction;
    alive: boolean;
    voteWeight: number;
    availableActions: NightActionType[];
    validTargets: string[];
    submittedNightAction: NightAction | null;
    submittedVoteTarget: string | 'abstain' | null;
    voteLocked: boolean;
    mafiaTeammateIds: string[];
    investigationResults: Array<{
      targetId: string;
      targetName: string;
      faction: Faction;
      round: number;
    }>;
  };
  votingCandidates: string[];
  revoteActive: boolean;
  morningAnnouncement?: {
    round: number;
    eliminated: MorningEliminationDTO[];
    events: GameEvent[];
  };
  latestElimination?: {
    playerId: string;
    nickname: string;
    avatar: string;
    initials: string;
    role?: RoleId;
    faction?: Faction;
    votes: number;
    round: number;
  };
  voicePermissions: VoicePermissions;
}

export interface SocketData {
  userId: string;
  roomId?: string;
  sessionToken?: string;
  player?: RoomPlayer;
}

// ============================================
// CONFIGURATION TYPES
// ============================================

export interface GameConfig {
  roles: Record<RoleId, Role>;
  defaultRoleCounts: Partial<Record<GameMode, Partial<Record<RoleId, number>>>>;
  minPlayers: number;
  maxPlayers: number;
  phaseDurations: {
    night: number;
    dawn: number;
    morning: number;
    discussion: number;
    voting: number;
    revote: number;
    roleReveal: number;
    elimination: number;
    results: number;
  };
  winConditions: WinConditionConfig;
  randomEvents: RandomEventConfig[];
  secretMissions: SecretMissionConfig[];
}

export interface WinConditionConfig {
  town: { description: string; check: (state: GameState) => boolean };
  mafia: { description: string; check: (state: GameState) => boolean };
  assassin: { description: string; check: (state: GameState) => boolean };
  jester: { description: string; check: (state: GameState, playerId: string) => boolean };
  survivor: { description: string; check: (state: GameState, playerId: string) => boolean };
  executioner: { description: string; check: (state: GameState, playerId: string) => boolean };
  draw: { description: string; check: (state: GameState) => boolean };
}

export interface RandomEventConfig {
  type: RandomEventType;
  name: string;
  description: string;
  probability: number;
  minRound: number;
  maxRound?: number;
  effect: (state: GameState) => Partial<GameState>;
}

export interface SecretMissionConfig {
  type: SecretMissionType;
  name: string;
  description: string;
  eligibleRoles: RoleId[];
  probability: number;
  reward: MissionReward;
  checkComplete: (state: GameState, playerId: string) => boolean;
}

// ============================================
// LOCAL STORAGE TYPES
// ============================================

export interface LocalProfile {
  id: string;
  nickname: string;
  avatar?: string;
  initials: string;
  language: SupportedLanguage;
  createdAt: number;
  updatedAt: number;
}

export interface LocalStats {
  matchesPlayed: number;
  wins: number;
  losses: number;
  draws: number;
  roleStats: Partial<Record<RoleId, RoleStats>>;
  factionStats: Partial<Record<Faction, FactionStats>>;
  achievements: Achievement[];
  titles: Title[];
  unlockedAvatars: string[];
  favoriteConfigs: RoomSettings[];
  matchHistory: MatchHistoryEntry[];
}

export interface RoleStats {
  played: number;
  won: number;
  lost: number;
  winRate: number;
  masteries: RoleMastery[];
}

export interface FactionStats {
  played: number;
  won: number;
  lost: number;
  winRate: number;
}

export type RoleMastery =
  | 'novice'
  | 'apprentice'
  | 'adept'
  | 'expert'
  | 'master'
  | 'grandmaster';

export interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  unlockedAt: number;
  progress?: number;
  maxProgress?: number;
}

export interface Title {
  id: string;
  name: string;
  description: string;
  rarity: 'common' | 'rare' | 'epic' | 'legendary';
  unlockedAt: number;
  equipped: boolean;
}

export interface MatchHistoryEntry {
  id: string;
  roomCode: string;
  gameMode: GameMode;
  date: number;
  duration: number;
  round: number;
  role: RoleId;
  faction: Faction;
  alive: boolean;
  won: boolean;
  personalVictory?: WinCondition;
  awards: string[];
  players: { id: string; nickname: string; role: RoleId; alive: boolean }[];
}

export type SupportedLanguage = 'en' | 'hi' | 'gu';

export interface AudioSettings {
  musicVolume: number;
  sfxVolume: number;
  moderatorVolume: number;
  voiceVolume: number;
  hapticsEnabled: boolean;
  reducedMotion: boolean;
  animationIntensity: 'low' | 'medium' | 'high';
}

export interface AppSettings {
  language: SupportedLanguage;
  audio: AudioSettings;
  notifications: boolean;
  autoJoinVoice: boolean;
  showTutorial: boolean;
  dataExportVersion: number;
}

// ============================================
// UTILITY TYPES
// ============================================

export type DeepPartial<T> = {
  [P in keyof T]?: T[P] extends object ? DeepPartial<T[P]> : T[P];
};

export type RequireAtLeastOne<T, Keys extends keyof T = keyof T> = Pick<T, Exclude<keyof T, Keys>> &
  { [K in Keys]-?: Required<Pick<T, K>> & Partial<Pick<T, Exclude<Keys, K>>> }[Keys];

export type NonEmptyArray<T> = [T, ...T[]];

export interface PaginatedResponse<T> {
  items: T[];
  total: number;
  page: number;
  pageSize: number;
  hasMore: boolean;
}