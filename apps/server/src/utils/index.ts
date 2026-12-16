/**
 * Mafia: After Dark - Server Utilities
 * Secure random generation, validation helpers, and common utilities
 */

import { randomBytes, randomInt } from 'crypto';
import { config } from '../config';

/**
 * Generate a secure random room code
 */
export function generateRoomCode(): string {
  const { roomCodeLength, roomCodeChars } = config;
  let code = '';
  for (let i = 0; i < roomCodeLength; i++) {
    code += roomCodeChars[randomInt(0, roomCodeChars.length)];
  }
  return code;
}

/**
 * Generate a cryptographically secure session token
 */
export function generateSessionToken(): string {
  return randomBytes(config.sessionTokenBytes).toString('hex');
}

/**
 * Generate a unique player ID
 */
export function generatePlayerId(): string {
  return randomBytes(16).toString('hex');
}

/**
 * Generate a unique room ID
 */
export function generateRoomId(): string {
  return randomBytes(16).toString('hex');
}

/**
 * Generate a unique game/match ID
 */
export function generateMatchId(): string {
  return randomBytes(16).toString('hex');
}

/**
 * Validate room code format
 */
export function isValidRoomCode(code: string): boolean {
  if (!code || typeof code !== 'string') return false;
  const { roomCodeLength, roomCodeChars } = config;
  if (code.length !== roomCodeLength) return false;
  const charSet = new Set(roomCodeChars.split(''));
  return [...code.toUpperCase()].every(c => charSet.has(c));
}

/**
 * Normalize room code to uppercase
 */
export function normalizeRoomCode(code: string): string {
  return code.toUpperCase().trim();
}

/**
 * Secure comparison to prevent timing attacks
 */
export function secureCompare(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let result = 0;
  for (let i = 0; i < a.length; i++) {
    result |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return result === 0;
}

/**
 * Deep clone an object (handles Maps, Sets, Dates)
 */
export function deepClone<T>(obj: T): T {
  if (obj === null || typeof obj !== 'object') return obj;
  if (obj instanceof Date) return new Date(obj.getTime()) as any;
  if (obj instanceof Map) return new Map(Array.from(obj.entries()).map(([k, v]) => [deepClone(k), deepClone(v)])) as any;
  if (obj instanceof Set) return new Set(Array.from(obj.values()).map(v => deepClone(v))) as any;
  if (Array.isArray(obj)) return obj.map(v => deepClone(v)) as any;
  const cloned: any = {};
  for (const [key, value] of Object.entries(obj)) {
    cloned[key] = deepClone(value);
  }
  return cloned;
}

/**
 * Sleep utility for async delays
 */
export function sleep(ms: number): Promise<void> {
  return new Promise(resolve => setTimeout(resolve, ms));
}

/**
 * Create a deferred promise
 */
export function createDeferred<T>(): { promise: Promise<T>; resolve: (value: T) => void; reject: (reason?: any) => void } {
  let resolve!: (value: T) => void;
  let reject!: (reason?: any) => void;
  const promise = new Promise<T>((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}

/**
 * Rate limiter for socket events
 */
export class RateLimiter {
  private requests: Map<string, number[]> = new Map();
  private readonly maxRequests: number;
  private readonly windowMs: number;

  constructor(maxRequests: number, windowMs: number) {
    this.maxRequests = maxRequests;
    this.windowMs = windowMs;
  }

  check(key: string): boolean {
    const now = Date.now();
    const timestamps = this.requests.get(key) || [];
    const recent = timestamps.filter(ts => now - ts < this.windowMs);

    if (recent.length >= this.maxRequests) {
      this.requests.set(key, recent);
      return false;
    }

    recent.push(now);
    this.requests.set(key, recent);
    return true;
  }

  reset(key: string): void {
    this.requests.delete(key);
  }

  cleanup(): void {
    const now = Date.now();
    for (const [key, timestamps] of this.requests.entries()) {
      const recent = timestamps.filter(ts => now - ts < this.windowMs);
      if (recent.length === 0) {
        this.requests.delete(key);
      } else {
        this.requests.set(key, recent);
      }
    }
  }
}

/**
 * Validate that a value is a non-empty string
 */
export function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

/**
 * Validate that a value is a positive integer
 */
export function isPositiveInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value > 0;
}

/**
 * Validate that a value is a non-negative integer
 */
export function isNonNegativeInteger(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0;
}

/**
 * Sanitize string input (remove control characters, limit length)
 */
export function sanitizeString(input: string, maxLength: number = 500): string {
  return input
    .replace(/[\x00-\x1F\x7F]/g, '') // Remove control characters
    .trim()
    .slice(0, maxLength);
}

/**
 * Create a structured error response
 */
export function createErrorResponse(code: string, message: string, details?: Record<string, unknown>) {
  return { code, message, details };
}

/**
 * Check if we're in development mode
 */
export function isDevelopment(): boolean {
  return config.nodeEnv === 'development';
}

/**
 * Check if we're in production mode
 */
export function isProduction(): boolean {
  return config.nodeEnv === 'production';
}