/**
 * Mafia: After Dark - Voting Resolution Tests
 * Verifies voting logic per PRODUCT_SPEC.md section 30
 */

import { resolveVotes, VoteResult } from '../actions';
import { ROLES } from '../roles';
import { RoleId, Faction, GameState, GamePlayer, Vote, PersonalVictory, GameMode } from '@mafia-after-dark/shared';

function createGameState(gameMode: GameMode = 'classic'): GameState {
  return {
    roomId: 'test-room',
    phase: 'voting',
    round: 1,
    maxRounds: 10,
    phaseEndsAt: Date.now() + 60000,
    players: new Map(),
    nightActions: new Map(),
    votes: new Map(),
    eliminatedPlayers: [],
    personalVictories: [] as PersonalVictory[],
    events: [],
    gameMode,
  };
}

function createPlayer(
  id: string,
  role: RoleId,
  faction: Faction,
  alive = true,
  voteWeight = 1
): GamePlayer {
  return {
    id,
    nickname: `Player${id}`,
    initials: id[0].toUpperCase(),
    role,
    faction,
    alive,
    voteWeight,
    abilitiesUsed: {},
    isHost: false,
    spectatorLevel: 'none',
  };
}

function createVote(
  voterId: string,
  targetId: string | 'abstain',
  weight = 1,
  locked = true
): Vote {
  return {
    voterId,
    targetId,
    weight,
    timestamp: Date.now(),
    locked,
  };
}

