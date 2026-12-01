import sys
import os
sys.path.insert(0, os.path.dirname(__file__))

# Import the extraction function directly
from extract_landmarks_from_video import extract_from_video
import glob

VIDEO_FOLDER = r"C:\Users\hilmanxz\Documents\FYP\training_videos\J"
GESTURE_NAME = "J"

# Find all videos
videos = []
for ext in ['*.mp4', '*.avi', '*.mov', '*.mkv']:
    videos.extend(glob.glob(os.path.join(VIDEO_FOLDER, ext)))

print(f"Found {len(videos)} J videos")
print("=" * 60)

# Clear old data
csv_path = 'model/lstm_classifier/motion_sequences.csv'
open(csv_path, 'w').close()
print("Cleared old training data\n")

# Process each video
total_sequences = 0
for i, video_path in enumerate(videos, 1):
    print(f"\n[{i}/{len(videos)}] {os.path.basename(video_path)}")
    try:
        sequences = extract_from_video(video_path, GESTURE_NAME)
        total_sequences += sequences
        print(f"  -> Extracted {sequences} sequences")
    except Exception as e:
        print(f"  -> Error: {e}")

print("\n" + "=" * 60)
print(f"DONE! Total sequences: {total_sequences}")
print("Next: Open lstm_training.ipynb and Restart Kernel & Run All")
