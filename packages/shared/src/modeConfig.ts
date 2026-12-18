/**
 * Mafia: After Dark - Authoritative Mode Configuration Registry
 * Shared between mobile client UI and multiplayer backend validation.
 */

import { GameMode, RoleId } from './types.js';

export interface ModeConfig {
  id: GameMode;
  label: string;
  tagline: string;
  description: string;
  minPlayers: number;
  maxPlayers: number;
  defaultPlayers: number;
  defaultDurations: {
    night: number;
    discussion: number;
    voting: number;
    revote: number;
  };
  distributionRule: 'auto' | 'hybrid' | 'manual';
  supportedRoles: RoleId[];
  allowRandomEvents: boolean;
  allowSecretMissions: boolean;
}

const ALL_ROLES: RoleId[] = [
  'citizen',
  'police',
  'doctor',
  'mayor',
  'vigilante',
  'spy',
  'mafia',
  'jester',
  'assassin',
  'survivor',
  'executioner',
];

export const MODE_CONFIG_REGISTRY: Record<GameMode, ModeConfig> = {
  classic: {
    id: 'classic',
    label: 'Classic Mafia',
    tagline: 'Balanced Deduction',
    description: 'Balanced standard game with core Town, Mafia & Neutral roles.',
    minPlayers: 5,
    maxPlayers: 16,
    defaultPlayers: 7,
    defaultDurations: { night: 60, discussion: 120, voting: 60, revote: 30 },
    distributionRule: 'auto',
    supportedRoles: ['citizen', 'police', 'doctor', 'mayor', 'mafia', 'jester'],
    allowRandomEvents: true,
    allowSecretMissions: true,
  },
  quick: {
    id: 'quick',
    label: 'Quick Match',
    tagline: 'Rapid Session',
    description: 'Fast-paced 5–7 player session with shorter night and discussion timers.',
    minPlayers: 5,
    maxPlayers: 7,
    defaultPlayers: 5,
    defaultDurations: { night: 30, discussion: 60, voting: 30, revote: 20 },
    distributionRule: 'auto',
    supportedRoles: ['citizen', 'police', 'doctor', 'mafia'],
    allowRandomEvents: true,
    allowSecretMissions: false,
  },
  mystery: {
    id: 'mystery',
    label: 'Mystery Mode',
    tagline: 'Uncharted Roster',
    description: 'Hidden role composition until elimination reveals; every round surprises.',
    minPlayers: 7,
    maxPlayers: 12,
    defaultPlayers: 8,
    defaultDurations: { night: 60, discussion: 120, voting: 60, revote: 30 },
    distributionRule: 'auto',
    supportedRoles: ALL_ROLES,
    allowRandomEvents: true,
    allowSecretMissions: true,
  },
  advanced: {
    id: 'advanced',
    label: 'Advanced Mode',
    tagline: 'Full 11-Role Pool',
    description: 'Full role pool with Vigilante, Spy, Mayor, Assassin, Survivor & Executioner.',
    minPlayers: 9,
    maxPlayers: 15,
    defaultPlayers: 10,
    defaultDurations: { night: 60, discussion: 150, voting: 60, revote: 30 },
    distributionRule: 'auto',
    supportedRoles: ALL_ROLES,
    allowRandomEvents: true,
    allowSecretMissions: true,
  },
  chaos: {
    id: 'chaos',
    label: 'Chaos Mode',
    tagline: 'High Variance',
    description: 'Maximum special roles, unpredictable nights, and volatile alliances.',
    minPlayers: 10,
    maxPlayers: 16,
    defaultPlayers: 10,
    defaultDurations: { night: 60, discussion: 120, voting: 60, revote: 30 },
    distributionRule: 'auto',
    supportedRoles: ALL_ROLES,
    allowRandomEvents: true,
    allowSecretMissions: true,
  },
  custom: {
    id: 'custom',
    label: 'Custom Mode',
    tagline: 'Host Handcrafted',
    description: 'Configure exact role counts and rules in the lobby.',
    minPlayers: 5,
    maxPlayers: 16,
    defaultPlayers: 7,
    defaultDurations: { night: 60, discussion: 120, voting: 60, revote: 30 },
    distributionRule: 'manual',
    supportedRoles: ALL_ROLES,
    allowRandomEvents: true,
    allowSecretMissions: true,
  },
};

export function getModeConfig(mode: GameMode): ModeConfig {
  return MODE_CONFIG_REGISTRY[mode] ?? MODE_CONFIG_REGISTRY.classic;
}

export function clampPlayerCountForMode(mode: GameMode, count: number): number {
  const cfg = getModeConfig(mode);
  return Math.max(cfg.minPlayers, Math.min(cfg.maxPlayers, count));
}

export function validateModePlayerCount(
  mode: GameMode,
  count: number
): { valid: boolean; error?: string } {
  const cfg = getModeConfig(mode);
  if (!Number.isInteger(count) || count < cfg.minPlayers || count > cfg.maxPlayers) {
    return {
      valid: false,
      error: `${cfg.label} requires between ${cfg.minPlayers} and ${cfg.maxPlayers} players`,
    };
  }
  return { valid: true };
}
