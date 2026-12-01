# Dynamic Gesture Detection Guide
**LSTM-Based Motion Recognition for BIM Sign Language**

Last Updated: 2025-11-30

---

## Table of Contents
1. [Overview](#1-overview)
2. [Preparing Interpreter Videos](#2-preparing-interpreter-videos)
3. [Extracting Training Data](#3-extracting-training-data)
4. [Training LSTM Model](#4-training-lstm-model)
5. [Integration & Testing](#5-integration--testing)
6. [Troubleshooting](#6-troubleshooting)

---

## 1. Overview

### What are Dynamic Gestures?
Dynamic gestures are sign language motions that involve **movement over time**, unlike static gestures (A-Z) which are single hand poses.

**Examples:**
- **J, Z** - Letters requiring motion
- **Hello** - Waving hand
- **Thank you** - Hand moving from chin outward
- **Sorry** - Circular motion on chest
- **Please** - Circular motion on chest

### How It Works

```
Interpreter Video → MediaPipe Landmarks → LSTM Model → Gesture Recognition
```

1. **Record/collect videos** of interpreter performing dynamic gestures
2. **Extract hand landmarks** from videos using MediaPipe
3. **Train LSTM model** on landmark sequences
4. **Detect gestures** in real-time camera feed

### System Architecture

```
Static Gestures (A-Y):    KeyPoint Classifier (Dense NN)
Dynamic Gestures (J, Z+): LSTM Classifier (Recurrent NN)
```

Both models run in parallel during real-time detection.

---

## 2. Preparing Interpreter Videos

### Video Requirements

**Format:**
- **File types:** MP4, AVI, MOV, MKV
- **Resolution:** 720p or higher (1080p recommended)
- **Frame rate:** 30 FPS or higher
- **Duration:** 2-5 seconds per gesture

**Recording Tips:**
1. **Clean background** - Plain wall, good contrast with hands
2. **Good lighting** - Bright, even lighting (no shadows)
3. **Clear hand visibility** - Hands fully in frame throughout motion
4. **Consistent speed** - Natural signing speed (not too fast/slow)
5. **Multiple variations** - Different angles, speeds, sizes

### Folder Structure

**Option 1: Organized by gesture**
```
videos/
├── J/
│   ├── j_sample1.mp4
│   ├── j_sample2.mp4
│   └── j_sample3.mp4
├── Z/
│   ├── z_sample1.mp4
│   └── z_sample2.mp4
└── Hello/
    ├── hello1.mp4
    └── hello2.mp4
```

**Option 2: Flat structure with naming convention**
```
videos/
├── J_sign1.mp4
├── J_sign2.mp4
├── Z_sign1.mp4
├── Hello_1.mp4
└── Hello_2.mp4
```

### How Much Data Needed?

| Gesture Complexity | Min Videos | Recommended Videos | Total Sequences |
|--------------------|------------|-------------------|----------------|
| Simple (J, Z) | 3-5 videos | 5-10 videos | 15-30 sequences |
| Medium (Hello, Please) | 5-10 videos | 10-15 videos | 30-60 sequences |
| Complex (Thank you, Sorry) | 10-15 videos | 15-20 videos | 60-100 sequences |

**Note:** Each video can generate multiple sequences (motion repeated, or extracted at different time windows)

---

## 3. Extracting Training Data

### Step 1: Run Extraction Script

```bash
cd backend
python extract_landmarks_from_video.py
```

### Step 2: Choose Extraction Mode

**Option 1: Process Single Video**
```
Enter choice (1-3): 1
Enter video path: C:\Users\hilmanxz\Videos\J_sign1.mp4
Enter gesture name (e.g., J, Z, Hello): J
```

**Option 2: Process Folder (Batch)**
```
Enter choice (1-3): 2
Enter folder path containing videos: C:\Users\hilmanxz\Videos\BIM_gestures
```

### Step 3: Review Output

```
============================================================
Processing video: J_sign1.mp4
Gesture: J
============================================================
📊 Video info:
   Total frames: 120
   FPS: 30
   Duration: 4.00 seconds

✅ Processing complete!
   Frames processed: 120
   Frames with hand: 115 (95.8%)
   Sequences found: 3

💾 Saving sequences to model/lstm_classifier/motion_sequences.csv...
✅ Saved 3 sequences for 'J'
   (Filtered out 0 sequences with invalid length)
```

### Step 4: Verify Data

```bash
cd backend/model/lstm_classifier
cat motion_sequences.csv | wc -l  # Count total sequences
```

**Expected format:**
```csv
J,25,0.123,0.456,...  (gesture_name, sequence_length, landmarks...)
J,30,0.234,0.567,...
Z,28,0.345,0.678,...
```

---

## 4. Training LSTM Model

### Step 1: Check Training Data

```bash
cd backend
python check_lstm_data.py  # (Optional: check sequence distribution)
```

### Step 2: Open Jupyter Notebook

```bash
jupyter notebook lstm_training.ipynb
```

### Step 3: Update Configuration (Cell 2)

```python
# LSTM Parameters
SEQUENCE_LENGTH = 30  # Standardized sequence length
FEATURE_DIM = 42      # Don't change (21 landmarks × 2 coords)

# Update NUM_CLASSES if you added/removed gestures
NUM_CLASSES = 6  # Default: J, Z, Hello, Thank you, Sorry, Please
```

### Step 4: Run Training

**Click:** Kernel → Restart & Run All

**Expected output:**
```
Gesture labels (6): ['J', 'Z', 'Hello', 'Thank you', 'Sorry', 'Please']
Sequence length: 30 frames

Loaded 150 sequences
X shape: (150, 30, 42) (samples, sequence_length, features)
y shape: (150,)

Class distribution:
  J: 25 sequences
  Z: 25 sequences
  Hello: 30 sequences
  Thank you: 25 sequences
  Sorry: 25 sequences
  Please: 20 sequences

Training set: 120 sequences
Test set: 30 sequences

Epoch 1/100
8/8 [==============================] - 2s - loss: 1.7918 - accuracy: 0.2333 - val_loss: 1.6543 - val_accuracy: 0.3000
...
Epoch 45/100
8/8 [==============================] - 1s - loss: 0.1234 - accuracy: 0.9583 - val_loss: 0.2345 - val_accuracy: 0.9333

✅ Test Accuracy: 93.33%
✅ Test Loss: 0.2345
```

### Step 5: Review Results

**Check confusion matrix** - which gestures get confused
**Check classification report** - precision/recall per gesture
**Verify accuracy** - should be > 85% for good performance

### Step 6: Export to TFLite

Notebook automatically exports to:
- `backend/model/lstm_classifier/lstm_classifier.keras` (full model)
- `backend/model/lstm_classifier/lstm_classifier.tflite` (for deployment)

---

## 5. Integration & Testing

### Architecture Overview

**Real-time detection combines:**
1. **Static gestures** - Instant detection from single frame
2. **Dynamic gestures** - Detection from 30-frame sequence

### Detection Logic

```
Frame → MediaPipe → Landmarks
                      ↓
            ┌─────────┴─────────┐
            ↓                   ↓
    Static Classifier    Motion Buffer (30 frames)
     (Instant)                  ↓
                         LSTM Classifier
                           (0.5-1s delay)
```

### Integration Code (Already Implemented)

The system will automatically:
1. **Collect landmarks** from last 30 frames
2. **Run LSTM inference** when buffer is full
3. **Show dynamic gesture** if confidence > 75%
4. **Prioritize dynamic over static** when both detect

### Testing Steps

1. **Restart backend:**
   ```bash
   cd backend
   python app.py
   ```

2. **Open frontend:**
   ```
   http://localhost:5173
   ```

3. **Test gestures:**
   - Try static gesture (e.g., "A") → Should detect instantly
   - Try dynamic gesture (e.g., "J") → Should detect after motion completes

4. **Check detection logs:**
   ```
   📊 Processing at 45.2 FPS
   🔥 Dynamic gesture detected: J (confidence: 92.5%)
   ```

---

## 6. Troubleshooting

### Issue: "No sequences found in video"

**Cause:** MediaPipe couldn't detect hands

**Fix:**
1. Ensure good lighting in video
2. Hands fully visible throughout motion
3. Try lowering `min_detection_confidence` in extraction script:
   ```python
   hands = mp_hands.Hands(
       min_detection_confidence=0.3,  # Lower from 0.5
       min_tracking_confidence=0.3
   )
   ```

### Issue: Low training accuracy (<80%)

**Possible causes:**
1. **Not enough data** - Collect more videos per gesture
2. **Similar gestures** - Make gestures more distinct
3. **Inconsistent speed** - Record gestures at consistent speed

**Fix:**
1. Collect 10+ videos per gesture
2. Add data augmentation (speed up/slow down sequences)
3. Increase SEQUENCE_LENGTH if gestures are slower

### Issue: Dynamic gesture not detected in real-time

**Cause:** Motion too fast or LSTM not loaded

**Fix:**
1. Check backend logs for LSTM loading:
   ```
   ✅ LSTM classifier loaded successfully
   ```
2. Perform gesture slower (1-2 seconds)
3. Ensure LSTM model file exists:
   ```bash
   ls backend/model/lstm_classifier/lstm_classifier.tflite
   ```

### Issue: Wrong gesture detected

**Cause:** Similar motions get confused

**Fix:**
1. Check confusion matrix in training notebook
2. Collect more data for confused gestures
3. Make gestures more exaggerated/distinct
4. Increase MIN_CONFIDENCE threshold in camera_module.py

---

## Quick Reference Commands

```bash
# Extract landmarks from single video
cd backend && python extract_landmarks_from_video.py

# Extract landmarks from folder
cd backend && python extract_landmarks_from_video.py  # Choose option 2

# Check training data
cat backend/model/lstm_classifier/motion_sequences.csv | wc -l

# Train LSTM model
jupyter notebook lstm_training.ipynb

# Test real-time detection
cd backend && python app.py
```

---

## File Locations

- **Extraction script:** `backend/extract_landmarks_from_video.py`
- **Training data:** `backend/model/lstm_classifier/motion_sequences.csv`
- **Labels:** `backend/model/lstm_classifier/lstm_classifier_label.csv`
- **Training notebook:** `lstm_training.ipynb`
- **Trained model:** `backend/model/lstm_classifier/lstm_classifier.tflite`
- **Model wrapper:** `backend/model/lstm_classifier/lstm_classifier.py`

---

## Next Steps

1. **Collect interpreter videos** (5-10 per gesture)
2. **Extract landmarks** using extraction script
3. **Train LSTM model** in Jupyter notebook
4. **Test with webcam** when it arrives
5. **Fine-tune thresholds** for best performance

**Good luck! Let me know when you have videos ready and I'll help you extract and train!** 🚀
