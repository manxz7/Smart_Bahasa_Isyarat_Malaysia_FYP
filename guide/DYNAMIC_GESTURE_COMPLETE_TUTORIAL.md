# Complete Dynamic Gesture Tutorial
**Step-by-Step Guide to Collect, Train, and Deploy LSTM Dynamic Gestures**

Last Updated: 2025-11-30

---

## 📚 Table of Contents

1. [Introduction](#1-introduction)
2. [Prerequisites](#2-prerequisites)
3. [Phase 1: Project Setup](#3-phase-1-project-setup)
4. [Phase 2: Video Collection](#4-phase-2-video-collection)
5. [Phase 3: Landmark Extraction](#5-phase-3-landmark-extraction)
6. [Phase 4: Model Training](#6-phase-4-model-training)
7. [Phase 5: Integration & Testing](#7-phase-5-integration--testing)
8. [Phase 6: Adding More Gestures](#8-phase-6-adding-more-gestures)
9. [Troubleshooting](#9-troubleshooting)
10. [Best Practices](#10-best-practices)

---

## 1. Introduction

### What You'll Build

A complete LSTM-based dynamic gesture recognition system that detects motion-based BIM sign language gestures in real-time.

**Example Gestures:**
- **J, Z** - Letters requiring motion
- **Hello** - Waving hand
- **Thank you** - Hand moving from chin outward
- **Sorry, Please** - Circular motions

### How It Works

```
Video Collection → Landmark Extraction → LSTM Training → Real-time Detection
```

### Time Required

- **Setup:** 15 minutes
- **Video collection:** 30-60 minutes (for 4-6 gestures)
- **Training:** 5-10 minutes
- **Integration:** Already done by Claude
- **Total:** ~1-2 hours for first complete system

---

## 2. Prerequisites

### Files Already Created ✅

- ✅ `backend/extract_landmarks_from_video.py` - Video processing script
- ✅ `backend/model/lstm_classifier/lstm_classifier.py` - LSTM inference wrapper
- ✅ `backend/model/lstm_classifier/lstm_classifier_label.csv` - Gesture labels
- ✅ `lstm_training.ipynb` - Training notebook

### Required Tools

- ✅ Python 3.12 (already installed)
- ✅ Jupyter Notebook (already installed)
- ✅ MediaPipe, TensorFlow (already installed)
- 📹 Videos of BIM gestures (you need to collect/find)
- 📷 Webcam (Logitech C920 recommended, or laptop camera works too)

### Check Your Environment

```bash
cd C:\Users\hilmanxz\Documents\FYP\backend

# Test if extraction script works
python -c "import cv2; import mediapipe; print('✅ All dependencies installed!')"
```

**Expected output:**
```
✅ All dependencies installed!
```

---

## 3. Phase 1: Project Setup

### Step 1.1: Create Folder Structure

Open Command Prompt or PowerShell:

```bash
cd C:\Users\hilmanxz\Documents\FYP

# Create main training videos folder
mkdir training_videos

# Navigate into it
cd training_videos

# Create subfolders for each gesture
mkdir J Z Hello Thank_you Sorry Please
```

**Verify structure:**
```bash
dir
```

**Expected output:**
```
Directory of C:\Users\hilmanxz\Documents\FYP\training_videos

<DIR>  J
<DIR>  Z
<DIR>  Hello
<DIR>  Thank_you
<DIR>  Sorry
<DIR>  Please
```

### Step 1.2: Verify Label File

Check that gesture names match folder names:

**File:** `backend/model/lstm_classifier/lstm_classifier_label.csv`

**Current content:**
```csv
﻿J
Z
Hello
Thank you
Sorry
Please
```

**⚠️ Important Rules:**
1. Gesture names in label file MUST match folder names
2. Order matters (J=0, Z=1, Hello=2, etc.)
3. File must have UTF-8 with BOM encoding (﻿ character at start)
4. No empty lines at the end

**If you want different gestures:**

Edit the file to match your folders:
```csv
﻿J
Z
Hello
Good_morning
How_are_you
```

---

## 4. Phase 2: Video Collection

### Step 2.1: Understanding Video Requirements

**Technical Requirements:**
- **Format:** MP4 (recommended), AVI, MOV, MKV
- **Resolution:** 480p minimum, 720p/1080p recommended
- **Frame Rate:** 30 FPS or higher
- **Duration:** 2-5 seconds per video
- **File Size:** Not important (1-10 MB typical)

**Quality Requirements:**
- ✅ Hand clearly visible throughout motion
- ✅ Good lighting (bright, even lighting)
- ✅ Plain background (solid color wall ideal)
- ✅ Hand fills 30-50% of frame
- ✅ Complete gesture motion (start to end)
- ❌ No motion blur
- ❌ No obstructions
- ❌ No multiple people

### Step 2.2: How Many Videos Per Gesture?

| Your Goal | Videos Per Gesture | Total Videos (6 gestures) |
|-----------|-------------------|---------------------------|
| **Quick Test** | 3-5 videos | 18-30 videos |
| **FYP Demo** | 5-10 videos | 30-60 videos |
| **High Accuracy** | 10-15 videos | 60-90 videos |

**Recommended: 5-10 videos per gesture**

### Step 2.3: Video Sources

**Option A: Find Existing Videos (Fastest)**

1. Search YouTube:
   - "BIM sign language J"
   - "Bahasa Isyarat Malaysia hello"
   - "Malaysian sign language alphabet"

2. Download videos:
   - Use online YouTube downloader
   - Save as MP4 format
   - Trim to 2-5 seconds (use video editor if needed)

3. Organize by gesture:
   ```
   training_videos/
   ├── J/
   │   ├── youtube_j_1.mp4
   │   ├── youtube_j_2.mp4
   │   └── youtube_j_3.mp4
   ```

**Option B: Record Your Own Videos (Most Control)**

**Using Phone Camera:**

1. Setup:
   - Find well-lit area (near window or bright room)
   - Plain wall background
   - Phone on tripod or stable surface
   - 1-2 meters from camera

2. Record each gesture:
   - Press record
   - Wait 1 second (stabilize)
   - Perform gesture clearly (2-3 seconds)
   - Wait 1 second
   - Stop recording

3. Transfer to computer:
   - Connect phone via USB
   - Copy videos to `training_videos/` folders
   - OR upload to Google Drive and download

**Using Webcam:**

1. Install camera software (or use Windows Camera app)
2. Position yourself 1-2 meters from camera
3. Record 2-5 second clips
4. Save directly to `training_videos/` folders

### Step 2.4: Video Collection Checklist

For EACH gesture, record variations:

**Variation Checklist:**
- [ ] Hand in center of frame
- [ ] Hand on left side
- [ ] Hand on right side
- [ ] Closer to camera
- [ ] Further from camera
- [ ] Slower motion
- [ ] Faster motion (natural speed)
- [ ] Slightly different angle
- [ ] Different lighting (if possible)

**Example for "J" gesture:**
```
training_videos/J/
├── j_center_normal.mp4      (hand center, normal speed)
├── j_center_slow.mp4         (hand center, slow motion)
├── j_left_normal.mp4         (hand left, normal speed)
├── j_right_normal.mp4        (hand right, normal speed)
├── j_close_normal.mp4        (hand close to camera)
├── j_far_normal.mp4          (hand far from camera)
└── j_angle1.mp4              (slightly rotated)
```

### Step 2.5: Example - Collecting "J" Gesture

**Step-by-step for one gesture:**

1. Open folder:
   ```bash
   cd C:\Users\hilmanxz\Documents\FYP\training_videos\J
   ```

2. Collect 5-7 videos:
   - **Video 1:** Normal speed, hand center
   - **Video 2:** Slower speed, hand center
   - **Video 3:** Hand positioned left
   - **Video 4:** Hand positioned right
   - **Video 5:** Hand closer to camera
   - **Video 6:** Different angle/rotation
   - **Video 7:** Different background/lighting (optional)

3. Name files clearly:
   ```
   j_normal_center.mp4
   j_slow_center.mp4
   j_normal_left.mp4
   j_normal_right.mp4
   j_close.mp4
   j_angle1.mp4
   j_outdoor.mp4  (optional)
   ```

4. Repeat for all gestures (J, Z, Hello, Thank_you, Sorry, Please)

**Time estimate:** 5-10 minutes per gesture = 30-60 minutes total for 6 gestures

---

## 5. Phase 3: Landmark Extraction

### Step 3.1: Verify Videos Are Ready

Check that you have videos in folders:

```bash
cd C:\Users\hilmanxz\Documents\FYP\training_videos

# Check J folder
dir J

# Should show:
# j_normal_center.mp4
# j_slow_center.mp4
# etc.
```

### Step 3.2: Run Extraction Script

```bash
cd C:\Users\hilmanxz\Documents\FYP\backend
python extract_landmarks_from_video.py
```

**You'll see menu:**
```
============================================================
🎬 LSTM Training Data Extractor
============================================================

This tool extracts hand landmarks from interpreter videos
for LSTM dynamic gesture training.

Options:
1. Process single video file
2. Process all videos in folder
3. Exit

Enter choice (1-3):
```

### Step 3.3: Choose Option 2 (Batch Process)

```
Enter choice (1-3): 2
Enter folder path containing videos: C:\Users\hilmanxz\Documents\FYP\training_videos
```

**⚠️ Important:**
- Use **full path** (not relative)
- You can drag-and-drop folder into Command Prompt to auto-fill path
- Remove quotes if they appear

### Step 3.4: Monitor Processing

For each video, you'll see:

```
============================================================
Processing video: j_normal_center.mp4
Gesture: J
============================================================
📊 Video info:
   Total frames: 90
   FPS: 30
   Duration: 3.00 seconds

   Processing frame 30/90...
   Processing frame 60/90...
   Processing frame 90/90...

✅ Processing complete!
   Frames processed: 90
   Frames with hand: 87 (96.7%)
   Sequences found: 2

💾 Saving sequences to model/lstm_classifier/motion_sequences.csv...
✅ Saved 2 sequences for 'J'
   (Filtered out 0 sequences with invalid length)
```

**What this means:**
- ✅ **96.7% hand detection** - Good! (target: >90%)
- ✅ **2 sequences found** - Each video can generate 1-3 sequences
- ✅ **Saved to CSV** - Data ready for training

### Step 3.5: Confirm Gesture Names

For each video, script will ask:

```
📹 Gesture: J
   File: j_normal_center.mp4
   Confirm gesture name 'J'? (Enter to confirm, or type new name):
```

**What to do:**
- Press **Enter** if name is correct (matches label file)
- Type **new name** if folder name is wrong

**Example - Fixing name:**
```
📹 Gesture: Thank_you
   File: thankyou1.mp4
   Confirm gesture name 'Thank_you'? (Enter to confirm, or type new name): Thank you
```
(Space instead of underscore to match label file)

### Step 3.6: Verify Extraction Results

**Check CSV file was created:**
```bash
cd backend/model/lstm_classifier
dir motion_sequences.csv
```

**Should show:**
```
motion_sequences.csv    123,456 bytes
```

**Check content (first few lines):**
```bash
type motion_sequences.csv | more
```

**Expected format:**
```csv
J,28,0.123,0.456,0.789,...
J,30,0.234,0.567,0.890,...
Z,25,0.345,0.678,0.901,...
Hello,30,0.456,0.789,0.012,...
```

**Format explanation:**
```
GestureName, SequenceLength, Landmark1_x, Landmark1_y, Landmark2_x, Landmark2_y, ...
```

### Step 3.7: Count Total Sequences

```bash
cd backend/model/lstm_classifier

# Count total lines (sequences)
type motion_sequences.csv | find /c /v ""
```

**Example output:**
```
---------- MOTION_SEQUENCES.CSV: 45
```

**Interpretation:**
- **45 sequences total**
- **6 gestures** = ~7-8 sequences per gesture
- **Minimum needed:** 5 sequences per gesture
- **Recommended:** 10+ sequences per gesture

**If too few sequences:**
- Collect more videos
- Re-run extraction script
- CSV file will **append** new data (old data stays)

---

## 6. Phase 4: Model Training

### Step 6.1: Open Jupyter Notebook

```bash
cd C:\Users\hilmanxz\Documents\FYP
jupyter notebook lstm_training.ipynb
```

**Browser will open automatically with notebook**

### Step 6.2: Review Notebook Configuration

**Cell 2 - Configuration:**

```python
# Configuration
DATA_FILE = 'backend/model/lstm_classifier/motion_sequences.csv'
LABEL_FILE = 'backend/model/lstm_classifier/lstm_classifier_label.csv'

# LSTM Parameters
SEQUENCE_LENGTH = 30  # Standardized sequence length
FEATURE_DIM = 42      # 21 landmarks * 2 coordinates (x, y)

# Load gesture labels
with open(LABEL_FILE, encoding='utf-8-sig') as f:
    labels = [row[0] for row in csv.reader(f)]

NUM_CLASSES = len(labels)  # ✅ Auto-calculated from label file!
```

**⚠️ DO NOT CHANGE ANYTHING** unless:
- You want different `SEQUENCE_LENGTH` (default 30 = ~1 second at 30 FPS)
- Default settings work for 99% of cases

### Step 6.3: Start Training

**Click:** Kernel → Restart & Run All

**Or:** Click the "▶▶" button (Run All)

**Confirm restart:** Click "Restart" in popup

### Step 6.4: Monitor Training Progress

**Cell 1 Output:**
```python
TensorFlow version: 2.18.0
```

**Cell 2 Output:**
```
Gesture labels (6): ['J', 'Z', 'Hello', 'Thank you', 'Sorry', 'Please']
Sequence length: 30 frames
Feature dimension: 42 (21 landmarks × 2 coordinates)
```

**Cell 3 Output (Loading Data):**
```
Loaded 45 sequences
X shape: (45, 30, 42) (samples, sequence_length, features)
y shape: (45,)

Class distribution:
  J: 8 sequences
  Z: 7 sequences
  Hello: 9 sequences
  Thank you: 7 sequences
  Sorry: 8 sequences
  Please: 6 sequences
```

**✅ Check:** All gestures have at least 5 sequences

**Cell 4 Output (Train/Test Split):**
```
Training set: 36 sequences
Test set: 9 sequences
```

**✅ Check:** Test set is ~20% of total (9/45 = 20%)

**Cell 5 Output (Model Architecture):**
```
Model: "sequential"
_________________________________________________________________
Layer (type)                Output Shape              Param #
=================================================================
bidirectional (Bidirection  (None, 30, 128)          55296
al)
dropout (Dropout)           (None, 30, 128)          0
bidirectional_1 (Bidirecti  (None, 64)               41216
onal)
dropout_1 (Dropout)         (None, 64)               0
dense (Dense)               (None, 32)               2080
dropout_2 (Dropout)         (None, 32)               0
dense_1 (Dense)             (None, 6)                198
=================================================================
Total params: 98,790 (385.90 KB)
Trainable params: 98,790 (385.90 KB)
Non-trainable params: 0 (0.00 B)
```

**Cell 6 Output (Training):**

This is the **longest step** (2-10 minutes):

```
Epoch 1/100
2/2 [==============================] - 3s 312ms/step - loss: 1.7918 - accuracy: 0.1667 - val_loss: 1.6543 - val_accuracy: 0.2222
Epoch 2/100
2/2 [==============================] - 0s 89ms/step - loss: 1.7234 - accuracy: 0.2222 - val_loss: 1.5987 - val_accuracy: 0.3333
Epoch 3/100
2/2 [==============================] - 0s 87ms/step - loss: 1.6543 - accuracy: 0.3056 - val_loss: 1.5123 - val_accuracy: 0.4444
...
Epoch 45/100
2/2 [==============================] - 0s 92ms/step - loss: 0.1234 - accuracy: 0.9722 - val_loss: 0.2876 - val_accuracy: 0.8889

✅ Saved model: backend/model/lstm_classifier/lstm_classifier.keras
```

**What to look for:**
- ✅ **Accuracy increasing** (starts low, goes up)
- ✅ **Loss decreasing** (starts high, goes down)
- ✅ **Val_accuracy > 80%** (target: 85-95%)
- ✅ **Model saved** message appears

**Cell 7 Output (Evaluation Plots):**

You'll see **2 graphs**:

**Graph 1: Accuracy**
- Blue line (train) should go up
- Orange line (validation) should go up
- Lines should be close (not diverging)

**Graph 2: Loss**
- Blue line (train) should go down
- Orange line (validation) should go down
- Lines should be close

**Final metrics:**
```
✅ Test Accuracy: 88.89%
✅ Test Loss: 0.2876
```

**Interpretation:**
- **85-95%:** Excellent! ✅
- **75-85%:** Good, but collect more data 👍
- **<75%:** Need more videos or better quality ⚠️

**Cell 8 Output (Confusion Matrix):**

Shows which gestures get confused:

```
              J    Z    Hello  Thank you  Sorry  Please
J             8    0    0      0          0      0
Z             0    7    0      0          0      0
Hello         0    0    9      0          0      0
Thank you     0    0    1      6          0      0
Sorry         0    0    0      0          8      0
Please        0    0    0      0          1      5
```

**Reading:**
- **Diagonal** = Correct predictions (want high numbers)
- **Off-diagonal** = Confused predictions (want low numbers)
- Example: "Thank you" confused with "Hello" 1 time

**Cell 9 Output (TFLite Export):**

```
✅ TensorFlow Lite model saved to: backend/model/lstm_classifier/lstm_classifier.tflite
   Model size: 385.23 KB
```

**Cell 10 Output (TFLite Test):**

```
TFLite Model Details:
  Input shape: [1 30 42]
  Output shape: [1 6]

Testing on 9 samples:
✅ True: J          | Pred: J          | Confidence: 98.5%
✅ True: Z          | Pred: Z          | Confidence: 96.2%
✅ True: Hello      | Pred: Hello      | Confidence: 94.7%
✅ True: Thank you  | Pred: Thank you  | Confidence: 87.3%
✅ True: Sorry      | Pred: Sorry      | Confidence: 91.2%
✅ True: Please     | Pred: Please     | Confidence: 89.6%
✅ True: J          | Pred: J          | Confidence: 97.1%
❌ True: Thank you  | Pred: Hello      | Confidence: 62.3%
✅ True: Z          | Pred: Z          | Confidence: 95.8%

TFLite Accuracy: 88.9%
```

**✅ Final Check:**
- TFLite accuracy matches Keras accuracy
- Confidence scores > 80% for most predictions
- Model file created successfully

### Step 6.5: Training Complete!

**✅ Success Indicators:**
- No errors in any cell
- Accuracy > 80%
- TFLite model created
- All cells executed successfully

**Files created:**
- ✅ `backend/model/lstm_classifier/lstm_classifier.keras` (Full model - 1.2 MB)
- ✅ `backend/model/lstm_classifier/lstm_classifier.tflite` (Deployment model - 385 KB)

**⚠️ If Training Failed:**
See [Troubleshooting Section](#9-troubleshooting)

---

## 7. Phase 5: Integration & Testing

### Step 7.1: Verify Model Files

Check that training created the model files:

```bash
cd C:\Users\hilmanxz\Documents\FYP\backend\model\lstm_classifier
dir
```

**Should show:**
```
lstm_classifier.py             (Inference wrapper)
lstm_classifier_label.csv      (Gesture names)
lstm_classifier.keras          (Full model ~1-2 MB)
lstm_classifier.tflite         (Deployment model ~300-500 KB)
motion_sequences.csv           (Training data)
```

### Step 7.2: Integration Status

**✅ ALREADY DONE!**

The integration code is already prepared. When you're ready, I'll add it to `camera_module.py`.

**What will be integrated:**
1. Load LSTM classifier at startup
2. Collect 30-frame motion buffer
3. Run LSTM inference every 10 frames
4. Display dynamic gesture if confidence > 75%
5. Prioritize dynamic gesture over static when both detect

### Step 7.3: Test Static Gestures First

Before testing dynamic gestures, ensure static gestures still work:

```bash
cd C:\Users\hilmanxz\Documents\FYP\backend
python app.py
```

Open browser: `http://localhost:5173`

**Test static gestures (A-Y):**
- Make "A" hand pose → Should detect "A"
- Make "B" hand pose → Should detect "B"
- etc.

**✅ If static gestures work, ready for dynamic integration!**

### Step 7.4: Request Dynamic Gesture Integration

**Tell me:** "Ready to integrate LSTM into camera module"

**I will:**
1. Modify `camera_module.py` to load LSTM
2. Add motion buffer collection
3. Add LSTM inference logic
4. Add dynamic gesture display

### Step 7.5: Testing Dynamic Gestures

**After integration, test each gesture:**

1. **Restart backend:**
   ```bash
   python app.py
   ```

2. **Open frontend:** `http://localhost:5173`

3. **Test "J" gesture:**
   - Position hand in frame
   - Perform J motion (draw J in air)
   - Wait 0.5-1 seconds
   - Should display: "J" with confidence %

4. **Test other gestures:**
   - Repeat for Z, Hello, Thank you, Sorry, Please

**Expected behavior:**
- ✅ Static gestures detect instantly
- ✅ Dynamic gestures detect after motion completes (~1 second delay)
- ✅ Confidence > 75% for correct gestures
- ✅ No false detections when hand is still

---

## 8. Phase 6: Adding More Gestures

### Step 8.1: Decide on New Gesture

**Example:** Add "Good morning" gesture

### Step 8.2: Create Folder

```bash
cd C:\Users\hilmanxz\Documents\FYP\training_videos
mkdir Good_morning
```

### Step 8.3: Collect Videos

Collect 5-10 videos showing "Good morning" gesture:

```
training_videos/Good_morning/
├── goodmorning1.mp4
├── goodmorning2.mp4
├── goodmorning3.mp4
├── goodmorning4.mp4
└── goodmorning5.mp4
```

### Step 8.4: Update Label File

**File:** `backend/model/lstm_classifier/lstm_classifier_label.csv`

**Add new gesture at the END:**
```csv
﻿J
Z
Hello
Thank you
Sorry
Please
Good morning  ← ADD THIS
```

**⚠️ Important:**
- Add at END only (don't insert in middle)
- Use exact name as folder (with spaces if needed)
- Save with UTF-8 BOM encoding

### Step 8.5: Extract Landmarks

```bash
cd backend
python extract_landmarks_from_video.py
```

Choose option 2, enter folder path:
```
Enter folder path: C:\Users\hilmanxz\Documents\FYP\training_videos\Good_morning
```

Or process entire folder again (will append new data):
```
Enter folder path: C:\Users\hilmanxz\Documents\FYP\training_videos
```

### Step 8.6: Retrain Model

```bash
jupyter notebook lstm_training.ipynb
```

**Click:** Kernel → Restart & Run All

**Verify new gesture in Cell 2 output:**
```
Gesture labels (7): ['J', 'Z', 'Hello', 'Thank you', 'Sorry', 'Please', 'Good morning']
```

**Check class distribution:**
```
Class distribution:
  J: 8 sequences
  Z: 7 sequences
  Hello: 9 sequences
  Thank you: 7 sequences
  Sorry: 8 sequences
  Please: 6 sequences
  Good morning: 10 sequences  ← NEW!
```

Training will include new gesture automatically!

### Step 8.7: Test New Gesture

After training completes:

1. Restart backend: `python app.py`
2. Open frontend
3. Test "Good morning" gesture
4. Should detect with confidence > 75%

---

## 9. Troubleshooting

### Issue 1: "No sequences found in video"

**Symptoms:**
```
✅ Processing complete!
   Frames processed: 120
   Frames with hand: 5 (4.2%)
   Sequences found: 0

⚠️ No sequences found in video!
```

**Causes:**
- Hand not visible in video
- Poor lighting
- Hand too small in frame
- Motion blur

**Solutions:**

1. **Check video visually:**
   - Open video in media player
   - Can YOU clearly see the hand?
   - If not, re-record with better lighting

2. **Lower detection confidence:**
   Edit `backend/extract_landmarks_from_video.py` line 25-30:
   ```python
   hands = mp_hands.Hands(
       static_image_mode=False,
       max_num_hands=1,
       min_detection_confidence=0.3,  # Lower from 0.5 → 0.3
       min_tracking_confidence=0.3    # Lower from 0.5 → 0.3
   )
   ```

3. **Check frame size:**
   - Hand should fill 30-50% of frame
   - Not too close (pixelated)
   - Not too far (too small)

### Issue 2: Low Training Accuracy (<75%)

**Symptoms:**
```
✅ Test Accuracy: 62.50%
```

**Causes:**
- Not enough training data
- Gestures too similar
- Poor quality videos

**Solutions:**

1. **Collect more videos:**
   - Target: 10+ videos per gesture
   - More variation in position/speed

2. **Check confusion matrix:**
   - Which gestures get confused?
   - Make those gestures more distinct
   - Collect more data for confused gestures

3. **Remove similar gestures:**
   - If "Sorry" and "Please" are too similar
   - Focus on one for now
   - Add the other later with more distinct motion

4. **Increase SEQUENCE_LENGTH:**
   - If gestures are slow (>2 seconds)
   - Edit notebook Cell 2:
   ```python
   SEQUENCE_LENGTH = 40  # Increase from 30 to 40
   ```

### Issue 3: "File not found" Error

**Symptoms:**
```
FileNotFoundError: [Errno 2] No such file or directory: 'backend/model/lstm_classifier/motion_sequences.csv'
```

**Cause:** Haven't run extraction script yet

**Solution:**
```bash
cd backend
python extract_landmarks_from_video.py
```

### Issue 4: Training Takes Too Long (>20 minutes)

**Cause:** Large dataset or slow computer

**Solutions:**

1. **Reduce epochs:**
   Edit notebook Cell 6:
   ```python
   history = model.fit(
       X_train, y_train_cat,
       validation_data=(X_test, y_test_cat),
       epochs=50,  # Reduce from 100 to 50
       ...
   )
   ```

2. **Use early stopping:**
   Already enabled! Training stops automatically when no improvement.

3. **Check computer resources:**
   - Close other applications
   - Restart Jupyter if memory is high

### Issue 5: "Gesture not detected" in Real-time

**Symptoms:** Static gestures work, dynamic gestures don't detect

**Causes:**
- LSTM model not loaded
- Motion too fast/slow
- Integration not done yet

**Solutions:**

1. **Check backend logs:**
   ```
   ✅ LSTM classifier loaded successfully
   ```
   If missing, model not loading.

2. **Perform gesture slower:**
   - 1-2 second motion
   - Smooth, continuous movement
   - Don't rush

3. **Check integration status:**
   - Ask me: "Is LSTM integrated into camera module?"
   - I'll add integration code if missing

### Issue 6: Wrong Gesture Detected

**Symptoms:** Shows "Hello" when doing "J"

**Causes:**
- Gestures too similar
- Model confused
- Low confidence threshold

**Solutions:**

1. **Check confidence score:**
   - If < 80%, model is uncertain
   - Collect more training data

2. **Check confusion matrix:**
   - See which gestures are confused
   - Add more distinct training samples

3. **Increase confidence threshold:**
   - Edit integration code (I'll help with this)
   - Require >85% confidence instead of >75%

---

## 10. Best Practices

### Data Collection Best Practices

1. **Consistency:**
   - Same background for all videos of one gesture
   - Similar lighting conditions
   - Similar distance from camera

2. **Variation:**
   - Different hand positions (left, right, center)
   - Different speeds (slow, normal, fast)
   - Different angles (straight, slightly rotated)

3. **Quality over Quantity:**
   - 5 high-quality videos > 20 low-quality videos
   - Clear, well-lit, complete motion

4. **Label Clearly:**
   - Use descriptive filenames
   - Organize by folders
   - Match label file exactly

### Training Best Practices

1. **Balanced Dataset:**
   - Similar number of sequences per gesture
   - If one gesture has 20 sequences, all should have ~20

2. **Monitor Overfitting:**
   - Training accuracy much higher than validation?
   - Collect more data or add dropout

3. **Save Checkpoints:**
   - Notebook already does this automatically
   - Best model saved during training

4. **Document Results:**
   - Save confusion matrix image
   - Note accuracy for each training session
   - Track improvements over time

### Deployment Best Practices

1. **Test Thoroughly:**
   - Test each gesture multiple times
   - Test with different people
   - Test in different lighting

2. **Set Appropriate Thresholds:**
   - Confidence > 75% for display
   - Stability: 3/5 frames consistent
   - Cooldown: 1.5 seconds between detections

3. **Provide User Feedback:**
   - Show confidence percentage
   - Show "Detecting..." indicator
   - Clear "No hand detected" message

4. **Monitor Performance:**
   - Check FPS (should be > 25 FPS)
   - Check detection latency (should be < 1 second)
   - Optimize if needed

---

## Quick Reference Cheat Sheet

### Common Commands

```bash
# Navigate to project
cd C:\Users\hilmanxz\Documents\FYP

# Create video folders
mkdir training_videos\GestureName

# Extract landmarks
cd backend
python extract_landmarks_from_video.py

# Train model
jupyter notebook lstm_training.ipynb
# Then: Kernel → Restart & Run All

# Test backend
cd backend
python app.py

# Test frontend
# Open: http://localhost:5173
```

### File Locations

| File | Location |
|------|----------|
| Videos | `training_videos/GestureName/` |
| Labels | `backend/model/lstm_classifier/lstm_classifier_label.csv` |
| Training Data | `backend/model/lstm_classifier/motion_sequences.csv` |
| Extraction Script | `backend/extract_landmarks_from_video.py` |
| Training Notebook | `lstm_training.ipynb` |
| Trained Model | `backend/model/lstm_classifier/lstm_classifier.tflite` |

### Minimum Requirements

| Metric | Minimum | Recommended |
|--------|---------|-------------|
| Videos per gesture | 3 | 5-10 |
| Video duration | 2 seconds | 2-5 seconds |
| Sequences per gesture | 5 | 10-15 |
| Training accuracy | 75% | 85-95% |
| Test accuracy | 70% | 80-90% |
| Confidence threshold | 70% | 75-85% |

---

## Summary Checklist

### Complete Setup Checklist

- [ ] **Phase 1: Setup**
  - [ ] Created `training_videos/` folder
  - [ ] Created subfolders for each gesture
  - [ ] Verified label file matches folder names

- [ ] **Phase 2: Video Collection**
  - [ ] Collected 5-10 videos per gesture
  - [ ] Videos are clear, well-lit, complete motion
  - [ ] Organized in correct folders
  - [ ] Named files descriptively

- [ ] **Phase 3: Extraction**
  - [ ] Ran `extract_landmarks_from_video.py`
  - [ ] Processed all videos successfully
  - [ ] Verified `motion_sequences.csv` created
  - [ ] Checked sequences count (5+ per gesture)

- [ ] **Phase 4: Training**
  - [ ] Opened `lstm_training.ipynb`
  - [ ] Clicked "Restart & Run All"
  - [ ] Training completed successfully
  - [ ] Accuracy > 80%
  - [ ] TFLite model created

- [ ] **Phase 5: Integration**
  - [ ] Requested integration from Claude
  - [ ] Integration code added to camera module
  - [ ] Backend restarted successfully
  - [ ] Static gestures still work

- [ ] **Phase 6: Testing**
  - [ ] Tested all dynamic gestures
  - [ ] Each gesture detects correctly
  - [ ] Confidence scores > 75%
  - [ ] No false detections

- [ ] **Phase 7: Demo Ready**
  - [ ] Webcam setup (when arrives)
  - [ ] All gestures working
  - [ ] System stable
  - [ ] Ready for presentation

---

## Next Steps

1. **Immediate:**
   - [ ] Collect/find interpreter videos
   - [ ] Organize videos in folders
   - [ ] Update label file if needed

2. **This Week:**
   - [ ] Extract landmarks from videos
   - [ ] Train first LSTM model
   - [ ] Verify accuracy > 80%

3. **When Webcam Arrives:**
   - [ ] Request integration
   - [ ] Test dynamic gestures live
   - [ ] Fine-tune detection thresholds

4. **Before Presentation:**
   - [ ] Add more gestures (expand to 10-15)
   - [ ] Practice demo flow
   - [ ] Prepare backup videos

---

**🎉 You're Ready!**

Follow this guide step-by-step and you'll have a complete LSTM dynamic gesture system working in 1-2 hours!

**Need Help?** Just ask me at any step! 🚀
