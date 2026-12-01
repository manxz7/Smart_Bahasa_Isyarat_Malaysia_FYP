"""
Data Collection Tool for Sign Language Recognition
Allows collecting unlimited gestures for both static and dynamic classifiers

Usage:
    python collect_data.py

Controls:
    - Press 's' to enter/save static gesture mode
    - Press 'd' to enter/save dynamic gesture mode
    - Press 'ESC' to quit
    - Type gesture name when prompted in terminal

Author: FYP Sign Language Translator
"""

import cv2 as cv
import numpy as np
import mediapipe as mp
import csv
import copy
import sys
import io
from collections import deque
from utils import CvFpsCalc

# Fix Windows encoding for emojis
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# ==========================================================
# Configuration
# ==========================================================

# MediaPipe setup
mp_hands = mp.solutions.hands
mp_drawing = mp.solutions.drawing_utils
hands_model = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=2,  # 🔥 ENABLE 2-HAND DETECTION for training
    min_detection_confidence=0.7,
    min_tracking_confidence=0.5,
)

# File paths
KEYPOINT_CSV = 'model/keypoint_classifier/keypoint.csv'
KEYPOINT_LABELS_CSV = 'model/keypoint_classifier/keypoint_classifier_label.csv'
LSTM_CSV = 'model/lstm_classifier/lstm_data.csv'
LSTM_LABELS_CSV = 'model/lstm_classifier/lstm_classifier_label.csv'

# ==========================================================
# Helper Functions
# ==========================================================

def calc_bounding_rect(image, landmarks):
    """Calculate bounding rectangle around hand"""
    image_width, image_height = image.shape[1], image.shape[0]
    landmark_array = np.empty((0, 2), int)

    for landmark in landmarks.landmark:
        x = int(landmark.x * image_width)
        y = int(landmark.y * image_height)
        landmark_point = [np.clip(x, 0, image_width - 1),
                         np.clip(y, 0, image_height - 1)]
        landmark_array = np.append(landmark_array, [landmark_point], axis=0)

    x, y, w, h = cv.boundingRect(landmark_array)
    return [x, y, x + w, y + h]


def calc_landmark_list(image, landmarks):
    """Extract landmark coordinates"""
    image_width, image_height = image.shape[1], image.shape[0]
    landmark_list = []

    for landmark in landmarks.landmark:
        landmark_x = int(landmark.x * image_width)
        landmark_y = int(landmark.y * image_height)
        landmark_list.append([landmark_x, landmark_y])

    return landmark_list


def pre_process_landmark(landmark_list):
    """Normalize landmarks relative to wrist"""
    temp_landmark_list = copy.deepcopy(landmark_list)

    # Convert to relative coordinates (relative to wrist)
    base_x, base_y = temp_landmark_list[0][0], temp_landmark_list[0][1]
    for index, landmark_point in enumerate(temp_landmark_list):
        temp_landmark_list[index][0] = temp_landmark_list[index][0] - base_x
        temp_landmark_list[index][1] = temp_landmark_list[index][1] - base_y

    # Flatten
    temp_landmark_list = list(np.array(temp_landmark_list).flatten())

    # Normalize
    max_value = max(list(map(abs, temp_landmark_list)))
    temp_landmark_list = list(map(lambda n: n / max_value, temp_landmark_list))

    return temp_landmark_list


def pre_process_lstm_sequence(landmark_sequence):
    """
    Normalize a sequence of full hand landmarks for LSTM training

    Args:
        landmark_sequence: List of landmark lists (each with 21 points × [x,y])
                          Shape: [(42,), (42,), ...] for N frames

    Returns:
        Flattened sequence: [frame1_x1, frame1_y1, ..., frameN_x42, frameN_y42]
    """
    if len(landmark_sequence) == 0:
        return []

    # Normalize each frame's landmarks
    normalized_sequence = []
    for landmarks in landmark_sequence:
        # landmarks is already a flattened list of 42 values from pre_process_landmark()
        normalized_sequence.extend(landmarks)

    return normalized_sequence


