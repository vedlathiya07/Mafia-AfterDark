/**
 * Mafia: After Dark - Night Action Resolution
 * Deterministic server-authoritative action resolution
 */

import { GameState, GamePlayer, NightAction, NightActionType, NightActionResult, Faction, RoleId, PersonalVictory, WinCondition } from '@mafia-after-dark/shared';
import { roleRegistry, ROLES } from './roles.js';

// ============================================
// ACTION PRIORITIES (higher = resolves first)
// ============================================

export const ACTION_PRIORITIES: Record<NightActionType, number> = {
  'mafia-kill': 100,
  'assassin-kill': 90,
  'vigilante-kill': 80,
  'doctor-protect': 70,
  'survivor-protect': 70,
  'police-investigate': 60,
  'spy-intel': 50,
  // Mayor reveal is a DAY action, not night - kept for priority ordering only
  'mayor-reveal': 40,
};

// ============================================
// ACTION VALIDATORS
// ============================================

export interface ActionValidationResult {
  valid: boolean;
  error?: string;
  validTargets: string[];
}

export function validateNightAction(
  action: NightAction,
  state: GameState,
  actor: GamePlayer
): ActionValidationResult {
  const actorRole = ROLES[actor.role];

  // Check if actor is alive
  if (!actor.alive) {
    return { valid: false, error: 'Dead players cannot perform actions', validTargets: [] };
  }

  // Check if action type matches actor's role
  const expectedAction = getExpectedActionType(actor.role);
  if (action.type !== expectedAction) {
    return { valid: false, error: `Invalid action for ${actorRole.name}`, validTargets: [] };
  }

  // Get valid targets based on action type
  const validTargets = getValidTargets(action.type, state, actor);

  // Check target validity
  if (action.targetId && !validTargets.includes(action.targetId)) {
    return { valid: false, error: 'Invalid target', validTargets };
  }

  // Check ability usage limits
  const usageCheck = checkAbilityUsage(action.type, actor, state, action.targetId);
  if (!usageCheck.valid) {
    return { valid: false, error: usageCheck.error, validTargets };
  }

  return { valid: true, validTargets };
}

function getExpectedActionType(roleId: RoleId): NightActionType | null {
  const mapping: Record<RoleId, NightActionType | null> = {
    citizen: null,
    police: 'police-investigate',
    doctor: 'doctor-protect',
    mayor: 'mayor-reveal',
    vigilante: 'vigilante-kill',
    spy: 'spy-intel',
    mafia: 'mafia-kill',
    jester: null,
    assassin: 'assassin-kill',
    survivor: 'survivor-protect',
    executioner: null,
  };
  return mapping[roleId];
}

function getValidTargets(
  actionType: NightActionType,
  state: GameState,
  actor: GamePlayer
): string[] {
  const alivePlayers = Array.from(state.players.values()).filter(p => p.alive && p.id !== actor.id);
  const allAlive = Array.from(state.players.values()).filter(p => p.alive);

  // Check for server-side doctor last protected tracking
  const serverState = state as GameState & { doctorLastProtected?: Map<string, string> };
  const lastProtectedTarget = serverState.doctorLastProtected?.get(actor.id);

  switch (actionType) {
    case 'mafia-kill':
      // Mafia can target any non-Mafia alive player
      return alivePlayers
        .filter(p => p.faction !== 'mafia')
        .map(p => p.id);

    case 'assassin-kill':
      // Assassin can target any alive player except self
      return alivePlayers.map(p => p.id);

    case 'vigilante-kill':
      // Vigilante can target any alive player except self
      return alivePlayers.map(p => p.id);

    case 'doctor-protect':
      // Doctor can protect any alive player including self
      // BUT cannot protect the same target on consecutive nights
      if (lastProtectedTarget) {
        return allAlive
          .filter(p => p.id !== lastProtectedTarget)
          .map(p => p.id);
      }
      return allAlive.map(p => p.id);

    case 'survivor-protect':
      // Survivor can only self-protect
      return actor.alive ? [actor.id] : [];

    case 'police-investigate':
      // Police can investigate any other alive player
      return alivePlayers.map(p => p.id);

    case 'spy-intel':
      // Spy has no target - receives automatic intel
      return [];

    case 'mayor-reveal':
      // Mayor reveals self - no target
      return [];

    default:
      return [];
  }
}

