-- ============================================
-- Learning Progress Table for BIM Translator
-- ============================================
-- Purpose: Track user progress through learning lessons
-- Run this in: Supabase Dashboard > SQL Editor
-- ============================================

-- Drop existing table if you need to reset
-- DROP TABLE IF EXISTS learning_progress CASCADE;

-- Create learning_progress table
CREATE TABLE IF NOT EXISTS learning_progress (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  lesson_id TEXT NOT NULL,
  category_id TEXT NOT NULL,
  completed BOOLEAN DEFAULT false,
  completed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT now(),

  -- Ensure each user can only have one progress record per lesson
  UNIQUE(user_id, lesson_id)
);

-- Create indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_learning_progress_user_id
  ON learning_progress(user_id);

CREATE INDEX IF NOT EXISTS idx_learning_progress_category
  ON learning_progress(category_id);

CREATE INDEX IF NOT EXISTS idx_learning_progress_completed
  ON learning_progress(completed)
  WHERE completed = true;

-- Enable Row Level Security
ALTER TABLE learning_progress ENABLE ROW LEVEL SECURITY;

-- Drop existing policies if recreating
DROP POLICY IF EXISTS "Users can view own learning progress" ON learning_progress;
DROP POLICY IF EXISTS "Users can insert own learning progress" ON learning_progress;
DROP POLICY IF EXISTS "Users can update own learning progress" ON learning_progress;

-- RLS Policy: Users can view their own progress
CREATE POLICY "Users can view own learning progress"
ON learning_progress FOR SELECT
TO authenticated
USING (auth.uid() = user_id);

-- RLS Policy: Users can insert their own progress
CREATE POLICY "Users can insert own learning progress"
ON learning_progress FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = user_id);

-- RLS Policy: Users can update their own progress
CREATE POLICY "Users can update own learning progress"
ON learning_progress FOR UPDATE
TO authenticated
USING (auth.uid() = user_id);

-- Create function to update updated_at timestamp
CREATE OR REPLACE FUNCTION update_learning_progress_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger to auto-update updated_at
DROP TRIGGER IF EXISTS update_learning_progress_timestamp ON learning_progress;
CREATE TRIGGER update_learning_progress_timestamp
BEFORE UPDATE ON learning_progress
FOR EACH ROW
EXECUTE FUNCTION update_learning_progress_updated_at();

-- ============================================
-- Verification Queries (Optional - for testing)
-- ============================================

-- Check if table was created successfully
SELECT
  table_name,
  column_name,
  data_type
FROM information_schema.columns
WHERE table_name = 'learning_progress'
ORDER BY ordinal_position;

-- Check if indexes were created
SELECT indexname, indexdef
FROM pg_indexes
WHERE tablename = 'learning_progress';

-- Check if RLS policies were created
SELECT policyname, permissive, roles, cmd
FROM pg_policies
WHERE tablename = 'learning_progress';

-- ============================================
-- Sample Data (Optional - for testing)
-- ============================================

-- Insert sample progress for testing
-- Replace 'your-user-id-here' with actual user ID from auth.users
/*
INSERT INTO learning_progress (user_id, lesson_id, category_id, completed, completed_at)
VALUES
  ('your-user-id-here', 'alphabet-1', 'alphabet', true, now()),
  ('your-user-id-here', 'greetings-1', 'greetings', true, now()),
  ('your-user-id-here', 'alphabet-2', 'alphabet', false, null);
*/

-- ============================================
-- Query Examples
-- ============================================

-- Get all completed lessons for a user
/*
SELECT
  lesson_id,
  category_id,
  completed_at
FROM learning_progress
WHERE user_id = 'your-user-id-here'
  AND completed = true
ORDER BY completed_at DESC;
*/

-- Count completed lessons by category
/*
SELECT
  category_id,
  COUNT(*) as completed_count
FROM learning_progress
WHERE user_id = 'your-user-id-here'
  AND completed = true
GROUP BY category_id;
*/

-- Get overall progress percentage
/*
WITH total_lessons AS (
  SELECT 10 as total  -- Update this with actual total lesson count
),
completed_lessons AS (
  SELECT COUNT(*) as completed
  FROM learning_progress
  WHERE user_id = 'your-user-id-here'
    AND completed = true
)
SELECT
  completed,
  total,
  ROUND((completed::numeric / total::numeric) * 100, 2) as progress_percentage
FROM completed_lessons, total_lessons;
*/

-- ============================================
-- SUCCESS!
-- ============================================
-- Table created: learning_progress
-- Indexes created: 3 indexes for performance
-- RLS enabled: Users can only see/modify their own data
-- Trigger created: Auto-updates updated_at timestamp
-- ============================================
