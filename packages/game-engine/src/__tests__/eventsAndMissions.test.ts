import {
  rollRandomEvent,
  assignSecretMissions,
  evaluateSecretMissions,
} from '../eventsAndMissions.js';
import { GamePlayer, GameState } from '@mafia-after-dark/shared';

function makePlayer(id: string, faction: 'town' | 'mafia' | 'neutral', alive = true): GamePlayer {
  return {
    id,
    nickname: id,
    initials: id.slice(0, 2).toUpperCase(),
    role: faction === 'mafia' ? 'mafia' : faction === 'neutral' ? 'survivor' : 'citizen',
    faction,
    alive,
    voteWeight: 1,
    abilitiesUsed: {},
    isHost: id === 'p1',
    spectatorLevel: 'limited',
  };
}

describe('Random Events & Secret Missions', () => {
  it('deterministically rolls random events with factual data', () => {
    const players = new Map<string, GamePlayer>([
      ['p1', makePlayer('p1', 'town')],
      ['p2', makePlayer('p2', 'mafia')],
      ['p3', makePlayer('p3', 'town')],
    ]);

    const state: GameState = {
      roomId: 'room-1',
      phase: 'night',
      round: 2,
      maxRounds: 10,
      phaseEndsAt: Date.now() + 30000,
      players,
      nightActions: new Map(),
      votes: new Map(),
      eliminatedPlayers: [],
      personalVictories: [],
      events: [],
      gameMode: 'classic',
    };

    // Random roll > 0.45 yields null
    expect(rollRandomEvent(state, () => 0.9)).toBeNull();

    // Random roll <= 0.45 yields a valid RandomEvent + GameEvent
    const rolled = rollRandomEvent(state, () => 0.1);
    expect(rolled).not.toBeNull();
    expect(rolled!.event.round).toBe(2);
    expect(rolled!.gameEvent.type).toBe('random-event');
    expect(rolled!.gameEvent.public).toBe(true);
  });

  it('assigns faction-safe secret missions and evaluates completion', () => {
    const players = new Map<string, GamePlayer>([
      ['p1', makePlayer('p1', 'town', true)],
      ['p2', makePlayer('p2', 'mafia', false)],
    ]);

    const missions = assignSecretMissions(players, () => 0); // picks survive-rounds
    expect(missions.size).toBe(2);
    expect(missions.get('p1')?.type).toBe('survive-rounds');

    const state: GameState = {
      roomId: 'room-1',
      phase: 'results',
      round: 3,
      maxRounds: 10,
      phaseEndsAt: Date.now(),
      players,
      nightActions: new Map(),
      votes: new Map(),
      eliminatedPlayers: ['p2'],
      personalVictories: [],
      events: [],
      gameMode: 'classic',
    };

    const evaluated = evaluateSecretMissions(state, missions);
    expect(evaluated.find((m) => m.playerId === 'p1')?.mission.completed).toBe(true);
    expect(evaluated.find((m) => m.playerId === 'p2')?.mission.completed).toBe(false);
  });
});
