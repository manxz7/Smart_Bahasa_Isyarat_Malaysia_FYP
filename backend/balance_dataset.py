"""
Dataset Balancer
Balances dataset by either removing excess samples or showing what needs collection

Usage:
    python balance_dataset.py --check     # Show what needs to be done
    python balance_dataset.py --balance   # Balance by reducing to smallest class
"""

import pandas as pd
import sys
import io

# Fix Windows encoding
if sys.platform == 'win32':
    sys.stdout = io.TextIOWrapper(sys.stdout.buffer, encoding='utf-8')

KEYPOINT_CSV = 'model/keypoint_classifier/keypoint.csv'
KEYPOINT_LABELS_CSV = 'model/keypoint_classifier/keypoint_classifier_label.csv'

def load_labels(csv_path):
    """Load labels from CSV"""
    try:
        with open(csv_path, encoding='utf-8-sig') as f:
            import csv
            labels = [row[0] for row in csv.reader(f)]
        return labels
    except FileNotFoundError:
        return []

def check_balance():
    """Check dataset balance and show recommendations"""
    labels = load_labels(KEYPOINT_LABELS_CSV)
    df = pd.read_csv(KEYPOINT_CSV, header=None)

    print("=" * 70)
    print("📊 DATASET BALANCE ANALYSIS")
    print("=" * 70)

    # Count samples per class
    sample_counts = {}
    for i in range(len(labels)):
        count = len(df[df[0] == i])
        sample_counts[i] = count

    min_count = min(sample_counts.values())
    max_count = max(sample_counts.values())
    avg_count = sum(sample_counts.values()) / len(sample_counts)
    target_count = int(avg_count)

    print(f"\n📈 Current Status:")
    print(f"   • Minimum samples: {min_count}")
    print(f"   • Maximum samples: {max_count}")
    print(f"   • Average samples: {avg_count:.0f}")

    if min_count > 0:
        print(f"   • Imbalance ratio: {max_count/min_count:.1f}x\n")
    else:
        print(f"   • ⚠️  WARNING: Some gestures have 0 samples!\n")

    print("🎯 Recommendations:")
    print("-" * 70)
    print(f"{'Gesture':<20} {'Current':<10} {'Target':<10} {'Action'}")
    print("-" * 70)

    for i, label in enumerate(labels):
        current = sample_counts[i]

        if current < target_count:
            need = target_count - current
            action = f"❌ Collect {need} more"
        elif current > target_count * 1.5:
            excess = current - target_count
            action = f"⚠️  {excess} excess (optional: reduce)"
        else:
            action = "✅ Good"

        print(f"{label:<20} {current:<10} {target_count:<10} {action}")

    print("-" * 70)
    print(f"\n💡 Recommendations:")
    print(f"   1. Collect more samples for gestures below {target_count}")
    print(f"   2. Target: {target_count} samples per gesture")
    print(f"   3. Use: python collect_data.py")
    print("=" * 70)

def balance_dataset():
    """Balance dataset by reducing to minimum sample count"""
    labels = load_labels(KEYPOINT_LABELS_CSV)
    df = pd.read_csv(KEYPOINT_CSV, header=None)

    # Find minimum sample count
    sample_counts = {}
    for i in range(len(labels)):
        count = len(df[df[0] == i])
        sample_counts[i] = count

    min_count = min(sample_counts.values())

    print("=" * 70)
    print("⚠️  DATASET BALANCING (DESTRUCTIVE OPERATION)")
    print("=" * 70)
    print(f"\n📊 Current distribution:")
    for i, label in enumerate(labels):
        print(f"   {label}: {sample_counts[i]} samples")

    print(f"\n🎯 Will reduce all to: {min_count} samples")
    print("⚠️  WARNING: This will DELETE excess samples!")

    response = input("\nContinue? (type 'yes' to confirm): ")

    if response.lower() != 'yes':
        print("❌ Cancelled")
        return

    # Balance by keeping only min_count samples per class
    df_balanced = df.groupby(0).head(min_count)

    # Backup original
    df.to_csv(KEYPOINT_CSV + '.backup', header=False, index=False)
    print(f"✅ Backup saved: {KEYPOINT_CSV}.backup")

    # Save balanced
    df_balanced.to_csv(KEYPOINT_CSV, header=False, index=False)
    print(f"✅ Balanced dataset saved: {KEYPOINT_CSV}")

    print(f"\n📊 New distribution (all {min_count} samples):")
    for i, label in enumerate(labels):
        new_count = len(df_balanced[df_balanced[0] == i])
        print(f"   {label}: {new_count} samples")

    print("=" * 70)

def main():
    if len(sys.argv) < 2:
        print("Usage:")
        print("  python balance_dataset.py --check     # Check balance")
        print("  python balance_dataset.py --balance   # Balance dataset")
        return

    if sys.argv[1] == '--check':
        check_balance()
    elif sys.argv[1] == '--balance':
        balance_dataset()
    else:
        print("Unknown option. Use --check or --balance")

if __name__ == '__main__':
    main()
