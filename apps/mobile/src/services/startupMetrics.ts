/**
 * Mafia: After Dark - Startup Timing Diagnostics (dev-only)
 * Tracks key milestones from JS bundle evaluation to first usable screen and background init.
 */

const STARTUP_MARKS: Record<string, number> = {};
const START_TIME = Date.now();

export function markStartup(stage: string): void {
  if (!__DEV__) return;
  if (STARTUP_MARKS[stage] !== undefined) return;
  STARTUP_MARKS[stage] = Date.now() - START_TIME;
}

export function getStartupReport(): Record<string, number> {
  return { ...STARTUP_MARKS };
}

export function logStartupReport(): void {
  if (!__DEV__) return;
  console.log('[StartupMetrics]', JSON.stringify(STARTUP_MARKS));
}
