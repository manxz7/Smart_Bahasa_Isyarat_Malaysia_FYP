"""
Google Gemini Text-to-Speech Service
Provides voice output for translated sign language gestures.
"""

import os
import struct
import mimetypes
import time
from io import BytesIO
from google import genai
from google.genai import types


class TTSService:
    """Text-to-Speech service using Google Gemini API."""

    def __init__(self):
        """Initialize the TTS service with API key from environment."""
        self.api_key = os.environ.get("GEMINI_API_KEY")
        if not self.api_key:
            raise ValueError("GEMINI_API_KEY environment variable not set")

        self.client = genai.Client(api_key=self.api_key)
        self.model = "gemini-2.5-pro-preview-tts"
        self.voice_name = "Puck"  # Professional, clear voice

        print(f"✅ TTS Service initialized with voice: {self.voice_name}")

    def generate_speech(self, text: str, voice_name: str = None) -> bytes:
        """
        Generate speech audio from text using Gemini TTS.

        Args:
            text: Text to convert to speech
            voice_name: Optional voice name override (default: Puck)

        Returns:
            bytes: WAV audio data
        """
        if not text or len(text.strip()) == 0:
            raise ValueError("Text cannot be empty")

        # Use provided voice or default
        voice = voice_name or self.voice_name

        print(f"🎤 Starting TTS generation for: '{text[:50]}...'")

        # Format the prompt for clear, professional reading
        prompt = f'Read aloud in a clear, professional, and confident tone:\n\n{text}'

        contents = [
            types.Content(
                role="user",
                parts=[types.Part.from_text(text=prompt)],
            ),
        ]

        generate_content_config = types.GenerateContentConfig(
            temperature=1,
            response_modalities=["audio"],
            speech_config=types.SpeechConfig(
                voice_config=types.VoiceConfig(
                    prebuilt_voice_config=types.PrebuiltVoiceConfig(
                        voice_name=voice
                    )
                )
            ),
        )

        # Collect all audio chunks
        audio_chunks = []
        mime_type = None

        start_time = time.time()
        try:
            print("🌐 Calling Gemini TTS API...")
            for chunk in self.client.models.generate_content_stream(
                model=self.model,
                contents=contents,
                config=generate_content_config,
            ):
                if (
                    chunk.candidates is None
                    or chunk.candidates[0].content is None
                    or chunk.candidates[0].content.parts is None
                ):
                    continue

                # Extract audio data from inline_data
                if (chunk.candidates[0].content.parts[0].inline_data and
                    chunk.candidates[0].content.parts[0].inline_data.data):
                    inline_data = chunk.candidates[0].content.parts[0].inline_data
                    audio_chunks.append(inline_data.data)
                    mime_type = inline_data.mime_type
                    print(f"📦 Received audio chunk {len(audio_chunks)} ({len(inline_data.data)} bytes)")

        except Exception as e:
            elapsed = time.time() - start_time
            print(f"❌ Gemini API call failed after {elapsed:.2f}s: {str(e)}")
            raise RuntimeError(f"Failed to generate speech: {str(e)}")

        if not audio_chunks:
            raise RuntimeError("No audio data received from Gemini API")

        # Combine all audio chunks
        combined_audio = b''.join(audio_chunks)

        # Convert to WAV format if needed
        wav_audio = self._convert_to_wav(combined_audio, mime_type)

        elapsed = time.time() - start_time
        print(f"✅ Generated speech in {elapsed:.2f}s: '{text[:50]}...' ({len(wav_audio)} bytes)")
        return wav_audio

    def _convert_to_wav(self, audio_data: bytes, mime_type: str) -> bytes:
        """
        Convert raw audio data to WAV format with proper header.

        Args:
            audio_data: Raw audio data bytes
            mime_type: MIME type of the audio (e.g., "audio/L16;rate=24000")

        Returns:
            bytes: WAV audio data with header
        """
        # Parse audio parameters from MIME type
        parameters = self._parse_audio_mime_type(mime_type)
        bits_per_sample = parameters["bits_per_sample"]
        sample_rate = parameters["rate"]
        num_channels = 1
        data_size = len(audio_data)
        bytes_per_sample = bits_per_sample // 8
        block_align = num_channels * bytes_per_sample
        byte_rate = sample_rate * block_align
        chunk_size = 36 + data_size  # 36 bytes for header fields before data chunk size

        # Create WAV file header
        # Format: http://soundfile.sapp.org/doc/WaveFormat/
        header = struct.pack(
            "<4sI4s4sIHHIIHH4sI",
            b"RIFF",          # ChunkID
            chunk_size,       # ChunkSize (total file size - 8 bytes)
            b"WAVE",          # Format
            b"fmt ",          # Subchunk1ID
            16,               # Subchunk1Size (16 for PCM)
            1,                # AudioFormat (1 for PCM)
            num_channels,     # NumChannels
            sample_rate,      # SampleRate
            byte_rate,        # ByteRate
            block_align,      # BlockAlign
            bits_per_sample,  # BitsPerSample
            b"data",          # Subchunk2ID
            data_size         # Subchunk2Size (size of audio data)
        )

        return header + audio_data

    def _parse_audio_mime_type(self, mime_type: str) -> dict:
        """
        Parse audio parameters from MIME type string.

        Args:
            mime_type: Audio MIME type (e.g., "audio/L16;rate=24000")

        Returns:
            dict: {"bits_per_sample": int, "rate": int}
        """
        bits_per_sample = 16  # Default
        rate = 24000  # Default

        # Extract rate from parameters
        parts = mime_type.split(";")
        for param in parts:
            param = param.strip()
            if param.lower().startswith("rate="):
                try:
                    rate_str = param.split("=", 1)[1]
                    rate = int(rate_str)
                except (ValueError, IndexError):
                    pass  # Keep default
            elif param.startswith("audio/L"):
                try:
                    bits_per_sample = int(param.split("L", 1)[1])
                except (ValueError, IndexError):
                    pass  # Keep default

        return {"bits_per_sample": bits_per_sample, "rate": rate}


# Singleton instance
_tts_service = None


def get_tts_service() -> TTSService:
    """Get or create the singleton TTS service instance."""
    global _tts_service
    if _tts_service is None:
        _tts_service = TTSService()
    return _tts_service


def generate_speech_for_text(text: str, voice_name: str = None) -> bytes:
    """
    Convenience function to generate speech for text.

    Args:
        text: Text to convert to speech
        voice_name: Optional voice name (default: Puck)

    Returns:
        bytes: WAV audio data
    """
    service = get_tts_service()
    return service.generate_speech(text, voice_name)


if __name__ == "__main__":
    # Test the TTS service
    print("Testing TTS Service...")

    test_text = 'Hai Selamat datang ke Website Smart "Bahasa Isyarat Malaysia (BIM)" Translator'

    try:
        audio_data = generate_speech_for_text(test_text)

        # Save test file
        output_file = "test_tts_output.wav"
        with open(output_file, "wb") as f:
            f.write(audio_data)

        print(f"✅ TTS test successful! Audio saved to: {output_file}")
        print(f"   File size: {len(audio_data)} bytes")

    except Exception as e:
        print(f"❌ TTS test failed: {str(e)}")
