/**
 * Regression Tests: 9/1 Role Allocation Defect, Automatic/Manual/Hybrid Distribution
 */

import { roleRegistry, ROLES } from '../roles.js';
import {
  calculateAutomaticDistribution,
  calculateHybridDistribution,
  validateManualDistribution,
} from '../distribution.js';
import { GameMode, RoleId, RoomSettings } from '@mafia-after-dark/shared';

const BASE_SETTINGS: RoomSettings = {
  gameMode: 'classic',
  playerCount: 8,
  maxPlayers: 8,
  nightDuration: 60,
  discussionDuration: 120,
  votingDuration: 60,
  revoteDuration: 30,
  roleReveal: 'faction',
  spectatorLevel: 'limited',
  voicePermissions: {
    lobby: 'public',
    roleReveal: 'restricted',
    night: 'mafia-only',
    morning: 'moderator',
    discussion: 'living-public',
    voting: 'configured',
    spectator: 'separate',
    results: 'public',
  },
  customRoles: {},
  randomEvents: false,
  secretMissions: false,
};

describe('Role Distribution Regression (9/1 Bug Prevention)', () => {
  it('never returns 9 special roles and 0 mafia when playerCount is 1', () => {
    const counts: Partial<Record<RoleId, number>> = {};
    for (const role of Object.values(ROLES)) {
      const c = roleRegistry.getDefaultCount(role.id, 1, 'classic');
      if (c > 0) counts[role.id] = c;
    }
    const total = Object.values(counts).reduce((a, b) => a + (b || 0), 0);
    expect(total).toBeLessThanOrEqual(1);
  });

  it('produces valid automatic distributions with Mafia + Town across each mode valid player range', () => {
    const modeRanges: Array<{ mode: GameMode; counts: number[] }> = [
      { mode: 'classic', counts: [5, 7, 8, 10, 12, 16] },
      { mode: 'quick', counts: [5, 6, 7] },
      { mode: 'mystery', counts: [7, 8, 10, 12] },
      { mode: 'advanced', counts: [9, 10, 12, 15] },
      { mode: 'chaos', counts: [10, 12, 16] },
    ];
    for (const { mode, counts } of modeRanges) {
      for (const playerCount of counts) {
        const result = calculateAutomaticDistribution(playerCount, mode, {
          ...BASE_SETTINGS,
          gameMode: mode,
          playerCount,
          maxPlayers: playerCount,
        });
        expect(result.errors).toEqual([]);
        expect(result.valid).toBe(true);
        expect(result.factionCounts.mafia).toBeGreaterThanOrEqual(1);
        expect(result.factionCounts.town).toBeGreaterThan(result.factionCounts.mafia);
        const total = Object.values(result.roleCounts).reduce((a, b) => a + b, 0);
        expect(total).toBe(playerCount);
      }
    }
  });

  it('preserves locked roles in hybrid distribution and fills remaining slots with Citizens', () => {
    const res = calculateHybridDistribution(
      [
        { roleId: 'police', count: 1, locked: true },
        { roleId: 'mafia', count: 2, locked: true },
      ],
      8,
      'classic',
      BASE_SETTINGS
    );
    expect(res.valid).toBe(true);
    expect(res.roleCounts.police).toBe(1);
    expect(res.roleCounts.mafia).toBe(2);
    const total = Object.values(res.roleCounts).reduce((a, b) => a + b, 0);
    expect(total).toBe(8);
  });

  it('rejects Executioner when no Town players exist in manual mode', () => {
    const res = validateManualDistribution(
      [
        { roleId: 'mafia', count: 2, locked: true },
        { roleId: 'executioner', count: 1, locked: true },
        { roleId: 'survivor', count: 2, locked: true },
      ],
      5
    );
    expect(res.valid).toBe(false);
    expect(res.errors.some((e) => /Town|Executioner/i.test(e))).toBe(true);
  });
});
