/**
 * Mafia: After Dark - Server Configuration
 * Environment-based configuration management
 */

import dotenv from 'dotenv';

dotenv.config();

export interface ServerConfig {
  port: number;
  host: string;
  nodeEnv: string;
  corsOrigin: string;
  logLevel: string;
  roomCodeLength: number;
  roomCodeChars: string;
  maxRooms: number;
  maxPlayersPerRoom: number;
  minPlayersPerRoom: number;
  roomCleanupIntervalMs: number;
  roomMaxAgeMs: number;
  sessionTokenBytes: number;
  heartbeatIntervalMs: number;
  maxReconnectAttempts: number;
}

export const config: ServerConfig = {
  port: parseInt(process.env.PORT || '3000', 10),
  host: process.env.HOST || '0.0.0.0',
  nodeEnv: process.env.NODE_ENV || 'development',
  corsOrigin: process.env.CORS_ORIGIN || '*',
  logLevel: process.env.LOG_LEVEL || 'info',
  roomCodeLength: parseInt(process.env.ROOM_CODE_LENGTH || '6', 10),
  roomCodeChars: process.env.ROOM_CODE_CHARS || 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
  maxRooms: parseInt(process.env.MAX_ROOMS || '100', 10),
  maxPlayersPerRoom: parseInt(process.env.MAX_PLAYERS_PER_ROOM || '16', 10),
  minPlayersPerRoom: parseInt(process.env.MIN_PLAYERS_PER_ROOM || '4', 10),
  roomCleanupIntervalMs: parseInt(process.env.ROOM_CLEANUP_INTERVAL_MS || '60000', 10),
  roomMaxAgeMs: parseInt(process.env.ROOM_MAX_AGE_MS || '3600000', 10),
  sessionTokenBytes: parseInt(process.env.SESSION_TOKEN_BYTES || '32', 10),
  heartbeatIntervalMs: parseInt(process.env.HEARTBEAT_INTERVAL_MS || '25000', 10),
  maxReconnectAttempts: parseInt(process.env.MAX_RECONNECT_ATTEMPTS || '10', 10),
};

export function validateConfig(): void {
  if (config.port < 1 || config.port > 65535) {
    throw new Error('Invalid PORT: must be between 1 and 65535');
  }
  if (config.roomCodeLength < 4 || config.roomCodeLength > 10) {
    throw new Error('Invalid ROOM_CODE_LENGTH: must be between 4 and 10');
  }
  if (config.maxRooms < 1) {
    throw new Error('Invalid MAX_ROOMS: must be at least 1');
  }
  if (config.maxPlayersPerRoom < 2 || config.maxPlayersPerRoom > 50) {
    throw new Error('Invalid MAX_PLAYERS_PER_ROOM: must be between 2 and 50');
  }
  if (config.minPlayersPerRoom < 2 || config.minPlayersPerRoom > config.maxPlayersPerRoom) {
    throw new Error('Invalid MIN_PLAYERS_PER_ROOM: must be between 2 and MAX_PLAYERS_PER_ROOM');
  }
}