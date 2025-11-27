# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

This is a Final Year Project (FYP) that implements a **Sign Language to Text Translator** using computer vision and machine learning. The system recognizes hand gestures in real-time using MediaPipe and TensorFlow Lite models, translating Malaysian Sign Language (BIM - Bahasa Isyarat Malaysia) into text.

**Architecture:**
- **Backend**: Flask-based Python server with OpenCV camera streaming and MediaPipe hand tracking
- **Frontend**: React + TypeScript SPA with Vite, using shadcn/ui components and Supabase integration
- **ML Models**: Two TensorFlow Lite classifiers for gesture recognition

## Backend (Python/Flask)

### Running the Backend

```bash
cd backend

# Install dependencies (first time)
pip install flask flask-cors opencv-python mediapipe tensorflow

# Run the Flask server
python app.py
```

The server runs on `http://127.0.0.1:5000` by default.

### Backend Architecture

**Main Entry Point:** `backend/app.py`
- Flask server with CORS enabled for frontend communication
- `/video_feed` endpoint streams camera frames
- `/run_camera` endpoint manually initializes camera module

**Core Module:** `backend/camera_module.py`
- Preloads MediaPipe Hands model and TensorFlow Lite classifiers on startup
- `run_camera_module()` is the main gesture recognition loop
- Uses two classifiers:
  - **Keypoint Classifier**: Identifies static hand signs from landmark positions
  - **Point History Classifier**: Identifies dynamic gestures from fingertip movement history
- Processes at ~30 FPS with landmark normalization and gesture smoothing

**Model Structure:**
- `backend/model/keypoint_classifier/` - Static gesture recognition
  - `keypoint_classifier.tflite` - TFLite model
  - `keypoint_classifier_label.csv` - Gesture labels
  - `keypoint_classifier.py` - Inference wrapper
- `backend/model/point_history_classifier/` - Dynamic gesture recognition
  - `point_history_classifier.tflite` - TFLite model
  - `point_history_classifier_label.csv` - Gesture labels

**Utilities:**
- `backend/utils/cvfpscalc.py` - FPS calculation for performance monitoring

### Model Training Notebooks

Root directory contains Jupyter notebooks for model training:
- `keypoint_classification.ipynb` - Train static hand gesture classifier
- `point_history_classification.ipynb` - Train dynamic gesture classifier

## Frontend (React + TypeScript)

### Running the Frontend

```bash
cd frontend

# Install dependencies (first time)
npm install

# Development server (with hot reload)
npm run dev

# Production build
npm run build

# Preview production build
npm run preview

# Lint code
npm run lint
```

Development server runs on `http://localhost:5173` by default (Vite).

### Frontend Architecture

**Tech Stack:**
- React 18 with TypeScript
- Vite for build tooling
- React Router for navigation
- TanStack Query for data fetching
- shadcn/ui (Radix UI primitives + Tailwind CSS)
- Supabase for backend services (auth, database)

**Pages:**
- `/` - Landing page (`pages/Index.tsx`)
- `/auth` - Authentication (`pages/Auth.tsx`)
- `/translator` - Main translation interface (`pages/Translator.tsx`)
  - Real-time camera feed using `getUserMedia()`
  - WebRTC video stream display
  - Translation output with confidence scores
  - Translation history tracking
- `/history` - Translation history viewer
- `/help` - Help and documentation

**Key Components:**
- `components/CameraFeed.tsx` - Camera stream handling
- `components/AIChat.tsx` - AI assistant integration
- `components/ui/*` - shadcn/ui component library

**Routing:** All routes defined in `src/App.tsx` using React Router v6

### Frontend-Backend Integration

The frontend currently uses mock translation data. To integrate with the Flask backend:
- The backend provides `/video_feed` for MJPEG stream
- Frontend should fetch from `http://127.0.0.1:5000/video_feed`
- Consider using WebSocket or Server-Sent Events for real-time translation results

## Development Workflow

### Camera Module Development
- MediaPipe models and classifiers are preloaded at startup to reduce latency
- Camera warm-up happens with 5 frames before processing
- Gesture detection uses landmark normalization relative to wrist position (index 0)
- Point history tracks fingertip movement over 16 frames for dynamic gestures
- Use `Counter` with deque for gesture smoothing/majority voting

### Model Retraining
- Collect training data using the notebooks in root directory
- CSV files (`keypoint.csv`, `point_history.csv`) store training samples
- Export to TFLite format for inference
- Update label CSV files to add new gestures

### Frontend Development
- Uses Lovable.dev for rapid prototyping (see frontend/README.md)
- Tailwind CSS for styling with custom color schemes
- Follow shadcn/ui patterns for new components
- Supabase client configured in `src/integrations/supabase/`

## Important Paths

- Backend server: `backend/app.py`
- Camera processing: `backend/camera_module.py`
- ML models: `backend/model/*/`
- Frontend entry: `frontend/src/main.tsx`
- App routing: `frontend/src/App.tsx`
- Main translator UI: `frontend/src/pages/Translator.tsx`
- Supabase config: `frontend/src/integrations/supabase/client.ts`

## Notes

- Backend uses OpenCV's `cv2.VideoCapture(0)` for camera access
- Frontend uses browser's `navigator.mediaDevices.getUserMedia()` for camera
- Currently two separate camera implementations; integration needed for production
- Project language comments mix English and Malay (Bahasa Malaysia)
- No git repository initialized yet in this directory
