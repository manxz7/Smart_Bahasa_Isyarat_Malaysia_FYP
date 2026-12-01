#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Quick script to check LSTM dataset status
"""

import pandas as pd
import os
import sys

# Fix encoding for Windows console
if sys.platform == 'win32':
    sys.stdout.reconfigure(encoding='utf-8')

LSTM_DATA_PATH = 'model/lstm_classifier/lstm_data.csv'
LSTM_LABELS_PATH = 'model/lstm_classifier/lstm_classifier_label.csv'

def check_lstm_dataset():
    print("=" * 60)
    print("📊 LSTM Dataset Analysis")
    print("=" * 60)

    # Check if data file exists
    if not os.path.exists(LSTM_DATA_PATH):
        print(f"❌ Data file not found: {LSTM_DATA_PATH}")
        print("   Run collect_data.py to start collecting samples")
        return

    # Load gesture labels
    if os.path.exists(LSTM_LABELS_PATH):
        with open(LSTM_LABELS_PATH, 'r', encoding='utf-8') as f:
            labels = [line.strip() for line in f.readlines()]
        print(f"\n✅ Gesture labels loaded: {len(labels)} gestures")
        for i, label in enumerate(labels):
            print(f"   Class {i}: {label}")
    else:
        print(f"⚠️  Label file not found: {LSTM_LABELS_PATH}")
        labels = None

    # Load LSTM data
    print(f"\n📂 Loading data from: {LSTM_DATA_PATH}")
    df = pd.read_csv(LSTM_DATA_PATH, header=None)

    print(f"\n📊 Dataset Statistics:")
    print(f"   Total samples: {len(df)}")
    print(f"   Total columns: {len(df.columns)} (1 label + {len(df.columns)-1} features)")

    # Count samples per gesture
    label_counts = df[0].value_counts().sort_index()

    print(f"\n📈 Samples per gesture:")
    print("-" * 60)

    total_collected = 0
    if labels:
        for i, label in enumerate(labels):
            count = label_counts.get(i, 0)
            total_collected += count
            status = "✅" if count >= 50 else "⚠️" if count > 0 else "❌"
            percentage = (count / 100) * 100 if count > 0 else 0

            # Progress bar
            bar_length = 20
            filled = int((count / 100) * bar_length)
            bar = "█" * filled + "░" * (bar_length - filled)

            print(f"   Class {i} ({label:15s}): {count:3d} samples {status} [{bar}] {percentage:.0f}%")
    else:
        for label_id, count in label_counts.items():
            total_collected += count
            status = "✅" if count >= 50 else "⚠️" if count > 0 else "❌"
            print(f"   Class {label_id}: {count:3d} samples {status}")

    # Recommendations
    print("\n" + "=" * 60)
    print("📋 Recommendations:")
    print("=" * 60)

    if labels:
        total_target = len(labels) * 100
        completion = (total_collected / total_target) * 100

        print(f"   Overall progress: {total_collected}/{total_target} samples ({completion:.1f}%)")
        print(f"   Target: 100 samples per gesture")
        print()

        incomplete = []
        for i, label in enumerate(labels):
            count = label_counts.get(i, 0)
            if count < 100:
                needed = 100 - count
                incomplete.append(f"      - {label}: Need {needed} more samples")

        if incomplete:
            print("   ⚠️  Missing samples:")
            for item in incomplete:
                print(item)
            print()
            print("   💡 Use collect_data.py to collect more samples:")
            print("      cd backend")
            print("      python collect_data.py")
        else:
            print("   ✅ All gestures have sufficient data!")
            print("   💡 Ready to train model:")
            print("      - Open lstm_training.ipynb")
            print("      - Run all cells")
            print("      - Export to TFLite")

    print("=" * 60)

if __name__ == '__main__':
    check_lstm_dataset()
