-- ============================================================
-- RESTORE ORIGINAL DATABASE SCHEMA (Before Username Changes)
-- ============================================================
-- This script restores the database to the original state
-- Execute this in Supabase SQL Editor
-- ============================================================

-- STEP 1: Drop the username-related constraints and column
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS profiles_username_unique;
ALTER TABLE public.profiles DROP CONSTRAINT IF EXISTS username_not_empty;
DROP INDEX IF EXISTS idx_profiles_username;
ALTER TABLE public.profiles DROP COLUMN IF EXISTS username;

-- STEP 2: Recreate the handle_new_user function (original version without username)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, email, full_name)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email)
  );
  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id);

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- STEP 3: Recreate the trigger (in case it was modified)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- VERIFICATION
-- ============================================================

-- Check profiles table structure (username should be gone)
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;

-- Check existing profiles
SELECT id, email, full_name, created_at
FROM public.profiles
ORDER BY created_at DESC;

-- ============================================================
-- NOTES
-- ============================================================
-- ✅ This script removes:
-- - username column from profiles table
-- - username-related constraints and indexes
-- - username logic from handle_new_user function
--
-- ✅ Restored to original:
-- - profiles table with: id, email, full_name, avatar_url, created_at, updated_at
-- - handle_new_user function creates profile with email and full_name only
-- - Registration and login work with email (as before)
--
-- 💡 After running this:
-- - Try registering a new user
-- - Check if profile is created automatically
-- - Login should work with email
-- ============================================================