function checkAbilityUsage(
  actionType: NightActionType,
  actor: GamePlayer,
  state: GameState,
  targetId?: string
): { valid: boolean; error?: string } {
  const used = actor.abilitiesUsed[actionType] || 0;

  // Check for server-side doctor last protected tracking
  const serverState = state as GameState & { doctorLastProtected?: Map<string, string> };
  const lastProtectedTarget = serverState.doctorLastProtected?.get(actor.id);

  switch (actionType) {
    case 'vigilante-kill':
      if (used >= 2) {
        return { valid: false, error: 'No bullets remaining' };
      }
      // Check if lost ability due to killing Town
      if (actor.abilitiesUsed['vigilante-lost-ability']) {
        return { valid: false, error: 'Ability lost after killing Town member' };
      }
      break;

    case 'survivor-protect':
      if (used >= 2) {
        return { valid: false, error: 'No vests remaining' };
      }
      break;

    case 'mayor-reveal':
      if (used >= 1) {
        return { valid: false, error: 'Already revealed' };
      }
      break;

    case 'doctor-protect':
      // Check consecutive protection restriction
      if (targetId && lastProtectedTarget && lastProtectedTarget === targetId) {
        return { valid: false, error: 'Cannot protect the same target on consecutive nights' };
      }
      break;
  }

  return { valid: true };
}

// ============================================
// ACTION RESOLUTION
// ============================================

export interface ResolutionContext {
  state: GameState;
  actions: NightAction[];
  results: Map<string, NightActionResult>;
}

