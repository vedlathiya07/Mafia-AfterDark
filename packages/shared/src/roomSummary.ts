/**
 * Mafia: After Dark - Authoritative Room Lobby Summary
 * Canonical single-source-of-truth calculations for seated players,
 * connected players, open seats, and match-start eligibility.
 */

import { RoomSettings, RoomState, RoleId, RoomLobbySummary } from './types.js';
import { getModeConfig } from './modeConfig.js';

export interface RoomParticipantLike {
  id: string;
  isHost: boolean;
  isReady: boolean;
  isConnected?: boolean;
  connected?: boolean;
}

export function computeRoomLobbySummary(params: {
  revision?: number;
  state: RoomState;
  settings: RoomSettings;
  participants: RoomParticipantLike[];
  spectatorCount?: number;
}): RoomLobbySummary {
  const {
    revision = 1,
    state,
    settings,
    participants,
    spectatorCount = 0,
  } = params;

  const modeCfg = getModeConfig(settings.gameMode);
  const minPlayers = modeCfg.minPlayers;
  const maxPlayers = settings.maxPlayers;
  const targetPlayers = settings.playerCount || maxPlayers;

  const seatedPlayerCount = participants.length;
  const connectedParticipants = participants.filter(
    (p) => p.isConnected !== false && p.connected !== false
  );
  const connectedPlayerCount = connectedParticipants.length;
  const eligiblePlayerCount = connectedPlayerCount;
  const readyPlayerCount = connectedParticipants.filter(
    (p) => p.isHost || p.isReady
  ).length;
  const openSeatCount = Math.max(0, maxPlayers - seatedPlayerCount);

  const startBlockers: string[] = [];

  if (state !== 'lobby') {
    startBlockers.push('Match already in progress');
  }

  const disconnectedCount = seatedPlayerCount - connectedPlayerCount;
  if (disconnectedCount > 0) {
    startBlockers.push(
      disconnectedCount === 1
        ? '1 player is reconnecting'
        : `${disconnectedCount} players are reconnecting`
    );
  }

  if (eligiblePlayerCount < minPlayers) {
    const needed = minPlayers - eligiblePlayerCount;
    startBlockers.push(
      `Waiting for ${needed} more ${needed === 1 ? 'player' : 'players'}`
    );
  }

  const unreadyCount = eligiblePlayerCount - readyPlayerCount;
  if (unreadyCount > 0) {
    startBlockers.push(
      `Waiting for ${unreadyCount} ${unreadyCount === 1 ? 'player' : 'players'} to get ready`
    );
  }

  // Validate role distribution against actual eligible players (never maxPlayers)
  const method =
    settings.distributionMethod ||
    (settings.gameMode === 'custom' ? 'manual' : 'automatic');

  if (eligiblePlayerCount >= minPlayers && method !== 'automatic') {
    const entries = Object.entries(
      (settings.customRoles || {}) as Partial<Record<RoleId, number>>
    ).filter(([, count]) => typeof count === 'number' && count > 0);

    const configuredTotal = entries.reduce((sum, [, count]) => sum + (count || 0), 0);

    if (method === 'manual') {
      if (configuredTotal !== eligiblePlayerCount) {
        startBlockers.push(
          `Configured ${configuredTotal} roles for ${eligiblePlayerCount} players`
        );
      } else {
        const mafiaCount = entries
          .filter(([id]) => id === 'mafia')
          .reduce((sum, [, c]) => sum + (c || 0), 0);
        if (mafiaCount === 0) {
          startBlockers.push('Configure at least one Mafia role');
        }
      }
    } else if (method === 'hybrid') {
      if (configuredTotal > eligiblePlayerCount) {
        startBlockers.push(
          `Fixed roles (${configuredTotal}) exceed ${eligiblePlayerCount} players`
        );
      }
    }
  }

  return {
    revision,
    minPlayers,
    maxPlayers,
    targetPlayers,
    seatedPlayerCount,
    connectedPlayerCount,
    readyPlayerCount,
    eligiblePlayerCount,
    spectatorCount,
    openSeatCount,
    canStart: startBlockers.length === 0,
    startBlockers,
  };
}
