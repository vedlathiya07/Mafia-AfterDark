/**
 * Health Endpoint Integration Test
 * Starts actual server, requests /api/health, verifies response, shuts down cleanly
 */

import { initializeServer, shutdown } from '../index';
import { HealthCheckResponse } from '../types';

// Helper to find an available port
async function findAvailablePort(startPort: number): Promise<number> {
  for (let port = startPort; port < startPort + 100; port++) {
    const available = await new Promise<boolean>((resolve) => {
      const server = require('http').createServer();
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

  beforeAll(async () => {
    // Find available port
    testPort = await findAvailablePort(3100);
    process.env.PORT = String(testPort);
    process.env.NODE_ENV = 'test';

    // Start actual server using production initialization with port override
    await initializeServer(testPort);
  }, 15000);

  afterAll(async () => {
    // Shutdown using production shutdown
    await shutdown('test');
  }, 10000);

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