import cv2 as cv
import numpy as np
import mediapipe as mp
import csv, time
from collections import Counter, deque
from utils import CvFpsCalc
from model.keypoint_classifier.keypoint_classifier import KeyPointClassifier
# Point history classifier disabled - replaced by LSTM
# from model.point_history_classifier.point_history_classifier import PointHistoryClassifier
from model.lstm_classifier.lstm_classifier import LSTMClassifier

# ==========================================================
# Preload Models & Mediapipe (so camera starts faster)
# ==========================================================

mp_hands = mp.solutions.hands
hands_model = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=2,  # 🔥 ENABLE 2-HAND DETECTION
    min_detection_confidence=0.5,  # Reduced for faster detection
    min_tracking_confidence=0.5,
    model_complexity=0,  # Use lightest model for speed (0=lite, 1=full)
)

keypoint_classifier = KeyPointClassifier()
# Point history classifier disabled - replaced by LSTM
# point_history_classifier = PointHistoryClassifier()
lstm_classifier = LSTMClassifier()

with open('model/keypoint_classifier/keypoint_classifier_label.csv', encoding='utf-8-sig') as f:
    keypoint_classifier_labels = [row[0] for row in csv.reader(f)]

# Point history classifier disabled - replaced by LSTM
# with open('model/point_history_classifier/point_history_classifier_label.csv', encoding='utf-8-sig') as f:
#     point_history_classifier_labels = [row[0] for row in csv.reader(f)]

with open('model/lstm_classifier/lstm_classifier_label.csv', encoding='utf-8-sig') as f:
    lstm_classifier_labels = [row[0] for row in csv.reader(f)]

# ==========================================================
# Helper Functions
# ==========================================================

def calc_bounding_rect(image, landmarks):
    image_width, image_height = image.shape[1], image.shape[0]
    landmark_array = np.empty((0, 2), int)
    for landmark in landmarks.landmark:
        x, y = int(landmark.x * image_width), int(landmark.y * image_height)
        landmark_point = [np.clip(x, 0, image_width - 1), np.clip(y, 0, image_height - 1)]
        landmark_array = np.append(landmark_array, [landmark_point], axis=0)
    x, y, w, h = cv.boundingRect(landmark_array)
    return [x, y, x + w, y + h]


def calc_landmark_list(image, landmarks):
    image_width, image_height = image.shape[1], image.shape[0]
    return [[int(landmark.x * image_width), int(landmark.y * image_height)] for landmark in landmarks.landmark]


def pre_process_landmark(landmark_list):
    base_x, base_y = landmark_list[0]
    temp = np.array([[x - base_x, y - base_y] for x, y in landmark_list]).flatten()
    max_value = np.max(np.abs(temp)) or 1
    return temp / max_value


def pre_process_point_history(image, point_history):
    if len(point_history) == 0:
        return np.zeros(32)
    temp = np.array(point_history).flatten()
    max_value = np.max(np.abs(temp)) or 1
    return temp / max_value


def combine_two_hands_landmarks(left_landmarks, right_landmarks):
    """
    Combine landmarks from both hands for 2-hand gesture recognition.

    Args:
        left_landmarks: Preprocessed landmarks for left hand (42 features)
        right_landmarks: Preprocessed landmarks for right hand (42 features)

    Returns:
        combined_landmarks: Combined features (84 features = 42*2)
    """
    return np.concatenate([left_landmarks, right_landmarks])


def is_hand_moving(point_history, threshold=10):
    """
    Detect if hand is moving based on fingertip trajectory.

    Args:
        point_history: deque of [x, y] coordinates (recent finger positions)
        threshold: minimum average pixel movement per frame to consider "moving"

    Returns:
        tuple: (is_moving: bool, avg_movement: float)
    """
    if len(point_history) < 8:
        return False, 0.0

    # Get last 8 frames for motion analysis
    recent_points = list(point_history)[-8:]
    distances = []

    for i in range(len(recent_points) - 1):
        # Skip zero points (no hand detected in that frame)
        if recent_points[i] == [0, 0] or recent_points[i+1] == [0, 0]:
            continue

        # Calculate Euclidean distance between consecutive points
        dist = np.sqrt(
            (recent_points[i][0] - recent_points[i+1][0])**2 +
            (recent_points[i][1] - recent_points[i+1][1])**2
        )
        distances.append(dist)

    if not distances:
        return False, 0.0

    avg_movement = np.mean(distances)
    is_moving = avg_movement > threshold

    return is_moving, avg_movement


