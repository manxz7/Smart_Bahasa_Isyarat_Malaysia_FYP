# 📚 Complete Training Guide for Sign Language Recognition Models

## 🎯 Understanding Your AI Models

### **You Are Using: CLASSIFICATION (Not Regression/Forecasting)**

| Model Type | What It Does | Your Use Case |
|------------|--------------|---------------|
| **Classification** ✅ | Categorizes input into discrete labels | ✅ **Your models** - Recognize gestures (A, B, C, Hello, etc.) |
| Regression ❌ | Predicts continuous values (0-100, prices) | ❌ Not applicable |
| Forecasting ❌ | Predicts future values (stock prices) | ❌ Not applicable |

---

## 🧠 Your Two ML Models Explained

### **Model 1: Static Hand Sign Classifier (Keypoint Classifier)**

**Purpose**: Recognize hand poses/shapes (like alphabet letters)

**Type**: Multiclass Classification
- **Input**: 42 numbers (21 hand landmarks × 2 coordinates [x, y])
- **Output**: One class label (e.g., "Open", "Close", "A", "B")
- **Architecture**: Feedforward Neural Network
  - Input layer: 42 features
  - Hidden layers: Dense(20) → Dense(10)
  - Output layer: Dense(NUM_CLASSES, softmax)
  - Dropout: 0.2 and 0.4 for regularization

**Current Classes** (4 gestures):
```
0: Open
1: Close
2: Pointer
3: OK
```

**Data Format** (`keypoint.csv`):
```csv
label, x0_norm, y0_norm, x1_norm, y1_norm, ..., x20_norm, y20_norm
0, 0.0, 0.0, 0.206, -0.043, 0.366, -0.181, ...
1, 0.0, 0.0, 0.198, -0.052, 0.352, -0.189, ...
```
- **Normalization**: Relative to wrist (landmark 0)
- **Current samples**: ~40,000+ rows

---

### **Model 2: Dynamic Gesture Classifier (Point History Classifier)**

**Purpose**: Recognize hand movements/motions (like waving, swiping)

**Type**: Sequence Classification (Time-series)
- **Input**: 32 numbers (16 frames × 2 coordinates of fingertip trajectory)
- **Output**: One gesture label (e.g., "Wave", "Swipe Left")
- **Architecture**: Could be LSTM or Dense Network for sequences

**Current Classes** (4 gestures):
```
0: Stop
1: Clockwise
2: Counter Clockwise
3: Move
```

**Data Format** (`point_history.csv`):
```csv
label, x0, y0, x1, y1, ..., x15, y15
0, 0.5, 0.3, 0.51, 0.31, 0.52, 0.32, ...
1, 0.6, 0.4, 0.59, 0.38, 0.58, 0.36, ...
```
- **Tracks**: Fingertip movement over 16 frames (~0.5 seconds at 30 FPS)
- **Current samples**: ~20,000+ rows

---

## 🚀 Step-by-Step Training Guide

### **Phase 1: Data Collection**

#### **NEW: Unlimited Gesture Collection Tool** ✨

You now have a powerful data collection script that supports **unlimited gestures** (not limited to 0-9)!

**Run the tool**:
```bash
cd backend
python collect_data.py
```

**Features**:
- ✅ Collect unlimited static gestures (just type gesture name)
- ✅ Collect unlimited dynamic gestures (motion tracking)
- ✅ Automatic label management (no need to edit CSV files manually)
- ✅ Visual feedback with FPS, sample count, and motion trails
- ✅ Add more samples to existing gestures anytime

**See [DATA_COLLECTION_GUIDE.md](DATA_COLLECTION_GUIDE.md) for detailed instructions!**

---

#### **For Static Hand Signs (Keypoint Classifier)**

1. **Run the data collection tool**:
   ```bash
   python collect_data.py
   ```

2. **Press `s` key** and enter gesture name (e.g., "A", "B", "Hello")

3. **Hold hand pose** and press `s` repeatedly to save samples

4. **How much data you need**:
   - **Minimum**: 100 samples per gesture
   - **Recommended**: 300-500 samples per gesture
   - **Best**: 1000+ samples per gesture (different angles, lighting, hand positions)

3. **Tips for better data**:
   - ✅ Vary hand positions (center, left, right, top, bottom)
   - ✅ Vary distances from camera (near, far)
   - ✅ Vary lighting conditions (bright, dim)
   - ✅ Use different people's hands (if possible)
   - ✅ Vary hand rotations (slightly tilted, straight)
   - ❌ Don't collect blurry/occluded hand samples

