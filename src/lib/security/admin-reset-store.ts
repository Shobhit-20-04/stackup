import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import {
  timingSafeCompare,
  VERIFIED_ADMIN_EMAIL,
  hashAdminPassword,
  setActiveAdminPasswordHash,
} from './admin-auth';
import { getSupabaseServiceClient } from '@/lib/supabase/service-admin';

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
 * Static/deterministic emergency recovery codes are intentionally disallowed.
 * Always returns an empty array; recovery relies on single-use cryptographic codes.
 */
export function getAdminEmergencyCodes(_email: string): string[] {
  void _email;
  return [];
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
 * Creates a cryptographically random, single-use 6-digit reset code persisted
 * to Supabase (`admin_reset_tokens`) so it works across serverless instances.
 */
export async function createResetVerificationCodePersistent(
  email: string,
  ip: string
): Promise<{ code: string; expiresAt: number }> {
  const { code, expiresAt } = createResetVerificationCode(email, ip);
  const hashedCode = crypto.createHash('sha256').update(code).digest('hex');
  const supabase = getSupabaseServiceClient();
  if (supabase) {
    try {
      await supabase.from('admin_reset_tokens').upsert({
        email: email.trim().toLowerCase(),
        hashed_code: hashedCode,
        expires_at: new Date(expiresAt).toISOString(),
        used: false,
        attempts: 0,
        ip,
        created_at: new Date().toISOString(),
      });
    } catch {
      // Fallback to in-memory record if table not yet migrated
    }
  }
  return { code, expiresAt };
}

/**
 * Atomically verifies and consumes a single-use admin reset code across serverless instances.
 */
export async function verifyAndConsumeCodePersistent(
  email: string,
  candidateCode: string
): Promise<{ success: boolean; error?: string }> {
  if (!candidateCode || typeof candidateCode !== 'string') {
    return { success: false, error: 'Please enter the 6-digit verification code.' };
  }

  const supabase = getSupabaseServiceClient();
  if (supabase) {
    const key = email.trim().toLowerCase();
    try {
      const { data: row, error } = await supabase
        .from('admin_reset_tokens')
        .select('email, hashed_code, expires_at, used, attempts')
        .eq('email', key)
        .maybeSingle();

      if (!error && row) {
        if (row.used) {
          return {
            success: false,
            error: 'This verification code has already been used. Please request a new one.',
          };
        }
        if (new Date(row.expires_at).getTime() < Date.now()) {
          await supabase.from('admin_reset_tokens').delete().eq('email', key);
          return {
            success: false,
            error: 'The verification code has expired. Codes are valid for 15 minutes. Please request a new one.',
          };
        }

        const candidateHash = crypto.createHash('sha256').update(candidateCode.trim()).digest('hex');
        const isMatch = timingSafeCompare(candidateHash, row.hashed_code);

        if (!isMatch) {
          const nextAttempts = (row.attempts || 0) + 1;
          if (nextAttempts >= 5) {
            await supabase.from('admin_reset_tokens').delete().eq('email', key);
            return {
              success: false,
              error: 'Too many incorrect attempts. This verification code has been revoked for security. Please request a new code.',
            };
          }
          await supabase
            .from('admin_reset_tokens')
            .update({ attempts: nextAttempts })
            .eq('email', key);
          const remaining = 5 - nextAttempts;
          return {
            success: false,
            error: `Invalid verification code. Please check your code and try again. (${remaining} ${remaining === 1 ? 'attempt' : 'attempts'} remaining)`,
          };
        }

        // Atomic single-use redemption: only succeeds if used=false
        const { data: consumed } = await supabase
          .from('admin_reset_tokens')
          .update({ used: true })
          .eq('email', key)
          .eq('used', false)
          .select('email');

        if (!consumed || consumed.length === 0) {
          return {
            success: false,
            error: 'This verification code has already been used. Please request a new one.',
          };
        }
        resetStore.delete(key);
        return { success: true };
      }
    } catch {
      // Fall back to in-memory store if admin_reset_tokens table is not yet migrated
    }
  }

  return verifyAndConsumeCode(email, candidateCode);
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
