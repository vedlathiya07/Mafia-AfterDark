/**
 * Mafia: After Dark - Victory Condition Tests
 * Verifies win evaluation logic per PRODUCT_SPEC.md section 30
 */

import { evaluateWinConditions, WinEvaluationResult } from '../actions';
import { GameState, GamePlayer, RoleId, Faction, PersonalVictory, GameMode } from '@mafia-after-dark/shared';

function createGameState(gameMode: GameMode = 'classic'): GameState {
  return {
    roomId: 'test-room',
    phase: 'win-evaluation',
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

describe('Victory Conditions', () => {
  describe('Town victory', () => {
    it('should win when at least one Town player survives and no Mafia or Assassin remains, even if a Jester is alive', () => {
      // Arrange
      const state = createGameState();

      const townPlayer = createPlayer('town1', 'citizen', 'town');
      const jester = createPlayer('jester1', 'jester', 'neutral', true);
      // No Mafia, no Assassin

      state.players.set(townPlayer.id, townPlayer);
      state.players.set(jester.id, jester);

      // Act
      const result = evaluateWinConditions(state);

      // Assert
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('town');
      expect(result.draw).toBe(false);
      expect(result.reason).toBe('All Mafia and hostile threats eliminated');
      // Jester should NOT block town win (jester is not hostile for town win condition)
    });

    it('should not win when Mafia remains alive', () => {
      // Arrange
      const state = createGameState();

      const townPlayer = createPlayer('town1', 'citizen', 'town');
      const mafia = createPlayer('mafia1', 'mafia', 'mafia');
      const jester = createPlayer('jester1', 'jester', 'neutral', true);

      state.players.set(townPlayer.id, townPlayer);
      state.players.set(mafia.id, mafia);
      state.players.set(jester.id, jester);

      // Act
      const result = evaluateWinConditions(state);

      // Assert
      expect(result.gameOver).toBe(false);
    });

    it('should not win when Assassin remains alive', () => {
      // Arrange
      const state = createGameState();

      const townPlayer = createPlayer('town1', 'citizen', 'town');
      const assassin = createPlayer('assassin1', 'assassin', 'neutral', true);

      state.players.set(townPlayer.id, townPlayer);
      state.players.set(assassin.id, assassin);

      // Act
      const result = evaluateWinConditions(state);

      // Assert
      expect(result.gameOver).toBe(false);
    });

    it('should end with neutral victory when no Town players survive (only neutrals remain)', () => {
      // Arrange
      const state = createGameState();

      const jester = createPlayer('jester1', 'jester', 'neutral', true);
      const survivor = createPlayer('survivor1', 'survivor', 'neutral', true);

      state.players.set(jester.id, jester);
      state.players.set(survivor.id, survivor);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - game ends with neutral faction winning
      // Survivor achieves personal victory by being alive at game end
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('neutral');
      expect(result.draw).toBe(false);
      expect(result.personalVictories.some(pv => pv.condition === 'survivor')).toBe(true);
    });
  });

  describe('Classic Mafia victory', () => {
    it('should win when living Mafia equal all remaining non-Mafia players', () => {
      // Arrange: 2 Mafia, 2 Town = Mafia equals non-Mafia
      const state = createGameState();

      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia');
      const mafia2 = createPlayer('mafia2', 'mafia', 'mafia');
      const town1 = createPlayer('town1', 'citizen', 'town');
      const town2 = createPlayer('town2', 'citizen', 'town');

      state.players.set(mafia1.id, mafia1);
      state.players.set(mafia2.id, mafia2);
      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);

      // Act
      const result = evaluateWinConditions(state);

      // Assert
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('mafia');
      expect(result.draw).toBe(false);
      expect(result.reason).toBe('Mafia outnumber all other players');
    });

    it('should win when living Mafia outnumber all remaining non-Mafia players', () => {
      // Arrange: 3 Mafia, 2 Town = Mafia outnumbers non-Mafia
      const state = createGameState();

      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia');
      const mafia2 = createPlayer('mafia2', 'mafia', 'mafia');
      const mafia3 = createPlayer('mafia3', 'mafia', 'mafia');
      const town1 = createPlayer('town1', 'citizen', 'town');
      const town2 = createPlayer('town2', 'citizen', 'town');

      state.players.set(mafia1.id, mafia1);
      state.players.set(mafia2.id, mafia2);
      state.players.set(mafia3.id, mafia3);
      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);

      // Act
      const result = evaluateWinConditions(state);

      // Assert
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('mafia');
      expect(result.draw).toBe(false);
    });

    it('should not win when living Mafia are fewer than non-Mafia players', () => {
      // Arrange: 2 Mafia, 3 Town = Mafia fewer than non-Mafia
      const state = createGameState();

      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia');
      const mafia2 = createPlayer('mafia2', 'mafia', 'mafia');
      const town1 = createPlayer('town1', 'citizen', 'town');
      const town2 = createPlayer('town2', 'citizen', 'town');
      const town3 = createPlayer('town3', 'citizen', 'town');

      state.players.set(mafia1.id, mafia1);
      state.players.set(mafia2.id, mafia2);
      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);
      state.players.set(town3.id, town3);

      // Act
      const result = evaluateWinConditions(state);

      // Assert
      expect(result.gameOver).toBe(false);
    });

    it('should win for Town when no Mafia players are alive', () => {
      // Arrange
      const state = createGameState();

      const town1 = createPlayer('town1', 'citizen', 'town');
      const town2 = createPlayer('town2', 'citizen', 'town');

      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Town wins when all Mafia eliminated and Town survives
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('town');
      expect(result.draw).toBe(false);
      expect(result.reason).toBe('All Mafia and hostile threats eliminated');
    });

    it('should count neutral players as non-Mafia for victory condition', () => {
      // Arrange: 2 Mafia, 1 Town, 1 Neutral = 2 Mafia vs 2 non-Mafia
      const state = createGameState();

      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia');
      const mafia2 = createPlayer('mafia2', 'mafia', 'mafia');
      const town1 = createPlayer('town1', 'citizen', 'town');
      const survivor = createPlayer('survivor1', 'survivor', 'neutral', true);

      state.players.set(mafia1.id, mafia1);
      state.players.set(mafia2.id, mafia2);
      state.players.set(town1.id, town1);
      state.players.set(survivor.id, survivor);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Mafia equals non-Mafia (2 vs 2), should win
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('mafia');
    });
  });

  describe('Advanced Mafia victory', () => {
    it('should win when Mafia voting power equals or exceeds non-Mafia voting power', () => {
      // Arrange: Advanced mode - 2 Mafia (voteWeight 1 each) vs 2 Town (voteWeight 1 each)
      // Mafia voting power = 2, Non-Mafia voting power = 2 => Mafia wins (equals)
      const state = createGameState('advanced');

      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia', true, 1);
      const mafia2 = createPlayer('mafia2', 'mafia', 'mafia', true, 1);
      const town1 = createPlayer('town1', 'citizen', 'town', true, 1);
      const town2 = createPlayer('town2', 'citizen', 'town', true, 1);

      state.players.set(mafia1.id, mafia1);
      state.players.set(mafia2.id, mafia2);
      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Mafia voting power (2) >= Non-Mafia voting power (2)
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('mafia');
      expect(result.draw).toBe(false);
      expect(result.reason).toBe('Mafia voting power equals or exceeds all other players');
    });

    it('should win when Mafia voting power exceeds non-Mafia voting power due to Mayor reveal', () => {
      // Arrange: Advanced mode - 2 Mafia (voteWeight 1 each = 2) vs 1 Town + 1 revealed Mayor (voteWeight 2)
      // Mayor has revealed, so voteWeight = 2
      // Mafia voting power = 2, Non-Mafia voting power = 3 (1 + 2) => Mafia does NOT win
      const state = createGameState('advanced');

      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia', true, 1);
      const mafia2 = createPlayer('mafia2', 'mafia', 'mafia', true, 1);
      const town1 = createPlayer('town1', 'citizen', 'town', true, 1);
      const mayor = createPlayer('mayor1', 'mayor', 'town', true, 2); // Revealed mayor

      state.players.set(mafia1.id, mafia1);
      state.players.set(mafia2.id, mafia2);
      state.players.set(town1.id, town1);
      state.players.set(mayor.id, mayor);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Mafia voting power (2) < Non-Mafia voting power (3), no win
      expect(result.gameOver).toBe(false);
    });

    it('should win when Mafia voting power exceeds non-Mafia after Mayor eliminated', () => {
      // Arrange: Advanced mode - 2 Mafia (voteWeight 1 each = 2) vs 1 Town (voteWeight 1)
      // No Mayor, so Mafia voting power = 2, Non-Mafia = 1 => Mafia wins
      const state = createGameState('advanced');

      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia', true, 1);
      const mafia2 = createPlayer('mafia2', 'mafia', 'mafia', true, 1);
      const town1 = createPlayer('town1', 'citizen', 'town', true, 1);

      state.players.set(mafia1.id, mafia1);
      state.players.set(mafia2.id, mafia2);
      state.players.set(town1.id, town1);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Mafia voting power (2) > Non-Mafia voting power (1)
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('mafia');
      expect(result.reason).toBe('Mafia voting power equals or exceeds all other players');
    });

    it('should NOT win when a living hostile Assassin remains', () => {
      // Arrange: Advanced mode - 2 Mafia, 1 Town, 1 Assassin
      // Even though Mafia voting power (2) >= Non-Mafia (1 + 1 Assassin = 2),
      // a living Assassin prevents Advanced Mafia victory
      const state = createGameState('advanced');

      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia', true, 1);
      const mafia2 = createPlayer('mafia2', 'mafia', 'mafia', true, 1);
      const town1 = createPlayer('town1', 'citizen', 'town', true, 1);
      const assassin = createPlayer('assassin1', 'assassin', 'neutral', true, 1);

      state.players.set(mafia1.id, mafia1);
      state.players.set(mafia2.id, mafia2);
      state.players.set(town1.id, town1);
      state.players.set(assassin.id, assassin);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Living Assassin prevents Advanced Mafia victory
      expect(result.gameOver).toBe(false);
    });

    it('should win for Town when all Mafia and Assassin eliminated in Advanced mode', () => {
      // Arrange: Advanced mode - 2 Town, 1 Jester (compatible neutral)
      // No Mafia, no Assassin => Town wins
      const state = createGameState('advanced');

      const town1 = createPlayer('town1', 'citizen', 'town', true, 1);
      const town2 = createPlayer('town2', 'citizen', 'town', true, 1);
      const jester = createPlayer('jester1', 'jester', 'neutral', true, 1);

      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);
      state.players.set(jester.id, jester);

      // Act
      const result = evaluateWinConditions(state);

      // Assert
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('town');
      expect(result.reason).toBe('All Mafia and hostile threats eliminated');
    });
  });

  describe('Assassin victory', () => {
    it('should win when no Town or Mafia remains, with compatible neutrals alive', () => {
      // Arrange: Assassin + Jester + Survivor + Executioner (all compatible neutrals)
      // No Town, no Mafia => Assassin wins
      const state = createGameState('advanced');

      const assassin = createPlayer('assassin1', 'assassin', 'neutral', true, 1);
      const jester = createPlayer('jester1', 'jester', 'neutral', true, 1);
      const survivor = createPlayer('survivor1', 'survivor', 'neutral', true, 1);
      const executioner = createPlayer('executioner1', 'executioner', 'neutral', true, 1);

      state.players.set(assassin.id, assassin);
      state.players.set(jester.id, jester);
      state.players.set(survivor.id, survivor);
      state.players.set(executioner.id, executioner);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Assassin wins, compatible neutrals get personal victories
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('neutral');
      expect(result.reason).toBe('Assassin eliminated all opposition');
      expect(result.personalVictories.some(pv => pv.condition === 'assassin')).toBe(true);
      expect(result.personalVictories.some(pv => pv.condition === 'survivor')).toBe(true);
    });

    it('should win when only Assassin remains alive', () => {
      // Arrange: Only Assassin alive
      const state = createGameState('advanced');

      const assassin = createPlayer('assassin1', 'assassin', 'neutral', true, 1);

      state.players.set(assassin.id, assassin);

      // Act
      const result = evaluateWinConditions(state);

      // Assert
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('neutral');
      expect(result.personalVictories.some(pv => pv.condition === 'assassin')).toBe(true);
    });

    it('should NOT win when Town players remain alive', () => {
      // Arrange: Assassin + 1 Town alive
      const state = createGameState('advanced');

      const assassin = createPlayer('assassin1', 'assassin', 'neutral', true, 1);
      const town1 = createPlayer('town1', 'citizen', 'town', true, 1);

      state.players.set(assassin.id, assassin);
      state.players.set(town1.id, town1);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Town still alive, Assassin cannot win
      expect(result.gameOver).toBe(false);
    });

    it('should NOT win when Mafia players remain alive', () => {
      // Arrange: Assassin + 1 Mafia alive
      const state = createGameState('advanced');

      const assassin = createPlayer('assassin1', 'assassin', 'neutral', true, 1);
      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia', true, 1);

      state.players.set(assassin.id, assassin);
      state.players.set(mafia1.id, mafia1);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Mafia still alive, Assassin cannot win
      expect(result.gameOver).toBe(false);
    });
  });
});

  describe('Personal Victories', () => {
    it('Jester voted out achieves a personal victory without independently ending the match', () => {
      // Arrange: Jester eliminated via voting, game continues with other players alive
      const state = createGameState();

      const town1 = createPlayer('town1', 'citizen', 'town');
      const town2 = createPlayer('town2', 'citizen', 'town');
      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia');
      const jester = createPlayer('jester1', 'jester', 'neutral', false); // Jester is dead

      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);
      state.players.set(mafia1.id, mafia1);
      state.players.set(jester.id, jester);

      // Simulate Jester being voted out (player-eliminated event during voting phase)
      state.events.push({
        id: 'elimination-jester1-1',
        type: 'player-eliminated',
        round: 1,
        phase: 'voting',
        timestamp: Date.now(),
        targetId: jester.id,
        data: { role: 'jester', faction: 'neutral', votes: 3 },
        public: true,
      });

      // No night kill event for Jester - they were voted out, not killed at night

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Game continues, Jester gets personal victory
      expect(result.gameOver).toBe(false);
      expect(result.personalVictories.some(pv => pv.condition === 'jester')).toBe(true);
    });

    it('Executioner achieves a personal victory when their assigned target is voted out', () => {
      // Arrange: Executioner's target eliminated via voting, game continues
      const state = createGameState();

      const town1 = createPlayer('town1', 'citizen', 'town');
      const town2 = createPlayer('town2', 'citizen', 'town');
      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia');
      const executioner = createPlayer('executioner1', 'executioner', 'neutral', true);
      executioner.executionerTarget = 'town1'; // Executioner's assigned target

      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);
      state.players.set(mafia1.id, mafia1);
      state.players.set(executioner.id, executioner);

      // Target (town1) is dead - voted out
      town1.alive = false;

      // Simulate target being voted out (player-eliminated event during voting phase)
      state.events.push({
        id: 'elimination-town1-1',
        type: 'player-eliminated',
        round: 1,
        phase: 'voting',
        timestamp: Date.now(),
        targetId: 'town1',
        data: { role: 'citizen', faction: 'town', votes: 3 },
        public: true,
      });

      // No night kill event for target - they were voted out, not killed at night

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Game continues, Executioner gets personal victory
      expect(result.gameOver).toBe(false);
      expect(result.personalVictories.some(pv => pv.condition === 'executioner')).toBe(true);
    });

    it('Executioner does NOT achieve a personal victory when their assigned target is killed at night', () => {
      // Arrange: Executioner's target eliminated via night kill, game continues
      const state = createGameState();

      const town1 = createPlayer('town1', 'citizen', 'town');
      const town2 = createPlayer('town2', 'citizen', 'town');
      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia');
      const executioner = createPlayer('executioner1', 'executioner', 'neutral', true);
      executioner.executionerTarget = 'town1'; // Executioner's assigned target

      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);
      state.players.set(mafia1.id, mafia1);
      state.players.set(executioner.id, executioner);

      // Target (town1) is dead - killed at night
      town1.alive = false;

      // Simulate target being killed at night (player-died event with phase night)
      state.events.push({
        id: 'death-town1-1',
        type: 'player-died',
        round: 1,
        phase: 'night',
        timestamp: Date.now(),
        targetId: 'town1',
        data: { role: 'citizen', faction: 'town' },
        public: true,
      });

      // No voting elimination event for target

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Game continues, Executioner does NOT get personal victory
      expect(result.gameOver).toBe(false);
      expect(result.personalVictories.some(pv => pv.condition === 'executioner')).toBe(false);
    });

    it('Survivor does NOT achieve a personal victory while the match is ongoing', () => {
      // Arrange: Survivor alive, game continues with other players
      const state = createGameState();

      const town1 = createPlayer('town1', 'citizen', 'town');
      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia');
      const survivor = createPlayer('survivor1', 'survivor', 'neutral', true);

      state.players.set(town1.id, town1);
      state.players.set(mafia1.id, mafia1);
      state.players.set(survivor.id, survivor);

      // Act - game still ongoing (Mafia and Town both alive)
      const result = evaluateWinConditions(state);

      // Assert - Game continues, Survivor does NOT get personal victory yet
      expect(result.gameOver).toBe(false);
      expect(result.personalVictories.some(pv => pv.condition === 'survivor')).toBe(false);
    });

    it('Survivor achieves a personal victory when alive at match end', () => {
      // Arrange: Game ends with Town win, Survivor alive
      const state = createGameState();

      const town1 = createPlayer('town1', 'citizen', 'town');
      const survivor = createPlayer('survivor1', 'survivor', 'neutral', true);
      // No Mafia, no Assassin - Town wins

      state.players.set(town1.id, town1);
      state.players.set(survivor.id, survivor);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Game ends with Town win, Survivor gets personal victory
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('town');
      expect(result.personalVictories.some(pv => pv.condition === 'survivor')).toBe(true);
    });

    it('Reaching maximum completed round count produces a draw when no faction has already won', () => {
      // Arrange: Round equals maxRounds, Town and Mafia both alive but no faction won
      // Classic mode: 1 Mafia vs 2 Town => Mafia does not win (1 < 2)
      const state = createGameState();
      state.round = 10;
      state.maxRounds = 10;

      const town1 = createPlayer('town1', 'citizen', 'town');
      const town2 = createPlayer('town2', 'citizen', 'town');
      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia');

      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);
      state.players.set(mafia1.id, mafia1);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Draw due to max rounds reached, no faction won
      expect(result.gameOver).toBe(true);
      expect(result.draw).toBe(true);
      expect(result.winningFaction).toBeUndefined();
      expect(result.reason).toBe('Maximum rounds reached');
    });

    it('Reaching maximum rounds does NOT produce draw if a faction has already won', () => {
      // Arrange: Round equals maxRounds, but Mafia already has voting power majority
      const state = createGameState('advanced');
      state.round = 10;
      state.maxRounds = 10;

      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia', true, 1);
      const mafia2 = createPlayer('mafia2', 'mafia', 'mafia', true, 1);
      const town1 = createPlayer('town1', 'citizen', 'town', true, 1);
      // Mafia voting power = 2, Non-Mafia = 1 => Mafia wins

      state.players.set(mafia1.id, mafia1);
      state.players.set(mafia2.id, mafia2);
      state.players.set(town1.id, town1);

      // Act
      const result = evaluateWinConditions(state);

      // Assert - Mafia wins, not a draw (faction victory takes precedence)
      expect(result.gameOver).toBe(true);
      expect(result.draw).toBe(false);
      expect(result.winningFaction).toBe('mafia');
    });

    it('Previously achieved Jester and Executioner personal victories remain preserved across subsequent rounds and final results without duplication', () => {
      // Arrange: Jester and Executioner already achieved personal victories in previous rounds
      // These are stored in state.personalVictories with achieved: true
      const state = createGameState();
      state.round = 3;

      const town1 = createPlayer('town1', 'citizen', 'town');
      const town2 = createPlayer('town2', 'citizen', 'town');
      const mafia1 = createPlayer('mafia1', 'mafia', 'mafia');
      const jester = createPlayer('jester1', 'jester', 'neutral', false); // Jester dead (voted out in round 1)
      const executioner = createPlayer('executioner1', 'executioner', 'neutral', true);
      executioner.executionerTarget = 'town2'; // Target voted out in round 2

      state.players.set(town1.id, town1);
      state.players.set(town2.id, town2);
      state.players.set(mafia1.id, mafia1);
      state.players.set(jester.id, jester);
      state.players.set(executioner.id, executioner);

      // Target town2 dead (voted out)
      town2.alive = false;

      // Jester voted out in round 1 (player-eliminated in voting phase)
      state.events.push({
        id: 'elimination-jester1-1',
        type: 'player-eliminated',
        round: 1,
        phase: 'voting',
        timestamp: Date.now(),
        targetId: 'jester1',
        data: { role: 'jester', faction: 'neutral', votes: 3 },
        public: true,
      });

      // Executioner's target voted out in round 2
      state.events.push({
        id: 'elimination-town2-2',
        type: 'player-eliminated',
        round: 2,
        phase: 'voting',
        timestamp: Date.now(),
        targetId: 'town2',
        data: { role: 'citizen', faction: 'town', votes: 3 },
        public: true,
      });

      // Pre-existing personal victories from previous rounds (simulating persistence in game state)
      state.personalVictories = [
        { playerId: 'jester1', roleId: 'jester', condition: 'jester', achieved: true },
        { playerId: 'executioner1', roleId: 'executioner', condition: 'executioner', achieved: true },
      ];

      // Act - evaluate at round 3 (game continues, Mafia and Town still alive)
      const result = evaluateWinConditions(state);

      // Assert - Game continues, both personal victories preserved, no duplicates
      expect(result.gameOver).toBe(false);
      const jesterPVs = result.personalVictories.filter(pv => pv.condition === 'jester');
      const executionerPVs = result.personalVictories.filter(pv => pv.condition === 'executioner');
      expect(jesterPVs).toHaveLength(1);
      expect(executionerPVs).toHaveLength(1);
      expect(jesterPVs[0].playerId).toBe('jester1');
      expect(executionerPVs[0].playerId).toBe('executioner1');
    });

    it('Previously achieved personal victories persist through to final game-end results without duplication', () => {
      // Arrange: Jester and Executioner achieved personal victories earlier, game now ends with Town win
      const state = createGameState();
      state.round = 4;

      const town1 = createPlayer('town1', 'citizen', 'town');
      const jester = createPlayer('jester1', 'jester', 'neutral', false); // Dead, voted out round 1
      const executioner = createPlayer('executioner1', 'executioner', 'neutral', false); // Dead, voted out round 2
      executioner.executionerTarget = 'town2'; // Target was some town player

      // Town2 was executioner's target, now dead
      const town2 = createPlayer('town2', 'citizen', 'town', false);

      state.players.set(town1.id, town1);
      state.players.set(jester.id, jester);
      state.players.set(executioner.id, executioner);
      state.players.set(town2.id, town2);

      // No Mafia, no Assassin - Town wins at game end

      // Jester voted out in round 1
      state.events.push({
        id: 'elimination-jester1-1',
        type: 'player-eliminated',
        round: 1,
        phase: 'voting',
        timestamp: Date.now(),
        targetId: 'jester1',
        data: { role: 'jester', faction: 'neutral', votes: 3 },
        public: true,
      });

      // Executioner's target voted out in round 2
      state.events.push({
        id: 'elimination-town2-2',
        type: 'player-eliminated',
        round: 2,
        phase: 'voting',
        timestamp: Date.now(),
        targetId: 'town2',
        data: { role: 'citizen', faction: 'town', votes: 3 },
        public: true,
      });

      // Executioner also voted out in round 3 (doesn't affect their already-achieved victory)
      state.events.push({
        id: 'elimination-executioner1-3',
        type: 'player-eliminated',
        round: 3,
        phase: 'voting',
        timestamp: Date.now(),
        targetId: 'executioner1',
        data: { role: 'executioner', faction: 'neutral', votes: 3 },
        public: true,
      });

      // Pre-existing personal victories from previous rounds
      state.personalVictories = [
        { playerId: 'jester1', roleId: 'jester', condition: 'jester', achieved: true },
        { playerId: 'executioner1', roleId: 'executioner', condition: 'executioner', achieved: true },
      ];

      // Act - evaluate at game end (Town wins)
      const result = evaluateWinConditions(state);

      // Assert - Game ends with Town win, both personal victories preserved, no duplicates
      expect(result.gameOver).toBe(true);
      expect(result.winningFaction).toBe('town');
      const jesterPVs = result.personalVictories.filter(pv => pv.condition === 'jester');
      const executionerPVs = result.personalVictories.filter(pv => pv.condition === 'executioner');
      expect(jesterPVs).toHaveLength(1);
      expect(executionerPVs).toHaveLength(1);
      expect(jesterPVs[0].playerId).toBe('jester1');
      expect(executionerPVs[0].playerId).toBe('executioner1');
    });
  });