import { supabase } from "@/integrations/supabase/client";
import type { Tables, TablesInsert } from "@/integrations/supabase/types";
import {
  sanitizeTranslationText,
  sanitizeGestureName,
  validateConfidenceScore,
  sanitizeSessionName,
  logSecurityWarning
} from "@/utils/inputSanitization";
import { rateLimiter, RateLimitPresets, createRateLimitKey } from "@/utils/rateLimiter";

// ============================================================
// TRANSLATION HISTORY FUNCTIONS
// ============================================================

export interface TranslationRecord {
  id: string;
  hand_sign: string;
  finger_gesture: string | null;
  full_translation: string;
  confidence: number | null;
  voice_played: boolean;
  created_at: string;
  session_id?: string | null;
}

/**
 * Save a new translation to the database
 */
export async function saveTranslation(data: {
  hand_sign: string;
  finger_gesture?: string;
  full_translation: string;
  confidence: number;
  voice_played: boolean;
  session_id?: string;
}) {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  // Rate limiting: Check if user exceeded translation save limit
  const rateLimitKey = createRateLimitKey('translation', user.id);
  const rateCheck = rateLimiter.check(rateLimitKey, RateLimitPresets.TRANSLATION);

  if (!rateCheck.allowed) {
    const timeUntilReset = rateLimiter.getTimeUntilResetFormatted(rateLimitKey);
    throw new Error(
      `Terlalu banyak translation disimpan. Sila cuba lagi dalam ${timeUntilReset}.`
    );
  }

  // Record this attempt
  rateLimiter.recordAttempt(rateLimitKey);

  // Sanitize inputs to prevent XSS and injection attacks
  const sanitizedHandSign = sanitizeGestureName(data.hand_sign);
  const sanitizedFingerGesture = data.finger_gesture
    ? sanitizeGestureName(data.finger_gesture)
    : null;
  const sanitizedFullTranslation = sanitizeTranslationText(data.full_translation);
  const validatedConfidence = validateConfidenceScore(data.confidence);

  // Log security warnings if needed
  logSecurityWarning('hand_sign', data.hand_sign);
  if (data.finger_gesture) {
    logSecurityWarning('finger_gesture', data.finger_gesture);
  }
  logSecurityWarning('full_translation', data.full_translation);

  const insertData: TablesInsert<"translation_history"> = {
    user_id: user.id,
    hand_sign: sanitizedHandSign,
    finger_gesture: sanitizedFingerGesture,
    full_translation: sanitizedFullTranslation,
    confidence: validatedConfidence,
    voice_played: data.voice_played,
    session_id: data.session_id || null,
  };

  const { data: result, error } = await supabase
    .from("translation_history")
    .insert(insertData)
    .select()
    .single();

  if (error) {
    console.error("Error saving translation:", error);
    throw error;
  }

  return result;
}

/**
 * Fetch translation history for current user
 */
export async function fetchTranslationHistory(limit = 50) {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  const { data, error } = await supabase
    .from("translation_history")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Error fetching translation history:", error);
    throw error;
  }

  return data as TranslationRecord[];
}

/**
 * Fetch translation history with session names
 */
export async function fetchTranslationHistoryWithSessions(limit = 50) {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  const { data, error } = await supabase
    .from("translation_history_with_sessions")
    .select("*")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error) {
    console.error("Error fetching translation history with sessions:", error);
    throw error;
  }

  return data;
}

/**
 * Delete all translation history for current user
 */
export async function clearTranslationHistory() {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  const { error } = await supabase
    .from("translation_history")
    .delete()
    .eq("user_id", user.id);

  if (error) {
    console.error("Error clearing translation history:", error);
    throw error;
  }
}

/**
 * Delete a specific translation record
 */
export async function deleteTranslation(id: string) {
  const { error } = await supabase
    .from("translation_history")
    .delete()
    .eq("id", id);

  if (error) {
    console.error("Error deleting translation:", error);
    throw error;
  }
}

// ============================================================
// SESSION FUNCTIONS
// ============================================================

/**
 * Create a new translation session
 */
