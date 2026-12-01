import { useState, useRef, useEffect } from 'react';
import * as React from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Camera, Square, Play, Home, History as HistoryIcon, HelpCircle, X, LogOut, SpellCheck, Type, CheckCircle, AlertCircle, Hand, MousePointer, Zap, BookOpen, ArrowRight, Moon, Sun, Activity, Copy, Volume2, Globe, TrendingUp, ChevronDown, ChevronUp, BarChart3 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import CameraFeed, { CameraFeedRef } from "@/components/CameraFeed";
import { AIChat } from "@/components/AIChat";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";
import { useTheme } from "@/components/ThemeProvider";
import { ProfileAvatar } from "@/components/ProfileAvatar";

interface SpellingError {
  word: string;
  startIndex: number;
  endIndex: number;
  suggestions: string[];
}

type DetectionMode = 'auto' | 'manual';
type GestureMode = 'static' | 'dynamic';

const Translator = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [instantVoiceEnabled, setInstantVoiceEnabled] = useState(false);

  // 🤖 SMART AI DETECTION STATES
  const [detectionMode, setDetectionMode] = useState<DetectionMode>('auto');
  const [gestureMode, setGestureMode] = useState<GestureMode>('static');
  const [staticConfidence, setStaticConfidence] = useState(75); // Static mode confidence (75%)
  const [dynamicConfidence, setDynamicConfidence] = useState(20); // Dynamic mode confidence (20%)
  const [holdDuration, setHoldDuration] = useState(1.5); // Static gestures: Adjustable hold duration in seconds
  const [dynamicDelay, setDynamicDelay] = useState(0.3); // Dynamic gestures: Delay before adding (0.1-0.7s)
  const [pendingGesture, setPendingGesture] = useState<string | null>(null);
  const pendingGestureRef = useRef<string | null>(null); // Use ref for immediate updates
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [stabilityPercentage, setStabilityPercentage] = useState(0);
  const holdTimerRef = useRef<NodeJS.Timeout | null>(null);
  const [currentTranslation, setCurrentTranslation] = useState("");
  const [confidence, setConfidence] = useState(0);
  const [documentText, setDocumentText] = useState("");
  const [isReading, setIsReading] = useState(false);
  const [isSpellingMode, setIsSpellingMode] = useState(false);
  const [currentWord, setCurrentWord] = useState("");
  const [isCheckingSpelling, setIsCheckingSpelling] = useState(false);
  const [spellingErrors, setSpellingErrors] = useState<SpellingError[]>([]);
  const [showSpellingPanel, setShowSpellingPanel] = useState(false);

  // Tutorial states
  const [showTutorial, setShowTutorial] = useState(false);
  const [tutorialStep, setTutorialStep] = useState(0);

  // Keyboard shortcuts help overlay
  const [showShortcutsHelp, setShowShortcutsHelp] = useState(false);

  // Performance monitor visibility
  const [showPerformancePanel, setShowPerformancePanel] = useState(false);

  // UI collapse states for compact layout
  const [showAISettings, setShowAISettings] = useState(true);
  const [showOtherSettings, setShowOtherSettings] = useState(false);

  // Performance stats with enhanced analytics
  const [performanceStats, setPerformanceStats] = useState({
    fps: 0,
    gestureCount: 0,
    avgConfidence: 0,
    detectionTime: 0,
    sessionStart: Date.now(),
    mostUsedGesture: '',
    gestureFrequency: {} as Record<string, number>,
    totalSessionTime: 0
  });

  // Dark mode using theme context
  const { theme, effectiveTheme, toggleTheme } = useTheme();

  const cameraFeedRef = useRef<CameraFeedRef>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
  const framePollingRef = useRef<number | null>(null);
  const BACKEND_URL = 'http://127.0.0.1:5000';

  // Refs to hold current state values for EventSource callback closure
  const spellingModeRef = useRef(isSpellingMode);
  const voiceEnabledRef = useRef(instantVoiceEnabled);

  // Ref to track cooldown state that persists across mode changes
  const lastProcessedGestureRef = useRef("");
  const lastProcessedTimeRef = useRef(0);
  const lastModeRef = useRef(isSpellingMode);

  // Sync refs with state changes
  useEffect(() => {
    spellingModeRef.current = isSpellingMode;

    // If mode changed, reset cooldown to prevent cross-mode repetition
    if (lastModeRef.current !== isSpellingMode) {
      console.log(`🔄 Mode changed: ${lastModeRef.current ? 'Spelling' : 'Normal'} → ${isSpellingMode ? 'Spelling' : 'Normal'}`);
      console.log('🔄 Resetting cooldown tracking...');
      lastProcessedGestureRef.current = "";
      lastProcessedTimeRef.current = 0;
      lastModeRef.current = isSpellingMode;
    }
  }, [isSpellingMode]);

  useEffect(() => {
    voiceEnabledRef.current = instantVoiceEnabled;
  }, [instantVoiceEnabled]);

  // Bahasa Melayu dictionary for spellcheck (500+ common words)
  // User preferences state
  const [userPreferences, setUserPreferences] = useState({
    confidenceThreshold: 75,
    voiceSpeed: 1.0,
    voiceVolume: 0.8,
    autoPlayVoice: true,
    showFPS: true,
    showPerformancePanel: true,
  });

  // Load user preferences from localStorage
  useEffect(() => {
    const saved = localStorage.getItem('user-preferences');
    if (saved) {
      try {
        const prefs = JSON.parse(saved);
        setUserPreferences({
          confidenceThreshold: prefs.confidenceThreshold || 75,
          voiceSpeed: prefs.voiceSpeed || 1.0,
          voiceVolume: prefs.voiceVolume || 0.8,
          autoPlayVoice: prefs.autoPlayVoice !== undefined ? prefs.autoPlayVoice : true,
          showFPS: prefs.showFPS !== undefined ? prefs.showFPS : true,
          showPerformancePanel: prefs.showPerformancePanel !== undefined ? prefs.showPerformancePanel : true,
        });
        // Apply voice settings
        setInstantVoiceEnabled(prefs.autoPlayVoice !== undefined ? prefs.autoPlayVoice : true);
        setShowPerformancePanel(prefs.showPerformancePanel !== undefined ? prefs.showPerformancePanel : false);
      } catch (error) {
        console.error('Failed to load preferences:', error);
      }
    }
  }, []);

  // 🎯 Load settings from backend on mount
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const response = await fetch(`${BACKEND_URL}/get_settings`);
        const data = await response.json();

        if (data.success) {
          const settings = data.settings;
          setStaticConfidence(settings.static_confidence_threshold || 80);
          setDynamicConfidence(settings.lstm_confidence_threshold || 30);
          // Motion threshold will be added to UI later
          console.log('✅ Settings loaded from backend:', settings);
        }
      } catch (error) {
        console.error('❌ Failed to load settings:', error);
      }
    };

    loadSettings();
  }, []);

  // 🎯 Update backend when confidence thresholds change
  const updateBackendSettings = async (updates: {
    static_confidence_threshold?: number;
    lstm_confidence_threshold?: number;
    motion_threshold?: number;
  }) => {
    try {
      const response = await fetch(`${BACKEND_URL}/update_settings`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(updates)
      });

      const data = await response.json();

      if (data.success) {
        console.log('✅ Settings updated:', updates);
      } else {
        console.error('❌ Settings update failed:', data.message);
      }
    } catch (error) {
      console.error('❌ Failed to update settings:', error);
    }
  };

  const malayDictionary = [
    // === GREETINGS & POLITENESS ===
    "selamat", "pagi", "petang", "malam", "tengahari", "terima", "kasih", "sama",
    "apa", "khabar", "jumpa", "nanti", "maaf", "tolong", "silakan", "permisi",

    // === PRONOUNS ===
    "saya", "aku", "awak", "kamu", "anda", "dia", "beliau", "kami", "kita",
    "mereka", "kalian", "ini", "itu", "tersebut",

    // === COMMON VERBS ===
    "ada", "adalah", "makan", "minum", "tidur", "bangun", "kerja", "belajar",
    "mengajar", "baca", "tulis", "dengar", "lihat", "tengok", "faham", "mengerti",
    "datang", "pergi", "balik", "pulang", "ambil", "beri", "buat", "bagi",
    "boleh", "mahu", "mau", "hendak", "nak", "suka", "cinta", "sayang", "rindu",
    "tunggu", "cari", "jumpa", "temu", "tanya", "jawab", "kata", "cakap", "bicara",
    "pikir", "fikir", "rasa", "tahu", "kenal", "ingat", "lupa", "dapat", "jadi",
    "main", "bermain", "lari", "jalan", "duduk", "berdiri", "buka", "tutup",
    "masuk", "keluar", "naik", "turun", "pakai", "guna", "cuba", "coba",

    // === ADJECTIVES ===
    "baik", "buruk", "bagus", "elok", "besar", "kecil", "panjang", "pendek",
    "lebar", "sempit", "panas", "sejuk", "dingin", "suam", "tinggi", "rendah",
    "cepat", "laju", "lambat", "perlahan", "cantik", "jelita", "hodoh", "hodoh",
    "senang", "mudah", "susah", "sukar", "pandai", "pintar", "bodoh", "dungu",
    "kaya", "tajir", "miskin", "papa", "sihat", "cergas", "sakit", "lemah",
    "gemuk", "tambun", "kurus", "langsing", "muda", "tua", "baru", "lama",
    "betul", "benar", "salah", "palsu", "penuh", "kosong", "ramai", "sepi",

    // === TIME & TEMPORAL ===
    "masa", "waktu", "jam", "minit", "saat", "detik", "hari", "minggu", "bulan",
    "tahun", "sekarang", "kini", "dulu", "dahulu", "lepas", "lalu", "esok",
    "besok", "semalam", "kelmarin", "kemudian", "nanti", "lusa", "tulat",
    "pagi", "tengahari", "petang", "malam", "awal", "lewat", "lambat", "cepat",
    "selalu", "sering", "kerap", "kadang", "jarang", "sekali", "lagi",

    // === PLACES ===
    "tempat", "lokasi", "kawasan", "rumah", "hotel", "sekolah", "universiti",
    "kolej", "pejabat", "kedai", "pasar", "restoran", "hospital", "klinik",
    "bandar", "pekan", "kampung", "desa", "negara", "negeri", "wilayah",
    "dunia", "jalan", "lorong", "gang", "bilik", "kamar", "dapur", "tandas",

    // === FAMILY ===
    "keluarga", "ibu", "emak", "mak", "bapa", "ayah", "pak", "anak", "adik",
    "kakak", "kak", "abang", "bang", "cucu", "datuk", "tok", "nenek", "opah",
    "bonda", "ayahanda", "ibunda", "saudara", "sepupu", "makcik", "pakcik",

    // === EDUCATION ===
    "pelajar", "murid", "guru", "cikgu", "pensyarah", "profesor", "doktor",
    "sarjana", "ijazah", "diploma", "sijil", "peperiksaan", "exam", "ujian",
    "kelas", "darjah", "tingkatan", "tahun", "semester", "subjek", "mata pelajaran",

    // === TECHNOLOGY ===
    "komputer", "laptop", "telefon", "fon", "handphone", "internet", "rangkaian",
    "aplikasi", "app", "perisian", "software", "laman", "web", "emel", "email",
    "mesej", "pesan", "data", "maklumat", "fail", "folder", "skrin", "papan kekunci",

    // === NUMBERS (WORDS) ===
    "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "lapan", "sembilan",
    "sepuluh", "sebelas", "dua belas", "belas", "puluh", "dua puluh", "tiga puluh",
    "ratus", "seratus", "ribu", "seribu", "juta", "sejuta", "bilion",

    // === QUESTION WORDS ===
    "apa", "siapa", "bila", "bilakah", "mana", "manakah", "di mana", "ke mana",
    "mengapa", "kenapa", "bagaimana", "macam mana", "berapa",

    // === CONJUNCTIONS & PREPOSITIONS ===
    "dan", "dengan", "atau", "tetapi", "tapi", "namun", "akan", "walau",
    "walaupun", "kalau", "jika", "jikalau", "sebab", "kerana", "untuk", "bagi",
    "dari", "daripada", "ke", "kepada", "pada", "di", "dalam", "luar",
    "atas", "bawah", "depan", "hadapan", "belakang", "kiri", "kanan", "tengah",
    "antara", "sekitar", "dekat", "hampir", "jauh",

    // === ACTIONS & VERBS ===
    "buka", "tutup", "masuk", "keluar", "naik", "turun", "taruh", "letak",
    "hantar", "kirim", "terima", "bawa", "angkat", "cabut", "tarik", "tolak",
    "dorong", "picit", "tekan", "sentuh", "pegang", "genggam", "lepas",

    // === FOOD & DRINKS ===
    "makanan", "minuman", "nasi", "roti", "mee", "kuih", "kek", "ayam", "ikan",
    "daging", "lembu", "kambing", "sayur", "sayuran", "buah", "buahan", "pisang",
    "epal", "oren", "limau", "air", "teh", "kopi", "susu", "jus", "sirap",

    // === EMOTIONS & FEELINGS ===
    "rasa", "perasaan", "emosi", "gembira", "bahagia", "senang", "hati", "sedih",
    "dukacita", "marah", "berang", "geram", "takut", "gerun", "bimbang", "risau",
    "bosan", "jemu", "seronok", "teruja", "kecewa", "hampa", "harap", "bangga",
    "malu", "segan", "suka", "cinta", "sayang", "benci", "lega",

    // === COLORS ===
    "warna", "merah", "biru", "hijau", "kuning", "hitam", "putih", "kelabu",
    "abu", "coklat", "oren", "jingga", "ungu", "lembayung", "pink", "merah jambu",

    // === NATURE & WEATHER ===
    "alam", "semula jadi", "langit", "bumi", "tanah", "air", "api", "angin",
    "hujan", "panas", "sejuk", "mendung", "cerah", "ribut", "taufan", "petir",
    "kilat", "guntur", "pokok", "pohon", "kayu", "daun", "bunga", "buah",

    // === BODY PARTS ===
    "badan", "kepala", "rambut", "muka", "wajah", "mata", "hidung", "telinga",
    "mulut", "bibir", "gigi", "lidah", "leher", "bahu", "tangan", "jari",
    "kaki", "lutut", "perut", "dada", "belakang", "punggung",

    // === DIRECTIONS & POSITIONS ===
    "arah", "utara", "selatan", "timur", "barat", "kiri", "kanan", "hadapan",
    "depan", "belakang", "atas", "bawah", "dalam", "luar", "tengah", "tepi",
    "sudut", "sisi", "sebelah",

    // === COMMON WORDS ===
    "ya", "tidak", "tak", "tiada", "mungkin", "barangkali", "pasti", "tentu",
    "juga", "pun", "lah", "kah", "sangat", "amat", "terlalu", "agak", "sedikit",
    "sikit", "banyak", "semua", "setiap", "tiap", "setiap", "semua", "segala",
    "hanya", "sahaja", "cuma", "sendiri", "bersama", "sama", "lain", "berbeza",

    // === VERBS (ADDITIONAL) ===
    "harap", "nak", "minta", "mohon", "suruh", "ajar", "tunjuk", "beritahu",
    "cerita", "bagitahu", "panggil", "teriak", "jerit", "bisik", "nyanyi",
    "menyanyi", "tari", "menari", "lukis", "melukis", "gambar", "potong",
    "gunting", "jahit", "masak", "memasak", "basuh", "cuci", "gosok", "sapu",

    // === STATUS & STATE ===
    "jadi", "menjadi", "jadikan", "kena", "terkena", "dapat", "perolehi",
    "hilang", "lesap", "tinggal", "tertinggal", "pecah", "patah", "rosak",
    "hancur", "musnah", "siap", "selesai", "tamat", "habis", "abis", "penuh",
    "kosong", "lapang", "longgar", "ketat", "sesak",

    // === ADDITIONAL COMMON WORDS ===
    "hal", "perkara", "benda", "barang", "objek", "sesuatu", "apa-apa",
    "siapa-siapa", "mana-mana", "masing-masing", "sebahagian", "separuh",
    "seluruh", "keseluruhan", "rata", "purata", "jumlah", "total", "bilangan",
    "nombor", "angka", "huruf", "perkataan", "ayat", "karangan",

    // === SIGN LANGUAGE SPECIFIC ===
    "isyarat", "bahasa", "tangan", "gesture", "tanda", "simbol", "komunikasi",
    "maksud", "erti", "makna", "arti", "terjemah", "translate", "faham", "mengerti"
  ];

  // Check auth
  useEffect(() => {
    const checkAuth = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        toast({
          title: "Please log in",
          description: "You need to log in to use the translator",
          variant: "destructive"
        });
        navigate('/auth');
        return;
      }
      setUser(session.user);
    };
    checkAuth();

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!session) {
        navigate('/auth');
      } else {
        setUser(session.user);
      }
    });

    return () => subscription.unsubscribe();
  }, [navigate, toast]);

  // Always show tutorial on page visit
  useEffect(() => {
    // Show tutorial after a short delay every time
    const timer = setTimeout(() => {
      setShowTutorial(true);
    }, 1000);
    return () => clearTimeout(timer);
  }, []);

  const completeTutorial = () => {
    localStorage.setItem('hasSeenTranslatorTutorial', 'true');
    setShowTutorial(false);
    setTutorialStep(0);
  };

  const restartTutorial = () => {
    setTutorialStep(0);
    setShowTutorial(true);
  };

  const tutorialSteps = [
    {
      icon: Hand,
      title: "Welcome to Smart BIM Translator! 👋",
      description: "Let's take a quick tour to help you get started with translating sign language gestures.",
      details: [
        "This tutorial will guide you through all the features",
        "You can restart this tutorial anytime from the Help button",
        "Let's begin!"
      ]
    },
    {
      icon: Hand,
      title: "Choose Your Gesture Mode",
      description: "Select between Static and Dynamic gesture detection",
      details: [
        "📍 Static Mode: 25 hand positions (A-Z alphabet signs)",
        "🎬 Dynamic Mode: 5 motion gestures (Salam, Terima Kasih, Tolong, Ya, Tidak)",
        "🔄 Toggle between modes using the mode button",
        "🎯 Each mode uses different AI models optimized for that type",
        "💡 Choose based on what gesture you want to perform!"
      ]
    },
    {
      icon: Activity,
      title: "Fine-Tune Detection Settings",
      description: "Adjust confidence thresholds for optimal accuracy",
      details: [
        "🎚️ Static Confidence (50-95%): Controls letter sign detection",
        "🎚️ LSTM Confidence (10-60%): Controls motion gesture detection",
        "🎚️ Motion Sensitivity (3-15px): How much movement triggers dynamic gestures",
        "⚡ Lower values = more sensitive, higher = more accurate",
        "💾 Settings sync to backend automatically!"
      ]
    },
    {
      icon: Zap,
      title: "Smart AI Detection Mode",
      description: "Our intelligent Auto mode detects gestures with hold-to-confirm",
      details: [
        "📍 Hold your hand steady in the gesture position",
        "⏱️ Keep it stable for 1.5 seconds to confirm (Static mode)",
        "✅ You'll see a progress bar filling up",
        "🎯 The gesture is added when the bar is full",
        "🎬 In Dynamic mode, perform the motion - 'Analyzing motion...' appears",
        "💡 This prevents accidental detections!"
      ]
    },
    {
      icon: MousePointer,
      title: "Manual Detection Mode",
      description: "For more control, switch to Manual mode",
      details: [
        "🖱️ Click to capture the current gesture instantly",
        "⚡ No waiting required",
        "🎮 Great for experienced users",
        "🔄 Toggle between Auto/Manual anytime"
      ]
    },
    {
      icon: SpellCheck,
      title: "Spelling Mode",
      description: "Spell words letter by letter with auto-correct",
      details: [
        "🔤 Sign each letter (A-Z) using Static mode",
        "🌟 Smart auto-correct fixes common mistakes",
        "👌 Sign 'SPACE' to add a space",
        "🔙 Sign 'BACKSPACE' to delete",
        "📝 Perfect for spelling names or specific words"
      ]
    },
    {
      icon: Type,
      title: "Normal Translation Mode",
      description: "Full phrases and sentences",
      details: [
        "💬 Sign complete phrases in both Static and Dynamic modes",
        "🤖 AI detects gestures with confidence scores",
        "📄 Text appears in the document editor",
        "✏️ Edit the document freely after translation",
        "📊 See confidence percentage for each detection"
      ]
    },
    {
      icon: BookOpen,
      title: "Additional Features",
      description: "More tools to enhance your experience",
      details: [
        "🔊 Voice Output: Hear translations spoken aloud",
        "📜 History: View all your past translations",
        "💬 AI Chat: Get help learning BIM signs",
        "🎨 Document Editor: Edit and format your text",
        "⚙️ Settings: Adjust thresholds in real-time without restarting",
        "💾 Everything is saved to your account automatically"
      ]
    },
    {
      icon: Zap,
      title: "⌨️ Keyboard Shortcuts",
      description: "Work faster with keyboard shortcuts",
      details: [
        "⌨️ Ctrl+Space - Start/Stop Translation",
        "⌨️ Ctrl+M - Toggle Static/Dynamic Mode",
        "⌨️ Ctrl+S - Toggle Spelling Mode",
        "⌨️ Ctrl+C - Copy document to clipboard",
        "⌨️ Ctrl+K - Clear document",
        "⌨️ Space - Confirm gesture (Manual mode)",
        "⌨️ Esc - Cancel/Reject gesture",
        "💡 Hover over buttons to see shortcuts!"
      ]
    }
  ];

  const nextTutorialStep = () => {
    if (tutorialStep < tutorialSteps.length - 1) {
      setTutorialStep(tutorialStep + 1);
    } else {
      completeTutorial();
    }
  };

  const previousTutorialStep = () => {
    if (tutorialStep > 0) {
      setTutorialStep(tutorialStep - 1);
    }
  };

  const startCamera = async () => {
    try {
      console.log('🎥 Starting camera...');

      // First check if backend is reachable
      console.log('🔍 Checking backend status...');
      const statusCheck = await fetch(`${BACKEND_URL}/status`, {
        method: 'GET',
        signal: AbortSignal.timeout(5000) // 5 second timeout
      });

      if (!statusCheck.ok) {
        throw new Error(`Backend returned ${statusCheck.status}`);
      }

      console.log('✅ Backend is reachable');

      // Start backend camera
      const response = await fetch(`${BACKEND_URL}/run_camera`, {
        method: 'POST',
        signal: AbortSignal.timeout(5000)
      });

      if (!response.ok) {
        throw new Error(`Camera endpoint returned ${response.status}`);
      }

      const data = await response.json();
      console.log('📡 Backend response:', data);

      if (data.success || data.status === "Camera already running") {
        // Set img src to /video_feed
        const imgElement = cameraFeedRef.current?.getVideoElement();
        if (imgElement) {
          imgElement.src = `${BACKEND_URL}/video_feed`;
          console.log('✅ Camera stream set to:', imgElement.src);
        }

        setIsCameraActive(true);

        toast({
          title: "Camera activated",
          description: "Backend camera is now streaming"
        });
      } else {
        throw new Error("Failed to start camera");
      }
    } catch (error: any) {
      console.error('❌ Camera error:', error);

      let errorMessage = "Make sure Flask backend is running (python app.py)";

      if (error.name === 'TimeoutError') {
        errorMessage = "Backend timeout - Flask server might be slow or not responding";
      } else if (error.message?.includes('Failed to fetch') || error.message?.includes('NetworkError')) {
        errorMessage = "Cannot connect to backend. Is Flask running on port 5000?";
      } else if (error.message?.includes('429')) {
        errorMessage = "Rate limit exceeded. Wait a moment and try again.";
      } else if (error.message?.includes('CORS')) {
        errorMessage = "CORS error - Backend security settings blocking connection";
      }

      toast({
        title: "Camera error",
        description: errorMessage,
        variant: "destructive"
      });
    }
  };

  const stopCamera = () => {
    const videoElement = cameraFeedRef.current?.getVideoElement();
    if (videoElement) {
      videoElement.src = "";
    }

    setIsCameraActive(false);

    toast({
      title: "Camera stopped",
      description: "Video stream stopped"
    });
  };

  // Levenshtein distance for spelling suggestions
  const levenshteinDistance = (a: string, b: string): number => {
    const matrix = [];
    for (let i = 0; i <= b.length; i++) {
      matrix[i] = [i];
    }
    for (let j = 0; j <= a.length; j++) {
      matrix[0][j] = j;
    }
    for (let i = 1; i <= b.length; i++) {
      for (let j = 1; j <= a.length; j++) {
        if (b.charAt(i - 1) === a.charAt(j - 1)) {
          matrix[i][j] = matrix[i - 1][j - 1];
        } else {
          matrix[i][j] = Math.min(
            matrix[i - 1][j - 1] + 1,
            matrix[i][j - 1] + 1,
            matrix[i - 1][j] + 1
          );
        }
      }
    }
    return matrix[b.length][a.length];
  };

  // Get spelling suggestions
  const getSuggestions = (word: string): string[] => {
    const wordLower = word.toLowerCase();

    const suggestions = malayDictionary
      .map(dictWord => ({
        word: dictWord,
        distance: levenshteinDistance(wordLower, dictWord.toLowerCase())
      }))
      .filter(item => item.distance <= 2)
      .sort((a, b) => a.distance - b.distance)
      .slice(0, 5)
      .map(item => item.word);

    return suggestions.length > 0 ? suggestions : ["No suggestions"];
  };

  // Check spelling when translation stops
  const checkSpelling = async () => {
    if (!documentText.trim()) {
      toast({
        title: "Document is empty",
        description: "No text to check",
        variant: "destructive"
      });
      return;
    }

    setIsCheckingSpelling(true);
    setShowSpellingPanel(true);

    toast({
      title: "Checking spelling...",
      description: "AI is analyzing your document"
    });

    await new Promise(resolve => setTimeout(resolve, 1500));

    const words = documentText.split(/\s+/);
    const errors: SpellingError[] = [];
    let currentIndex = 0;

    words.forEach(word => {
      const cleanWord = word.replace(/[.,!?;:]/g, '').toLowerCase();
      const wordStart = documentText.indexOf(word, currentIndex);
      const wordEnd = wordStart + word.length;

      if (cleanWord && !malayDictionary.includes(cleanWord)) {
        errors.push({
          word: word,
          startIndex: wordStart,
          endIndex: wordEnd,
          suggestions: getSuggestions(cleanWord)
        });
      }

      currentIndex = wordEnd;
    });

    setSpellingErrors(errors);
    setIsCheckingSpelling(false);

    if (errors.length === 0) {
      toast({
        title: "✓ Perfect spelling!",
        description: "No spelling errors found",
      });
      setShowSpellingPanel(false);
    } else {
      toast({
        title: `${errors.length} spelling error(s) found`,
        description: "Click on words for suggestions",
        variant: "destructive"
      });
    }
  };

  // Replace word in document
  const replaceWord = (error: SpellingError, suggestion: string) => {
    const before = documentText.substring(0, error.startIndex);
    const after = documentText.substring(error.endIndex);
    const newText = before + suggestion + after;

    setDocumentText(newText);
    setSpellingErrors(prev => prev.filter(e => e !== error));

    toast({
      title: "Corrected!",
      description: `"${error.word}" → "${suggestion}"`,
      duration: 2000
    });
  };

  // Highlight misspelled words
  const renderDocumentWithHighlights = () => {
    if (spellingErrors.length === 0) {
      return <span>{documentText}<span className="inline-block w-2 h-5 bg-primary ml-1 animate-pulse"></span></span>;
    }

    const parts = [];
    let lastIndex = 0;

    spellingErrors.forEach((error, index) => {
      parts.push(
        <span key={`text-${index}`}>
          {documentText.substring(lastIndex, error.startIndex)}
        </span>
      );

      parts.push(
        <Popover key={`error-${index}`}>
          <PopoverTrigger asChild>
            <span className="bg-red-100 text-red-600 underline decoration-wavy cursor-pointer hover:bg-red-200 px-1 rounded">
              {error.word}
            </span>
          </PopoverTrigger>
          <PopoverContent className="w-64">
            <div className="space-y-2">
              <div className="flex items-center gap-2 mb-3">
                <AlertCircle className="h-4 w-4 text-red-500" />
                <p className="text-sm font-semibold">Suggestions:</p>
              </div>
              {error.suggestions[0] !== "No suggestions" ? (
                error.suggestions.map((suggestion, i) => (
                  <Button
                    key={i}
                    variant="outline"
                    size="sm"
                    className="w-full justify-start"
                    onClick={() => replaceWord(error, suggestion)}
                  >
                    <CheckCircle className="h-3 w-3 mr-2 text-green-500" />
                    {suggestion}
                  </Button>
                ))
              ) : (
                <p className="text-sm text-muted-foreground">No suggestions available</p>
              )}
            </div>
          </PopoverContent>
        </Popover>
      );

      lastIndex = error.endIndex;
    });

    parts.push(
      <span key="text-end">
        {documentText.substring(lastIndex)}
        <span className="inline-block w-2 h-5 bg-primary ml-1 animate-pulse"></span>
      </span>
    );

    return <>{parts}</>;
  };

  const startTranslation = async () => {
    if (!isCameraActive) {
      toast({
        title: "Camera not active",
        description: "Please turn on the camera first",
        variant: "destructive"
      });
      return;
    }

    if (!user) {
      toast({
        title: "Error",
        description: "Please log in to use the translator",
        variant: "destructive"
      });
      return;
    }

    setIsTranslating(!isTranslating);

    if (!isTranslating) {
      setSpellingErrors([]);
      setShowSpellingPanel(false);

      const modeText = isSpellingMode ? "Spelling Mode" : "Normal Mode";
      toast({
        title: `Translation started (${modeText})`,
        description: isSpellingMode
          ? "System will spell words letter by letter"
          : "System is analyzing your hand movements"
      });

      // Connect to backend SSE for real gesture detection
      const eventSource = new EventSource(`${BACKEND_URL}/events`);
      eventSourceRef.current = eventSource;

      // Frontend-side deduplication to prevent rapid repeats
      const FRONTEND_COOLDOWN_MS = 2000; // 2 seconds cooldown on frontend

      eventSource.onmessage = async (event) => {
        try {
          const data = JSON.parse(event.data);
          const { hand_sign, finger_gesture, is_stable, stability_percentage, fps } = data;

          // Ignore "No hand detected" and status messages
          if (hand_sign.toLowerCase().includes('no hand') ||
              hand_sign.toLowerCase().includes('no detected') ||
              hand_sign.toLowerCase().includes('waiting for motion') ||
              hand_sign.toLowerCase().includes('analyzing motion')) {
            // Show status message but don't process as gesture
            if (hand_sign.toLowerCase().includes('analyzing motion') ||
                hand_sign.toLowerCase().includes('waiting for motion')) {
              console.log('📊 Status:', hand_sign);
              setCurrentTranslation(hand_sign); // Show status message
              setConfidence(0);
            } else {
              console.log('👋 No hand detected - clearing state');
              setCurrentTranslation("");
              setConfidence(0);
            }
            setIsHolding(false);
            setHoldProgress(0);
            pendingGestureRef.current = null;
            setPendingGesture(null);
            if (holdTimerRef.current) {
              clearInterval(holdTimerRef.current);
              holdTimerRef.current = null;
            }
            return;
          }

          // Get real confidence from backend
          const confidence = Math.round(data.hand_confidence || 0);
          setConfidence(confidence);
          setStabilityPercentage(stability_percentage || 0);

          // Check if this is a dynamic/LSTM gesture
          const isDynamicGesture = data.gesture_type === 'lstm' || data.gesture_type === 'dynamic';

          // 🎯 SEPARATE CONFIDENCE THRESHOLDS for Static vs Dynamic
          const currentThreshold = isDynamicGesture ? dynamicConfidence : staticConfidence;

          // Apply appropriate confidence filter based on gesture type
          if (confidence < currentThreshold) {
            console.log(`⚠️ Confidence too low: ${confidence}% < ${currentThreshold}% (${isDynamicGesture ? 'dynamic' : 'static'} threshold) - ignoring gesture`);
            setCurrentTranslation("");
            setConfidence(0);
            // Clear pending gesture state
            setIsHolding(false);
            setHoldProgress(0);
            pendingGestureRef.current = null;
            setPendingGesture(null);
            if (holdTimerRef.current) {
              clearInterval(holdTimerRef.current);
              holdTimerRef.current = null;
            }
            return;
          }

          // Log gesture acceptance
          console.log(`✅ ${isDynamicGesture ? 'LSTM' : 'Static'} Gesture accepted: ${hand_sign} (${confidence}% >= ${currentThreshold}%)`);


          console.log('✅ Backend gesture:', {
            hand_sign,
            finger_gesture,
            confidence,
            is_stable,
            stability_percentage,
            detectionMode,
            threshold: userPreferences.confidenceThreshold
          });

          // Get current mode and voice state
          const currentMode = spellingModeRef.current;
          const voiceEnabled = voiceEnabledRef.current;

          // 🤖 SMART AI DETECTION LOGIC
          const currentDetectionMode = detectionMode;

          console.log('🎯 Detection mode:', currentDetectionMode, 'Stable:', is_stable, 'Pending:', pendingGestureRef.current);
          console.log('🔍 Condition check:', {
            isAuto: currentDetectionMode === 'auto',
            isStable: is_stable,
            isStableType: typeof is_stable,
            isNew: hand_sign !== pendingGestureRef.current,
            willStartTimer: (currentDetectionMode === 'auto' && is_stable && hand_sign !== pendingGestureRef.current)
          });

          // Helper function to add gesture to document
          const addGestureToDocument = async (gestureText: string) => {
            if (currentMode) {
              // SPELLING MODE
              const gesture = gestureText.toUpperCase();

              if (gesture === "SPACE") {
                // Auto-correct before adding space
                if (currentWord.trim()) {
                  const wordLower = currentWord.toLowerCase();
                  if (!malayDictionary.includes(wordLower)) {
                    // Word not in dictionary - auto-correct
                    const suggestions = getSuggestions(currentWord);
                    if (suggestions[0] !== "No suggestions") {
                      // Replace last word with suggestion
                      const beforeWord = documentText.substring(0, documentText.lastIndexOf(currentWord));
                      setDocumentText(beforeWord + suggestions[0] + ' ');

                      // Voice out the corrected word
                      if (voiceEnabled) {
                        speakText(suggestions[0]);
                      }

                      toast({
                        title: `✓ ${currentWord} → ${suggestions[0]}`,
                        duration: 1500
                      });
                    } else {
                      setDocumentText(prev => prev + " ");
                    }
                  } else {
                    // Word is correct - voice it out
                    if (voiceEnabled) {
                      speakText(currentWord);
                    }
                    setDocumentText(prev => prev + " ");
                    toast({ title: `✓ ${currentWord}`, duration: 1000 });
                  }
                } else {
                  setDocumentText(prev => prev + " ");
                }
                setCurrentWord("");
              } else if (gesture === "BACKSPACE" || gesture === "DELETE") {
                setDocumentText(prev => prev.slice(0, -1));
                setCurrentWord(prev => prev.slice(0, -1));
                toast({ title: "BACKSPACE", duration: 1000 });
              } else if (gesture === "ENTER") {
                setDocumentText(prev => prev + "\n");
                setCurrentWord("");
                toast({ title: "ENTER", duration: 1000 });
              } else if (gesture.length === 1 && /[A-Z]/.test(gesture)) {
                setDocumentText(prev => prev + gesture);
                setCurrentWord(prev => prev + gesture);

                try {
                  if (user?.id) {
                    const insertData = {
                      user_id: user.id,
                      hand_sign: gesture,
                      finger_gesture: null as string | null,
                      full_translation: gesture,
                      confidence: confidence,
                      voice_played: voiceEnabled
                    };
                    await supabase.from('translation_history').insert(insertData);
                  }

                  if (voiceEnabled) speakText(gesture);
                } catch (error) {
                  console.error('Error saving translation:', error);
                }
              }
            } else {
              // NORMAL MODE
              const phrase = gestureText;
              setDocumentText(prev => {
                if (!prev) return phrase;
                return prev + " " + phrase;
              });

              try {
                if (user?.id) {
                  const insertData = {
                    user_id: user.id,
                    hand_sign: hand_sign,
                    finger_gesture: (finger_gesture || null) as string | null,
                    full_translation: phrase,
                    confidence: confidence,
                    voice_played: voiceEnabled
                  };
                  await supabase.from('translation_history').insert(insertData);
                }

                if (voiceEnabled) speakText(phrase);
              } catch (error) {
                console.error('Error saving translation:', error);
              }
            }
          };

          // ========== AUTO MODE: Smart Hold-to-Confirm ==========
          if (currentDetectionMode === 'auto' && is_stable) {
            setCurrentTranslation(hand_sign);

            // 🤖 DYNAMIC GESTURES: Show progress bar during delay (like static mode)
            if (isDynamicGesture) {
              console.log(`🚀 LSTM gesture - starting ${dynamicDelay}s delay with progress bar`);

              // Set up pending gesture state
              pendingGestureRef.current = hand_sign;
              setPendingGesture(hand_sign);
              setIsHolding(true);
              setHoldProgress(0);

              // Animate progress bar during delay
              const DELAY_MS = dynamicDelay * 1000;
              const INTERVAL_MS = 50;
              const startTime = Date.now();

              const progressInterval = setInterval(() => {
                const elapsed = Date.now() - startTime;
                const progress = Math.min((elapsed / DELAY_MS) * 100, 100);
                setHoldProgress(progress);

                if (progress >= 100) {
                  clearInterval(progressInterval);
                }
              }, INTERVAL_MS);

              // Wait for dynamic delay
              await new Promise(resolve => setTimeout(resolve, DELAY_MS));

              // Clean up progress
              clearInterval(progressInterval);
              setIsHolding(false);
              setHoldProgress(0);
              pendingGestureRef.current = null;
              setPendingGesture(null);

              // Add to document after delay
              await addGestureToDocument(hand_sign);

              // Update performance stats
              setPerformanceStats(prev => {
                const newGestureCount = prev.gestureCount + 1;
                const newAvgConfidence = Math.round((prev.avgConfidence * prev.gestureCount + confidence) / newGestureCount);

                const newFrequency = { ...prev.gestureFrequency };
                newFrequency[hand_sign] = (newFrequency[hand_sign] || 0) + 1;

                let mostUsed = '';
                let maxCount = 0;
                Object.entries(newFrequency).forEach(([gesture, count]) => {
                  if (count > maxCount) {
                    maxCount = count;
                    mostUsed = gesture;
                  }
                });

                const sessionTime = Math.floor((Date.now() - prev.sessionStart) / 1000);

                return {
                  fps: 0,
                  gestureCount: newGestureCount,
                  avgConfidence: newAvgConfidence,
                  detectionTime: 0,
                  sessionStart: prev.sessionStart,
                  mostUsedGesture: mostUsed,
                  gestureFrequency: newFrequency,
                  totalSessionTime: sessionTime
                };
              });

              // Prevent immediate re-detection
              lastProcessedGestureRef.current = hand_sign;
              lastProcessedTimeRef.current = Date.now();

              // Success toast
              toast({
                title: `✓ ${hand_sign}`,
                duration: 800
              });

              return; // Skip hold timer logic
            }

            // Check if this is a new gesture (different from pending)
            if (hand_sign !== pendingGestureRef.current) {
              console.log('🔄 Starting hold timer for:', hand_sign, '| Confidence:', confidence, '%');

              // Clear any existing timer
              if (holdTimerRef.current) {
                clearInterval(holdTimerRef.current);
                holdTimerRef.current = null;
              }

              // Start new hold timer
              pendingGestureRef.current = hand_sign; // Update ref immediately
              setPendingGesture(hand_sign); // Update state for UI
              setIsHolding(true);
              setHoldProgress(0);

              // Capture the gesture in the closure
              const capturedGesture = hand_sign;
              const HOLD_DURATION_MS = holdDuration * 1000; // Convert seconds to milliseconds
              const INTERVAL_MS = 50; // Update every 50ms
              const startTime = Date.now();

              console.log(`🕐 Timer started at ${startTime} for "${capturedGesture}"`);

              let tickCount = 0;
              holdTimerRef.current = setInterval(async () => {
                tickCount++;
                const elapsed = Date.now() - startTime;
                const progress = Math.min((elapsed / HOLD_DURATION_MS) * 100, 100);
                setHoldProgress(progress);

                // Log EVERY tick for debugging
                console.log(`⏱️ Tick #${tickCount}: ${Math.floor(progress)}% | Elapsed: ${elapsed}ms`);

                // Log every ~300ms
                if (Math.floor(elapsed / 300) > Math.floor((elapsed - INTERVAL_MS) / 300)) {
                  console.log(`⏳ Progress: ${Math.floor(progress)}% | Elapsed: ${elapsed}ms`);
                }

                if (progress >= 100) {
                  console.log('✅ Hold completed! Confirming:', capturedGesture);
                  // ✅ CONFIRMED! Add to document
                  clearInterval(holdTimerRef.current!);
                  holdTimerRef.current = null;

                  // Await the document update
                  await addGestureToDocument(capturedGesture);

                  setIsHolding(false);
                  setHoldProgress(0);
                  pendingGestureRef.current = null;
                  setPendingGesture(null);

                  // Update performance stats with enhanced analytics
                  setPerformanceStats(prev => {
                    const newGestureCount = prev.gestureCount + 1;
                    const newAvgConfidence = Math.round((prev.avgConfidence * prev.gestureCount + confidence) / newGestureCount);

                    // Update gesture frequency
                    const newFrequency = { ...prev.gestureFrequency };
                    newFrequency[capturedGesture] = (newFrequency[capturedGesture] || 0) + 1;

                    // Find most used gesture
                    let mostUsed = '';
                    let maxCount = 0;
                    Object.entries(newFrequency).forEach(([gesture, count]) => {
                      if (count > maxCount) {
                        maxCount = count;
                        mostUsed = gesture;
                      }
                    });

                    // Calculate session time
                    const sessionTime = Math.floor((Date.now() - prev.sessionStart) / 1000);

                    return {
                      fps: 0,  // FPS monitoring disabled
                      gestureCount: newGestureCount,
                      avgConfidence: newAvgConfidence,
                      detectionTime: elapsed,
                      sessionStart: prev.sessionStart,
                      mostUsedGesture: mostUsed,
                      gestureFrequency: newFrequency,
                      totalSessionTime: sessionTime
                    };
                  });

                  // Prevent immediate re-detection
                  lastProcessedGestureRef.current = capturedGesture;
                  lastProcessedTimeRef.current = Date.now();

                  // Success toast
                  toast({
                    title: `✓ ${capturedGesture}`,
                    duration: 800
                  });
                }
              }, INTERVAL_MS);
            }
            // If same gesture and stable, timer continues automatically
          } else if (currentDetectionMode === 'auto' && !is_stable) {
            // Gesture unstable - show it but don't cancel timer yet
            setCurrentTranslation(hand_sign);
          } else if (currentDetectionMode === 'manual' && is_stable) {
            // ========== MANUAL MODE: Show gesture, wait for user confirm ==========
            setCurrentTranslation(hand_sign);
            setPendingGesture(hand_sign);
            setIsHolding(false);
          }

        } catch (error) {
          console.error('Error processing gesture event:', error);
        }
      };

      eventSource.onerror = (error) => {
        console.error('EventSource error:', error);
        toast({
          title: "Connection error",
          description: "Lost connection to backend. Please restart translation.",
          variant: "destructive"
        });
        eventSource.close();
        setIsTranslating(false);
      };

    } else {
      // Stop translation
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
        eventSourceRef.current = null;
      }

      // Stop any ongoing speech
      if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }

      toast({
        title: "Translation stopped",
        description: "You can manually edit the document or check spelling",
      });
    }
  };

  const handleLogout = async () => {
    try {
      // 1. Try to sign out from Supabase with timeout (may fail due to network)
      try {
        const controller = new AbortController();
        const timeoutId = setTimeout(() => controller.abort(), 3000);
        await supabase.auth.signOut();
        clearTimeout(timeoutId);
      } catch (signOutError: any) {
        console.warn('Sign out request failed, continuing with local cleanup:', signOutError.message);
      }

      // 2. Clear ALL storage (local logout always works)
      localStorage.clear();
      sessionStorage.clear();

      // 3. Show success message
      toast({
        title: "Logged Out",
        description: "You have been successfully logged out",
      });

      // 4. Force page reload to clear state
      window.location.href = '/auth';

    } catch (error: any) {
      console.error('Error logging out:', error);

      // Force local logout anyway
      localStorage.clear();
      sessionStorage.clear();

      toast({
        title: "Logged Out Locally",
        description: "Session cleared from this device",
      });

      window.location.href = '/auth';
    }
  };

  const clearDocument = () => {
    setDocumentText("");
    setCurrentWord("");
    setSpellingErrors([]);
    setShowSpellingPanel(false);
    toast({
      title: "Document cleared",
      description: "Document content has been cleared"
    });
  };

  // Manual confirm button handler
  const confirmPendingGesture = () => {
    if (pendingGesture) {
      const addGestureDirectly = async () => {
        const currentMode = spellingModeRef.current;
        const voiceEnabled = voiceEnabledRef.current;
        const gesture = currentMode ? pendingGesture.toUpperCase() : pendingGesture;

        if (currentMode) {
          // Spelling mode
          if (gesture.length === 1 && /[A-Z]/.test(gesture)) {
            setDocumentText(prev => prev + gesture);
            setCurrentWord(prev => prev + gesture);
            if (voiceEnabled) speakText(gesture);
          }
        } else {
          // Normal mode
          setDocumentText(prev => prev ? prev + " " + gesture : gesture);
          if (voiceEnabled) speakText(gesture);
        }

        setPendingGesture(null);
        lastProcessedGestureRef.current = gesture;
        lastProcessedTimeRef.current = Date.now();

        toast({
          title: `✓ ${gesture}`,
          duration: 800
        });
      };

      addGestureDirectly();
    }
  };

  // Reject pending gesture
  const rejectPendingGesture = () => {
    console.log('❌ User rejected gesture');

    // Cancel the hold timer if running
    if (holdTimerRef.current) {
      clearInterval(holdTimerRef.current);
      holdTimerRef.current = null;
    }

    pendingGestureRef.current = null;
    setPendingGesture(null);
    setCurrentTranslation("");
    setIsHolding(false);
    setHoldProgress(0);

    toast({
      title: "Gesture rejected",
      duration: 1000
    });
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ms-MY';
      utterance.rate = userPreferences.voiceSpeed; // 🎯 USER PREFERENCE: Voice speed
      utterance.volume = userPreferences.voiceVolume; // 🎯 USER PREFERENCE: Voice volume
      window.speechSynthesis.speak(utterance);
    }
  };

  const readEntireDocument = () => {
    if (!documentText.trim()) {
      toast({
        title: "Document is empty",
        description: "No content to read",
        variant: "destructive"
      });
      return;
    }

    setIsReading(true);

    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(documentText);
      utterance.lang = 'ms-MY';
      utterance.rate = userPreferences.voiceSpeed; // 🎯 USER PREFERENCE: Voice speed
      utterance.volume = userPreferences.voiceVolume; // 🎯 USER PREFERENCE: Voice volume
      utterance.onend = () => setIsReading(false);
      window.speechSynthesis.speak(utterance);
    }

    toast({
      title: "Reading document",
      description: "System is reading the entire document"
    });
  };

  const stopReading = () => {
    if ('speechSynthesis' in window) {
      window.speechSynthesis.cancel();
      setIsReading(false);
    }
  };

  // Copy document text to clipboard
  const copyToClipboard = () => {
    if (documentText.trim()) {
      navigator.clipboard.writeText(documentText).then(() => {
        toast({
          title: "Copied!",
          description: "Document text copied to clipboard",
        });
      }).catch(() => {
        toast({
          title: "Copy failed",
          description: "Failed to copy text",
          variant: "destructive",
        });
      });
    }
  };

  // Keyboard shortcuts for both auto and manual modes
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      // Show shortcuts help with "?" key (Shift + /)
      if (e.key === '?' && !e.ctrlKey && !e.metaKey) {
        e.preventDefault();
        setShowShortcutsHelp(true);
        return;
      }

      // Global shortcuts (Ctrl/Cmd + key)
      if (e.ctrlKey || e.metaKey) {
        // Ctrl+K: Clear Document
        if (e.key === 'k' || e.key === 'K') {
          e.preventDefault();
          if (documentText.trim()) {
            clearDocument();
          }
          return;
        }

        // Ctrl+C: Copy to Clipboard (if textarea is not focused)
        if (e.key === 'c' || e.key === 'C') {
          const activeElement = document.activeElement;
          const isTextareaFocused = activeElement?.tagName === 'TEXTAREA';
          if (!isTextareaFocused && documentText.trim()) {
            e.preventDefault();
            copyToClipboard();
          }
          return;
        }

        // Ctrl+Space: Start/Stop Translation
        if (e.key === ' ' || e.code === 'Space') {
          e.preventDefault();
          if (isCameraActive) {
            startTranslation();
          }
          return;
        }
      }

      // Ctrl+M: Toggle between Static and Dynamic gesture modes
      if (e.ctrlKey && (e.key === 'm' || e.key === 'M')) {
        e.preventDefault();

        // Stop translation if it's running to prevent mode confusion
        if (isTranslating) {
          if (eventSourceRef.current) {
            eventSourceRef.current.close();
            eventSourceRef.current = null;
          }
          setIsTranslating(false);

          // Stop any ongoing speech
          if ('speechSynthesis' in window) {
            window.speechSynthesis.cancel();
          }
        }

        // Switch mode
        const newMode = gestureMode === 'static' ? 'dynamic' : 'static';
        setGestureMode(newMode);

        // Notify backend of mode change
        (async () => {
          try {
            await fetch(`${BACKEND_URL}/set_gesture_mode`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ mode: newMode })
            });
            console.log(`✅ Backend notified: ${newMode} mode`);
          } catch (error) {
            console.error('❌ Failed to notify backend of mode change:', error);
          }
        })();

        toast({
          title: `${newMode === 'static' ? 'Static' : 'Dynamic'} Mode Activated`,
          description: newMode === 'static'
            ? 'Detecting alphabet, numbers, and static gestures. Press Ctrl+Space to start.'
            : 'Detecting movement-based dynamic gestures. Press Ctrl+Space to start.',
        });
        console.log(`⌨️ Ctrl+M pressed - Switched to ${newMode} mode and stopped translation`);
        return;
      }

      // Ctrl+S: Toggle Spelling Mode
      if (e.ctrlKey && (e.key === 's' || e.key === 'S')) {
        e.preventDefault();
        const newSpellingMode = !isSpellingMode;
        setIsSpellingMode(newSpellingMode);

        if (newSpellingMode) {
          // Clear current word when entering spelling mode
          setCurrentWord("");
          toast({
            title: "Spelling Mode Activated",
            description: "Perform gestures to spell words. Space gesture adds word to document.",
          });
        } else {
          // Add current word to document when exiting spelling mode
          if (currentWord.trim()) {
            setDocumentText(prev => prev + (prev ? ' ' : '') + currentWord);
            setCurrentWord("");
          }
          toast({
            title: "Spelling Mode Deactivated",
            description: "Returned to normal translation mode.",
          });
        }
        console.log(`⌨️ Ctrl+S pressed - Spelling mode ${newSpellingMode ? 'enabled' : 'disabled'}`);
        return;
      }

      // Auto mode: Only Escape to cancel hold
      if (detectionMode === 'auto' && isHolding && isTranslating) {
        if (e.key === 'Escape') {
          e.preventDefault();
          console.log('⌨️ Escape pressed in auto mode - canceling hold');
          rejectPendingGesture();
        }
      }
      // Manual mode: Space to confirm, Escape to reject
      else if (detectionMode === 'manual' && pendingGesture && isTranslating) {
        if (e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          console.log('⌨️ Space pressed in manual mode - confirming');
          confirmPendingGesture();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          console.log('⌨️ Escape pressed in manual mode - rejecting');
          rejectPendingGesture();
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [detectionMode, gestureMode, isSpellingMode, currentWord, pendingGesture, isHolding, isTranslating, documentText, isCameraActive]);

  // Session timer - updates every second when camera is active
  useEffect(() => {
    let sessionTimerInterval: NodeJS.Timeout | null = null;

    if (isCameraActive) {
      sessionTimerInterval = setInterval(() => {
        setPerformanceStats(prev => ({
          ...prev,
          totalSessionTime: Math.floor((Date.now() - prev.sessionStart) / 1000)
        }));
      }, 1000);
    }

    return () => {
      if (sessionTimerInterval) {
        clearInterval(sessionTimerInterval);
      }
    };
  }, [isCameraActive]);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      if (eventSourceRef.current) {
        eventSourceRef.current.close();
      }
      if (holdTimerRef.current) {
        clearInterval(holdTimerRef.current);
      }
    };
  }, []);

  if (!user) {
    return null;
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="bg-card/80 backdrop-blur-md border-b border-border sticky top-0 z-50">
        <div className="container mx-auto px-4 py-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                <Camera className="w-6 h-6 text-primary-foreground" />
              </div>
              <div>
                <h1 className="text-lg font-bold text-foreground">Smart BIM Translator</h1>
                <p className="text-xs text-muted-foreground">Real-time Translation</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {/* Theme Toggle */}
              <Button
                variant="outline"
                size="sm"
                onClick={toggleTheme}
                className="gap-2 hover:bg-primary/10 transition-colors"
                title={`Theme: ${theme === 'system' ? 'System' : theme === 'dark' ? 'Dark' : 'Light'} (click to cycle)`}
              >
                {effectiveTheme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
                <span className="hidden md:inline-block text-xs">
                  {theme === 'system' ? 'System' : theme === 'dark' ? 'Dark' : 'Light'}
                </span>
              </Button>

              {/* Divider */}
              <div className="h-6 w-px bg-border" />

              {/* Home */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/')}
                className="gap-2 hover:bg-primary/10 transition-colors"
                title="Go to Home"
              >
                <Home className="h-4 w-4" />
                <span className="hidden md:inline-block text-xs">Home</span>
              </Button>

              {/* History */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/history')}
                className="gap-2 hover:bg-primary/10 transition-colors"
                title="View Translation History"
              >
                <HistoryIcon className="h-4 w-4" />
                <span className="hidden md:inline-block text-xs">History</span>
              </Button>

              {/* Analytics */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/profile?tab=analytics')}
                className="gap-2 hover:bg-primary/10 transition-colors"
                title="View Analytics & Performance"
              >
                <BarChart3 className="h-4 w-4" />
                <span className="hidden md:inline-block text-xs">Analytics</span>
              </Button>

              {/* Learning Mode */}
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigate('/learning')}
                className="gap-2 hover:bg-purple-100 dark:hover:bg-purple-900/30 transition-colors text-purple-700 dark:text-purple-400"
                title="Learn BIM Signs"
              >
                <BookOpen className="h-4 w-4" />
                <span className="hidden md:inline-block text-xs">Learning</span>
              </Button>

              {/* Help/Tutorial */}
              <Button
                variant="ghost"
                size="sm"
                onClick={restartTutorial}
                className="gap-2 hover:bg-primary/10 transition-colors"
                title="Show Tutorial"
              >
                <HelpCircle className="h-4 w-4" />
                <span className="hidden md:inline-block text-xs">Help</span>
              </Button>

              {/* Divider */}
              <div className="h-6 w-px bg-border" />

              {/* Logout */}
              <Button
                variant="ghost"
                size="sm"
                onClick={handleLogout}
                className="gap-2 hover:bg-destructive/10 text-destructive hover:text-destructive transition-colors"
                title="Logout"
              >
                <LogOut className="h-4 w-4" />
                <span className="hidden md:inline-block text-xs">Logout</span>
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container mx-auto px-4 pt-3">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">

          {/* Camera Feed */}
          <div className="lg:col-span-2 flex flex-col gap-2 order-1">
            <Card className="border-border">
              <CardContent className="p-0 flex flex-col gap-2">
                <CameraFeed
                  ref={cameraFeedRef}
                  isCameraActive={isCameraActive}
                  isTranslating={isTranslating}
                  onStartCamera={startCamera}
                  onStopCamera={stopCamera}
                  onStartTranslation={startTranslation}
                />

                {/* Enhanced Performance Monitor */}
                {isCameraActive && (
                  <div className="bg-gradient-to-br from-blue-50 to-green-50 dark:from-blue-950/30 dark:to-green-950/30 border border-border rounded-lg overflow-hidden">
                    {/* Performance Header - Always Visible */}
                    <button
                      onClick={() => setShowPerformancePanel(!showPerformancePanel)}
                      className="w-full px-4 py-3 flex items-center gap-3 hover:bg-muted/50 transition-colors"
                    >
                      <div className="flex items-center gap-2 flex-1">
                        <div className={`w-2 h-2 rounded-full animate-pulse ${
                          performanceStats.fps >= 25 ? 'bg-green-500' :
                          performanceStats.fps >= 15 ? 'bg-yellow-500' :
                          'bg-red-500'
                        }`} />
                        <Activity className="w-4 h-4 text-primary" />
                        <span className="font-semibold text-foreground text-sm">ML Performance Monitor</span>
                      </div>

                      {/* Quick Stats Preview */}
                      <div className="flex items-center gap-3 text-xs font-mono">
                        <Badge variant="outline" className={`${
                          performanceStats.fps >= 25 ? 'bg-green-100 dark:bg-green-900/30 text-green-700 dark:text-green-300' :
                          performanceStats.fps >= 15 ? 'bg-yellow-100 dark:bg-yellow-900/30 text-yellow-700 dark:text-yellow-300' :
                          'bg-red-100 dark:bg-red-900/30 text-red-700 dark:text-red-300'
                        }`}>
                          {performanceStats.fps} FPS
                        </Badge>
                        <Badge variant="outline" className="bg-primary/10 text-primary">
                          {performanceStats.avgConfidence}% Acc
                        </Badge>
                        <Badge variant="outline" className="bg-muted text-muted-foreground">
                          {performanceStats.gestureCount} gestures
                        </Badge>
                      </div>

                      {showPerformancePanel ? <ChevronUp className="w-4 h-4 text-muted-foreground" /> : <ChevronDown className="w-4 h-4 text-muted-foreground" />}
                    </button>

                    {/* Detailed Performance Panel - Collapsible */}
                    {showPerformancePanel && (
                      <div className="px-4 pb-4 pt-2 space-y-4 animate-in slide-in-from-top duration-300">
                        {/* Performance Metrics Grid */}
                        <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                          {/* FPS Card */}
                          <div className="bg-card border border-border rounded-lg p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted-foreground font-medium">Frames/Sec</span>
                              <TrendingUp className={`w-3 h-3 ${
                                performanceStats.fps >= 25 ? 'text-green-500' :
                                performanceStats.fps >= 15 ? 'text-yellow-500' :
                                'text-red-500'
                              }`} />
                            </div>
                            <div className="flex items-baseline gap-1">
                              <span className={`text-2xl font-bold font-mono ${
                                performanceStats.fps >= 25 ? 'text-green-600 dark:text-green-400' :
                                performanceStats.fps >= 15 ? 'text-yellow-600 dark:text-yellow-400' :
                                'text-red-600 dark:text-red-400'
                              }`}>
                                {performanceStats.fps}
                              </span>
                              <span className="text-xs text-muted-foreground">fps</span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-1.5">
                              <div
                                className={`h-1.5 rounded-full transition-all duration-300 ${
                                  performanceStats.fps >= 25 ? 'bg-green-500' :
                                  performanceStats.fps >= 15 ? 'bg-yellow-500' :
                                  'bg-red-500'
                                }`}
                                style={{ width: `${Math.min(performanceStats.fps / 30 * 100, 100)}%` }}
                              />
                            </div>
                          </div>

                          {/* Detection Time Card */}
                          <div className="bg-card border border-border rounded-lg p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted-foreground font-medium">Detection</span>
                              <Zap className="w-3 h-3 text-primary" />
                            </div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-bold font-mono text-foreground">
                                {performanceStats.detectionTime}
                              </span>
                              <span className="text-xs text-muted-foreground">ms</span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-1.5">
                              <div
                                className="bg-primary h-1.5 rounded-full transition-all duration-300"
                                style={{ width: `${Math.max(100 - performanceStats.detectionTime, 0)}%` }}
                              />
                            </div>
                          </div>

                          {/* Accuracy Card */}
                          <div className="bg-card border border-border rounded-lg p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted-foreground font-medium">Accuracy</span>
                              <CheckCircle className="w-3 h-3 text-green-500" />
                            </div>
                            <div className="flex items-baseline gap-1">
                              <span className={`text-2xl font-bold font-mono ${
                                performanceStats.avgConfidence >= 90 ? 'text-green-600 dark:text-green-400' :
                                performanceStats.avgConfidence >= 75 ? 'text-yellow-600 dark:text-yellow-400' :
                                'text-red-600 dark:text-red-400'
                              }`}>
                                {performanceStats.avgConfidence}
                              </span>
                              <span className="text-xs text-muted-foreground">%</span>
                            </div>
                            <div className="w-full bg-muted rounded-full h-1.5">
                              <div
                                className={`h-1.5 rounded-full transition-all duration-300 ${
                                  performanceStats.avgConfidence >= 90 ? 'bg-green-500' :
                                  performanceStats.avgConfidence >= 75 ? 'bg-yellow-500' :
                                  'bg-red-500'
                                }`}
                                style={{ width: `${performanceStats.avgConfidence}%` }}
                              />
                            </div>
                          </div>

                          {/* Gestures Count Card */}
                          <div className="bg-card border border-border rounded-lg p-3 space-y-2">
                            <div className="flex items-center justify-between">
                              <span className="text-xs text-muted-foreground font-medium">Gestures</span>
                              <Hand className="w-3 h-3 text-primary" />
                            </div>
                            <div className="flex items-baseline gap-1">
                              <span className="text-2xl font-bold font-mono text-primary">
                                {performanceStats.gestureCount}
                              </span>
                              <span className="text-xs text-muted-foreground">total</span>
                            </div>
                            <div className="text-xs text-muted-foreground">
                              Session: {Math.floor(performanceStats.totalSessionTime / 60)}m {performanceStats.totalSessionTime % 60}s
                            </div>
                          </div>
                        </div>

                        {/* Most Used Gesture */}
                        {performanceStats.gestureCount > 0 && performanceStats.mostUsedGesture && (
                          <div className="bg-card border border-border rounded-lg p-3">
                            <div className="flex items-center justify-between">
                              <div className="flex items-center gap-2">
                                <TrendingUp className="w-4 h-4 text-primary" />
                                <span className="text-sm font-semibold text-foreground">Most Frequent Gesture</span>
                              </div>
                              <Badge className="bg-primary/10 text-primary font-mono">
                                {performanceStats.mostUsedGesture}
                              </Badge>
                            </div>
                            <div className="mt-2 text-xs text-muted-foreground">
                              Used {performanceStats.gestureFrequency[performanceStats.mostUsedGesture] || 0} times
                              ({Math.round((performanceStats.gestureFrequency[performanceStats.mostUsedGesture] || 0) / performanceStats.gestureCount * 100)}% of total)
                            </div>
                          </div>
                        )}

                        {/* Performance Status */}
                        <div className={`rounded-lg p-3 border ${
                          performanceStats.fps >= 25 && performanceStats.avgConfidence >= 90
                            ? 'bg-green-50 dark:bg-green-950/30 border-green-200 dark:border-green-800' :
                          performanceStats.fps >= 15 && performanceStats.avgConfidence >= 75
                            ? 'bg-yellow-50 dark:bg-yellow-950/30 border-yellow-200 dark:border-yellow-800' :
                            'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-800'
                        }`}>
                          <div className="flex items-center gap-2 text-sm font-medium">
                            <Activity className={`w-4 h-4 ${
                              performanceStats.fps >= 25 && performanceStats.avgConfidence >= 90 ? 'text-green-600 dark:text-green-400' :
                              performanceStats.fps >= 15 && performanceStats.avgConfidence >= 75 ? 'text-yellow-600 dark:text-yellow-400' :
                              'text-red-600 dark:text-red-400'
                            }`} />
                            <span className={
                              performanceStats.fps >= 25 && performanceStats.avgConfidence >= 90 ? 'text-green-700 dark:text-green-300' :
                              performanceStats.fps >= 15 && performanceStats.avgConfidence >= 75 ? 'text-yellow-700 dark:text-yellow-300' :
                              'text-red-700 dark:text-red-300'
                            }>
                              {performanceStats.fps >= 25 && performanceStats.avgConfidence >= 90
                                ? '✨ Excellent Performance - ML model running smoothly!' :
                                performanceStats.fps >= 15 && performanceStats.avgConfidence >= 75
                                ? '⚠️ Fair Performance - Consider reducing video quality' :
                                '🔴 Low Performance - Check system resources'}
                            </span>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-1 flex flex-col gap-2 order-2 min-h-[600px]">

            {/* Current Detection */}
            <Card className="border-border">
              <CardHeader className="pb-1.5 pt-3 px-3">
                <div className="flex items-center justify-between mb-1">
                  <CardTitle className="text-xs flex items-center gap-1.5">
                    {isSpellingMode ? (
                      <>
                        <SpellCheck className="h-3 w-3" />
                        <span>Spelling Mode</span>
                      </>
                    ) : (
                      <>
                        <Type className="h-3 w-3" />
                        <span>Live Detection</span>
                      </>
                    )}
                    {isTranslating && (
                      <Badge variant="default" className="text-[10px] px-1 py-0 animate-pulse">
                        Live
                      </Badge>
                    )}
                  </CardTitle>
                </div>
                <CardDescription className="text-[10px]">
                  {isSpellingMode
                    ? "Letter by letter"
                    : "Full words"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-1.5 pt-1.5 px-3 pb-2">
                {/* 🤖 SMART AI DETECTION DISPLAY */}
                <div className="min-h-[80px] bg-muted/50 rounded-lg p-2 flex flex-col items-center justify-center">
                  {isHolding && detectionMode === 'auto' ? (
                    // Auto mode: Show progress bar with cancel button
                    <div className="w-full space-y-2">
                      <p className="text-lg font-bold text-foreground text-center animate-pulse">
                        {currentTranslation}
                      </p>
                      <div className="w-full space-y-1">
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-green-500 h-2 rounded-full transition-all duration-100 ease-linear"
                            style={{ width: `${holdProgress}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-[10px]">
                          <span className="text-muted-foreground">Hold steady... {Math.floor(holdProgress)}%</span>
                          <Badge variant="outline" className="text-[10px] px-1 py-0">
                            {confidence}% • {stabilityPercentage}% stable
                          </Badge>
                        </div>
                      </div>
                      <Button
                        onClick={rejectPendingGesture}
                        variant="outline"
                        size="sm"
                        className="w-full h-7 text-[11px]"
                      >
                        <X className="h-3 w-3 mr-1" />
                        Cancel (Esc)
                      </Button>
                    </div>
                  ) : pendingGesture && detectionMode === 'manual' ? (
                    // Manual mode: Show confirm/reject buttons
                    <div className="w-full space-y-2">
                      <p className="text-lg font-bold text-foreground text-center">
                        {currentTranslation}
                      </p>
                      <Badge variant={confidence >= 90 ? "default" : confidence >= 75 ? "secondary" : "outline"} className="mx-auto text-[10px] px-1 py-0">
                        {confidence}% confidence
                      </Badge>
                      <div className="flex gap-2 mt-2">
                        <Button
                          onClick={confirmPendingGesture}
                          variant="default"
                          size="sm"
                          className="flex-1 h-7 text-[11px]"
                        >
                          <CheckCircle className="h-3 w-3 mr-1" />
                          Confirm (Space)
                        </Button>
                        <Button
                          onClick={rejectPendingGesture}
                          variant="outline"
                          size="sm"
                          className="flex-1 h-7 text-[11px]"
                        >
                          <X className="h-3 w-3 mr-1" />
                          Reject (Esc)
                        </Button>
                      </div>
                    </div>
                  ) : currentTranslation ? (
                    // Showing current detection
                    <div className="text-center space-y-1.5 w-full">
                      <p className="text-lg font-bold text-foreground">{currentTranslation}</p>
                      <div className="flex items-center justify-center gap-1.5">
                        <Badge variant={confidence >= 90 ? "default" : confidence >= 75 ? "secondary" : "outline"} className="text-[10px] px-1 py-0">
                          {confidence}% confidence
                        </Badge>
                        {stabilityPercentage > 0 && (
                          <Badge variant="outline" className="text-[10px] px-1 py-0">
                            {stabilityPercentage}% stable
                          </Badge>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-xs text-muted-foreground">
                      {isTranslating ? "Waiting for gesture..." : "Start translation"}
                    </p>
                  )}
                </div>

                {/* Controls */}
                <div className="space-y-1.5 pt-1.5 border-t border-border">
                  {/* Smart AI Mode Selection - Collapsible */}
                  <div className="rounded-md bg-muted/30">
                    <div
                      onClick={() => setShowAISettings(!showAISettings)}
                      className="flex items-center justify-between p-1.5 cursor-pointer hover:bg-muted/50 transition-colors rounded-md"
                    >
                      <Label className="text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                        <span className="text-sm">🤖</span>
                        Smart AI Mode
                      </Label>
                      {showAISettings ? (
                        <ChevronUp className="h-3 w-3 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-3 w-3 text-muted-foreground" />
                      )}
                    </div>

                    {showAISettings && (
                      <div className="px-1.5 pb-1.5 space-y-1.5">
                      {/* Static Gesture Mode */}
                      <div
                        onClick={async () => {
                          if (!isTranslating) {
                            setGestureMode('static');
                            // Notify backend of mode change
                            try {
                              await fetch(`${BACKEND_URL}/set_gesture_mode`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ mode: 'static' })
                              });
                            } catch (error) {
                              console.error('Failed to set gesture mode:', error);
                            }
                            toast({
                              title: "Static Gesture Mode",
                              description: "Detecting A, B, C... hand signs"
                            });
                          }
                        }}
                        className={`flex items-center gap-2 p-1.5 rounded-md border transition-all cursor-pointer ${
                          gestureMode === 'static'
                            ? 'border-primary bg-primary/10'
                            : 'border-border hover:border-primary/50'
                        } ${isTranslating ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <div className={`w-3 h-3 rounded-full border flex items-center justify-center ${
                          gestureMode === 'static' ? 'border-primary' : 'border-muted-foreground'
                        }`}>
                          {gestureMode === 'static' && (
                            <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-xs">Static (A-Z)</div>
                        </div>
                        <Hand className="h-3 w-3 text-muted-foreground" />
                      </div>

                      {/* Dynamic Gesture Mode */}
                      <div
                        onClick={async () => {
                          if (!isTranslating) {
                            setGestureMode('dynamic');
                            // Notify backend of mode change
                            try {
                              await fetch(`${BACKEND_URL}/set_gesture_mode`, {
                                method: 'POST',
                                headers: { 'Content-Type': 'application/json' },
                                body: JSON.stringify({ mode: 'dynamic' })
                              });
                            } catch (error) {
                              console.error('Failed to set gesture mode:', error);
                            }
                            toast({
                              title: "Dynamic Gesture Mode",
                              description: "Detecting Salam, Terima Kasih... motion gestures"
                            });
                          }
                        }}
                        className={`flex items-center gap-2 p-1.5 rounded-md border transition-all cursor-pointer ${
                          gestureMode === 'dynamic'
                            ? 'border-primary bg-primary/10'
                            : 'border-border hover:border-primary/50'
                        } ${isTranslating ? 'opacity-50 cursor-not-allowed' : ''}`}
                      >
                        <div className={`w-3 h-3 rounded-full border flex items-center justify-center ${
                          gestureMode === 'dynamic' ? 'border-primary' : 'border-muted-foreground'
                        }`}>
                          {gestureMode === 'dynamic' && (
                            <div className="w-1.5 h-1.5 rounded-full bg-primary" />
                          )}
                        </div>
                        <div className="flex-1">
                          <div className="font-medium text-xs">Dynamic (Motion)</div>
                        </div>
                        <Activity className="h-3 w-3 text-muted-foreground" />
                      </div>

                      {/* Confidence Slider for Selected Mode */}
                      {gestureMode === 'static' && (
                        <div className="mt-1.5 p-1.5 rounded-md bg-muted/20 border border-border">
                          <div className="flex items-center justify-between mb-1">
                            <Label className="text-[10px] font-medium">Confidence</Label>
                            <Badge variant="outline" className="text-[10px] px-1 py-0 font-mono">
                              {staticConfidence}%
                            </Badge>
                          </div>
                          <input
                            type="range"
                            min="50"
                            max="95"
                            step="5"
                            value={staticConfidence}
                            onChange={(e) => {
                              const newValue = parseInt(e.target.value);
                              setStaticConfidence(newValue);
                              updateBackendSettings({ static_confidence_threshold: newValue });
                            }}
                            className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                            disabled={isTranslating}
                          />
                          <div className="flex justify-between text-[9px] text-muted-foreground mt-0.5">
                            <span>50%</span>
                            <span>95%</span>
                          </div>
                        </div>
                      )}

                      {gestureMode === 'dynamic' && (
                        <>
                          <div className="mt-1.5 p-1.5 rounded-md bg-muted/20 border border-border">
                            <div className="flex items-center justify-between mb-1">
                              <Label className="text-[10px] font-medium">Confidence</Label>
                              <Badge variant="outline" className="text-[10px] px-1 py-0 font-mono">
                                {dynamicConfidence}%
                              </Badge>
                            </div>
                            <input
                              type="range"
                              min="10"
                              max="60"
                              step="5"
                              value={dynamicConfidence}
                              onChange={(e) => {
                                const newValue = parseInt(e.target.value);
                                setDynamicConfidence(newValue);
                                updateBackendSettings({ lstm_confidence_threshold: newValue });
                              }}
                              className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                              disabled={isTranslating}
                            />
                            <div className="flex justify-between text-[9px] text-muted-foreground mt-0.5">
                              <span>10%</span>
                              <span>60%</span>
                            </div>
                          </div>

                          {/* Dynamic Speed Slider */}
                          <div className="mt-1.5 p-1.5 rounded-md bg-muted/20 border border-border">
                            <div className="flex items-center justify-between mb-1">
                              <Label className="text-[10px] font-medium">Speed</Label>
                              <Badge variant="outline" className="text-[10px] px-1 py-0 font-mono">
                                {dynamicDelay.toFixed(1)}s
                              </Badge>
                            </div>
                            <input
                              type="range"
                              min="0.1"
                              max="0.7"
                              step="0.1"
                              value={dynamicDelay}
                              onChange={(e) => setDynamicDelay(parseFloat(e.target.value))}
                              className="w-full h-1.5 bg-muted rounded-lg appearance-none cursor-pointer accent-primary"
                              disabled={isTranslating}
                            />
                            <div className="flex justify-between text-[9px] text-muted-foreground mt-0.5">
                              <span>Instant</span>
                              <span>Slow</span>
                            </div>
                          </div>
                        </>
                      )}
                      </div>
                    )}
                  </div>

                  {/* Other Settings - Collapsible */}
                  <div className="rounded-md bg-muted/30">
                    <div
                      onClick={() => setShowOtherSettings(!showOtherSettings)}
                      className="flex items-center justify-between p-1.5 cursor-pointer hover:bg-muted/50 transition-colors rounded-md"
                    >
                      <Label className="text-xs font-semibold flex items-center gap-1.5 cursor-pointer">
                        <span className="text-sm">⚙️</span>
                        Settings
                      </Label>
                      {showOtherSettings ? (
                        <ChevronUp className="h-3 w-3 text-muted-foreground" />
                      ) : (
                        <ChevronDown className="h-3 w-3 text-muted-foreground" />
                      )}
                    </div>

                    {showOtherSettings && (
                      <div className="px-1.5 pb-1.5 space-y-1">
                  <div className="flex items-center justify-between p-1 rounded-md hover:bg-muted/50 transition-colors">
                    <Label htmlFor="spelling-mode" className="text-[11px] cursor-pointer flex items-center gap-1.5">
                      <SpellCheck className="h-3 w-3" />
                      Spelling
                    </Label>
                    <Switch
                      id="spelling-mode"
                      checked={isSpellingMode}
                      onCheckedChange={(checked) => {
                        setIsSpellingMode(checked);
                        setCurrentWord("");
                        toast({
                          title: checked ? "Spelling mode activated" : "Normal mode activated",
                          description: checked
                            ? "Letter by letter like typing"
                            : "Full words will be detected"
                        });
                      }}
                      disabled={isTranslating}
                    />
                  </div>

                  <div className="flex items-center justify-between p-1 rounded-md hover:bg-muted/50 transition-colors">
                    <Label htmlFor="instant-voice" className="text-[11px] cursor-pointer">Voice</Label>
                    <Switch
                      id="instant-voice"
                      checked={instantVoiceEnabled}
                      onCheckedChange={(checked) => {
                        setInstantVoiceEnabled(checked);
                        // Stop any ongoing speech when disabling
                        if (!checked && 'speechSynthesis' in window) {
                          window.speechSynthesis.cancel();
                        }
                        toast({
                          title: checked ? "Instant voice enabled" : "Instant voice disabled",
                          description: checked
                            ? "Gestures will be spoken aloud"
                            : "Voice output disabled"
                        });
                      }}
                    />
                  </div>

                  {/* Gesture Speed Adjustment Slider - STATIC MODE ONLY */}
                  {detectionMode === 'auto' && gestureMode === 'static' && (
                    <div className="p-1.5 rounded-md bg-muted/30 space-y-1">
                      <div className="flex items-center justify-between">
                        <Label htmlFor="hold-duration" className="text-[11px] flex items-center gap-1">
                          <Activity className="h-3 w-3" />
                          Speed
                        </Label>
                        <Badge variant="outline" className="text-[10px] px-1 py-0">
                          {holdDuration.toFixed(1)}s
                        </Badge>
                      </div>
                      <input
                        id="hold-duration"
                        type="range"
                        min="0.3"
                        max="1.7"
                        step="0.1"
                        value={holdDuration}
                        onChange={(e) => {
                          const newDuration = parseFloat(e.target.value);
                          setHoldDuration(newDuration);
                        }}
                        onMouseUp={() => {
                          toast({
                            title: `Speed: ${holdDuration.toFixed(1)}s`,
                            description: holdDuration < 0.7
                              ? "Very Fast"
                              : holdDuration > 1.3
                              ? "Slower"
                              : "Balanced",
                            duration: 1500
                          });
                        }}
                        disabled={isTranslating}
                        className="w-full h-1.5 bg-gray-200 rounded-lg appearance-none cursor-pointer dark:bg-gray-700 accent-primary"
                      />
                      <div className="flex items-center justify-between text-[9px] text-muted-foreground">
                        <span>0.3s</span>
                        <span>1.7s</span>
                      </div>
                    </div>
                  )}
                      </div>
                    )}
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Document Area */}
            <Card className="border-border flex-1 flex flex-col">
              <CardHeader className="pb-1.5 pt-2 px-3 border-b border-border flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-xs">Document</CardTitle>
                    <CardDescription className="text-[10px]">
                      {documentText.split(/\s+/).filter(w => w.trim()).length} words • {documentText.length} characters
                      {spellingErrors.length > 0 && (
                        <span className="text-red-500 ml-2">• {spellingErrors.length} errors</span>
                      )}
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-1">
                    <Button
                      onClick={checkSpelling}
                      variant="outline"
                      size="sm"
                      className="h-6 text-[10px] px-2"
                      disabled={!documentText.trim() || isTranslating || isCheckingSpelling}
                    >
                      {isCheckingSpelling ? (
                        "Checking..."
                      ) : (
                        <>
                          <SpellCheck className="h-3 w-3 mr-0.5" />
                          Check
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={isReading ? stopReading : readEntireDocument}
                      variant={isReading ? "destructive" : "outline"}
                      size="sm"
                      className="h-6 text-[10px] px-2"
                      disabled={!documentText.trim()}
                    >
                      {isReading ? (
                        <>
                          <Square className="h-3 w-3 mr-0.5" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 mr-0.5" />
                          Read
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={copyToClipboard}
                      disabled={!documentText.trim()}
                      title="Copy to clipboard (Ctrl+C)"
                    >
                      <Copy className="h-3 w-3" />
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-6 w-6 p-0"
                      onClick={clearDocument}
                      disabled={!documentText.trim()}
                      title="Clear document (Ctrl+K)"
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto p-2">
                <textarea
                  value={documentText}
                  onChange={(e) => setDocumentText(e.target.value)}
                  onKeyDown={(e) => {
                    // Auto-correct on space in spelling mode
                    if (e.key === ' ' && isSpellingMode && currentWord.trim()) {
                      const wordLower = currentWord.toLowerCase();
                      if (!malayDictionary.includes(wordLower)) {
                        // Word not in dictionary - auto-correct
                        const suggestions = getSuggestions(currentWord);
                        if (suggestions[0] !== "No suggestions") {
                          // Replace last word with suggestion
                          const beforeWord = documentText.substring(0, documentText.lastIndexOf(currentWord));
                          setDocumentText(beforeWord + suggestions[0] + ' ');
                          setCurrentWord("");
                          e.preventDefault();

                          // Voice out the corrected word
                          if (instantVoiceEnabled) {
                            speakText(suggestions[0]);
                          }

                          toast({
                            title: `Auto-corrected: ${currentWord} → ${suggestions[0]}`,
                            duration: 2000
                          });
                          return;
                        }
                      } else {
                        // Word is correct - voice it out
                        if (instantVoiceEnabled) {
                          speakText(currentWord);
                        }
                      }
                      setCurrentWord("");
                    }
                  }}
                  placeholder={isSpellingMode
                    ? "Start signing letters... Auto-correct will fix mistakes when you press Space"
                    : "Start signing gestures..."}
                  className="w-full h-full min-h-[300px] p-2 text-foreground leading-relaxed font-serif text-sm border-0 focus:outline-none focus:ring-0 bg-white dark:bg-gray-900 resize-none rounded-lg"
                  style={{
                    lineHeight: '1.6',
                    fontSize: '13px',
                    fontFamily: 'Georgia, "Times New Roman", serif'
                  }}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <AIChat />

      {/* Tutorial Dialog */}
      <Dialog open={showTutorial} onOpenChange={setShowTutorial}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-2xl">
              {React.createElement(tutorialSteps[tutorialStep].icon, { className: "w-8 h-8 text-blue-600" })}
              {tutorialSteps[tutorialStep].title}
            </DialogTitle>
            <DialogDescription className="text-base mt-2">
              {tutorialSteps[tutorialStep].description}
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 my-6">
            {tutorialSteps[tutorialStep].details.map((detail, index) => (
              <div key={index} className="flex items-start gap-3 p-3 bg-blue-50 rounded-lg">
                <div className="w-6 h-6 rounded-full bg-blue-600 text-white flex items-center justify-center text-sm font-bold flex-shrink-0 mt-0.5">
                  {index + 1}
                </div>
                <p className="text-gray-700 leading-relaxed">{detail}</p>
              </div>
            ))}
          </div>

          <div className="pt-4 border-t space-y-3">
            {/* Progress Indicators */}
            <div className="flex items-center justify-center gap-2">
              {Array.from({ length: tutorialSteps.length }).map((_, index) => (
                <div
                  key={index}
                  className={`h-2 rounded-full transition-all ${
                    index === tutorialStep
                      ? 'w-8 bg-blue-600'
                      : index < tutorialStep
                      ? 'w-2 bg-blue-400'
                      : 'w-2 bg-gray-300'
                  }`}
                />
              ))}
            </div>

            {/* Navigation Buttons */}
            <div className="flex items-center justify-between">
              {/* Skip Tutorial Button */}
              <Button
                variant="ghost"
                onClick={() => {
                  setShowTutorial(false);
                  setTutorialStep(0);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                Skip Tutorial
              </Button>

              {/* Previous/Next Buttons */}
              <div className="flex gap-2">
                {tutorialStep > 0 && (
                  <Button variant="outline" onClick={previousTutorialStep}>
                    Previous
                  </Button>
                )}
                <Button onClick={nextTutorialStep} className="bg-gradient-to-r from-blue-600 to-green-600 hover:from-blue-700 hover:to-green-700">
                  {tutorialStep === tutorialSteps.length - 1 ? (
                    <>
                      Get Started
                      <CheckCircle className="w-4 h-4 ml-2" />
                    </>
                  ) : (
                    <>
                      Next
                      <ArrowRight className="w-4 h-4 ml-2" />
                    </>
                  )}
                </Button>
              </div>
            </div>
          </div>

          <div className="text-center text-sm text-gray-500 mt-4">
            Step {tutorialStep + 1} of {tutorialSteps.length}
          </div>
        </DialogContent>
      </Dialog>

      {/* Keyboard Shortcuts Help Overlay */}
      <Dialog open={showShortcutsHelp} onOpenChange={setShowShortcutsHelp}>
        <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-3 text-2xl">
              <div className="w-10 h-10 bg-gradient-to-br from-blue-600 to-green-600 rounded-lg flex items-center justify-center">
                <Zap className="w-6 h-6 text-white" />
              </div>
              Keyboard Shortcuts
            </DialogTitle>
            <DialogDescription className="text-base">
              Press <kbd className="px-2 py-1 bg-gray-100 dark:bg-gray-800 border border-gray-300 dark:border-gray-700 rounded text-sm font-mono">?</kbd> anytime to show this help
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-6 my-6">
            {/* Global Shortcuts */}
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                <Globe className="w-5 h-5 text-blue-600" />
                Global Actions
              </h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                  <span className="text-sm text-muted-foreground">Start/Stop Translation</span>
                  <div className="flex items-center gap-1">
                    <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">Ctrl</kbd>
                    <span className="text-muted-foreground">+</span>
                    <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">Space</kbd>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                  <span className="text-sm text-muted-foreground">Copy document to clipboard</span>
                  <div className="flex items-center gap-1">
                    <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">Ctrl</kbd>
                    <span className="text-muted-foreground">+</span>
                    <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">C</kbd>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                  <span className="text-sm text-muted-foreground">Clear document</span>
                  <div className="flex items-center gap-1">
                    <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">Ctrl</kbd>
                    <span className="text-muted-foreground">+</span>
                    <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">K</kbd>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-green-50 dark:bg-green-950/30 rounded-lg hover:bg-green-100 dark:hover:bg-green-950/40 transition-colors border border-green-200 dark:border-green-800">
                  <span className="text-sm font-semibold text-green-700 dark:text-green-300">Toggle Static/Dynamic Mode</span>
                  <div className="flex items-center gap-1">
                    <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">Ctrl</kbd>
                    <span className="text-muted-foreground">+</span>
                    <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">M</kbd>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg hover:bg-purple-100 dark:hover:bg-purple-950/40 transition-colors border border-purple-200 dark:border-purple-800">
                  <span className="text-sm font-semibold text-purple-700 dark:text-purple-300">Toggle Spelling Mode</span>
                  <div className="flex items-center gap-1">
                    <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">Ctrl</kbd>
                    <span className="text-muted-foreground">+</span>
                    <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">S</kbd>
                  </div>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                  <span className="text-sm text-muted-foreground">Show keyboard shortcuts</span>
                  <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">?</kbd>
                </div>
              </div>
            </div>

            {/* Auto Mode Shortcuts */}
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                <Zap className="w-5 h-5 text-green-600" />
                Auto Mode (Hold-to-Confirm)
              </h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                  <span className="text-sm text-muted-foreground">Cancel hold timer</span>
                  <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">Esc</kbd>
                </div>
                <div className="p-3 bg-blue-50 dark:bg-blue-950/30 rounded-lg border border-blue-200 dark:border-blue-800">
                  <p className="text-sm text-blue-700 dark:text-blue-300">
                    <strong>Tip:</strong> In Auto mode, hold your gesture steady for {holdDuration.toFixed(1)}s to confirm. Press Esc to cancel.
                  </p>
                </div>
              </div>
            </div>

            {/* Manual Mode Shortcuts */}
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                <MousePointer className="w-5 h-5 text-purple-600" />
                Manual Mode (Click-to-Confirm)
              </h3>
              <div className="space-y-2">
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                  <span className="text-sm text-muted-foreground">Confirm detected gesture</span>
                  <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">Space</kbd>
                </div>
                <div className="flex items-center justify-between p-3 bg-muted rounded-lg hover:bg-muted/80 transition-colors">
                  <span className="text-sm text-muted-foreground">Reject detected gesture</span>
                  <kbd className="px-3 py-1 bg-background border border-border rounded text-sm font-mono">Esc</kbd>
                </div>
                <div className="p-3 bg-purple-50 dark:bg-purple-950/30 rounded-lg border border-purple-200 dark:border-purple-800">
                  <p className="text-sm text-purple-700 dark:text-purple-300">
                    <strong>Tip:</strong> Manual mode gives you full control. Press Space to accept or Esc to reject each gesture.
                  </p>
                </div>
              </div>
            </div>

            {/* Navigation Shortcuts */}
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-3 flex items-center gap-2">
                <ArrowRight className="w-5 h-5 text-orange-600" />
                Quick Tips
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="p-3 bg-green-50 dark:bg-green-950/30 rounded-lg border border-green-200 dark:border-green-800">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle className="w-4 h-4 text-green-600" />
                    <span className="font-semibold text-sm text-green-700 dark:text-green-300">Spelling Mode</span>
                  </div>
                  <p className="text-xs text-green-600 dark:text-green-400">Sign letters A-Z, use SPACE gesture to add spaces, BACKSPACE to delete</p>
                </div>
                <div className="p-3 bg-yellow-50 dark:bg-yellow-950/30 rounded-lg border border-yellow-200 dark:border-yellow-800">
                  <div className="flex items-center gap-2 mb-1">
                    <Zap className="w-4 h-4 text-yellow-600" />
                    <span className="font-semibold text-sm text-yellow-700 dark:text-yellow-300">Detection Speed</span>
                  </div>
                  <p className="text-xs text-yellow-600 dark:text-yellow-400">Adjust hold duration slider (0.5s - 3s) for faster or more careful detection</p>
                </div>
                <div className="p-3 bg-indigo-50 dark:bg-indigo-950/30 rounded-lg border border-indigo-200 dark:border-indigo-800">
                  <div className="flex items-center gap-2 mb-1">
                    <Volume2 className="w-4 h-4 text-indigo-600" />
                    <span className="font-semibold text-sm text-indigo-700 dark:text-indigo-300">Voice Output</span>
                  </div>
                  <p className="text-xs text-indigo-600 dark:text-indigo-400">Enable Instant Voice to hear each gesture spoken aloud in Bahasa Malaysia</p>
                </div>
                <div className="p-3 bg-pink-50 dark:bg-pink-950/30 rounded-lg border border-pink-200 dark:border-pink-800">
                  <div className="flex items-center gap-2 mb-1">
                    <SpellCheck className="w-4 h-4 text-pink-600" />
                    <span className="font-semibold text-sm text-pink-700 dark:text-pink-300">Spell Check</span>
                  </div>
                  <p className="text-xs text-pink-600 dark:text-pink-400">Click "Check" button to find spelling errors with AI-powered suggestions</p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-border">
            <div className="text-sm text-muted-foreground">
              Need more help? Click the <HelpCircle className="w-4 h-4 inline" /> button to restart the tutorial
            </div>
            <Button onClick={() => setShowShortcutsHelp(false)} className="bg-gradient-to-r from-blue-600 to-green-600">
              Got it!
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
};

export default Translator;
