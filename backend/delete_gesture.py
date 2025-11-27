"""
Delete Gesture Tool
Removes a specific gesture from the dataset

Usage:
    python delete_gesture.py
"""

import pandas as pd
import sys
import io
import os

# Fix Windows encoding
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

KEYPOINT_CSV = 'model/keypoint_classifier/keypoint.csv'
KEYPOINT_LABELS_CSV = 'model/keypoint_classifier/keypoint_classifier_label.csv'
POINT_HISTORY_CSV = 'model/point_history_classifier/point_history.csv'
POINT_HISTORY_LABELS_CSV = 'model/point_history_classifier/point_history_classifier_label.csv'

def load_labels(csv_path):
    """Load labels from CSV"""
    if not os.path.exists(csv_path):
        return []

    try:
        with open(csv_path, encoding='utf-8-sig') as f:
            import csv
            reader = csv.reader(f)
            labels = [row[0] for row in reader if row]
        return labels
    except Exception as e:
        print(f"⚠️  Error reading {csv_path}: {e}")
        return []

def save_labels(csv_path, labels):
    """Save labels to CSV"""
    try:
        with open(csv_path, 'w', newline='', encoding='utf-8') as f:
            import csv
            writer = csv.writer(f)
            for label in labels:
                writer.writerow([label])
        print(f"✅ Labels saved to {csv_path}")
    except Exception as e:
        print(f"❌ Error saving {csv_path}: {e}")

def delete_gesture_from_dataset(csv_path, label_num):
    """Delete all samples of a specific gesture"""
    if not os.path.exists(csv_path):
        print(f"⚠️  File not found: {csv_path}")
        return 0

    # Load data
    df = pd.read_csv(csv_path, header=None)

    # Count samples before deletion
    before_count = len(df[df[0] == label_num])

    # Remove rows with this label
    df = df[df[0] != label_num]

    # Save back
    df.to_csv(csv_path, index=False, header=False)

    return before_count

def reassign_label_numbers(csv_path, old_to_new_mapping):
    """Reassign label numbers after deletion"""
    if not os.path.exists(csv_path):
        return

    df = pd.read_csv(csv_path, header=None)

    # Replace label numbers
    df[0] = df[0].replace(old_to_new_mapping)

    # Save back
    df.to_csv(csv_path, index=False, header=False)

def main():
    print("=" * 70)
    print("🗑️  DELETE GESTURE TOOL")
    print("=" * 70)

    # Load labels
    keypoint_labels = load_labels(KEYPOINT_LABELS_CSV)
    point_history_labels = load_labels(POINT_HISTORY_LABELS_CSV)

    if not keypoint_labels and not point_history_labels:
        print("\n❌ No gestures found in dataset!")
        return

    # Show available gestures
    print("\n📋 STATIC GESTURES:")
    if keypoint_labels:
        for i, label in enumerate(keypoint_labels):
            print(f"   {i}. {label}")
    else:
        print("   (none)")

    print("\n📋 DYNAMIC GESTURES:")
    if point_history_labels:
        for i, label in enumerate(point_history_labels):
            print(f"   {i}. {label}")
    else:
        print("   (none)")

    print("\n" + "=" * 70)

    # Ask which type
    gesture_type = input("Delete from (s=static, d=dynamic): ").strip().lower()

    if gesture_type == 's':
        if not keypoint_labels:
            print("❌ No static gestures to delete!")
            return

        print("\n📋 Static Gestures:")
        for i, label in enumerate(keypoint_labels):
            print(f"   {i}. {label}")

        try:
            label_num = int(input("\nEnter gesture number to delete: ").strip())

            if label_num < 0 or label_num >= len(keypoint_labels):
                print("❌ Invalid gesture number!")
                return

            gesture_name = keypoint_labels[label_num]

            # Confirm
            confirm = input(f"\n⚠️  Delete '{gesture_name}' and all its samples? (yes/no): ").strip().lower()

            if confirm != 'yes':
                print("❌ Cancelled!")
                return

            print(f"\n🗑️  Deleting '{gesture_name}'...")

            # Delete from dataset
            deleted_count = delete_gesture_from_dataset(KEYPOINT_CSV, label_num)

            if deleted_count > 0:
                print(f"   ✅ Deleted {deleted_count} samples from dataset")

            # Remove from labels
            keypoint_labels.pop(label_num)

            # Reassign label numbers in dataset (shift down)
            if label_num < len(keypoint_labels):
                mapping = {i: i-1 for i in range(label_num + 1, len(keypoint_labels) + 1)}
                reassign_label_numbers(KEYPOINT_CSV, mapping)
                print(f"   ✅ Reassigned label numbers")

            # Save updated labels
            save_labels(KEYPOINT_LABELS_CSV, keypoint_labels)

            print(f"\n✅ Successfully deleted '{gesture_name}'!")
            print(f"📊 Remaining static gestures: {keypoint_labels}")

        except ValueError:
            print("❌ Invalid input!")
            return

    elif gesture_type == 'd':
        if not point_history_labels:
            print("❌ No dynamic gestures to delete!")
            return

        print("\n📋 Dynamic Gestures:")
        for i, label in enumerate(point_history_labels):
            print(f"   {i}. {label}")

        try:
            label_num = int(input("\nEnter gesture number to delete: ").strip())

            if label_num < 0 or label_num >= len(point_history_labels):
                print("❌ Invalid gesture number!")
                return

            gesture_name = point_history_labels[label_num]

            # Confirm
            confirm = input(f"\n⚠️  Delete '{gesture_name}' and all its samples? (yes/no): ").strip().lower()

            if confirm != 'yes':
                print("❌ Cancelled!")
                return

            print(f"\n🗑️  Deleting '{gesture_name}'...")

            # Delete from dataset
            deleted_count = delete_gesture_from_dataset(POINT_HISTORY_CSV, label_num)

            if deleted_count > 0:
                print(f"   ✅ Deleted {deleted_count} samples from dataset")

            # Remove from labels
            point_history_labels.pop(label_num)

            # Reassign label numbers in dataset (shift down)
            if label_num < len(point_history_labels):
                mapping = {i: i-1 for i in range(label_num + 1, len(point_history_labels) + 1)}
                reassign_label_numbers(POINT_HISTORY_CSV, mapping)
                print(f"   ✅ Reassigned label numbers")

            # Save updated labels
            save_labels(POINT_HISTORY_LABELS_CSV, point_history_labels)

            print(f"\n✅ Successfully deleted '{gesture_name}'!")
            print(f"📊 Remaining dynamic gestures: {point_history_labels}")

        except ValueError:
            print("❌ Invalid input!")
            return

    else:
        print("❌ Invalid choice!")
        return

    print("\n" + "=" * 70)
    print("💡 IMPORTANT: After deleting gestures, you MUST retrain your model!")
    print("   1. Update NUM_CLASSES in your training notebook")
    print("   2. Click 'Restart & Run All'")
    print("=" * 70)

if __name__ == '__main__':
    main()
