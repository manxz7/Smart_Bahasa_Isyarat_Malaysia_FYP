# 🔗 Frontend-Backend Integration Guide

## ✅ Integration Complete!

The **Translator.tsx** frontend now uses **REAL gesture detection** from your trained dataset and backend models.

---

## 🎯 What Changed?

### Before (Mock Data):
```typescript
// ❌ OLD: Random mock gestures
const interval = setInterval(() => {
  const randomGesture = gestures[Math.floor(Math.random() * gestures.length)];
  setCurrentTranslation(randomGesture);
}, 2000);
```

### After (Real Backend):
```typescript
// ✅ NEW: Real SSE from Flask backend
const eventSource = new EventSource(`${BACKEND_URL}/events`);

eventSource.onmessage = async (event) => {
  const data = JSON.parse(event.data);
  const { hand_sign, finger_gesture } = data;

  // Process real gesture from trained models
  setCurrentTranslation(hand_sign);
};
```

---

## 🧠 How It Works

### 1. **Backend (Flask + MediaPipe + TensorFlow Lite)**
Located in: `backend/camera_module.py` + `backend/app.py`

**Flow:**
```
Camera → MediaPipe Hands → Extract landmarks → Normalize landmarks
                                                        ↓
                                            Two TFLite Classifiers:
                                            ├─ Keypoint Classifier (static gestures)
                                            └─ Point History Classifier (dynamic gestures)
                                                        ↓
                                            Gesture Detection (with 1.5s cooldown)
                                                        ↓
                                            SSE Stream via /events endpoint
```

**Models Used:**
- `backend/model/keypoint_classifier/keypoint_classifier.tflite` - Trained on YOUR dataset
- `backend/model/point_history_classifier/point_history_classifier.tflite` - Trained on YOUR dataset

**Labels:**
- `backend/model/keypoint_classifier/keypoint_classifier_label.csv` - YOUR gesture labels
- `backend/model/point_history_classifier/point_history_classifier_label.csv` - YOUR dynamic gesture labels

---

### 2. **Frontend (React + TypeScript)**
Located in: `frontend/src/pages/Translator.tsx`

**Flow:**
```
User clicks "Start Translation"
            ↓
EventSource connects to http://127.0.0.1:5000/events
            ↓
Receives real-time gesture data: { hand_sign, finger_gesture, timestamp }
            ↓
Two modes:
├─ Spelling Mode: Process letter-by-letter (A-Z, SPACE, BACKSPACE, ENTER)
└─ Normal Mode: Process full words/phrases
            ↓
Display in document area + Save to Supabase database
            ↓
Optional: Text-to-speech (Bahasa Melayu)
            ↓
When stopped: Auto spellcheck with AI suggestions
```

---

## 📡 Backend Endpoints Used

### 1. `/run_camera` (POST)
**Purpose:** Start the camera thread and gesture detection
**Used by:** `startCamera()` function in Translator.tsx
**Returns:**
```json
{
  "status": "Camera started",
  "success": true
}
```

---

### 2. `/video_feed` (GET)
**Purpose:** MJPEG stream of camera feed with gesture overlays
**Used by:** Video element in CameraFeed component
**Format:** Multipart JPEG stream
**URL:** `http://127.0.0.1:5000/video_feed`

---

### 3. `/events` (GET - SSE)
**Purpose:** Server-Sent Events stream of gesture detections
**Used by:** `startTranslation()` function via EventSource
**Returns (every ~100ms when gesture changes):**
```json
{
  "hand_sign": "A",
  "finger_gesture": "Wave",
  "timestamp": 1732583945.123
}
```

**Example gestures:**
- Static: "A", "B", "C", "D", etc. (from YOUR trained dataset)
- Dynamic: "Wave", "Swipe", etc. (from YOUR trained dataset)
- Special: "SPACE", "BACKSPACE", "ENTER" (if you trained them)

---

## 🎮 Two Translation Modes

### Mode 1: **Spelling Mode** (Letter-by-letter typing)

**How it works:**
1. User toggles "Mod Ejaan" switch ON
2. System expects single-letter gestures (A-Z) + special commands
3. Each detected letter is typed into document area
4. Like typing on a keyboard, but with hand gestures!

**Gesture Mapping:**
| Gesture | Action |
|---------|--------|
| A-Z | Type letter |
| SPACE | Add space |
| BACKSPACE/DELETE | Delete last character |
| ENTER | New paragraph |

**Example Flow:**
```
Show gesture "H" → Detects "H" → Types "H"
Show gesture "E" → Detects "E" → Types "E"
Show gesture "L" → Detects "L" → Types "L"
Show gesture "L" → Detects "L" → Types "L"
Show gesture "O" → Detects "O" → Types "O"

Result in document: "HELLO"
```

