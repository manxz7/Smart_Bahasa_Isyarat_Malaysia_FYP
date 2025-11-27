# Camera Integration Guide

## Overview
The frontend and backend camera systems are now fully integrated. The backend processes camera frames with MediaPipe and TensorFlow Lite models, while the frontend displays the processed video stream with gesture overlays.

## Architecture

### Backend (Flask)
- **Port**: `http://127.0.0.1:5000`
- **Camera Processing**: OpenCV captures frames, MediaPipe detects hands, TFLite models classify gestures
- **Endpoints**:
  - `POST /run_camera` - Start camera thread
  - `GET /video_feed` - MJPEG stream with gesture overlays (30 FPS)
  - `GET /status` - Get current gesture labels
  - `GET /events` - Server-Sent Events for label updates (alternative)

### Frontend (React + Vite)
- **Port**: `http://localhost:5173`
- **Video Display**: Uses MJPEG stream from `/video_feed`
- **Label Updates**: Polls `/status` every 100ms for gesture labels
- **UI**: Real-time display of hand signs and finger gestures with confidence scores

## How It Works

1. **Backend starts** → Camera thread auto-starts → MediaPipe processes frames → Updates shared state
2. **Frontend starts camera** → Calls `/run_camera` endpoint
3. **Frontend starts translation** → Sets `<img src="http://127.0.0.1:5000/video_feed">` for video
4. **Frontend polls labels** → Fetches from `/status` every 100ms
5. **UI updates** → Displays gesture labels, adds to history, optional voice output

## Testing Steps

### 1. Start Backend

```bash
cd backend
python app.py
```

**Expected output:**
```
🧠 Preloading Mediapipe & TensorFlow Lite models...
============================================================
🚀 Flask Backend Starting...
============================================================
📡 Endpoints:
   • /get_frame    - Get latest frame + labels (Polling)
   • /video_feed   - MJPEG stream (if needed)
   • /events       - SSE label updates
   • /status       - Check backend status
============================================================
🎥 Starting camera thread...
✅ Camera opened successfully! Resolution: 960x540
✅ Camera thread started successfully - processing frames...
✅ Backend ready at http://127.0.0.1:5000
============================================================
```

### 2. Start Frontend

```bash
cd frontend
npm run dev
```

**Expected output:**
```
  VITE v5.x.x  ready in xxx ms

  ➜  Local:   http://localhost:5173/
  ➜  Network: use --host to expose
```

### 3. Test Integration

1. Open browser to `http://localhost:5173`
2. Navigate to the **Translator** page
3. Click **"Start Backend Camera"** button
   - Should see toast: "Backend Camera Started"
   - Badge should show: "Camera On"
4. Click the large **Play button** (center)
   - Should see toast: "Translation Started"
   - Video feed should appear with MediaPipe hand tracking overlays
   - "Live" indicator should appear in top-right corner
5. Show hand gestures to camera
   - Should see hand landmarks drawn on video
   - Translation output should update in real-time
   - Recent translations should appear in history panel
6. Click **Pause button** to stop
   - Video should freeze
   - Translation updates should stop
7. Click **"Stop Camera"** to disconnect
   - Video feed should disappear
   - Backend thread continues running (can reconnect without restart)

## Troubleshooting

### Camera Not Opening
**Error**: `❌ FATAL: Cannot open camera!`

**Solutions**:
- Check if another application is using the camera
- Verify camera permissions
- Try changing `cap_device = 0` to `cap_device = 1` in `camera_module.py:200`
- Run the test script: `python test_camera.py` (if exists)

### Backend Connection Failed
**Error**: "Cannot connect to Flask backend"

**Solutions**:
- Ensure backend is running on port 5000
- Check CORS is enabled (already configured in `app.py:15`)
- Verify no firewall blocking localhost connections

### Video Stream Not Loading
**Symptoms**: Camera starts but video doesn't appear

**Solutions**:
- Check browser console for errors
- Verify `/video_feed` endpoint is accessible: open `http://127.0.0.1:5000/video_feed` in browser
- Should see MJPEG stream directly
- Check if img element src is correctly set to `http://127.0.0.1:5000/video_feed`

### Low FPS / Laggy Video
**Solutions**:
- Backend logs FPS every 5 seconds: `📊 Processing at XX.X FPS`
- Expected: 25-30 FPS
- If lower:
  - Close other applications using camera
  - Reduce resolution in `camera_module.py:201-202`
  - Increase JPEG quality in `camera_module.py:309`

### Labels Not Updating
**Symptoms**: Video shows but translation text doesn't change

**Solutions**:
- Check backend console for errors
- Verify `/status` endpoint returns data: `curl http://127.0.0.1:5000/status`
- Check browser console for polling errors
- Ensure hands are visible and well-lit in camera view

## Performance Optimization

### Current Setup (Optimized)
- **Video**: MJPEG stream (efficient, ~30 FPS, no base64 encoding overhead)
- **Labels**: Polling every 100ms (lightweight JSON, 10 Hz update rate)
- **Total bandwidth**: ~2-5 Mbps (depending on video quality)

### Alternative: Server-Sent Events (SSE)
Replace polling with SSE for push-based label updates:

```typescript
// In startTranslation():
const eventSource = new EventSource(`${BACKEND_URL}/events`);
eventSource.onmessage = (event) => {
  const data = JSON.parse(event.data);
  setCurrentTranslation(data.hand_sign);
  setCurrentGesture(data.finger_gesture);
};
eventSourceRef.current = eventSource;
```

Benefits: Lower latency, less network overhead
Trade-off: Requires managing EventSource lifecycle

## Model Information

### Keypoint Classifier (Static Gestures)
- **Input**: 42 normalized hand landmarks (21 points × 2 coordinates)
- **Output**: Hand sign ID (e.g., 0-9, A-Z in sign language)
- **Model**: `backend/model/keypoint_classifier/keypoint_classifier.tflite`
- **Labels**: `backend/model/keypoint_classifier/keypoint_classifier_label.csv`

### Point History Classifier (Dynamic Gestures)
- **Input**: 32 normalized fingertip positions over 16 frames
- **Output**: Finger gesture ID (e.g., swipe, circle)
- **Model**: `backend/model/point_history_classifier/point_history_classifier.tflite`
- **Labels**: `backend/model/point_history_classifier/point_history_classifier_label.csv`

## Future Enhancements

1. **WebRTC Integration**: Replace MJPEG with WebRTC for lower latency (<100ms)
2. **WebSocket for Bidirectional Communication**: Enable frontend to send control commands
3. **Confidence Scores**: Expose actual model confidence instead of mock values
4. **Multi-hand Support**: Extend to detect 2+ hands simultaneously
5. **Voice Synthesis**: Implement text-to-speech using Web Speech API
6. **History Persistence**: Save translations to Supabase database
7. **Gesture Training UI**: Allow users to add custom gestures via frontend
