/**
 * Mafia: After Dark - Skia + Reanimated Atmospheric VFX
 * GPU-rendered rain streaks and drifting noir motes that pause when unfocused
 * or when reducedMotion is enabled.
 */

import React, { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import { Canvas, Line, Circle, vec } from '@shopify/react-native-skia';
import {
  useSharedValue,
  useDerivedValue,
  withRepeat,
  withTiming,
  cancelAnimation,
  Easing,
} from 'react-native-reanimated';
import { useProfileStore } from '../store/profileStore';
import { Colors } from '../theme';

interface AtmosphericVfxProps {
  variant?: 'rain' | 'motes';
  width?: number;
  height?: number;
  paused?: boolean;
  tint?: string;
}

const RAIN_DROPS = [
  { x: 24, y: 10, len: 26, speed: 1.0, opacity: 0.16 },
  { x: 68, y: 60, len: 32, speed: 1.25, opacity: 0.12 },
  { x: 112, y: 25, len: 22, speed: 0.9, opacity: 0.18 },
  { x: 158, y: 90, len: 28, speed: 1.15, opacity: 0.14 },
  { x: 205, y: 15, len: 34, speed: 1.3, opacity: 0.11 },
  { x: 248, y: 75, len: 24, speed: 1.05, opacity: 0.16 },
  { x: 295, y: 40, len: 30, speed: 1.2, opacity: 0.13 },
  { x: 342, y: 85, len: 26, speed: 0.95, opacity: 0.17 },
  { x: 378, y: 20, len: 28, speed: 1.1, opacity: 0.12 },
];

const MOTES = [
  { x: 55, y: 45, r: 2.0, drift: 14, opacity: 0.28 },
  { x: 120, y: 110, r: 1.5, drift: 10, opacity: 0.22 },
  { x: 190, y: 65, r: 2.4, drift: 18, opacity: 0.3 },
  { x: 260, y: 130, r: 1.8, drift: 12, opacity: 0.24 },
  { x: 325, y: 55, r: 2.2, drift: 16, opacity: 0.26 },
  { x: 355, y: 140, r: 1.6, drift: 11, opacity: 0.2 },
];

function RainStreak({
  drop,
  progress,
  height,
  tint,
}: {
  drop: (typeof RAIN_DROPS)[number];
  progress: ReturnType<typeof useSharedValue<number>>;
  height: number;
  tint: string;
}) {
  const p1 = useDerivedValue(() => {
    const travel = height + 60;
    const y = ((drop.y + progress.value * travel * drop.speed) % travel) - 30;
    return vec(drop.x, y);
  });

  const p2 = useDerivedValue(() => {
    const travel = height + 60;
    const y = ((drop.y + progress.value * travel * drop.speed) % travel) - 30;
    return vec(drop.x - 6, y + drop.len);
  });

  return (
    <Line
      p1={p1}
      p2={p2}
      color={tint}
      strokeWidth={1}
      opacity={drop.opacity}
    />
  );
}

function FloatingMote({
  mote,
  progress,
  tint,
}: {
  mote: (typeof MOTES)[number];
  progress: ReturnType<typeof useSharedValue<number>>;
  tint: string;
}) {
  const cy = useDerivedValue(() => mote.y - Math.sin(progress.value * Math.PI * 2) * mote.drift);
  const cx = useDerivedValue(() => mote.x + Math.cos(progress.value * Math.PI * 2) * (mote.drift * 0.4));

  return <Circle cx={cx} cy={cy} r={mote.r} color={tint} opacity={mote.opacity} />;
}

export function AtmosphericVfx({
  variant = 'rain',
  width = 400,
  height = 240,
  paused = false,
  tint = Colors.champagne,
}: AtmosphericVfxProps): React.ReactElement | null {
  const reducedMotion = useProfileStore((s) => s.audioSettings?.reducedMotion ?? false);
  const progress = useSharedValue(0);

  useEffect(() => {
    if (reducedMotion || paused) {
      cancelAnimation(progress);
      return;
    }
    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, {
        duration: variant === 'rain' ? 1600 : 4800,
        easing: Easing.linear,
      }),
      -1,
      false
    );
    return () => {
      cancelAnimation(progress);
    };
  }, [reducedMotion, paused, variant, progress]);

  if (reducedMotion) {
    return null;
  }

  return (
    <View style={[StyleSheet.absoluteFillObject, { pointerEvents: 'none' }]} pointerEvents="none">
      <Canvas style={{ width: '100%', height }}>
        {variant === 'rain'
          ? RAIN_DROPS.map((drop, idx) => (
              <RainStreak key={idx} drop={drop} progress={progress} height={height} tint={tint} />
            ))
          : MOTES.map((mote, idx) => (
              <FloatingMote key={idx} mote={mote} progress={progress} tint={tint} />
            ))}
      </Canvas>
    </View>
  );
}

export default AtmosphericVfx;
