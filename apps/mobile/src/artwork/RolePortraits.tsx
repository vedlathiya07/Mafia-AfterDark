/**
 * Mafia: After Dark - Original Noir Role Portraits
 * Cohesive editorial chiaroscuro vector portraits for all 11 finalized roles.
 * Consistent framing, side-rim lighting, and noir palette (#0D0E11, #C4A36A, #E8E2D7, #54252D, #536779, #8D7757).
 */

import React from 'react';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Circle,
  Path,
  Polygon,
  Line,
  G,
} from 'react-native-svg';
import { RoleId } from '@mafia-after-dark/shared';
import { Colors } from '../theme';

interface RolePortraitProps {
  roleId: RoleId;
  size?: number;
  showFrame?: boolean;
}

const FACTION_GLOW: Record<RoleId, string> = {
  citizen: Colors.steelBlueLight,
  police: Colors.steelBlueLight,
  doctor: Colors.steelBlueLight,
  mayor: Colors.antiqueGold,
  vigilante: Colors.steelBlueLight,
  spy: Colors.steelBlueLight,
  mafia: Colors.deepWineGlow,
  jester: Colors.mutedBronzeGlow,
  assassin: Colors.deepWineGlow,
  survivor: Colors.mutedBronzeGlow,
  executioner: Colors.mutedBronzeGlow,
};

