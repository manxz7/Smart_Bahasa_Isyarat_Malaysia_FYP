#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Extract hand landmarks from interpreter videos for LSTM training
Processes videos and saves landmark sequences to CSV
"""
import sys
import io

# Fix encoding for Windows console
if sys.platform == 'win32' and hasattr(sys.stdout, 'buffer'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except (AttributeError, io.UnsupportedOperation):
        pass

import cv2
import mediapipe as mp
import csv
import os
import numpy as np
from pathlib import Path

# Initialize MediaPipe Hands
mp_hands = mp.solutions.hands
hands = mp_hands.Hands(
    static_image_mode=False,
    max_num_hands=1,
    min_detection_confidence=0.5,
    min_tracking_confidence=0.5
)

def calc_landmark_list(image, landmarks):
    """Extract landmark coordinates"""
    image_width, image_height = image.shape[1], image.shape[0]

    landmark_point = []
    for landmark in landmarks.landmark:
        landmark_x = min(int(landmark.x * image_width), image_width - 1)
        landmark_y = min(int(landmark.y * image_height), image_height - 1)
        landmark_point.append([landmark_x, landmark_y])

    return landmark_point

def pre_process_landmark(landmark_list):
    """Normalize landmarks relative to wrist (same as static gestures)"""
    temp_landmark_list = [[lm[0], lm[1]] for lm in landmark_list]

    # Convert to relative coordinates (relative to wrist)
    base_x, base_y = temp_landmark_list[0][0], temp_landmark_list[0][1]
    for index, landmark_point in enumerate(temp_landmark_list):
        temp_landmark_list[index][0] = temp_landmark_list[index][0] - base_x
        temp_landmark_list[index][1] = temp_landmark_list[index][1] - base_y

    # Flatten and normalize
    temp_landmark_list = [coord for point in temp_landmark_list for coord in point]
    max_value = max(list(map(abs, temp_landmark_list)))

    if max_value != 0:
        temp_landmark_list = [n / max_value for n in temp_landmark_list]

    return temp_landmark_list

def extract_landmarks_from_video(video_path, gesture_name, output_csv):
    """
    Extract hand landmarks from video file

    Args:
        video_path: Path to video file
        gesture_name: Name of the gesture (e.g., "J", "Z", "Hello")
        output_csv: Path to output CSV file
    """
    print(f"\n{'='*60}")
    print(f"Processing video: {video_path}")
    print(f"Gesture: {gesture_name}")
    print(f"{'='*60}")

    # Open video
    cap = cv2.VideoCapture(video_path)
    if not cap.isOpened():
        print(f"❌ Failed to open video: {video_path}")
        return

    total_frames = int(cap.get(cv2.CAP_PROP_FRAME_COUNT))
    fps = int(cap.get(cv2.CAP_PROP_FPS))

    print(f"📊 Video info:")
    print(f"   Total frames: {total_frames}")
    print(f"   FPS: {fps}")
    print(f"   Duration: {total_frames/fps:.2f} seconds")

    # Storage for sequences
    sequences = []
    current_sequence = []

    frame_count = 0
    hand_detected_count = 0

    while cap.isOpened():
        ret, frame = cap.read()
        if not ret:
            break

        frame_count += 1

        # Show progress every 30 frames
        if frame_count % 30 == 0:
            print(f"   Processing frame {frame_count}/{total_frames}...", end='\r')

        # Convert to RGB for MediaPipe
        image_rgb = cv2.cvtColor(frame, cv2.COLOR_BGR2RGB)
        results = hands.process(image_rgb)

        if results.multi_hand_landmarks:
            hand_detected_count += 1

            for hand_landmarks in results.multi_hand_landmarks:
                # Extract and normalize landmarks
                landmark_list = calc_landmark_list(frame, hand_landmarks)
                pre_processed = pre_process_landmark(landmark_list)

                # Add to current sequence
                current_sequence.append(pre_processed)
        else:
            # No hand detected - if we have a sequence, save it
            if len(current_sequence) > 0:
                sequences.append(current_sequence.copy())
                current_sequence = []

    # Save final sequence if exists
    if len(current_sequence) > 0:
        sequences.append(current_sequence)

    cap.release()

    print(f"\n✅ Processing complete!")
    print(f"   Frames processed: {frame_count}")
    print(f"   Frames with hand: {hand_detected_count} ({hand_detected_count/frame_count*100:.1f}%)")
    print(f"   Sequences found: {len(sequences)}")

    # Save sequences to CSV
    if len(sequences) > 0:
        save_sequences_to_csv(sequences, gesture_name, output_csv)
    else:
        print("⚠️ No sequences found in video!")

def save_sequences_to_csv(sequences, gesture_name, output_csv):
    """
    Save landmark sequences to CSV file

    Format: gesture_name, sequence_length, [landmarks for each frame]
    """
    print(f"\n💾 Saving sequences to {output_csv}...")

    # Check if file exists to append or create new
    file_exists = os.path.exists(output_csv)

    with open(output_csv, 'a' if file_exists else 'w', newline='', encoding='utf-8') as f:
        writer = csv.writer(f)

        sequences_saved = 0
        for seq in sequences:
            # Only save sequences with reasonable length (10-120 frames = 0.3-4 seconds)
            if 10 <= len(seq) <= 120:
                # Format: gesture_name, sequence_length, frame1_landmarks, frame2_landmarks, ...
                row = [gesture_name, len(seq)]
                for frame_landmarks in seq:
                    row.extend(frame_landmarks)

                writer.writerow(row)
                sequences_saved += 1

        print(f"✅ Saved {sequences_saved} sequences for '{gesture_name}'")
        print(f"   (Filtered out {len(sequences) - sequences_saved} sequences with invalid length)")

def process_video_folder(folder_path, output_csv):
    """
    Process all videos in a folder
    Assumes folder structure: videos/GestureName/video1.mp4, video2.mp4, ...
    Or: videos/gesture_name_1.mp4, gesture_name_2.mp4, ...
    """
    folder = Path(folder_path)

    if not folder.exists():
        print(f"❌ Folder not found: {folder_path}")
        return

    # Find all video files
    video_extensions = ['.mp4', '.avi', '.mov', '.mkv', '.MP4', '.AVI', '.MOV']
    video_files = []
    for ext in video_extensions:
        video_files.extend(folder.glob(f'**/*{ext}'))

    if not video_files:
        print(f"❌ No video files found in {folder_path}")
        return

    print(f"\n🎬 Found {len(video_files)} video files")
    print(f"Output: {output_csv}")

    for video_path in sorted(video_files):
        # Try to extract gesture name from filename or folder name
        # Example: "J_sign.mp4" -> "J"
        # Example: "videos/J/recording1.mp4" -> "J"

        if video_path.parent.name != folder.name:
            # Gesture name from folder (videos/J/video1.mp4)
            gesture_name = video_path.parent.name
        else:
            # Gesture name from filename (videos/J_sign.mp4)
            gesture_name = video_path.stem.split('_')[0]

        print(f"\n📹 Gesture: {gesture_name}")
        print(f"   File: {video_path.name}")

        # Ask user to confirm gesture name
        user_input = input(f"   Confirm gesture name '{gesture_name}'? (Enter to confirm, or type new name): ").strip()
        if user_input:
            gesture_name = user_input

        extract_landmarks_from_video(str(video_path), gesture_name, output_csv)

def main():
    """Main function with interactive menu"""
    print("="*60)
    print("🎬 LSTM Training Data Extractor")
    print("="*60)
    print("\nThis tool extracts hand landmarks from interpreter videos")
    print("for LSTM dynamic gesture training.\n")

    print("Options:")
    print("1. Process single video file")
    print("2. Process all videos in folder")
    print("3. Exit")

    choice = input("\nEnter choice (1-3): ").strip()

    output_csv = 'model/lstm_classifier/motion_sequences.csv'

    if choice == '1':
        video_path = input("\nEnter video path: ").strip().strip('"')
        gesture_name = input("Enter gesture name (e.g., J, Z, Hello): ").strip()

        if os.path.exists(video_path) and gesture_name:
            extract_landmarks_from_video(video_path, gesture_name, output_csv)
        else:
            print("❌ Invalid input!")

    elif choice == '2':
        folder_path = input("\nEnter folder path containing videos: ").strip().strip('"')

        if os.path.exists(folder_path):
            process_video_folder(folder_path, output_csv)
        else:
            print("❌ Folder not found!")

    elif choice == '3':
        print("👋 Goodbye!")
        return

    else:
        print("❌ Invalid choice!")

if __name__ == '__main__':
    main()
