/**
 * Mafia: After Dark - Original Noir Role Portraits
 * Cohesive vintage noir poster vector illustrations for all 11 roles.
 * Dramatic lighting, strong silhouettes, antique brass detailing, and distinct scenes.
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
  Ellipse,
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

function renderSceneAndSilhouette(roleId: RoleId, accent: string): React.ReactElement {
  switch (roleId) {
    case 'citizen':
      // Civilian walking beneath a warm streetlamp
      return (
        <G>
          {/* Streetlamp post & warm cone */}
          <Line x1="88" y1="22" x2="88" y2="112" stroke="#2D313B" strokeWidth="2.5" />
          <Path d="M88 22 Q78 16 70 24" fill="none" stroke={Colors.antiqueGold} strokeWidth="1.5" />
          <Polygon points="66,26 74,26 98,116 44,116" fill={Colors.champagne} fillOpacity="0.12" />
          <Circle cx="70" cy="26" r="3.5" fill={Colors.champagne} />
          {/* Walking coat silhouette */}
          <Path d="M30 116 C33 88, 44 78, 56 78 C68 78, 76 88, 80 116 Z" fill="#181C24" stroke={accent} strokeWidth={1.2} />
          <Polygon points="49,78 56,96 63,78" fill="#101218" stroke={Colors.ivoryDim} strokeWidth={0.7} />
          <Circle cx="56" cy="56" r="12.5" fill="#14161D" stroke={accent} strokeWidth={1} />
          {/* Hat brim */}
          <Path d="M40 49 Q56 44 72 49" fill="none" stroke={Colors.antiqueGold} strokeWidth="1.4" />
        </G>
      );

    case 'police':
      // Detective with an investigation dossier & badge
      return (
        <G>
          <Path d="M18 116 C22 86, 42 78, 60 78 C78 78, 98 86, 102 116 Z" fill="#19212C" stroke={accent} strokeWidth={1.2} />
          <Circle cx="58" cy="52" r="13.5" fill="#14161C" stroke={accent} strokeWidth={0.9} />
          {/* Detective peaked cap */}
          <Path d="M38 42 L43 28 Q58 23 73 28 L78 42 Z" fill="#1B2533" stroke={Colors.antiqueGold} strokeWidth={1.1} />
          <Path d="M35 42 Q58 46 81 42 L77 47 Q58 49 39 47 Z" fill="#0B0D11" />
          <Polygon points="58,31 60,35 64,35 61,37 62,41 58,39 54,41 55,37 52,35 56,35" fill={Colors.antiqueGold} />
          {/* Investigation dossier held in foreground */}
          <Rect x="62" y="76" width="32" height="36" rx="2" fill="#2A221B" stroke={Colors.antiqueGold} strokeWidth={1.1} />
          <Line x1="68" y1="86" x2="88" y2="86" stroke={Colors.champagne} strokeWidth={1.2} />
          <Line x1="68" y1="93" x2="85" y2="93" stroke={Colors.ivoryDim} strokeWidth={0.9} />
          <Circle cx="78" cy="103" r="4" fill="none" stroke={Colors.deepWineGlow} strokeWidth={1.1} />
        </G>
      );

    case 'doctor':
      // Physician silhouette with spectacles, stethoscope & medical bag
      return (
        <G>
          <Path d="M16 116 C20 84, 38 78, 56 78 C74 78, 90 84, 94 116 Z" fill="#1B2028" stroke={accent} strokeWidth={1.2} />
          <Circle cx="56" cy="52" r="13.5" fill="#14151A" stroke={accent} strokeWidth={0.9} />
          {/* Spectacles */}
          <Circle cx="50" cy="52" r="4" fill="none" stroke={Colors.champagne} strokeWidth={1.2} />
          <Circle cx="62" cy="52" r="4" fill="none" stroke={Colors.champagne} strokeWidth={1.2} />
          <Line x1="54" y1="52" x2="58" y2="52" stroke={Colors.champagne} strokeWidth={1.2} />
          {/* Stethoscope */}
          <Path d="M42 78 C42 96, 70 96, 70 78" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.6} />
          <Circle cx="56" cy="95" r="3.5" fill={Colors.antiqueGold} />
          {/* Medical bag */}
          <Rect x="72" y="86" width="32" height="24" rx="3" fill="#211818" stroke={Colors.antiqueGold} strokeWidth={1.1} />
          <Path d="M82 86 L82 81 L94 81 L94 86" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.2} />
          <Line x1="88" y1="93" x2="88" y2="103" stroke={Colors.champagne} strokeWidth={1.6} />
          <Line x1="83" y1="98" x2="93" y2="98" stroke={Colors.champagne} strokeWidth={1.6} />
        </G>
      );

    case 'mayor':
      // Formal figure in a city office with arched window
      return (
        <G>
          {/* Office arched window */}
          <Path d="M22 88 L22 34 Q60 12 98 34 L98 88 Z" fill="#131722" stroke={Colors.antiqueGold} strokeOpacity="0.45" strokeWidth={1} />
          <Line x1="60" y1="22" x2="60" y2="88" stroke={Colors.antiqueGold} strokeOpacity="0.25" strokeWidth={1} />
          {/* Tailored suit & brass tie */}
          <Path d="M18 116 C22 84, 40 76, 60 76 C80 76, 98 84, 102 116 Z" fill="#1B1920" stroke={Colors.antiqueGold} strokeWidth={1.3} />
          <Polygon points="50,76 60,98 70,76" fill="#0D0E11" />
          <Polygon points="58,80 62,80 61,108 59,108" fill={Colors.antiqueGold} />
          <Circle cx="60" cy="52" r="14" fill="#14151A" stroke={Colors.champagne} strokeWidth={1} />
          {/* Top-hat & monocle */}
          <Rect x="45" y="22" width="30" height="16" rx="2" fill="#14151A" stroke={Colors.antiqueGold} strokeWidth={1} />
          <Line x1="37" y1="38" x2="83" y2="38" stroke={Colors.antiqueGold} strokeWidth={2} />
          <Circle cx="66" cy="52" r="4.2" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.2} />
        </G>
      );

    case 'vigilante':
      // Lone figure overlooking the city skyline
      return (
        <G>
          {/* Distant skyline below */}
          <Path d="M6 116 L6 94 L20 94 L20 82 L36 82 L36 102 L84 102 L84 86 L102 86 L102 96 L114 96 L114 116 Z" fill="#12151E" />
          <Rect x="24" y="88" width="3" height="4" fill={Colors.antiqueGold} fillOpacity="0.6" />
          <Rect x="90" y="92" width="3" height="4" fill={Colors.antiqueGold} fillOpacity="0.6" />
          {/* Hooded coat on ledge */}
          <Path d="M22 116 C28 84, 42 74, 60 74 C78 74, 92 84, 98 116 Z" fill="#151822" stroke={accent} strokeWidth={1.2} />
          <Path d="M41 62 C39 38, 48 26, 60 26 C72 26, 81 38, 79 62 Z" fill="#101218" stroke={accent} strokeWidth={1} />
          <Circle cx="60" cy="53" r="10.5" fill="#0B0D11" />
          <Line x1="52" y1="52" x2="57" y2="52" stroke={Colors.ivory} strokeWidth={1.5} />
          <Line x1="63" y1="52" x2="68" y2="52" stroke={Colors.ivory} strokeWidth={1.5} />
        </G>
      );

    case 'spy':
      // Observer behind illuminated venetian window blinds
      return (
        <G>
          {/* Illuminated window blinds */}
          <Rect x="16" y="18" width="88" height="84" rx="3" fill="#18212E" stroke={accent} strokeOpacity="0.4" strokeWidth={1} />
          {[26, 36, 46, 56, 66, 76, 86, 96].map((y) => (
            <Line key={y} x1="18" y1={y} x2="102" y2={y} stroke="#0B0D11" strokeWidth="3.5" />
          ))}
          {/* Shadowed observer silhouette */}
          <Path d="M22 116 C26 86, 42 78, 60 78 C78 78, 94 86, 98 116 Z" fill="#12141B" stroke={accent} strokeWidth={1.1} />
          <Circle cx="60" cy="54" r="13.5" fill="#101218" stroke={accent} strokeWidth={0.9} />
          <Path d="M46 51 L74 51 L72 57 L48 57 Z" fill="#0B0D11" stroke={Colors.steelBlueLight} strokeWidth={1} />
          <Line x1="74" y1="54" x2="77" y2="78" stroke={Colors.antiqueGold} strokeWidth={1} strokeDasharray="2 2" />
        </G>
      );

    case 'mafia':
      // Shadowed figure at a confidential meeting table
      return (
        <G>
          {/* Overhead lamp cone */}
          <Polygon points="50,14 70,14 98,108 22,108" fill={Colors.deepWineGlow} fillOpacity="0.1" />
          <Path d="M20 108 C24 82, 42 74, 60 74 C78 74, 96 82, 100 108 Z" fill="#171419" stroke={accent} strokeWidth={1.2} />
          <Polygon points="44,78 54,66 60,82" fill="#22191E" stroke={accent} strokeWidth={0.8} />
          <Polygon points="76,78 66,66 60,82" fill="#22191E" stroke={accent} strokeWidth={0.8} />
          <Circle cx="60" cy="52" r="14" fill="#121015" />
          {/* Fedora */}
          <Path d="M32 46 Q60 38 88 46 L84 49 Q60 43 36 49 Z" fill="#0B0D11" stroke={Colors.antiqueGold} strokeWidth={1} />
          <Path d="M44 43 L48 29 Q60 26 72 29 L76 43 Z" fill="#141216" stroke={accent} strokeWidth={0.9} />
          {/* Meeting table foreground */}
          <Ellipse cx="60" cy="112" rx="48" ry="10" fill="#221816" stroke={Colors.antiqueGold} strokeOpacity="0.45" strokeWidth={1} />
          <Line x1="65" y1="60" x2="77" y2="63" stroke={Colors.ivoryDim} strokeWidth={1.4} />
          <Circle cx="78" cy="63" r="2" fill={Colors.deepWineGlow} />
        </G>
      );

    case 'jester':
      // Expressive theatrical mask & jester collar
      return (
        <G>
          <Path d="M20 116 C24 86, 42 78, 60 78 C78 78, 96 86, 100 116 Z" fill="#201B18" stroke={accent} strokeWidth={1.2} />
          <Polygon points="38,78 48,90 56,78 60,92 64,78 72,90 82,78" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.3} />
          {/* Theatrical mask */}
          <Path d="M44 42 Q60 36 76 42 L74 62 Q60 74 46 62 Z" fill="#28221D" stroke={Colors.champagne} strokeWidth={1.1} />
          <Path d="M50 51 Q53 47 56 51" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.4} />
          <Path d="M64 51 Q67 47 70 51" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.4} />
          <Path d="M52 60 Q60 66 68 60" fill="none" stroke={Colors.deepWineGlow} strokeWidth={1.5} />
          {/* Two-point cap */}
          <Path d="M44 41 L32 24 L54 35 L60 20 L66 35 L88 24 L76 41 Z" fill="#2B211B" stroke={Colors.antiqueGold} strokeWidth={1} />
        </G>
      );

    case 'assassin':
      // Concealed figure in a moonlit alley
      return (
        <G>
          {/* Alley walls & moonlit gap */}
          <Polygon points="6,116 6,16 36,28 36,116" fill="#0E0B10" />
          <Polygon points="114,116 114,16 84,28 84,116" fill="#0E0B10" />
          <Circle cx="60" cy="24" r="10" fill={Colors.champagne} fillOpacity="0.22" />
          {/* Cloak & blade */}
          <Path d="M18 116 C24 80, 40 72, 60 72 C80 72, 96 80, 102 116 Z" fill="#181115" stroke={Colors.deepWineGlow} strokeWidth={1.2} />
          <Path d="M42 66 C40 36, 48 24, 60 24 C72 24, 80 36, 78 66 Z" fill="#120D10" stroke={Colors.deepWineLight} strokeWidth={1} />
          <Line x1="78" y1="36" x2="46" y2="104" stroke={Colors.champagne} strokeWidth={1.7} />
        </G>
      );

    case 'survivor':
      // Traveller sheltering from diagonal rain with lantern
      return (
        <G>
          {/* Diagonal rain */}
          <Line x1="22" y1="20" x2="14" y2="42" stroke={Colors.ivoryDim} strokeOpacity="0.25" strokeWidth="1" />
          <Line x1="94" y1="24" x2="86" y2="46" stroke={Colors.ivoryDim} strokeOpacity="0.25" strokeWidth="1" />
          <Line x1="36" y1="48" x2="28" y2="70" stroke={Colors.ivoryDim} strokeOpacity="0.2" strokeWidth="1" />
          {/* Coat & weathered scarf */}
          <Path d="M18 116 C22 86, 42 78, 60 78 C78 78, 98 86, 102 116 Z" fill="#1D1B18" stroke={accent} strokeWidth={1.2} />
          <Path d="M42 74 Q60 86 78 74 L76 85 Q60 95 44 85 Z" fill="#2A241E" stroke={Colors.mutedBronzeGlow} strokeWidth={0.9} />
          <Circle cx="60" cy="53" r="13.5" fill="#14151A" stroke={accent} strokeWidth={0.9} />
          <Path d="M36 46 Q60 36 84 46" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.6} />
          {/* Warm lantern */}
          <Circle cx="86" cy="92" r="7" fill={Colors.antiqueGold} fillOpacity="0.2" stroke={Colors.antiqueGold} strokeWidth={1.1} />
          <Circle cx="86" cy="92" r="2.8" fill={Colors.champagne} />
        </G>
      );

    case 'executioner':
    default:
      // Mysterious figure holding a marked dossier
      return (
        <G>
          <Path d="M16 116 C20 84, 40 76, 60 76 C80 76, 100 84, 104 116 Z" fill="#1A1715" stroke={accent} strokeWidth={1.2} />
          <Path d="M43 68 L47 30 Q60 24 73 30 L77 68 Z" fill="#141210" stroke={Colors.mutedBronzeGlow} strokeWidth={1} />
          <Line x1="51" y1="48" x2="69" y2="48" stroke={Colors.champagne} strokeWidth={1.5} />
          {/* Marked target dossier */}
          <Rect x="64" y="78" width="30" height="34" rx="2" fill="#261E19" stroke={Colors.antiqueGold} strokeWidth={1.1} />
          <Line x1="71" y1="86" x2="87" y2="102" stroke={Colors.deepWineGlow} strokeWidth={1.8} />
          <Line x1="87" y1="86" x2="71" y2="102" stroke={Colors.deepWineGlow} strokeWidth={1.8} />
        </G>
      );
  }
}

export const RolePortrait = React.memo(function RolePortrait({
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
          <Stop offset="65%" stopColor="#14151A" stopOpacity="0.96" />
          <Stop offset="100%" stopColor="#0D0E11" stopOpacity="1" />
        </RadialGradient>
        <LinearGradient id={`rim_${roleId}`} x1="0%" y1="0%" x2="100%" y2="100%">
          <Stop offset="0%" stopColor={Colors.champagne} stopOpacity="0.55" />
          <Stop offset="100%" stopColor={accent} stopOpacity="0.25" />
        </LinearGradient>
      </Defs>

      <Rect x="2" y="2" width="116" height="116" rx="10" fill={`url(#bg_${roleId})`} />
      <Polygon points="20,2 68,2 96,118 48,118" fill={Colors.ivory} fillOpacity="0.03" />

      {renderSceneAndSilhouette(roleId, accent)}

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
});

export default RolePortrait;