export function resolveNightActions(state: GameState): GameState {
  const newState = { ...state };
  const actions = Array.from(state.nightActions.values());
  const results = new Map<string, NightActionResult>();

  // Sort actions by priority (higher first)
  const sortedActions = [...actions].sort((a, b) =>
    (ACTION_PRIORITIES[b.type] || 0) - (ACTION_PRIORITIES[a.type] || 0)
  );

  // Track protections and attacks
  const protections = new Map<string, Set<string>>(); // targetId -> set of protectorIds
  const attacks = new Map<string, Set<string>>(); // targetId -> set of attackerIds

  // First pass: collect protections
  for (const action of sortedActions) {
    if (action.type === 'doctor-protect' || action.type === 'survivor-protect') {
      if (action.targetId) {
        if (!protections.has(action.targetId)) {
          protections.set(action.targetId, new Set());
        }
        protections.get(action.targetId)!.add(action.actorId);
      }
      results.set(action.actorId, { success: true });
    }
  }

  // Second pass: collect attacks
  for (const action of sortedActions) {
    if (
      action.type === 'mafia-kill' ||
      action.type === 'assassin-kill' ||
      action.type === 'vigilante-kill'
    ) {
      if (action.targetId) {
        if (!attacks.has(action.targetId)) {
          attacks.set(action.targetId, new Set());
        }
        attacks.get(action.targetId)!.add(action.actorId);
      }
    }
  }

  // Third pass: resolve attacks with protections
  const deaths = new Set<string>();
  const attackResults = new Map<string, { success: boolean; blocked: boolean; attackers: string[] }>();

  for (const [targetId, attackerIds] of attacks) {
    const protectedBy = protections.get(targetId) || new Set();
    const blocked = protectedBy.size > 0;

    if (!blocked) {
      deaths.add(targetId);
    }

    for (const attackerId of attackerIds) {
      attackResults.set(attackerId, {
        success: !blocked,
        blocked,
        attackers: Array.from(attackerIds),
      });
    }

    // Record protection result for each protector
    for (const protectorId of protectedBy) {
      if (!results.has(protectorId)) {
        results.set(protectorId, { success: true, data: { protected: targetId, blocked: !blocked } });
      }
    }
  }

  // Fourth pass: resolve investigations and intel
  for (const action of sortedActions) {
    if (action.type === 'police-investigate' && action.targetId) {
      const target = state.players.get(action.targetId);
      // Police receives ONLY "Mafia" or "Not Mafia" - never exact faction
      const isMafia = target?.faction === 'mafia';
      results.set(action.actorId, {
        success: true,
        data: { targetId: action.targetId, isMafia },
      });
    }

    if (action.type === 'spy-intel') {
      // Spy receives: number of distinct players targeted by hostile actions
      // Per spec: "Receives limited intelligence about the number of distinct players targeted by hostile attacks"
      // "Does not receive attacker identities or exact targets"
      const hostileActions = sortedActions.filter(a =>
        ['mafia-kill', 'assassin-kill', 'vigilante-kill'].includes(a.type)
      );
      const distinctTargets = new Set(hostileActions.map(a => a.targetId).filter(Boolean));
      results.set(action.actorId, {
        success: true,
        data: { targetedCount: distinctTargets.size },
        // Note: targets array is NOT included per spec - spy doesn't know WHO was targeted
      });
    }

    if (action.type === 'mayor-reveal') {
      results.set(action.actorId, { success: true });
    }

    // Record attack results for attackers
    if (['mafia-kill', 'assassin-kill', 'vigilante-kill'].includes(action.type)) {
      const attackResult = attackResults.get(action.actorId);
      if (attackResult) {
        results.set(action.actorId, {
          success: attackResult.success,
          data: { targetId: action.targetId, blocked: attackResult.blocked },
        });
      }
    }
  }

  // Apply deaths - each player dies at most ONCE (duplicate elimination prevention)
  for (const playerId of deaths) {
    const player = newState.players.get(playerId);
    if (player && player.alive) {
      player.alive = false;
      newState.eliminatedPlayers.push(playerId);

      // Check vigilante penalty for killing Town member
      for (const action of sortedActions) {
        if (
          action.type === 'vigilante-kill' &&
          action.targetId === playerId &&
          player.faction === 'town'
        ) {
          const vigilante = newState.players.get(action.actorId);
          if (vigilante) {
            vigilante.abilitiesUsed['vigilante-lost-ability'] = 1;
          }
        }
      }
    }
  }

  // Apply ability usage tracking
  for (const action of sortedActions) {
    const actor = newState.players.get(action.actorId);
    if (actor) {
      actor.abilitiesUsed[action.type] = (actor.abilitiesUsed[action.type] || 0) + 1;

      // Track mayor reveal
      if (action.type === 'mayor-reveal') {
        actor.voteWeight = 2;
      }
    }
  }

  // Track doctor's last protected target in server state (separate from abilitiesUsed which is number-only)
  const serverState = newState as GameState & { doctorLastProtected?: Map<string, string> };
  if (!serverState.doctorLastProtected) {
    serverState.doctorLastProtected = new Map();
  }
  for (const action of sortedActions) {
    if (action.type === 'doctor-protect' && action.targetId) {
      serverState.doctorLastProtected.set(action.actorId, action.targetId);
    }
  }

  // Store results
  newState.nightActions = new Map(
    Array.from(state.nightActions.entries()).map(([id, action]) => [
      id,
      { ...action, resolved: true, result: results.get(id) },
    ])
  );

  // Add public events for deaths (only public: role and faction per role-reveal settings)
  // Note: Private results (investigation, spy intel, attack blocked status) are NOT included in public events
  for (const death of deaths) {
    const player = state.players.get(death);
    if (player) {
      newState.events.push({
        id: `death-${death}-${state.round}`,
        type: 'player-died',
        round: state.round,
        phase: 'night',
        timestamp: Date.now(),
        targetId: death,
        data: { role: player.role, faction: player.faction },
        public: true,
      });
    }
  }

  return newState;
}

// ============================================
// VOTE RESOLUTION
// ============================================

export interface VoteResult {
  eliminatedId: string | null;
  votes: Map<string, number>;
  revote: boolean;
  tiedCandidates: string[];
}

