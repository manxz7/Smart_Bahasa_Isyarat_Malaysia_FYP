<p align="center">
  <img src="docs/cover-1600x900.png" alt="Smart BIM Translator – real-time Bahasa Isyarat Malaysia translator" width="100%">
</p>

<h1 align="center">Smart BIM Translator</h1>

<p align="center">
  <b>Real-time Malaysian Sign Language (Bahasa Isyarat Malaysia) translator: webcam hand signs to text and speech</b><br>
  Final Year Project · Computer Vision · Machine Learning · Full-stack Web
</p>

<p align="center">
  <img src="https://img.shields.io/badge/React-18-61DAFB?logo=react&logoColor=white" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/Vite-5-646CFF?logo=vite&logoColor=white" alt="Vite">
  <img src="https://img.shields.io/badge/Flask-3-000000?logo=flask&logoColor=white" alt="Flask">
  <img src="https://img.shields.io/badge/MediaPipe-Hands-0097A7?logo=google&logoColor=white" alt="MediaPipe">
  <img src="https://img.shields.io/badge/TensorFlow_Lite-MLP_+_BiLSTM-FF6F00?logo=tensorflow&logoColor=white" alt="TensorFlow Lite">
  <img src="https://img.shields.io/badge/Supabase-Auth_+_Postgres-3FCF8E?logo=supabase&logoColor=white" alt="Supabase">
  <img src="https://img.shields.io/badge/Google_Gemini-Chat_+_TTS-8E75B2?logo=googlegemini&logoColor=white" alt="Gemini">
</p>

---

## Table of Contents