def load_labels(csv_path):
    """Load existing labels from CSV"""
    try:
        with open(csv_path, encoding='utf-8-sig') as f:
            labels = [row[0] for row in csv.reader(f)]
        return labels
    except FileNotFoundError:
        return []


def save_labels(csv_path, labels):
    """Save labels to CSV"""
    with open(csv_path, 'w', newline='', encoding='utf-8-sig') as f:
        writer = csv.writer(f)
        for label in labels:
            writer.writerow([label])


def get_label_number(gesture_name, labels):
    """Get label number for gesture, add if not exists"""
    if gesture_name in labels:
        return labels.index(gesture_name)
    else:
        # Add new label
        labels.append(gesture_name)
        return len(labels) - 1


def logging_csv(number, landmark_list, csv_path):
    """Save landmark data to CSV"""
    with open(csv_path, 'a', newline="") as f:
        writer = csv.writer(f)
        writer.writerow([number, *landmark_list])


def logging_lstm_csv(number, sequence_data, sequence_length, csv_path):
    """
    Save LSTM sequence data to CSV with metadata

    Format: label, sequence_length, frame1_data..., frameN_data...
    """
    with open(csv_path, 'a', newline="") as f:
        writer = csv.writer(f)
        writer.writerow([number, sequence_length, *sequence_data])


def draw_landmarks(image, landmark_point):
    """Draw hand landmarks"""
    # Connections
    connections = [
        (0, 1), (1, 2), (2, 3), (3, 4),  # Thumb
        (0, 5), (5, 6), (6, 7), (7, 8),  # Index
        (5, 9), (9, 10), (10, 11), (11, 12),  # Middle
        (9, 13), (13, 14), (14, 15), (15, 16),  # Ring
        (13, 17), (17, 18), (18, 19), (19, 20),  # Pinky
        (0, 17)
    ]

    # Draw connections
    for connection in connections:
        cv.line(image, tuple(landmark_point[connection[0]]),
                tuple(landmark_point[connection[1]]), (0, 255, 0), 2)

    # Draw keypoints
    for i, point in enumerate(landmark_point):
        if i == 0:  # Wrist
            cv.circle(image, tuple(point), 8, (255, 0, 0), -1)
        elif i in [4, 8, 12, 16, 20]:  # Fingertips
            cv.circle(image, tuple(point), 8, (0, 0, 255), -1)
        else:
            cv.circle(image, tuple(point), 5, (255, 255, 255), -1)

    return image


