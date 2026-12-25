/**
 * Mafia: After Dark - Server Entry Point
 * Initializes HTTP server, Socket.IO, and connects all managers
 */

import express from 'express';
import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import cors from 'cors';
import { config, validateConfig } from './config';
import { logger } from './services/logger';
import { roomManager } from './managers/RoomManager';
import { sessionManager } from './managers/SessionManager';
import { matchManager } from './managers/MatchManager';
import { GamePhaseScheduler } from './services/GamePhaseScheduler';
import { initializeRoomSocketHandlers } from './socket/RoomSocketHandler';
import { initializeGameplaySocketHandlers } from './socket/GameplaySocketHandler';
import { initializeVoiceSocketHandlers, emitVoicePermissionsForPhase } from './socket/VoiceSocketHandler';
import {
  emitNightActionRequests,
  emitVotingStart,
  emitMorningAnnouncement,
  emitElimination,
  emitMatchWin,
  emitMatchDraw,
  emitMatchSnapshotToAll,
} from './socket/GameplaySocketHandler';
import { HealthCheckResponse } from './types';
import { PersonalVictory, Faction } from '@mafia-after-dark/shared';

// ============================================
// SERVER STATE
// ============================================

let httpServer: ReturnType<typeof createServer> | null = null;
let io: SocketIOServer | null = null;
let phaseScheduler: GamePhaseScheduler | null = null;
let isShuttingDown = false;
const startTime = Date.now();

// ============================================
// EXPRESS APP SETUP
// ============================================

const app = express();

// CORS configuration
const corsOptions: cors.CorsOptions = {
  origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map(o => o.trim()),
  credentials: true,
  methods: ['GET', 'POST', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization'],
};

app.use(cors(corsOptions));
app.use(express.json({ limit: '1mb' }));

// Request logging middleware
app.use((req, _res, next) => {
  logger.debug('HTTP request', { method: req.method, path: req.path, ip: req.ip });
  next();
});

// ============================================
// HEALTH CHECK ENDPOINT
// ============================================

app.get('/api/health', (_req, res) => {
  const uptime = Date.now() - startTime;
  const memoryUsage = process.memoryUsage();

  const healthResponse: HealthCheckResponse = {
    status: 'healthy',
    timestamp: Date.now(),
    uptime,
    rooms: roomManager.getRoomCount(),
    players: roomManager.getTotalPlayerCount(),
    memoryUsage: {
      rss: memoryUsage.rss,
      heapTotal: memoryUsage.heapTotal,
      heapUsed: memoryUsage.heapUsed,
      external: memoryUsage.external,
      arrayBuffers: memoryUsage.arrayBuffers,
    },
    version: process.env.npm_package_version || '1.0.0',
  };

  res.status(200).json(healthResponse);
});

// ============================================
// 404 HANDLER
// ============================================

app.use((_req, res) => {
  res.status(404).json({ code: 'NOT_FOUND', message: 'Endpoint not found' });
});

// ============================================
// ERROR HANDLER
// ============================================

app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
  logger.error('Unhandled HTTP error', { error: err.message, stack: err.stack });
  res.status(500).json({ code: 'INTERNAL_ERROR', message: 'Internal server error' });
});

// ============================================
// PHASE SCHEDULER CALLBACKS
// ============================================

