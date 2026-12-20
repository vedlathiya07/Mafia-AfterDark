/**
 * Mafia: After Dark - Role Definitions
 * Complete role registry with all 11 roles
 */

import { Role, RoleId, Faction } from '@mafia-after-dark/shared';

// ============================================
// ROLE DEFINITIONS
// ============================================

export const ROLES: Record<RoleId, Role> = {
  // TOWN FACTION
  citizen: {
    id: 'citizen',
    name: 'Citizen',
    faction: 'town',
    objective: 'Eliminate all Mafia and hostile neutral threats through discussion and voting.',
    ability: 'Participate in day discussions and cast votes to eliminate suspicious players.',
    restrictions: 'No night abilities. Relies on observation and deduction.',
    difficulty: 'easy',
    icon: 'account',
    maxCount: 99,
    defaultCount: 0, // Filled automatically
  },

  police: {
    id: 'police',
    name: 'Police',
    faction: 'town',
    objective: 'Investigate players each night to identify Mafia members.',
    ability: 'Each night, investigate one living player. Receive "Mafia" or "Not Mafia" result.',
    restrictions: 'Cannot investigate eliminated players. Cannot investigate self.',
    difficulty: 'medium',
    icon: 'police-badge',
    maxCount: 2,
    defaultCount: 1,
  },

  doctor: {
    id: 'doctor',
    name: 'Doctor',
    faction: 'town',
    objective: 'Protect players from night attacks.',
    ability: 'Each night, protect one living player from death. Can self-protect once per game.',
    restrictions: 'Cannot protect the same target on consecutive nights. Protection blocks eligible attacks.',
    difficulty: 'medium',
    icon: 'stethoscope',
    maxCount: 2,
    defaultCount: 1,
  },

  mayor: {
    id: 'mayor',
    name: 'Mayor',
    faction: 'town',
    objective: 'Lead the Town to victory. Reveal identity to gain voting power.',
    ability: 'Can publicly reveal identity at any time during day. After reveal, vote counts as 2.',
    restrictions: 'Cannot perform actions after elimination. Reveal is permanent and irreversible.',
    difficulty: 'medium',
    icon: 'gavel',
    maxCount: 1,
    defaultCount: 1,
  },

  vigilante: {
    id: 'vigilante',
    name: 'Vigilante',
    faction: 'town',
    objective: 'Eliminate threats independently at night.',
    ability: 'Has 2 bullets. Each night, may choose to shoot one player. Loses ability if kills Town member.',
    restrictions: 'Maximum 2 shots per game. Can skip shooting. Loses remaining shots after killing Town.',
    difficulty: 'hard',
    icon: 'crossbow',
    maxCount: 1,
    defaultCount: 1,
  },

  spy: {
    id: 'spy',
    name: 'Spy',
    faction: 'town',
    objective: 'Gather intelligence on night activities.',
    ability: 'Each night, receives the number of distinct players targeted by hostile actions.',
    restrictions: 'Does not receive attacker identities or exact targets. Only counts distinct targets.',
    difficulty: 'medium',
    icon: 'spy',
    maxCount: 1,
    defaultCount: 1,
  },

  // MAFIA FACTION
  mafia: {
    id: 'mafia',
    name: 'Mafia',
    faction: 'mafia',
    objective: 'Eliminate all Town members. Win when Mafia equal or outnumber remaining players.',
    ability: 'Each night, Mafia collectively choose one target to eliminate. Private Mafia chat at night.',
    restrictions: 'Only one kill per night. Internal vote determines target. Tie = no kill.',
    difficulty: 'medium',
    icon: 'mask',
    maxCount: 4,
    defaultCount: 0, // Calculated based on player count
  },

  // NEUTRAL FACTION
  jester: {
    id: 'jester',
    name: 'Jester',
    faction: 'neutral',
    objective: 'Get yourself eliminated by public vote to win personally.',
    ability: 'No night abilities. Wins by being voted out during day.',
    restrictions: 'Personal victory only. Does not end game immediately. Must be voted out (not night-killed).',
    difficulty: 'hard',
    icon: 'theater',
    maxCount: 1,
    defaultCount: 1,
  },

  assassin: {
    id: 'assassin',
    name: 'Assassin',
    faction: 'neutral',
    objective: 'Be the last player standing (or with compatible neutrals).',
    ability: 'Independent nightly kill. One kill per night.',
    restrictions: 'Maximum 1 Assassin per game. Wins when all opposing factions eliminated.',
    difficulty: 'hard',
    icon: 'crosshairs',
    maxCount: 1,
    defaultCount: 1,
  },

  survivor: {
    id: 'survivor',
    name: 'Survivor',
    faction: 'neutral',
    objective: 'Survive until the game ends.',
    ability: 'Has 2 bulletproof vests. Can use one per night to become immune to death.',
    restrictions: 'Maximum 2 uses per game. Personal victory if alive at game end.',
    difficulty: 'easy',
    icon: 'run',
    maxCount: 2,
    defaultCount: 1,
  },

  executioner: {
    id: 'executioner',
    name: 'Executioner',
    faction: 'neutral',
    objective: 'Get your assigned Town target voted out.',
    ability: 'Assigned a random Town target at game start. Wins personally when target is voted out.',
    restrictions: 'Fails if target dies by other means first. Target is always a Town role.',
    difficulty: 'hard',
    icon: 'target-account',
    maxCount: 1,
    defaultCount: 1,
  },
};

// ============================================
// FACTION CONFIGURATION
// ============================================

export const FACTION_CONFIG: Record<Faction, { label: string; color: string; winPriority: number }> = {
  town: { label: 'Town', color: '#536779', winPriority: 1 },
  mafia: { label: 'Mafia', color: '#54252D', winPriority: 1 },
  neutral: { label: 'Neutral', color: '#8D7757', winPriority: 2 }, // Personal victories
};