function renderSilhouette(roleId: RoleId, accent: string): React.ReactElement {
  switch (roleId) {
    case 'mafia':
      // Fedora, upturned trench collar, cigarette ember
      return (
        <G>
          {/* Trenchcoat shoulders */}
          <Path d="M18 116 C22 86, 42 78, 60 78 C78 78, 98 86, 102 116 Z" fill="#181920" stroke={accent} strokeWidth={1.2} />
          {/* Upturned collar */}
          <Polygon points="44,82 54,68 60,84" fill="#202127" stroke={accent} strokeWidth={0.8} />
          <Polygon points="76,82 66,68 60,84" fill="#202127" stroke={accent} strokeWidth={0.8} />
          {/* Head */}
          <Circle cx="60" cy="54" r="15" fill="#14151A" />
          {/* Fedora */}
          <Path d="M32 48 Q60 40 88 48 L84 51 Q60 45 36 51 Z" fill="#0D0E11" stroke={Colors.antiqueGold} strokeWidth={1} />
          <Path d="M44 45 L48 31 Q60 28 72 31 L76 45 Z" fill="#14151A" stroke={accent} strokeWidth={0.9} />
          {/* Cigarette ember */}
          <Line x1="65" y1="62" x2="77" y2="65" stroke={Colors.ivoryDim} strokeWidth={1.5} />
          <Circle cx="78" cy="65" r="2" fill={Colors.deepWineGlow} />
        </G>
      );
    case 'police':
      // Peaked cap, badge, sharp jawline
      return (
        <G>
          <Path d="M18 116 C22 86, 42 78, 60 78 C78 78, 98 86, 102 116 Z" fill="#1A2029" stroke={accent} strokeWidth={1.2} />
          <Circle cx="60" cy="56" r="14" fill="#14151A" stroke={accent} strokeWidth={0.8} />
          {/* Peaked cap */}
          <Path d="M40 44 L44 30 Q60 25 76 30 L80 44 Z" fill="#18202B" stroke={Colors.antiqueGold} strokeWidth={1} />
          <Path d="M38 44 Q60 48 82 44 L78 49 Q60 51 42 49 Z" fill="#0D0E11" />
          {/* Badge */}
          <Polygon points="60,34 62,38 66,38 63,40 64,44 60,42 56,44 57,40 54,38 58,38" fill={Colors.antiqueGold} />
          <Polygon points="44,90 47,94 44,98 41,94" fill={Colors.antiqueGold} />
        </G>
      );
    case 'doctor':
      // Long coat, stethoscope, spectacles
      return (
        <G>
          <Path d="M18 116 C22 84, 42 78, 60 78 C78 78, 98 84, 102 116 Z" fill="#1C1F26" stroke={accent} strokeWidth={1.2} />
          <Circle cx="60" cy="53" r="14" fill="#14151A" stroke={accent} strokeWidth={0.8} />
          {/* Spectacles */}
          <Circle cx="54" cy="53" r="4" fill="none" stroke={Colors.champagne} strokeWidth={1.1} />
          <Circle cx="66" cy="53" r="4" fill="none" stroke={Colors.champagne} strokeWidth={1.1} />
          <Line x1="58" y1="53" x2="62" y2="53" stroke={Colors.champagne} strokeWidth={1.1} />
          {/* Stethoscope */}
          <Path d="M46 78 C46 96, 74 96, 74 78" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.6} />
          <Circle cx="60" cy="96" r="3.5" fill={Colors.antiqueGold} />
        </G>
      );
    case 'mayor':
      // Tailored suit, monocle, pocket square
      return (
        <G>
          <Path d="M16 116 C20 84, 40 76, 60 76 C80 76, 100 84, 104 116 Z" fill="#1A1920" stroke={Colors.antiqueGold} strokeWidth={1.3} />
          {/* Lapels & tie */}
          <Polygon points="50,76 60,98 70,76" fill="#0D0E11" />
          <Polygon points="58,80 62,80 61,108 59,108" fill={Colors.antiqueGold} />
          <Circle cx="60" cy="53" r="14.5" fill="#14151A" stroke={Colors.champagne} strokeWidth={0.9} />
          {/* Top-hat silhouette */}
          <Rect x="44" y="23" width="32" height="17" rx="2" fill="#14151A" stroke={Colors.antiqueGold} strokeWidth={1} />
          <Line x1="36" y1="40" x2="84" y2="40" stroke={Colors.antiqueGold} strokeWidth={2} />
          {/* Monocle */}
          <Circle cx="66" cy="53" r="4.5" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.2} />
        </G>
      );
    case 'vigilante':
      // Hooded coat, brimmed shadow, twin crosshairs
      return (
        <G>
          <Path d="M18 116 C24 84, 40 76, 60 76 C80 76, 96 84, 102 116 Z" fill="#161820" stroke={accent} strokeWidth={1.2} />
          <Path d="M40 62 C38 38, 48 26, 60 26 C72 26, 82 38, 80 62 Z" fill="#111218" stroke={accent} strokeWidth={1} />
          <Circle cx="60" cy="54" r="11" fill="#0D0E11" />
          {/* Subtle glint */}
          <Line x1="51" y1="53" x2="57" y2="53" stroke={Colors.ivory} strokeWidth={1.4} />
          <Line x1="63" y1="53" x2="69" y2="53" stroke={Colors.ivory} strokeWidth={1.4} />
        </G>
      );
    case 'spy':
      // High collar, half-shadowed face, earpiece wire
      return (
        <G>
          <Path d="M18 116 C22 86, 40 78, 60 78 C80 78, 98 86, 102 116 Z" fill="#151821" stroke={accent} strokeWidth={1.1} />
          <Circle cx="60" cy="53" r="14" fill="#14151A" stroke={accent} strokeWidth={0.8} />
          {/* Half-mask / visor */}
          <Path d="M46 50 L74 50 L72 57 L48 57 Z" fill="#0D0E11" stroke={Colors.steelBlueLight} strokeWidth={1} />
          <Line x1="74" y1="54" x2="77" y2="78" stroke={Colors.antiqueGold} strokeWidth={1} strokeDasharray="2 2" />
        </G>
      );
    case 'jester':
      // Asymmetric collar, theatrical half-mask
      return (
        <G>
          <Path d="M18 116 C22 84, 42 78, 60 78 C78 78, 98 84, 102 116 Z" fill="#201C18" stroke={accent} strokeWidth={1.2} />
          <Polygon points="40,78 48,88 56,78 60,90 64,78 72,88 80,78" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.2} />
          <Circle cx="60" cy="53" r="14" fill="#14151A" stroke={accent} strokeWidth={0.9} />
          {/* Two-point cap */}
          <Path d="M45 45 L36 28 L55 38 L60 25 L65 38 L84 28 L75 45 Z" fill="#281F1A" stroke={Colors.antiqueGold} strokeWidth={1} />
        </G>
      );
    case 'assassin':
      // Dark cloak, crimson-wine blade glint
      return (
        <G>
          <Path d="M14 116 C20 80, 38 72, 60 72 C82 72, 100 80, 106 116 Z" fill="#181115" stroke={Colors.deepWineGlow} strokeWidth={1.2} />
          <Path d="M42 66 C40 36, 48 24, 60 24 C72 24, 80 36, 78 66 Z" fill="#120D10" stroke={Colors.deepWineLight} strokeWidth={1} />
          {/* Blade diagonal */}
          <Line x1="78" y1="36" x2="46" y2="104" stroke={Colors.champagne} strokeWidth={1.6} />
        </G>
      );
    case 'survivor':
      // Weathered scarf, lantern glow
      return (
        <G>
          <Path d="M18 116 C22 86, 42 78, 60 78 C78 78, 98 86, 102 116 Z" fill="#1D1B18" stroke={accent} strokeWidth={1.2} />
          <Path d="M42 74 Q60 86 78 74 L76 85 Q60 95 44 85 Z" fill="#2A241E" stroke={Colors.mutedBronzeGlow} strokeWidth={0.9} />
          <Circle cx="60" cy="53" r="14" fill="#14151A" stroke={accent} strokeWidth={0.9} />
          <Circle cx="86" cy="92" r="6" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.2} />
          <Circle cx="86" cy="92" r="2.5" fill={Colors.antiqueGold} />
        </G>
      );
    case 'executioner':
      // Heavy hood, gavel/scales motif
      return (
        <G>
          <Path d="M16 116 C20 84, 40 76, 60 76 C80 76, 100 84, 104 116 Z" fill="#1A1715" stroke={accent} strokeWidth={1.2} />
          <Path d="M43 68 L47 30 Q60 24 73 30 L77 68 Z" fill="#141210" stroke={Colors.mutedBronzeGlow} strokeWidth={1} />
          <Line x1="51" y1="48" x2="69" y2="48" stroke={Colors.champagne} strokeWidth={1.5} />
        </G>
      );
    case 'citizen':
    default:
      // Classic tailored overcoat, understated dignity
      return (
        <G>
          <Path d="M18 116 C22 86, 42 78, 60 78 C78 78, 98 86, 102 116 Z" fill="#1A1C22" stroke={accent} strokeWidth={1.1} />
          <Polygon points="52,78 60,96 68,78" fill="#121318" stroke={Colors.ivoryDim} strokeWidth={0.7} />
          <Circle cx="60" cy="53" r="14" fill="#14151A" stroke={accent} strokeWidth={0.9} />
        </G>
      );
  }
}

