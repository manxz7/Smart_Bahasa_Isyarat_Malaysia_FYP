/**
 * Rate Limiter Utility
 * Implements client-side rate limiting to prevent spam and DoS attacks
 */

interface RateLimitConfig {
  maxAttempts: number;    // Maximum attempts allowed
  windowMs: number;       // Time window in milliseconds
  blockDurationMs?: number; // How long to block after exceeding limit
}

interface RateLimitEntry {
  attempts: number;
  firstAttempt: number;
  blockedUntil?: number;
}

class RateLimiter {
  private storage: Map<string, RateLimitEntry>;

  constructor() {
    this.storage = new Map();
    // Clean up old entries every 5 minutes
    setInterval(() => this.cleanup(), 5 * 60 * 1000);
  }

  /**
   * Check if action is allowed
   * @param key - Unique identifier (e.g., "login:user@email.com")
   * @param config - Rate limit configuration
   * @returns Object with allowed status and retry info
   */
  check(key: string, config: RateLimitConfig): {
    allowed: boolean;
    remainingAttempts: number;
    resetTime: number;
    blockedUntil?: number;
  } {
    const now = Date.now();
    let entry = this.storage.get(key);

    // Check if currently blocked
    if (entry?.blockedUntil && entry.blockedUntil > now) {
      return {
        allowed: false,
        remainingAttempts: 0,
        resetTime: entry.blockedUntil,
        blockedUntil: entry.blockedUntil,
      };
    }

    // If no entry or window expired, create new entry
    if (!entry || now - entry.firstAttempt > config.windowMs) {
      entry = {
        attempts: 0,
        firstAttempt: now,
      };
      this.storage.set(key, entry);
    }

    // Check if limit exceeded
    if (entry.attempts >= config.maxAttempts) {
      // Block for specified duration
      const blockDuration = config.blockDurationMs || config.windowMs;
      entry.blockedUntil = now + blockDuration;
      this.storage.set(key, entry);

      return {
        allowed: false,
        remainingAttempts: 0,
        resetTime: entry.blockedUntil,
        blockedUntil: entry.blockedUntil,
      };
    }

    // Allow the action
    return {
      allowed: true,
      remainingAttempts: config.maxAttempts - entry.attempts - 1,
      resetTime: entry.firstAttempt + config.windowMs,
    };
  }

  /**
   * Record an attempt
   * @param key - Unique identifier
   */
  recordAttempt(key: string): void {
    const entry = this.storage.get(key);
    if (entry) {
      entry.attempts += 1;
      this.storage.set(key, entry);
    }
  }

  /**
   * Reset rate limit for a key
   * @param key - Unique identifier
   */
  reset(key: string): void {
    this.storage.delete(key);
  }

  /**
   * Get remaining attempts for a key
   * @param key - Unique identifier
   * @param maxAttempts - Maximum allowed attempts
   */
  getRemainingAttempts(key: string, maxAttempts: number): number {
    const entry = this.storage.get(key);
    if (!entry) return maxAttempts;
    return Math.max(0, maxAttempts - entry.attempts);
  }

  /**
   * Clean up expired entries
   */
  private cleanup(): void {
    const now = Date.now();
    const keysToDelete: string[] = [];

    this.storage.forEach((entry, key) => {
      // Remove if blocked period expired and no recent attempts
      if (
        (!entry.blockedUntil || entry.blockedUntil < now) &&
        now - entry.firstAttempt > 60 * 60 * 1000 // 1 hour old
      ) {
        keysToDelete.push(key);
      }
    });

    keysToDelete.forEach(key => this.storage.delete(key));
  }

  /**
   * Get time until unblocked (in milliseconds)
   * @param key - Unique identifier
   */
  getTimeUntilReset(key: string): number {
    const entry = this.storage.get(key);
    if (!entry) return 0;

    const now = Date.now();
    if (entry.blockedUntil && entry.blockedUntil > now) {
      return entry.blockedUntil - now;
    }

    return 0;
  }

  /**
   * Format time until reset in human-readable format
   * @param key - Unique identifier
   */
  getTimeUntilResetFormatted(key: string): string {
    const ms = this.getTimeUntilReset(key);
    if (ms === 0) return '';

    const seconds = Math.ceil(ms / 1000);
    if (seconds < 60) {
      return `${seconds} saat`;
    }

    const minutes = Math.ceil(seconds / 60);
    return `${minutes} minit`;
  }
}

// Singleton instance
export const rateLimiter = new RateLimiter();

// Preset configurations
export const RateLimitPresets = {
  // Login attempts: 5 attempts per 15 minutes, block for 15 minutes
  LOGIN: {
    maxAttempts: 5,
    windowMs: 15 * 60 * 1000,
    blockDurationMs: 15 * 60 * 1000,
  },

  // Translation saves: 60 per minute, block for 1 minute
  TRANSLATION: {
    maxAttempts: 60,
    windowMs: 60 * 1000,
    blockDurationMs: 60 * 1000,
  },

  // Session creation: 10 per hour
  SESSION_CREATE: {
    maxAttempts: 10,
    windowMs: 60 * 60 * 1000,
    blockDurationMs: 10 * 60 * 1000,
  },

  // Registration: 3 attempts per hour
  REGISTRATION: {
    maxAttempts: 3,
    windowMs: 60 * 60 * 1000,
    blockDurationMs: 60 * 60 * 1000,
  },
};

/**
 * Helper function to create rate limit key
 */
export function createRateLimitKey(action: string, identifier: string): string {
  return `${action}:${identifier}`;
}
