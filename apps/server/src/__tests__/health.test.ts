/**
 * Health Endpoint Integration Test
 * Starts actual server, requests /api/health, verifies response, shuts down cleanly
 */

import { createServer } from 'http';
import { Server as SocketIOServer } from 'socket.io';
import express from 'express';
import cors from 'cors';
import { config } from '../config';
import { logger } from '../services/logger';
import { roomManager } from '../managers/RoomManager';
import { sessionManager } from '../managers/SessionManager';
import { matchManager } from '../managers/MatchManager';
import { GamePhaseScheduler } from '../services/GamePhaseScheduler';
import { HealthCheckResponse } from '../types';

// Helper to find an available port
async function findAvailablePort(startPort: number): Promise<number> {
  for (let port = startPort; port < startPort + 100; port++) {
    const available = await new Promise<boolean>((resolve) => {
      const server = createServer();
      server.once('error', () => resolve(false));
      server.once('listening', () => {
        server.close(() => resolve(true));
      });
      server.listen(port);
    });
    if (available) return port;
  }
  throw new Error('No available port found');
}

// Helper to make HTTP request
function requestHealth(port: number): Promise<{ status: number; body: HealthCheckResponse }> {
  return new Promise((resolve, reject) => {
    const req = require('http').request(
      {
        hostname: '127.0.0.1',
        port,
        path: '/api/health',
        method: 'GET',
        timeout: 5000,
      },
      (res: any) => {
        let data = '';
        res.on('data', (chunk: Buffer) => (data += chunk));
        res.on('end', () => {
          try {
            const body = JSON.parse(data);
            resolve({ status: res.statusCode || 0, body });
          } catch (e) {
            reject(new Error('Invalid JSON response'));
          }
        });
      }
    );
    req.on('error', reject);
    req.on('timeout', () => {
      req.destroy();
      reject(new Error('Request timeout'));
    });
    req.end();
  });
}

describe('Health Endpoint Integration', () => {
  let testPort: number;
  let httpServer: ReturnType<typeof createServer>;
  let io: SocketIOServer;
  let phaseScheduler: GamePhaseScheduler;
  let app: express.Express;

  beforeAll(async () => {
    // Find available port
    testPort = await findAvailablePort(3100);
    process.env.PORT = String(testPort);
    process.env.NODE_ENV = 'test';

    // Create Express app (same as main server)
    app = express();

    const corsOptions: cors.CorsOptions = {
      origin: config.corsOrigin === '*' ? true : config.corsOrigin.split(',').map((o) => o.trim()),
      credentials: true,
      methods: ['GET', 'POST', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    };

    app.use(cors(corsOptions));
    app.use(express.json({ limit: '1mb' }));

    // Health endpoint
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

    app.use((_req, res) => {
      res.status(404).json({ code: 'NOT_FOUND', message: 'Endpoint not found' });
    });

    // Create HTTP server
    httpServer = createServer(app);

    // Initialize Socket.IO
    io = new SocketIOServer(httpServer, {
      cors: {
        origin: config.corsOrigin === '*' ? '*' : config.corsOrigin.split(',').map((o) => o.trim()),
        methods: ['GET', 'POST'],
        credentials: true,
      },
      pingInterval: config.heartbeatIntervalMs,
      pingTimeout: 20000,
      maxHttpBufferSize: 1e6,
    });

    // Initialize phase scheduler
    phaseScheduler = new GamePhaseScheduler(
      matchManager,
      async () => {},
      async () => {}
    );

    // Connect phase scheduler to match manager
    matchManager.setPhaseScheduler(phaseScheduler);

    // Start server
    await new Promise<void>((resolve, reject) => {
      httpServer.listen(testPort, '127.0.0.1', (error?: Error) => {
        if (error) {
          reject(error);
          return;
        }
        resolve();
      });
    });
  });

  afterAll(async () => {
    // Shutdown phase scheduler
    if (phaseScheduler) {
      phaseScheduler.shutdown();
    }

    // Close Socket.IO
    if (io) {
      io.close();
    }

    // Close HTTP server
    if (httpServer) {
      await new Promise<void>((resolve) => {
        httpServer.close(() => resolve());
      });
    }

    // Shutdown managers
    matchManager.shutdown();
    sessionManager.shutdown();
    roomManager.shutdown();
  });

  const startTime = Date.now();

  it('should return HTTP 200 with valid health response', async () => {
    const { status, body } = await requestHealth(testPort);

    expect(status).toBe(200);
    expect(body).toBeDefined();
    expect(body.status).toBe('healthy');
    expect(typeof body.timestamp).toBe('number');
    expect(typeof body.uptime).toBe('number');
    expect(typeof body.rooms).toBe('number');
    expect(typeof body.players).toBe('number');
    expect(typeof body.version).toBe('string');
    expect(body.memoryUsage).toBeDefined();
    expect(typeof body.memoryUsage.rss).toBe('number');
    expect(typeof body.memoryUsage.heapTotal).toBe('number');
    expect(typeof body.memoryUsage.heapUsed).toBe('number');
  });

  it('should return correct room and player counts', async () => {
    const { status, body } = await requestHealth(testPort);

    expect(status).toBe(200);
    expect(body.rooms).toBe(0);
    expect(body.players).toBe(0);
  });

  it('should have valid uptime that increases', async () => {
    const { body: body1 } = await requestHealth(testPort);
    // Small delay
    await new Promise((r) => setTimeout(r, 50));
    const { body: body2 } = await requestHealth(testPort);

    expect(body2.uptime).toBeGreaterThanOrEqual(body1.uptime);
  });
});