def draw_bounding_rect(use_brect, image, brect):
    if use_brect:
        cv.rectangle(image, (brect[0], brect[1]), (brect[2], brect[3]), (0, 255, 0), 2)
    return image


def draw_landmarks(image, landmark_point):
    for (x, y) in landmark_point:
        cv.circle(image, (x, y), 5, (255, 0, 0), -1)
    return image


def draw_info_text(image, brect, handedness, hand_sign_text, finger_gesture_text):
    cv.putText(image, f'Hand: {handedness.classification[0].label}', (brect[0], brect[1] - 30),
               cv.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1, cv.LINE_AA)
    cv.putText(image, f'Sign: {hand_sign_text}', (brect[0], brect[1] - 10),
               cv.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2, cv.LINE_AA)
    return image


def draw_info(image, fps, cooldown_remaining=0, gesture_type="", is_moving=False, movement_speed=0.0):
    # FPS counter positioned lower to be visible
    cv.putText(image, f"FPS: {fps:.1f}", (10, 80), cv.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 0), 2)

    # Show cooldown indicator if active (below FPS)
    if cooldown_remaining > 0:
        cooldown_text = f"Cooldown: {cooldown_remaining:.1f}s"
        cv.putText(image, cooldown_text, (10, 110), cv.FONT_HERSHEY_SIMPLEX, 0.6, (0, 165, 255), 2)

    # 🔥 REMOVED: Mode and motion indicators (too messy on video)
    # Motion detection still works in background, just not displayed
    # Frontend will show gesture_type in UI instead

    return image


# ==========================================================
# Main Camera Function (Optimized)
# ==========================================================

def run_camera_module():
    cap_device = 0
    cap_width, cap_height = 960, 540
    use_brect = True

    cap = cv.VideoCapture(cap_device)
    cap.set(cv.CAP_PROP_FRAME_WIDTH, cap_width)
    cap.set(cv.CAP_PROP_FRAME_HEIGHT, cap_height)

    # 🔥 Warm-up camera for 5 frames
    for _ in range(5):
        cap.read()

    cvFpsCalc = CvFpsCalc(buffer_len=10)
    history_length = 16
    point_history = deque(maxlen=history_length)
    finger_gesture_history = deque(maxlen=history_length)

    while True:
        fps = cvFpsCalc.get()
        ret, image = cap.read()
        if not ret:
            print("⚠️ Cannot access camera.")
            break

        image = cv.flip(image, 1)
        debug_image = copy.deepcopy(image)
        image = cv.cvtColor(image, cv.COLOR_BGR2RGB)
        image.flags.writeable = False
        results = hands_model.process(image)
        image.flags.writeable = True

        if results.multi_hand_landmarks:
            for hand_landmarks, handedness in zip(results.multi_hand_landmarks, results.multi_handedness):
                brect = calc_bounding_rect(debug_image, hand_landmarks)
                landmark_list = calc_landmark_list(debug_image, hand_landmarks)
                pre_processed_landmark_list = pre_process_landmark(landmark_list)
                pre_processed_point_history_list = pre_process_point_history(debug_image, point_history)

                hand_sign_id = keypoint_classifier(pre_processed_landmark_list)
                point_history.append(landmark_list[8])

                # Point history classifier disabled
                finger_gesture_id = 0
                # if len(pre_processed_point_history_list) == history_length * 2:
                #     finger_gesture_id = point_history_classifier(pre_processed_point_history_list)

                # finger_gesture_history.append(finger_gesture_id)
                # most_common_fg_id = Counter(finger_gesture_history).most_common()

                debug_image = draw_bounding_rect(use_brect, debug_image, brect)
                debug_image = draw_landmarks(debug_image, landmark_list)
                debug_image = draw_info_text(
                    debug_image,
                    brect,
                    handedness,
                    keypoint_classifier_labels[hand_sign_id],
                    "",  # finger_gesture disabled
                )
        else:
            point_history.append([0, 0])

        debug_image = draw_info(debug_image, fps)
        cv.imshow('Hand Gesture Recognition', debug_image)

        # keluar bila tekan ESC
        if cv.waitKey(10) == 27:
            break

    cap.release()
    cv.destroyAllWindows()


