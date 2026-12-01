#!/usr/bin/env python
# -*- coding: utf-8 -*-
"""
Script to remove Open (0), Pointer (1), OK (2) gestures from training data
and shift all other class labels down by 3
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

input_file = 'model/keypoint_classifier/keypoint.csv'
output_file = 'model/keypoint_classifier/keypoint_cleaned.csv'

print("🔄 Removing Open, Pointer, OK gestures from training data...")
print("-" * 60)

rows_removed = 0
rows_kept = 0
class_shift = {}

with open(input_file, 'r', encoding='utf-8') as f_in:
    with open(output_file, 'w', encoding='utf-8', newline='') as f_out:
        reader = csv.reader(f_in)
        writer = csv.writer(f_out)

        for row in reader:
            if len(row) == 0:
                continue

            # Get the class label (first column)
            class_label = int(row[0])

            # Remove classes 0, 1, 2 (Open, Pointer, OK)
            if class_label in [0, 1, 2]:
                rows_removed += 1
                continue

            # Shift class labels down by 3
            # Old: 3,4,5,6... -> New: 0,1,2,3...
            new_class_label = class_label - 3
            row[0] = str(new_class_label)

            # Track class shifts for reporting
            if class_label not in class_shift:
                class_shift[class_label] = new_class_label

            writer.writerow(row)
            rows_kept += 1

print(f"✅ Removed {rows_removed} rows (Open, Pointer, OK)")
print(f"✅ Kept {rows_kept} rows")
print(f"\n📊 Class label shifts:")
for old_label, new_label in sorted(class_shift.items()):
    print(f"   Class {old_label} → Class {new_label}")

print(f"\n💾 Cleaned data saved to: {output_file}")
print("\n⚠️ NEXT STEPS:")
print("1. Backup original file:")
print(f"   mv {input_file} {input_file}.backup")
print("2. Replace with cleaned file:")
print(f"   mv {output_file} {input_file}")
print("3. Open and run keypoint_classification.ipynb")
print("   - Update NUM_CLASSES from 27 to 24")
print("   - Click 'Restart & Run All'")