**Code Location:** `frontend/src/pages/Translator.tsx`, lines 370-425

---

### Mode 2: **Normal Mode** (Full word/phrase detection)

**How it works:**
1. User toggles "Mod Ejaan" switch OFF
2. System expects full word/phrase gestures
3. Each detected gesture is added as a word to document
4. Better for trained phrases like "Selamat pagi", "Terima kasih", etc.

**Example Flow:**
```
Show gesture → Backend detects "Selamat pagi" → Adds to document
Show gesture → Backend detects "Apa khabar" → Adds to document

Result in document: "Selamat pagi Apa khabar"
```

**Code Location:** `frontend/src/pages/Translator.tsx`, lines 427-461

---

## 🔄 Real-Time Data Flow

```
┌──────────────────────────────────────────────────────────────┐
│                    USER'S HAND GESTURE                       │
└──────────────────────┬───────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────────┐
│  Backend (Python)                                            │
│                                                              │
│  1. OpenCV captures camera frame                            │
│  2. MediaPipe extracts hand landmarks (21 points)           │
│  3. Normalize landmarks relative to wrist                   │
│  4. TFLite Keypoint Classifier → Static gesture             │
│  5. TFLite Point History Classifier → Dynamic gesture       │
│  6. Cooldown check (1.5s between same gesture)              │
│  7. Update shared_state['latest_label']                     │
│                                                              │
│  shared_state = {                                            │
│    'latest_label': {                                         │
│      'hand_sign': 'A',                                       │
│      'finger_gesture': 'Wave',                               │
│      'timestamp': 1732583945.123                             │
│    }                                                          │
│  }                                                            │
└──────────────────────┬───────────────────────────────────────┘
                       │
                       │ SSE (Server-Sent Events)
                       │ http://127.0.0.1:5000/events
                       │
                       ▼
┌──────────────────────────────────────────────────────────────┐
│  Frontend (React + TypeScript)                               │
│                                                              │
│  1. EventSource receives data                                │
│  2. Parse JSON: { hand_sign, finger_gesture, timestamp }    │
│  3. Check mode: Spelling vs Normal                           │
│  4. Process gesture:                                         │
│     - Spelling mode: Type letter or special command          │
│     - Normal mode: Add full phrase                           │
│  5. Update document area with new text                       │
│  6. Save to Supabase translation_history table               │
│  7. Optional: Text-to-speech (Bahasa Melayu)                │
│                                                              │
└──────────────────────┬───────────────────────────────────────┘
                       │
                       ▼
┌──────────────────────────────────────────────────────────────┐
│              DOCUMENT AREA (Microsoft Word-style)            │
│                                                              │
│  "HELLO SAYA SUKA MAKANAN"                                   │
│                                                              │
│  - Red wavy underline on misspelled words                   │
│  - Click to see AI suggestions (Levenshtein algorithm)      │
│  - Auto-spellcheck when translation stops                   │
│                                                              │
└──────────────────────────────────────────────────────────────┘
```

---

## 🧪 Testing the Integration

### 1. Start Backend
```bash
cd backend
python app.py
```

**Expected Output:**
```
🧠 Preloading Mediapipe & TensorFlow Lite models...
====================================================================
🚀 Flask Backend Starting...
====================================================================
📡 Endpoints:
   • /get_frame    - Get latest frame + labels (Polling)
   • /video_feed   - MJPEG stream (if needed)
   • /events       - SSE label updates
   • /status       - Check backend status
====================================================================
🎥 Starting camera thread...
✅ Camera thread started
✅ Backend ready at http://127.0.0.1:5000
====================================================================
```

---

### 2. Start Frontend
```bash
cd frontend
npm run dev
```

**Expected Output:**
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

---

### 3. Test Workflow

#### Step 1: Open Browser
Navigate to: `http://localhost:5173`

#### Step 2: Login
Click "Get Started" or "Log In" → Enter credentials

#### Step 3: Go to Translator
Click "Start Translating" button

#### Step 4: Enable Camera
Click camera icon → Backend starts streaming

#### Step 5: Start Translation
Click Play button → EventSource connects to `/events`

#### Step 6: Show Gestures
- **Normal Mode:** Show trained gestures (full words/phrases)
- **Spelling Mode:** Toggle "Mod Ejaan" → Show letter gestures (A-Z)

#### Step 7: Verify
- Camera feed shows hand landmarks
- Current detection shows gesture in real-time
- Document area fills with detected text
- Console shows: `✅ Backend gesture: { hand_sign: 'A', finger_gesture: '', confidence: 87 }`

---

## 🐛 Troubleshooting

### Problem 1: "Connection error" toast
**Cause:** Backend not running or wrong URL
**Fix:**
```bash
# Check backend is running
curl http://127.0.0.1:5000/status

# Expected response:
{
  "camera_running": true,
  "latest_label": { "hand_sign": "A", ... }
}
```