1. [Overview](#overview)
2. [Screenshots](#screenshots)
3. [Features](#features)
4. [How It Works](#how-it-works)
5. [System Architecture](#system-architecture)
6. [Machine Learning Models](#machine-learning-models)
7. [Dataset & Training Workflow](#dataset--training-workflow)
8. [Tech Stack](#tech-stack)
9. [Backend API](#backend-api)
10. [Database Design](#database-design)
11. [Security](#security)
12. [Project Structure](#project-structure)
13. [Getting Started](#getting-started)
14. [Limitations & Future Work](#limitations--future-work)

---

## Overview

Communication between the Malaysian deaf community and the general public is often limited because few
people understand **Bahasa Isyarat Malaysia (BIM)**. **Smart BIM Translator** narrows that gap: the user
signs in front of an ordinary webcam and the system translates the sign **in real time** into text, builds
a sentence, and reads it aloud.

The system runs **two machine learning models**:

| Mode | What it recognises | Model |
|---|---|---|
| **Static** | Hand *shapes*: the BIM alphabet and numbers (28 classes) | Keypoint MLP classifier |
| **Dynamic** | Hand *movements*: everyday words like *Salam, Terima Kasih, Tolong, Makan* (19 classes) | Bidirectional LSTM |

Around the translator sits a full web application: user accounts, translation history, a BIM learning
module with progress tracking, an AI chat assistant, text-to-speech and an animated 3D avatar.

---

## Screenshots

| Home with 3D avatar | Real-time translator |
|---|---|
| <img src="docs/screenshots/home.png" alt="Home page"> | <img src="docs/screenshots/translator.png" alt="Translator page"> |
| **Landing page** with an animated 3D signing avatar (three.js) | **Translator**: live camera feed, Static/Dynamic mode, confidence slider and an editable document. *(Camera blurred for privacy.)* |

| BIM learning module | AI chat assistant |
|---|---|
| <img src="docs/screenshots/learning.png" alt="Learning module"> | <img src="docs/screenshots/ai-chat.png" alt="AI chat assistant"> |
| 11 categories / 34 lessons with progress saved per user | Gemini-powered assistant that answers questions about BIM, in Malay or English |

| Translation history | User profile & analytics |
|---|---|
| <img src="docs/screenshots/history.png" alt="Translation history"> | <img src="docs/screenshots/profile.png" alt="Profile"> |
| Searchable history of every translation and session, with export | Profile, avatar upload, statistics and settings |

| Authentication | Help & tutorial |
|---|---|
| <img src="docs/screenshots/auth.png" alt="Login page"> | <img src="docs/screenshots/help.png" alt="Help page"> |
| Supabase email/password auth with password-strength validation | Step-by-step guide plus an interactive 9-step tour on the translator |

---

## Features

**Translation**
- Real-time hand tracking with **MediaPipe Hands** (21 landmarks per hand)
- **Static mode**: alphabet A–Y (including J) and the numbers 1, 3 and 4
- **Dynamic mode**: 19 motion-based words and phrases, detected automatically when the hand starts and stops moving
- Adjustable **confidence threshold** and **motion sensitivity**, changed live from the UI
- **Stability buffer and cooldown** so the same sign is not added twice
- Live **ML performance monitor** showing FPS, accuracy and gesture count

**Sentence building**
- Detected signs are appended into an **editable document**
- **Smart auto-correct** using a Malay dictionary (500+ words) and Levenshtein distance
- **Text-to-speech** with Google Gemini TTS
- Export to **PDF** (jsPDF) or **Word** (docx)

**Platform**
- Accounts, profiles and avatar upload (Supabase Auth + Storage)
- Translation **history and sessions** saved to PostgreSQL
- **Learning module** with categories, lessons and saved progress
- **AI chat assistant** (Gemini 2.5 Flash) for questions about BIM
- **Animated 3D avatar** (React Three Fiber)
- Light and dark theme, responsive layout

---

## How It Works

### End-to-end pipeline

```mermaid
flowchart LR
    A["Webcam<br/>(OpenCV, 30 FPS)"] --> B["MediaPipe Hands<br/>21 landmarks (x, y)"]
    B --> C["Pre-processing<br/>relative to wrist<br/>+ normalisation"]
    C --> D{"Gesture mode?"}
    D -- Static --> E["Keypoint MLP<br/>(TFLite)"]
    D -- Dynamic --> F["Motion detector<br/>+ 60-frame buffer"]
    F --> G["BiLSTM<br/>(TFLite)"]
    E --> H["Confidence threshold<br/>+ stability + cooldown"]
    G --> H
    H --> I["Server-Sent Events<br/>/events"]
    I --> J["React UI<br/>live label + document"]
    J --> K["Auto-correct<br/>→ Gemini TTS<br/>→ Supabase history"]
```

### 1. Hand landmark extraction
Each camera frame is read with **OpenCV** and passed to **MediaPipe Hands** (1 hand, `model_complexity=0`
for speed). MediaPipe returns **21 landmarks**: the wrist plus 4 joints on each finger.

### 2. Pre-processing (position and scale invariance)
The raw pixel coordinates are converted into a 42-value feature vector so the model does not care
*where* the hand is in the frame or *how close* it is to the camera:

```python
base_x, base_y = landmarks[0]                       # wrist becomes the origin
rel = [(x - base_x, y - base_y) for x, y in landmarks]
vec = flatten(rel)                                  # 21 × 2 = 42 values
vec = vec / max(abs(vec))                           # scale to [-1, 1]
```

### 3a. Static mode: one frame, one prediction
The 42-value vector goes straight into the **keypoint MLP**. A prediction is accepted only when:
- its confidence is above the user-set threshold (default **80 %**),
- it stays the same across a **3-frame stability buffer**, and
- the **1.5 s cooldown** for repeating the same letter has passed.

### 3b. Dynamic mode: motion-triggered sequence recognition
Dynamic signs are defined by movement, so the backend runs a small state machine driven by fingertip speed:

```mermaid
stateDiagram-v2
    [*] --> IDLE
    IDLE --> RECORDING: hand starts moving<br/>(speed > motion threshold)
    RECORDING --> RECORDING: still moving<br/>append frame to buffer
    RECORDING --> PREDICT: hand stops moving
    PREDICT --> IDLE: buffer padded to 60 frames<br/>→ BiLSTM → label + confidence
```

The buffered frames (each a 42-value vector) are padded to **60 × 42** and passed to the **BiLSTM**.

### 4. Delivering results to the browser
The Flask backend streams:
- the annotated video as **MJPEG** (`/video_feed`), and
- predictions as **Server-Sent Events** (`/events`), pushed only when the label changes.

The React app shows the live label, appends accepted signs to the document, runs auto-correct, plays
TTS and saves each translation to Supabase.

---

## System Architecture

```mermaid
flowchart TB
    subgraph Client["Browser: React 18 + Vite (port 8080)"]
        UI["Pages: Home · Translator · Learning<br/>History · Profile · Help"]
        AV["3D Avatar<br/>React Three Fiber"]
        CH["AI Chat"]
    end

    subgraph Backend["Python Flask backend (port 5000)"]
        API["REST + SSE + MJPEG endpoints<br/>Flask-Limiter · CORS allow-list"]
        CAM["Camera thread<br/>OpenCV + MediaPipe"]
        ML["TFLite interpreters<br/>Keypoint MLP · BiLSTM"]
        TTS["TTS service"]
        CAM --> ML --> API
        TTS --> API
    end

    subgraph Cloud["Cloud services"]
        SB[("Supabase<br/>Auth · PostgreSQL + RLS · Storage")]
        GM["Google Gemini<br/>2.5 Flash (chat) · TTS"]
    end

    UI <-- "SSE /events · MJPEG /video_feed · REST" --> API
    UI <-- "supabase-js" --> SB
    CH --> GM
    TTS --> GM
```

---

## Machine Learning Models

### Static: keypoint MLP classifier

| | |
|---|---|
| Input | 42 values (21 landmarks × x, y), wrist-relative and normalised |
| Architecture | `Input(42) → Dropout(0.2) → Dense(20, ReLU) → Dropout(0.4) → Dense(10, ReLU) → Dense(28, Softmax)` |
| Parameters | **1,378** (~5 KB), small enough for real-time CPU inference |
| Training | Adam, sparse categorical cross-entropy, early stopping (patience 20) |
| Classes | 28: `A B C D E F G H I J K L M N O P Q R S T U V W X Y` + `1 3 4` |
| **Test accuracy** | **92 %** (macro F1 0.92, 18,757 held-out samples) |

### Dynamic: bidirectional LSTM

| | |
|---|---|
| Input | Sequence of **60 frames × 42 features** (zero-padded, with masking) |
| Architecture | `Masking → BiLSTM(64, return_sequences) → Dropout(0.3) → BiLSTM(32) → Dropout(0.3) → Dense(32, ReLU) → Dropout(0.2) → Dense(19, Softmax)` |
| Parameters | **98,707** (~386 KB) |
| Training | Adam, stratified 75/25 split, early stopping |
| Classes | 19: *Salam, Waalaikumussalam, Hai, Terima Kasih, Tolong, Ya, Tidak, Saya, Awak, Nama, Makan, Tidur, Rasa, Bosan, Datang, Pergi, Mahu, Rumah, Jumpa* |
| **Test accuracy** | **100 %** on 392 held-out sequences (TFLite model also verified at 100 %) |

> Both models are exported to **TensorFlow Lite** so the Flask backend can run them on CPU in real time.
> The dynamic-model test set comes from the same recording sessions as the training data, so accuracy
> with new signers will be lower. See [Limitations](#limitations--future-work).

---

## Dataset & Training Workflow

| Dataset | Size | File |
|---|---|---|
| Static keypoints | **75,025** labelled frames | `backend/model/keypoint_classifier/keypoint.csv` |
| Dynamic sequences | **1,566** sequences × up to 60 frames | `backend/model/lstm_classifier/lstm_data.csv` |

The dataset was **collected for this project**, using two methods:

```mermaid
flowchart LR
    A["Live webcam capture<br/>collect_data.py"] --> C["Landmark CSV"]
    B["BIM reference videos<br/>extract_landmarks_from_video.py<br/>batch_extract.py"] --> C
    C --> D["Clean & balance<br/>check_training_data.py<br/>balance_dataset.py"]
    D --> E["Train in Jupyter<br/>keypoint_classification.ipynb<br/>lstm_training.ipynb"]
    E --> F["Export .keras → .tflite<br/>convert_to_tflite.py"]
    F --> G["Loaded by camera_module.py"]
```

Step-by-step guides are in [`guide/`](guide/), for example `DATA_COLLECTION_GUIDE.md`, `TRAINING_GUIDE.md`
and `DYNAMIC_GESTURE_COMPLETE_TUTORIAL.md`.

---

## Tech Stack

### Frontend: `frontend/`
| Category | Technology |
|---|---|
| Language / framework | **TypeScript**, **React 18** |
| Build tool | **Vite 5** (SWC) |
| Routing | React Router v6 (protected routes) |
| Styling & UI | **Tailwind CSS**, **shadcn/ui** (Radix UI), Lucide icons |
| Data fetching | TanStack React Query |
| Forms & validation | React Hook Form + Zod |
| 3D | three.js, @react-three/fiber, @react-three/drei |
| Charts | Recharts |
| Documents | jsPDF, docx |
| Backend-as-a-Service | supabase-js |

### Backend: `backend/`
| Category | Technology |
|---|---|
| Language / framework | **Python**, **Flask** |
| Computer vision | **OpenCV**, **MediaPipe Hands** |
| ML runtime | **TensorFlow / TensorFlow Lite** |
| Security | Flask-Limiter (rate limiting), Flask-CORS (origin allow-list), python-dotenv |
| Text-to-speech | Google GenAI SDK (Gemini TTS) |
| Training | Jupyter, pandas, scikit-learn, matplotlib, seaborn |
| Deployment | Dockerfile + docker-compose |

### Cloud services
| Service | Used for |
|---|---|
| **Supabase** | Authentication, PostgreSQL with Row Level Security, avatar storage |
| **Google Gemini** | AI chat assistant (2.5 Flash), text-to-speech |

---

## Backend API

| Endpoint | Method | Rate limit | Description |
|---|---|---|---|
| `/run_camera` | GET/POST | 30/min | Start the camera and inference thread |
| `/video_feed` | GET | – | MJPEG stream of the annotated camera feed |
| `/events` | GET | – | **Server-Sent Events**: live prediction label, confidence, FPS |
| `/get_frame` | GET | 60/min | Latest frame (base64) and label |
| `/status` | GET | 30/min | Backend and camera status |
| `/set_gesture_mode` | POST | 30/min | Switch between `static` and `dynamic` |
| `/get_settings` | GET | 60/min | Current thresholds |
| `/update_settings` | POST | 30/min | Update confidence and motion thresholds (validated) |
| `/generate_speech` | POST | 30/min | Text → WAV audio via Gemini TTS (max 1,000 characters) |

---

## Database Design

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : has
    AUTH_USERS ||--o| USER_PREFERENCES : has
    AUTH_USERS ||--o{ TRANSLATION_SESSIONS : starts
    AUTH_USERS ||--o{ TRANSLATION_HISTORY : records
    TRANSLATION_SESSIONS ||--o{ TRANSLATION_HISTORY : groups
    AUTH_USERS ||--o{ LEARNING_PROGRESS : tracks

    PROFILES {
        uuid id PK
        text email
        text full_name
        text username
        text avatar_url
    }
    TRANSLATION_SESSIONS {
        uuid id PK
        uuid user_id FK
        text session_name
        timestamptz started_at
        timestamptz ended_at
        int translation_count
        float average_confidence
    }
    TRANSLATION_HISTORY {
        uuid id PK
        uuid user_id FK
        uuid session_id FK
        text hand_sign
        text full_translation
        float confidence
        bool voice_played
    }
    LEARNING_PROGRESS {
        uuid id PK
        uuid user_id FK
        text lesson_id
        text category_id
        bool completed
    }
    USER_PREFERENCES {
        uuid user_id PK
        bool voice_enabled
        text language
        bool auto_save_history
        text theme
    }
```

Every table has **Row Level Security** enabled, with policies of the form `auth.uid() = user_id`, so
users can only read and write their own data. A trigger (`handle_new_user`) creates a profile row
automatically when someone registers.

---

## Security

- **Row Level Security** on every table, so each user can only access their own rows
- **CORS allow-list**: only the frontend origin may call the backend, so other websites cannot read webcam frames
- **Rate limiting** on every API endpoint (Flask-Limiter)
- **Input validation**: type and range checks on settings, length limit on TTS text, voice allow-list
- **Debug mode off by default**, so the Werkzeug console is never exposed unless `FLASK_DEBUG=true` is set
- **Secrets kept in `.env`** (git-ignored), with `.env.example` templates provided
- **Password strength validation** on registration

---

## Project Structure

```
├── backend/
│   ├── app.py                        # Flask API: REST, SSE, MJPEG, TTS
│   ├── camera_module.py              # OpenCV + MediaPipe + inference loop (static & dynamic)
│   ├── tts_service.py                # Gemini text-to-speech
│   ├── collect_data.py               # Record static samples from webcam
│   ├── extract_landmarks_from_video.py, batch_extract*.py   # Build dataset from videos
│   ├── convert_to_tflite.py          # Keras → TFLite
│   └── model/
│       ├── keypoint_classifier/      # Static MLP: dataset, .keras, .tflite, labels
│       └── lstm_classifier/          # Dynamic BiLSTM: dataset, .keras, .tflite, labels
├── frontend/
│   ├── src/pages/                    # Index, Translator, Learning, History, Profile, Help, Auth…
│   ├── src/components/               # CameraFeed, AIChat, Avatar3D, LessonViewer, shadcn/ui
│   ├── src/integrations/supabase/    # Typed Supabase client
│   └── public/models/avatar.glb      # 3D avatar
├── keypoint_classification.ipynb     # Train static model
├── lstm_training.ipynb               # Train dynamic model
├── guide/                            # Data collection & training tutorials
├── *.sql                             # Supabase schema, RLS policies, migrations
├── Dockerfile, docker-compose.yml
└── PROJECT_OVERVIEW.md               # Full project description (Bahasa Melayu)
```

---

## Getting Started

**Requirements:** Python 3.10–3.12, Node.js 18+, a webcam, a [Supabase](https://supabase.com) project
and a [Gemini API key](https://aistudio.google.com/app/apikey).

### 1. Database
In the Supabase SQL editor, run `SQL_COMPLETE_SCHEMA.sql`, then `LEARNING_PROGRESS_TABLE.sql`.

### 2. Backend
```bash
cd backend
python -m venv venv
venv\Scripts\activate              # macOS/Linux: source venv/bin/activate
pip install -r requirements.txt
copy .env.example .env             # set GEMINI_API_KEY
python app.py                      # http://127.0.0.1:5000
```

### 3. Frontend
```bash
cd frontend
npm install
copy .env.example .env             # set Supabase URL / anon key and Gemini key
npm run dev                        # http://localhost:8080
```

### Docker (backend only)
```bash
docker compose up --build
```

---

## Limitations & Future Work

- **Signer diversity**: the dataset was recorded with a limited number of signers and environments, so
  accuracy may drop for new signers, other skin tones and different lighting. More contributors would
  improve generalisation.
- **Vocabulary size**: 28 static signs and 19 dynamic words. Future work: expand to full sentences and
  continuous sign recognition (for example a Transformer or a CTC-based model).
- **One hand only**: many BIM signs use two hands and facial expressions. Future work: two-hand and
  face/pose landmarks (MediaPipe Holistic).
- **Deployment**: inference currently runs on a local Flask server. Future work: run fully in the browser
  with MediaPipe JS + TensorFlow.js, and move the AI chat behind a server-side proxy.

---

<p align="center">
  Built by <b>Hilman</b> · Final Year Project
</p>