export function RolePortrait({
  roleId,
  size = 120,
  showFrame = true,
}: RolePortraitProps): React.ReactElement {
  const accent = FACTION_GLOW[roleId] || Colors.antiqueGold;

  return (
    <Svg width={size} height={size} viewBox="0 0 120 120">
      <Defs>
        <RadialGradient id={`bg_${roleId}`} cx="50%" cy="38%" r="65%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.28" />
          <Stop offset="65%" stopColor="#14151A" stopOpacity="0.95" />
          <Stop offset="100%" stopColor="#0D0E11" stopOpacity="1" />
        </RadialGradient>
        <LinearGradient id={`rim_${roleId}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={Colors.champagne} stopOpacity="0.55" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0.25" />
        </LinearGradient>
      </Defs>

      <Rect x="2" y="2" width="116" height="116" rx="10" fill={`url(#bg_${roleId})`} />

      {/* Subtle architectural noir light beam */}
      <Polygon points="20,2 68,2 96,118 48,118" fill={Colors.ivory} fillOpacity="0.03" />

      {renderSilhouette(roleId, accent)}

      {showFrame && (
        <Rect
          x="2"
          y="2"
          width="116"
          height="116"
          rx="10"
          fill="none"
          stroke={`url(#rim_${roleId})`}
          strokeWidth={1.25}
        />
      )}
    </Svg>
  );
}

export default RolePortrait;
