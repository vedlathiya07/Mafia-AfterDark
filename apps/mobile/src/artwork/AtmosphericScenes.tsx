/**
 * Mafia: After Dark - Original Atmospheric Noir Scenes
 * Layered chiaroscuro vector backdrops with distant skylines, streetlamps,
 * wet cobblestone reflections, and atmospheric mist.
 */

import React from 'react';
import Svg, {
  Defs,
  LinearGradient,
  RadialGradient,
  Stop,
  Rect,
  Polygon,
  Circle,
  Line,
  Path,
  Ellipse,
} from 'react-native-svg';
import { Colors } from '../theme';

export type NoirSceneVariant =
  | 'city-skyline'
  | 'night'
  | 'morning'
  | 'town-victory'
  | 'mafia-victory'
  | 'assassin-victory'
  | 'draw';

interface NoirSceneProps {
  variant: NoirSceneVariant;
  width?: number | string;
  height?: number;
}

const SCENE_PALETTES: Record<NoirSceneVariant, { top: string; mid: string; glow: string; fog: string }> = {
  'city-skyline': { top: '#090A0D', mid: '#14161D', glow: Colors.antiqueGold, fog: '#1F2330' },
  night: { top: '#07090E', mid: '#0F1522', glow: Colors.steelBlueLight, fog: '#172233' },
  morning: { top: '#171310', mid: '#261F18', glow: Colors.champagne, fog: '#33291F' },
  'town-victory': { top: '#0B121A', mid: '#182636', glow: Colors.steelBlueGlow, fog: '#22364C' },
  'mafia-victory': { top: '#15090C', mid: '#2A1118', glow: Colors.deepWineGlow, fog: '#3A1821' },
  'assassin-victory': { top: '#100B0E', mid: '#22151B', glow: Colors.champagne, fog: '#2E1E26' },
  draw: { top: '#101115', mid: '#1D1E25', glow: Colors.mutedBronzeGlow, fog: '#292A33' },
};

export function NoirScene({
  variant,
  width = '100%',
  height = 240,
}: NoirSceneProps): React.ReactElement {
  const palette = SCENE_PALETTES[variant];

  return (
    <Svg width={width} height={height} viewBox="0 0 400 220" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={`sky_${variant}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={palette.top} />
          <Stop offset="70%" stopColor={palette.mid} />
          <Stop offset="100%" stopColor="#0D0E11" />
        </LinearGradient>
        <RadialGradient id={`moon_${variant}`} cx="74%" cy="24%" r="48%">
          <Stop offset="0%" stopColor={palette.glow} stopOpacity="0.32" />
          <Stop offset="60%" stopColor={palette.glow} stopOpacity="0.08" />
          <Stop offset="100%" stopColor={palette.top} stopOpacity="0" />
        </RadialGradient>
        <LinearGradient id={`mist_${variant}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={palette.fog} stopOpacity="0" />
          <Stop offset="55%" stopColor={palette.fog} stopOpacity="0.45" />
          <Stop offset="100%" stopColor="#0D0E11" stopOpacity="0.95" />
        </LinearGradient>
        <RadialGradient id={`lamp_${variant}`} cx="50%" cy="50%" r="50%">
          <Stop offset="0%" stopColor={palette.glow} stopOpacity="0.55" />
          <Stop offset="100%" stopColor={palette.glow} stopOpacity="0" />
        </RadialGradient>
      </Defs>

      {/* Sky & Moon Halo */}
      <Rect x="0" y="0" width="400" height="220" fill={`url(#sky_${variant})`} />
      <Rect x="0" y="0" width="400" height="220" fill={`url(#moon_${variant})`} />

      {/* Crescent/Full Moon */}
      <Circle cx="296" cy="48" r="24" fill={palette.glow} fillOpacity="0.14" />
      <Circle cx="296" cy="48" r="13" fill={palette.glow} fillOpacity="0.26" />

      {/* Diagonal Searchlight */}
      <Polygon points="296,48 92,220 184,220" fill={palette.glow} fillOpacity="0.05" />

      {/* Distant Background Towers */}
      <Path
        d="M0 220 L0 124 L22 124 L22 92 L48 92 L48 134 L76 134 L76 74 L106 74 L106 118 L138 118 L138 88 L170 88 L170 136 L204 136 L204 62 L232 62 L238 46 L244 62 L244 126 L278 126 L278 98 L314 98 L314 138 L346 138 L346 78 L376 78 L376 118 L400 118 L400 220 Z"
        fill="#111319"
      />

      {/* Midground Noir Architecture */}
      <Path
        d="M0 220 L0 144 L36 144 L36 116 L70 116 L70 152 L112 152 L112 104 L148 104 L148 148 L192 148 L192 112 L226 112 L226 156 L266 156 L266 108 L302 108 L302 148 L342 148 L342 122 L382 122 L382 154 L400 154 L400 220 Z"
        fill="#0A0B0E"
      />

      {/* Warm Amber Apartment Windows */}
      <Rect x="122" y="116" width="4" height="6" fill={palette.glow} fillOpacity="0.55" />
      <Rect x="132" y="128" width="4" height="6" fill={palette.glow} fillOpacity="0.35" />
      <Rect x="202" y="124" width="5" height="7" fill={palette.glow} fillOpacity="0.5" />
      <Rect x="212" y="136" width="5" height="7" fill={palette.glow} fillOpacity="0.25" />
      <Rect x="276" y="120" width="4" height="6" fill={palette.glow} fillOpacity="0.45" />
      <Rect x="354" y="134" width="4" height="6" fill={palette.glow} fillOpacity="0.4" />

      {/* Street-level Fog Layer */}
      <Rect x="0" y="135" width="400" height="85" fill={`url(#mist_${variant})`} />

      {/* Vintage Streetlamp & Wet Street Reflection */}
      <Line x1="68" y1="138" x2="68" y2="212" stroke="#07080A" strokeWidth="3" />
      <Path d="M68 138 Q78 132 84 138" stroke="#07080A" strokeWidth="2.5" fill="none" />
      <Circle cx="84" cy="142" r="24" fill={`url(#lamp_${variant})`} />
      <Circle cx="84" cy="142" r="3" fill={palette.glow} fillOpacity="0.85" />
      <Ellipse cx="84" cy="212" rx="34" ry="4" fill={palette.glow} fillOpacity="0.14" />

      {/* Distant Fedora Silhouette */}
      <Circle cx="152" cy="186" r="4" fill="#07080A" />
      <Line x1="145" y1="184" x2="159" y2="184" stroke="#07080A" strokeWidth="1.5" />
      <Path d="M146 212 L148 190 L156 190 L158 212 Z" fill="#07080A" />

      {/* Horizon Hairline */}
      <Line x1="0" y1="219" x2="400" y2="219" stroke={palette.glow} strokeOpacity="0.22" strokeWidth={1} />
    </Svg>
  );
}

export default NoirScene;
