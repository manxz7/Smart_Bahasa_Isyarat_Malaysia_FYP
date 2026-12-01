# Smart BIM Translator — Penerangan Projek

> Projek Tahun Akhir (FYP): sistem penterjemah **Bahasa Isyarat Malaysia (BIM)** ke teks dan suara secara masa nyata menggunakan kamera, *computer vision* dan *machine learning*.

---

## 1. Projek ini tentang apa?

Smart BIM Translator membantu komunikasi antara komuniti pekak dengan orang awam. Pengguna buat isyarat tangan di depan kamera, kemudian sistem:

1. Kesan tangan dan 21 titik sendi jari (*hand landmarks*) menggunakan **MediaPipe**.
2. Klasifikasi isyarat menggunakan model **TensorFlow Lite**:
   - **Mod Statik**: isyarat pegun (huruf abjad & nombor).
   - **Mod Dinamik**: isyarat bergerak (perkataan) menggunakan model **LSTM**.
3. Papar hasil terjemahan sebagai teks dan susun jadi ayat (dengan *auto-correct*).
4. Tukar teks kepada suara (**Text-to-Speech**) menggunakan Google Gemini.
5. Simpan sejarah terjemahan ke pangkalan data (**Supabase**).

Selain penterjemah, ada juga modul **Pembelajaran BIM**, **AI Chat** (pembantu BIM), **Avatar 3D**, profil pengguna dan sejarah terjemahan.

---

## 2. Senibina Sistem

```
┌──────────────────────────┐        HTTP / SSE / MJPEG        ┌──────────────────────────────┐
│  FRONTEND (React + Vite) │ ───────────────────────────────▶ │  BACKEND (Python Flask)      │
│  - Translator UI         │ ◀─────────────────────────────── │  - Kamera (OpenCV)           │
│  - Learning, History,    │                                  │  - MediaPipe Hands           │
│    Profile, AI Chat      │                                  │  - TFLite: Keypoint + LSTM   │
│  - Avatar 3D (Three.js)  │                                  │  - Gemini TTS                │
└───────────┬──────────────┘                                  └──────────────────────────────┘
            │ supabase-js
            ▼
┌──────────────────────────┐          ┌──────────────────────────┐
│  SUPABASE                │          │  GOOGLE GEMINI API       │
│  - Auth (login/daftar)   │          │  - gemini-2.5-flash      │
│  - PostgreSQL + RLS      │          │    (AI Chat)             │
│  - Edge Function ai-chat │          │  - gemini-2.5-pro-tts    │
└──────────────────────────┘          └──────────────────────────┘
```

**Aliran data utama (Translator):**
Kamera → OpenCV baca frame → MediaPipe kesan 21 landmark → normalisasi koordinat (42 nilai x,y) → model TFLite → label + confidence → dihantar ke frontend melalui **Server-Sent Events (`/events`)** → dipaparkan & disimpan ke Supabase.

---

## 3. Teknologi, Framework & Tools

### 3.1 Frontend ([frontend/](frontend/))

| Kategori | Teknologi |
|---|---|
| Bahasa | **TypeScript** |
| Framework UI | **React 18** |
| Build tool / dev server | **Vite 5** (plugin `@vitejs/plugin-react-swc`) |
| Routing | **React Router DOM v6** |
| Styling | **Tailwind CSS 3**, `tailwindcss-animate`, `@tailwindcss/typography` |
| Komponen UI | **shadcn/ui** (dibina atas **Radix UI**), ikon **Lucide React** |
| State / data fetching | **TanStack React Query** |
| Borang & validasi | **React Hook Form** + **Zod** |
| 3D / Avatar | **Three.js**, **@react-three/fiber**, **@react-three/drei** (model `.glb`) |
| Graf | **Recharts** |
| Eksport dokumen | **jsPDF** (PDF), **docx** (Word) |
| Notifikasi | **Sonner**, Radix Toast |
| Tema | `next-themes` (mod gelap/cerah) |
| Lain-lain | `date-fns`, `canvas-confetti`, `react-avatar-editor`, `embla-carousel-react` |
| Backend-as-a-Service | **Supabase JS** (`@supabase/supabase-js`) |
| AI | **Google Generative AI SDK** (`@google/generative-ai`) |
| Kualiti kod | **ESLint 9**, `typescript-eslint` |
| Asal scaffold | **Lovable** (`lovable-tagger`) |

**Halaman ([frontend/src/pages/](frontend/src/pages/)):**

