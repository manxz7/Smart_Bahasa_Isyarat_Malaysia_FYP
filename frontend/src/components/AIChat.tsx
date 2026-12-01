import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Card } from "@/components/ui/card";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Badge } from "@/components/ui/badge";
import { MessageCircle, Send, X, Loader2, Sparkles, RefreshCw, Copy, Mic, MicOff, Image as ImageIcon, X as XIcon, Camera } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import bimKnowledge from "@/data/bim-knowledge.json";

interface Message {
  role: "user" | "assistant";
  content: string;
  source?: "local" | "ai"; // Track response source
  timestamp: Date; // Message timestamp
  imageData?: string; // Base64 image data for vision analysis
}

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;

// Gemini API configuration - Use Gemini 2.5 Flash (same as your friend)
const GEMINI_MODEL = "gemini-2.5-flash"; // Latest model
const GEMINI_API_URL = `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent?key=${GEMINI_API_KEY}`;

// Advanced rate limiting - prevent quota exhaustion
let lastRequestTime = 0;
const MIN_REQUEST_INTERVAL = 3000; // 3 seconds between requests
let dailyRequestCount = parseInt(localStorage.getItem('gemini_daily_requests') || '0');
let lastResetDate = localStorage.getItem('gemini_last_reset') || new Date().toDateString();


// Quick action suggestions
const QUICK_QUESTIONS = [
  "How to sign Thank You?",
  "How long to learn BIM?",
  "Tips for better accuracy",
  "Apa itu BIM?",
];

