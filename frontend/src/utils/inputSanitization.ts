/**
 * Input Sanitization Utility
 * Protects against XSS, Script Injection, and HTML Injection attacks
 */

/**
 * Sanitize text input to prevent XSS attacks
 * Removes dangerous HTML tags and JavaScript
 */
export function sanitizeText(input: string): string {
  if (!input || typeof input !== 'string') return '';

  // Remove all HTML tags
  let sanitized = input.replace(/<[^>]*>/g, '');

  // Remove JavaScript event handlers
  sanitized = sanitized.replace(/on\w+\s*=\s*["'][^"']*["']/gi, '');

  // Remove javascript: protocol
  sanitized = sanitized.replace(/javascript:/gi, '');

  // Remove data: protocol (can be used for XSS)
  sanitized = sanitized.replace(/data:/gi, '');

  // Remove vbscript: protocol
  sanitized = sanitized.replace(/vbscript:/gi, '');

  // Escape special characters
  sanitized = sanitized
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;')
    .replace(/\//g, '&#x2F;');

  // Remove any remaining script tags
  sanitized = sanitized.replace(/<script[^>]*>.*?<\/script>/gi, '');

  // Remove any remaining style tags
  sanitized = sanitized.replace(/<style[^>]*>.*?<\/style>/gi, '');

  return sanitized.trim();
}

/**
 * Sanitize translation text specifically
 * Allows some basic formatting but removes dangerous content
 */
export function sanitizeTranslationText(text: string): string {
  if (!text || typeof text !== 'string') return '';

  // First, apply basic sanitization
  let sanitized = sanitizeText(text);

  // Additional validation for translation text
  // Ensure it's not too long (prevent DoS)
  const MAX_TRANSLATION_LENGTH = 500;
  if (sanitized.length > MAX_TRANSLATION_LENGTH) {
    sanitized = sanitized.substring(0, MAX_TRANSLATION_LENGTH);
  }

  // Remove multiple consecutive spaces
  sanitized = sanitized.replace(/\s+/g, ' ');

  // Remove leading/trailing whitespace
  sanitized = sanitized.trim();

  return sanitized;
}

/**
 * Validate and sanitize confidence score
 * Ensures it's a valid number between 0 and 100
 */
export function validateConfidenceScore(score: any): number {
  // Convert to number
  const numScore = Number(score);

  // Check if it's a valid number
  if (isNaN(numScore) || !isFinite(numScore)) {
    return 0;
  }

  // Clamp between 0 and 100
  return Math.max(0, Math.min(100, Math.round(numScore)));
}

/**
 * Sanitize session name
 * Removes dangerous characters but allows basic naming
 */
export function sanitizeSessionName(name: string): string {
  if (!name || typeof name !== 'string') {
    return `Session ${new Date().toLocaleString()}`;
  }

  // Apply basic sanitization
  let sanitized = sanitizeText(name);

  // Limit length
  const MAX_SESSION_NAME_LENGTH = 100;
  if (sanitized.length > MAX_SESSION_NAME_LENGTH) {
    sanitized = sanitized.substring(0, MAX_SESSION_NAME_LENGTH);
  }

  // If empty after sanitization, use default
  if (!sanitized.trim()) {
    return `Session ${new Date().toLocaleString()}`;
  }

  return sanitized;
}

/**
 * Validate and sanitize username
 * Only allows alphanumeric characters, underscores, and hyphens
 */
export function sanitizeUsername(username: string): string {
  if (!username || typeof username !== 'string') return '';

  // Remove any characters that aren't alphanumeric, underscore, or hyphen
  let sanitized = username.replace(/[^a-zA-Z0-9_-]/g, '');

  // Limit length
  const MAX_USERNAME_LENGTH = 30;
  if (sanitized.length > MAX_USERNAME_LENGTH) {
    sanitized = sanitized.substring(0, MAX_USERNAME_LENGTH);
  }

  return sanitized.toLowerCase().trim();
}

/**
 * Validate email format
 */
export function validateEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;

  // Basic email regex
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

/**
 * Sanitize gesture name (hand sign or finger gesture)
 */
export function sanitizeGestureName(gesture: string): string {
  if (!gesture || typeof gesture !== 'string') return '';

  // Apply basic sanitization
  let sanitized = sanitizeText(gesture);

  // Limit length
  const MAX_GESTURE_LENGTH = 50;
  if (sanitized.length > MAX_GESTURE_LENGTH) {
    sanitized = sanitized.substring(0, MAX_GESTURE_LENGTH);
  }

  return sanitized;
}

/**
 * Check if input contains potential XSS attack patterns
 */
export function containsXSSPattern(input: string): boolean {
  if (!input || typeof input !== 'string') return false;

  const xssPatterns = [
    /<script/i,
    /javascript:/i,
    /on\w+\s*=/i,
    /<iframe/i,
    /<object/i,
    /<embed/i,
    /eval\(/i,
    /expression\(/i,
    /vbscript:/i,
    /data:text\/html/i,
  ];

  return xssPatterns.some(pattern => pattern.test(input));
}

/**
 * Sanitize object properties recursively
 * Useful for sanitizing entire form data objects
 */
export function sanitizeObject<T extends Record<string, any>>(obj: T): T {
  const sanitized: any = {};

  for (const [key, value] of Object.entries(obj)) {
    if (typeof value === 'string') {
      sanitized[key] = sanitizeText(value);
    } else if (typeof value === 'number') {
      sanitized[key] = value;
    } else if (typeof value === 'boolean') {
      sanitized[key] = value;
    } else if (value === null || value === undefined) {
      sanitized[key] = value;
    } else if (typeof value === 'object' && !Array.isArray(value)) {
      sanitized[key] = sanitizeObject(value);
    } else {
      // Skip arrays and other types
      sanitized[key] = value;
    }
  }

  return sanitized as T;
}

/**
 * Log security warnings (for development)
 */
export function logSecurityWarning(context: string, input: string): void {
  if (containsXSSPattern(input)) {
    console.warn(`[SECURITY WARNING] Potential XSS detected in ${context}:`, input);
  }
}
