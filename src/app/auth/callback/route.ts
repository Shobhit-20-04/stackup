import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import { recordLoginAudit } from '@/lib/services/login-audit';
import { sanitizeRedirectPath } from '@/lib/security/sanitize';
import { createSessionToken, setSessionCookie } from '@/lib/security/session-manager';

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get('code');
  const next = sanitizeRedirectPath(searchParams.get('next'), '/profile');
  const oauthError = searchParams.get('error');
  const oauthErrorDesc = searchParams.get('error_description');

  if (oauthError || oauthErrorDesc) {
    const message = oauthErrorDesc || oauthError || 'Authentication was denied or canceled.';
    return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(message)}`);
  }

  if (code) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.auth.exchangeCodeForSession(code);
      if (!error) {
        // Record real Google OAuth login audit
        let oauthUser: { id?: string; email?: string } | null = null;
        try {
          const { data: userData } = await supabase.auth.getUser();
          if (userData?.user?.email) {
            oauthUser = userData.user;
            const forwarded = request.headers.get('x-forwarded-for');
            const ip = forwarded ? forwarded.split(',')[0].trim() : '::1';
            const userAgent = request.headers.get('user-agent') || 'Google OAuth Client';

            await recordLoginAudit({
              email: userData.user.email,
              fullName: userData.user.user_metadata?.full_name || userData.user.user_metadata?.name || null,
              userId: userData.user.id,
              authMethod: 'Google OAuth',
              ipAddress: ip,
              userAgent,
            });
          }
        } catch {
          // ignore telemetry errors
        }

        const forwardedHost = request.headers.get('x-forwarded-host');
        const isLocalEnv = process.env.NODE_ENV === 'development';
        const appUrlHost = (() => {
          try {
            return process.env.NEXT_PUBLIC_APP_URL ? new URL(process.env.NEXT_PUBLIC_APP_URL).host : null;
          } catch {
            return null;
          }
        })();
        const originHost = (() => {
          try {
            return new URL(origin).host;
          } catch {
            return null;
          }
        })();
        const isAllowedForwardedHost = Boolean(
          forwardedHost &&
            /^[a-z0-9.-]+(?::\d+)?$/i.test(forwardedHost) &&
            (forwardedHost === originHost ||
              forwardedHost === appUrlHost ||
              forwardedHost.endsWith('.vercel.app'))
        );
        const targetUrl = isLocalEnv
          ? `${origin}${next}`
          : isAllowedForwardedHost
            ? `https://${forwardedHost}${next}`
            : `${origin}${next}`;

        const { token: sessionToken } = createSessionToken({
          userId: oauthUser?.id || 'oauth-user',
          email: oauthUser?.email || 'user@stackup.xyz',
          role: 'student',
          rememberMe: false,
        });

        const res = NextResponse.redirect(targetUrl);
        setSessionCookie(res, sessionToken, false);
        return res;
      } else {
        return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(error.message)}`);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Session exchange failed';
      return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent(msg)}`);
    }
  }

  return NextResponse.redirect(`${origin}/login?error=${encodeURIComponent('No authentication code was received.')}`);
}