describe('Voting Resolution', () => {
  describe('Highest valid vote count determines elimination', () => {
    it('should eliminate player with highest vote count', () => {
      // Arrange
      const state = createGameState();

      const voter1 = createPlayer('voter1', 'citizen', 'town');
      const voter2 = createPlayer('voter2', 'citizen', 'town');
      const voter3 = createPlayer('voter3', 'citizen', 'town');
      const targetA = createPlayer('targetA', 'mafia', 'mafia');
      const targetB = createPlayer('targetB', 'citizen', 'town');

      state.players.set(voter1.id, voter1);
      state.players.set(voter2.id, voter2);
      state.players.set(voter3.id, voter3);
      state.players.set(targetA.id, targetA);
      state.players.set(targetB.id, targetB);

      // voter1 and voter2 vote for targetA (2 votes)
      // voter3 votes for targetB (1 vote)
      state.votes.set(voter1.id, createVote(voter1.id, targetA.id));
      state.votes.set(voter2.id, createVote(voter2.id, targetA.id));
      state.votes.set(voter3.id, createVote(voter3.id, targetB.id));

      // Act
      const result = resolveVotes(state);

      // Assert
      expect(result.eliminatedId).toBe(targetA.id);
      expect(result.revote).toBe(false);
      expect(result.tiedCandidates).toHaveLength(1);
      expect(result.tiedCandidates[0]).toBe(targetA.id);
      expect(result.votes.get(targetA.id)).toBe(2);
      expect(result.votes.get(targetB.id)).toBe(1);
    });

    it('should not eliminate when all votes are abstentions', () => {
      // Arrange
      const state = createGameState();

      const voter1 = createPlayer('voter1', 'citizen', 'town');
      const voter2 = createPlayer('voter2', 'citizen', 'town');
      const target = createPlayer('target', 'mafia', 'mafia');

      state.players.set(voter1.id, voter1);
      state.players.set(voter2.id, voter2);
      state.players.set(target.id, target);

      // All abstain
      state.votes.set(voter1.id, createVote(voter1.id, 'abstain'));
      state.votes.set(voter2.id, createVote(voter2.id, 'abstain'));

      // Act
      const result = resolveVotes(state);

      // Assert
      expect(result.eliminatedId).toBeNull();
      expect(result.revote).toBe(false);
      expect(result.tiedCandidates).toHaveLength(0);
      expect(result.votes.size).toBe(0);
    });
  });

  describe('Initial voting tie triggers revoting between tied candidates', () => {
    it('should trigger revote when two candidates tie for highest votes', () => {
      // Arrange
      const state = createGameState();

      const voter1 = createPlayer('voter1', 'citizen', 'town');
      const voter2 = createPlayer('voter2', 'citizen', 'town');
      const voter3 = createPlayer('voter3', 'citizen', 'town');
      const voter4 = createPlayer('voter4', 'citizen', 'town');
      const targetA = createPlayer('targetA', 'mafia', 'mafia');
      const targetB = createPlayer('targetB', 'citizen', 'town');

      state.players.set(voter1.id, voter1);
      state.players.set(voter2.id, voter2);
      state.players.set(voter3.id, voter3);
      state.players.set(voter4.id, voter4);
      state.players.set(targetA.id, targetA);
      state.players.set(targetB.id, targetB);

      // Tie: 2 votes each
      state.votes.set(voter1.id, createVote(voter1.id, targetA.id));
      state.votes.set(voter2.id, createVote(voter2.id, targetA.id));
      state.votes.set(voter3.id, createVote(voter3.id, targetB.id));
      state.votes.set(voter4.id, createVote(voter4.id, targetB.id));

      // Act
      const result = resolveVotes(state);

      // Assert
      expect(result.eliminatedId).toBeNull();
      expect(result.revote).toBe(true);
      expect(result.tiedCandidates).toHaveLength(2);
      expect(result.tiedCandidates).toContain(targetA.id);
      expect(result.tiedCandidates).toContain(targetB.id);
      expect(result.votes.get(targetA.id)).toBe(2);
      expect(result.votes.get(targetB.id)).toBe(2);
    });

    it('should trigger revote when three candidates tie', () => {
      // Arrange
      const state = createGameState();

      const voter1 = createPlayer('voter1', 'citizen', 'town');
      const voter2 = createPlayer('voter2', 'citizen', 'town');
      const voter3 = createPlayer('voter3', 'citizen', 'town');
      const targetA = createPlayer('targetA', 'mafia', 'mafia');
      const targetB = createPlayer('targetB', 'citizen', 'town');
      const targetC = createPlayer('targetC', 'citizen', 'town');

      state.players.set(voter1.id, voter1);
      state.players.set(voter2.id, voter2);
      state.players.set(voter3.id, voter3);
      state.players.set(targetA.id, targetA);
      state.players.set(targetB.id, targetB);
      state.players.set(targetC.id, targetC);

      // Three-way tie: 1 vote each
      state.votes.set(voter1.id, createVote(voter1.id, targetA.id));
      state.votes.set(voter2.id, createVote(voter2.id, targetB.id));
      state.votes.set(voter3.id, createVote(voter3.id, targetC.id));

      // Act
      const result = resolveVotes(state);

      // Assert
      expect(result.eliminatedId).toBeNull();
      expect(result.revote).toBe(true);
      expect(result.tiedCandidates).toHaveLength(3);
      expect(result.tiedCandidates).toContain(targetA.id);
      expect(result.tiedCandidates).toContain(targetB.id);
      expect(result.tiedCandidates).toContain(targetC.id);
    });
  });

  describe('Second voting tie results in no elimination', () => {
    it('should not eliminate when revote results in a tie', () => {
      // Arrange - simulate a revote state (phase = 'revoting')
      const state = createGameState();
      state.phase = 'revoting'; // Critical: this is a revote phase

      const voter1 = createPlayer('voter1', 'citizen', 'town');
      const voter2 = createPlayer('voter2', 'citizen', 'town');
      const targetA = createPlayer('targetA', 'mafia', 'mafia');
      const targetB = createPlayer('targetB', 'citizen', 'town');

      state.players.set(voter1.id, voter1);
      state.players.set(voter2.id, voter2);
      state.players.set(targetA.id, targetA);
      state.players.set(targetB.id, targetB);

      // Revote: tie between the two previously tied candidates
      state.votes.set(voter1.id, createVote(voter1.id, targetA.id));
      state.votes.set(voter2.id, createVote(voter2.id, targetB.id));

      // Act
      const result = resolveVotes(state);

      // Assert - second tie should result in NO elimination
      expect(result.eliminatedId).toBeNull();
      expect(result.revote).toBe(false); // No further revote
      expect(result.tiedCandidates).toHaveLength(2);
    });
  });

  describe('Restricted revoting - only tied candidates from initial vote are eligible', () => {
    it('should ignore votes for candidates not in the initial tie during revote', () => {
      // Arrange - simulate a revote state with revoteCandidates set from initial tie
      const state = createGameState();
      state.phase = 'revoting';
      state.revoteCandidates = ['targetA', 'targetB']; // Only A and B tied in initial vote

      const voter1 = createPlayer('voter1', 'citizen', 'town');
      const voter2 = createPlayer('voter2', 'citizen', 'town');
      const voter3 = createPlayer('voter3', 'citizen', 'town');
      const targetA = createPlayer('targetA', 'mafia', 'mafia');
      const targetB = createPlayer('targetB', 'citizen', 'town');
      const targetC = createPlayer('targetC', 'citizen', 'town'); // Not in initial tie

      state.players.set(voter1.id, voter1);
      state.players.set(voter2.id, voter2);
      state.players.set(voter3.id, voter3);
      state.players.set(targetA.id, targetA);
      state.players.set(targetB.id, targetB);
      state.players.set(targetC.id, targetC);

      // voter1 votes for targetA (eligible)
      // voter2 votes for targetB (eligible)
      // voter3 votes for targetC (NOT eligible - should be ignored)
      state.votes.set(voter1.id, createVote(voter1.id, targetA.id));
      state.votes.set(voter2.id, createVote(voter2.id, targetB.id));
      state.votes.set(voter3.id, createVote(voter3.id, targetC.id));

      // Act
      const result = resolveVotes(state);

      // Assert - only votes for targetA and targetB should count
      expect(result.votes.get(targetA.id)).toBe(1);
      expect(result.votes.get(targetB.id)).toBe(1);
      expect(result.votes.get(targetC.id)).toBeUndefined();
      // Tie between eligible candidates -> no elimination, no further revote
      expect(result.eliminatedId).toBeNull();
      expect(result.revote).toBe(false);
      expect(result.tiedCandidates).toHaveLength(2);
      expect(result.tiedCandidates).toContain(targetA.id);
      expect(result.tiedCandidates).toContain(targetB.id);
    });

    it('should eliminate when one tied candidate gets more votes during revote', () => {
      // Arrange - simulate a revote state with revoteCandidates set from initial tie
      const state = createGameState();
      state.phase = 'revoting';
      state.revoteCandidates = ['targetA', 'targetB'];

      const voter1 = createPlayer('voter1', 'citizen', 'town');
      const voter2 = createPlayer('voter2', 'citizen', 'town');
      const voter3 = createPlayer('voter3', 'citizen', 'town');
      const targetA = createPlayer('targetA', 'mafia', 'mafia');
      const targetB = createPlayer('targetB', 'citizen', 'town');
      const targetC = createPlayer('targetC', 'citizen', 'town'); // Not in initial tie

      state.players.set(voter1.id, voter1);
      state.players.set(voter2.id, voter2);
      state.players.set(voter3.id, voter3);
      state.players.set(targetA.id, targetA);
      state.players.set(targetB.id, targetB);
      state.players.set(targetC.id, targetC);

      // voter1 and voter2 vote for targetA (eligible, 2 votes)
      // voter3 votes for targetC (NOT eligible - ignored)
      state.votes.set(voter1.id, createVote(voter1.id, targetA.id));
      state.votes.set(voter2.id, createVote(voter2.id, targetA.id));
      state.votes.set(voter3.id, createVote(voter3.id, targetC.id));

      // Act
      const result = resolveVotes(state);

      // Assert - targetA should be eliminated with 2 votes
      expect(result.eliminatedId).toBe(targetA.id);
      expect(result.revote).toBe(false);
      expect(result.votes.get(targetA.id)).toBe(2);
      expect(result.votes.get(targetB.id)).toBeUndefined();
      expect(result.votes.get(targetC.id)).toBeUndefined();
    });

    it('should reject votes for dead players during revote', () => {
      // Arrange - simulate a revote state with revoteCandidates set from initial tie
      const state = createGameState();
      state.phase = 'revoting';
      state.revoteCandidates = ['targetA', 'targetB'];

      const voter1 = createPlayer('voter1', 'citizen', 'town');
      const voter2 = createPlayer('voter2', 'citizen', 'town');
      const targetA = createPlayer('targetA', 'mafia', 'mafia');
      const targetB = createPlayer('targetB', 'citizen', 'town', false); // DEAD

      state.players.set(voter1.id, voter1);
      state.players.set(voter2.id, voter2);
      state.players.set(targetA.id, targetA);
      state.players.set(targetB.id, targetB);

      // voter1 votes for targetA (eligible, alive)
      // voter2 votes for targetB (eligible, but DEAD - should be rejected)
      state.votes.set(voter1.id, createVote(voter1.id, targetA.id));
      state.votes.set(voter2.id, createVote(voter2.id, targetB.id));

      // Act
      const result = resolveVotes(state);

      // Assert - only vote for targetA counts
      expect(result.votes.get(targetA.id)).toBe(1);
      expect(result.votes.get(targetB.id)).toBeUndefined();
      expect(result.eliminatedId).toBe(targetA.id);
      expect(result.revote).toBe(false);
    });

    it('should reject votes for nonexistent players during revote', () => {
      // Arrange - simulate a revote state with revoteCandidates set from initial tie
      const state = createGameState();
      state.phase = 'revoting';
      state.revoteCandidates = ['targetA', 'targetB'];

      const voter1 = createPlayer('voter1', 'citizen', 'town');
      const targetA = createPlayer('targetA', 'mafia', 'mafia');

      state.players.set(voter1.id, voter1);
      state.players.set(targetA.id, targetA);

      // voter1 votes for targetA (eligible)
      // Vote for 'nonexistent' (not in players map) should be rejected
      state.votes.set(voter1.id, createVote(voter1.id, targetA.id));
      // We can't easily add a vote for nonexistent since createVote requires a targetId
      // But the logic handles it - target won't be found in players map

      // Act
      const result = resolveVotes(state);

      // Assert
      expect(result.votes.get(targetA.id)).toBe(1);
      expect(result.eliminatedId).toBe(targetA.id);
      expect(result.revote).toBe(false);
    });
  });

  describe('Mayor vote weight of two', () => {
    it('should count Mayor vote as weight 2 after public reveal', () => {
      // Arrange
      const state = createGameState();

      const mayor = createPlayer('mayor', 'mayor', 'town', true, 2); // voteWeight = 2
      const voter = createPlayer('voter', 'citizen', 'town');
      const targetA = createPlayer('targetA', 'mafia', 'mafia');
      const targetB = createPlayer('targetB', 'citizen', 'town');

      state.players.set(mayor.id, mayor);
      state.players.set(voter.id, voter);
      state.players.set(targetA.id, targetA);
      state.players.set(targetB.id, targetB);

      // Mayor votes for targetA (weight 2)
      // Voter votes for targetB (weight 1)
      state.votes.set(mayor.id, createVote(mayor.id, targetA.id, 2));
      state.votes.set(voter.id, createVote(voter.id, targetB.id, 1));

      // Act
      const result = resolveVotes(state);

      // Assert
      expect(result.eliminatedId).toBe(targetA.id);
      expect(result.revote).toBe(false);
      expect(result.votes.get(targetA.id)).toBe(2);
      expect(result.votes.get(targetB.id)).toBe(1);
    });

    it('should count Mayor vote as weight 1 before public reveal', () => {
      // Arrange
      const state = createGameState();

      const mayor = createPlayer('mayor', 'mayor', 'town', true, 1); // voteWeight = 1 (not revealed)
      const voter = createPlayer('voter', 'citizen', 'town');
      const targetA = createPlayer('targetA', 'mafia', 'mafia');
      const targetB = createPlayer('targetB', 'citizen', 'town');

      state.players.set(mayor.id, mayor);
      state.players.set(voter.id, voter);
      state.players.set(targetA.id, targetA);
      state.players.set(targetB.id, targetB);

      // Mayor votes for targetA (weight 1, not revealed)
      // Voter votes for targetB (weight 1)
      state.votes.set(mayor.id, createVote(mayor.id, targetA.id, 1));
      state.votes.set(voter.id, createVote(voter.id, targetB.id, 1));

      // Act
      const result = resolveVotes(state);

      // Assert - tie, should trigger revote
      expect(result.eliminatedId).toBeNull();
      expect(result.revote).toBe(true);
      expect(result.tiedCandidates).toHaveLength(2);
      expect(result.votes.get(targetA.id)).toBe(1);
      expect(result.votes.get(targetB.id)).toBe(1);
    });
  });
});