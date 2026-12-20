/**
 * Mafia: After Dark - Role Distribution
 * Automatic, manual, and hybrid role distribution methods
 */

import { RoleId, Faction, RoomSettings, GameMode } from '@mafia-after-dark/shared';
import { roleRegistry, ROLES } from './roles.js';

// ============================================
// DISTRIBUTION TYPES
// ============================================

export type DistributionMethod = 'automatic' | 'manual' | 'hybrid';

export interface DistributionResult {
  roleCounts: Record<RoleId, number>;
  factionCounts: Record<Faction, number>;
  assignments: Map<string, RoleId>; // playerId -> roleId
  valid: boolean;
  errors: string[];
}

export interface RoleSelection {
  roleId: RoleId;
  count: number;
  locked: boolean; // Host explicitly set this
}

// ============================================
// AUTOMATIC DISTRIBUTION
// ============================================

export function calculateAutomaticDistribution(
  playerCount: number,
  gameMode: GameMode,
  settings: RoomSettings
): DistributionResult {
  const errors: string[] = [];
  const roleCounts: Partial<Record<RoleId, number>> = {};

  // Get base configuration for game mode
  const baseConfig = getBaseRoleConfig(gameMode, playerCount);

  // Apply base configuration
  for (const [roleId, count] of Object.entries(baseConfig)) {
    if (count > 0) {
      roleCounts[roleId as RoleId] = count;
    }
  }

  // Fill remaining slots with Citizens
  const assignedTotal = Object.values(roleCounts).reduce((a, b) => a + b, 0);
  const remaining = playerCount - assignedTotal;

  if (remaining > 0) {
    roleCounts.citizen = (roleCounts.citizen || 0) + remaining;
  }

  // Validate
  const validation = roleRegistry.validateConfiguration(roleCounts, playerCount);
  if (!validation.valid) {
    errors.push(...validation.errors);
  }

  // Convert to full record
  const fullRoleCounts: Record<RoleId, number> = {} as Record<RoleId, number>;
  for (const roleId of roleRegistry.getRoleIds()) {
    fullRoleCounts[roleId] = roleCounts[roleId] || 0;
  }

  const factionCounts = roleRegistry.calculateFactionCounts(fullRoleCounts);

  return {
    roleCounts: fullRoleCounts,
    factionCounts,
    assignments: new Map(),
    valid: errors.length === 0,
    errors,
  };
}

function getBaseRoleConfig(gameMode: GameMode, playerCount: number): Partial<Record<RoleId, number>> {
  const configs: Record<GameMode, Partial<Record<RoleId, (players: number) => number>>> = {
    classic: {
      police: () => playerCount >= 5 ? 1 : 0,
      doctor: () => playerCount >= 5 ? 1 : 0,
      mayor: () => playerCount >= 9 ? 1 : 0,
      vigilante: () => playerCount >= 10 ? 1 : 0,
      spy: () => playerCount >= 11 ? 1 : 0,
      mafia: (p) => Math.max(1, Math.floor(p / 3.5)),
      jester: () => playerCount >= 8 ? 1 : 0,
      assassin: () => playerCount >= 10 ? 1 : 0,
      survivor: () => playerCount >= 9 ? 1 : 0,
      executioner: () => playerCount >= 9 ? 1 : 0,
    },
    quick: {
      police: () => 1,
      doctor: () => 1,
      mafia: (p) => Math.max(1, Math.floor(p / 4)),
      jester: () => playerCount >= 6 ? 1 : 0,
    },
    mystery: {
      police: () => 1,
      doctor: () => 1,
      mayor: () => playerCount >= 8 ? 1 : 0,
      mafia: (p) => Math.max(1, Math.floor(p / 3.5)),
      jester: () => playerCount >= 7 ? 1 : 0,
      assassin: () => playerCount >= 10 ? 1 : 0,
      survivor: () => playerCount >= 8 ? 1 : 0,
      executioner: () => playerCount >= 9 ? 1 : 0,
    },
    advanced: {
      police: () => playerCount >= 8 ? 1 : 0,
      doctor: () => playerCount >= 8 ? 1 : 0,
      mayor: () => playerCount >= 10 ? 1 : 0,
      vigilante: () => playerCount >= 11 ? 1 : 0,
      spy: () => playerCount >= 12 ? 1 : 0,
      mafia: (p) => Math.max(1, Math.floor(p / 3.5)),
      jester: () => playerCount >= 9 ? 1 : 0,
      assassin: () => playerCount >= 11 ? 1 : 0,
      survivor: () => playerCount >= 10 ? 1 : 0,
      executioner: () => playerCount >= 10 ? 1 : 0,
    },
    chaos: {
      police: () => 1,
      doctor: () => 1,
      mayor: () => 1,
      vigilante: () => 1,
      spy: () => 1,
      mafia: (p) => Math.max(2, Math.floor(p / 3.5)),
      jester: () => 1,
      assassin: () => 1,
      survivor: () => 1,
      executioner: () => playerCount >= 11 ? 1 : 0,
    },
    custom: {},
  };

  const config = configs[gameMode] || configs.classic;
  const result: Partial<Record<RoleId, number>> = {};

  for (const [roleId, calculator] of Object.entries(config)) {
    const count = calculator(playerCount);
    if (count > 0) {
      result[roleId as RoleId] = count;
    }
  }

  return result;
}

