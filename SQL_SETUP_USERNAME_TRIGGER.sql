-- ============================================================
-- SETUP USERNAME TRIGGER FOR AUTOMATIC PROFILE CREATION
-- ============================================================
-- This script creates/updates the trigger that automatically creates
-- a profile when a new user signs up, including the username field
-- ============================================================

-- First, let's check if there's an existing trigger and function
-- You can see existing triggers with:
-- SELECT * FROM information_schema.triggers WHERE trigger_name LIKE '%profile%';

-- ============================================================
-- STEP 1: Create or Replace the Profile Creation Function
-- ============================================================

CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (id, username, email, full_name, avatar_url, created_at, updated_at)
  VALUES (
    NEW.id,
    NEW.raw_user_meta_data->>'username',  -- Get username from signup metadata
    NEW.email,
    NEW.raw_user_meta_data->>'full_name',
    NEW.raw_user_meta_data->>'avatar_url',
    NOW(),
    NOW()
  );
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- ============================================================
-- STEP 2: Create the Trigger (if it doesn't exist)
-- ============================================================

-- First, drop the trigger if it exists (to avoid conflicts)
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;

-- Create the trigger
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- VERIFICATION
-- ============================================================

-- Check if trigger was created
SELECT trigger_name, event_manipulation, event_object_table, action_statement
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- Check if function exists
SELECT routine_name, routine_type
FROM information_schema.routines
WHERE routine_name = 'handle_new_user';

-- ============================================================
-- TEST THE SETUP (optional)
-- ============================================================
-- After running this SQL, try registering a new user from the frontend
-- Then check if the profile was created with username:
--
-- SELECT id, username, email, created_at
-- FROM profiles
-- ORDER BY created_at DESC
-- LIMIT 5;
-- ============================================================

-- ============================================================
-- NOTES
-- ============================================================
-- ✅ This trigger will:
-- 1. Automatically create a profile when a user signs up
-- 2. Copy the username from signup metadata to profiles.username
-- 3. Copy email, full_name, and avatar_url as well
--
-- ⚠️ Important:
-- - The username MUST be passed in the signUp options.data object
-- - Frontend code already does this: options: { data: { username: ... } }
-- - If username is not provided during signup, it will be NULL
--
-- 🔧 If registration still fails:
-- 1. Check browser console for specific error message
-- 2. Check Supabase logs in Dashboard > Logs
-- 3. Verify the trigger is active in Dashboard > Database > Triggers
-- ============================================================
