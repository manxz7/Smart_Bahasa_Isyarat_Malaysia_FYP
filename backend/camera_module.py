import cv2 as cv
import numpy as np
import mediapipe as mp
import csv, copy, time
from collections import Counter, deque
from utils import CvFpsCalc
from model.keypoint_classifier.keypoint_classifier import KeyPointClassifier
from model.point_history_classifier.point_history_classifier import PointHistoryClassifier

# ==========================================================
# Preload Models & Mediapipe (so camera starts faster)
# ==========================================================

mp_hands = mp.solutions.hands
hands_model = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=0.7,
    min_tracking_confidence=0.5,
)

keypoint_classifier = KeyPointClassifier()
point_history_classifier = PointHistoryClassifier()

with open('model/keypoint_classifier/keypoint_classifier_label.csv', encoding='utf-8-sig') as f:
    keypoint_classifier_labels = [row[0] for row in csv.reader(f)]

with open('model/point_history_classifier/point_history_classifier_label.csv', encoding='utf-8-sig') as f:
    point_history_classifier_labels = [row[0] for row in csv.reader(f)]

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


def draw_bounding_rect(use_brect, image, brect):
    if use_brect:
        cv.rectangle(image, (brect[0], brect[1]), (brect[2], brect[3]), (0, 255, 0), 2)
    return image


def draw_landmarks(image, landmark_point):
    for (x, y) in landmark_point:
        cv.circle(image, (x, y), 5, (255, 0, 0), -1)
    return image


def draw_info_text(image, brect, handedness, hand_sign_text, finger_gesture_text):
    cv.putText(image, f'Hand: {handedness.classification[0].label}', (brect[0], brect[1] - 50),
               cv.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1, cv.LINE_AA)
    cv.putText(image, f'Sign: {hand_sign_text}', (brect[0], brect[1] - 30),
               cv.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2, cv.LINE_AA)
    cv.putText(image, f'Gesture: {finger_gesture_text}', (brect[0], brect[1] - 10),
               cv.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 1, cv.LINE_AA)
    return image


def draw_info(image, fps, cooldown_remaining=0):
    cv.putText(image, f"FPS: {fps:.1f}", (10, 30), cv.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)

    # Show cooldown indicator if active
    if cooldown_remaining > 0:
        cooldown_text = f"Cooldown: {cooldown_remaining:.1f}s"
        cv.putText(image, cooldown_text, (10, 60), cv.FONT_HERSHEY_SIMPLEX, 0.6, (0, 165, 255), 2)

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
                if hand_sign_id == 2:
                    point_history.append(landmark_list[8])
                else:
                    point_history.append([0, 0])

                finger_gesture_id = 0
                if len(pre_processed_point_history_list) == history_length * 2:
                    finger_gesture_id = point_history_classifier(pre_processed_point_history_list)

                finger_gesture_history.append(finger_gesture_id)
                most_common_fg_id = Counter(finger_gesture_history).most_common()

                debug_image = draw_bounding_rect(use_brect, debug_image, brect)
                debug_image = draw_landmarks(debug_image, landmark_list)
                debug_image = draw_info_text(
                    debug_image,
                    brect,
                    handedness,
                    keypoint_classifier_labels[hand_sign_id],
                    point_history_classifier_labels[most_common_fg_id[0][0]],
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

        cvFpsCalc = CvFpsCalc(buffer_len=10)
        history_length = 16
        point_history = deque(maxlen=history_length)
        finger_gesture_history = deque(maxlen=history_length)

        # 🔥 AI STABILITY DETECTION SYSTEM
        gesture_stability_buffer = deque(maxlen=5)  # Track last 5 frames for stability
        MIN_CONFIDENCE = 75.0  # Minimum confidence to consider gesture
        STABILITY_THRESHOLD = 3  # Gesture must appear in 3 out of 5 frames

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
            debug_image = copy.deepcopy(image)
            image = cv.cvtColor(image, cv.COLOR_BGR2RGB)
            image.flags.writeable = False
            results = hands_model.process(image)
            image.flags.writeable = True

            hand_sign_text = "No hand detected"
            finger_gesture_text = ""
            hand_sign_confidence = 0.0
            finger_gesture_confidence = 0.0

            if results.multi_hand_landmarks:
                for hand_landmarks, handedness in zip(results.multi_hand_landmarks, results.multi_handedness):
                    brect = calc_bounding_rect(debug_image, hand_landmarks)
                    landmark_list = calc_landmark_list(debug_image, hand_landmarks)
                    pre_processed_landmark_list = pre_process_landmark(landmark_list)
                    pre_processed_point_history_list = pre_process_point_history(debug_image, point_history)

                    hand_sign_id, hand_sign_confidence = keypoint_classifier(pre_processed_landmark_list)
                    if hand_sign_id == 2:
                        point_history.append(landmark_list[8])
                    else:
                        point_history.append([0, 0])

                    finger_gesture_id = 0
                    finger_gesture_confidence = 0.0
                    if len(pre_processed_point_history_list) == history_length * 2:
                        finger_gesture_id, finger_gesture_confidence = point_history_classifier(pre_processed_point_history_list)

                    finger_gesture_history.append(finger_gesture_id)
                    most_common_fg_id = Counter(finger_gesture_history).most_common()

                    debug_image = draw_bounding_rect(use_brect, debug_image, brect)
                    debug_image = draw_landmarks(debug_image, landmark_list)

                    hand_sign_text = keypoint_classifier_labels[hand_sign_id]
                    finger_gesture_text = point_history_classifier_labels[most_common_fg_id[0][0]]

                    debug_image = draw_info_text(
                        debug_image,
                        brect,
                        handedness,
                        hand_sign_text,
                        finger_gesture_text,
                    )
            else:
                point_history.append([0, 0])

            # Calculate cooldown remaining for display
            current_time = time.time()
            cooldown_remaining = max(0, COOLDOWN_SECONDS - (current_time - last_detection_time))

            debug_image = draw_info(debug_image, fps, cooldown_remaining)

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

                    if hand_sign_confidence >= MIN_CONFIDENCE:
                        # Add current gesture to stability buffer
                        gesture_stability_buffer.append(hand_sign_text)

                        # Count how many times this gesture appears in buffer
                        current_gesture_count = sum(1 for g in gesture_stability_buffer
                                                   if g == hand_sign_text)

                        # Calculate stability percentage (0-100%)
                        stability_percentage = int((current_gesture_count / len(gesture_stability_buffer)) * 100)

                        # Is gesture stable? (appears in 3+ out of 5 frames)
                        is_stable = current_gesture_count >= STABILITY_THRESHOLD

                    # Only update shared state if we should AND gesture is stable
                    if should_update and is_stable:
                        shared_state['latest_label'] = {
                            'hand_sign': hand_sign_text,
                            'hand_confidence': round(hand_sign_confidence, 2),
                            'finger_gesture': finger_gesture_text,
                            'finger_confidence': round(finger_gesture_confidence, 2),
                            'timestamp': current_time,
                            'is_stable': True,
                            'stability_percentage': stability_percentage
                        }
                    elif hand_sign_confidence >= MIN_CONFIDENCE and not is_stable:
                        # Send unstable detection for UI feedback (show progress)
                        shared_state['latest_label'] = {
                            'hand_sign': hand_sign_text,
                            'hand_confidence': round(hand_sign_confidence, 2),
                            'finger_gesture': finger_gesture_text,
                            'finger_confidence': round(finger_gesture_confidence, 2),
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
