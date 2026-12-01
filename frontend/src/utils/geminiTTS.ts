/**
 * Smart TTS System for BIM Translator
 *
 * Uses BROWSER TTS for instant feedback (perfect for real-time gestures)
 * Gemini TTS available optionally for high-quality recordings
 */

const BACKEND_URL = 'http://127.0.0.1:5000';

export interface GeminiTTSOptions {
  text: string;
  voice?: string;
  autoPlay?: boolean;
  useHighQuality?: boolean;  // Set true to use Gemini (slower but better quality)
}

export interface GeminiTTSResponse {
  success: boolean;
  audioUrl?: string;
  message?: string;
}

/**
 * Generate speech - Uses browser TTS by default for instant feedback
 */
export async function generateSpeechDirect(options: GeminiTTSOptions): Promise<GeminiTTSResponse> {
  const { text, voice = 'Puck', autoPlay = true, useHighQuality = false } = options;

  if (!text || text.trim().length === 0) {
    return {
      success: false,
      message: 'Text cannot be empty'
    };
  }

  // Option 1: High quality mode (Gemini TTS - slow but professional)
  if (useHighQuality) {
    try {
      const response = await fetch(`${BACKEND_URL}/generate_speech`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ text, voice }),
        signal: AbortSignal.timeout(30000), // 30 second timeout
      });

      if (response.ok) {
        const audioBlob = await response.blob();
        const audioUrl = URL.createObjectURL(audioBlob);

        if (autoPlay) {
          const audio = new Audio(audioUrl);
          audio.play().catch(err => {
            console.error('Auto-play failed:', err);
          });
        }

        console.log('✅ Using Gemini TTS (high quality)');
        return {
          success: true,
          audioUrl,
          message: 'Gemini TTS (high quality)'
        };
      }
    } catch (error) {
      console.warn('Gemini TTS failed, using browser TTS:', error);
    }
  }

  // Option 2: Default mode - Browser TTS (instant, perfect for gestures)
  return useBrowserTTS(text, autoPlay);
}

/**
 * Browser TTS - Instant voice output (0ms delay)
 */
function useBrowserTTS(text: string, autoPlay: boolean): GeminiTTSResponse {
  if (!('speechSynthesis' in window)) {
    return {
      success: false,
      message: 'Speech synthesis not supported'
    };
  }

  try {
    // Cancel any ongoing speech
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'ms-MY'; // Malay
    utterance.rate = 1.0;
    utterance.pitch = 1.0;
    utterance.volume = 1.0;

    // Try to find best voice
    const voices = window.speechSynthesis.getVoices();
    const preferredVoice = voices.find(v =>
      v.lang.startsWith('ms') || v.lang.startsWith('id') || v.lang.startsWith('en')
    );

    if (preferredVoice) {
      utterance.voice = preferredVoice;
    }

    if (autoPlay) {
      window.speechSynthesis.speak(utterance);
    }

    console.log('🔊 Using browser TTS (instant)');
    return {
      success: true,
      message: 'Browser TTS (instant)'
    };
  } catch (error) {
    console.error('Browser TTS error:', error);
    return {
      success: false,
      message: 'Failed to generate speech'
    };
  }
}

/**
 * Stop all audio
 */
export function stopAllAudio(): void {
  // Stop browser speech
  if ('speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }

  // Stop audio elements
  const audios = document.querySelectorAll('audio');
  audios.forEach(audio => {
    audio.pause();
    audio.currentTime = 0;
  });
}

/**
 * Main function - Speak text with instant browser TTS
 */
export async function speakText(text: string, voice?: string): Promise<boolean> {
  try {
    // Always use browser TTS for instant feedback (best for gestures)
    const result = await generateSpeechDirect({
      text,
      voice,
      autoPlay: true,
      useHighQuality: false  // Fast mode
    });
    return result.success;
  } catch (error) {
    console.error('Speech generation failed:', error);
    return false;
  }
}

/**
 * Get available browser voices
 */
export function getAvailableVoices(): SpeechSynthesisVoice[] {
  if ('speechSynthesis' in window) {
    return window.speechSynthesis.getVoices();
  }
  return [];
}

/**
 * Play audio from URL
 */
export function playAudio(audioUrl: string): Promise<void> {
  return new Promise((resolve, reject) => {
    const audio = new Audio(audioUrl);
    audio.onended = () => resolve();
    audio.onerror = () => reject(new Error('Failed to play audio'));
    audio.play().catch(reject);
  });
}
