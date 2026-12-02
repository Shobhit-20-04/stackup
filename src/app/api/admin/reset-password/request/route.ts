import { NextRequest, NextResponse } from 'next/server';
import { checkSharedRateLimit, getClientIp } from '@/lib/services/rate-limit';
import { sanitizeEmail, verifyCsrfOrigin, maskEmail } from '@/lib/security/sanitize';
import { 
  isEligibleAdminEmail, 
  createResetVerificationCodePersistent 
} from '@/lib/security/admin-reset-store';
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    // 1. CSRF Protection
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Cross-site request rejected.' }, { status: 403 });
    }

    // 2. Shared Rate Limiting (3 reset requests per 15 min per IP)
    const ip = getClientIp(req);
    const rateCheck = await checkSharedRateLimit(`admin-reset-req-${ip}`, 3, 15 * 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json(
        {
          error: `Too many password reset requests. Please retry in ${rateCheck.resetInSeconds} seconds.`,
          code: 'RATE_LIMITED',
        },
        { status: 429 }
      );
    }

    const body = await req.json().catch(() => ({}));
    const rawEmail = typeof body?.email === 'string' ? body.email.trim() : '';
    const cleanEmail = sanitizeEmail(rawEmail);

    if (!cleanEmail) {
      return NextResponse.json({ error: 'Please enter a valid email address.' }, { status: 400 });
    }

    // 3. Strict Server-Side Role and Eligibility Restriction
    const isEligible = isEligibleAdminEmail(cleanEmail);

    if (!isEligible) {
      // Return generic response to prevent account enumeration
      return NextResponse.json({
        success: true,
        message: 'If the provided address is registered as an administrator, password recovery instructions have been processed.',
      });
    }

    // 4. Generate Cryptographic 6-Digit Code (persisted across serverless instances)
    const { code, expiresAt } = await createResetVerificationCodePersistent(cleanEmail, ip);

    // 5. Attempt Email Delivery through configured providers
    let emailDispatched = false;
    let providerNotice = '';

    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

    if (supabaseUrl && serviceRoleKey && !serviceRoleKey.includes('placeholder')) {
      try {
        const supabase = createSupabaseAdmin(supabaseUrl, serviceRoleKey, {
          auth: { autoRefreshToken: false, persistSession: false },
        });

        // Resolve validated origin for redirect callback (prevent host-header injection)
        const appUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000';
        const appHost = (() => {
          try {
            return new URL(appUrl).host;
          } catch {
            return null;
          }
        })();
        const rawHost = req.headers.get('x-forwarded-host') || req.headers.get('host');
        const isSafeHost = Boolean(
          rawHost &&
            /^[a-z0-9.-]+(?::\d+)?$/i.test(rawHost) &&
            (rawHost.startsWith('localhost') ||
              rawHost.startsWith('127.0.0.1') ||
              rawHost === appHost ||
              rawHost.endsWith('.vercel.app'))
        );
        const safeOrigin = isSafeHost
          ? `${rawHost!.startsWith('localhost') || rawHost!.startsWith('127.0.0.1') ? 'http' : 'https'}://${rawHost}`
          : appUrl;
        const redirectTo = `${safeOrigin}/auth/callback?next=/admin%3Frecovery%3Dtrue`;

        const { error: resetErr } = await supabase.auth.resetPasswordForEmail(cleanEmail, {
          redirectTo,
        });

        if (!resetErr) {
          emailDispatched = true;
        } else {
          providerNotice = resetErr.message;
        }
      } catch (err: unknown) {
        console.warn('[Admin Reset] Supabase mail dispatch notice:', err);
        providerNotice = err instanceof Error ? err.message : 'Mail service unreachable';
      }
    }

    // Secure audit log (Never exposes plaintext email or credentials to public logs)
    if (process.env.NODE_ENV !== 'production') {
      console.log(`[Admin Security Audit] Password reset code generated for ${maskEmail(cleanEmail)}: [${code}] (Valid until ${new Date(expiresAt).toLocaleTimeString()})`);
    }

    if (emailDispatched) {
      return NextResponse.json({
        success: true,
        message: `Password recovery email dispatched to ${maskEmail(cleanEmail)}. Please check your inbox for the reset link or 6-digit code.`,
        maskedEmail: maskEmail(cleanEmail),
        emailDispatched: true,
      });
    }

    return NextResponse.json({
      success: true,
      message: `Recovery code generated for ${maskEmail(cleanEmail)}. Note: Outbound email service is not configured in this environment. Please enter your administrator verification code directly.`,
      maskedEmail: maskEmail(cleanEmail),
      emailDispatched: false,
      providerNotice: providerNotice || 'Outbound email delivery provider is not configured.',
    });
  } catch (err: unknown) {
    console.error('Password reset request error:', err);
    return NextResponse.json(
      { error: 'An unexpected error occurred while processing the reset request.' },
      { status: 500 }
    );
  }
}
