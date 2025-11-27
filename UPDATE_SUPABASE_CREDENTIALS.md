# How to Update Supabase Credentials

## Step 1: Create New Supabase Project

1. Go to https://app.supabase.com
2. Click "New Project"
3. Fill in details:
   - Name: `sign-language-translator`
   - Database Password: (create a strong password and SAVE IT!)
   - Region: Choose closest to your location
4. Click "Create new project"
5. Wait 2-3 minutes for setup

## Step 2: Get Your Credentials

After project is created:

1. In your Supabase Dashboard, go to **Settings** (gear icon) → **API**
2. Copy the following values:

   - **Project URL**: `https://YOUR_PROJECT_REF.supabase.co`
   - **Project anon public key**: `eyJhbGciOi...` (long string)
   - **Project Reference ID**: Found in URL or Settings → General

## Step 3: Update Your `.env` File

Open `frontend/.env` and replace with your new credentials:

```env
VITE_SUPABASE_PROJECT_ID="YOUR_PROJECT_REF"
VITE_SUPABASE_PUBLISHABLE_KEY="YOUR_ANON_PUBLIC_KEY"
VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
```

**Example:**
```env
VITE_SUPABASE_PROJECT_ID="abcdefghijklmnop"
VITE_SUPABASE_PUBLISHABLE_KEY="eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImFiY2RlZmdoaWprbG1ub3AiLCJyb2xlIjoiYW5vbiIsImlhdCI6MTcwMDAwMDAwMCwiZXhwIjoyMDE1NTc2MDAwfQ.XXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX"
VITE_SUPABASE_URL="https://abcdefghijklmnop.supabase.co"
```

## Step 4: Run the SQL Migration

1. In Supabase Dashboard, go to **SQL Editor** (left sidebar)
2. Click **New Query**
3. Open the file `supabase_setup.sql` from your project root
4. Copy ALL the SQL code
5. Paste it into the Supabase SQL Editor
6. Click **Run** (or press Ctrl+Enter)
7. You should see: "Success. No rows returned"

## Step 5: Verify Setup

1. Go to **Table Editor** (left sidebar)
2. You should see 4 tables:
   - `profiles`
   - `user_preferences`
   - `translation_history`
   - `translation_sessions`

## Step 6: Test Your App

1. **Restart your frontend** (important for env vars to load):
   ```bash
   # Stop the dev server (Ctrl+C)
   cd frontend
   npm run dev
   ```

2. **Test authentication**:
   - Go to http://localhost:5173/auth
   - Sign up with a test email
   - You should be redirected to the app

3. **Test translation saving**:
   - Start camera and translation
   - Show hand gestures
   - Check if translations are being saved

4. **Verify in Supabase**:
   - Go to Supabase Dashboard → **Table Editor**
   - Click `translation_history` table
   - You should see your translations!

## Troubleshooting

### "Invalid API key"
- Make sure you copied the **anon public** key, not the service_role key
- Check for extra spaces or quotes in the .env file
- Restart your dev server after changing .env

### "Failed to fetch"
- Check if the VITE_SUPABASE_URL is correct
- Make sure it starts with `https://`
- Verify your internet connection

### "User not authenticated"
- Sign up for a new account in your new project
- Old accounts from the previous project won't work
- Clear browser localStorage and try again

### Tables not created
- Make sure you ran the ENTIRE SQL migration script
- Check Supabase Dashboard → Logs for any errors
- Try running the migration again

## Quick Checklist

- [ ] Created new Supabase project
- [ ] Updated `.env` file with new credentials
- [ ] Restarted frontend dev server
- [ ] Ran SQL migration in Supabase SQL Editor
- [ ] Verified 4 tables exist in Table Editor
- [ ] Signed up for a new account
- [ ] Tested translation saving
- [ ] Checked database has records

## Need Help?

If you're still having issues, check:
1. Browser console for errors
2. Supabase Dashboard → Logs
3. Make sure .env variables start with `VITE_`
4. Verify Supabase project is active (not paused)
