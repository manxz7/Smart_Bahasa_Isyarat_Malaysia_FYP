from flask import Flask, Response, jsonify, request, send_from_directory
from flask_cors import CORS
from flask_limiter import Limiter
from flask_limiter.util import get_remote_address
from dotenv import load_dotenv
import threading
import json
import time
import base64
import sys
import io
import os

# Load environment variables from .env file
load_dotenv()

# Fix encoding for Windows console to support emojis
if sys.platform == 'win32' and hasattr(sys.stdout, 'buffer'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except (AttributeError, io.UnsupportedOperation):
        pass

# ====== Import MediaPipe / TTS modules ======
from camera_module import run_camera_module_shared
from tts_service import get_tts_service, generate_speech_for_text

print("🧠 Preloading Mediapipe & TensorFlow Lite models...")

# Initialize TTS Service
try:
    tts_service = get_tts_service()
    print("🔊 TTS Service initialized successfully")
except Exception as e:
    print(f"⚠️ TTS Service not available: {e}")
    tts_service = None

# ====== Flask setup (serve React build) ======
frontend_path = os.path.abspath("../frontend/dist")

app = Flask(
    __name__,
    static_folder=frontend_path,
    static_url_path=""
)

# Serve React frontend
@app.route("/")
def serve():
    return send_from_directory(app.static_folder, "index.html")

# Handle React routing for SPA
@app.route("/<path:path>")
def static_proxy(path):
    file_path = os.path.join(app.static_folder, path)
    if os.path.exists(file_path):
        return send_from_directory(app.static_folder, path)
    else:
        return send_from_directory(app.static_folder, "index.html")

# CORS: only allow the frontend origins listed in ALLOWED_ORIGINS.
# A wildcard would let any website the user visits read webcam frames
# from http://127.0.0.1:5000/get_frame.
ALLOWED_ORIGINS = [
    o.strip()
    for o in os.getenv("ALLOWED_ORIGINS", "http://localhost:8080,http://127.0.0.1:8080").split(",")
    if o.strip()
]
CORS(app, origins=ALLOWED_ORIGINS)

MAX_TTS_TEXT_LENGTH = 1000
ALLOWED_TTS_VOICES = {"Puck", "Kore", "Charon", "Fenrir", "Aoede", "Zephyr", "Leda", "Orus"}

# Security: Rate limiting
limiter = Limiter(
    app=app,
    key_func=get_remote_address,
    default_limits=["200 per day", "50 per hour"],
    storage_uri="memory://"
)

# Shared state (thread-safe)
shared_state = {
    'latest_frame': None,
    'latest_label': {'hand_sign': 'No hand detected', 'finger_gesture': '', 'timestamp': time.time()},
    'gesture_mode': 'static',
    'static_confidence_threshold': 80.0,
    'lstm_confidence_threshold': 30.0,
    'motion_threshold': 6.0,
    'lock': threading.Lock()
}

# Camera thread management
camera_thread = None
camera_running = False

def start_camera_thread():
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
@app.route('/run_camera', methods=['GET', 'POST'])
@limiter.limit("30 per minute")
def run_camera():
    success = start_camera_thread()
    if success:
        return jsonify({"status": "Camera started", "success": True})
    else:
        return jsonify({"status": "Camera already running", "success": True})

@app.route('/video_feed')
@limiter.exempt
def video_feed():
    def generate():
        last_frame = None
        while True:
            with shared_state['lock']:
                frame = shared_state['latest_frame']
            if frame is not None and frame != last_frame:
                yield (b'--frame\r\n'
                       b'Content-Type: image/jpeg\r\n\r\n' + frame + b'\r\n')
                last_frame = frame
                time.sleep(0.033)
            else:
                time.sleep(0.1)
    return Response(generate(), mimetype='multipart/x-mixed-replace; boundary=frame')

@app.route('/events')
@limiter.exempt
def events():
    def generate():
        last_sent_label = None
        while True:
            with shared_state['lock']:
                current_label = shared_state['latest_label'].copy()
                current_label['fps'] = shared_state.get('fps', 0)
            if current_label != last_sent_label:
                yield f"data: {json.dumps(current_label)}\n\n"
                last_sent_label = current_label
            time.sleep(0.1)
    return Response(generate(), mimetype='text/event-stream')

@app.route('/status')
@limiter.limit("30 per minute")
def status():
    with shared_state['lock']:
        label = shared_state['latest_label']
    return jsonify({"camera_running": camera_running, "latest_label": label})

@app.route('/get_frame')
@limiter.limit("60 per minute")
def get_frame():
    with shared_state['lock']:
        frame = shared_state['latest_frame']
        label = shared_state['latest_label'].copy()
    if frame is not None:
        frame_base64 = base64.b64encode(frame).decode('utf-8')
        return jsonify({"success": True, "frame": frame_base64, "label": label})
    else:
        return jsonify({"success": False, "message": "No frame available"})

@app.route('/set_gesture_mode', methods=['POST'])
@limiter.limit("30 per minute")
def set_gesture_mode():
    data = request.get_json(silent=True) or {}
    mode = data.get('mode', 'static')
    if mode not in ['static', 'dynamic']:
        return jsonify({"success": False, "message": "Invalid mode"}), 400
    with shared_state['lock']:
        shared_state['gesture_mode'] = mode
    print(f"🤖 Gesture mode changed to: {mode.upper()}")
    return jsonify({"success": True, "mode": mode, "message": f"Gesture mode set to {mode}"})

@app.route('/get_settings', methods=['GET'])
@limiter.limit("60 per minute")
def get_settings():
    with shared_state['lock']:
        settings = {
            'gesture_mode': shared_state.get('gesture_mode', 'static'),
            'static_confidence_threshold': shared_state.get('static_confidence_threshold', 80.0),
            'lstm_confidence_threshold': shared_state.get('lstm_confidence_threshold', 30.0),
            'motion_threshold': shared_state.get('motion_threshold', 8.0)
        }
    return jsonify({"success": True, "settings": settings})

@app.route('/update_settings', methods=['POST'])
@limiter.limit("30 per minute")
def update_settings():
    data = request.get_json(silent=True) or {}
    errors = []
    static_conf = data.get('static_confidence_threshold')
    lstm_conf = data.get('lstm_confidence_threshold')
    motion_thresh = data.get('motion_threshold')

    for name, value in (('static_confidence_threshold', static_conf),
                        ('lstm_confidence_threshold', lstm_conf),
                        ('motion_threshold', motion_thresh)):
        if value is not None and (isinstance(value, bool) or not isinstance(value, (int, float))):
            errors.append(f"{name} must be a number")
    if errors:
        return jsonify({"success": False, "message": "Validation errors", "errors": errors}), 400

    if static_conf is not None and not (0 <= static_conf <= 100):
        errors.append("static_confidence_threshold must be between 0 and 100")
    if lstm_conf is not None and not (0 <= lstm_conf <= 100):
        errors.append("lstm_confidence_threshold must be between 0 and 100")
    if motion_thresh is not None and not (1 <= motion_thresh <= 20):
        errors.append("motion_threshold must be between 1 and 20")
    if errors:
        return jsonify({"success": False, "message": "Validation errors", "errors": errors}), 400

    with shared_state['lock']:
        if static_conf is not None:
            shared_state['static_confidence_threshold'] = float(static_conf)
            print(f"🎯 Static confidence threshold updated: {static_conf}%")
        if lstm_conf is not None:
            shared_state['lstm_confidence_threshold'] = float(lstm_conf)
            print(f"🎯 LSTM confidence threshold updated: {lstm_conf}%")
        if motion_thresh is not None:
            shared_state['motion_threshold'] = float(motion_thresh)
            print(f"🎯 Motion threshold updated: {motion_thresh} pixels")

    current_settings = {
        'static_confidence_threshold': shared_state['static_confidence_threshold'],
        'lstm_confidence_threshold': shared_state['lstm_confidence_threshold'],
        'motion_threshold': shared_state['motion_threshold']
    }
    return jsonify({"success": True, "message": "Settings updated successfully", "settings": current_settings})

@app.route('/generate_speech', methods=['POST'])
@limiter.limit("30 per minute")
def generate_speech():
    if tts_service is None:
        return jsonify({"success": False, "message": "TTS service not available"}), 503
    data = request.get_json(silent=True) or {}
    text = data.get('text', '')
    text = text.strip() if isinstance(text, str) else ''
    voice = data.get('voice', 'Puck')
    if voice not in ALLOWED_TTS_VOICES:
        voice = 'Puck'
    if not text:
        return jsonify({"success": False, "message": "Text parameter is required"}), 400
    if len(text) > MAX_TTS_TEXT_LENGTH:
        return jsonify({"success": False, "message": f"Text must be at most {MAX_TTS_TEXT_LENGTH} characters"}), 400
    try:
        audio_data = tts_service.generate_speech(text, voice)
        return Response(
            audio_data,
            mimetype='audio/wav',
            headers={'Content-Disposition': 'attachment; filename=speech.wav', 'Content-Length': str(len(audio_data))}
        )
    except Exception as e:
        print(f"❌ TTS generation error: {str(e)}")
        return jsonify({"success": False, "message": "Failed to generate speech"}), 500

# ====== MAIN ======
if __name__ == '__main__':
    print("="*60)
    print("🚀 Flask Backend Starting...")
    print("="*60)
    print("📡 Endpoints:")
    print("   • /get_frame         - Get latest frame + labels")
    print("   • /video_feed        - MJPEG stream")
    print("   • /events            - SSE labels")
    print("   • /status            - Check backend")
    print("   • /set_gesture_mode  - Switch mode")
    print("   • /get_settings      - Get thresholds")
    print("   • /update_settings   - Update thresholds")
    print("   • /generate_speech   - Generate TTS")
    print("="*60)

    # Auto-start camera thread
    print("🎥 Starting camera thread...")
    start_camera_thread()

    # Debug mode exposes the Werkzeug console (remote code execution),
    # so it is off unless FLASK_DEBUG=true is set explicitly.
    host = os.getenv("HOST", "127.0.0.1")
    port = int(os.getenv("PORT", "5000"))
    debug = os.getenv("FLASK_DEBUG", "false").lower() in ("1", "true", "yes")

    print(f"✅ Backend ready at http://{host}:{port}")
    print("="*60)

    # Serve Flask + React
    app.run(host=host, port=port, debug=debug, threaded=True, use_reloader=False)