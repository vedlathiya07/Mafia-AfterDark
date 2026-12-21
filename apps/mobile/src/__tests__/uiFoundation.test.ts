/**
 * Regression Tests: Transform Safety, Icon Registry Completeness & Role Config
 */

import fs from 'fs';
import path from 'path';

jest.mock('react-native', () => ({
  Platform: { OS: 'android', Version: 34, select: (obj: any) => obj.android ?? obj.default },
  View: 'View',
  StyleSheet: { create: (s: any) => s },
}));

jest.mock('react-native-mmkv', () => ({
  MMKV: jest.fn().mockImplementation(() => ({
    getString: jest.fn(),
    set: jest.fn(),
    delete: jest.fn(),
    clearAll: jest.fn(),
  })),
}));

jest.mock('react-native-reanimated', () => ({
  Easing: {
    linear: jest.fn(),
    ease: jest.fn(),
    quad: jest.fn(),
    cubic: jest.fn(),
    back: jest.fn(() => jest.fn()),
    bezier: jest.fn(() => jest.fn()),
    in: jest.fn(() => jest.fn()),
    out: jest.fn(() => jest.fn()),
    inOut: jest.fn(() => jest.fn()),
  },
}));

jest.mock('lucide-react-native', () => {
  return new Proxy(
    {},
    {
      get: (_target, prop) => {
        const MockIcon = () => null;
        (MockIcon as any).displayName = String(prop);
        return MockIcon;
      },
    }
  );
});

import { Keyframes } from '../theme/animations';
import { ICON_REGISTRY, REGISTERED_ICON_NAMES } from '../components/primitives/Icon';

function getAllSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name !== '__tests__' && entry.name !== 'node_modules') {
        results.push(...getAllSourceFiles(full));
      }
    } else if (entry.name.endsWith('.ts') || entry.name.endsWith('.tsx')) {
      results.push(full);
    }
  }
  return results;
}

describe('Transform & Animation Safety', () => {
  it('uses numeric translateX values in Keyframes.shimmer', () => {
    for (const frame of Keyframes.shimmer) {
      for (const t of frame.transform) {
        if ('translateX' in t) {
          expect(typeof t.translateX).toBe('number');
          expect(Number.isFinite(t.translateX)).toBe(true);
        }
      }
    }
  });

  it('never passes interpolateColor output to numeric transforms or opacity', () => {
    const srcDir = path.resolve(__dirname, '..');
    const files = getAllSourceFiles(srcDir);
    const numericTransformWithColorInterp =
      /(translateX|translateY|scale|scaleX|scaleY|opacity|rotate)\s*[:=]\s*[^\n]*interpolateColor\(/;

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(numericTransformWithColorInterp);
    }
  });

  it('never uses percentage strings in translateX or translateY', () => {
    const srcDir = path.resolve(__dirname, '..');
    const files = getAllSourceFiles(srcDir);
    const percentTranslate = /translate[XY]\s*:\s*['"][^'"]*%['"]/;

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(percentTranslate);
    }
  });

  it('never imports Animated from react-native alongside Reanimated animated styles', () => {
    const srcDir = path.resolve(__dirname, '..');
    const files = getAllSourceFiles(srcDir);
    const rnAnimatedImport = /import\s*\{[^}]*\bAnimated\b[^}]*\}\s*from\s*['"]react-native['"]/;

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      expect(content).not.toMatch(rnAnimatedImport);
    }
  });
});

describe('Icon Registry Completeness', () => {
  it('registers all core icons with valid components', () => {
    expect(REGISTERED_ICON_NAMES.length).toBeGreaterThan(80);
    for (const name of REGISTERED_ICON_NAMES) {
      expect(ICON_REGISTRY[name]).toBeDefined();
    }
  });

  it('every static <Icon name="..."> across screens and components is registered', () => {
    const srcDir = path.resolve(__dirname, '..');
    const files = getAllSourceFiles(srcDir);
    const iconTagPattern = /<Icon[^>]*\bname=['"]([a-z0-9-]+)['"]/g;
    const unregistered: Array<{ file: string; name: string }> = [];

    for (const file of files) {
      const content = fs.readFileSync(file, 'utf8');
      let match: RegExpExecArray | null;
      while ((match = iconTagPattern.exec(content)) !== null) {
        const iconName = match[1];
        if (!(iconName in ICON_REGISTRY)) {
          unregistered.push({ file: path.relative(srcDir, file), name: iconName });
        }
      }
    }

    expect(unregistered).toEqual([]);
  });
});

describe('Mode Configuration Registry & Socket Validation', () => {
  it('enforces Quick Match 5-7 player range and applies mode default timers', () => {
    const {
      MODE_CONFIG_REGISTRY,
      clampPlayerCountForMode,
      validateModePlayerCount,
    } = require('../../../../packages/shared/dist/modeConfig.js');

    expect(MODE_CONFIG_REGISTRY.quick.minPlayers).toBe(5);
    expect(MODE_CONFIG_REGISTRY.quick.maxPlayers).toBe(7);
    expect(MODE_CONFIG_REGISTRY.quick.defaultDurations.night).toBe(30);
    expect(clampPlayerCountForMode('quick', 8)).toBe(7);
    expect(clampPlayerCountForMode('quick', 4)).toBe(5);
    expect(validateModePlayerCount('quick', 8).valid).toBe(false);
    expect(validateModePlayerCount('quick', 6).valid).toBe(true);
  });

  it('validates server URLs and formats player-friendly connection errors', () => {
    const {
      validateServerUrl,
      formatConnectionError,
    } = require('../services/socketService');

    expect(validateServerUrl('https://mafia-server.onrender.com/').normalized).toBe(
      'https://mafia-server.onrender.com'
    );
    expect(validateServerUrl('not-a-url').valid).toBe(false);
    expect(formatConnectionError('unavailable', 'websocket error')).not.toMatch(/websocket error/i);
    expect(formatConnectionError('timeout')).toMatch(/retry/i);
  });
});

describe('Anti-Pill, Native Lifecycle & Voice Signaling Safeguards', () => {
  it('avoids pill-shaped borderRadius.round on UI badges, buttons, and panels', () => {
    const srcDir = path.resolve(__dirname, '..');
    const files = getAllSourceFiles(srcDir);
    const pillViolations: string[] = [];

    for (const file of files) {
      const rel = path.relative(srcDir, file).replace(/\\/g, '/');
      if (rel === 'theme/spacing.ts' || rel.endsWith('Avatar.tsx') || rel.endsWith('MicrophoneControl.tsx')) {
        continue;
      }
      const content = fs.readFileSync(file, 'utf8');
      if (/borderRadius\s*:\s*[^,\n]*\.round\b/.test(content)) {
        pillViolations.push(rel);
      }
    }

    expect(pillViolations).toEqual([]);
  });

  it('passes null to super.onCreate in MainActivity.kt to prevent ScreenStackFragment restoration crash', () => {
    const mainActivityPath = path.resolve(
      __dirname,
      '../../android/app/src/main/java/com/mafiaafterdark/MainActivity.kt'
    );
    const content = fs.readFileSync(mainActivityPath, 'utf8');
    expect(content).toContain('super.onCreate(null)');
    expect(content).not.toContain('super.onCreate(savedInstanceState)');
  });

  it('uses server-compatible toId field in WebRTC signaling payloads', () => {
    const voiceServicePath = path.resolve(__dirname, '../services/voiceService.ts');
    const content = fs.readFileSync(voiceServicePath, 'utf8');
    expect(content).toContain('toId: userId');
    expect(content).not.toContain('targetId: userId');
  });
});
