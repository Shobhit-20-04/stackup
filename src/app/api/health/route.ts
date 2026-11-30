import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

/**
 * GET /api/health
 * Lightweight health check verifying Next.js runtime and Supabase connectivity.
 * Returns 200 when Supabase responds, or 503 if the Supabase project is paused/unreachable.
 */
export async function GET() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured =
    Boolean(supabaseUrl) &&
    !supabaseUrl!.includes('placeholder.supabase.co') &&
    !supabaseUrl!.includes('your-project-id');

  if (!isConfigured) {
    return NextResponse.json(
      {
        ok: false,
        supabase: 'unconfigured',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase.from('profiles').select('id').limit(1);

    if (error) {
      const isPausedOrNetwork =
        error.message?.toLowerCase().includes('fetch failed') ||
        error.message?.toLowerCase().includes('enotfound') ||
        error.message?.toLowerCase().includes('abort');

      return NextResponse.json(
        {
          ok: !isPausedOrNetwork,
          supabase: isPausedOrNetwork ? 'paused_or_unreachable' : 'degraded',
          timestamp: new Date().toISOString(),
        },
        { status: isPausedOrNetwork ? 503 : 200 }
      );
    }

    return NextResponse.json(
      {
        ok: true,
        supabase: 'connected',
        timestamp: new Date().toISOString(),
      },
      { status: 200 }
    );
  } catch {
    return NextResponse.json(
      {
        ok: false,
        supabase: 'paused_or_unreachable',
        timestamp: new Date().toISOString(),
      },
      { status: 503 }
    );
  }
}