**Example CSV row**:
```
0,0.0,0.0,0.206,-0.043,0.366,-0.181,0.484,-0.307,0.594,-0.382,...
```
- First column: Label (0 = Open, 1 = Close, etc.)
- Remaining 42 columns: Normalized landmark coordinates

---

#### **For Dynamic Gestures (Point History Classifier)**

1. **Perform the motion** (e.g., wave, swipe, circle)
2. **System tracks fingertip** (index finger tip - landmark 8) over 16 frames
3. **Press key to save** trajectory to `point_history.csv`

**Tips for better data**:
- ✅ Perform gesture at different speeds (slow, medium, fast)
- ✅ Vary gesture size (small circle, big circle)
- ✅ Start from different positions
- ✅ Use consistent starting pose (e.g., "Pointer" pose)
- ❌ Don't save incomplete gestures

---

### **Phase 2: Prepare Training Dataset**

#### **1. Check Your Data**

```bash
# Check number of samples per class
cd backend/model/keypoint_classifier
python -c "import pandas as pd; df = pd.read_csv('keypoint.csv', header=None); print(df[0].value_counts())"
```

**Good distribution example**:
```
0    1200  # Open
1    1150  # Close
2    1180  # Pointer
3    1100  # OK
```

**Bad distribution** (imbalanced):
```
0    2000  # Too many
1     500  # Too few - will underperform
2     100  # Way too few - will fail
```

#### **2. Add New Gestures**

To add "Thumbs Up" (class 4):
1. Edit `keypoint_classifier_label.csv`:
   ```
   Open
   Close
   Pointer
   OK
   Thumbs Up
   ```
2. Collect data (press key 4 during collection)
3. Update `NUM_CLASSES` in training notebook:
   ```python
   NUM_CLASSES = 5  # Was 4, now 5
   ```

---

### **Phase 3: Train the Models**

#### **For Static Hand Signs**

1. **Open the notebook**:
   ```bash
   jupyter notebook keypoint_classification.ipynb
   ```

2. **Update configuration** (Cell 4):
   ```python
   NUM_CLASSES = 4  # Change to your number of gestures
   ```

3. **Run training** (Cell 15):
   ```python
   model.fit(
       X_train,
       y_train,
       epochs=1000,           # Will stop early if no improvement
       batch_size=128,
       validation_data=(X_test, y_test),
       callbacks=[cp_callback, es_callback]
   )
   ```

4. **Expected results**:
   - **Training accuracy**: >95%
   - **Validation accuracy**: >90%
   - **If lower**: Need more data or data is inconsistent

5. **Convert to TFLite** (Cell 23):
   - Quantized model for faster inference
   - ~6KB file size (very lightweight!)

---

#### **For Dynamic Gestures**

Same process using `point_history_classification.ipynb`:

1. Open notebook
2. Update `NUM_CLASSES`
3. Train model
4. Convert to TFLite
5. Replace `.tflite` file in `backend/model/point_history_classifier/`

---

### **Phase 4: Evaluate Model Performance**

#### **1. Confusion Matrix** (Cell 20)

Example output:
```
         Predicted
Actual   0    1    2    3
  0    [120   2    0    1]  # Open: 120 correct, 2 confused with Close
  1    [  1  115   3    0]  # Close: 115 correct
  2    [  0    0  118   2]  # Pointer: Perfect!
  3    [  0    1    1  117] # OK: Good
```

**How to read**:
- Diagonal = Correct predictions
- Off-diagonal = Confusion between classes

**If you see confusion**:
- Gestures 0 and 1 confused? They might look too similar
- Solution: Collect more diverse data or redesign gestures

---

#### **2. Classification Report** (Cell 20)

```
              precision    recall  f1-score   support

           0       0.99      0.98      0.98       123
           1       0.97      0.97      0.97       119
           2       0.97      0.98      0.98       120
           3       0.98      0.98      0.98       119

    accuracy                           0.98       481
   macro avg       0.98      0.98      0.98       481
weighted avg       0.98      0.98      0.98       481
```

**Target metrics**:
- **Precision**: >90% (how many predictions were correct)
- **Recall**: >90% (how many actual gestures were detected)
- **F1-score**: >90% (balance between precision and recall)

---

### **Phase 5: Deploy & Test**

1. **Copy trained models**:
   ```bash
   # Models are auto-saved to:
   backend/model/keypoint_classifier/keypoint_classifier.tflite
   backend/model/point_history_classifier/point_history_classifier.tflite
   ```

2. **Test in real-time**:
   ```bash
   cd backend
   python app.py
   ```

