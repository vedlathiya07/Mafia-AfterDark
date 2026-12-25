import { Faction, RoleId } from '@mafia-after-dark/shared';
import { roleRegistry } from '@mafia-after-dark/game-engine';
import { Theme } from '../theme';

export function getFactionColor(faction: Faction | string): string {
  switch (faction) {
    case 'mafia':
      return Theme.semanticColors.faction.mafia.primary;
    case 'neutral':
      return Theme.semanticColors.faction.neutral.primary;
    case 'town':
    default:
      return Theme.semanticColors.faction.town.primary;
  }
}

export function getRoleData(roleId: RoleId): {
  id: string;
  name: string;
  faction: Faction;
  objective: string;
  ability: string;
  restrictions?: string;
  difficulty: 'easy' | 'medium' | 'hard';
  icon: string;
} {
  const role = roleRegistry.getRole(roleId);
  if (!role) {
    return {
      id: roleId,
      name: 'Unknown',
      faction: 'town',
      objective: 'Unknown',
      ability: 'Unknown',
      difficulty: 'medium',
      icon: 'help-circle',
    };
  }
  return {
    id: role.id,
    name: role.name,
    faction: role.faction,
    objective: role.objective,
    ability: role.ability,
    restrictions: role.restrictions,
    difficulty: role.difficulty,
    icon: role.icon,
  };
}