// ============================================
// MANUAL DISTRIBUTION
// ============================================

export function validateManualDistribution(
  selections: RoleSelection[],
  playerCount: number
): DistributionResult {
  const errors: string[] = [];
  const roleCounts: Partial<Record<RoleId, number>> = {};

  for (const selection of selections) {
    if (selection.count > 0) {
      roleCounts[selection.roleId] = selection.count;
    }
  }

  const validation = roleRegistry.validateConfiguration(roleCounts, playerCount);
  if (!validation.valid) {
    errors.push(...validation.errors);
  }

  const assignedTotal = Object.values(roleCounts).reduce((a, b) => a + b, 0);
  if (assignedTotal !== playerCount) {
    errors.push(`Total roles (${assignedTotal}) must equal player count (${playerCount})`);
  }

  const fullRoleCounts: Record<RoleId, number> = {} as Record<RoleId, number>;
  for (const roleId of roleRegistry.getRoleIds()) {
    fullRoleCounts[roleId] = roleCounts[roleId] || 0;
  }

  const factionCounts = roleRegistry.calculateFactionCounts(fullRoleCounts);

  return {
    roleCounts: fullRoleCounts,
    factionCounts,
    assignments: new Map(),
    valid: errors.length === 0,
    errors,
  };
}

// ============================================
// HYBRID DISTRIBUTION
// ============================================

export function calculateHybridDistribution(
  lockedSelections: RoleSelection[],
  playerCount: number,
  gameMode: GameMode,
  settings: RoomSettings
): DistributionResult {
  const errors: string[] = [];
  const roleCounts: Partial<Record<RoleId, number>> = {};

  // Apply locked selections first
  let lockedTotal = 0;
  for (const selection of lockedSelections) {
    if (selection.locked && selection.count > 0) {
      roleCounts[selection.roleId] = selection.count;
      lockedTotal += selection.count;
    }
  }

  // Validate individual locked selections before filling remaining slots
  for (const [roleId, count] of Object.entries(roleCounts)) {
    const role = roleRegistry.getRole(roleId as RoleId);
    if (!role) {
      errors.push(`Unknown role: ${roleId}`);
      continue;
    }
    if ((count || 0) < 0) {
      errors.push(`${role.name}: count cannot be negative`);
    }
    if ((count || 0) > (role.maxCount ?? 99)) {
      errors.push(`${role.name}: maximum count is ${role.maxCount}`);
    }
  }

  if (lockedTotal > playerCount) {
    errors.push('Locked roles exceed player count');
  }

  // Fill remaining slots cleanly without exceeding playerCount
  let remainingPlayers = playerCount - lockedTotal;
  if (remainingPlayers > 0 && errors.length === 0) {
    const lockedSet = new Set(
      lockedSelections.filter((s) => s.locked).map((s) => s.roleId)
    );
    const currentFactions = roleRegistry.calculateFactionCounts(roleCounts);
    if (currentFactions.mafia === 0 && !lockedSet.has('mafia') && remainingPlayers >= 1) {
      const mafiaCount = Math.min(remainingPlayers, Math.max(1, Math.floor(playerCount / 3.5)));
      roleCounts.mafia = mafiaCount;
      remainingPlayers -= mafiaCount;
    }
    if (remainingPlayers > 0) {
      roleCounts.citizen = (roleCounts.citizen || 0) + remainingPlayers;
      remainingPlayers = 0;
    }
  }

  // Final validation
  const finalValidation = roleRegistry.validateConfiguration(roleCounts, playerCount);
  if (!finalValidation.valid) {
    errors.push(...finalValidation.errors);
  }

  const fullRoleCounts: Record<RoleId, number> = {} as Record<RoleId, number>;
  for (const roleId of roleRegistry.getRoleIds()) {
    fullRoleCounts[roleId] = roleCounts[roleId] || 0;
  }

  const factionCounts = roleRegistry.calculateFactionCounts(fullRoleCounts);

  return {
    roleCounts: fullRoleCounts,
    factionCounts,
    assignments: new Map(),
    valid: errors.length === 0,
    errors,
  };
}