3. **Verify gestures**:
   - Test each gesture you trained
   - Check confidence scores (should be >0.8 for good predictions)
   - Look for false positives/negatives

---

## 🎓 Advanced Tips for Better Models

### **1. Data Augmentation Ideas**

For static gestures:
- ✅ Rotate hand slightly during collection
- ✅ Move hand around frame
- ✅ Change hand distance from camera
- ✅ Use different people (if available)

### **2. Dealing with Low Accuracy**

| Problem | Solution |
|---------|----------|
| Model overfits (99% train, 70% val) | Collect more diverse data, increase dropout |
| Model underfits (70% train, 68% val) | Add more layers, reduce dropout, train longer |
| Specific gesture fails | Collect 2x more data for that gesture |
| Gestures confused with each other | Make gestures more distinct or collect more data |

### **3. Hyperparameter Tuning**

Try adjusting these in the notebook:

```python
# Model architecture (Cell 10)
model = tf.keras.models.Sequential([
    tf.keras.layers.Input((21 * 2, )),
    tf.keras.layers.Dropout(0.3),      # Try 0.1-0.5
    tf.keras.layers.Dense(40, activation='relu'),  # Try 20-100
    tf.keras.layers.Dropout(0.5),      # Try 0.2-0.6
    tf.keras.layers.Dense(20, activation='relu'),  # Try 10-50
    tf.keras.layers.Dense(NUM_CLASSES, activation='softmax')
])

# Training (Cell 15)
model.fit(
    X_train, y_train,
    epochs=1000,
    batch_size=64,  # Try 32, 64, 128, 256
    ...
)
```

---

## 🌟 Recommended BIM (Malaysian Sign Language) Gestures

### **Static Gestures** (Good for keypoint classifier):
1. **Alphabet letters**: A-Z (26 classes)
2. **Numbers**: 0-9 (10 classes)
3. **Common words**:
   - Hello/Hai (open palm wave position)
   - Thank you/Terima kasih
   - Yes/Ya
   - No/Tidak
   - Help/Tolong
   - Stop/Berhenti
   - OK
   - Good/Bagus

### **Dynamic Gestures** (Good for point history classifier):
1. **Wave** (Hello)
2. **Come here** (beckoning motion)
3. **Go away** (pushing motion)
4. **Circle** (asking "what?")
5. **Swipe left/right** (no/reject)
6. **Nod up/down** (yes/confirm)

---

## 📊 Dataset Quality Checklist

Before training, verify:
- [ ] At least 500 samples per gesture (1000+ recommended)
- [ ] Balanced classes (similar sample counts)
- [ ] Diverse hand positions in frame
- [ ] Various lighting conditions
- [ ] Multiple hand sizes/types (if possible)
- [ ] No duplicate/identical samples
- [ ] CSV files have correct format (label in column 0)
- [ ] No NaN or invalid values

---

## 🐛 Common Issues & Solutions

### **Issue**: "ValueError: Shapes are incompatible"
**Solution**: Check `NUM_CLASSES` matches your label file

### **Issue**: Model accuracy stuck at ~25% (random guessing)
**Solution**:
- Check data format (label must be first column)
- Verify normalization is working
- Increase training epochs

### **Issue**: Model works on training data but fails in real-time
**Solution**:
- Collect more diverse data (different angles, positions)
- Check if preprocessing in training matches preprocessing in inference
- Verify camera resolution matches training data collection

### **Issue**: Gestures confused with each other
**Solution**:
- Make gestures more visually distinct
- Collect 2x more data for confused classes
- Review samples - might have mislabeled data

---

## 📝 Summary: Your Training Workflow

```mermaid
graph TD
    A[Collect Data] --> B[Save to CSV]
    B --> C[Check Distribution]
    C --> D[Open Jupyter Notebook]
    D --> E[Set NUM_CLASSES]
    E --> F[Train Model]
    F --> G[Check Accuracy > 90%]
    G -->|No| A
    G -->|Yes| H[Convert to TFLite]
    H --> I[Test in Real-time]
    I --> J[Deploy to Flask Backend]
```

**Typical timeline**:
- Data collection: 2-4 hours per gesture
- Training: 5-15 minutes per model
- Testing & refinement: 1-2 hours
- **Total**: 1-2 days for 10-15 gestures

---

## 🎯 Recommended Next Steps

1. **Start small**: Train 5-10 common BIM gestures first
2. **Test thoroughly**: Verify >90% accuracy in real-world conditions
3. **Expand gradually**: Add 5 more gestures per iteration
4. **Document**: Keep notes on which gestures work best

---

**Good luck with your FYP training! 🚀**

*Last updated: 2025-11-21*
