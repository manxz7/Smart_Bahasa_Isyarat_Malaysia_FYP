# Complete Gesture Management Guide
**BIM Sign Language Translator - FYP Project**

Last Updated: 2025-11-30

---

## Table of Contents
1. [Adding New Gestures](#1-adding-new-gestures)
2. [Training/Retraining Model](#2-trainingretraining-model)
3. [Deleting Gestures](#3-deleting-gestures)
4. [Troubleshooting](#4-troubleshooting)

---

## 1. Adding New Gestures

### Prerequisites
- Camera working (`python backend/test_camera.py`)
- Backend running (`cd backend && python app.py`)
- Label file ready (`backend/model/keypoint_classifier/keypoint_classifier_label.csv`)

### Step 1: Add Gesture to Label File

**File:** `backend/model/keypoint_classifier/keypoint_classifier_label.csv`

```csv
A
B
C
...
Y
NewGesture  ← Add your new gesture here
```

**Important:**
- Add at the END of the file
- No empty lines
- UTF-8 encoding with BOM (﻿)

### Step 2: Collect Training Data

**Run data collection:**
```bash
cd backend
python collect_data.py
```

**Controls:**
- Press **number key** (0-9) to select gesture class
  - If you have > 10 gestures, the script will show you the mapping
- Press **`s`** to START/STOP recording
- Press **ESC** to quit

**How much data:**
- **Minimum:** 300 samples per gesture
- **Recommended:** 500-1000 samples
- **Best:** 1500+ samples (like existing gestures)

**Tips for good data:**
- Vary hand position (center, left, right, up, down)
- Vary hand rotation (slight angles)
- Vary distance from camera
- Different lighting conditions
- Don't rush - 1-2 seconds per pose

### Step 3: Train Model

**Open Jupyter notebook:**
```bash
jupyter notebook keypoint_classification.ipynb
```

**Update NUM_CLASSES:**
```python
NUM_CLASSES = 25  # Update based on total gestures (was 24)
```

**Run notebook:**
1. Click **"Restart & Run All"**
2. Wait for training (~2-5 minutes)
3. Check accuracy in confusion matrix (should be > 85%)

**Output files:**
- `backend/model/keypoint_classifier/keypoint_classifier.tflite`
- `backend/model/keypoint_classifier/keypoint_classifier.keras`

### Step 4: Test

**Restart backend:**
```bash
cd backend
python app.py
```

**Verify:**
- Open `http://localhost:5173`
- Make your new gesture
- Check if it's detected correctly

---

## 2. Training/Retraining Model

### When to Retrain?
- Added new gesture
- Deleted gesture
- Want to improve accuracy
- Changed training data

### Quick Retrain Process

**1. Check your data:**
```bash
cd backend
python -c "import csv; print(len(open('model/keypoint_classifier/keypoint.csv').readlines()))"
```

**2. Count classes:**
```bash
cd backend/model/keypoint_classifier
cat keypoint_classifier_label.csv | wc -l
```
(Subtract 1 for header line)

**3. Update notebook:**
```python
# In keypoint_classification.ipynb
NUM_CLASSES = 24  # Match your label file count
```

**4. Run training:**
- Open `keypoint_classification.ipynb`
- **Restart & Run All**
- Wait for completion

**5. Verify:**
```bash
# Check model size changed
ls -lh backend/model/keypoint_classifier/*.tflite
```

**6. Restart backend:**
```bash
cd backend
python app.py
```

---

## 3. Deleting Gestures

### ⚠️ WARNING
Deleting gestures requires:
1. Removing training data
2. Shifting class labels
3. Retraining model

**Do NOT** just delete from label file - this will break the model!

### Automated Deletion Process

**Example: Remove "A", "B", "C" gestures**

### Step 1: Create Deletion Script

**File:** `backend/remove_gestures.py`

```python
#!/usr/bin/env python
# -*- coding: utf-8 -*-
import sys, io, csv

# Fix Windows encoding
if sys.platform == 'win32' and hasattr(sys.stdout, 'buffer'):
    try:
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    except (AttributeError, io.UnsupportedOperation):
        pass

input_file = 'model/keypoint_classifier/keypoint.csv'
output_file = 'model/keypoint_classifier/keypoint_cleaned.csv'

# CONFIGURE: Which classes to remove (0-indexed)
CLASSES_TO_REMOVE = [0, 1, 2]  # Remove A(0), B(1), C(2)

print(f"Removing classes: {CLASSES_TO_REMOVE}")
print("-" * 60)

rows_removed = 0
rows_kept = 0
class_mapping = {}

with open(input_file, 'r', encoding='utf-8') as f_in:
    with open(output_file, 'w', encoding='utf-8', newline='') as f_out:
        reader = csv.reader(f_in)
        writer = csv.writer(f_out)

        for row in reader:
            if len(row) == 0:
                continue

            class_label = int(row[0])

            # Skip classes to remove
            if class_label in CLASSES_TO_REMOVE:
                rows_removed += 1
                continue

            # Calculate shift amount
            shift = sum(1 for c in CLASSES_TO_REMOVE if c < class_label)
            new_class_label = class_label - shift
            row[0] = str(new_class_label)

            class_mapping[class_label] = new_class_label
            writer.writerow(row)
            rows_kept += 1

print(f"✅ Removed {rows_removed} rows")
print(f"✅ Kept {rows_kept} rows")
print(f"\n📊 Class shifts:")
for old, new in sorted(class_mapping.items()):
    print(f"   Class {old} → Class {new}")
print(f"\n💾 Saved to: {output_file}")
```

### Step 2: Run Deletion Script

```bash
cd backend
python remove_gestures.py
```

### Step 3: Backup & Replace

```bash
cd backend/model/keypoint_classifier

# Backup original
cp keypoint.csv keypoint.csv.backup

# Replace with cleaned data
mv keypoint_cleaned.csv keypoint.csv
```

### Step 4: Update Label File

**File:** `backend/model/keypoint_classifier/keypoint_classifier_label.csv`

**Before:**
```csv
A
B
C
D
E
...
```

**After** (remove first 3 lines):
```csv
D
E
F
...
```

### Step 5: Update NUM_CLASSES

**File:** `keypoint_classification.ipynb`

```python
NUM_CLASSES = 21  # Was 24, removed 3 gestures
```

### Step 6: Retrain

```bash
jupyter notebook keypoint_classification.ipynb
# Click "Restart & Run All"
```

### Step 7: Update Code References

**Check for hardcoded indices:**
```bash
grep -r "hand_sign_id == [0-9]" backend/
```

**Example fix in `camera_module.py`:**
```python
# OLD (when OK was index 2):
if hand_sign_id == 2:  # OK gesture
    point_history.append(landmark_list[8])

# NEW (if OK removed):
# Disable this feature or use different trigger
point_history.append([0, 0])
```

### Step 8: Test

```bash
cd backend
python app.py
```

**Verify deleted gestures don't appear!**

---

## 4. Troubleshooting

### Issue: "list index out of range"

**Cause:** Empty line in CSV file

**Fix:**
```bash
cd backend/model/keypoint_classifier

# Remove empty lines
sed -i '/^$/d' keypoint_classifier_label.csv
```

### Issue: Model predicts wrong gestures after deletion

**Cause:** Didn't shift class labels properly

**Fix:**
1. Restore backup: `mv keypoint.csv.backup keypoint.csv`
2. Re-run deletion script
3. Verify shifts in script output

### Issue: Training fails with "incompatible shapes"

**Cause:** NUM_CLASSES doesn't match label file

**Fix:**
```bash
# Count labels (subtract 1 for potential empty line)
cat backend/model/keypoint_classifier/keypoint_classifier_label.csv | wc -l

# Update notebook
NUM_CLASSES = <count from above>
```

### Issue: Camera hangs during data collection

**Cause:** Multiple processes accessing camera

**Fix:**
```bash
# Kill all Python processes
taskkill /F /IM python.exe

# Or restart computer (if hibernate lock)
```

### Issue: Low accuracy after training (<80%)

**Possible causes:**
1. Not enough training data
2. Gestures too similar
3. Poor quality data (rushed collection)

**Fix:**
1. Collect more data (aim for 1000+ per gesture)
2. Make gestures more distinct
3. Re-collect data more carefully
4. Check confusion matrix to see which gestures conflict

---

## Quick Reference Commands

```bash
# Count training samples per class
cd backend/model/keypoint_classifier
for i in {0..23}; do echo "Class $i: $(grep "^$i," keypoint.csv | wc -l)"; done

# Check label file
cat keypoint_classifier_label.csv

# Run data collection
cd backend && python collect_data.py

# Run training
jupyter notebook keypoint_classification.ipynb

# Test camera
cd backend && python test_camera.py

# Start backend
cd backend && python app.py

# Start frontend
cd frontend && npm run dev
```

---

## File Locations

- **Training Data:** `backend/model/keypoint_classifier/keypoint.csv`
- **Labels:** `backend/model/keypoint_classifier/keypoint_classifier_label.csv`
- **Trained Model:** `backend/model/keypoint_classifier/keypoint_classifier.tflite`
- **Training Notebook:** `keypoint_classification.ipynb`
- **Data Collection:** `backend/collect_data.py`

---

## Current System Configuration

**Gestures:** 24 (A-Y, no J since it requires motion)
- Removed: Open, Pointer, OK (ghost detection prone)
- Dynamic gestures: Disabled (required OK trigger)

**Model Settings:**
- Architecture: 3-layer Dense (20→10→NUM_CLASSES)
- Dropout: 0.2, 0.4
- Optimizer: Adam
- Loss: Sparse Categorical Crossentropy

**Detection Settings:**
- MIN_CONFIDENCE: 75%
- STABILITY_THRESHOLD: 3/5 frames (60%)
- COOLDOWN: 1.5 seconds
- FPS: Uncapped (targeting 40-60 FPS)

---

**Questions?** Check individual guide files:
- `guide/TRAINING_GUIDE.md`
- `guide/DATA_COLLECTION_GUIDE.md`
- `guide/QUICK_REFERENCE.md`