// ============================================
// ROLE REGISTRY
// ============================================

export class RoleRegistry {
  private roles: Map<RoleId, Role> = new Map(Object.entries(ROLES) as [RoleId, Role][]);

  getRole(id: RoleId): Role | undefined {
    return this.roles.get(id);
  }

  getAllRoles(): Role[] {
    return Array.from(this.roles.values());
  }

  getRolesByFaction(faction: Faction): Role[] {
    return this.getAllRoles().filter(role => role.faction === faction);
  }

  getTownRoles(): Role[] {
    return this.getRolesByFaction('town');
  }

  getMafiaRoles(): Role[] {
    return this.getRolesByFaction('mafia');
  }

  getNeutralRoles(): Role[] {
    return this.getRolesByFaction('neutral');
  }

  getRoleIds(): RoleId[] {
    return Array.from(this.roles.keys());
  }

  validateRoleCount(roleId: RoleId, count: number): boolean {
    const role = this.getRole(roleId);
    if (!role) return false;
    return count >= 0 && count <= (role.maxCount ?? 99);
  }

  getDefaultCount(roleId: RoleId, playerCount: number, gameMode: string): number {
    const role = this.getRole(roleId);
    if (!role) return 0;

    // Auto-calculate based on player count and game mode
    return this.calculateAutoCount(roleId, playerCount, gameMode);
  }

  private calculateAutoCount(roleId: RoleId, playerCount: number, gameMode: string): number {
    const configs: Record<string, Record<RoleId, (p: number) => number>> = {
      classic: {
        citizen: (p) => Math.max(0, p - 7),
        police: (p) => p >= 7 ? 1 : 0,
        doctor: (p) => p >= 7 ? 1 : 0,
        mayor: (p) => p >= 9 ? 1 : 0,
        vigilante: (p) => p >= 10 ? 1 : 0,
        spy: (p) => p >= 11 ? 1 : 0,
        mafia: (p) => Math.floor(p / 3.5),
        jester: (p) => p >= 8 ? 1 : 0,
        assassin: (p) => p >= 10 ? 1 : 0,
        survivor: (p) => p >= 9 ? 1 : 0,
        executioner: (p) => p >= 9 ? 1 : 0,
      },
      quick: {
        citizen: (p) => Math.max(0, p - 4),
        police: (p) => 1,
        doctor: (p) => 1,
        mayor: (p) => 0,
        vigilante: (p) => 0,
        spy: (p) => 0,
        mafia: (p) => Math.max(1, Math.floor(p / 4)),
        jester: (p) => p >= 6 ? 1 : 0,
        assassin: (p) => 0,
        survivor: (p) => 0,
        executioner: (p) => 0,
      },
      advanced: {
        citizen: (p) => Math.max(0, p - 8),
        police: (p) => p >= 8 ? 1 : 0,
        doctor: (p) => p >= 8 ? 1 : 0,
        mayor: (p) => p >= 10 ? 1 : 0,
        vigilante: (p) => p >= 11 ? 1 : 0,
        spy: (p) => p >= 12 ? 1 : 0,
        mafia: (p) => Math.floor(p / 3),
        jester: (p) => p >= 9 ? 1 : 0,
        assassin: (p) => p >= 11 ? 1 : 0,
        survivor: (p) => p >= 10 ? 1 : 0,
        executioner: (p) => p >= 10 ? 1 : 0,
      },
    };

    const config = configs[gameMode] || configs.classic;
    const calculator = config[roleId];
    if (!calculator) return 0;

    return Math.min(calculator(playerCount), this.getRole(roleId)?.maxCount ?? 99);
  }

  calculateFactionCounts(roleCounts: Partial<Record<RoleId, number>>): Record<Faction, number> {
    const counts: Record<Faction, number> = { town: 0, mafia: 0, neutral: 0 };

    for (const [roleId, count] of Object.entries(roleCounts)) {
      const role = this.getRole(roleId as RoleId);
      if (role && count) {
        counts[role.faction] += count;
      }
    }

    return counts;
  }

  validateConfiguration(roleCounts: Partial<Record<RoleId, number>>, playerCount: number): { valid: boolean; errors: string[] } {
    const errors: string[] = [];
    let totalRoles = 0;

    for (const [roleId, count] of Object.entries(roleCounts)) {
      const role = this.getRole(roleId as RoleId);
      if (!role) {
        errors.push(`Unknown role: ${roleId}`);
        continue;
      }

      if (count < 0) {
        errors.push(`${role.name}: count cannot be negative`);
      }

      if (count > (role.maxCount ?? 99)) {
        errors.push(`${role.name}: maximum count is ${role.maxCount}`);
      }

      totalRoles += count;
    }

    if (totalRoles !== playerCount) {
      errors.push(`Total roles (${totalRoles}) must equal player count (${playerCount})`);
    }

    // Check for immediate win conditions
    const factionCounts = this.calculateFactionCounts(roleCounts);
    if (factionCounts.mafia === 0 && factionCounts.town > 0) {
      errors.push('At least one Mafia role required');
    }

    if (factionCounts.town === 0 && factionCounts.mafia > 0) {
      errors.push('At least one Town role required');
    }

    // Check for overpowered configurations
    if (factionCounts.mafia >= factionCounts.town && playerCount > 4) {
      errors.push('Mafia cannot equal or exceed Town at game start');
    }

    // Validate Executioner target feasibility
    if ((roleCounts.executioner || 0) > 0 && factionCounts.town === 0) {
      errors.push('Executioner requires at least one Town player as a target');
    }

    return { valid: errors.length === 0, errors };
  }
}

// Singleton instance
export const roleRegistry = new RoleRegistry();