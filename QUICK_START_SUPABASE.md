# Quick Start: Supabase Setup (5 Minutes)

## The Problem
Your old Supabase project (`ocglnqgzlbzsjmvmhmqx`) doesn't exist or was deleted.

## The Solution
Create a NEW Supabase project (it's free and takes 5 minutes!)

---

## Step-by-Step Instructions

### 1. Create Supabase Project (2 minutes)

```
👉 Go to: https://app.supabase.com
👉 Click: "New Project" button
👉 Fill in:
   - Organization: Select your organization
   - Name: sign-language-translator
   - Database Password: [Create strong password - SAVE IT!]
   - Region: [Choose closest to you]
👉 Click: "Create new project"
👉 Wait 2-3 minutes ⏳
```

### 2. Get Your Credentials (1 minute)

Once project is ready:

```
👉 Go to: Settings (⚙️) → API
👉 Copy these 3 values:

   1. Project URL:
      Example: https://abcdefghijklmnop.supabase.co

   2. Project anon public key:
      Example: eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
      (This is a LONG string - copy ALL of it)

   3. Project Reference ID:
      Example: abcdefghijklmnop
      (This is in the URL or Settings → General)
```

### 3. Update Your .env File (30 seconds)

Open: `C:\Users\hilmanxz\Documents\FYP\frontend\.env`

Replace with YOUR credentials:

```env
VITE_SUPABASE_PROJECT_ID="YOUR_PROJECT_REF"
VITE_SUPABASE_PUBLISHABLE_KEY="YOUR_LONG_ANON_KEY"
VITE_SUPABASE_URL="https://YOUR_PROJECT_REF.supabase.co"
```

**IMPORTANT:** Remove the old values completely!

### 4. Setup Database Tables (1 minute)

```
👉 In Supabase Dashboard: SQL Editor (left sidebar)
👉 Click: "New Query"
👉 Open file: supabase_setup.sql (in your project root)
👉 Copy ALL the SQL code (it's long - scroll to the bottom!)
👉 Paste into Supabase SQL Editor
👉 Click: "Run" button (or Ctrl+Enter)
👉 You should see: "Success. No rows returned" ✅
```

### 5. Verify Setup (30 seconds)

```
👉 In Supabase Dashboard: Table Editor (left sidebar)
👉 You should see 4 tables:
   ✅ profiles
   ✅ user_preferences
   ✅ translation_history
   ✅ translation_sessions

If you see these, you're done! 🎉
```

### 6. Restart Your Frontend (IMPORTANT!)

```bash
# In your terminal, stop the frontend with Ctrl+C
# Then restart it:
cd frontend
npm run dev
```

**Why?** The .env file only loads when the app starts!

### 7. Test It (1 minute)

```
👉 Go to: http://localhost:5173/auth
👉 Sign up with a test email (e.g., test@example.com)
👉 Create a password
👉 You should be logged in! ✅

Then:
👉 Go to Translator page
👉 Start camera and translation
👉 Show hand gestures
👉 Go to History page
👉 You should see your translations saved! 🎉
```

---

## Visual Checklist

Copy this checklist and check off as you go:

```
Setup Checklist:
[ ] 1. Created new Supabase project at app.supabase.com
[ ] 2. Copied Project URL from Settings → API
[ ] 3. Copied anon public key from Settings → API
[ ] 4. Updated frontend/.env with new credentials
[ ] 5. Ran supabase_setup.sql in SQL Editor
[ ] 6. Verified 4 tables exist in Table Editor
[ ] 7. Restarted frontend dev server (npm run dev)
[ ] 8. Signed up for new account at /auth page
[ ] 9. Tested translation saving
[ ] 10. Checked History page shows translations
```

---

## Common Mistakes to Avoid

❌ **Mistake 1**: Copying the wrong API key
✅ **Fix**: Copy the **anon public** key, NOT the service_role key

❌ **Mistake 2**: Forgetting to restart frontend
✅ **Fix**: Always restart after changing .env (Ctrl+C then `npm run dev`)

❌ **Mistake 3**: Not running the full SQL migration
✅ **Fix**: Make sure you scroll to the bottom of supabase_setup.sql and copy EVERYTHING

❌ **Mistake 4**: Trying to login with old account
✅ **Fix**: Old accounts don't exist in new project. Sign up again!

❌ **Mistake 5**: Extra quotes in .env file
✅ **Fix**: Use double quotes like this: `VITE_SUPABASE_URL="https://xxx.supabase.co"`

---

## Quick Verification Commands

After setup, run these in browser console (F12):

```javascript
// Check if Supabase is connected
console.log(window.location.origin);

// Check environment variables (should show your new project)
// Go to: http://localhost:5173
// Open console and type:
import.meta.env.VITE_SUPABASE_URL
// Should show your new Supabase URL
```

---

## Need Help?

### Project URL not working?
- Make sure it starts with `https://`
- Should end with `.supabase.co`
- No spaces or extra characters

### Can't find API key?
- Go to Settings → API (not Settings → General)
- Look for "Project API keys" section
- Copy the key under "anon" "public" (NOT "service_role")

### SQL migration failed?
- Make sure you copied the ENTIRE file
- Check for any error messages in red
- Try copying again (sometimes copy/paste fails)

### Frontend not connecting?
- Check browser console for errors (F12)
- Make sure dev server restarted
- Try clearing browser cache (Ctrl+Shift+Del)

---

## Success! What Now?

Once everything works:

1. ✅ Your translations are being saved to YOUR database
2. ✅ Only YOU can see your data (Row Level Security)
3. ✅ History page works with real data
4. ✅ Export to CSV works
5. ✅ Statistics are calculated from real data

Your app is now production-ready with a real database! 🚀

---

## One-Liner Summary

```
Create project → Copy credentials → Update .env → Run SQL → Restart frontend → Sign up → Test
```

Total time: **~5 minutes** ⏱️

Good luck! 🎉
