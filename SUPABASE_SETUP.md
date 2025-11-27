# Supabase Setup Instructions

## Your Supabase Project Details
- **Project ID**: mgdsyhmmxrpldoizyhph
- **URL**: https://mgdsyhmmxrpldoizyhph.supabase.co
- **Dashboard**: https://supabase.com/dashboard/project/mgdsyhmmxrpldoizyhph

## Required Setup Steps

### 1. Enable Email Authentication (IMPORTANT!)

Go to: https://supabase.com/dashboard/project/mgdsyhmmxrpldoizyhph/auth/providers

1. Click on **Email** provider
2. Make sure **Enable Email provider** is ON
3. **Disable Email Confirmations** (for development):
   - Scroll down to "Email Confirmations"
   - **UNCHECK** "Enable email confirmations"
   - This allows users to sign up without email verification during development
4. Click **Save**

### 2. Create Database Tables

Go to: https://supabase.com/dashboard/project/mgdsyhmmxrpldoizyhph/editor

Run these SQL commands in the SQL Editor:

```sql
-- Enable UUID extension
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- Create profiles table (linked to auth.users)
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID REFERENCES auth.users(id) PRIMARY KEY,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

-- Enable RLS (Row Level Security) on profiles
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

-- Create policy: Users can view their own profile
CREATE POLICY "Users can view own profile" ON public.profiles
  FOR SELECT USING (auth.uid() = id);

-- Create policy: Users can update their own profile
CREATE POLICY "Users can update own profile" ON public.profiles
  FOR UPDATE USING (auth.uid() = id);

-- Create policy: Users can insert their own profile
CREATE POLICY "Users can insert own profile" ON public.profiles
  FOR INSERT WITH CHECK (auth.uid() = id);

-- Create user_preferences table
CREATE TABLE IF NOT EXISTS public.user_preferences (
  user_id UUID REFERENCES auth.users(id) PRIMARY KEY,
  voice_enabled BOOLEAN DEFAULT true,
  language TEXT DEFAULT 'en',
  auto_save_history BOOLEAN DEFAULT true,
  theme TEXT DEFAULT 'light',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.user_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own preferences" ON public.user_preferences
  FOR ALL USING (auth.uid() = user_id);

-- Create translation_sessions table
CREATE TABLE IF NOT EXISTS public.translation_sessions (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  session_name TEXT,
  started_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  ended_at TIMESTAMP WITH TIME ZONE,
  translation_count INTEGER DEFAULT 0,
  average_confidence NUMERIC
);

ALTER TABLE public.translation_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own sessions" ON public.translation_sessions
  FOR ALL USING (auth.uid() = user_id);

-- Create translation_history table
CREATE TABLE IF NOT EXISTS public.translation_history (
  id UUID DEFAULT uuid_generate_v4() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) NOT NULL,
  session_id UUID REFERENCES public.translation_sessions(id),
  hand_sign TEXT NOT NULL,
  finger_gesture TEXT,
  full_translation TEXT NOT NULL,
  confidence NUMERIC,
  voice_played BOOLEAN DEFAULT false,
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

ALTER TABLE public.translation_history ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage own translations" ON public.translation_history
  FOR ALL USING (auth.uid() = user_id);

-- Create view for translation history with session names
CREATE OR REPLACE VIEW public.translation_history_with_sessions AS
SELECT
  th.*,
  ts.session_name,
  ts.started_at as session_started_at
FROM public.translation_history th
LEFT JOIN public.translation_sessions ts ON th.session_id = ts.id;

-- Function to automatically create profile on user signup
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
```

### 3. Configure Site URL (Optional but recommended)

Go to: https://supabase.com/dashboard/project/mgdsyhmmxrpldoizyhph/auth/url-configuration

1. Set **Site URL** to: `http://localhost:8081` (your frontend URL)
2. Add **Redirect URLs**:
   - `http://localhost:8081`
   - `http://localhost:8081/auth`
   - `http://localhost:8081/translator`

### 4. Test Authentication

After completing the above steps:

1. Start your frontend: `cd frontend && npm run dev`
2. Go to: `http://localhost:8081/auth`
3. Try registering a new account:
   - Email: test@example.com
   - Password: password123
   - Username: testuser
4. You should be logged in immediately (since email confirmation is disabled)
5. Go to Profile page to see your user data

## Troubleshooting

### "Invalid API key" error
- Make sure your `.env` file has the correct `VITE_SUPABASE_PUBLISHABLE_KEY`
- Restart your dev server after changing `.env`

### "Email not confirmed" error
- Make sure you disabled email confirmations in Auth settings (step 1)

### "Row Level Security" errors
- Make sure you ran all the SQL commands in step 2
- RLS policies allow users to only access their own data

### Users can't see their data
- Check that the RLS policies are created correctly
- Make sure the user is logged in (check browser console for auth errors)

## Checking Auth Status in Browser Console

Open browser console and run:
```javascript
// Check current session
supabase.auth.getSession().then(console.log)

// Check current user
supabase.auth.getUser().then(console.log)

// Listen to auth changes
supabase.auth.onAuthStateChange((event, session) => {
  console.log('Auth event:', event)
  console.log('Session:', session)
})
```