| Route | Halaman | Fungsi |
|---|---|---|
| `/` | `Index` | Laman utama |
| `/auth` | `Auth` | Log masuk / daftar (Supabase Auth, validasi kata laluan) |
| `/translator` 🔒 | `Translator` | Penterjemah BIM masa nyata (mod statik/dinamik, TTS, auto-correct, dokumen boleh edit) |
| `/learning` 🔒 | `Learning` | Modul pembelajaran BIM + jejak kemajuan |
| `/history` 🔒 | `History` | Sejarah terjemahan |
| `/profile` 🔒 | `Profile` | Profil pengguna & avatar |
| `/help` | `Help` | Panduan penggunaan |
| `/testing-results` | `TestingResults` | Keputusan ujian sistem |

🔒 = dilindungi `ProtectedRoute` (perlu login).

**Komponen penting ([frontend/src/components/](frontend/src/components/)):** `CameraFeed`, `AIChat`, `Avatar3D`, `LessonViewer`, `ProfileAvatar`, `ThemeProvider`, `ProtectedRoute`.

**Utiliti ([frontend/src/utils/](frontend/src/utils/)):** `geminiTTS`, `ttsService`, `inputSanitization` (keselamatan input), `passwordValidation`, `rateLimiter`, `theme`.

### 3.2 Backend ([backend/](backend/))

| Kategori | Teknologi |
|---|---|
| Bahasa | **Python 3.11** |
| Web framework | **Flask** |
| CORS | **Flask-CORS** |
| Keselamatan | **Flask-Limiter** (rate limiting per endpoint) |
| Konfigurasi | **python-dotenv** (`.env` → `GEMINI_API_KEY`) |
| Computer Vision | **OpenCV** (`opencv-python`) |
| Pengesanan tangan | **MediaPipe Hands 0.9.3** (1 tangan, `model_complexity=0`) |
| Machine Learning | **TensorFlow / TensorFlow Lite** |
| Text-to-Speech | **Google GenAI SDK** (`gemini-2.5-pro-preview-tts`, suara "Puck") |
| Pemprosesan data | **NumPy**, **Pandas** |

**Endpoint API ([backend/app.py](backend/app.py)):**

| Endpoint | Method | Fungsi |
|---|---|---|
| `/run_camera` | GET/POST | Mulakan thread kamera |
| `/video_feed` | GET | Stream video MJPEG |
| `/events` | GET | Server-Sent Events — hantar label isyarat masa nyata |
| `/get_frame` | GET | Ambil frame terkini + label |
| `/status` | GET | Semak status backend |
| `/set_gesture_mode` | POST | Tukar mod `static` / `dynamic` |
| `/get_settings` | GET | Dapatkan nilai ambang (threshold) |
| `/update_settings` | POST | Kemas kini threshold confidence & motion |
| `/generate_speech` | POST | Jana audio WAV daripada teks (Gemini TTS) |

Backend juga boleh *serve* build React (`frontend/dist`) terus dari Flask.

### 3.3 Machine Learning

| Model | Lokasi | Input | Senibina | Kelas |
|---|---|---|---|---|
| **Keypoint Classifier** (statik) | [backend/model/keypoint_classifier/](backend/model/keypoint_classifier/) | 42 nilai (21 landmark × x,y) | MLP: Dropout → Dense(20) → Dropout → Dense(10) → Softmax | Huruf A–Y (termasuk J) & nombor 1, 3, 4 |
| **LSTM Classifier** (dinamik) | [backend/model/lstm_classifier/](backend/model/lstm_classifier/) | Jujukan 60 frame × 42 ciri | Masking → BiLSTM(64) → BiLSTM(32) → Dense(32) → Softmax | Salam, Terima Kasih, Tolong, Ya, Tidak, Waalaikumussalam, Makan, Saya, Rasa, Bosan, Hai, Tidur, Datang, Pergi, Nama, Mahu, Rumah, Awak, Jumpa |

- Model dilatih dalam **Jupyter Notebook** ([keypoint_classification.ipynb](keypoint_classification.ipynb), [lstm_training.ipynb](lstm_training.ipynb)) menggunakan **TensorFlow/Keras**, **scikit-learn** (train/test split), **Matplotlib** & **Seaborn** (visualisasi, confusion matrix).
- Model disimpan dalam format `.keras` dan ditukar ke **`.tflite`** untuk inferens pantas.
- Mod dinamik menggunakan *motion detection*: rakam frame bila tangan bergerak, jalankan LSTM bila gerakan berhenti. Ada *cooldown* untuk elak label berulang.

