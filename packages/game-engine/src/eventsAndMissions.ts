/**
 * Mafia: After Dark - Random Events & Secret Missions
 * Deterministic optional events and faction-safe secret missions (PRODUCT_SPEC.md §34)
 */

import {
  Faction,
  GameEvent,
  GamePlayer,
  GameState,
  RandomEvent,
  RandomEventType,
  SecretMission,
  SecretMissionType,
} from '@mafia-after-dark/shared';

export interface RandomEventDefinition {
  type: RandomEventType;
  name: string;
  description: string;
  minRound: number;
}

export const RANDOM_EVENT_DEFINITIONS: RandomEventDefinition[] = [
  {
    type: 'city-blackout',
    name: 'City Blackout',
    description: 'Power fails across the district. Vote tallies remain concealed until the verdict.',
    minRound: 1,
  },
  {
    type: 'emergency-trial',
    name: 'Emergency Trial',
    description: 'The council convenes early. Discussion time is shortened for this round.',
    minRound: 2,
  },
  {
    type: 'anonymous-tip',
    name: 'Anonymous Tip',
    description: 'An informant slips a note under the door confirming how many Mafia remain.',
    minRound: 2,
  },
  {
    type: 'double-investigation',
    name: 'Double Investigation',
    description: 'Police precincts open late. Investigators gain heightened scrutiny tonight.',
    minRound: 1,
  },
  {
    type: 'silent-night',
    name: 'Silent Night',
    description: 'A heavy curfew falls over the city before dawn.',
    minRound: 1,
  },
];

export interface SecretMissionDefinition {
  type: SecretMissionType;
  name: string;
  description: string;
  eligibleFactions: Faction[];
  rewardTitle: string;
}

export const SECRET_MISSION_DEFINITIONS: SecretMissionDefinition[] = [
  {
    type: 'survive-rounds',
    name: 'Last Witness',
    description: 'Survive until the end of the match without being eliminated.',
    eligibleFactions: ['town', 'mafia', 'neutral'],
    rewardTitle: 'Night Survivor',
  },
  {
    type: 'accurate-vote',
    name: 'Measured Judgment',
    description: 'Never cast a winning vote that eliminates a member of your own faction.',
    eligibleFactions: ['town', 'mafia'],
    rewardTitle: 'Sharp Judge',
  },
  {
    type: 'protect-target',
    name: 'Silent Guardian',
    description: 'Keep at least one allied player alive through the final round.',
    eligibleFactions: ['town', 'mafia'],
    rewardTitle: 'Guardian',
  },
  {
    type: 'deceive-town',
    name: 'Shadow Strategist',
    description: 'Reach Round 3 while keeping your identity concealed.',
    eligibleFactions: ['mafia', 'neutral'],
    rewardTitle: 'Shadow Strategist',
  },
];

/**
 * Deterministically select an optional random event for the given round
 */
export function rollRandomEvent(
  state: GameState,
  randomFn: () => number = Math.random
): { event: RandomEvent; gameEvent: GameEvent } | null {
  const eligible = RANDOM_EVENT_DEFINITIONS.filter((e) => state.round >= e.minRound);
  if (eligible.length === 0) return null;

  // 45% chance per round when randomEvents is enabled
  if (randomFn() > 0.45) return null;

  const chosen = eligible[Math.floor(randomFn() * eligible.length) % eligible.length];
  const aliveMafiaCount = Array.from(state.players.values()).filter(
    (p) => p.alive && p.faction === 'mafia'
  ).length;

  const data: Record<string, unknown> = {
    eventType: chosen.type,
    name: chosen.name,
    description: chosen.description,
  };

  if (chosen.type === 'anonymous-tip') {
    data.mafiaRemaining = aliveMafiaCount;
  }

  const event: RandomEvent = {
    id: `re_${state.round}_${chosen.type}`,
    type: chosen.type,
    round: state.round,
    data,
    announced: true,
  };

  const gameEvent: GameEvent = {
    id: `ge_${event.id}`,
    type: 'random-event',
    round: state.round,
    phase: state.phase,
    timestamp: Date.now(),
    data,
    public: true,
  };

  return { event, gameEvent };
}

/**
 * Assign faction-safe secret missions to players at match start
 */
export function assignSecretMissions(
  players: Map<string, GamePlayer>,
  randomFn: () => number = Math.random
): Map<string, SecretMission> {
  const assigned = new Map<string, SecretMission>();

  for (const [playerId, player] of players.entries()) {
    const eligible = SECRET_MISSION_DEFINITIONS.filter((m) =>
      m.eligibleFactions.includes(player.faction)
    );
    if (eligible.length === 0) continue;

    const chosen = eligible[Math.floor(randomFn() * eligible.length) % eligible.length];
    const mission: SecretMission = {
      id: `sm_${playerId}_${chosen.type}`,
      type: chosen.type,
      description: chosen.description,
      playerId,
      completed: false,
      reward: {
        type: 'title',
        value: chosen.rewardTitle,
      },
    };
    assigned.set(playerId, mission);
  }

  return assigned;
}

/**
 * Evaluate secret mission completion at match end
 */
export function evaluateSecretMissions(
  state: GameState,
  missions: Map<string, SecretMission>
): Array<{ playerId: string; mission: SecretMission }> {
  const results: Array<{ playerId: string; mission: SecretMission }> = [];

  for (const [playerId, mission] of missions.entries()) {
    const player = state.players.get(playerId);
    if (!player) continue;

    let completed = false;
    switch (mission.type) {
      case 'survive-rounds':
        completed = player.alive;
        break;
      case 'deceive-town':
        completed = state.round >= 3 && player.alive;
        break;
      case 'protect-target':
        completed = Array.from(state.players.values()).some(
          (other) => other.id !== playerId && other.faction === player.faction && other.alive
        );
        break;
      case 'accurate-vote': {
        const allyEliminatedByMyVote = state.events.some(
          (ev) =>
            ev.type === 'player-eliminated' &&
            ev.targetId &&
            state.players.get(ev.targetId)?.faction === player.faction &&
            ev.actorId === playerId
        );
        completed = !allyEliminatedByMyVote;
        break;
      }
      default:
        completed = false;
    }

    mission.completed = completed;
    results.push({ playerId, mission: { ...mission } });
  }

  return results;
}
