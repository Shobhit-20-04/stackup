-- =============================================================================
-- Migration: RLS Tightening & Schema Consistency Hardening
-- 1. Restrict profiles SELECT to owner (auth.uid() = id) so email/phone cannot be scraped.
-- 2. Restrict uploaded_resumes and user_login_logs INSERT to authenticated callers
--    matching their own user_id (server-side service role bypasses RLS when recording audits).
-- =============================================================================

-- 1. Profiles: Drop broad SELECT policies and scope SELECT to owner
DROP POLICY IF EXISTS "Users can view all public profiles" ON public.profiles;
DROP POLICY IF EXISTS "Authenticated users can view public profiles" ON public.profiles;
DROP POLICY IF EXISTS "Allow anon select profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can view their own profile" ON public.profiles;

CREATE POLICY "Users can view their own profile"
    ON public.profiles FOR SELECT
    TO authenticated
    USING (auth.uid() = id);

-- 2. uploaded_resumes: Remove anonymous unrestricted INSERT
DROP POLICY IF EXISTS "Users can insert their own uploaded resumes" ON public.uploaded_resumes;

CREATE POLICY "Users can insert their own uploaded resumes"
    ON public.uploaded_resumes FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid() = user_id);

-- 3. user_login_logs: Remove anonymous unrestricted INSERT
DROP POLICY IF EXISTS "Allow insert login logs" ON public.user_login_logs;

CREATE POLICY "Users can insert their own login logs"
    ON public.user_login_logs FOR INSERT
    TO authenticated
    WITH CHECK (auth.uid()::text = user_id);
