-- ============================================================
-- COMPLETE DATABASE SCHEMA - ORIGINAL (NO USERNAME)
-- ============================================================
-- This is the complete, original database schema
-- Run this in Supabase SQL Editor to reset everything
-- ============================================================

-- 1. SETUP AWAL
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Fungsi: Tetapkan updated_at secara automatik
CREATE OR REPLACE FUNCTION public.set_current_timestamp_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

--- 2. TABEL PENGGUNA (PROFILES)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  email TEXT UNIQUE,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Trigger for profiles
DROP TRIGGER IF EXISTS set_updated_at_on_profiles ON public.profiles;
CREATE TRIGGER set_updated_at_on_profiles
  BEFORE UPDATE ON public.profiles
  FOR EACH ROW
  EXECUTE FUNCTION public.set_current_timestamp_updated_at();

-- RLS & Policies for profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can view own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON public.profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.profiles;
CREATE POLICY "Users can view own profile" ON public.profiles FOR SELECT USING (auth.uid() = id);
CREATE POLICY "Users can update own profile" ON public.profiles FOR UPDATE USING (auth.uid() = id);
CREATE POLICY "Users can insert own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = id);

--- 3. TABEL KEUTAMAAN PENGGUNA (USER PREFERENCES)
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID PRIMARY KEY REFERENCES public.profiles(id) ON DELETE CASCADE, -- Merujuk public.profiles
  voice_enabled BOOLEAN DEFAULT TRUE NOT NULL,
  language TEXT DEFAULT 'en' NOT NULL,
  auto_save_history BOOLEAN DEFAULT TRUE NOT NULL,
  theme TEXT DEFAULT 'light' NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- Trigger for user_preferences
DROP TRIGGER IF EXISTS set_updated_at_on_user_preferences ON public.user_preferences;
CREATE TRIGGER set_updated_at_on_user_preferences
  BEFORE UPDATE ON public.user_preferences
  FOR EACH ROW
  EXECUTE FUNCTION public.set_current_timestamp_updated_at();

-- RLS & Policies for user_preferences
ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own preferences" ON public.user_preferences;
CREATE POLICY "Users can manage own preferences" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

--- 4. TABEL SESI TERJEMAHAN (TRANSLATION SESSIONS)
CREATE TABLE IF NOT EXISTS public.translation_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL, -- Merujuk public.profiles
  session_name TEXT NOT NULL,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL,
  ended_at TIMESTAMP WITH TIME ZONE,
  translation_count INTEGER DEFAULT 0 NOT NULL,
  average_confidence NUMERIC(5, 2)
);

-- RLS & Policies for translation_sessions
ALTER TABLE public.translation_sessions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own sessions" ON public.translation_sessions;
CREATE POLICY "Users can manage own sessions" ON public.translation_sessions
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

--- 5. TABEL SEJARAH TERJEMAHAN (TRANSLATION HISTORY)
CREATE TABLE IF NOT EXISTS public.translation_history (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL, -- Merujuk public.profiles
  session_id UUID REFERENCES public.translation_sessions(id) ON DELETE SET NULL, -- SET NULL jika sesi dipadam
  hand_sign TEXT NOT NULL,
  finger_gesture TEXT,
  full_translation TEXT NOT NULL,
  confidence NUMERIC(3, 0) NOT NULL CHECK (confidence BETWEEN 0 AND 100),
  voice_played BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW() NOT NULL
);

-- RLS & Policies for translation_history
ALTER TABLE public.translation_history ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Users can manage own translations" ON public.translation_history;
CREATE POLICY "Users can manage own translations" ON public.translation_history
  FOR ALL USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

--- 6. VIEW dan TRIGGER
CREATE OR REPLACE VIEW public.translation_history_with_sessions AS
SELECT
  th.*,
  ts.session_name,
  ts.started_at AS session_started_at
FROM public.translation_history th
LEFT JOIN public.translation_sessions ts ON th.session_id = ts.id;

-- Function to automatically create profile and preferences on user signup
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

-- Trigger to create profile on signup
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================
-- VERIFICATION QUERIES
-- ============================================================
-- Run these after the above script to verify everything works

-- Check profiles table structure
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'profiles'
ORDER BY ordinal_position;

-- Check if trigger exists
SELECT trigger_name, event_manipulation, event_object_table
FROM information_schema.triggers
WHERE trigger_name = 'on_auth_user_created';

-- Check existing profiles
SELECT id, email, full_name, created_at
FROM public.profiles
ORDER BY created_at DESC;
