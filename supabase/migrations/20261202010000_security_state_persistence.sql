-- =============================================================================
-- Migration: Durable Serverless Security State (Rate Limits, Revocations, Admin Reset)
-- All tables enable RLS with zero anon/authenticated policies (service_role only).
-- =============================================================================

-- 1. Shared Rate Limiting Buckets
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
    key TEXT PRIMARY KEY,
    count INTEGER NOT NULL DEFAULT 1,
    reset_at TIMESTAMPTZ NOT NULL,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_buckets_reset_at
    ON public.rate_limit_buckets (reset_at);

ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;

-- Atomic sliding/fixed-window rate limit check
CREATE OR REPLACE FUNCTION public.check_rate_limit_atomic(
    p_key TEXT,
    p_limit INTEGER,
    p_window_ms BIGINT
)
RETURNS TABLE (
    allowed BOOLEAN,
    remaining INTEGER,
    reset_in_seconds INTEGER
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
    v_now TIMESTAMPTZ := clock_timestamp();
    v_new_reset TIMESTAMPTZ := v_now + (p_window_ms || ' milliseconds')::interval;
    v_count INTEGER;
    v_reset_at TIMESTAMPTZ;
BEGIN
    DELETE FROM public.rate_limit_buckets
    WHERE reset_at < v_now - interval '5 minutes'
      AND key <> p_key;

    INSERT INTO public.rate_limit_buckets AS b (key, count, reset_at, updated_at)
    VALUES (p_key, 1, v_new_reset, v_now)
    ON CONFLICT (key) DO UPDATE
    SET
        count = CASE
            WHEN b.reset_at <= v_now THEN 1
            ELSE b.count + 1
        END,
        reset_at = CASE
            WHEN b.reset_at <= v_now THEN v_new_reset
            ELSE b.reset_at
        END,
        updated_at = v_now
    RETURNING b.count, b.reset_at INTO v_count, v_reset_at;

    RETURN QUERY SELECT
        (v_count <= p_limit),
        GREATEST(0, p_limit - v_count),
        GREATEST(1, CEIL(EXTRACT(EPOCH FROM (v_reset_at - v_now)))::INTEGER);
END;
$$;

REVOKE ALL ON FUNCTION public.check_rate_limit_atomic(TEXT, INTEGER, BIGINT) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.check_rate_limit_atomic(TEXT, INTEGER, BIGINT) TO service_role;

-- 2. Persistent Session Revocation Registry
CREATE TABLE IF NOT EXISTS public.revoked_sessions (
    sid TEXT PRIMARY KEY,
    revoked_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_revoked_sessions_expires_at
    ON public.revoked_sessions (expires_at);

ALTER TABLE public.revoked_sessions ENABLE ROW LEVEL SECURITY;

-- 3. Persistent Single-Use Admin Password Reset Tokens
CREATE TABLE IF NOT EXISTS public.admin_reset_tokens (
    email TEXT PRIMARY KEY,
    hashed_code TEXT NOT NULL,
    expires_at TIMESTAMPTZ NOT NULL,
    used BOOLEAN NOT NULL DEFAULT false,
    attempts INTEGER NOT NULL DEFAULT 0,
    ip TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

ALTER TABLE public.admin_reset_tokens ENABLE ROW LEVEL SECURITY;
