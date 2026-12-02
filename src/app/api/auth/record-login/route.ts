import { NextRequest, NextResponse } from 'next/server';
import { recordLoginAudit } from '@/lib/services/login-audit';
import { checkSharedRateLimit, getClientIp } from '@/lib/services/rate-limit';
import { sanitizeEmail, sanitizeText, verifyCsrfOrigin } from '@/lib/security/sanitize';
import { createClient } from '@/lib/supabase/server';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(req: NextRequest) {
  try {
    // 1. CSRF Protection
    if (!verifyCsrfOrigin(req)) {
      return NextResponse.json({ error: 'Cross-site request rejected.' }, { status: 403 });
    }

    // 2. Shared Rate Limiting (15 audits / min per IP)
    const ip = getClientIp(req);
    const rateCheck = await checkSharedRateLimit(`login-audit-${ip}`, 15, 60 * 1000);
    if (!rateCheck.allowed) {
      return NextResponse.json({ error: 'Rate limit exceeded.' }, { status: 429 });
    }

    const body = await req.json().catch(() => ({}));
    const { email, fullName, userId, authMethod } = body;

    const cleanEmail = sanitizeEmail(email);
    if (!cleanEmail) {
      return NextResponse.json({ error: 'A valid email address is required.' }, { status: 400 });
    }

    const cleanFullName = sanitizeText(fullName, 100);
    const cleanAuthMethod = sanitizeText(authMethod, 40) || 'Email & Password';
    const rawUserAgent = req.headers.get('user-agent') || 'Browser Client';
    const cleanUserAgent = sanitizeText(rawUserAgent, 250);

    const cleanUserId = typeof userId === 'string' && /^[0-9a-f-]{1,64}$/i.test(userId)
      ? userId
      : null;

    // When Supabase is live, verify caller identity server-side before recording login audit
    let verifiedEmail = cleanEmail;
    let verifiedUid = cleanUserId;
    const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
    const isSupabaseLive = Boolean(supabaseUrl && !supabaseUrl.includes('placeholder'));
    if (isSupabaseLive) {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (!user) {
        return NextResponse.json({ error: 'Authentication required to record login.' }, { status: 401 });
      }
      verifiedUid = user.id;
      verifiedEmail = user.email || cleanEmail;
    } else if (process.env.NODE_ENV === 'production') {
      return NextResponse.json({ error: 'Authentication provider is not configured.' }, { status: 503 });
    }

    const recorded = await recordLoginAudit({
      email: verifiedEmail,
      fullName: cleanFullName || null,
      userId: verifiedUid,
      authMethod: cleanAuthMethod as 'Google OAuth' | 'Email & Password' | 'Phone SMS OTP' | 'Email OTP',
      ipAddress: ip,
      userAgent: cleanUserAgent,
    });

    // Audit endpoint never mints session cookies independently
    return NextResponse.json({ success: true, logId: recorded.id });
  } catch (err: unknown) {
    console.error('Failed to record login audit:', err);
    return NextResponse.json({ error: 'Failed to record login audit due to an unexpected server error.' }, { status: 500 });
  }
}
