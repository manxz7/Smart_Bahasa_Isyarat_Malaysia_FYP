#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Check training data distribution per gesture class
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

import csv
from collections import Counter

# Read training data
data_file = 'model/keypoint_classifier/keypoint.csv'
label_file = 'model/keypoint_classifier/keypoint_classifier_label.csv'

print("📊 Training Data Analysis")
print("=" * 60)

# Count samples per class
with open(data_file, 'r', encoding='utf-8') as f:
    reader = csv.reader(f)
    class_labels = [row[0] for row in reader if len(row) > 0]

class_counts = Counter(class_labels)

# Read gesture labels
with open(label_file, 'r', encoding='utf-8-sig') as f:
    gesture_labels = [row[0] for row in csv.reader(f) if len(row) > 0]

print(f"\nTotal gestures: {len(gesture_labels)}")
print(f"Total training samples: {len(class_labels)}")
print(f"\nSamples per gesture:")
print("-" * 60)

# Show distribution
insufficient = []
for class_id in range(len(gesture_labels)):
    count = class_counts.get(str(class_id), 0)
    gesture_name = gesture_labels[class_id]

    status = "✅"
    if count == 0:
        status = "❌ MISSING"
        insufficient.append((gesture_name, count))
    elif count < 300:
        status = "⚠️ LOW"
        insufficient.append((gesture_name, count))
    elif count < 500:
        status = "⚠️ MEDIUM"

    print(f"Class {class_id:2d} ({gesture_name:2s}): {count:5d} samples {status}")

# Summary
print("\n" + "=" * 60)
if insufficient:
    print("⚠️ GESTURES NEEDING MORE DATA:")
    print("-" * 60)
    for gesture, count in insufficient:
        if count == 0:
            print(f"   {gesture}: NO DATA (need 500+ samples)")
        else:
            print(f"   {gesture}: {count} samples (need 500+ for good accuracy)")

    print(f"\n💡 Recommendation:")
    print(f"   Run 'python collect_data.py' to add more samples for these gestures")
else:
    print("✅ All gestures have sufficient training data!")

print("=" * 60)