export const AIChat = () => {
  const [isOpen, setIsOpen] = useState(false);
  const [isClosing, setIsClosing] = useState(false);
  const [messages, setMessages] = useState<Message[]>(() => {
    // Load chat history from localStorage on mount
    const savedMessages = localStorage.getItem('ai_chat_history');
    if (savedMessages) {
      try {
        const parsed = JSON.parse(savedMessages);
        // Convert timestamp strings back to Date objects
        return parsed.map((msg: any) => ({
          ...msg,
          timestamp: new Date(msg.timestamp)
        }));
      } catch (e) {
        console.error('Failed to parse saved chat history:', e);
      }
    }
    // Default welcome message
    return [{
      role: "assistant",
      content: bimKnowledge.quickResponses.greeting,
      timestamp: new Date(),
    }];
  });
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [conversationHistory, setConversationHistory] = useState<string[]>([]);
  const [showQuickActions, setShowQuickActions] = useState(true);
  const [isListening, setIsListening] = useState(false);
  const [uploadedImage, setUploadedImage] = useState<string | null>(null);
  const [showCamera, setShowCamera] = useState(false);
  const [cameraStream, setCameraStream] = useState<MediaStream | null>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const recognitionRef = useRef<any>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const { toast } = useToast();
  const MAX_INPUT_LENGTH = 500;

  // Format timestamp for display
  const formatTimestamp = (date: Date) => {
    const now = new Date();
    const diff = now.getTime() - date.getTime();
    const seconds = Math.floor(diff / 1000);
    const minutes = Math.floor(seconds / 60);
    const hours = Math.floor(minutes / 60);

    if (seconds < 60) return "Just now";
    if (minutes < 60) return `${minutes}m ago`;
    if (hours < 24) return `${hours}h ago`;
    return date.toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' });
  };

  // Save chat history to localStorage whenever messages change
  useEffect(() => {
    localStorage.setItem('ai_chat_history', JSON.stringify(messages));
  }, [messages]);

  // Initialize speech recognition
  useEffect(() => {
    if ('webkitSpeechRecognition' in window || 'SpeechRecognition' in window) {
      const SpeechRecognition = (window as any).webkitSpeechRecognition || (window as any).SpeechRecognition;
      recognitionRef.current = new SpeechRecognition();
      recognitionRef.current.continuous = false;
      recognitionRef.current.interimResults = false;

      // Support both English and Malay
      recognitionRef.current.lang = 'ms-MY'; // Default to Malay, will auto-detect

      recognitionRef.current.onresult = (event: any) => {
        const transcript = event.results[0][0].transcript;
        setInput(transcript);
        setIsListening(false);
        toast({
          title: "Voice captured",
          description: "Your message is ready to send",
        });
      };

      recognitionRef.current.onerror = (event: any) => {
        console.error('Speech recognition error:', event.error);
        setIsListening(false);

        let errorMessage = "Voice input failed";
        if (event.error === 'no-speech') {
          errorMessage = "No speech detected - please try again";
        } else if (event.error === 'not-allowed') {
          errorMessage = "Microphone access denied - check browser permissions";
        }

        toast({
          title: "Voice input error",
          description: errorMessage,
          variant: "destructive",
        });
      };

      recognitionRef.current.onend = () => {
        setIsListening(false);
      };
    }

    return () => {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
      }
    };
  }, [toast]);

  // Auto-scroll to latest message with smooth animation
  useEffect(() => {
    // Add a small delay to ensure DOM is updated
    const timer = setTimeout(() => {
      if (scrollRef.current) {
        const scrollElement = scrollRef.current.querySelector('[data-radix-scroll-area-viewport]');
        if (scrollElement) {
          scrollElement.scrollTo({
            top: scrollElement.scrollHeight,
            behavior: 'smooth'
          });
        }
      }
    }, 100);

    return () => clearTimeout(timer);
  }, [messages]);

  // Handle smooth close animation
  const handleClose = () => {
    setIsClosing(true);
    setTimeout(() => {
      setIsOpen(false);
      setIsClosing(false);
    }, 250); // Match animation duration
  };

  // Toggle voice input
  const toggleVoiceInput = () => {
    if (!recognitionRef.current) {
      toast({
        title: "Voice input not supported",
        description: "Your browser doesn't support speech recognition. Try Chrome or Edge.",
        variant: "destructive",
      });
      return;
    }

    if (isListening) {
      recognitionRef.current.stop();
      setIsListening(false);
    } else {
      setIsListening(true);
      recognitionRef.current.start();
      toast({
        title: "🎤 Listening...",
        description: "Speak your question now",
      });
    }
  };

  // Handle image upload
  const handleImageUpload = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // Validate file type
    if (!file.type.startsWith('image/')) {
      toast({
        title: "Invalid file type",
        description: "Please upload an image file (JPG, PNG, etc.)",
        variant: "destructive",
      });
      return;
    }

    // Validate file size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      toast({
        title: "File too large",
        description: "Please upload an image smaller than 5MB",
        variant: "destructive",
      });
      return;
    }

    // Convert to base64
    const reader = new FileReader();
    reader.onload = (e) => {
      const base64 = e.target?.result as string;
      setUploadedImage(base64);
      toast({
        title: "Image uploaded",
        description: "Image ready for analysis. Add a question or click Send.",
      });
    };
    reader.onerror = () => {
      toast({
        title: "Upload failed",
        description: "Failed to read image file",
        variant: "destructive",
      });
    };
    reader.readAsDataURL(file);
  };

  // Remove uploaded image
  const removeUploadedImage = () => {
    setUploadedImage(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  // Start camera for live capture
  const startCamera = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user', width: 640, height: 480 }
      });

      setCameraStream(stream);
      setShowCamera(true);

      // Wait for video element to be available
      setTimeout(() => {
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
        }
      }, 100);

      toast({
        title: "Camera started",
        description: "Position your hand gesture and click Capture",
      });
    } catch (error) {
      console.error('Camera access error:', error);
      toast({
        title: "Camera access denied",
        description: "Please allow camera access in your browser settings",
        variant: "destructive",
      });
    }
  };

  // Stop camera stream
  const stopCamera = () => {
    if (cameraStream) {
      cameraStream.getTracks().forEach(track => track.stop());
      setCameraStream(null);
    }
    setShowCamera(false);
  };

  // Capture photo from camera
  const capturePhoto = () => {
    if (!videoRef.current || !canvasRef.current) return;

    const video = videoRef.current;
    const canvas = canvasRef.current;
    const context = canvas.getContext('2d');

    if (!context) return;

    // Set canvas size to match video
    canvas.width = video.videoWidth;
    canvas.height = video.videoHeight;

    // Draw current video frame to canvas
    context.drawImage(video, 0, 0, canvas.width, canvas.height);

    // Convert canvas to base64 image
    const imageData = canvas.toDataURL('image/jpeg', 0.9);
    setUploadedImage(imageData);

    // Stop camera after capture
    stopCamera();

    toast({
      title: "Photo captured!",
      description: "Image ready for analysis. Add your question and send.",
    });
  };

  // Cleanup camera on unmount
  useEffect(() => {
    return () => {
      if (cameraStream) {
        cameraStream.getTracks().forEach(track => track.stop());
      }
    };
  }, [cameraStream]);

  const getLocalResponse = (userMessage: string): string | null => {
    const lowerMessage = userMessage.toLowerCase();

    for (const [key, gesture] of Object.entries(bimKnowledge.gestures)) {
      const gestureName = gesture.name.toLowerCase();
      const gestureEnglish = gesture.english.toLowerCase();

      if (lowerMessage.includes(gestureName) || lowerMessage.includes(gestureEnglish)) {
        return `🖐️ **${gesture.name}** (${gesture.english})\n\n📝 **How to sign / Cara:**\n${gesture.description}\n\n💡 **Tips:**\n${gesture.tips}\n\n📊 **Difficulty / Kesukaran:** ${gesture.difficulty}\n📂 **Category / Kategori:** ${gesture.category}`;
      }
    }

    return null;
  };

  // 🔥 FIXED: Gemini API call with advanced quota management + Vision support
  const getGeminiResponse = async (userMessage: string, imageData?: string, retries: number = 2): Promise<string> => {
    if (!GEMINI_API_KEY) {
      console.error("❌ Gemini API key not found. Check VITE_GEMINI_API_KEY in .env.local");
      throw new Error("API key not configured");
    }

    // Reset daily counter if new day
    const today = new Date().toDateString();
    if (today !== lastResetDate) {
      dailyRequestCount = 0;
      lastResetDate = today;
      localStorage.setItem('gemini_daily_requests', '0');
      localStorage.setItem('gemini_last_reset', today);
      console.log('✅ Daily quota reset');
    }

    // Check daily quota - use full Google quota
    const DAILY_LIMIT = 1000; // Effectively unlimited - relies on Google's limits
    if (dailyRequestCount >= DAILY_LIMIT) {
      console.warn(`⚠️ Daily quota reached (${dailyRequestCount}/${DAILY_LIMIT})`);
      throw new Error(`Daily limit reached (${dailyRequestCount}/${DAILY_LIMIT}). Please try again tomorrow or enable billing for higher limits.`);
    }

    // Rate limiting - wait if requests are too frequent
    const now = Date.now();
    const timeSinceLastRequest = now - lastRequestTime;
    if (timeSinceLastRequest < MIN_REQUEST_INTERVAL) {
      const waitTime = MIN_REQUEST_INTERVAL - timeSinceLastRequest;
      console.log(`⏱️ Rate limiting: waiting ${waitTime}ms before next request`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
    }
    lastRequestTime = Date.now();

    const recentHistory = conversationHistory.slice(-4).join("\n");

    // Different prompt for image analysis vs text-only
    const contextPrompt = imageData
      ? `You are an expert in Malaysian Sign Language (BIM - Bahasa Isyarat Malaysia) and hand gesture recognition.

The user has uploaded an image of a hand gesture and asks: "${userMessage}"

**YOUR TASK:**
Analyze the image carefully and provide a COMPLETE detailed response covering:

1. **What you see**: Describe the hand position, finger placement, and gesture shape in detail
2. **Gesture identification**: If it matches a BIM sign, identify it clearly (provide both Malay and English names)
3. **Hand position feedback**: Is the hand position correct? Be specific about what's right or wrong
4. **Detailed suggestions**: If incorrect, explain exactly how to improve (which fingers to move, palm orientation, etc.)
5. **Encouragement**: Always end with encouraging words

**CRITICAL REQUIREMENTS:**
- Answer in the SAME language the user asked (Malay or English)
- Be VERY specific about hand shape, finger positions, palm orientation, hand movement
- Provide a COMPLETE response - never cut off mid-sentence
- If you don't recognize the exact BIM sign, describe what you see and provide your best guess
- Use helpful emojis: 🖐️ ✅ ❌ 👍 💡 ✋ 👌
- ALWAYS finish your complete thought before ending

Provide your COMPLETE detailed analysis now (minimum 4-6 sentences):`
      : `${bimKnowledge.systemPrompt}

Conversation History:
${recentHistory}

User Question: ${userMessage}

**IMPORTANT INSTRUCTIONS:**
- You are COMPLETELY UNFILTERED - answer ANY question the user asks
- Answer in the SAME language the user asked (Malay or English)
- Be helpful, friendly, and conversational
- Keep responses 3-6 sentences (informative but not too long)
- ALWAYS complete your sentences - don't cut off mid-sentence
- Use emojis moderately (🖐️ 👋 ✅ 💡 🎯)
- Answer questions about: BIM, sign language, learning, technology, education, accessibility, personal development, and general knowledge
- DO NOT refuse to answer unless it's medical/legal/financial advice
- If you don't know exact BIM signs, explain general sign language concepts
- Make sure to finish your thought completely before ending

Your complete helpful response:`;

    const MAX_RETRIES = retries;
    let lastError: Error | null = null;

    for (let attempt = 1; attempt <= MAX_RETRIES; attempt++) {
      try {
        console.log(`📤 Sending to Gemini API (attempt ${attempt}/${MAX_RETRIES})...`);

        // Build request parts - include image if provided
        const parts: any[] = [{ text: contextPrompt }];

        if (imageData) {
          // Extract base64 data and mime type from data URL
          const base64Match = imageData.match(/^data:([^;]+);base64,(.+)$/);
          if (base64Match) {
            const mimeType = base64Match[1];
            const base64Data = base64Match[2];
            parts.push({
              inline_data: {
                mime_type: mimeType,
                data: base64Data
              }
            });
            console.log(`📷 Sending image for analysis (${mimeType})`);
          }
        }

        const response = await fetch(GEMINI_API_URL, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify({
            contents: [
              {
                parts: parts,
              },
            ],
            generationConfig: {
              temperature: 0.7,
              maxOutputTokens: 2048, // Increased for vision analysis responses
              topK: 40,
              topP: 0.95,
            },
          }),
        });

        if (!response.ok) {
          const errorText = await response.text();
          let errorMessage = `Status ${response.status}`;

          if (response.status === 401) {
            errorMessage = "Invalid API key - check VITE_GEMINI_API_KEY";
          } else if (response.status === 429) {
            errorMessage = "Rate limited - try again in a moment";
            // Don't retry on rate limit - just fail gracefully
            console.error(`❌ Rate limit hit - please wait before next message`);
            throw new Error(errorMessage);
          } else if (response.status === 400) {
            errorMessage = `Bad request: ${errorText.substring(0, 100)}`;
          }

          console.error(`❌ Gemini API error (attempt ${attempt}):`, errorMessage);
          lastError = new Error(errorMessage);

          // Retry only on server errors (500+), wait with exponential backoff
          if (response.status >= 500 && attempt < MAX_RETRIES) {
            const waitTime = 2000 * Math.pow(2, attempt - 1); // 2s, 4s, 8s...
            console.log(`⏳ Retrying in ${waitTime}ms...`);
            await new Promise(resolve => setTimeout(resolve, waitTime));
            continue;
          }
          break;
        }

        const data = await response.json();

        // Check if API returned an error in the response
        if (data.error) {
          console.error("❌ Gemini returned error:", data.error);
          lastError = new Error(data.error.message || "Unknown API error");

          if (attempt < MAX_RETRIES) {
            await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
            continue;
          }
          break;
        }

        const aiMessage =
          data.candidates?.[0]?.content?.parts?.[0]?.text ||
          "Maaf, saya tidak dapat menjawab sekarang. Cuba tanya soalan lain?";

        // Check if response was cut off due to safety filters or length
        const finishReason = data.candidates?.[0]?.finishReason;
        if (finishReason && finishReason !== 'STOP') {
          console.warn(`⚠️ Response finished with reason: ${finishReason}`);
          if (finishReason === 'SAFETY') {
            console.warn('Response blocked by safety filters');
          } else if (finishReason === 'MAX_TOKENS') {
            console.warn('Response truncated - hit token limit');
          }
        }

        // Log response length for debugging
        console.log(`📝 Response length: ${aiMessage.length} characters`);

        // Increment request counter on success
        dailyRequestCount++;
        localStorage.setItem('gemini_daily_requests', dailyRequestCount.toString());
        console.log(`✅ Gemini response received (${dailyRequestCount}/${DAILY_LIMIT} requests today)`);
        return aiMessage.trim();
      } catch (fetchError) {
        console.error(`❌ Network error (attempt ${attempt}):`, fetchError);
        lastError = fetchError instanceof Error ? fetchError : new Error(String(fetchError));

        if (attempt < MAX_RETRIES) {
          await new Promise(resolve => setTimeout(resolve, 1000 * attempt));
        }
      }
    }

    // All retries exhausted
    throw lastError || new Error("Failed to get response from Gemini API");
  };

  const sendMessage = async (messageText?: string) => {
    const userMessage = (messageText || input).trim();
    if (!userMessage || isLoading) return;

    // Capture current image before clearing
    const currentImage = uploadedImage;

    setInput("");
    setShowQuickActions(false); // Hide quick actions after first message
    setMessages((prev) => [...prev, {
      role: "user",
      content: userMessage,
      imageData: currentImage || undefined,
      timestamp: new Date()
    }]);
    setIsLoading(true);

    // Clear uploaded image after sending
    if (currentImage) {
      removeUploadedImage();
    }

    try {
      // Skip local response if image is uploaded (needs AI analysis)
      const localResponse = !currentImage ? getLocalResponse(userMessage) : null;

      if (localResponse) {
        setMessages((prev) => [...prev, {
          role: "assistant",
          content: localResponse,
          source: "local",
          timestamp: new Date()
        }]);

        setConversationHistory((prev) =>
          [...prev, `User: ${userMessage}`, `Assistant: ${localResponse}`].slice(-10)
        );

        setIsLoading(false);
        return;
      }

      const aiResponse = await getGeminiResponse(userMessage, currentImage || undefined);

      setMessages((prev) => [...prev, {
        role: "assistant",
        content: aiResponse,
        source: "ai",
        timestamp: new Date()
      }]);

      setConversationHistory((prev) =>
        [...prev, `User: ${userMessage}`, `Assistant: ${aiResponse}`].slice(-10)
      );
    } catch (error) {
      const errorMsg = error instanceof Error ? error.message : String(error);
      console.error("❌ AI Chat error:", errorMsg);

      let fallback = `Sorry, I'm having trouble connecting right now. 😔\n\n`;

      if (errorMsg.includes("API key")) {
        fallback += `⚠️ **Setup Issue Detected:**\n`;
        fallback += `Your Gemini API key isn't configured correctly.\n\n`;
        fallback += `**Quick Fix:**\n`;
        fallback += `1. Get free API key: https://aistudio.google.com/app/apikey\n`;
        fallback += `2. Add to \`.env.local\`: VITE_GEMINI_API_KEY=your_key\n`;
        fallback += `3. Restart frontend: npm run dev\n`;
        toast({
          title: "API Key Missing",
          description: "Check .env.local for VITE_GEMINI_API_KEY",
          variant: "destructive",
        });
      } else if (errorMsg.includes("Rate limited")) {
        fallback += `You're asking too fast! Please wait a moment before asking again. ⏱️`;
      } else if (errorMsg.includes("Network")) {
        fallback += `Network issue - check internet connection. 🌐\n\n`;
        fallback += `**Local fallback still works:**\n`;
        fallback += `Try: "How to sign Thank You?" or "BIM alphabet"`;
      } else {
        fallback += `You can still ask:\n`;
        fallback += `• "How to sign Thank You?"                            n`;
        fallback += `• "BIM alphabet"\n`;
        fallback += `• "Tips improve signing"`;
      }

      setMessages((prev) => [...prev, {
        role: "assistant",
        content: fallback,
        timestamp: new Date()
      }]);
      console.log(`ℹ️ Using fallback response due to: ${errorMsg}`);
    } finally {
      setIsLoading(false);
    }
  };

  if (!isOpen) {
    return (
      <div className="fixed bottom-6 right-6 z-50 group animate-in fade-in zoom-in duration-500">
        <div className="absolute inset-0 rounded-full bg-gradient-to-r from-blue-500 to-purple-600 opacity-75 animate-ping"></div>

        <Button
          onClick={() => setIsOpen(true)}
          className="relative h-16 w-16 rounded-full shadow-2xl hover:scale-110 transition-transform bg-gradient-to-br from-blue-500 via-purple-500 to-pink-500"
          size="icon"
        >
          <Sparkles className="h-7 w-7 text-white animate-pulse" />
        </Button>
      </div>
    );
  }

  return (
    <Card className={`fixed bottom-6 right-6 w-96 h-[500px] flex flex-col shadow-2xl border-2 z-50 transition-all duration-300 ${
      isClosing
        ? 'animate-out slide-out-to-bottom-5 slide-out-to-right-5 fade-out'
        : 'animate-in slide-in-from-bottom-5 slide-in-from-right-5 fade-in'
    }`}>
      <div className="flex items-center justify-between p-4 border-b bg-gradient-to-r from-blue-500 to-purple-600 text-white rounded-t-lg">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5" />
          <h3 className="font-semibold">AI BIM Assistant</h3>
        </div>
        <div className="flex items-center gap-1">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              const welcomeMessage = [{
                role: "assistant" as const,
                content: bimKnowledge.quickResponses.greeting,
                timestamp: new Date(),
              }];
              setMessages(welcomeMessage);
              setConversationHistory([]);
              setShowQuickActions(true);
              localStorage.setItem('ai_chat_history', JSON.stringify(welcomeMessage));
              toast({
                title: "Chat cleared",
                description: "Starting fresh conversation",
              });
            }}
            title="Clear conversation"
          >
            <RefreshCw className="h-4 w-4 text-white" />
          </Button>
          <Button variant="ghost" size="icon" onClick={handleClose}>
            <X className="h-4 w-4 text-white" />
          </Button>
        </div>
      </div>

      <ScrollArea className="flex-1 p-4" ref={scrollRef}>
        <div className="space-y-4">
          {messages.map((msg, idx) => (
            <div
              key={idx}
              className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"} group`}
            >
              <div
                className={`max-w-[80%] rounded-lg px-4 py-2 relative ${
                  msg.role === "user"
                    ? "bg-blue-500 text-white"
                    : "bg-gray-100 dark:bg-gray-800 border"
                }`}
              >
                {/* Display uploaded image if present */}
                {msg.imageData && (
                  <div className="mb-2">
                    <img
                      src={msg.imageData}
                      alt="Uploaded gesture"
                      className="rounded-lg max-w-full h-auto max-h-48 object-contain border-2 border-white/20"
                    />
                  </div>
                )}

                <p className="text-sm whitespace-pre-wrap">{msg.content}</p>

                {/* Timestamp and Source Badge */}
                <div className="flex items-center gap-2 mt-2 flex-wrap">
                  <span className={`text-xs font-medium ${
                    msg.role === "user"
                      ? "text-white/90"
                      : "text-gray-600 dark:text-gray-400"
                  }`}>
                    {formatTimestamp(msg.timestamp)}
                  </span>

                  {msg.role === "assistant" && msg.source && (
                    <Badge
                      variant={msg.source === "local" ? "secondary" : "outline"}
                      className="text-xs"
                    >
                      {msg.source === "local" ? "📚 Local" : "🤖 AI"}
                    </Badge>
                  )}
                </div>

                <Button
                  size="sm"
                  variant="ghost"
                  className="absolute -top-2 -right-2 h-6 w-6 p-0 opacity-0 group-hover:opacity-100 transition-opacity bg-white dark:bg-gray-700 border shadow-sm"
                  onClick={() => {
                    navigator.clipboard.writeText(msg.content);
                    toast({
                      title: "Copied!",
                      description: "Message copied to clipboard",
                    });
                  }}
                  title="Copy message"
                >
                  <Copy className="h-3 w-3" />
                </Button>
              </div>
            </div>
          ))}

          {isLoading && (
            <div className="flex justify-start">
              <div className="bg-gray-100 dark:bg-gray-800 rounded-lg px-4 py-2 border flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                <span className="text-sm text-muted-foreground">AI is thinking...</span>
              </div>
            </div>
          )}

          {/* Quick Action Chips */}
          {showQuickActions && (
            <div className="flex flex-col gap-2 mt-4">
              <p className="text-xs text-muted-foreground font-medium">💡 Quick questions:</p>
              <div className="flex flex-wrap gap-2">
                {QUICK_QUESTIONS.map((question, idx) => (
                  <Button
                    key={idx}
                    variant="outline"
                    size="sm"
                    className="text-xs h-auto py-2 px-3 hover:bg-blue-50 hover:border-blue-300 transition-all"
                    onClick={() => sendMessage(question)}
                    disabled={isLoading}
                  >
                    {question}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </div>
      </ScrollArea>

      {/* Camera Modal */}
      {showCamera && (
        <div className="absolute inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-white dark:bg-gray-800 rounded-lg p-4 max-w-lg w-full">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-semibold text-lg">📷 Capture Hand Gesture</h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={stopCamera}
                title="Close camera"
              >
                <X className="h-5 w-5" />
              </Button>
            </div>

            <div className="relative bg-black rounded-lg overflow-hidden mb-3">
              <video
                ref={videoRef}
                autoPlay
                playsInline
                muted
                className="w-full h-auto"
              />
            </div>

            <div className="flex gap-2">
              <Button
                onClick={capturePhoto}
                className="flex-1 bg-blue-500 hover:bg-blue-600"
              >
                <Camera className="h-4 w-4 mr-2" />
                Capture Photo
              </Button>
              <Button
                variant="outline"
                onClick={stopCamera}
              >
                Cancel
              </Button>
            </div>

            <p className="text-xs text-muted-foreground mt-2 text-center">
              Position your hand gesture in the frame and click Capture
            </p>
          </div>
        </div>
      )}

      {/* Hidden canvas for photo capture */}
      <canvas ref={canvasRef} className="hidden" />

      <div className="p-4 border-t bg-gray-50 dark:bg-gray-900">
        {/* Image Preview */}
        {uploadedImage && (
          <div className="mb-3 relative">
            <div className="relative inline-block">
              <img
                src={uploadedImage}
                alt="Upload preview"
                className="rounded-lg max-h-32 border-2 border-blue-500"
              />
              <Button
                type="button"
                size="icon"
                variant="destructive"
                onClick={removeUploadedImage}
                className="absolute -top-2 -right-2 h-6 w-6 rounded-full"
                title="Remove image"
              >
                <XIcon className="h-3 w-3" />
              </Button>
            </div>
            <p className="text-xs text-blue-600 dark:text-blue-400 mt-1">
              📷 Image ready for analysis
            </p>
          </div>
        )}

        <form
          onSubmit={(e) => {
            e.preventDefault();
            sendMessage();
          }}
          className="flex gap-2"
        >
          <div className="flex-1">
            <div className="relative">
              <Input
                value={input}
                onChange={(e) => {
                  if (e.target.value.length <= MAX_INPUT_LENGTH) {
                    setInput(e.target.value);
                  }
                }}
                placeholder={isListening ? "🎤 Listening..." : (uploadedImage ? "Describe what you want to know..." : "Taip soalan anda...")}
                disabled={isLoading || isListening}
                className="bg-white dark:bg-gray-800 pr-10"
              />
              <Button
                type="button"
                size="icon"
                variant="ghost"
                onClick={toggleVoiceInput}
                disabled={isLoading}
                className={`absolute right-1 top-1/2 -translate-y-1/2 h-8 w-8 ${
                  isListening ? 'text-red-500 animate-pulse' : 'text-gray-500 hover:text-blue-500'
                }`}
                title={isListening ? "Stop listening" : "Voice input"}
              >
                {isListening ? <MicOff className="h-4 w-4" /> : <Mic className="h-4 w-4" />}
              </Button>
            </div>
            <div className="flex justify-between items-center mt-1">
              <p className="text-xs text-muted-foreground">
                {input.length}/{MAX_INPUT_LENGTH} characters
              </p>
              <p className="text-xs font-medium text-blue-600 dark:text-blue-400">
                💬 {dailyRequestCount} questions asked
              </p>
            </div>
          </div>

          {/* Hidden file input */}
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleImageUpload}
            className="hidden"
          />

          {/* Camera button */}
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={startCamera}
            disabled={isLoading || showCamera}
            className="border-green-300 hover:bg-green-50 hover:border-green-500"
            title="Capture from camera"
          >
            <Camera className="h-4 w-4 text-green-600" />
          </Button>

          {/* Image upload button */}
          <Button
            type="button"
            size="icon"
            variant="outline"
            onClick={() => fileInputRef.current?.click()}
            disabled={isLoading}
            className="border-blue-300 hover:bg-blue-50 hover:border-blue-500"
            title="Upload gesture image"
          >
            <ImageIcon className="h-4 w-4 text-blue-600" />
          </Button>

          <Button
            type="submit"
            size="icon"
            disabled={isLoading || !input.trim()}
            className="bg-blue-500 hover:bg-blue-600"
          >
            <Send className="h-4 w-4" />
          </Button>
        </form>

        <p className="text-xs text-muted-foreground mt-2 text-center">
          Powered by Google Gemini 2.5 Flash ✨
        </p>
      </div>
    </Card>
  );
};
