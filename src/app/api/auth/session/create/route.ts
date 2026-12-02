import { NextRequest, NextResponse } from 'next/server';
import { createSessionToken, setSessionCookie } from '@/lib/security/session-manager';
import { verifyCsrfOrigin, sanitizeEmail, sanitizeText } from '@/lib/security/sanitize';
import { checkSharedRateLimit, getClientIp } from '@/lib/services/rate-limit';
import { verifyAdminRequest } from '@/lib/security/admin-auth';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

/**
 * POST: Initializes a new server-managed authenticated session upon login.
 * Issues signed HttpOnly session cookie containing creation and activity timestamps.
 * Enforces strict role authorization to prevent privilege escalation.
 */
export async function POST(req: NextRequest) {
  try {
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Cross-site request rejected.' }, { status: 403 });
    }

    const ip = getClientIp(req);
    const rateCheck = await checkSharedRateLimit(`session-create-${ip}`, 20, 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json({ error: 'Too many session requests.' }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));
    const { userId, email, role, rememberMe } = body;

    let cleanUserId = sanitizeText(userId, 64);
    let cleanEmail = sanitizeEmail(email) || 'user@stackup.xyz';
    const isRememberMe = Boolean(rememberMe);

    // Strict Role Separation: Reject unauthorized callers claiming role: 'admin'
    let cleanRole: 'student' | 'admin' = 'student';
    if (role === 'admin') {
      if (!cleanUserId) {
        return NextResponse.json({ error: 'A valid userId is required.' }, { status: 400 });
      }
      const isAuthorizedAdmin = verifyAdminRequest(req);
      if (!isAuthorizedAdmin) {
        return NextResponse.json(
          {
            error: 'Forbidden: Administrator authorization required to create an admin session.',
            code: 'FORBIDDEN_PRIVILEGE_ESCALATION',
          },
          { status: 403 }
        );
      }
      cleanRole = 'admin';
    } else {
      // When Supabase is configured, verify the caller's Supabase identity server-side (cookie or Bearer JWT)
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
      const isSupabaseLive = Boolean(supabaseUrl && !supabaseUrl.includes('placeholder'));
      if (isSupabaseLive) {
        const supabase = await createClient();
        const authHeader = req.headers.get('authorization') || '';
        const bearerJwt = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : undefined;
        const {
          data: { user },
        } = bearerJwt ? await supabase.auth.getUser(bearerJwt) : await supabase.auth.getUser();
        if (!user || (cleanUserId && user.id !== cleanUserId)) {
          return NextResponse.json(
            {
              error: 'Unauthorized: Valid Supabase authentication is required to issue a student session.',
              code: 'UNAUTHORIZED_SESSION_CREATE',
            },
            { status: 401 }
          );
        }
        // Always bind session to verified server-side identity, never trusting browser-supplied email
        cleanUserId = user.id;
        cleanEmail = user.email || cleanEmail;
      } else {
        if (process.env.NODE_ENV === 'production') {
          return NextResponse.json(
            { error: 'Authentication provider is not configured in production.' },
            { status: 503 }
          );
        }
        if (!cleanUserId) {
          return NextResponse.json({ error: 'A valid userId is required.' }, { status: 400 });
        }
      }
    }

    const { token, payload } = createSessionToken({
      userId: cleanUserId,
      email: cleanEmail,
      role: cleanRole,
      rememberMe: isRememberMe,
    });

    const res = NextResponse.json({
      success: true,
      session: {
        userId: payload.userId,
        email: payload.email,
        role: payload.role,
        createdAt: payload.createdAt,
        lastActiveAt: payload.lastActiveAt,
        rememberMe: payload.rememberMe,
      },
    });

    setSessionCookie(res, token, isRememberMe);
    return res;
  } catch (err: unknown) {
    console.error('Session creation error:', err);
    return NextResponse.json(
      { error: 'Failed to create session due to an unexpected server error.' },
      { status: 500 }
    );
  }
}
