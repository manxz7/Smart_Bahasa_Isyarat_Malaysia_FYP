# Smart BIM Translator – Bahasa Isyarat Malaysia

A Final Year Project: a real-time **Malaysian Sign Language (Bahasa Isyarat Malaysia, BIM)** translator.
A webcam captures the user's hand, **MediaPipe** extracts 21 hand landmarks, and **TensorFlow Lite**
models translate the sign into text and speech.

> Full project description (Bahasa Melayu): [PROJECT_OVERVIEW.md](PROJECT_OVERVIEW.md)

## Features

- **Real-time translation** – webcam stream with landmark overlay, predictions pushed via Server-Sent Events
- **Static mode** – alphabet A–Y (including J) and numbers via a keypoint MLP classifier
- **Dynamic mode** – motion-based words (*Salam, Terima Kasih, Tolong, Makan, Saya…*) via an LSTM classifier
- **Smart auto-correct & editable document** – build sentences from detected signs, export to PDF / Word
- **Text-to-speech** – Google Gemini TTS
- **BIM learning module** with progress tracking
- **AI chat assistant** for BIM questions
- **User accounts** – Supabase Auth, translation history, profile & avatar
- **3D avatar** rendered with three.js

## Architecture

```
React + Vite frontend  ──HTTP / SSE / MJPEG──▶  Flask backend
  Translator, Learning,                          OpenCV camera
  History, Profile, AI Chat                      MediaPipe Hands
        │                                        TFLite: Keypoint MLP + LSTM
        │ supabase-js                            Gemini TTS
        ▼
  Supabase (Auth + PostgreSQL + RLS)
```

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18, TypeScript, Vite, Tailwind CSS, shadcn/ui, React Query, React Three Fiber |
| Backend | Python, Flask, Flask-Limiter, OpenCV, MediaPipe |
| Machine learning | TensorFlow / Keras → TensorFlow Lite (MLP + LSTM) |
| Services | Supabase, Google Gemini |

## Dataset & Models

| Model | Input | Output |
|---|---|---|
| Keypoint classifier (static) | 42 values (21 landmarks × x,y), normalised | Letters & numbers |
| LSTM classifier (dynamic) | Sequence of landmark frames | Words / phrases |

Training data was collected with `backend/collect_data.py` and extracted from videos with
`backend/extract_landmarks_from_video.py`. Training notebooks:
`keypoint_classification.ipynb` (static) and `lstm_training.ipynb` (dynamic).
See [`guide/`](guide/) for data collection and training tutorials.

## Getting Started

**Requirements:** Python 3.10–3.12, Node.js 18+, a webcam, a Supabase project and a Gemini API key.

1. **Database** – run `SQL_COMPLETE_SCHEMA.sql` and `LEARNING_PROGRESS_TABLE.sql`
   in the Supabase SQL editor.

2. **Backend**
   ```bash
   cd backend
   python -m venv venv
   venv\Scripts\activate            # macOS/Linux: source venv/bin/activate
   pip install -r requirements.txt
   copy .env.example .env           # fill in GEMINI_API_KEY
   python app.py                    # http://127.0.0.1:5000
   ```

3. **Frontend**
   ```bash
   cd frontend
   npm install
   copy .env.example .env           # fill in Supabase + Gemini keys
   npm run dev                      # http://localhost:8080
   ```

A `Dockerfile` / `docker-compose.yml` is also provided for the backend.

## Author

**Hilman** – Final Year Project
