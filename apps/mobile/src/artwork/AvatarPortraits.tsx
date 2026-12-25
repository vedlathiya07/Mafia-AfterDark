/**
 * Mafia: After Dark - Original Noir Character Avatar Portraits
 * Cohesive illustrated bust portraits for all 13 local avatar IDs,
 * replacing generic outline icons with distinctive chiaroscuro silhouettes.
 */

import React from 'react';
import Svg, {
  Defs,
  RadialGradient,
  Stop,
  Rect,
  Circle,
  Path,
  Polygon,
  Line,
  G,
} from 'react-native-svg';
import { Colors } from '../theme';

export type NoirAvatarId =
  | 'phantom'
  | 'stranger'
  | 'guardian'
  | 'monarch'
  | 'judge'
  | 'watcher'
  | 'marksman'
  | 'keeper'
  | 'ace'
  | 'duelist'
  | 'reaper'
  | 'champion'
  | 'detective';

export const NOIR_AVATAR_IDS: ReadonlyArray<NoirAvatarId> = [
  'phantom',
  'stranger',
  'guardian',
  'monarch',
  'judge',
  'watcher',
  'marksman',
  'keeper',
  'ace',
  'duelist',
  'reaper',
  'champion',
  'detective',
];

export function isNoirAvatarId(value: unknown): value is NoirAvatarId {
  return typeof value === 'string' && NOIR_AVATAR_IDS.includes(value.toLowerCase() as NoirAvatarId);
}

export function getDeterministicAvatarId(seed: string): NoirAvatarId {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return NOIR_AVATAR_IDS[hash % NOIR_AVATAR_IDS.length];
}

const AVATAR_ACCENTS: Record<NoirAvatarId, string> = {
  phantom: Colors.antiqueGold,
  stranger: Colors.steelBlueLight,
  guardian: Colors.steelBlueGlow,
  monarch: Colors.champagne,
  judge: Colors.mutedBronzeGlow,
  watcher: Colors.steelBlueLight,
  marksman: Colors.deepWineGlow,
  keeper: Colors.antiqueGold,
  ace: Colors.champagne,
  duelist: Colors.deepWineGlow,
  reaper: Colors.deepWineLight,
  champion: Colors.antiqueGold,
  detective: Colors.steelBlueLight,
};

