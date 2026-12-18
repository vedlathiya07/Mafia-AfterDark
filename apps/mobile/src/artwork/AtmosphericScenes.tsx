/**
 * Mafia: After Dark - Original Atmospheric Noir Scenes
 * Vector backdrops for Home, Night, Morning, and Results presentations.
 */

import React from 'react';
import Svg, { Defs, LinearGradient, RadialGradient, Stop, Rect, Polygon, Circle, Line, Path } from 'react-native-svg';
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

const SCENE_PALETTES: Record<NoirSceneVariant, { top: string; mid: string; glow: string }> = {
  'city-skyline': { top: '#0D0E11', mid: '#14151A', glow: Colors.antiqueGold },
  night: { top: '#090B10', mid: '#101520', glow: Colors.steelBlueLight },
  morning: { top: '#181512', mid: '#241E18', glow: Colors.champagne },
  'town-victory': { top: '#0E141C', mid: '#1B2836', glow: Colors.steelBlueGlow },
  'mafia-victory': { top: '#160B0E', mid: '#2B1319', glow: Colors.deepWineGlow },
  'assassin-victory': { top: '#120C10', mid: '#23161B', glow: Colors.champagne },
  draw: { top: '#121216', mid: '#1E1F25', glow: Colors.mutedBronzeGlow },
};

export function NoirScene({
  variant,
  width = '100%',
  height = 200,
}: NoirSceneProps): React.ReactElement {
  const palette = SCENE_PALETTES[variant];

  return (
    <Svg width={width} height={height} viewBox="0 0 400 200" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id={`sky_${variant}`} x1="0%" y1="0%" x2="0%" y2="100%">
          <Stop offset="0%" stopColor={palette.top} />
          <Stop offset="100%" stopColor={palette.mid} />
        </LinearGradient>
        <RadialGradient id={`moon_${variant}`} cx="72%" cy="28%" r="42%">
          <Stop offset="0%" stopColor={palette.glow} stopOpacity="0.28" />
          <Stop offset="100%" stopColor={palette.top} stopOpacity="0" />
        </RadialGradient>
      </Defs>

      <Rect x="0" y="0" width="400" height="200" fill={`url(#sky_${variant})`} />
      <Rect x="0" y="0" width="400" height="200" fill={`url(#moon_${variant})`} />

      {/* Distant moon / spotlight */}
      <Circle cx="290" cy="54" r="24" fill={palette.glow} fillOpacity="0.16" />
      <Circle cx="290" cy="54" r="14" fill={palette.glow} fillOpacity="0.24" />

      {/* Diagonal searchlight beam */}
      <Polygon points="290,54 110,200 185,200" fill={palette.glow} fillOpacity="0.045" />

      {/* City skyline silhouette */}
      <Path
        d="M0 200 L0 132 L28 132 L28 104 L58 104 L58 142 L84 142 L84 82 L116 82 L116 128 L146 128 L146 96 L182 96 L182 146 L212 146 L212 72 L248 72 L248 134 L278 134 L278 108 L316 108 L316 144 L348 144 L348 88 L378 88 L378 124 L400 124 L400 200 Z"
        fill="#0A0B0E"
      />

      {/* Subtle lit windows */}
      <Rect x="94" y="96" width="4" height="6" fill={palette.glow} fillOpacity="0.45" />
      <Rect x="104" y="108" width="4" height="6" fill={palette.glow} fillOpacity="0.3" />
      <Rect x="224" y="88" width="5" height="7" fill={palette.glow} fillOpacity="0.5" />
      <Rect x="235" y="102" width="5" height="7" fill={palette.glow} fillOpacity="0.25" />
      <Rect x="358" y="104" width="4" height="6" fill={palette.glow} fillOpacity="0.4" />

      {/* Horizon hairline */}
      <Line x1="0" y1="199" x2="400" y2="199" stroke={palette.glow} strokeOpacity="0.25" strokeWidth={1} />
    </Svg>
  );
}

export default NoirScene;