# ==========================================================
# Persistent Camera Loader (runs only once)
# ==========================================================

camera_initialized = False

def initialize_camera_once():
    global camera_initialized
    if not camera_initialized:
        print("🔄 Initializing camera & models (first time only)...")
        run_camera_module()
        camera_initialized = True
    else:
        print("✅ Camera already initialized, skipping reload.")


# ==========================================================
# Shared State Camera Function (for Flask streaming)
# ==========================================================

def run_camera_module_shared(shared_state):
    """
    Runs camera with gesture detection and updates shared state.
    No GUI (cv.imshow) - designed for Flask streaming.

    Args:
        shared_state: dict with keys 'latest_frame', 'latest_label', 'lock'
    """
    cap_device = 0
    cap_width, cap_height = 960, 540
    use_brect = True

    try:
        # Try with DirectShow backend (Windows)
        print(f"🔍 Attempting to open camera {cap_device}...")
        cap = cv.VideoCapture(cap_device, cv.CAP_DSHOW)

        # Check if camera opened successfully
        if not cap.isOpened():
            print(f"⚠️ Camera {cap_device} with DirectShow failed. Trying default backend...")
            cap = cv.VideoCapture(cap_device)

        if not cap.isOpened():
            print("❌ FATAL: Cannot open camera!")
            print("💡 Try running: python test_camera.py")
            return

        cap.set(cv.CAP_PROP_FRAME_WIDTH, cap_width)
        cap.set(cv.CAP_PROP_FRAME_HEIGHT, cap_height)
        cap.set(cv.CAP_PROP_FPS, 30)  # Set camera to 30 FPS
        cap.set(cv.CAP_PROP_BUFFERSIZE, 1)  # Minimize buffer for low latency

        # Test if we can actually read frames
        ret, test_frame = cap.read()
        if not ret:
            print("❌ FATAL: Camera opened but cannot read frames!")
            cap.release()
            return

        print(f"✅ Camera opened successfully! Resolution: {test_frame.shape[1]}x{test_frame.shape[0]}")

        # 🔥 Warm-up camera for 5 more frames
        for _ in range(5):
            cap.read()

        cvFpsCalc = CvFpsCalc(buffer_len=5)  # Smaller buffer for more responsive FPS
        history_length = 16
        point_history = deque(maxlen=history_length)
        finger_gesture_history = deque(maxlen=history_length)

        # 🔥 LSTM MOTION BUFFER (60 frames to match training MAX_SEQUENCE_LENGTH)
        lstm_sequence_buffer = deque(maxlen=60)

        # 🔥 HYBRID STATE MACHINE FOR DYNAMIC GESTURE DETECTION
        motion_state = "IDLE"  # States: IDLE, RECORDING, SHOWING_RESULT
        motion_start_frame = 0
        lstm_result_gesture = ""
        lstm_result_confidence = 0.0
        result_display_start_time = 0
        RESULT_DISPLAY_DURATION = 2.0  # Show LSTM result for 2 seconds
        MIN_MOTION_FRAMES = 10  # Minimum frames needed for valid LSTM gesture (balanced)

        # 🔥 AI STABILITY DETECTION SYSTEM (Optimized for 30 FPS)
        gesture_stability_buffer = deque(maxlen=3)  # Track last 3 frames for stability (faster)
        MIN_CONFIDENCE = 70.0  # Minimum confidence to consider gesture (reduced for speed)
        STABILITY_THRESHOLD = 2  # Gesture must appear in 2 out of 3 frames (faster detection)

        # Cooldown system to prevent rapid re-detection
        last_detection_time = 0
        last_detected_gesture = ""
        COOLDOWN_SECONDS = 1.5  # Reduced to 1.5s (was 2.5s) for better UX

        print("✅ Camera thread started successfully - processing frames...")

        consecutive_failures = 0
        max_failures = 10
        frame_count = 0
        last_log_time = time.time()

        while True:
            fps = cvFpsCalc.get()
            ret, image = cap.read()
            if not ret:
                consecutive_failures += 1
                if consecutive_failures >= max_failures:
                    print(f"❌ Camera read failed {max_failures} times. Stopping thread.")
                    break
                time.sleep(0.1)
                continue

            consecutive_failures = 0  # Reset on success

            image = cv.flip(image, 1)
            debug_image = image.copy()  # 🔥 OPTIMIZED: Use .copy() instead of deepcopy (faster)
            image = cv.cvtColor(image, cv.COLOR_BGR2RGB)
            image.flags.writeable = False
            results = hands_model.process(image)
            image.flags.writeable = True

            hand_sign_text = "No hand detected"
            finger_gesture_text = ""
            hand_sign_confidence = 0.0
            finger_gesture_confidence = 0.0
            lstm_gesture_text = ""
            lstm_confidence = 0.0

            # 🔥 2-HAND DETECTION: Collect data from all detected hands
            num_hands = 0
            hands_data = []  # Store data for each hand: {landmarks, handedness, brect, etc.}

            if results.multi_hand_landmarks:
                num_hands = len(results.multi_hand_landmarks)

                # Process each detected hand and store data
                for hand_landmarks, handedness in zip(results.multi_hand_landmarks, results.multi_handedness):
                    try:
                        brect = calc_bounding_rect(debug_image, hand_landmarks)
                        landmark_list = calc_landmark_list(debug_image, hand_landmarks)
                        pre_processed_landmark_list = pre_process_landmark(landmark_list)

                        # Classify static gesture for this hand
                        hand_sign_id, hand_sign_conf = keypoint_classifier(pre_processed_landmark_list)

                        # Get hand label (Left/Right)
                        hand_label = handedness.classification[0].label  # "Left" or "Right"

                        # Store hand data
                        hands_data.append({
                            'landmarks': landmark_list,
                            'preprocessed': pre_processed_landmark_list,
                            'brect': brect,
                            'handedness': hand_label,
                            'gesture_id': hand_sign_id,
                            'confidence': hand_sign_conf,
                            'gesture_text': keypoint_classifier_labels[hand_sign_id]
                        })

                        # Draw visualizations for all hands
                        debug_image = draw_bounding_rect(use_brect, debug_image, brect)
                        debug_image = draw_landmarks(debug_image, landmark_list)

                    except Exception as e:
                        print(f"⚠️ Hand processing error: {e}")
                        continue

                # 🔥 PROCESS COLLECTED HANDS DATA
                if num_hands > 0:
                    # Track fingertip for motion detection (use first hand's index finger)
                    point_history.append(hands_data[0]['landmarks'][8])

                    # 🔥 CONFIDENCE FILTERING: Reject low-confidence predictions
                    MIN_DISPLAY_CONFIDENCE = 75.0  # Require 75% confidence for static gestures
                    MIN_LSTM_CONFIDENCE = 20.0  # LSTM threshold (20% - balanced for real gestures)

                    # 🤖 GET GESTURE MODE FROM SHARED STATE
                    current_gesture_mode = shared_state.get('gesture_mode', 'static')

                    # Check if hand is moving (balanced threshold to avoid random tremors)
                    is_moving, movement_speed = is_hand_moving(point_history, threshold=8)

                    # 🔥 STATE MACHINE LOGIC (MODE-AWARE)
                    gesture_type = ""
                    hand_sign_text = ""
                    final_confidence = 0.0
                    finger_gesture_text = ""  # Point history disabled

                    # 🔥 2-HAND vs 1-HAND LOGIC
                    if num_hands == 1:
                        # ====== SINGLE HAND DETECTED ======
                        hand_data = hands_data[0]
                        static_gesture_text = hand_data['gesture_text']
                        hand_sign_confidence = hand_data['confidence']
                        static_gesture_is_valid = hand_sign_confidence >= MIN_DISPLAY_CONFIDENCE

                        # 🤖 STATIC MODE: Only show static gestures, skip LSTM
                        if current_gesture_mode == 'static':
                            # Show static gesture (only if valid)
                            if static_gesture_is_valid:
                                hand_sign_text = static_gesture_text
                                gesture_type = "static"
                                final_confidence = hand_sign_confidence
                            else:
                                # Don't show "Unknown gesture"
                                hand_sign_text = ""
                                gesture_type = "static"
                                final_confidence = hand_sign_confidence

                            # Add to LSTM buffer for potential mode switch
                            lstm_sequence_buffer.append(hand_data['preprocessed'])

                        # 🤖 DYNAMIC MODE: Always run LSTM, track motion continuously
                        elif current_gesture_mode == 'dynamic':
                            # Add to LSTM sequence buffer
                            lstm_sequence_buffer.append(hand_data['preprocessed'])
                            # STATE 1: IDLE - Waiting for motion
                            if motion_state == "IDLE":
                                if is_moving:
                                    # Motion detected! Start recording
                                    motion_state = "RECORDING"
                                    lstm_sequence_buffer.clear()
                                    motion_start_frame = frame_count
                                    hand_sign_text = "Analyzing motion..."
                                    gesture_type = "recording"
                                    final_confidence = 0.0
                                    print(f"🎬 Motion detected! Starting LSTM recording (speed: {movement_speed:.1f})")
                                else:
                                    # In dynamic mode, show "Waiting for motion..." when idle
                                    hand_sign_text = "Waiting for motion..."
                                    gesture_type = "dynamic"
                                    final_confidence = 0.0

                            # STATE 2: RECORDING - Collecting LSTM sequence
                            elif motion_state == "RECORDING":
                                if is_moving:
                                    # Still moving - keep recording
                                    hand_sign_text = f"Analyzing motion... ({len(lstm_sequence_buffer)} frames)"
                                    gesture_type = "recording"
                                    final_confidence = 0.0
                                else:
                                    # Motion stopped - run LSTM inference NOW
                                    print(f"⏸️ Motion stopped. Buffer: {len(lstm_sequence_buffer)} frames, Min needed: {MIN_MOTION_FRAMES}")
                                    if len(lstm_sequence_buffer) >= MIN_MOTION_FRAMES:
                                        # Valid sequence - run LSTM inference
                                        try:
                                            # Convert buffer to list and pad to match training format
                                            lstm_sequence = list(lstm_sequence_buffer)

                                            # Reshape each frame from (42,) to proper format for LSTM
                                            lstm_input = np.array(lstm_sequence, dtype=np.float32)

                                            # Pad sequence if less than 60 frames
                                            if len(lstm_input) < 60:
                                                padding = np.zeros((60 - len(lstm_input), 42), dtype=np.float32)
                                                lstm_input = np.vstack([lstm_input, padding])

                                            # Run LSTM inference
                                            lstm_id, lstm_result_confidence = lstm_classifier(lstm_input)
                                            lstm_result_gesture = lstm_classifier_labels[lstm_id]

                                            print(f"🤖 LSTM Result: '{lstm_result_gesture}' ({lstm_result_confidence:.1f}% confidence)")
                                        except Exception as e:
                                            print(f"❌ LSTM inference error: {e}")
                                            lstm_result_gesture = ""
                                            lstm_result_confidence = 0.0

                                        # 🔥 TESTING MODE: Only accept "Salam" since it's the only trained gesture
                                        if lstm_result_confidence >= MIN_LSTM_CONFIDENCE and lstm_result_gesture == "Salam":
                                            # LSTM detected a gesture!
                                            motion_state = "SHOWING_RESULT"
                                            result_display_start_time = time.time()
                                            hand_sign_text = lstm_result_gesture
                                            gesture_type = "lstm"
                                            final_confidence = lstm_result_confidence
                                            print(f"✅ LSTM gesture accepted: '{lstm_result_gesture}' ({lstm_result_confidence:.1f}%)")
                                        elif lstm_result_gesture != "Salam":
                                            # Not Salam - reject (other gestures not trained yet)
                                            print(f"⚠️ Non-Salam gesture detected: '{lstm_result_gesture}' - ignoring (not trained yet)")
                                            motion_state = "IDLE"
                                            hand_sign_text = "Waiting for motion..."
                                            gesture_type = "dynamic"
                                            final_confidence = 0.0
                                        else:
                                            # LSTM confidence too low - back to IDLE
                                            print(f"❌ LSTM confidence too low: {lstm_result_confidence:.1f}% < {MIN_LSTM_CONFIDENCE}%")
                                            motion_state = "IDLE"
                                            hand_sign_text = "Waiting for motion..."
                                            gesture_type = "dynamic"
                                            final_confidence = 0.0
                                    else:
                                        # Too short - back to IDLE
                                        print(f"⚠️ Sequence too short: {len(lstm_sequence_buffer)} < {MIN_MOTION_FRAMES}")
                                        motion_state = "IDLE"
                                        hand_sign_text = "Waiting for motion..."
                                        gesture_type = "dynamic"
                                        final_confidence = 0.0

                            # STATE 3: SHOWING_RESULT - Display LSTM result for 2 seconds
                            elif motion_state == "SHOWING_RESULT":
                                elapsed_time = time.time() - result_display_start_time
                                if elapsed_time < RESULT_DISPLAY_DURATION:
                                    # Still showing result
                                    hand_sign_text = lstm_result_gesture
                                    gesture_type = "lstm"
                                    final_confidence = lstm_result_confidence
                                else:
                                    # Display duration finished - back to IDLE
                                    motion_state = "IDLE"
                                    hand_sign_text = "Waiting for motion..."
                                    gesture_type = "dynamic"
                                    final_confidence = 0.0

                        # Update hand_sign_confidence for shared state
                        hand_sign_confidence = final_confidence

                        debug_image = draw_info_text(
                            debug_image,
                            brect,
                            handedness,
                            hand_sign_text,
                            finger_gesture_text,
                        )
                    except Exception as e:
                        print(f"⚠️ Hand processing error: {e}")
                        # Reset state on error
                        point_history.append([0, 0])
                        is_moving = False
                        movement_speed = 0.0
                        gesture_type = ""
                        motion_state = "IDLE"  # Reset state machine on error
            else:
                # 🔥 NO HAND DETECTED - Reset everything (but only once to avoid overhead)
                point_history.append([0, 0])
                is_moving = False
                movement_speed = 0.0
                gesture_type = ""
                hand_sign_text = "No hand detected"
                hand_sign_confidence = 0.0

                # Only reset state if it wasn't already reset (avoid redundant clears)
                if motion_state != "IDLE" or last_detected_gesture != "":
                    motion_state = "IDLE"  # Reset state machine
                    lstm_sequence_buffer.clear()  # Clear LSTM buffer
                    gesture_stability_buffer.clear()  # Clear stability buffer
                    last_detected_gesture = ""  # Reset last detected gesture

            # Calculate cooldown remaining for display
            current_time = time.time()
            cooldown_remaining = max(0, COOLDOWN_SECONDS - (current_time - last_detection_time))

            debug_image = draw_info(debug_image, fps, cooldown_remaining, gesture_type, is_moving, movement_speed)

            # Encode frame to JPEG with lower quality for speed
            encode_param = [int(cv.IMWRITE_JPEG_QUALITY), 80]
            ret, jpeg = cv.imencode('.jpg', debug_image, encode_param)
            if ret:
                frame_bytes = jpeg.tobytes()

                # Update shared state (thread-safe)
                with shared_state['lock']:
                    shared_state['latest_frame'] = frame_bytes

                    # 🔥 NEW: Cooldown logic - only update label if cooldown passed
                    current_time = time.time()
                    current_gesture = f"{hand_sign_text}|{finger_gesture_text}"

                    # Check if we should update the label
                    should_update = False

                    # If it's a different gesture, always update immediately
                    if current_gesture != last_detected_gesture:
                        should_update = True
                        last_detected_gesture = current_gesture
                        last_detection_time = current_time

                    # If same gesture, check if cooldown has passed
                    elif (current_time - last_detection_time) >= COOLDOWN_SECONDS:
                        should_update = True
                        last_detection_time = current_time

                    # 🤖 AI STABILITY CHECK: Only send if gesture is stable
                    is_stable = False
                    stability_percentage = 0

                    if hand_sign_confidence >= MIN_CONFIDENCE and hand_sign_text != "":
                        # Add current gesture to stability buffer
                        gesture_stability_buffer.append(hand_sign_text)

                        # Count how many times this gesture appears in buffer
                        current_gesture_count = sum(1 for g in gesture_stability_buffer
                                                   if g == hand_sign_text)

                        # Calculate stability percentage (0-100%) - with safety check
                        if len(gesture_stability_buffer) > 0:
                            stability_percentage = int((current_gesture_count / len(gesture_stability_buffer)) * 100)
                        else:
                            stability_percentage = 0

                        # Is gesture stable? (appears in 3+ out of 5 frames)
                        is_stable = current_gesture_count >= STABILITY_THRESHOLD

                    # Only update shared state if we should AND gesture is stable AND not unknown/empty
                    # 🔥 FILTER: Don't send "Unknown gesture" or empty strings to frontend
                    is_valid_gesture = (hand_sign_text != "Unknown gesture" and
                                       hand_sign_text != "" and
                                       hand_sign_text != "Recording motion...")

                    # 🤖 BYPASS STABILITY CHECK FOR LSTM GESTURES
                    # LSTM gestures have their own 2-second display logic, so they should be sent immediately
                    is_lstm_gesture = (gesture_type == "lstm")

                    # 🔥 SPECIAL CASE: If no hand detected, clear frontend (but only if state changed)
                    if hand_sign_text == "No hand detected" and last_detected_gesture != "":
                        shared_state['latest_label'] = {
                            'hand_sign': 'No hand detected',
                            'hand_confidence': 0,
                            'finger_gesture': '',
                            'finger_confidence': 0,
                            'lstm_gesture': '',
                            'lstm_confidence': 0,
                            'gesture_type': '',
                            'is_moving': False,
                            'movement_speed': 0,
                            'timestamp': current_time,
                            'is_stable': False,
                            'stability_percentage': 0
                        }
                    elif should_update and (is_lstm_gesture or is_stable) and is_valid_gesture:
                        shared_state['latest_label'] = {
                            'hand_sign': hand_sign_text,
                            'hand_confidence': round(hand_sign_confidence, 2),
                            'finger_gesture': finger_gesture_text,
                            'finger_confidence': round(finger_gesture_confidence, 2),
                            'lstm_gesture': lstm_gesture_text,  # 🔥 NEW: LSTM gesture
                            'lstm_confidence': round(lstm_confidence, 2),  # 🔥 NEW: LSTM confidence
                            'gesture_type': gesture_type,  # 🔥 UPDATED: static, dynamic, or lstm
                            'is_moving': bool(is_moving),  # 🔥 FIXED: Convert numpy bool to Python bool
                            'movement_speed': round(movement_speed, 2),  # 🔥 NEW: movement speed
                            'timestamp': current_time,
                            'is_stable': True,
                            'stability_percentage': stability_percentage
                        }
                    elif hand_sign_confidence >= MIN_CONFIDENCE and not is_stable and is_valid_gesture:
                        # Send unstable detection for UI feedback (show progress)
                        # 🔥 FILTER: Also block unknown gestures from unstable updates
                        shared_state['latest_label'] = {
                            'hand_sign': hand_sign_text,
                            'hand_confidence': round(hand_sign_confidence, 2),
                            'finger_gesture': finger_gesture_text,
                            'finger_confidence': round(finger_gesture_confidence, 2),
                            'lstm_gesture': lstm_gesture_text,  # 🔥 NEW: LSTM gesture
                            'lstm_confidence': round(lstm_confidence, 2),  # 🔥 NEW: LSTM confidence
                            'gesture_type': gesture_type,  # 🔥 UPDATED: static, dynamic, or lstm
                            'is_moving': bool(is_moving),  # 🔥 FIXED: Convert numpy bool to Python bool
                            'movement_speed': round(movement_speed, 2),  # 🔥 NEW: movement speed
                            'timestamp': current_time,
                            'is_stable': False,
                            'stability_percentage': stability_percentage
                        }

            # Very small sleep to prevent 100% CPU but maintain smooth video
            time.sleep(0.001)  # 1ms instead of 10ms

            # Log FPS every 5 seconds
            frame_count += 1
            if time.time() - last_log_time > 5.0:
                actual_fps = frame_count / (time.time() - last_log_time)
                print(f"📊 Processing at {actual_fps:.1f} FPS")
                frame_count = 0
                last_log_time = time.time()

    except Exception as e:
        print(f"❌ Camera thread error: {e}")
    finally:
        if 'cap' in locals():
            cap.release()
        print("🛑 Camera thread stopped")
