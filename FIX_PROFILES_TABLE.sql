-- ============================================================
-- FIX PROFILES TABLE - Add Missing Username Column
-- Run this in Supabase SQL Editor
-- ============================================================

-- STEP 1: Add username column to existing profiles table
-- (Your table already exists but is missing username)
ALTER TABLE public.profiles
ADD COLUMN IF NOT EXISTS username TEXT;

-- STEP 2: Create unique index for username
CREATE UNIQUE INDEX IF NOT EXISTS profiles_username_key
ON public.profiles(username);

-- STEP 3: Create index for faster lookups
CREATE INDEX IF NOT EXISTS idx_profiles_username
ON public.profiles(username)
WHERE username IS NOT NULL;

-- STEP 4: Update existing trigger to include username
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  -- Insert into profiles table with username
  INSERT INTO public.profiles (id, email, full_name, username, avatar_url)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(NEW.raw_user_meta_data->>'full_name', NEW.email),
    COALESCE(NEW.raw_user_meta_data->>'username', SPLIT_PART(NEW.email, '@', 1)),
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;

  -- Insert into user_preferences (if table exists)
  INSERT INTO public.user_preferences (user_id)
  VALUES (NEW.id)
  ON CONFLICT (user_id) DO NOTHING;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- STEP 5: Backfill username for existing users
-- This will extract username from email (part before @)
UPDATE public.profiles
SET username = SPLIT_PART(email, '@', 1)
WHERE username IS NULL;

-- STEP 6: Enable RLS if not already enabled
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- STEP 7: Update RLS policies (recreate to be safe)
DROP POLICY IF EXISTS "Users can view all profiles" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;

-- Only the owner can read their profile (it contains their email).
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  TO authenticated
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON public.profiles FOR INSERT
  WITH CHECK (auth.uid() = id);

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================

-- Check if username column now exists and has data
SELECT
  id,
  email,
  username,
  full_name,
  avatar_url,
  created_at
FROM public.profiles
ORDER BY created_at DESC;

-- Count total profiles
SELECT COUNT(*) as total_profiles FROM public.profiles;

-- Check for any NULL usernames (should be 0)
SELECT COUNT(*) as profiles_without_username
FROM public.profiles
WHERE username IS NULL;

-- ============================================================
-- SUCCESS!
-- If the queries above show usernames populated, you're done!
-- ============================================================