// ============================================
// ROLE ASSIGNMENT (RANDOM)
// ============================================

export function assignRolesRandomly(
  roleCounts: Record<RoleId, number>,
  playerIds: string[],
  rng: () => number = Math.random
): Map<string, RoleId> {
  // Create pool of roles
  const rolePool: RoleId[] = [];
  for (const [roleId, count] of Object.entries(roleCounts)) {
    for (let i = 0; i < count; i++) {
      rolePool.push(roleId as RoleId);
    }
  }

  // Shuffle pool using Fisher-Yates
  for (let i = rolePool.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [rolePool[i], rolePool[j]] = [rolePool[j], rolePool[i]];
  }

  // Shuffle players
  const shuffledPlayers = [...playerIds].sort(() => rng() - 0.5);

  // Assign
  const assignments = new Map<string, RoleId>();
  for (let i = 0; i < shuffledPlayers.length && i < rolePool.length; i++) {
    assignments.set(shuffledPlayers[i], rolePool[i]);
  }

  return assignments;
}

// ============================================
// EXECUTIONER TARGET ASSIGNMENT
// ============================================

export function assignExecutionerTarget(
  assignments: Map<string, RoleId>,
  rng: () => number = Math.random
): string | null {
  const executionerEntry = Array.from(assignments.entries()).find(
    ([_, roleId]) => roleId === 'executioner'
  );

  if (!executionerEntry) return null;

  const townPlayers = Array.from(assignments.entries())
    .filter(([_, roleId]) => ROLES[roleId].faction === 'town')
    .map(([playerId]) => playerId);

  if (townPlayers.length === 0) return null;

  const targetIndex = Math.floor(rng() * townPlayers.length);
  return townPlayers[targetIndex];
}

// ============================================
// DISTRIBUTION HELPERS
// ============================================

export function getAvailableRoles(
  currentCounts: Partial<Record<RoleId, number>>,
  playerCount: number,
  gameMode: GameMode
): RoleSelection[] {
  const selections: RoleSelection[] = [];

  for (const role of roleRegistry.getAllRoles()) {
    const currentCount = currentCounts[role.id] || 0;
    const maxCount = role.maxCount ?? 99;
    const minCount = role.id === 'mafia' ? 1 : 0; // At least 1 mafia

    selections.push({
      roleId: role.id,
      count: currentCount,
      locked: false,
    });
  }

  return selections;
}

export function getFactionBalance(
  roleCounts: Record<RoleId, number>
): { town: number; mafia: number; neutral: number; balanced: boolean } {
  const factionCounts = roleRegistry.calculateFactionCounts(roleCounts);
  const total = factionCounts.town + factionCounts.mafia + factionCounts.neutral;

  // Balanced if mafia is roughly 25-33% of total
  const mafiaRatio = factionCounts.mafia / total;
  const balanced = mafiaRatio >= 0.2 && mafiaRatio <= 0.35 && factionCounts.town > factionCounts.mafia;

  return {
    town: factionCounts.town,
    mafia: factionCounts.mafia,
    neutral: factionCounts.neutral,
    balanced,
  };
}

export function getRecommendedRoleCounts(
  playerCount: number,
  gameMode: GameMode
): Partial<Record<RoleId, number>> {
  return getBaseRoleConfig(gameMode, playerCount);
}