export function resolveVotes(state: GameState): VoteResult {
  const votes = new Map<string, number>();
  const voterTargets = new Map<string, string>();

  // Determine if this is a revote phase
  const isRevot = state.phase === 'revoting';

  // Get eligible candidates for this vote
  // During revote, only candidates from the initial tie are eligible
  const eligibleCandidates = isRevot && state.revoteCandidates
    ? new Set(state.revoteCandidates)
    : null;

  // Count votes with weights
  for (const [voterId, vote] of state.votes) {
    const voter = state.players.get(voterId);
    if (!voter || !voter.alive) continue;

    const targetId = vote.targetId;
    if (targetId === 'abstain') continue;

    // During revote, reject votes for ineligible targets
    if (isRevot && eligibleCandidates && !eligibleCandidates.has(targetId)) {
      // Vote for non-tied candidate - ignore this vote
      continue;
    }

    // Reject votes for invalid, dead, or nonexistent targets
    const target = state.players.get(targetId);
    if (!target || !target.alive) {
      continue;
    }

    const weight = voter.voteWeight || 1;
    votes.set(targetId, (votes.get(targetId) || 0) + weight);
    voterTargets.set(voterId, targetId);
  }

  // Find highest vote count
  let maxVotes = 0;
  let candidates: string[] = [];

  for (const [targetId, count] of votes) {
    if (count > maxVotes) {
      maxVotes = count;
      candidates = [targetId];
    } else if (count === maxVotes) {
      candidates.push(targetId);
    }
  }

  // Check for revote (tie) - only on initial vote
  // On revote, a second tie results in no elimination
  const revote = !isRevot && candidates.length > 1;
  let eliminatedId: string | null = null;

  if (!revote && candidates.length === 1) {
    eliminatedId = candidates[0];
  }
  // If revote phase and tie (candidates.length > 1), eliminatedId stays null and revote stays false

  return {
    eliminatedId,
    votes,
    revote,
    tiedCandidates: candidates,
  };
}

// ============================================
// WIN CONDITION EVALUATION
// ============================================

export interface WinEvaluationResult {
  gameOver: boolean;
  winningFaction?: Faction;
  personalVictories: PersonalVictory[];
  draw: boolean;
  reason: string;
}