**Skrip data ([backend/](backend/)):** `collect_data.py` (kumpul data isyarat), `extract_landmarks_from_video.py` / `batch_extract.py` (ekstrak landmark daripada video), `balance_dataset.py`, `check_dataset.py`, `delete_gesture.py`, `convert_to_tflite.py`.

### 3.4 Pangkalan Data & Auth — Supabase

- **Supabase Auth** — pendaftaran & log masuk pengguna.
- **PostgreSQL** dengan **Row Level Security (RLS)**. Jadual utama (lihat [SQL_COMPLETE_SCHEMA.sql](SQL_COMPLETE_SCHEMA.sql), [LEARNING_PROGRESS_TABLE.sql](LEARNING_PROGRESS_TABLE.sql)):
  - `profiles` — maklumat pengguna (username, avatar)
  - `user_preferences` — tetapan pengguna
  - `translation_sessions` — sesi terjemahan
  - `translation_history` — rekod setiap terjemahan
  - `learning_progress` — kemajuan modul pembelajaran
- **Supabase Edge Function** `ai-chat` ([frontend/supabase/functions/ai-chat/](frontend/supabase/functions/ai-chat/)) — ditulis dalam **Deno/TypeScript**, pembantu AI pakar BIM.

### 3.5 AI (Google Gemini)

| Fungsi | Model | Di mana |
|---|---|---|
| AI Chat pembantu BIM | `gemini-2.5-flash` | [frontend/src/components/AIChat.tsx](frontend/src/components/AIChat.tsx) + knowledge base [bim-knowledge.json](frontend/src/data/bim-knowledge.json) |
| Text-to-Speech | `gemini-2.5-pro-preview-tts` | [backend/tts_service.py](backend/tts_service.py) |

### 3.6 DevOps & Tools

| Tool | Kegunaan |
|---|---|
| **Docker** / **Docker Compose** | Containerize backend (`python:3.11-slim`, port 5000) — [Dockerfile](Dockerfile), [docker-compose.yml](docker-compose.yml) |
| **Git** | Kawalan versi |
| **Windows Batch / PowerShell** | Skrip `start.bat`, `restart-backend.bat`, `backup_system.ps1`, `expose-online.bat`, dll. |
| **Jupyter Notebook** | Latihan & analisis model |
| **VS Code** | IDE |
| **npm / bun** | Pengurus pakej frontend |

---

## 4. Struktur Folder (ringkas)

```
FYP/
├── backend/                      # Flask API + ML
│   ├── app.py                    # Server utama & endpoint
│   ├── camera_module.py          # Loop kamera, MediaPipe, inferens
│   ├── tts_service.py            # Gemini TTS
│   ├── collect_data.py           # Kumpul dataset isyarat
│   ├── model/
│   │   ├── keypoint_classifier/  # Model statik (.tflite, label, dataset)
│   │   └── lstm_classifier/      # Model dinamik (.tflite, label, dataset)
│   └── requirements.txt
├── frontend/                     # React + Vite + TypeScript
│   ├── src/
│   │   ├── pages/                # Halaman aplikasi
│   │   ├── components/           # Komponen UI (shadcn/ui dalam ui/)
│   │   ├── integrations/supabase # Client & types Supabase
│   │   ├── utils/                # TTS, sanitization, rate limiter
│   │   └── data/                 # Knowledge base BIM
│   ├── supabase/functions/       # Edge Function ai-chat
│   └── package.json
├── keypoint_classification.ipynb # Latihan model statik
├── lstm_training.ipynb           # Latihan model LSTM
├── *.sql                         # Skema & fix database Supabase
├── Dockerfile, docker-compose.yml
└── *.bat / *.ps1                 # Skrip run, restart, backup
```

---

## 5. Cara Jalankan

**Backend**
```bash
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
# buat fail .env dengan GEMINI_API_KEY=...
python app.py            # http://127.0.0.1:5000
```

**Frontend**
```bash
cd frontend
npm install
npm run dev              # Vite dev server
```

**Docker (backend sahaja)**
```bash
docker compose up --build
```

> Nota: akses kamera dari dalam Docker di Windows terhad — untuk demo, lebih baik jalankan backend secara terus.

---

## 6. Ciri Keselamatan

- Rate limiting pada setiap endpoint Flask (Flask-Limiter) dan di frontend (`rateLimiter.ts`).
- Sanitasi input pengguna (`inputSanitization.ts`).
- Validasi kekuatan kata laluan (`passwordValidation.ts`).
- Row Level Security (RLS) di Supabase — pengguna hanya boleh akses data sendiri.
- API key disimpan dalam `.env` (tidak di-commit).
