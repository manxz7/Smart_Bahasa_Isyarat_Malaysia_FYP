#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Batch extract landmarks from all videos in a folder
"""
import os
import glob
import subprocess

# Path to your J videos
VIDEO_FOLDER = r"C:\Users\hilmanxz\Documents\FYP\training_videos\J"
GESTURE_NAME = "J"

# Find all video files
video_files = glob.glob(os.path.join(VIDEO_FOLDER, "*.mp4"))
video_files.extend(glob.glob(os.path.join(VIDEO_FOLDER, "*.avi")))
video_files.extend(glob.glob(os.path.join(VIDEO_FOLDER, "*.mov")))
video_files.extend(glob.glob(os.path.join(VIDEO_FOLDER, "*.mkv")))

print(f"Found {len(video_files)} videos in {VIDEO_FOLDER}")
print("=" * 60)

# Clear existing data to start fresh
import csv
csv_path = 'model/lstm_classifier/motion_sequences.csv'
print(f"Clearing old data from {csv_path}...")
open(csv_path, 'w').close()
print("✅ Ready for new data\n")

# Process each video
for i, video_path in enumerate(video_files, 1):
    print(f"\n[{i}/{len(video_files)}] Processing: {os.path.basename(video_path)}")
    print("-" * 60)

    # Run extraction script with automatic input
    cmd = f'echo 1 & echo "{video_path}" & echo {GESTURE_NAME} | python extract_landmarks_from_video.py'
    os.system(cmd)

    print(f"✅ Completed {i}/{len(video_files)}")

print("\n" + "=" * 60)
print("🎉 BATCH EXTRACTION COMPLETE!")
print("=" * 60)

# Count total sequences
with open(csv_path, 'r') as f:
    total = len(f.readlines())
print(f"Total sequences extracted: {total}")
print("\nNext step: Open lstm_training.ipynb and run all cells to retrain!")