export function evaluateWinConditions(state: GameState): WinEvaluationResult {
  const alivePlayers = Array.from(state.players.values()).filter(p => p.alive);
  const aliveFactions = new Set(alivePlayers.map(p => p.faction));
  const aliveTown = alivePlayers.filter(p => p.faction === 'town').length;
  const aliveMafia = alivePlayers.filter(p => p.faction === 'mafia').length;
  const aliveNeutral = alivePlayers.filter(p => p.faction === 'neutral').length;

  // Collect personal victories from state (already achieved and preserved)
  // and check for new ones at game end
  const personalVictories: PersonalVictory[] = [];

  // Add already-achieved personal victories from state
  for (const pv of state.personalVictories) {
    if (pv.achieved) {
      personalVictories.push({ playerId: pv.playerId, roleId: pv.roleId, condition: pv.condition, achieved: true });
    }
  }

  // Helper to check and add new personal victories at game end
  const checkAndAddPersonalVictories = (players: GamePlayer[]) => {
    for (const player of players) {
      if (player.faction === 'neutral') {
        const pv = checkPersonalVictory(player, state);
        if (pv) {
          // Avoid duplicates
          const alreadyExists = personalVictories.some(p => p.playerId === pv.playerId && p.condition === pv.condition);
          if (!alreadyExists) {
            personalVictories.push({ ...pv, roleId: player.role, achieved: true });
          }
        }
      }
    }
  };

  // Helper to check for personal victories achievable during the game (Jester, Executioner)
  // These do not end the game but should be reported when achieved
  const checkDuringGamePersonalVictories = () => {
    const neutralPlayers = Array.from(state.players.values()).filter(p => p.faction === 'neutral');
    for (const player of neutralPlayers) {
      if (player.role === 'jester' || player.role === 'executioner') {
        const pv = checkPersonalVictory(player, state);
        if (pv) {
          const alreadyExists = personalVictories.some(p => p.playerId === pv.playerId && p.condition === pv.condition);
          if (!alreadyExists) {
            personalVictories.push({ ...pv, roleId: player.role, achieved: true });
          }
        }
      }
    }
  };

  // Check Assassin win - wins when no Town or Mafia remains, only compatible neutrals may remain
  // Compatible neutrals: Jester, Survivor, Executioner (non-hostile to Assassin)
  const aliveAssassin = alivePlayers.find(p => p.role === 'assassin');
  if (aliveAssassin) {
    const opposingFactionsAlive = alivePlayers.filter(p =>
      p.faction === 'town' || p.faction === 'mafia'
    );
    // Check for incompatible neutrals (only Assassin itself is incompatible, max 1 per game)
    const incompatibleNeutrals = alivePlayers.filter(p =>
      p.faction === 'neutral' && p.role === 'assassin'
    );
    if (opposingFactionsAlive.length === 0 && incompatibleNeutrals.length <= 1) {
      // Check personal victories for compatible neutrals (Jester, Survivor, Executioner)
      checkAndAddPersonalVictories(alivePlayers.filter(p => p.faction === 'neutral' && p.role !== 'assassin'));
      personalVictories.push({ playerId: aliveAssassin.id, roleId: 'assassin', condition: 'assassin', achieved: true });
      return {
        gameOver: true,
        winningFaction: 'neutral',
        personalVictories,
        draw: false,
        reason: 'Assassin eliminated all opposition',
      };
    }
  }

  // Check Town win (all Mafia and hostile neutrals eliminated)
  // Jester is NOT hostile for Town win - Jester wins by being voted out, not by surviving
  const hostileNeutrals = alivePlayers.filter(p =>
    p.faction === 'neutral' && p.role === 'assassin'
  );
  if (aliveMafia === 0 && hostileNeutrals.length === 0 && aliveTown > 0) {
    // Check neutral personal victories
    checkAndAddPersonalVictories(alivePlayers.filter(p => p.faction === 'neutral'));
    return {
      gameOver: true,
      winningFaction: 'town',
      personalVictories,
      draw: false,
      reason: 'All Mafia and hostile threats eliminated',
    };
  }

  // Check Mafia win - differs by game mode
  const gameMode = state.gameMode || 'classic';
  if (aliveMafia > 0) {
    let mafiaWins = false;
    let reason = 'Mafia outnumber all other players';

    if (gameMode === 'advanced') {
      // Advanced mode: effective voting power convention
      // A living hostile Assassin prevents Advanced Mafia victory
      const aliveAssassin = alivePlayers.find(p => p.role === 'assassin');
      if (aliveAssassin) {
        mafiaWins = false;
      } else {
        // Calculate effective voting power
        const mafiaVotingPower = alivePlayers
          .filter(p => p.faction === 'mafia')
          .reduce((sum, p) => sum + (p.voteWeight || 1), 0);
        const nonMafiaVotingPower = alivePlayers
          .filter(p => p.faction !== 'mafia')
          .reduce((sum, p) => sum + (p.voteWeight || 1), 0);
        mafiaWins = mafiaVotingPower >= nonMafiaVotingPower;
        reason = 'Mafia voting power equals or exceeds all other players';
      }
    } else {
      // Classic and other modes: simple count comparison
      mafiaWins = aliveMafia >= aliveTown + aliveNeutral;
    }

    if (mafiaWins) {
      checkAndAddPersonalVictories(alivePlayers.filter(p => p.faction === 'neutral'));
      return {
        gameOver: true,
        winningFaction: 'mafia',
        personalVictories,
        draw: false,
        reason,
      };
    }
  }

  // Check draw conditions
  if (alivePlayers.length === 0) {
    return {
      gameOver: true,
      winningFaction: undefined,
      personalVictories,
      draw: true,
      reason: 'All players eliminated',
    };
  }

  if (aliveTown === 0 && aliveMafia === 0 && aliveNeutral > 0) {
    // Only neutrals remain
    checkAndAddPersonalVictories(alivePlayers);
    return {
      gameOver: true,
      winningFaction: 'neutral',
      personalVictories,
      draw: personalVictories.length === 0,
      reason: 'Only neutral players remain',
    };
  }

  // Check max rounds - draw if no faction has already won
  if (state.round >= state.maxRounds) {
    // Include any personal victories already achieved (from state.personalVictories)
    // and check for Survivor personal victory (alive at game end)
    checkAndAddPersonalVictories(alivePlayers.filter(p => p.faction === 'neutral'));
    return {
      gameOver: true,
      winningFaction: undefined,
      personalVictories,
      draw: true,
      reason: 'Maximum rounds reached',
    };
  }

  // Check for during-game personal victories (Jester, Executioner) even when game continues
  checkDuringGamePersonalVictories();

  return {
    gameOver: false,
    personalVictories,
    draw: false,
    reason: '',
  };
}

