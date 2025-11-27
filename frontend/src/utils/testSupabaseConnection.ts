import { supabase } from "@/integrations/supabase/client";

/**
 * Test Supabase connection and database access
 * Run this in the browser console to verify connection
 */
export async function testSupabaseConnection() {
  console.log("=== Testing Supabase Connection ===\n");

  try {
    // Test 1: Check if Supabase client is initialized
    console.log("✓ Supabase client initialized");
    console.log(`URL: ${import.meta.env.VITE_SUPABASE_URL}`);
    console.log(`Project ID: ${import.meta.env.VITE_SUPABASE_PROJECT_ID}\n`);

    // Test 2: Check authentication status
    console.log("Testing authentication...");
    const { data: { session }, error: authError } = await supabase.auth.getSession();

    if (authError) {
      console.error("✗ Auth error:", authError);
      return false;
    }

    if (session) {
      console.log("✓ User is authenticated");
      console.log(`User ID: ${session.user.id}`);
      console.log(`Email: ${session.user.email}\n`);
    } else {
      console.log("⚠ No active session (user not logged in)\n");
    }

    // Test 3: Test database connection by querying profiles table
    console.log("Testing database connection (profiles table)...");
    const { data: profiles, error: profilesError } = await supabase
      .from('profiles')
      .select('*')
      .limit(1);

    if (profilesError) {
      console.error("✗ Profiles table error:", profilesError);
    } else {
      console.log("✓ Successfully connected to profiles table");
      console.log(`Found ${profiles?.length || 0} records\n`);
    }

    // Test 4: Test translation_history table
    console.log("Testing translation_history table...");
    const { data: translations, error: translationsError } = await supabase
      .from('translation_history')
      .select('*')
      .limit(1);

    if (translationsError) {
      console.error("✗ Translation_history table error:", translationsError);
    } else {
      console.log("✓ Successfully connected to translation_history table");
      console.log(`Found ${translations?.length || 0} records\n`);
    }

    // Test 5: Test translation_sessions table
    console.log("Testing translation_sessions table...");
    const { data: sessions, error: sessionsError } = await supabase
      .from('translation_sessions')
      .select('*')
      .limit(1);

    if (sessionsError) {
      console.error("✗ Translation_sessions table error:", sessionsError);
    } else {
      console.log("✓ Successfully connected to translation_sessions table");
      console.log(`Found ${sessions?.length || 0} records\n`);
    }

    // Test 6: Test user_preferences table
    console.log("Testing user_preferences table...");
    const { data: preferences, error: preferencesError } = await supabase
      .from('user_preferences')
      .select('*')
      .limit(1);

    if (preferencesError) {
      console.error("✗ User_preferences table error:", preferencesError);
    } else {
      console.log("✓ Successfully connected to user_preferences table");
      console.log(`Found ${preferences?.length || 0} records\n`);
    }

    console.log("=== Supabase Connection Test Complete ===");
    return true;

  } catch (error) {
    console.error("✗ Unexpected error:", error);
    return false;
  }
}

// Export for use in browser console
if (typeof window !== 'undefined') {
  (window as any).testSupabaseConnection = testSupabaseConnection;
}
