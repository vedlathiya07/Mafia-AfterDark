/**
 * Mafia: After Dark - Lightweight Native-Thread Atmospheric VFX
 * Uses Reanimated UI-thread transforms on pre-composed SVG rain/mote layers
 * instead of continuous Skia TextureView redraws, eliminating 1080x683 SurfaceTexture
 * upload overhead while keeping subtle noir movement.
 */

import React, { memo, useEffect, useState } from 'react';
import { AppState, StyleSheet, View } from 'react-native';
import Svg, { Line, Circle } from 'react-native-svg';
import Animated, {
  useSharedValue,
  useAnimatedStyle,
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
  { x: 24, y: 10, len: 26, opacity: 0.16 },
  { x: 68, y: 60, len: 32, opacity: 0.12 },
  { x: 112, y: 25, len: 22, opacity: 0.18 },
  { x: 158, y: 90, len: 28, opacity: 0.14 },
  { x: 205, y: 15, len: 34, opacity: 0.11 },
  { x: 248, y: 75, len: 24, opacity: 0.16 },
  { x: 295, y: 40, len: 30, opacity: 0.13 },
  { x: 342, y: 85, len: 26, opacity: 0.17 },
  { x: 378, y: 20, len: 28, opacity: 0.12 },
];

const MOTES = [
  { x: 55, y: 45, r: 2.0, opacity: 0.28 },
  { x: 120, y: 110, r: 1.5, opacity: 0.22 },
  { x: 190, y: 65, r: 2.4, opacity: 0.30 },
  { x: 260, y: 130, r: 1.8, opacity: 0.24 },
  { x: 325, y: 55, r: 2.2, opacity: 0.26 },
  { x: 355, y: 140, r: 1.6, opacity: 0.20 },
];

export const AtmosphericVfx = memo(function AtmosphericVfx({
  variant = 'rain',
  width = 400,
  height = 240,
  paused = false,
  tint = Colors.champagne,
}: AtmosphericVfxProps): React.ReactElement | null {
  const reducedMotion = useProfileStore((s) => s.audioSettings?.reducedMotion ?? false);
  const [appActive, setAppActive] = useState(AppState.currentState === 'active');
  const progress = useSharedValue(0);

  useEffect(() => {
    const sub = AppState.addEventListener('change', (next) => {
      setAppActive(next === 'active');
    });
    return () => sub.remove();
  }, []);

  const isPaused = reducedMotion || paused || !appActive;

  useEffect(() => {
    if (isPaused) {
      cancelAnimation(progress);
      return;
    }
    progress.value = 0;
    progress.value = withRepeat(
      withTiming(1, {
        duration: variant === 'rain' ? 1800 : 4200,
        easing: Easing.linear,
      }),
      3,
      variant === 'motes'
    );
    return () => {
      cancelAnimation(progress);
    };
  }, [isPaused, variant, progress]);

  const animatedStyle = useAnimatedStyle(() => {
    if (variant === 'rain') {
      return {
        transform: [{ translateY: progress.value * 40 - 20 }],
      };
    }
    return {
      transform: [{ translateY: -progress.value * 12 }],
      opacity: 0.75 + progress.value * 0.25,
    };
  });

  if (reducedMotion) {
    return null;
  }

  return (
    <View style={[styles.container, { height }]} pointerEvents="none">
      <Animated.View style={[StyleSheet.absoluteFill, animatedStyle]}>
        <Svg width="100%" height={height} viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="xMidYMid slice">
          {variant === 'rain'
            ? RAIN_DROPS.map((d, i) => (
                <Line
                  key={i}
                  x1={d.x}
                  y1={d.y}
                  x2={d.x - 6}
                  y2={d.y + d.len}
                  stroke={tint}
                  strokeWidth={1}
                  strokeOpacity={d.opacity}
                />
              ))
            : MOTES.map((m, i) => (
                <Circle
                  key={i}
                  cx={m.x}
                  cy={m.y}
                  r={m.r}
                  fill={tint}
                  fillOpacity={m.opacity}
                />
              ))}
        </Svg>
      </Animated.View>
    </View>
  );
});

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    overflow: 'hidden',
  },
});

export default AtmosphericVfx;
