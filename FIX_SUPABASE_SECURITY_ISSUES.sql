-- =========================================================
-- FIX SUPABASE SECURITY ISSUES
-- Run this SQL in: Supabase Dashboard > SQL Editor
-- =========================================================

-- =========================================================
-- FIX #1: Security Definer View Issue
-- Drop and recreate translation_history_with_sessions view
-- with SECURITY INVOKER instead of SECURITY DEFINER
-- =========================================================

-- Drop the existing view
DROP VIEW IF EXISTS public.translation_history_with_sessions;

-- Recreate the view with SECURITY INVOKER (safer)
CREATE VIEW public.translation_history_with_sessions
WITH (security_invoker = true)
AS
SELECT
  th.id,
  th.user_id,
  th.hand_sign,
  th.finger_gesture,
  th.full_translation,
  th.confidence,
  th.voice_played,
  th.session_id,
  th.created_at,
  ts.session_name
FROM translation_history th
LEFT JOIN translation_sessions ts ON th.session_id = ts.id;

-- =========================================================
-- FIX #2: Function Search Path Issues
-- Add search_path to all functions
-- =========================================================

-- Fix update_updated_at_column function
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Fix set_current_timestamp_updated_at function
CREATE OR REPLACE FUNCTION public.set_current_timestamp_updated_at()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$;

-- Fix handle_new_user function
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Create profile entry for new user
  INSERT INTO public.profiles (id, email, created_at, updated_at)
  VALUES (NEW.id, NEW.email, NOW(), NOW());

  RETURN NEW;
END;
$$;

-- =========================================================
-- FIX #3: Enable Leaked Password Protection
-- This must be done in Supabase Dashboard UI:
-- Go to: Authentication > Settings > Enable "Leaked Password Protection"
-- =========================================================

-- =========================================================
-- VERIFICATION QUERIES
-- Run these to verify the fixes worked
-- =========================================================

-- Check view security
SELECT schemaname, viewname, viewowner, definition
FROM pg_views
WHERE viewname = 'translation_history_with_sessions';

-- Check function search paths
SELECT
  proname as function_name,
  prosecdef as is_security_definer,
  proconfig as search_path_config
FROM pg_proc
WHERE proname IN (
  'update_updated_at_column',
  'set_current_timestamp_updated_at',
  'handle_new_user'
);

-- =========================================================
-- NOTES
-- =========================================================

-- ⚠️ IMPORTANT: These security issues are NOT why translations aren't saving!
-- These are separate security recommendations from Supabase.

-- After running this SQL:
-- 1. Refresh Security Advisor page in Supabase
-- 2. Errors should be gone
-- 3. Test translation saving again in your app

-- For the "Leaked Password Protection" warning:
-- 1. Go to: Supabase Dashboard > Authentication > Settings
-- 2. Find "Leaked Password Protection"
-- 3. Enable it
