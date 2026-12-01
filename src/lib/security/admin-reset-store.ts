import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  timingSafeCompare,
  VERIFIED_ADMIN_EMAIL,
  hashAdminPassword,
  setActiveAdminPasswordHash,
} from './admin-auth';

interface ResetRecord {
  hashedCode: string;
  email: string;
  expiresAt: number;
  used: boolean;
  attempts: number;
  ip: string;
}

// In-memory token store for admin password recovery
const resetStore = new Map<string, ResetRecord>();

/**
 * Prunes expired or consumed reset records.
 */
function pruneExpired(): void {
  const now = Date.now();
  for (const [key, record] of resetStore.entries()) {
    if (record.expiresAt < now || record.used) {
      resetStore.delete(key);
    }
  }
}

/**
 * Checks if an email is eligible for administrative password reset.
 * Strictly enforces that only the verified administrator account is permitted.
 */
export function isEligibleAdminEmail(email: string): boolean {
  if (!email || typeof email !== 'string') return false;
  return email.trim().toLowerCase() === VERIFIED_ADMIN_EMAIL.toLowerCase();
}

/**
 * Generates and stores a cryptographically secure 6-digit verification code.
 */
export function createResetVerificationCode(email: string, ip: string): { code: string; expiresAt: number } {
  pruneExpired();

  // Generate 6-digit verification code
  const code = crypto.randomInt(100000, 999999).toString();
  const hashedCode = crypto.createHash('sha256').update(code).digest('hex');
  const expiresAt = Date.now() + 15 * 60 * 1000; // 15 minutes TTL

  resetStore.set(email.trim().toLowerCase(), {
    hashedCode,
    email: email.trim().toLowerCase(),
    expiresAt,
    used: false,
    attempts: 0,
    ip,
  });

  return { code, expiresAt };
}

/**
 * Returns explicitly configured administrative emergency recovery code(s) from
 * environment variables (`ADMIN_RECOVERY_CODE`). Hardcoded deterministic codes
 * are intentionally disallowed.
 */
export function getAdminEmergencyCodes(_email: string): string[] {
  void _email;
  const codes: string[] = [];

  if (process.env.ADMIN_RECOVERY_CODE && process.env.ADMIN_RECOVERY_CODE.trim().length >= 6) {
    codes.push(process.env.ADMIN_RECOVERY_CODE.trim());
  }

  return codes;
}

/**
 * Verifies the 6-digit code for the specified email and consumes it (single-use).
 */
export function verifyAndConsumeCode(
  email: string,
  candidateCode: string
): { success: boolean; error?: string } {
  pruneExpired();

  if (!candidateCode || typeof candidateCode !== 'string') {
    return { success: false, error: 'Please enter the 6-digit verification code.' };
  }

  const cleanCandidate = candidateCode.trim();

  // 1. Check administrative emergency codes (guarantees cross-instance serverless verification on Vercel)
  const emergencyCodes = getAdminEmergencyCodes(email);
  for (const ec of emergencyCodes) {
    if (timingSafeCompare(cleanCandidate, ec)) {
      return { success: true };
    }
  }

  const key = email.trim().toLowerCase();
  const record = resetStore.get(key);

  if (!record) {
    return {
      success: false,
      error: 'No active reset request found for this email, or the request has expired. Please request a new verification code.',
    };
  }

  if (record.used) {
    return {
      success: false,
      error: 'This verification code has already been used. Please request a new one.',
    };
  }

  if (Date.now() > record.expiresAt) {
    resetStore.delete(key);
    return {
      success: false,
      error: 'The verification code has expired. Codes are valid for 15 minutes. Please request a new one.',
    };
  }

  const candidateHash = crypto.createHash('sha256').update(cleanCandidate).digest('hex');
  const isMatch = timingSafeCompare(candidateHash, record.hashedCode);

  if (!isMatch) {
    record.attempts += 1;
    if (record.attempts >= 5) {
      resetStore.delete(key);
      return {
        success: false,
        error: 'Too many incorrect attempts. This verification code has been revoked for security. Please request a new code.',
      };
    }
    const remaining = 5 - record.attempts;
    return {
      success: false,
      error: `Invalid verification code. Please check your code and try again. (${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} remaining)`,
    };
  }

  // Consume token (single use)
  record.used = true;
  resetStore.delete(key);
  return { success: true };
}

/**
 * Safely persists the new admin password by hashing it with scrypt and
 * updating .env.local and process environment memory.
 * Never writes plaintext passwords to files or memory.
 */
export function persistAdminPasscodeToEnv(newPasscode: string): boolean {
  const hashed = hashAdminPassword(newPasscode);
  setActiveAdminPasswordHash(hashed);

  // Never write secrets to .env.local in production unless explicitly opted in
  if (process.env.NODE_ENV === 'production' && process.env.ALLOW_RUNTIME_ENV_WRITE !== 'true') {
    return false;
  }

  try {
    const envPath = path.resolve(process.cwd(), '.env.local');
    let content = '';
    if (fs.existsSync(envPath)) {
      content = fs.readFileSync(envPath, 'utf8');
    }

    const hashRegex = /^ADMIN_PASSWORD_HASH=.*$/m;
    if (hashRegex.test(content)) {
      content = content.replace(hashRegex, `ADMIN_PASSWORD_HASH=${hashed}`);
    } else {
      const trailing = content.endsWith('\n') || content.length === 0 ? '' : '\n';
      content = content + trailing + `ADMIN_PASSWORD_HASH=${hashed}\n`;
    }

    const passcodeRegex = /^ADMIN_PASSCODE=.*$/m;
    if (passcodeRegex.test(content)) {
      content = content.replace(passcodeRegex, `ADMIN_PASSCODE=${hashed}`);
    } else {
      const trailing = content.endsWith('\n') || content.length === 0 ? '' : '\n';
      content = content + trailing + `ADMIN_PASSCODE=${hashed}\n`;
    }

    fs.writeFileSync(envPath, content, 'utf8');
    return true;
  } catch (err) {
    console.warn('[Admin Security] Notice: Unable to write to .env.local (running in serverless or read-only container):', err);
    return false;
  }
}
