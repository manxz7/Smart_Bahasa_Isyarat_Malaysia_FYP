/**
 * Text-to-Speech Service for Frontend
 * Connects to backend Gemini TTS API
 */

const BACKEND_URL = 'http://127.0.0.1:5000';

export interface TTSOptions {
  text: string;
  voice?: string;
  autoPlay?: boolean;
}

export interface TTSResponse {
  success: boolean;
  audioUrl?: string;
  message?: string;
}

/**
 * Generate speech from text using backend TTS service
 */
export async function generateSpeech(options: TTSOptions): Promise<TTSResponse> {
  const { text, voice = 'Puck', autoPlay = true } = options;

  if (!text || text.trim().length === 0) {
    return {
      success: false,
      message: 'Text cannot be empty'
    };
  }

  try {
    const response = await fetch(`${BACKEND_URL}/generate_speech`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({ text, voice }),
    });

    if (!response.ok) {
      const errorData = await response.json();
      return {
        success: false,
        message: errorData.message || 'Failed to generate speech'
      };
    }

    // Get audio blob from response
    const audioBlob = await response.blob();
    const audioUrl = URL.createObjectURL(audioBlob);

    // Auto-play if requested
    if (autoPlay) {
      const audio = new Audio(audioUrl);
      audio.play().catch(err => {
        console.error('Auto-play failed:', err);
      });
    }

    return {
      success: true,
      audioUrl
    };

  } catch (error) {
    console.error('TTS Service Error:', error);
    return {
      success: false,
      message: error instanceof Error ? error.message : 'Unknown error occurred'
    };
  }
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

/**
 * Stop all currently playing audio
 */
export function stopAllAudio(): void {
  const audios = document.querySelectorAll('audio');
  audios.forEach(audio => {
    audio.pause();
    audio.currentTime = 0;
  });
}

/**
 * Generate and play speech with error handling
 */
export async function speakText(text: string, voice?: string): Promise<boolean> {
  try {
    const result = await generateSpeech({ text, voice, autoPlay: true });
    return result.success;
  } catch (error) {
    console.error('Speech generation failed:', error);
    return false;
  }
}

/**
 * Check if TTS service is available
 */
export async function checkTTSAvailability(): Promise<boolean> {
  try {
    const response = await fetch(`${BACKEND_URL}/status`);
    if (!response.ok) return false;

    const data = await response.json();
    return data.camera_running !== undefined; // Backend is running
  } catch (error) {
    console.error('TTS availability check failed:', error);
    return false;
  }
}

/**
 * Get available voices (currently only Puck is implemented)
 */
export function getAvailableVoices(): string[] {
  return ['Puck']; // Gemini TTS voice
}