export async function createSession(sessionName?: string) {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  // Rate limiting: Check if user exceeded session creation limit
  const rateLimitKey = createRateLimitKey('session_create', user.id);
  const rateCheck = rateLimiter.check(rateLimitKey, RateLimitPresets.SESSION_CREATE);

  if (!rateCheck.allowed) {
    const timeUntilReset = rateLimiter.getTimeUntilResetFormatted(rateLimitKey);
    throw new Error(
      `Terlalu banyak session dibuat. Sila cuba lagi dalam ${timeUntilReset}.`
    );
  }

  // Record this attempt
  rateLimiter.recordAttempt(rateLimitKey);

  // Sanitize session name to prevent XSS
  const sanitizedSessionName = sessionName
    ? sanitizeSessionName(sessionName)
    : `Session ${new Date().toLocaleString()}`;

  logSecurityWarning('session_name', sessionName || '');

  const { data, error } = await supabase
    .from("translation_sessions")
    .insert({
      user_id: user.id,
      session_name: sanitizedSessionName,
    })
    .select()
    .single();

  if (error) {
    console.error("Error creating session:", error);
    throw error;
  }

  return data;
}

/**
 * End a translation session
 */
export async function endSession(sessionId: string) {
  // Calculate statistics
  const { data: translations } = await supabase
    .from("translation_history")
    .select("confidence")
    .eq("session_id", sessionId);

  const count = translations?.length || 0;
  const avgConfidence = count > 0
    ? translations!.reduce((sum, t) => sum + (t.confidence || 0), 0) / count
    : null;

  const { error } = await supabase
    .from("translation_sessions")
    .update({
      ended_at: new Date().toISOString(),
      translation_count: count,
      average_confidence: avgConfidence,
    })
    .eq("id", sessionId);

  if (error) {
    console.error("Error ending session:", error);
    throw error;
  }
}

/**
 * Fetch all sessions for current user
 */
export async function fetchSessions() {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  const { data, error } = await supabase
    .from("translation_sessions")
    .select("*")
    .eq("user_id", user.id)
    .order("started_at", { ascending: false });

  if (error) {
    console.error("Error fetching sessions:", error);
    throw error;
  }

  return data;
}

// ============================================================
// USER PREFERENCES FUNCTIONS
// ============================================================

/**
 * Get user preferences
 */
export async function getUserPreferences() {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  const { data, error } = await supabase
    .from("user_preferences")
    .select("*")
    .eq("user_id", user.id)
    .single();

  if (error && error.code !== "PGRST116") {
    // PGRST116 = not found, which is okay for first-time users
    console.error("Error fetching user preferences:", error);
    throw error;
  }

  return data;
}

/**
 * Update user preferences
 */
export async function updateUserPreferences(preferences: {
  voice_enabled?: boolean;
  language?: string;
  auto_save_history?: boolean;
  theme?: string;
}) {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  const { data, error } = await supabase
    .from("user_preferences")
    .upsert({
      user_id: user.id,
      ...preferences,
    })
    .select()
    .single();

  if (error) {
    console.error("Error updating user preferences:", error);
    throw error;
  }

  return data;
}

// ============================================================
// STATISTICS FUNCTIONS
// ============================================================

/**
 * Get user statistics
 */
export async function getUserStatistics() {
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) {
    throw new Error("User not authenticated");
  }

  // Fetch all translation history
  const { data: history, error: historyError } = await supabase
    .from("translation_history")
    .select("confidence, voice_played")
    .eq("user_id", user.id);

  if (historyError) {
    console.error("Error fetching statistics:", historyError);
    throw historyError;
  }

  const totalTranslations = history?.length || 0;
  const voiceOutputs = history?.filter((t) => t.voice_played).length || 0;
  const avgConfidence =
    totalTranslations > 0
      ? Math.round(
          history!.reduce((sum, t) => sum + (t.confidence || 0), 0) /
            totalTranslations
        )
      : 0;

  return {
    totalTranslations,
    voiceOutputs,
    avgConfidence,
  };
}
