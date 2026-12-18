/**
 * Multiplayer Gameplay, Authorization, Session Recovery & Voice Permissions Integration Tests
 * Uses real Socket.IO clients against the actual server implementation
 */

import { Socket, io as clientIo } from 'socket.io-client';
import { initializeServer, shutdown } from '../index';
import { roomManager } from '../managers/RoomManager';
import { sessionManager } from '../managers/SessionManager';
import { matchManager } from '../managers/MatchManager';

const TEST_PORT = 3205;
const SERVER_URL = `http://127.0.0.1:${TEST_PORT}`;

function createClient(authToken?: string): Socket {
  return clientIo(SERVER_URL, {
    transports: ['websocket', 'polling'],
    reconnection: false,
    autoConnect: true,
    timeout: 5000,
    auth: authToken ? { sessionToken: authToken } : undefined,
  });
}

function waitForEvent<T = any>(client: Socket, event: string, timeout = 4000): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = setTimeout(() => {
      reject(new Error(`Timeout waiting for event: ${event}`));
    }, timeout);

    client.once(event, (data: T) => {
      clearTimeout(timer);
      resolve(data);
    });
  });
}

describe('Multiplayer Gameplay & Security Integration', () => {
  const clients: Socket[] = [];

  beforeAll(async () => {
    process.env.PORT = String(TEST_PORT);
    process.env.NODE_ENV = 'test';
    await initializeServer(TEST_PORT);
  });

  afterEach(async () => {
    for (const c of clients) {
      if (c.connected) c.disconnect();
    }
    clients.length = 0;

    for (const room of roomManager.getAllRooms()) {
      const m = matchManager.getMatchByRoomId(room.id);
      if (m) matchManager.endMatch(m.matchId, 'test cleanup');
      roomManager.deleteRoom(room.id);
    }
    for (const session of sessionManager.getAllSessions()) {
      sessionManager.destroySession(session.sessionToken);
    }
  });

  afterAll(async () => {
    await shutdown('test');
  });

  async function setupSixPlayerRoom() {
    const host = createClient();
    clients.push(host);
    await waitForEvent(host, 'connect');

    const tokenPromise = waitForEvent<{ sessionToken: string }>(host, 'system:reconnect');
    const createdPromise = waitForEvent<{ room: any; player: any }>(host, 'room:created');
    host.emit('room:create', {
      nickname: 'HostPlayer',
      settings: { gameMode: 'classic', maxPlayers: 10 },
    });

    const hostToken = (await tokenPromise).sessionToken;
    const { room, player: hostPlayer } = await createdPromise;

    const players: Array<{ socket: Socket; player: any; token: string; role?: string; faction?: string }> = [
      { socket: host, player: hostPlayer, token: hostToken },
    ];

    for (let i = 1; i <= 5; i++) {
      const c = createClient();
      clients.push(c);
      await waitForEvent(c, 'connect');

      const tP = waitForEvent<{ sessionToken: string }>(c, 'system:reconnect');
      const jP = waitForEvent<{ room: any; player: any }>(c, 'room:joined');
      c.emit('room:join', { code: room.code, nickname: `Player${i}` });

      const t = (await tP).sessionToken;
      const joined = await jP;
      c.emit('room:toggle-ready');
      players.push({ socket: c, player: joined.player, token: t });
    }
    await new Promise((r) => setTimeout(r, 50));

    return { room, players };
  }

  it('enforces host authorization, private role isolation, night actions, voice permissions, and rematch reset', async () => {
    const { room, players } = await setupSixPlayerRoom();
    const host = players[0];
    const nonHost = players[1];

    // Non-host cannot start the game
    const errPromise = waitForEvent<{ code: string }>(nonHost.socket, 'system:error');
    nonHost.socket.emit('room:start-game');
    const startErr = await errPromise;
    expect(startErr.code).toBe('NOT_HOST');

    // Listen for private role reveals for each player
    const rolePromises = players.map((p) =>
      waitForEvent<{ role: string; faction: string }>(p.socket, 'game:role-reveal').then((r) => {
        p.role = r.role;
        p.faction = r.faction;
        return r;
      })
    );
    const phasePromises = players.map((p) =>
      waitForEvent<{ phase: string; round: number }>(p.socket, 'game:phase-changed')
    );

    host.socket.emit('room:start-game');
    const roles = await Promise.all(rolePromises);
    const phases = await Promise.all(phasePromises);

    expect(roles).toHaveLength(6);
    expect(phases.every((p) => p.phase === 'role-reveal')).toBe(true);

    // Verify private role isolation: public room DTO must NOT contain roles
    const publicRoom = roomManager.getRoom(room.id)!;
    const match = matchManager.getMatchByRoomId(room.id)!;
    expect(match).toBeDefined();
    expect(publicRoom.players.get(nonHost.player.id)?.role).toBeUndefined();

    // Advance to night phase via scheduler and verify phase + voice permissions
    const nightPhasePromise = waitForEvent<{ phase: string }>(host.socket, 'game:phase-changed');
    const voicePermPromise = waitForEvent<{ permissions: any }>(nonHost.socket, 'voice:permission-changed');
    matchManager.advancePhase(match.matchId);
    const nightPhase = await nightPhasePromise;
    const voicePerm = await voicePermPromise;
    expect(nightPhase.phase).toBe('night');
    expect(voicePerm.permissions).toBeDefined();
    const updatedMatch = matchManager.getMatch(match.matchId)!;
    expect(updatedMatch.currentPhase).toBe('night');

    // Non-mafia player speaking during night is blocked (speaking forced false)
    const nonMafia = players.find((p) => p.faction !== 'mafia')!;
    const speakPromise = waitForEvent<{ userId: string; speaking: boolean }>(host.socket, 'voice:user-speaking');
    nonMafia.socket.emit('voice:speaking', { speaking: true });
    const speakEvent = await speakPromise;
    expect(speakEvent.userId).toBe(nonMafia.player.id);
    expect(speakEvent.speaking).toBe(false);

    // Mafia player speaking during night is allowed
    const mafiaPlayer = players.find((p) => p.faction === 'mafia')!;
    const mafiaSpeakPromise = waitForEvent<{ userId: string; speaking: boolean }>(host.socket, 'voice:user-speaking');
    mafiaPlayer.socket.emit('voice:speaking', { speaking: true });
    const mafiaSpeakEvent = await mafiaSpeakPromise;
    expect(mafiaSpeakEvent.userId).toBe(mafiaPlayer.player.id);
    expect(mafiaSpeakEvent.speaking).toBe(true);

    // Mafia player submits valid night action
    const targetPlayer = nonMafia;
    const actionConfirmPromise = waitForEvent<{ action: any }>(mafiaPlayer.socket, 'game:night-action-confirmed');
    mafiaPlayer.socket.emit('game:night-action', {
      type: 'mafia-kill',
      actorId: mafiaPlayer.player.id,
      targetId: targetPlayer.player.id,
      timestamp: Date.now(),
      resolved: false,
    });
    const confirmed = await actionConfirmPromise;
    expect(confirmed.action.targetId).toBe(targetPlayer.player.id);

    // Non-host cannot request rematch
    const rematchErrPromise = waitForEvent<{ code: string }>(nonHost.socket, 'system:error');
    nonHost.socket.emit('game:request-rematch');
    const rematchErr = await rematchErrPromise;
    expect(rematchErr.code).toBe('NOT_HOST');

    // Move match to results phase and host requests rematch -> full state reset back to lobby
    updatedMatch.currentPhase = 'results';
    updatedMatch.gameState.phase = 'results';
    const rematchPromises = players.map((p) => waitForEvent<{ room: any }>(p.socket, 'game:rematch'));
    host.socket.emit('game:request-rematch');
    const rematchEvents = await Promise.all(rematchPromises);
    expect(rematchEvents.every((e) => e.room.state === 'lobby')).toBe(true);
    expect(matchManager.getMatchByRoomId(room.id)).toBeUndefined();
  });

  it('recovers session on valid reconnect token and rejects unauthorized reconnection', async () => {
    const { players } = await setupSixPlayerRoom();
    const host = players[0];
    const targetPlayer = players[2];

    // Start game so player has a private role
    const rolePromise = waitForEvent<{ role: string; faction: string }>(targetPlayer.socket, 'game:role-reveal');
    host.socket.emit('room:start-game');
    const originalRole = await rolePromise;

    // Disconnect targetPlayer
    targetPlayer.socket.disconnect();
    await new Promise((r) => setTimeout(r, 100));

    // Reconnect with valid sessionToken
    const reconnected = createClient(targetPlayer.token);
    clients.push(reconnected);
    const joinedPromise = waitForEvent<{ room: any; player: any }>(reconnected, 'room:joined');
    const recoveredRolePromise = waitForEvent<{ role: string; faction: string }>(reconnected, 'game:role-reveal');
    const recoveredPhasePromise = waitForEvent<{ phase: string }>(reconnected, 'game:phase-changed');

    const joined = await joinedPromise;
    const recoveredRole = await recoveredRolePromise;
    const recoveredPhase = await recoveredPhasePromise;

    expect(joined.player.id).toBe(targetPlayer.player.id);
    expect(recoveredRole.role).toBe(originalRole.role);
    expect(recoveredRole.faction).toBe(originalRole.faction);
    expect(recoveredPhase.phase).toBe('role-reveal');

    // Unauthorized reconnection attempt with forged token must be rejected
    const attacker = createClient('forged-invalid-token-12345');
    clients.push(attacker);
    const authErrPromise = waitForEvent<{ code: string }>(attacker, 'system:error');
    const authErr = await authErrPromise;
    expect(authErr.code).toBe('UNAUTHORIZED_RECONNECT');
  });
});