---

### Problem 2: "No hand detected" constantly
**Cause:**
- Poor lighting
- Hands not in frame
- Camera not positioned correctly

**Fix:** See [Help.tsx](frontend/src/pages/Help.tsx) for camera setup tips

---

### Problem 3: Wrong gestures detected
**Cause:** Model needs more training data or better quality samples

**Fix:**
```bash
cd backend

# Collect more samples (500+ per gesture)
collect.bat

# Check dataset balance
check.bat

# Balance dataset if needed
balance.bat

# Retrain model
# Open keypoint_classification.ipynb in Jupyter
# Update NUM_CLASSES
# Click "Restart & Run All"
```

---

### Problem 4: EventSource keeps reconnecting
**Cause:** Backend crashed or gesture detection loop stopped

**Fix:**
```bash
# Check backend console for errors
# Restart backend:
cd backend
python app.py
```

---

### Problem 5: Spelling mode not working
**Cause:** Dataset doesn't have letter gestures trained

**Fix:** You need to train gestures for A-Z, SPACE, BACKSPACE, ENTER:
```bash
cd backend
collect.bat

# For each gesture:
# 1. Press 'n' to start new gesture
# 2. Enter label: "A"
# 3. Collect 500+ samples
# Repeat for B, C, D, ..., Z, SPACE, BACKSPACE, ENTER
```

---

## 📊 Data Format Reference

### Backend → Frontend (SSE)
```json
{
  "hand_sign": "A",           // Static gesture from keypoint classifier
  "finger_gesture": "Wave",   // Dynamic gesture from point history classifier
  "timestamp": 1732583945.123 // Unix timestamp
}
```

### Frontend → Supabase (Database)
```json
{
  "user_id": "uuid-here",
  "translation_text": "A",
  "confidence_score": 87,
  "session_name": "Spelling Mode Session",
  "voice_played": true,
  "created_at": "2025-11-25T12:34:56.789Z"
}
```

---

## 🎓 Next Steps

### 1. Train More Gestures
Add more gestures to improve vocabulary:
```bash
cd backend
collect.bat  # Collect A-Z + special commands
balance.bat  # Balance dataset
# Train in Jupyter notebook
```

---

### 2. Improve Accuracy
- Collect samples with different:
  - Lighting conditions
  - Hand positions
  - Camera angles
  - Background variations
- Aim for 500-1000 samples per gesture

---

### 3. Add Confidence Score from Backend
Currently confidence is mocked (85-95%). To use real confidence:

**Modify `backend/camera_module.py`:**
```python
# After classifier prediction (line ~290)
confidence = float(np.max(result))  # Get probability

shared_state['latest_label'] = {
    'hand_sign': hand_sign_text,
    'finger_gesture': finger_gesture_text,
    'confidence': confidence * 100,  # Convert to percentage
    'timestamp': current_time
}
```

**Update `frontend/src/pages/Translator.tsx`:**
```typescript
const { hand_sign, finger_gesture, confidence } = data;
setConfidence(confidence || 85);  // Use real confidence from backend
```

---

### 4. Expand Bahasa Melayu Dictionary
Add more words to `malayDictionary` in Translator.tsx for better spellcheck

---

### 5. Add User Gesture Training
Allow users to add custom gestures via UI without using collect.bat

---

## 🚀 Performance Tips

### Backend
- Cooldown (1.5s) prevents spam → Adjust in `camera_module.py:243`
- FPS limited to ~30 → Good balance between speed and CPU usage
- Models are preloaded → No latency on first detection

### Frontend
- SSE is lightweight → Only sends when gesture changes
- EventSource auto-reconnects → Reliable connection
- Document updates are batched → No lag

---

## 📝 Summary

✅ **What was integrated:**
- Real gesture detection from trained TFLite models
- Server-Sent Events (SSE) for real-time updates
- Backend video stream (MJPEG)
- Two translation modes (Spelling + Normal)
- Bahasa Melayu spellcheck with AI suggestions
- Supabase database integration
- Text-to-speech (Bahasa Melayu)

✅ **What works now:**
- Frontend receives REAL gestures from YOUR trained dataset
- No more mock/random data
- Backend cooldown prevents spam
- Spelling mode types letter-by-letter like a keyboard
- Normal mode detects full phrases
- Auto spellcheck when translation stops
- Click-to-correct misspelled words

✅ **Files modified:**
- `frontend/src/pages/Translator.tsx` - Replaced mock with SSE integration
- This guide created: `FRONTEND_BACKEND_INTEGRATION.md`

---

**Last updated:** 2025-11-25

**Integration Status:** ✅ COMPLETE - Frontend now uses real backend gesture detection!
