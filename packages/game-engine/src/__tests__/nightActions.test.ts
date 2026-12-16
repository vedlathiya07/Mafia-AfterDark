/**
 * Mafia: After Dark - Night Action Resolution Tests
 * Verifies Doctor protection prevents Mafia attack
 */

import {
  resolveNightActions,
  validateNightAction,
  ACTION_PRIORITIES,
} from '../actions';
import { ROLES } from '../roles';
import { RoleId, Faction, GameState, GamePlayer, NightAction, NightActionType, PersonalVictory, GameMode } from '@mafia-after-dark/shared';

function createGameState(gameMode: GameMode = 'classic'): GameState {
  return {
    roomId: 'test-room',
    phase: 'night',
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
  alive = true
): GamePlayer {
  return {
    id,
    nickname: `Player${id}`,
    initials: id[0].toUpperCase(),
    role,
    faction,
    alive,
    voteWeight: 1,
    abilitiesUsed: {},
    isHost: false,
    spectatorLevel: 'none',
  };
}

function createNightAction(
  actorId: string,
  type: NightActionType,
  targetId?: string
): NightAction {
  return {
    type,
    actorId,
    targetId,
    timestamp: Date.now(),
    resolved: false,
  };
}

describe('Night Action Resolution', () => {
  describe('Doctor Protection vs Mafia Attack', () => {
    it('should prevent Mafia kill when Doctor protects the target', () => {
      // Arrange
      const state = createGameState();

      const doctor = createPlayer('doctor', 'doctor', 'town');
      const mafia = createPlayer('mafia', 'mafia', 'mafia');
      const target = createPlayer('target', 'citizen', 'town');

      state.players.set(doctor.id, doctor);
      state.players.set(mafia.id, mafia);
      state.players.set(target.id, target);

      // Doctor protects target
      const doctorAction = createNightAction(doctor.id, 'doctor-protect', target.id);
      // Mafia attacks target
      const mafiaAction = createNightAction(mafia.id, 'mafia-kill', target.id);

      state.nightActions.set(doctorAction.actorId, doctorAction);
      state.nightActions.set(mafiaAction.actorId, mafiaAction);

      // Act
      const resultState = resolveNightActions(state);

      // Assert
      const targetPlayer = resultState.players.get(target.id);
      expect(targetPlayer?.alive).toBe(true);

      // Verify Doctor protection was registered
      const doctorResult = resultState.nightActions.get(doctor.id)?.result;
      expect(doctorResult?.success).toBe(true);

      // Verify Mafia attack was blocked
      const mafiaResult = resultState.nightActions.get(mafia.id)?.result;
      expect(mafiaResult?.success).toBe(false);
      expect(mafiaResult?.data?.blocked).toBe(true);

      // No death event should be recorded
      const deathEvents = resultState.events.filter(e => e.type === 'player-died');
      expect(deathEvents).toHaveLength(0);
    });

    it('should allow Mafia kill when Doctor protects a different player', () => {
      // Arrange
      const state = createGameState();

      const doctor = createPlayer('doctor', 'doctor', 'town');
      const mafia = createPlayer('mafia', 'mafia', 'mafia');
      const target = createPlayer('target', 'citizen', 'town');
      const otherTarget = createPlayer('other', 'citizen', 'town');

      state.players.set(doctor.id, doctor);
      state.players.set(mafia.id, mafia);
      state.players.set(target.id, target);
      state.players.set(otherTarget.id, otherTarget);

      // Doctor protects otherTarget
      const doctorAction = createNightAction(doctor.id, 'doctor-protect', otherTarget.id);
      // Mafia attacks target
      const mafiaAction = createNightAction(mafia.id, 'mafia-kill', target.id);

      state.nightActions.set(doctorAction.actorId, doctorAction);
      state.nightActions.set(mafiaAction.actorId, mafiaAction);

      // Act
      const resultState = resolveNightActions(state);

      // Assert
      const targetPlayer = resultState.players.get(target.id);
      expect(targetPlayer?.alive).toBe(false);

      // Death event should be recorded
      const deathEvents = resultState.events.filter(e => e.type === 'player-died');
      expect(deathEvents).toHaveLength(1);
    });
  });

  describe('Action Priority Ordering', () => {
    it('should process mafia-kill before vigilante-kill', () => {
      expect(ACTION_PRIORITIES['mafia-kill']).toBeGreaterThan(ACTION_PRIORITIES['vigilante-kill']);
    });

    it('should process assassin-kill before doctor-protect', () => {
      expect(ACTION_PRIORITIES['assassin-kill']).toBeGreaterThan(ACTION_PRIORITIES['doctor-protect']);
    });
  });

  describe('Multiple Attacks on Same Target', () => {
    it('should eliminate player exactly once when Mafia and Assassin attack same unprotected target', () => {
      // Arrange
      const state = createGameState();

      const mafia = createPlayer('mafia', 'mafia', 'mafia');
      const assassin = createPlayer('assassin', 'assassin', 'neutral');
      const target = createPlayer('target', 'citizen', 'town');

      state.players.set(mafia.id, mafia);
      state.players.set(assassin.id, assassin);
      state.players.set(target.id, target);

      // Mafia attacks target
      const mafiaAction = createNightAction(mafia.id, 'mafia-kill', target.id);
      // Assassin attacks same target
      const assassinAction = createNightAction(assassin.id, 'assassin-kill', target.id);

      state.nightActions.set(mafiaAction.actorId, mafiaAction);
      state.nightActions.set(assassinAction.actorId, assassinAction);

      // Act
      const resultState = resolveNightActions(state);

      // Assert
      const targetPlayer = resultState.players.get(target.id);
      expect(targetPlayer?.alive).toBe(false);

      // Only ONE death event should be recorded (no duplicate elimination)
      const deathEvents = resultState.events.filter(e => e.type === 'player-died');
      expect(deathEvents).toHaveLength(1);
      expect(deathEvents[0].targetId).toBe(target.id);

      // Both attackers should have success: true (attack was not blocked)
      const mafiaResult = resultState.nightActions.get(mafia.id)?.result;
      const assassinResult = resultState.nightActions.get(assassin.id)?.result;
      expect(mafiaResult?.success).toBe(true);
      expect(assassinResult?.success).toBe(true);
      expect(mafiaResult?.data?.blocked).toBe(false);
      expect(assassinResult?.data?.blocked).toBe(false);

      // Eliminated players list should contain target exactly once
      expect(resultState.eliminatedPlayers.filter(id => id === target.id)).toHaveLength(1);
    });

    it('should protect player from both Mafia and Assassin attacks when Doctor protects target', () => {
      // Arrange
      const state = createGameState();

      const doctor = createPlayer('doctor', 'doctor', 'town');
      const mafia = createPlayer('mafia', 'mafia', 'mafia');
      const assassin = createPlayer('assassin', 'assassin', 'neutral');
      const target = createPlayer('target', 'citizen', 'town');

      state.players.set(doctor.id, doctor);
      state.players.set(mafia.id, mafia);
      state.players.set(assassin.id, assassin);
      state.players.set(target.id, target);

      // Doctor protects target
      const doctorAction = createNightAction(doctor.id, 'doctor-protect', target.id);
      // Mafia attacks target
      const mafiaAction = createNightAction(mafia.id, 'mafia-kill', target.id);
      // Assassin attacks same target
      const assassinAction = createNightAction(assassin.id, 'assassin-kill', target.id);

      state.nightActions.set(doctorAction.actorId, doctorAction);
      state.nightActions.set(mafiaAction.actorId, mafiaAction);
      state.nightActions.set(assassinAction.actorId, assassinAction);

      // Act
      const resultState = resolveNightActions(state);

      // Assert
      const targetPlayer = resultState.players.get(target.id);
      expect(targetPlayer?.alive).toBe(true);

      // No death events should be recorded
      const deathEvents = resultState.events.filter(e => e.type === 'player-died');
      expect(deathEvents).toHaveLength(0);

      // Doctor protection should be successful
      const doctorResult = resultState.nightActions.get(doctor.id)?.result;
      expect(doctorResult?.success).toBe(true);

      // Both attacks should be blocked
      const mafiaResult = resultState.nightActions.get(mafia.id)?.result;
      const assassinResult = resultState.nightActions.get(assassin.id)?.result;
      expect(mafiaResult?.success).toBe(false);
      expect(assassinResult?.success).toBe(false);
      expect(mafiaResult?.data?.blocked).toBe(true);
      expect(assassinResult?.data?.blocked).toBe(true);

      // Eliminated players list should be empty
      expect(resultState.eliminatedPlayers).toHaveLength(0);
    });
  });

  describe('Action Validation', () => {
    it('should reject night action from eliminated player', () => {
      // Arrange
      const state = createGameState();

      const deadPlayer = createPlayer('dead', 'mafia', 'mafia', false); // alive = false
      const target = createPlayer('target', 'citizen', 'town');

      state.players.set(deadPlayer.id, deadPlayer);
      state.players.set(target.id, target);

      // Dead player tries to perform mafia-kill
      const action = createNightAction(deadPlayer.id, 'mafia-kill', target.id);

      // Act
      const result = validateNightAction(action, state, deadPlayer);

      // Assert
      expect(result.valid).toBe(false);
      expect(result.error).toBe('Dead players cannot perform actions');
    });
  });
});