def draw_info(image, fps, mode, current_gesture, sample_count, hand_detected=False, recording=False, frame_count=0):
    """Draw information overlay"""
    # Background panel
    cv.rectangle(image, (0, 0), (image.shape[1], 150), (0, 0, 0), -1)

    # FPS
    cv.putText(image, f"FPS: {fps:.1f}", (10, 30),
               cv.FONT_HERSHEY_SIMPLEX, 0.8, (255, 255, 255), 2)

    # Mode
    mode_color = (0, 255, 0) if mode != "READY" else (255, 255, 255)
    mode_text = f"Mode: {mode}"
    if mode == "LSTM" and recording:
        mode_text += f" [RECORDING {frame_count} frames]"
        mode_color = (0, 0, 255)  # Red when recording
    cv.putText(image, mode_text, (10, 60),
               cv.FONT_HERSHEY_SIMPLEX, 0.7, mode_color, 2)

    # Current gesture
    cv.putText(image, f"Gesture: {current_gesture}", (10, 90),
               cv.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)

    # Sample count
    cv.putText(image, f"Samples: {sample_count}", (10, 120),
               cv.FONT_HERSHEY_SIMPLEX, 0.6, (255, 200, 100), 2)

    # Hand detection status
    hand_status = "HAND DETECTED" if hand_detected else "NO HAND"
    hand_color = (0, 255, 0) if hand_detected else (0, 0, 255)
    cv.putText(image, hand_status, (10, 150),
               cv.FONT_HERSHEY_SIMPLEX, 0.6, hand_color, 2)

    # Instructions
    cv.rectangle(image, (0, image.shape[0] - 140), (image.shape[1], image.shape[0]), (0, 0, 0), -1)

    # WARNING - Window must be focused
    cv.putText(image, ">>> CLICK THIS WINDOW FIRST before pressing keys! <<<",
               (10, image.shape[0] - 110), cv.FONT_HERSHEY_SIMPLEX, 0.7, (0, 255, 255), 2)

    cv.putText(image, "Press 'n' = NEW gesture | ESC = Quit",
               (10, image.shape[0] - 80), cv.FONT_HERSHEY_SIMPLEX, 0.6, (255, 255, 255), 1)
    cv.putText(image, "After setup: Enter name in terminal, then choose type",
               (10, image.shape[0] - 50), cv.FONT_HERSHEY_SIMPLEX, 0.6, (200, 200, 200), 1)

    # Mode-specific tips
    if mode == "STATIC":
        cv.putText(image, "STATIC MODE: Just press 's' to save! (Show hand first)",
                   (10, image.shape[0] - 20), cv.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
    elif mode == "LSTM":
        if recording:
            cv.putText(image, "LSTM MODE: Press 'l' AGAIN to STOP recording and save!",
                       (10, image.shape[0] - 20), cv.FONT_HERSHEY_SIMPLEX, 0.6, (0, 0, 255), 2)
        else:
            cv.putText(image, "LSTM MODE: Press 'l' to START recording gesture!",
                       (10, image.shape[0] - 20), cv.FONT_HERSHEY_SIMPLEX, 0.6, (0, 255, 0), 2)
    else:
        cv.putText(image, "Press 'n' to start collecting gestures!",
                   (10, image.shape[0] - 20), cv.FONT_HERSHEY_SIMPLEX, 0.6, (255, 200, 100), 2)

    return image


# ==========================================================
# Main Collection Function
# ==========================================================

def main():
    # Camera setup
    cap_device = 0
    cap_width = 1280  # Increased from 960
    cap_height = 720  # Increased from 540

    cap = cv.VideoCapture(cap_device)
    cap.set(cv.CAP_PROP_FRAME_WIDTH, cap_width)
    cap.set(cv.CAP_PROP_FRAME_HEIGHT, cap_height)

    if not cap.isOpened():
        print("❌ ERROR: Cannot open camera!")
        return

    # Load existing labels
    keypoint_labels = load_labels(KEYPOINT_LABELS_CSV)
    lstm_labels = load_labels(LSTM_LABELS_CSV)

    print("=" * 60)
    print("🎥 Data Collection Tool Started")
    print("=" * 60)
    print(f"📊 Existing Static Gestures ({len(keypoint_labels)}): {keypoint_labels}")
    print(f"📊 Existing LSTM Dynamic Gestures ({len(lstm_labels)}): {lstm_labels}")
    print("=" * 60)

    # State variables
    mode = "READY"
    current_gesture_name = "None"
    sample_count = 0
    cvFpsCalc = CvFpsCalc(buffer_len=10)

    # For LSTM recording
    is_recording = False
    lstm_sequence = []  # Stores full landmark sequences for each frame

    print("\n💡 NEW EASY INSTRUCTIONS:")
    print("   1. Press 'n' = NEW gesture (enter name once)")
    print("   2. Choose type: 's'=static or 'l'=LSTM dynamic")
    print("   3. For STATIC: Just keep pressing 's' to save!")
    print("   4. For LSTM: Press 'l' to START recording, perform gesture, press 'l' AGAIN to STOP and save!")
    print("   5. Press ESC to quit\n")

    print("⚠️  IMPORTANT: Click on the camera window before pressing keys!")
    print("=" * 60 + "\n")

    # Create window and make it resizable
    window_name = 'Sign Language Data Collection'
    cv.namedWindow(window_name, cv.WINDOW_NORMAL)
    cv.resizeWindow(window_name, 1280, 720)

    while True:
        fps = cvFpsCalc.get()
        key = cv.waitKey(10)

        # Read frame
        ret, image = cap.read()
        if not ret:
            break

        image = cv.flip(image, 1)
        debug_image = copy.deepcopy(image)

        # Process with MediaPipe
        image_rgb = cv.cvtColor(image, cv.COLOR_BGR2RGB)
        image_rgb.flags.writeable = False
        results = hands_model.process(image_rgb)
        image_rgb.flags.writeable = True

        # Handle keyboard input
        if key == 27:  # ESC
            print("\n👋 Exiting data collection...")
            break

        elif key == ord('n'):  # NEW gesture - enter name once
            print("\n[DEBUG] 'n' key detected! Starting new gesture setup...")
            print("\n" + "=" * 60)
            print("📝 NEW GESTURE SETUP")
            print("=" * 60)
            gesture_type = input("Gesture type (s=static, l=LSTM dynamic): ").strip().lower()

            if gesture_type == 's':
                mode = "STATIC"
                print(f"\n📋 Existing static gestures: {keypoint_labels}")
                gesture_name = input("👉 Enter gesture name: ").strip()

                if gesture_name:
                    current_gesture_name = gesture_name
                    label_num = get_label_number(gesture_name, keypoint_labels)
                    sample_count = 0
                    print(f"\n✅ STATIC MODE: '{gesture_name}' (Label #{label_num})")
                    print("=" * 60)
                    print("📸 EASY METHOD - Just keep pressing 's'!")
                    print("   1. Show hand in pose")
                    print("   2. Press 's' = Save!")
                    print("   3. Move hand slightly")
                    print("   4. Press 's' again = Save!")
                    print("   5. Repeat until 300-500 samples")
                    print("=" * 60)
                else:
                    print("❌ Invalid gesture name")
                    mode = "READY"

            elif gesture_type == 'l':
                mode = "LSTM"
                is_recording = False
                lstm_sequence = []
                print(f"\n📋 Existing LSTM gestures: {lstm_labels}")
                gesture_name = input("👉 Enter gesture name (BIM gesture): ").strip()

                if gesture_name:
                    current_gesture_name = gesture_name
                    label_num = get_label_number(gesture_name, lstm_labels)
                    sample_count = 0
                    print(f"\n✅ LSTM MODE: '{gesture_name}' (Label #{label_num})")
                    print("=" * 60)
                    print("🎬 PRESS-TWICE METHOD - Variable length recording!")
                    print("   1. Press 'l' = START recording")
                    print("   2. Perform gesture motion (take your time!)")
                    print("   3. Press 'l' again = STOP and save")
                    print("   4. Repeat until 500-1000 samples")
                    print("   Target: 10-60 frames per gesture")
                    print("=" * 60)
                else:
                    print("❌ Invalid gesture name")
                    mode = "READY"
            else:
                print("❌ Invalid type. Use 's' for static or 'l' for LSTM dynamic")
                mode = "READY"

        # Debug: Check if 's' key is pressed
        if key == ord('s'):
            print(f"[DEBUG] 's' pressed - Mode: {mode}, Gesture: {current_gesture_name}, Hand: {results.multi_hand_landmarks is not None}")

        # LSTM recording toggle
        if mode == "LSTM" and key == ord('l'):
            if not is_recording:
                # START recording
                is_recording = True
                lstm_sequence = []
                print(f"\n🔴 RECORDING STARTED for '{current_gesture_name}' - Perform gesture now!")
            else:
                # STOP recording and save
                if len(lstm_sequence) >= 10:  # Minimum 10 frames
                    # Flatten the sequence
                    flattened_sequence = pre_process_lstm_sequence(lstm_sequence)
                    label_num = get_label_number(current_gesture_name, lstm_labels)
                    logging_lstm_csv(label_num, flattened_sequence, len(lstm_sequence), LSTM_CSV)
                    sample_count += 1
                    print(f"   ✅ Saved sample #{sample_count} for '{current_gesture_name}' ({len(lstm_sequence)} frames)")
                    is_recording = False
                    lstm_sequence = []
                else:
                    print(f"   ⚠️  Too short! Need at least 10 frames, got {len(lstm_sequence)}. Recording cancelled.")
                    is_recording = False
                    lstm_sequence = []

        # Check if trying to save without hand detected
        if mode == "STATIC" and key == ord('s') and current_gesture_name != "None":
            if not results.multi_hand_landmarks:
                print("   ⚠️  No hand detected! Show your hand to camera and try again.")

        # Process hand landmarks
        if results.multi_hand_landmarks:
            for hand_landmarks, handedness in zip(results.multi_hand_landmarks, results.multi_handedness):
                # Calculate landmarks
                brect = calc_bounding_rect(debug_image, hand_landmarks)
                landmark_list = calc_landmark_list(debug_image, hand_landmarks)

                # Draw bounding box
                cv.rectangle(debug_image, (brect[0], brect[1]),
                           (brect[2], brect[3]), (0, 255, 0), 2)

                # Draw landmarks
                debug_image = draw_landmarks(debug_image, landmark_list)

                # Save static gesture
                if mode == "STATIC" and key == ord('s'):
                    print(f"[DEBUG] Inside save block - About to save!")
                    pre_processed_landmark_list = pre_process_landmark(landmark_list)
                    label_num = get_label_number(current_gesture_name, keypoint_labels)
                    print(f"[DEBUG] Label num: {label_num}, Gesture: {current_gesture_name}")
                    logging_csv(label_num, pre_processed_landmark_list, KEYPOINT_CSV)
                    sample_count += 1
                    print(f"   ✅ Saved sample #{sample_count} for '{current_gesture_name}'")

                # Record LSTM sequence frames
                if mode == "LSTM" and is_recording:
                    # Normalize landmarks and append to sequence
                    pre_processed_landmarks = pre_process_landmark(landmark_list)
                    lstm_sequence.append(pre_processed_landmarks)

                    # Draw recording indicator - red trail for ALL fingertips
                    fingertip_indices = [4, 8, 12, 16, 20]  # Thumb, Index, Middle, Ring, Pinky
                    for tip_idx in fingertip_indices:
                        cv.circle(debug_image, tuple(landmark_list[tip_idx]), 10, (0, 0, 255), -1)

        # Check if hand is detected
        hand_detected = results.multi_hand_landmarks is not None

        # Draw UI
        debug_image = draw_info(debug_image, fps, mode, current_gesture_name, sample_count,
                               hand_detected, is_recording, len(lstm_sequence))

        # Display
        cv.imshow(window_name, debug_image)

    # Cleanup
    cap.release()
    cv.destroyAllWindows()

    # Save updated labels
    save_labels(KEYPOINT_LABELS_CSV, keypoint_labels)
    save_labels(LSTM_LABELS_CSV, lstm_labels)

    print("\n" + "=" * 60)
    print("✅ Data Collection Complete!")
    print("=" * 60)
    print(f"📊 Static Gestures ({len(keypoint_labels)}): {keypoint_labels}")
    print(f"📊 LSTM Dynamic Gestures ({len(lstm_labels)}): {lstm_labels}")
    print("=" * 60)
    print("\n📝 Next steps:")
    print("   1. Open and run keypoint_classification.ipynb to train static gestures")
    print("   2. Open and run lstm_training.ipynb to train LSTM dynamic gestures")
    print("   3. Update NUM_CLASSES in notebooks to match your gesture count")
    print("=" * 60)


if __name__ == '__main__':
    main()