function renderBust(id: NoirAvatarId, accent: string): React.ReactElement {
  switch (id) {
    case 'phantom':
      return (
        <G>
          <Path d="M16 96 C20 72, 34 64, 48 64 C62 64, 76 72, 80 96 Z" fill="#171922" stroke={accent} strokeWidth={1.2} />
          <Circle cx="48" cy="43" r="12" fill="#11131A" stroke={accent} strokeWidth={0.9} />
          {/* Domino mask */}
          <Path d="M36 41 Q42 38 48 41 Q54 38 60 41 L58 46 Q48 44 38 46 Z" fill={Colors.champagne} fillOpacity="0.88" />
          <Path d="M28 35 Q48 29 68 35" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.5} />
        </G>
      );
    case 'stranger':
      return (
        <G>
          <Path d="M16 96 C20 72, 34 64, 48 64 C62 64, 76 72, 80 96 Z" fill="#161B24" stroke={accent} strokeWidth={1.2} />
          <Polygon points="36,68 44,56 48,70" fill="#202734" />
          <Polygon points="60,68 52,56 48,70" fill="#202734" />
          <Circle cx="48" cy="44" r="11.5" fill="#10131A" />
          <Path d="M28 38 Q48 33 68 38 L64 41 Q48 37 32 41 Z" fill="#0B0D11" stroke={accent} strokeWidth={1} />
          <Path d="M36 37 L39 26 Q48 24 57 26 L60 37 Z" fill="#161B24" stroke={accent} strokeWidth={0.9} />
        </G>
      );
    case 'guardian':
      return (
        <G>
          <Path d="M14 96 C18 70, 32 62, 48 62 C64 62, 78 70, 82 96 Z" fill="#17202B" stroke={accent} strokeWidth={1.3} />
          <Circle cx="48" cy="43" r="12" fill="#11151D" stroke={accent} strokeWidth={0.9} />
          <Polygon points="48,66 56,74 48,86 40,74" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.4} />
          <Circle cx="72" cy="74" r="5" fill={Colors.champagne} fillOpacity="0.25" stroke={Colors.champagne} strokeWidth={1} />
        </G>
      );
    case 'monarch':
      return (
        <G>
          <Path d="M15 96 C19 72, 34 64, 48 64 C62 64, 77 72, 81 96 Z" fill="#201B18" stroke={Colors.champagne} strokeWidth={1.3} />
          <Circle cx="48" cy="45" r="12" fill="#141210" stroke={Colors.antiqueGold} strokeWidth={0.9} />
          <Polygon points="35,34 38,24 44,30 48,21 52,30 58,24 61,34" fill={Colors.antiqueGold} />
        </G>
      );
    case 'judge':
      return (
        <G>
          <Path d="M16 96 C20 72, 34 64, 48 64 C62 64, 76 72, 80 96 Z" fill="#1E1B18" stroke={accent} strokeWidth={1.2} />
          <Polygon points="41,64 48,80 55,64" fill="#EAE0CC" fillOpacity="0.85" />
          <Circle cx="48" cy="43" r="12" fill="#141312" stroke={accent} strokeWidth={0.9} />
          <Line x1="36" y1="28" x2="60" y2="28" stroke={Colors.antiqueGold} strokeWidth={1.4} />
          <Circle cx="36" cy="33" r="2.5" fill="none" stroke={Colors.antiqueGold} strokeWidth={1} />
          <Circle cx="60" cy="33" r="2.5" fill="none" stroke={Colors.antiqueGold} strokeWidth={1} />
        </G>
      );
    case 'watcher':
      return (
        <G>
          {[22, 30, 38, 46, 54].map((y) => (
            <Line key={y} x1="14" y1={y} x2="82" y2={y} stroke={accent} strokeOpacity="0.22" strokeWidth={2} />
          ))}
          <Path d="M16 96 C20 72, 34 64, 48 64 C62 64, 76 72, 80 96 Z" fill="#141821" stroke={accent} strokeWidth={1.2} />
          <Circle cx="48" cy="43" r="12" fill="#0F131A" stroke={accent} strokeWidth={0.9} />
          <Circle cx="53" cy="42" r="3.5" fill="none" stroke={Colors.champagne} strokeWidth={1.2} />
        </G>
      );
    case 'marksman':
      return (
        <G>
          <Path d="M16 96 C20 72, 34 64, 48 64 C62 64, 76 72, 80 96 Z" fill="#1C1519" stroke={accent} strokeWidth={1.2} />
          <Circle cx="48" cy="43" r="12" fill="#120E11" stroke={accent} strokeWidth={0.9} />
          <Circle cx="54" cy="42" r="4.5" fill="none" stroke={Colors.champagne} strokeWidth={1.2} />
          <Line x1="54" y1="35" x2="54" y2="49" stroke={Colors.deepWineGlow} strokeWidth={0.8} />
          <Line x1="47" y1="42" x2="61" y2="42" stroke={Colors.deepWineGlow} strokeWidth={0.8} />
        </G>
      );
    case 'keeper':
      return (
        <G>
          <Path d="M16 96 C20 72, 34 64, 48 64 C62 64, 76 72, 80 96 Z" fill="#1A1916" stroke={accent} strokeWidth={1.2} />
          <Circle cx="48" cy="43" r="12" fill="#131210" stroke={accent} strokeWidth={0.9} />
          <Circle cx="43" cy="43" r="3.5" fill="none" stroke={Colors.champagne} strokeWidth={1.1} />
          <Circle cx="53" cy="43" r="3.5" fill="none" stroke={Colors.champagne} strokeWidth={1.1} />
          <Line x1="48" y1="68" x2="48" y2="82" stroke={Colors.antiqueGold} strokeWidth={1.5} />
          <Circle cx="48" cy="67" r="3" fill="none" stroke={Colors.antiqueGold} strokeWidth={1.2} />
        </G>
      );
    case 'ace':
      return (
        <G>
          <Path d="M16 96 C20 72, 34 64, 48 64 C62 64, 76 72, 80 96 Z" fill="#1B191E" stroke={accent} strokeWidth={1.2} />
          <Circle cx="48" cy="44" r="11.5" fill="#131216" stroke={accent} strokeWidth={0.9} />
          <Path d="M30 37 L66 31" stroke={Colors.antiqueGold} strokeWidth={2} />
          <Polygon points="48,68 53,75 48,82 43,75" fill={Colors.champagne} />
        </G>
      );
    case 'duelist':
      return (
        <G>
          <Path d="M16 96 C20 72, 34 64, 48 64 C62 64, 76 72, 80 96 Z" fill="#1D1318" stroke={accent} strokeWidth={1.2} />
          <Circle cx="48" cy="43" r="12" fill="#130D10" stroke={accent} strokeWidth={0.9} />
          <Line x1="68" y1="26" x2="36" y2="84" stroke={Colors.champagne} strokeWidth={1.4} />
        </G>
      );
    case 'reaper':
      return (
        <G>
          <Path d="M14 96 C18 70, 32 62, 48 62 C64 62, 78 70, 82 96 Z" fill="#151013" stroke={accent} strokeWidth={1.2} />
          <Path d="M33 56 C31 33, 39 22, 48 22 C57 22, 65 33, 63 56 Z" fill="#0E0B0D" stroke={accent} strokeWidth={1} />
          <Circle cx="43" cy="43" r="1.8" fill={Colors.champagne} />
          <Circle cx="53" cy="43" r="1.8" fill={Colors.champagne} />
        </G>
      );
    case 'champion':
      return (
        <G>
          <Path d="M15 96 C19 72, 34 64, 48 64 C62 64, 77 72, 81 96 Z" fill="#1E1C18" stroke={Colors.antiqueGold} strokeWidth={1.3} />
          <Circle cx="48" cy="43" r="12" fill="#141311" stroke={Colors.champagne} strokeWidth={0.9} />
          <Polygon points="48,68 50,73 55,73 51,76 52,81 48,78 44,81 45,76 41,73 46,73" fill={Colors.antiqueGold} />
        </G>
      );
    case 'detective':
    default:
      return (
        <G>
          <Path d="M16 96 C20 72, 34 64, 48 64 C62 64, 76 72, 80 96 Z" fill="#18202B" stroke={accent} strokeWidth={1.2} />
          <Circle cx="48" cy="44" r="11.5" fill="#11161F" />
          <Path d="M29 38 Q48 33 67 38 L64 41 Q48 37 32 41 Z" fill="#0B0D11" stroke={Colors.antiqueGold} strokeWidth={1} />
          <Path d="M37 37 L40 26 Q48 24 56 26 L59 37 Z" fill="#18202B" stroke={accent} strokeWidth={0.9} />
        </G>
      );
  }
}

export const AvatarPortrait = React.memo(function AvatarPortrait({
  avatarId,
  size = 48,
}: {
  avatarId: string;
  size?: number;
}): React.ReactElement {
  const normalized = (avatarId?.toLowerCase() || 'detective') as NoirAvatarId;
  const resolved: NoirAvatarId = isNoirAvatarId(normalized) ? normalized : 'detective';
  const accent = AVATAR_ACCENTS[resolved];

  return (
    <Svg width={size} height={size} viewBox="0 0 96 96">
      <Defs>
        <RadialGradient id={`av_bg_${resolved}`} cx="50%" cy="36%" r="65%">
          <Stop offset="0%" stopColor={accent} stopOpacity="0.28" />
          <Stop offset="70%" stopColor="#14161D" stopOpacity="0.96" />
          <Stop offset="100%" stopColor="#0B0D11" stopOpacity="1" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="96" height="96" fill={`url(#av_bg_${resolved})`} />
      <Polygon points="14,0 52,0 78,96 40,96" fill={Colors.ivory} fillOpacity="0.03" />
      {renderBust(resolved, accent)}
    </Svg>
  );
});

export default AvatarPortrait;
