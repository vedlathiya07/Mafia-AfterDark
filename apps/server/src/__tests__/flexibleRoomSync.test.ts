/**
 * Flexible Room Capacity, Authoritative Player Counts, Real-Time Sync & Match Start Regression Tests
 */

import { Socket, io as clientIo } from 'socket.io-client';
import { initializeServer, shutdown } from '../index';

const TEST_PORT = 3301;
const SERVER_URL = `http://127.0.0.1:${TEST_PORT}`;

function createClient(): Socket {
  return clientIo(SERVER_URL, {
    transports: ['polling', 'websocket'],
    reconnection: false,
    autoConnect: true,
    timeout: 5000,
  });
}

function waitForEvent<T = any>(client: Socket, event: string, timeout = 3500): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error(`Timeout waiting for ${event}`)), timeout);
    client.once(event, (data: T) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

describe('Flexible Room Capacity, Player Counts & Start Eligibility', () => {
  const clients: Socket[] = [];

  beforeAll(async () => {
    await initializeServer(TEST_PORT);
  });

  afterEach(() => {
    while (clients.length > 0) {
      const c = clients.pop();
      c?.disconnect();
    }
  });

  afterAll(async () => {
    await shutdown('test');
  });

  it('allows Classic Mafia (max 7) to start with 5 ready players while rejecting 4 players and invalid capacity reductions', async () => {
    const host = createClient();
    clients.push(host);
    await waitForEvent(host, 'connect');

    const createdP = waitForEvent<{ room: any; player: any }>(host, 'room:created');
    host.emit('room:create', {
      nickname: 'Host',
      settings: { gameMode: 'classic', maxPlayers: 7, playerCount: 7 },
    });
    const { room } = await createdP;
    expect(room.summary.minPlayers).toBe(5);
    expect(room.summary.maxPlayers).toBe(7);
    expect(room.summary.seatedPlayerCount).toBe(1);
    expect(room.summary.canStart).toBe(false);

    // Join 3 more players (total 4): still cannot start
    const joiners: Socket[] = [];
    for (let i = 2; i <= 4; i++) {
      const c = createClient();
      clients.push(c);
      joiners.push(c);
      await waitForEvent(c, 'connect');
      const hostUpdatedP = waitForEvent<{ room: any }>(host, 'room:updated');
      c.emit('room:join', { code: room.code, nickname: `P${i}` });
      await waitForEvent(c, 'room:joined');
      await hostUpdatedP;
      const readyUpdateP = waitForEvent<{ room: any }>(host, 'room:updated');
      c.emit('room:toggle-ready');
      const readyState = await readyUpdateP;
      if (i < 5) {
        expect(readyState.room.summary.canStart).toBe(false);
      }
    }

    // Attempt start at 4 players -> rejected
    const err4P = waitForEvent<{ code: string; message: string }>(host, 'system:error');
    host.emit('room:start-game');
    const err4 = await err4P;
    expect(err4.message).toMatch(/Waiting for 1 more player/i);

    // 5th player joins & readies -> canStart becomes true with 2 open seats remaining!
    const p5 = createClient();
    clients.push(p5);
    await waitForEvent(p5, 'connect');
    const p5JoinedOnHost = waitForEvent<{ room: any }>(host, 'room:updated');
    p5.emit('room:join', { code: room.code, nickname: 'P5' });
    await waitForEvent(p5, 'room:joined');
    await p5JoinedOnHost;

    const p5ReadyOnHost = waitForEvent<{ room: any }>(host, 'room:updated');
    const p5ReadyOnP2 = waitForEvent<{ room: any }>(joiners[0], 'room:updated');
    p5.emit('room:toggle-ready');
    const [hostView, p2View] = await Promise.all([p5ReadyOnHost, p5ReadyOnP2]);

    expect(hostView.room.summary.seatedPlayerCount).toBe(5);
    expect(hostView.room.summary.openSeatCount).toBe(2);
    expect(hostView.room.summary.canStart).toBe(true);
    expect(p2View.room.summary.seatedPlayerCount).toBe(5);
    expect(p2View.room.summary.revision).toBe(hostView.room.summary.revision);

    // Changing capacity from 7 to 10 keeps minPlayers = 5 and canStart = true
    const capUpP = waitForEvent<{ room: any }>(host, 'room:updated');
    host.emit('room:update-settings', { maxPlayers: 10 });
    const capUp = await capUpP;
    expect(capUp.room.summary.minPlayers).toBe(5);
    expect(capUp.room.summary.maxPlayers).toBe(10);
    expect(capUp.room.summary.openSeatCount).toBe(5);
    expect(capUp.room.summary.canStart).toBe(true);

    // Reducing capacity below 5 seated players (to 4) is rejected cleanly
    const capDownErrP = waitForEvent<{ code: string; message: string }>(host, 'room:error');
    host.emit('room:update-settings', { maxPlayers: 4 });
    const capDownErr = await capDownErrP;
    expect(capDownErr.code).toBe('INVALID_SETTINGS');

    // Start match with 5 players (out of 10 seats) -> succeeds!
    const phaseP = waitForEvent<{ phase: string }>(host, 'game:phase-changed');
    const roleP = waitForEvent<{ role: string; faction: string }>(host, 'game:role-reveal');
    host.emit('room:start-game');
    const [phaseData, roleData] = await Promise.all([phaseP, roleP]);
    expect(phaseData.phase).toBe('role-reveal');
    expect(roleData.role).toBeTruthy();

    // Duplicate start request is rejected cleanly
    const dupErrP = waitForEvent<{ code: string }>(host, 'system:error');
    host.emit('room:start-game');
    const dupErr = await dupErrP;
    expect(dupErr.code).toBe('GAME_IN_PROGRESS');
  });

  it('reports specific manual role mismatch instead of generic player-count error', async () => {
    const host = createClient();
    clients.push(host);
    await waitForEvent(host, 'connect');

    const createdP = waitForEvent<{ room: any }>(host, 'room:created');
    host.emit('room:create', {
      nickname: 'ManualHost',
      settings: {
        gameMode: 'custom',
        distributionMethod: 'manual',
        maxPlayers: 8,
        playerCount: 5,
        customRoles: { citizen: 5, police: 1, mafia: 1 }, // 7 roles configured
      },
    });
    const { room } = await createdP;

    for (let i = 2; i <= 5; i++) {
      const c = createClient();
      clients.push(c);
      await waitForEvent(c, 'connect');
      const uP = waitForEvent(host, 'room:updated');
      c.emit('room:join', { code: room.code, nickname: `M${i}` });
      await waitForEvent(c, 'room:joined');
      await uP;
      const rP = waitForEvent(host, 'room:updated');
      c.emit('room:toggle-ready');
      await rP;
    }

    const errP = waitForEvent<{ message: string }>(host, 'system:error');
    host.emit('room:start-game');
    const err = await errP;
    expect(err.message).toMatch(/Configured 7 roles for 5 players/i);
  });
});
