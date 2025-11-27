import { useState, useRef, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Popover, PopoverContent, PopoverTrigger } from "@/components/ui/popover";
import { Camera, Square, Play, Home, History as HistoryIcon, HelpCircle, X, LogOut, SpellCheck, Type, CheckCircle, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";
import CameraFeed, { CameraFeedRef } from "@/components/CameraFeed";
import { AIChat } from "@/components/AIChat";
import { supabase } from "@/integrations/supabase/client";
import type { User } from "@supabase/supabase-js";

interface SpellingError {
  word: string;
  startIndex: number;
  endIndex: number;
  suggestions: string[];
}

type DetectionMode = 'auto' | 'manual';

const Translator = () => {
  const navigate = useNavigate();
  const { toast } = useToast();
  const [user, setUser] = useState<User | null>(null);
  const [isTranslating, setIsTranslating] = useState(false);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [instantVoiceEnabled, setInstantVoiceEnabled] = useState(false);

  // 🤖 SMART AI DETECTION STATES
  const [detectionMode, setDetectionMode] = useState<DetectionMode>('auto');
  const [pendingGesture, setPendingGesture] = useState<string | null>(null);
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

  const cameraFeedRef = useRef<CameraFeedRef>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const eventSourceRef = useRef<EventSource | null>(null);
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

  const startCamera = async () => {
    try {
      // Start backend camera
      const response = await fetch(`${BACKEND_URL}/run_camera`, { method: 'POST' });
      const data = await response.json();

      if (data.success || data.status === "Camera already running") {
        // Set img source to backend MJPEG stream
        const imgElement = cameraFeedRef.current?.getVideoElement() as HTMLImageElement;
        if (imgElement) {
          imgElement.src = `${BACKEND_URL}/video_feed?t=${Date.now()}`;
        }

        setIsCameraActive(true);

        toast({
          title: "Camera activated",
          description: "Backend camera is now streaming"
        });
      } else {
        throw new Error("Failed to start camera");
      }
    } catch (error) {
      toast({
        title: "Camera error",
        description: "Make sure Flask backend is running (python app.py)",
        variant: "destructive"
      });
    }
  };

  const stopCamera = () => {
    const videoElement = cameraFeedRef.current?.getVideoElement();
    if (videoElement) {
      videoElement.src = "";
      videoElement.pause();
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
          const { hand_sign, finger_gesture, is_stable, stability_percentage } = data;

          // Ignore "No hand detected" messages completely
          if (hand_sign.toLowerCase().includes('no hand') ||
              hand_sign.toLowerCase().includes('no detected')) {
            setCurrentTranslation("");
            setIsHolding(false);
            setHoldProgress(0);
            setPendingGesture(null);
            if (holdTimerRef.current) {
              clearInterval(holdTimerRef.current);
            }
            return;
          }

          // Get real confidence from backend
          const confidence = Math.round(data.hand_confidence || 0);
          setConfidence(confidence);
          setStabilityPercentage(stability_percentage || 0);

          console.log('✅ Backend gesture:', {
            hand_sign,
            finger_gesture,
            confidence,
            is_stable,
            stability_percentage
          });

          // Get current mode and voice state
          const currentMode = spellingModeRef.current;
          const voiceEnabled = voiceEnabledRef.current;

          // 🤖 SMART AI DETECTION LOGIC
          const currentDetectionMode = detectionMode;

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
                  await supabase.from('translation_history').insert({
                    user_id: user?.id,
                    translation_text: gesture,
                    confidence_score: confidence,
                    session_name: 'Spelling Mode Session',
                    voice_played: voiceEnabled
                  });

                  if (voiceEnabled) speakText(gesture);
                } catch (error) {
                  console.error('Error saving:', error);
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
                await supabase.from('translation_history').insert({
                  user_id: user?.id,
                  translation_text: phrase,
                  confidence_score: confidence,
                  session_name: 'Normal Mode Session',
                  voice_played: voiceEnabled
                });

                if (voiceEnabled) speakText(phrase);
              } catch (error) {
                console.error('Error saving:', error);
              }
            }
          };

          // ========== AUTO MODE: Smart Hold-to-Confirm ==========
          if (currentDetectionMode === 'auto' && is_stable) {
            setCurrentTranslation(hand_sign);

            // Check if this is a new gesture (not the current pending one)
            if (hand_sign !== pendingGesture) {
              // Clear any existing timer
              if (holdTimerRef.current) {
                clearInterval(holdTimerRef.current);
              }

              // Start new hold timer
              setPendingGesture(hand_sign);
              setIsHolding(true);
              setHoldProgress(0);

              let progress = 0;
              const HOLD_DURATION_MS = 1500; // 1.5 seconds to confirm
              const INTERVAL_MS = 50; // Update every 50ms
              const INCREMENT = (INTERVAL_MS / HOLD_DURATION_MS) * 100;

              holdTimerRef.current = setInterval(() => {
                progress += INCREMENT;
                setHoldProgress(Math.min(progress, 100));

                if (progress >= 100) {
                  // ✅ CONFIRMED! Add to document
                  clearInterval(holdTimerRef.current!);
                  addGestureToDocument(hand_sign);

                  setIsHolding(false);
                  setHoldProgress(0);
                  setPendingGesture(null);

                  // Prevent immediate re-detection
                  lastProcessedGestureRef.current = hand_sign;
                  lastProcessedTimeRef.current = Date.now();

                  // Success toast
                  toast({
                    title: `✓ ${hand_sign}`,
                    duration: 800
                  });
                }
              }, INTERVAL_MS);
            }
          } else if (currentDetectionMode === 'auto' && !is_stable) {
            // Gesture is unstable - reset timer if it was for a different gesture
            setCurrentTranslation(hand_sign);

            if (hand_sign !== pendingGesture && holdTimerRef.current) {
              clearInterval(holdTimerRef.current);
              setIsHolding(false);
              setHoldProgress(0);
              setPendingGesture(null);
            }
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
    await supabase.auth.signOut();
    toast({
      title: "Logged out successfully",
      description: "You have been logged out of the system"
    });
    navigate('/');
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
    setPendingGesture(null);
    setCurrentTranslation("");
  };

  const speakText = (text: string) => {
    if ('speechSynthesis' in window) {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = 'ms-MY';
      utterance.rate = 0.9;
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
      utterance.rate = 0.9;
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

  // Keyboard shortcuts for manual mode
  useEffect(() => {
    const handleKeyPress = (e: KeyboardEvent) => {
      if (detectionMode === 'manual' && pendingGesture && isTranslating) {
        if (e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          confirmPendingGesture();
        } else if (e.key === 'Escape') {
          e.preventDefault();
          rejectPendingGesture();
        }
      }
    };

    window.addEventListener('keydown', handleKeyPress);
    return () => window.removeEventListener('keydown', handleKeyPress);
  }, [detectionMode, pendingGesture, isTranslating]);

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
              <Button variant="ghost" size="sm" onClick={() => navigate('/')}>
                <Home className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('/history')}>
                <HistoryIcon className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={() => navigate('/help')}>
                <HelpCircle className="h-4 w-4" />
              </Button>
              <Button variant="ghost" size="sm" onClick={handleLogout}>
                <LogOut className="h-4 w-4" />
              </Button>
            </div>
          </div>
        </div>
      </nav>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-4">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 min-h-[calc(100vh-8rem)]">

          {/* Camera Feed */}
          <div className="lg:col-span-2 flex flex-col gap-4 order-1">
            <Card className="border-border flex-1">
              <CardContent className="h-full p-4">
                <CameraFeed
                  ref={cameraFeedRef}
                  isCameraActive={isCameraActive}
                  isTranslating={isTranslating}
                  onStartCamera={startCamera}
                  onStopCamera={stopCamera}
                  onStartTranslation={startTranslation}
                />
              </CardContent>
            </Card>
          </div>

          {/* Right Sidebar */}
          <div className="lg:col-span-1 flex flex-col gap-4 order-2 min-h-[600px]">

            {/* Current Detection */}
            <Card className="border-border">
              <CardHeader className="pb-3">
                <div className="flex items-center justify-between mb-2">
                  <CardTitle className="text-sm flex items-center gap-2">
                    {isSpellingMode ? (
                      <>
                        <SpellCheck className="h-4 w-4" />
                        <span>Spelling Mode</span>
                      </>
                    ) : (
                      <>
                        <Type className="h-4 w-4" />
                        <span>Live Detection</span>
                      </>
                    )}
                    {isTranslating && (
                      <Badge variant="default" className="text-xs animate-pulse">
                        Live
                      </Badge>
                    )}
                  </CardTitle>
                </div>
                <CardDescription className="text-xs">
                  {isSpellingMode
                    ? "Type letter by letter like a keyboard"
                    : "Detecting full words"}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* 🤖 SMART AI DETECTION DISPLAY */}
                <div className="min-h-[120px] bg-muted/50 rounded-lg p-4 flex flex-col items-center justify-center">
                  {isHolding && detectionMode === 'auto' ? (
                    // Auto mode: Show progress bar
                    <div className="w-full space-y-3">
                      <p className="text-2xl font-bold text-foreground text-center animate-pulse">
                        {currentTranslation}
                      </p>
                      <div className="w-full space-y-1">
                        <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
                          <div
                            className="bg-gradient-to-r from-blue-500 to-green-500 h-3 rounded-full transition-all duration-100 ease-linear"
                            style={{ width: `${holdProgress}%` }}
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs">
                          <span className="text-muted-foreground">Hold steady... {Math.floor(holdProgress)}%</span>
                          <Badge variant="outline" className="text-xs">
                            {confidence}% • {stabilityPercentage}% stable
                          </Badge>
                        </div>
                      </div>
                    </div>
                  ) : pendingGesture && detectionMode === 'manual' ? (
                    // Manual mode: Show confirm/reject buttons
                    <div className="w-full space-y-3">
                      <p className="text-2xl font-bold text-foreground text-center">
                        {currentTranslation}
                      </p>
                      <Badge variant={confidence >= 90 ? "default" : confidence >= 75 ? "secondary" : "outline"} className="mx-auto">
                        {confidence}% confidence
                      </Badge>
                      <div className="flex gap-2 mt-3">
                        <Button
                          onClick={confirmPendingGesture}
                          variant="default"
                          size="sm"
                          className="flex-1"
                        >
                          <CheckCircle className="h-4 w-4 mr-1" />
                          Confirm (Space)
                        </Button>
                        <Button
                          onClick={rejectPendingGesture}
                          variant="outline"
                          size="sm"
                          className="flex-1"
                        >
                          <X className="h-4 w-4 mr-1" />
                          Reject (Esc)
                        </Button>
                      </div>
                    </div>
                  ) : currentTranslation ? (
                    // Showing current detection
                    <div className="text-center space-y-2 w-full">
                      <p className="text-2xl font-bold text-foreground">{currentTranslation}</p>
                      <div className="flex items-center justify-center gap-2">
                        <Badge variant={confidence >= 90 ? "default" : confidence >= 75 ? "secondary" : "outline"}>
                          {confidence}% confidence
                        </Badge>
                        {stabilityPercentage > 0 && (
                          <Badge variant="outline">
                            {stabilityPercentage}% stable
                          </Badge>
                        )}
                      </div>
                    </div>
                  ) : (
                    <p className="text-sm text-muted-foreground">
                      {isTranslating ? "Waiting for gesture..." : "Start translation"}
                    </p>
                  )}
                </div>

                {/* Controls */}
                <div className="space-y-3 pt-2 border-t border-border">
                  {/* Detection Mode Toggle */}
                  <div className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50 transition-colors">
                    <Label htmlFor="detection-mode" className="text-sm cursor-pointer flex items-center gap-2">
                      <span className="text-lg">🤖</span>
                      Smart AI Mode
                    </Label>
                    <Switch
                      id="detection-mode"
                      checked={detectionMode === 'auto'}
                      onCheckedChange={(checked) => {
                        setDetectionMode(checked ? 'auto' : 'manual');
                        toast({
                          title: checked ? "Smart AI Mode" : "Manual Mode",
                          description: checked
                            ? "Hold gesture for 1.5s to confirm"
                            : "Click button to confirm each gesture"
                        });
                      }}
                      disabled={isTranslating}
                    />
                  </div>
                  <div className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50 transition-colors">
                    <Label htmlFor="spelling-mode" className="text-sm cursor-pointer flex items-center gap-2">
                      <SpellCheck className="h-4 w-4" />
                      Spelling Mode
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

                  <div className="flex items-center justify-between p-2 rounded-md hover:bg-muted/50 transition-colors">
                    <Label htmlFor="instant-voice" className="text-sm cursor-pointer">Instant Voice</Label>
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
                </div>
              </CardContent>
            </Card>

            {/* Document Area */}
            <Card className="border-border flex-1 flex flex-col">
              <CardHeader className="pb-3 border-b border-border flex-shrink-0">
                <div className="flex items-center justify-between">
                  <div>
                    <CardTitle className="text-sm">Document</CardTitle>
                    <CardDescription className="text-xs">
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
                      disabled={!documentText.trim() || isTranslating || isCheckingSpelling}
                    >
                      {isCheckingSpelling ? (
                        "Checking..."
                      ) : (
                        <>
                          <SpellCheck className="h-3 w-3 mr-1" />
                          Check
                        </>
                      )}
                    </Button>
                    <Button
                      onClick={isReading ? stopReading : readEntireDocument}
                      variant={isReading ? "destructive" : "outline"}
                      size="sm"
                      disabled={!documentText.trim()}
                    >
                      {isReading ? (
                        <>
                          <Square className="h-3 w-3 mr-1" />
                          Stop
                        </>
                      ) : (
                        <>
                          <Play className="h-3 w-3 mr-1" />
                          Read
                        </>
                      )}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={clearDocument}
                      disabled={!documentText.trim()}
                    >
                      <X className="h-3 w-3" />
                    </Button>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="flex-1 overflow-y-auto p-4">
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
                  className="w-full h-full min-h-[400px] p-4 text-foreground leading-relaxed font-serif text-base border-0 focus:outline-none focus:ring-0 bg-white dark:bg-gray-900 resize-none rounded-lg"
                  style={{
                    lineHeight: '1.8',
                    fontSize: '16px',
                    fontFamily: 'Georgia, "Times New Roman", serif'
                  }}
                />
              </CardContent>
            </Card>
          </div>
        </div>
      </div>

      <AIChat />
    </div>
  );
};

export default Translator;
