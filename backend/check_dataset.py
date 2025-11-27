"""
Dataset Statistics Viewer
Shows all collected gestures and sample counts

Usage:
    python check_dataset.py
"""

import csv
import pandas as pd
from pathlib import Path
import sys
import io

# Fix Windows encoding issues
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

# File paths
KEYPOINT_CSV = 'model/keypoint_classifier/keypoint.csv'
KEYPOINT_LABELS_CSV = 'model/keypoint_classifier/keypoint_classifier_label.csv'
POINT_HISTORY_CSV = 'model/point_history_classifier/point_history.csv'
POINT_HISTORY_LABELS_CSV = 'model/point_history_classifier/point_history_classifier_label.csv'

def load_labels(csv_path):
    """Load labels from CSV"""
    try:
        with open(csv_path, encoding='utf-8-sig') as f:
            labels = [row[0] for row in csv.reader(f)]
        return labels
    except FileNotFoundError:
        return []

def check_static_gestures():
    """Check static gesture dataset"""
    print("=" * 70)
    print("📊 STATIC GESTURES (Keypoint Classifier)")
    print("=" * 70)

    # Load labels
    labels = load_labels(KEYPOINT_LABELS_CSV)

    if not labels:
        print("❌ No labels found in keypoint_classifier_label.csv")
        return 0

    print(f"\n✅ Total Gestures: {len(labels)}")
    print(f"📝 Gesture Names: {labels}\n")

    # Load data
    try:
        df = pd.read_csv(KEYPOINT_CSV, header=None)

        # Count samples per gesture
        print("📈 Sample Distribution:")
        print("-" * 70)
        print(f"{'Label':<8} {'Gesture Name':<20} {'Samples':<10} {'Status'}")
        print("-" * 70)

        total_samples = 0
        for label_num in range(len(labels)):
            count = len(df[df[0] == label_num])
            total_samples += count

            # Status indicator
            if count >= 500:
                status = "✅ Excellent"
            elif count >= 300:
                status = "✅ Good"
            elif count >= 100:
                status = "⚠️  Minimum"
            else:
                status = "❌ Too Few"

            print(f"{label_num:<8} {labels[label_num]:<20} {count:<10} {status}")

        print("-" * 70)
        print(f"{'TOTAL':<8} {'':<20} {total_samples:<10}")
        print("-" * 70)

        # Recommendations
        print("\n💡 Recommendations:")
        avg_samples = total_samples / len(labels) if len(labels) > 0 else 0
        print(f"   • Average samples per gesture: {avg_samples:.0f}")

        if avg_samples < 100:
            print("   ⚠️  WARNING: Very low sample count! Collect at least 100 per gesture")
        elif avg_samples < 300:
            print("   ⚠️  Consider collecting more samples (target: 300-500 per gesture)")
        elif avg_samples < 500:
            print("   ✅ Good sample count! Can improve by collecting up to 500 per gesture")
        else:
            print("   ✅ Excellent sample count! Ready for training")

        # Check for imbalance
        sample_counts = [len(df[df[0] == i]) for i in range(len(labels))]
        max_count = max(sample_counts) if sample_counts else 0
        min_count = min(sample_counts) if sample_counts else 0

        if max_count > 0 and min_count > 0:
            imbalance_ratio = max_count / min_count
            if imbalance_ratio > 3:
                print(f"   ⚠️  WARNING: Imbalanced dataset! Max/Min ratio: {imbalance_ratio:.1f}x")
                print(f"      Consider collecting more samples for gestures with <{max_count//2} samples")

        print(f"\n📁 Dataset file: {KEYPOINT_CSV}")
        print(f"📄 Labels file: {KEYPOINT_LABELS_CSV}")

        return len(labels)

    except FileNotFoundError:
        print(f"❌ No data found in {KEYPOINT_CSV}")
        print("   Run collect_data.py to start collecting samples")
        return len(labels)
    except Exception as e:
        print(f"❌ Error reading data: {e}")
        return len(labels)

