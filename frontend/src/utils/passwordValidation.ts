/**
 * Password Validation Utility
 * Validates password strength based on security requirements
 */

export interface PasswordStrength {
  isValid: boolean;
  strength: 'weak' | 'medium' | 'strong';
  score: number; // 0-100
  checks: {
    minLength: boolean;
    hasUppercase: boolean;
    hasNumber: boolean;
    hasSpecialChar: boolean;
  };
  message: string;
}

/**
 * Validate password strength
 * Requirements:
 * - Minimum 8 characters
 * - At least 1 uppercase letter
 * - At least 1 number
 * - At least 1 special character
 */
export function validatePasswordStrength(password: string): PasswordStrength {
  const checks = {
    minLength: password.length >= 8,
    hasUppercase: /[A-Z]/.test(password),
    hasNumber: /[0-9]/.test(password),
    hasSpecialChar: /[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password),
  };

  // Count how many requirements are met
  const passedChecks = Object.values(checks).filter(Boolean).length;

  // Calculate score (0-100)
  let score = 0;
  if (checks.minLength) score += 25;
  if (checks.hasUppercase) score += 25;
  if (checks.hasNumber) score += 25;
  if (checks.hasSpecialChar) score += 25;

  // Bonus points for extra length
  if (password.length >= 12) score = Math.min(100, score + 10);
  if (password.length >= 16) score = Math.min(100, score + 10);

  // Determine strength level
  let strength: 'weak' | 'medium' | 'strong';
  let message: string;

  if (passedChecks < 2) {
    strength = 'weak';
    message = 'Password terlalu lemah';
  } else if (passedChecks === 2 || passedChecks === 3) {
    strength = 'medium';
    message = 'Password sederhana';
  } else {
    strength = 'strong';
    message = 'Password kuat';
  }

  // Check if all requirements are met
  const isValid = Object.values(checks).every(Boolean);

  return {
    isValid,
    strength,
    score,
    checks,
    message,
  };
}

/**
 * Get human-readable requirements list
 */
export function getPasswordRequirements(): string[] {
  return [
    'Minimum 8 karakter',
    'Sekurang-kurangnya 1 huruf besar (A-Z)',
    'Sekurang-kurangnya 1 nombor (0-9)',
    'Sekurang-kurangnya 1 simbol khas (!@#$%^&*)',
  ];
}

/**
 * Get color for password strength indicator
 */
export function getPasswordStrengthColor(strength: 'weak' | 'medium' | 'strong'): string {
  switch (strength) {
    case 'weak':
      return 'bg-red-500';
    case 'medium':
      return 'bg-yellow-500';
    case 'strong':
      return 'bg-green-500';
  }
}

/**
 * Get text color for password strength
 */
export function getPasswordStrengthTextColor(strength: 'weak' | 'medium' | 'strong'): string {
  switch (strength) {
    case 'weak':
      return 'text-red-600';
    case 'medium':
      return 'text-yellow-600';
    case 'strong':
      return 'text-green-600';
  }
}