async function onPhaseTransition(
  matchId: string,
  nextPhase: string,
  duration: number,
  actionsRequired: string[]
): Promise<void> {
  if (!io) return;

  const match = matchManager.getMatch(matchId);
  if (!match) return;

  const room = roomManager.getRoom(match.roomId);
  if (!room) return;

  // Emit phase change to all players in the room
  io.to(room.id).emit('game:phase-changed', {
    matchId,
    phase: nextPhase,
    round: match.round,
    phaseEndsAt: Date.now() + duration,
    actionsRequired,
  });

  // Update phase-specific voice permissions
  emitVoicePermissionsForPhase(matchId, io);

  // Emit authoritative match snapshot to every player for the new phase
  emitMatchSnapshotToAll(matchId, io);

  // Emit phase-specific events
  switch (nextPhase) {
    case 'night':
      // Request night actions from players who have them
      emitNightActionRequests(matchId, io);
      break;
    case 'voting':
      // Start voting for all alive players
      emitVotingStart(matchId, io, false);
      break;
    case 'revoting':
      // Start revoting with tied candidates only
      emitVotingStart(matchId, io, true);
      break;
    case 'morning':
      // Announce morning results
      emitMorningAnnouncement(matchId, io);
      break;
    case 'elimination': {
      const elimEvent = [...match.gameState.events]
        .reverse()
        .find((e) => e.type === 'player-eliminated' && e.round === match.round);
      if (elimEvent?.targetId) {
        const votes = typeof elimEvent.data?.votes === 'number' ? elimEvent.data.votes : 0;
        emitElimination(matchId, io, elimEvent.targetId, votes);
      }
      break;
    }
  }

  logger.info('Phase transition broadcast', { matchId, nextPhase, roomId: room.id, actionsRequired: actionsRequired.length });
}

async function onMatchEnd(
  matchId: string,
  reason: string,
  winningFaction?: string,
  personalVictories?: PersonalVictory[],
  draw = false
): Promise<void> {
  if (!io) return;

  const match = matchManager.getMatch(matchId);
  if (!match) return;

  const room = roomManager.getRoom(match.roomId);
  if (!room) return;

  if (draw) {
    emitMatchDraw(matchId, io, reason);
  } else if (winningFaction) {
    emitMatchWin(matchId, io, winningFaction as Faction, personalVictories || []);
  }

  logger.info('Match end broadcast', { matchId, reason, winningFaction, draw, roomId: room.id });
}

// ============================================
// SOCKET.IO SETUP
// ============================================

function initializeSocketIO(httpServer: ReturnType<typeof createServer>): SocketIOServer {
  const socketServer = new SocketIOServer(httpServer, {
    cors: {
      origin: config.corsOrigin === '*' ? '*' : config.corsOrigin.split(',').map(o => o.trim()),
      methods: ['GET', 'POST'],
      credentials: true,
    },
    pingInterval: config.heartbeatIntervalMs,
    pingTimeout: 20000,
    maxHttpBufferSize: 1e6, // 1MB
  });

  // Initialize room socket handlers (creation, joining, leaving, lobby management)
  initializeRoomSocketHandlers(socketServer);

  // Initialize gameplay socket handlers (night actions, voting, rematch)
  initializeGameplaySocketHandlers(socketServer);

  // Initialize voice signaling, permissions, and chat socket handlers
  initializeVoiceSocketHandlers(socketServer);

  socketServer.on('connection', (socket) => {
    logger.debug('Socket connected', { socketId: socket.id, transport: socket.conn.transport.name });

    socket.on('disconnect', (reason) => {
      logger.debug('Socket disconnected', { socketId: socket.id, reason });
    });

    socket.on('error', (error) => {
      logger.error('Socket error', { socketId: socket.id, error: error.message });
    });
  });

  return socketServer;
}

// ============================================
// SERVER INITIALIZATION
// ============================================

function getRuntimeConfig() {
  return {
    port: parseInt(process.env.PORT || String(config.port), 10),
    host: process.env.HOST || config.host,
    nodeEnv: process.env.NODE_ENV || config.nodeEnv,
    corsOrigin: process.env.CORS_ORIGIN || config.corsOrigin,
    maxRooms: config.maxRooms,
    maxPlayersPerRoom: config.maxPlayersPerRoom,
  };
}