function checkPersonalVictory(player: GamePlayer, state: GameState): { playerId: string; condition: WinCondition; roleId: RoleId } | null {
  switch (player.role) {
    case 'jester':
      // Jester wins if they were voted out (not night killed)
      // Check both 'voting' and 'revoting' phases for player-eliminated event
      const jesterEvent = state.events.find(
        e => e.targetId === player.id && e.type === 'player-eliminated' && (e.phase === 'voting' || e.phase === 'revoting')
      );
      // Ensure they were NOT night killed (player-died event with phase night)
      const nightKillEvent = state.events.find(
        e => e.targetId === player.id && e.type === 'player-died' && e.phase === 'night'
      );
      if (jesterEvent && !nightKillEvent) {
        return { playerId: player.id, condition: 'jester', roleId: 'jester' };
      }
      break;

    case 'survivor':
      // Survivor wins if alive at game end (only checked when gameOver is true)
      if (player.alive) {
        return { playerId: player.id, condition: 'survivor', roleId: 'survivor' };
      }
      break;

    case 'executioner':
      // Executioner wins if their target was voted out (not night killed)
      const targetId = player.executionerTarget;
      if (targetId) {
        // Check if target was eliminated via voting/revoting
        const targetVotedOut = state.events.find(
          e => e.targetId === targetId && e.type === 'player-eliminated' && (e.phase === 'voting' || e.phase === 'revoting')
        );
        // Check if target was night killed (objective fails)
        const targetNightKilled = state.events.find(
          e => e.targetId === targetId && e.type === 'player-died' && e.phase === 'night'
        );
        if (targetVotedOut && !targetNightKilled) {
          return { playerId: player.id, condition: 'executioner', roleId: 'executioner' };
        }
      }
      break;
  }
  return null;
}

// ============================================
// PHASE TRANSITIONS
// ============================================

export const PHASE_ORDER: GameState['phase'][] = [
  'lobby',
  'role-assignment',
  'role-reveal',
  'night',
  'dawn',
  'morning',
  'discussion',
  'voting',
  'revoting',
  'elimination',
  'win-evaluation',
  'results',
  'rematch',
];

export function getNextPhase(currentPhase: GameState['phase'], state: GameState): GameState['phase'] {
  const currentIndex = PHASE_ORDER.indexOf(currentPhase);
  if (currentIndex === -1) return 'lobby';

  // Special transitions based on game state
  if (currentPhase === 'voting') {
    const voteResult = resolveVotes(state);
    if (voteResult.revote) return 'revoting';
    if (voteResult.eliminatedId) return 'elimination';
    return 'win-evaluation';
  }

  if (currentPhase === 'revoting') {
    const voteResult = resolveVotes(state);
    if (voteResult.eliminatedId) return 'elimination';
    return 'win-evaluation';
  }

  if (currentPhase === 'elimination') {
    return 'win-evaluation';
  }

  if (currentPhase === 'win-evaluation') {
    const winResult = evaluateWinConditions(state);
    if (winResult.gameOver) return 'results';
    return 'night';
  }

  // Normal progression
  const nextIndex = currentIndex + 1;
  return PHASE_ORDER[nextIndex] || 'results';
}

export function getPhaseDuration(phase: GameState['phase'], settings: any): number {
  const durations: Record<string, number> = {
    'role-reveal': 30,
    'night': settings.nightDuration || 60,
    'dawn': 10,
    'morning': 15,
    'discussion': settings.discussionDuration || 120,
    'voting': settings.votingDuration || 60,
    'revoting': settings.revoteDuration || 30,
    'elimination': 10,
    'results': 30,
  };
  return durations[phase] || 30;
}