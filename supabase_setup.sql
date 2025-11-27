-- ============================================================
-- Supabase Database Schema for Sign Language Translator
-- ============================================================
-- Run this SQL in your Supabase SQL Editor
-- https://app.supabase.com/project/ocglnqgzlbzsjmvmhmqx/editor
-- ============================================================

-- Enable UUID extension (if not already enabled)
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- ============================================================
-- 1. USER PROFILES TABLE
-- ============================================================
-- Extends Supabase auth.users with additional profile data
CREATE TABLE IF NOT EXISTS public.profiles (
    id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    email TEXT,
    full_name TEXT,
    avatar_url TEXT,
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Policies: Users can only view and update their own profile
CREATE POLICY "Users can view own profile"
    ON public.profiles FOR SELECT
    USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
    ON public.profiles FOR UPDATE
    USING (auth.uid() = id);

-- Automatically create profile when user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
    INSERT INTO public.profiles (id, email, full_name)
    VALUES (NEW.id, NEW.email, NEW.raw_user_meta_data->>'full_name');
    RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger to create profile on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
    AFTER INSERT ON auth.users
    FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- 2. USER PREFERENCES TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.user_preferences (
    user_id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
    voice_enabled BOOLEAN DEFAULT TRUE,
    language TEXT DEFAULT 'en-US',
    auto_save_history BOOLEAN DEFAULT TRUE,
    theme TEXT DEFAULT 'light',
    created_at TIMESTAMPTZ DEFAULT NOW(),
    updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Enable Row Level Security
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own preferences"
    ON public.user_preferences FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own preferences"
    ON public.user_preferences FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own preferences"
    ON public.user_preferences FOR UPDATE
    USING (auth.uid() = user_id);

-- ============================================================
-- 3. TRANSLATION HISTORY TABLE
-- ============================================================
CREATE TABLE IF NOT EXISTS public.translation_history (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    session_id UUID,
    hand_sign TEXT NOT NULL,
    finger_gesture TEXT,
    full_translation TEXT NOT NULL,
    confidence INTEGER CHECK (confidence >= 0 AND confidence <= 100),
    voice_played BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_translation_history_user_id ON public.translation_history(user_id);
CREATE INDEX IF NOT EXISTS idx_translation_history_session_id ON public.translation_history(session_id);
CREATE INDEX IF NOT EXISTS idx_translation_history_created_at ON public.translation_history(created_at DESC);

-- Enable Row Level Security
ALTER TABLE public.translation_history ENABLE ROW LEVEL SECURITY;

-- Policies: Users can only view and insert their own translation history
CREATE POLICY "Users can view own translation history"
    ON public.translation_history FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own translation history"
    ON public.translation_history FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own translation history"
    ON public.translation_history FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================================
-- 4. TRANSLATION SESSIONS TABLE
-- ============================================================
-- Groups translations into sessions (e.g., "Morning Session")
CREATE TABLE IF NOT EXISTS public.translation_sessions (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
    session_name TEXT,
    started_at TIMESTAMPTZ DEFAULT NOW(),
    ended_at TIMESTAMPTZ,
    translation_count INTEGER DEFAULT 0,
    average_confidence DECIMAL(5,2)
);

-- Create indexes
CREATE INDEX IF NOT EXISTS idx_translation_sessions_user_id ON public.translation_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_translation_sessions_started_at ON public.translation_sessions(started_at DESC);

-- Enable Row Level Security
ALTER TABLE public.translation_sessions ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Users can view own sessions"
    ON public.translation_sessions FOR SELECT
    USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own sessions"
    ON public.translation_sessions FOR INSERT
    WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own sessions"
    ON public.translation_sessions FOR UPDATE
    USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own sessions"
    ON public.translation_sessions FOR DELETE
    USING (auth.uid() = user_id);

-- ============================================================
-- 5. HELPER FUNCTIONS
-- ============================================================

-- Function to automatically update updated_at timestamp
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = NOW();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Triggers for updated_at
DROP TRIGGER IF EXISTS update_profiles_updated_at ON public.profiles;
CREATE TRIGGER update_profiles_updated_at
    BEFORE UPDATE ON public.profiles
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

DROP TRIGGER IF EXISTS update_preferences_updated_at ON public.user_preferences;
CREATE TRIGGER update_preferences_updated_at
    BEFORE UPDATE ON public.user_preferences
    FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- ============================================================
-- 6. UTILITY VIEWS
-- ============================================================

-- View for translation history with session names
CREATE OR REPLACE VIEW public.translation_history_with_sessions AS
SELECT
    th.id,
    th.user_id,
    th.session_id,
    th.hand_sign,
    th.finger_gesture,
    th.full_translation,
    th.confidence,
    th.voice_played,
    th.created_at,
    COALESCE(ts.session_name, 'Unnamed Session') as session_name,
    ts.started_at as session_started_at
FROM public.translation_history th
LEFT JOIN public.translation_sessions ts ON th.session_id = ts.id
ORDER BY th.created_at DESC;

-- ============================================================
-- 7. SAMPLE DATA (Optional - for testing)
-- ============================================================

-- Uncomment below to insert sample data after user signup
/*
-- Insert sample preferences (replace USER_ID with actual UUID)
INSERT INTO public.user_preferences (user_id, voice_enabled, language)
VALUES ('YOUR_USER_ID_HERE', true, 'en-US');

-- Insert sample session
INSERT INTO public.translation_sessions (user_id, session_name, translation_count, average_confidence)
VALUES ('YOUR_USER_ID_HERE', 'Test Session', 3, 90.5);

-- Insert sample translation history
INSERT INTO public.translation_history (user_id, hand_sign, finger_gesture, full_translation, confidence, voice_played)
VALUES
    ('YOUR_USER_ID_HERE', 'Hello', 'Wave', 'Hello (Wave)', 95, true),
    ('YOUR_USER_ID_HERE', 'Thank you', '', 'Thank you', 92, true),
    ('YOUR_USER_ID_HERE', 'A', '', 'A', 88, false);
*/

-- ============================================================
-- 8. VERIFICATION QUERIES
-- ============================================================
-- Run these to verify the setup

-- Check all tables
SELECT table_name
FROM information_schema.tables
WHERE table_schema = 'public'
AND table_type = 'BASE TABLE';

-- Check RLS policies
SELECT schemaname, tablename, policyname, permissive, roles, cmd, qual
FROM pg_policies
WHERE schemaname = 'public';

-- ============================================================
-- SETUP COMPLETE!
-- ============================================================
-- Next steps:
-- 1. Run this entire SQL script in Supabase SQL Editor
-- 2. Update your TypeScript types (see types_update.ts)
-- 3. Test by signing up a user and checking if profile is created
-- ============================================================