async function initializeServer(portOverride?: number): Promise<void> {
  // Validate configuration
  try {
    validateConfig();
  } catch (error) {
    logger.error('Configuration validation failed', { error: String(error) });
    throw error;
  }

  const runtimeConfig = getRuntimeConfig();
  const port = portOverride ?? runtimeConfig.port;

  logger.info('Configuration validated', {
    port,
    host: runtimeConfig.host,
    nodeEnv: runtimeConfig.nodeEnv,
    corsOrigin: runtimeConfig.corsOrigin,
    maxRooms: runtimeConfig.maxRooms,
    maxPlayersPerRoom: runtimeConfig.maxPlayersPerRoom,
  });

  // Create HTTP server
  httpServer = createServer(app);

  // Initialize Socket.IO
  io = initializeSocketIO(httpServer);

  // Initialize GamePhaseScheduler with callbacks
  phaseScheduler = new GamePhaseScheduler(
    matchManager,
    onPhaseTransition,
    onMatchEnd
  );

  // Connect phase scheduler to match manager
  matchManager.setPhaseScheduler(phaseScheduler);

  // Start HTTP server
  await new Promise<void>((resolve, reject) => {
    httpServer!.listen(port, runtimeConfig.host, (error?: Error) => {
      if (error) {
        logger.error('Failed to start HTTP server', { error: error.message });
        reject(error);
        return;
      }
      logger.info('HTTP server started', { port, host: runtimeConfig.host });
      resolve();
    });
  });

  // Handle server errors
  httpServer.on('error', (error: NodeJS.ErrnoException) => {
    if (error.code === 'EADDRINUSE') {
      logger.error('Port already in use', { port });
    } else {
      logger.error('HTTP server error', { error: error.message });
    }
  });

  logger.info('Server initialization complete');
}

// ============================================
// GRACEFUL SHUTDOWN
// ============================================

async function shutdown(signal: string): Promise<void> {
  if (isShuttingDown) {
    logger.warn('Shutdown already in progress', { signal });
    return;
  }

  isShuttingDown = true;
  logger.info('Shutdown initiated', { signal });

  try {
    // Close all Socket.IO connections first (this stops new connections and closes existing)
    if (io) {
      // Disconnect all sockets gracefully
      io.sockets.sockets.forEach((socket) => {
        socket.disconnect(true);
      });
      // Wait for all sockets to disconnect
      await new Promise<void>((resolve) => {
        io!.close(() => {
          logger.info('Socket.IO server closed');
          resolve();
        });
      });
    }

    // Stop accepting new connections
    if (httpServer) {
      await new Promise<void>((resolve) => {
        httpServer!.close((err) => {
          if (err) {
            logger.error('Error closing HTTP server', { error: err.message });
          } else {
            logger.info('HTTP server closed');
          }
          resolve();
        });
      });
    }

    // Shutdown phase scheduler (clears all timers)
    if (phaseScheduler) {
      phaseScheduler.shutdown();
      logger.info('GamePhaseScheduler shutdown complete');
    }

    // Shutdown managers
    matchManager.shutdown();
    sessionManager.shutdown();
    roomManager.shutdown();

    logger.info('All services shut down gracefully');
  } catch (error) {
    logger.error('Error during shutdown', { error: String(error) });
    throw error;
  }
}

// Signal handlers
process.on('SIGTERM', () => shutdown('SIGTERM').then(() => process.exit(0)).catch(() => process.exit(1)));
process.on('SIGINT', () => shutdown('SIGINT').then(() => process.exit(0)).catch(() => process.exit(1)));

// Unhandled rejection/error handlers
process.on('unhandledRejection', (reason: unknown) => {
  logger.error('Unhandled rejection', { reason: String(reason) });
  if (!isShuttingDown) {
    shutdown('unhandledRejection').then(() => process.exit(1)).catch(() => process.exit(1));
  }
});

process.on('uncaughtException', (error: Error) => {
  logger.error('Uncaught exception', { error: error.message, stack: error.stack });
  if (!isShuttingDown) {
    shutdown('uncaughtException').then(() => process.exit(1)).catch(() => process.exit(1));
  }
});

// ============================================
// START SERVER
// ============================================

if (require.main === module) {
  initializeServer()
    .then(() => {
      logger.info('Mafia: After Dark server started successfully');
    })
    .catch((error) => {
      logger.error('Failed to start server', { error: error.message, stack: error.stack });
      process.exit(1);
    });
}

export { app, httpServer, io, phaseScheduler, initializeServer, shutdown };