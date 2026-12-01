-- ============================================================
-- ADD USERNAME COLUMN TO PROFILES TABLE (SIMPLE VERSION)
-- ============================================================
-- Execute this SQL in your Supabase Dashboard SQL Editor
--
-- Steps:
-- 1. Go to https://supabase.com/dashboard
-- 2. Select your project
-- 3. Navigate to "SQL Editor" in the left sidebar
-- 4. Click "New query"
-- 5. Paste this entire SQL script
-- 6. Click "Run" (or press Ctrl+Enter)
-- 7. Verify success message
-- ============================================================

-- Step 1: Add username column (nullable, allows NULL for existing users)
ALTER TABLE profiles
ADD COLUMN IF NOT EXISTS username TEXT;

-- Step 2: Create index on username for faster lookups during login
CREATE INDEX IF NOT EXISTS idx_profiles_username ON profiles(username);

-- Step 3: Add UNIQUE constraint (allows NULL values, but if username exists it must be unique)
-- Note: In PostgreSQL, NULL values are considered distinct, so multiple NULLs are allowed
ALTER TABLE profiles
ADD CONSTRAINT profiles_username_unique UNIQUE (username);

-- ============================================================
-- VERIFICATION QUERIES (Run these after the above SQL)
-- ============================================================

-- Check if username column was added successfully
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'profiles' AND column_name = 'username';

-- Check if index was created
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'profiles' AND indexname = 'idx_profiles_username';

-- View all profiles with their usernames
SELECT id, username, email, created_at
FROM profiles
ORDER BY created_at DESC;

-- ============================================================
-- NOTES
-- ============================================================
-- ✅ This script will:
-- 1. Add username column (nullable for existing users)
-- 2. Create index for fast username lookups
-- 3. Ensure usernames are unique when they exist
--
-- ⚠️ About existing users:
-- - Existing users will have NULL username
-- - They can still use the app normally with email login
-- - New users will register with their chosen username
-- - Existing users can update their profile later to add username
--
-- ⚠️ About the login system:
-- - The login code checks profiles table for username
-- - If a user has NULL username, they won't be able to login with username
-- - You may want to update the login code to fallback to email if username not found
-- - OR force existing users to set a username on their next login
--
-- 💡 Optional: Force existing users to set username on next login
--    (You would implement this in the frontend Auth component)
-- ============================================================