def check_dynamic_gestures():
    """Check dynamic gesture dataset"""
    print("\n" + "=" * 70)
    print("🎬 DYNAMIC GESTURES (Point History Classifier)")
    print("=" * 70)

    # Load labels
    labels = load_labels(POINT_HISTORY_LABELS_CSV)

    if not labels:
        print("❌ No labels found in point_history_classifier_label.csv")
        return 0

    print(f"\n✅ Total Gestures: {len(labels)}")
    print(f"📝 Gesture Names: {labels}\n")

    # Load data
    try:
        df = pd.read_csv(POINT_HISTORY_CSV, header=None)

        # Count samples per gesture
        print("📈 Sample Distribution:")
        print("-" * 70)
        print(f"{'Label':<8} {'Gesture Name':<20} {'Samples':<10} {'Status'}")
        print("-" * 70)

        total_samples = 0
        for label_num in range(len(labels)):
            count = len(df[df[0] == label_num])
            total_samples += count

            # Status indicator
            if count >= 300:
                status = "✅ Excellent"
            elif count >= 200:
                status = "✅ Good"
            elif count >= 100:
                status = "⚠️  Minimum"
            else:
                status = "❌ Too Few"

            print(f"{label_num:<8} {labels[label_num]:<20} {count:<10} {status}")

        print("-" * 70)
        print(f"{'TOTAL':<8} {'':<20} {total_samples:<10}")
        print("-" * 70)

        # Recommendations
        print("\n💡 Recommendations:")
        avg_samples = total_samples / len(labels) if len(labels) > 0 else 0
        print(f"   • Average samples per gesture: {avg_samples:.0f}")

        if avg_samples < 100:
            print("   ⚠️  WARNING: Very low sample count! Collect at least 100 per gesture")
        elif avg_samples < 200:
            print("   ⚠️  Consider collecting more samples (target: 200-300 per gesture)")
        elif avg_samples < 300:
            print("   ✅ Good sample count! Can improve by collecting up to 300 per gesture")
        else:
            print("   ✅ Excellent sample count! Ready for training")

        # Check for imbalance
        sample_counts = [len(df[df[0] == i]) for i in range(len(labels))]
        max_count = max(sample_counts) if sample_counts else 0
        min_count = min(sample_counts) if sample_counts else 0

        if max_count > 0 and min_count > 0:
            imbalance_ratio = max_count / min_count
            if imbalance_ratio > 3:
                print(f"   ⚠️  WARNING: Imbalanced dataset! Max/Min ratio: {imbalance_ratio:.1f}x")
                print(f"      Consider collecting more samples for gestures with <{max_count//2} samples")

        print(f"\n📁 Dataset file: {POINT_HISTORY_CSV}")
        print(f"📄 Labels file: {POINT_HISTORY_LABELS_CSV}")

        return len(labels)

    except FileNotFoundError:
        print(f"❌ No data found in {POINT_HISTORY_CSV}")
        print("   Run collect_data.py to start collecting samples")
        return len(labels)
    except Exception as e:
        print(f"❌ Error reading data: {e}")
        return len(labels)

def main():
    """Main function"""
    print("\n" + "=" * 70)
    print("🔍 SIGN LANGUAGE DATASET STATISTICS")
    print("=" * 70)

    # Check both datasets
    static_count = check_static_gestures()
    dynamic_count = check_dynamic_gestures()

    # Summary
    print("\n" + "=" * 70)
    print("📊 SUMMARY")
    print("=" * 70)
    print(f"✅ Total Static Gestures:  {static_count}")
    print(f"✅ Total Dynamic Gestures: {dynamic_count}")
    print(f"✅ Total All Gestures:     {static_count + dynamic_count}")

    # Training reminder
    print("\n💡 When training in Jupyter notebooks, remember to update:")
    print(f"   • keypoint_classification.ipynb: NUM_CLASSES = {static_count}")
    print(f"   • point_history_classification.ipynb: NUM_CLASSES = {dynamic_count}")
    print("=" * 70)
    print()

if __name__ == '__main__':
    main()
