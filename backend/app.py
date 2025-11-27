from flask import Flask, Response, jsonify, request
from flask_cors import CORS
import threading
import json
import time
import base64

# ====== Import MediaPipe models / modules ======
from camera_module import run_camera_module_shared

print("🧠 Preloading Mediapipe & TensorFlow Lite models...")

# ====== Flask setup ======
app = Flask(__name__)
CORS(app)  # ✅ Allow frontend (React) to access backend

# ====== Shared State (Thread-Safe) ======
shared_state = {
    'latest_frame': None,
    'latest_label': {'hand_sign': 'No hand detected', 'finger_gesture': '', 'timestamp': time.time()},
    'lock': threading.Lock()
}

# ====== Camera Thread Management ======
camera_thread = None
camera_running = False

def start_camera_thread():
    """Start the camera detection thread if not already running."""
    global camera_thread, camera_running

    if camera_running:
        print("⚠️ Camera thread already running")
        return False

    camera_running = True
    camera_thread = threading.Thread(target=run_camera_module_shared, args=(shared_state,), daemon=True)
    camera_thread.start()
    print("✅ Camera thread started")
    return True

# ====== Endpoints ======

@app.route('/')
def home():
    return "✅ Flask is running! Use /get_frame for polling frames and /events for SSE labels."

@app.route('/run_camera', methods=['GET', 'POST'])
def run_camera():
    """Start the camera detection thread."""
    success = start_camera_thread()
    if success:
        return jsonify({"status": "Camera started", "success": True})
    else:
        return jsonify({"status": "Camera already running", "success": False})

@app.route('/video_feed')
def video_feed():
    """MJPEG stream endpoint - streams video frames from backend."""
    def generate():
        last_frame = None
        while True:
            with shared_state['lock']:
                frame = shared_state['latest_frame']

            if frame is not None:
                # Only yield if frame has changed (avoid duplicates)
                if frame != last_frame:
                    yield (b'--frame\r\n'
                           b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')
                    last_frame = frame

                # Small delay to control frame rate (~30 FPS)
                time.sleep(0.033)
            else:
                # Wait for first frame
                time.sleep(0.1)

    return Response(generate(), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/events')
def events():
    """Server-Sent Events (SSE) endpoint - streams label updates."""
    def generate():
        last_sent_label = None
        last_sent_time = 0
        while True:
            with shared_state['lock']:
                current_label = shared_state['latest_label'].copy()

            current_time = time.time()

            # Send if label changed OR every 200ms (to send stability updates)
            should_send = (current_label != last_sent_label) or \
                         (current_time - last_sent_time > 0.2)

            if should_send:
                data = json.dumps(current_label)
                yield f"data: {data}\n\n"
                last_sent_label = current_label
                last_sent_time = current_time

            time.sleep(0.05)  # Check every 50ms for responsiveness

    return Response(generate(), mimetype='text/event-stream')

@app.route('/status')
def status():
    """Check backend status."""
    with shared_state['lock']:
        label = shared_state['latest_label']

    return jsonify({
        "camera_running": camera_running,
        "latest_label": label
    })

@app.route('/get_frame')
def get_frame():
    """Get latest frame as base64 + labels (polling-friendly)."""
    with shared_state['lock']:
        frame = shared_state['latest_frame']
        label = shared_state['latest_label'].copy()

    if frame is not None:
        frame_base64 = base64.b64encode(frame).decode('utf-8')
        return jsonify({
            "success": True,
            "frame": frame_base64,
            "label": label
        })
    else:
        return jsonify({
            "success": False,
            "message": "No frame available"
        })

# ====== MAIN ======
if __name__ == '__main__':
    print("=" * 60)
    print("🚀 Flask Backend Starting...")
    print("=" * 60)
    print("📡 Endpoints:")
    print("   • /get_frame    - Get latest frame + labels (Polling)")
    print("   • /video_feed   - MJPEG stream (if needed)")
    print("   • /events       - SSE label updates")
    print("   • /status       - Check backend status")
    print("=" * 60)

    # Auto-start camera thread
    print("🎥 Starting camera thread...")
    start_camera_thread()

    print("✅ Backend ready at http://127.0.0.1:5000")
    print("=" * 60)

    app.run(debug=True, threaded=True, use_reloader=False)
