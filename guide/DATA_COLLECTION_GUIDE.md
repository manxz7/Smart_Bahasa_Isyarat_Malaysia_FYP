# 📸 Data Collection Guide - Unlimited Gestures

## 🎯 Overview

The new **`collect_data.py`** script allows you to collect **unlimited gestures** (not limited to 0-9 keys). You can add as many BIM sign language gestures as you want!

---

## 🚀 Quick Start

### 1. Run the Data Collection Tool

```bash
cd backend
python collect_data.py
```

### 2. You'll see this interface:

```
============================================================
🎥 Data Collection Tool Started
============================================================
📊 Existing Static Gestures (4): ['Open', 'Close', 'Pointer', 'OK']
📊 Existing Dynamic Gestures (4): ['Stop', 'Clockwise', 'Counter Clockwise', 'Move']
============================================================

💡 Instructions:
   1. Press 's' to collect static gesture (hand pose)
   2. Press 'd' to collect dynamic gesture (hand movement)
   3. Enter gesture name in terminal when prompted
   4. Press same key again to save each sample
   5. Press ESC to quit
```

---

## 📝 How to Collect Static Gestures (Hand Poses)

**Examples**: Alphabet letters (A-Z), Numbers (0-9), Common words (Hello, Thank you)

### Step-by-Step:

1. **Press `s`** key in the camera window
2. **Enter gesture name** in terminal:
   ```
   Enter gesture name (or existing name to add more samples): A
   ```
3. **Hold your hand pose** in front of camera
4. **Press `s` repeatedly** to save samples
   - Each press = 1 sample saved
   - Collect **at least 100-500 samples** per gesture
   - Move your hand to different positions/angles between samples
5. **Press `s` again** to start a new gesture
6. **Repeat** for all gestures you want

### Tips for Better Data:
- ✅ **Vary positions**: Center, left, right, top, bottom of frame
- ✅ **Vary distances**: Near camera, far from camera
- ✅ **Vary angles**: Slightly rotated, straight-on
- ✅ **Vary lighting**: Bright, dim, different backgrounds
- ✅ **Stay consistent**: Keep hand pose the same within each gesture
- ❌ **Avoid blurry/occluded** hands

### Example Session:

```bash
Press 's' → Type "A" → Hold A pose → Press 's' 500 times
Press 's' → Type "B" → Hold B pose → Press 's' 500 times
Press 's' → Type "C" → Hold C pose → Press 's' 500 times
...
```

---

## 🎬 How to Collect Dynamic Gestures (Hand Movements)

**Examples**: Wave, Swipe, Circle, Beckoning, Pointing motion

### Step-by-Step:

1. **Press `d`** key in the camera window
2. **Enter gesture name** in terminal:
   ```
   Enter gesture name (or existing name to add more samples): Wave
   ```
3. **Perform the motion** smoothly
   - The system tracks your index fingertip (pink trail on screen)
   - System collects 16 frames of movement (~0.5 seconds at 30 FPS)
4. **Press `d`** when motion is complete to save
5. **Repeat the motion** and press `d` again
   - Collect **at least 100-300 samples** per gesture
6. **Press `d` again** to start a new gesture

### Tips for Better Data:
- ✅ **Consistent starting pose**: Start with same hand shape (e.g., "Pointer")
- ✅ **Vary speed**: Slow, medium, fast motions
- ✅ **Vary size**: Small circles, big circles
- ✅ **Vary positions**: Perform motion in different areas of frame
- ✅ **Smooth motions**: Avoid jerky movements
- ❌ **Avoid incomplete motions**: Let motion finish before pressing `d`

### Example Session:

```bash
Press 'd' → Type "Wave" → Wave hand → Press 'd' → Repeat 300 times
Press 'd' → Type "Circle_CW" → Draw clockwise circle → Press 'd' → Repeat 300 times
Press 'd' → Type "Swipe_Left" → Swipe left → Press 'd' → Repeat 300 times
...
```

---

## 📊 Recommended BIM Gestures to Collect

### **Static Gestures** (Keypoint Classifier)

#### Alphabet (26 gestures):
```
A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U, V, W, X, Y, Z
```

#### Numbers (10 gestures):
```
0, 1, 2, 3, 4, 5, 6, 7, 8, 9
```

#### Common Words (15+ gestures):
```
Hello (Hai)
Thank_You (Terima_Kasih)
Please (Tolong)
Yes (Ya)
No (Tidak)
Good (Bagus)
Bad (Buruk)
Help (Tolong)
Stop (Berhenti)
Go (Pergi)
Come (Mari)
I (Saya)
You (Awak)
Love (Sayang)
Family (Keluarga)
```

**Total**: ~50+ static gestures

---

### **Dynamic Gestures** (Point History Classifier)

#### Common Motions (10+ gestures):
```
Wave (Lambai)
Come_Here (Mari_Sini)
Go_Away (Pergi)
Circle_Clockwise (Bulatan_Ikut_Jam)
Circle_Counter (Bulatan_Lawan_Jam)
Swipe_Left (Tolak_Kiri)
Swipe_Right (Tolak_Kanan)
Point_Up (Tunjuk_Atas)
Point_Down (Tunjuk_Bawah)
Shake_No (Geleng)
Nod_Yes (Angguk)
```

**Total**: ~10-15 dynamic gestures

---

## 🎓 Best Practices

### How Many Samples Should I Collect?

| Samples per Gesture | Quality | Model Accuracy |
|---------------------|---------|----------------|
| 50-100 | Minimum | ~70-80% |
| 100-500 | Good | ~85-90% |
| 500-1000 | Better | ~90-95% |
| 1000+ | Best | ~95-98% |

**Recommendation**: Start with **300-500 samples per gesture** for good results.

---

### Collecting Data Efficiently

**Method 1: Batch Collection** (Recommended)
```
Day 1: Collect A-Z (26 gestures × 500 samples = 13,000 samples)
Day 2: Collect 0-9 + common words (25 gestures × 500 samples)
Day 3: Collect dynamic gestures (10 gestures × 300 samples)
```

**Method 2: Iterative Collection**
```
Week 1: Collect 10 most common gestures → Train → Test
Week 2: Add 10 more gestures → Retrain
Week 3: Add remaining gestures → Final training
```

---

### Adding More Samples to Existing Gestures

If you want to improve accuracy for specific gestures:

1. **Press `s` or `d`** (depending on type)
2. **Type the SAME gesture name** (exact match)
3. **Collect more samples** - they'll be added to existing data
4. **Retrain the model** to benefit from new samples

Example:
```bash
# You already have 300 samples for "A"
Press 's' → Type "A" → Collect 200 more samples
# Now you have 500 total samples for "A"
```

---

## 🔍 Checking Your Data

### Easy Way: Use the Dataset Checker Script ✨

**NEW! Quick and easy way to see all your gestures:**

```bash
cd backend
python check_dataset.py
```

**Example output**:
```
======================================================================
🔍 SIGN LANGUAGE DATASET STATISTICS
======================================================================
📊 STATIC GESTURES (Keypoint Classifier)
======================================================================

✅ Total Gestures: 5
📝 Gesture Names: ['Open', 'Close', 'Pointer', 'OK', 'A']

📈 Sample Distribution:
----------------------------------------------------------------------
Label    Gesture Name         Samples    Status
----------------------------------------------------------------------
0        Open                 500        ✅ Excellent
1        Close                480        ✅ Good
2        Pointer              520        ✅ Excellent
3        OK                   490        ✅ Good
4        A                    350        ✅ Good
----------------------------------------------------------------------
TOTAL                         2340
----------------------------------------------------------------------

💡 Recommendations:
   • Average samples per gesture: 468
   ✅ Good sample count! Can improve by collecting up to 500 per gesture
```

This script shows:
- ✅ Total number of gestures
- ✅ Gesture names
- ✅ Sample count per gesture
- ✅ Status indicator (Excellent/Good/Too Few)
- ✅ Recommendations for improvement
- ✅ Dataset balance warnings
- ✅ Exact NUM_CLASSES value to use in training

---

### Manual Way (Advanced):

1. **Check sample counts**:
   ```bash
   cd backend/model/keypoint_classifier
   python -c "import pandas as pd; df = pd.read_csv('keypoint.csv', header=None); print(df[0].value_counts())"
   ```

   **Good output**:
   ```
   0    500  # A
   1    500  # B
   2    500  # C
   3    500  # D
   ...
   ```

   **Bad output** (imbalanced):
   ```
   0    2000  # Too many
   1     100  # Too few
   2      50  # Way too few
   ```

2. **Check label files**:
   ```bash
   cat model/keypoint_classifier/keypoint_classifier_label.csv
   ```

   Should show:
   ```
   A
   B
   C
   D
   ...
   ```

---

## 🐛 Troubleshooting

### Issue: Camera doesn't open
**Solution**:
```bash
# Test camera first
python test_camera.py
```

### Issue: Gesture name with spaces doesn't work
**Solution**: Use underscores instead
```
❌ "Thank You"
✅ "Thank_You"
```

### Issue: Too many samples collected by accident
**Solution**: Delete rows from CSV file or use pandas:
```python
import pandas as pd
df = pd.read_csv('model/keypoint_classifier/keypoint.csv', header=None)
# Keep only first 500 samples per class
df_balanced = df.groupby(0).head(500)
df_balanced.to_csv('model/keypoint_classifier/keypoint.csv', header=False, index=False)
```

### Issue: "No module named 'utils'"
**Solution**: Make sure you're running from `backend/` directory:
```bash
cd backend
python collect_data.py
```

---

## 📈 After Data Collection

### 1. Train Your Models

**For Static Gestures**:
```bash
jupyter notebook keypoint_classification.ipynb
```

Update `NUM_CLASSES` to match your gesture count:
```python
NUM_CLASSES = 26  # Change from 4 to however many gestures you have
```

**For Dynamic Gestures**:
```bash
jupyter notebook point_history_classification.ipynb
```

Update `NUM_CLASSES`:
```python
NUM_CLASSES = 10  # Change from 4 to however many gestures you have
```

### 2. Test in Real-time

```bash
python app.py
```

Then open your React frontend to test the translator!

---

## 🎯 Sample Timeline

**Goal**: Collect 30 BIM gestures (20 static + 10 dynamic)

| Day | Task | Time | Samples |
|-----|------|------|---------|
| 1 | Collect 10 static gestures (A-J) | 2-3 hours | 5,000 |
| 2 | Collect 10 static gestures (K-T) | 2-3 hours | 5,000 |
| 3 | Collect 10 static gestures (U-Z + numbers) | 2-3 hours | 5,000 |
| 4 | Collect 10 dynamic gestures | 2-3 hours | 3,000 |
| 5 | Train both models | 1 hour | - |
| 6 | Test & refine | 2 hours | - |

**Total**: ~6 days to fully trained system with 30 gestures!

---

## ✅ Quality Checklist

Before training, make sure:
- [ ] At least 300 samples per gesture (500+ recommended)
- [ ] All gesture names are clear and consistent (use underscores for spaces)
- [ ] Samples are diverse (different positions, angles, lighting)
- [ ] No duplicate or mislabeled samples
- [ ] Label CSV files are updated correctly
- [ ] Balanced distribution (similar sample counts per class)

---

## 🌟 Pro Tips

1. **Use descriptive names**: `Thank_You_BIM` instead of just `Thanks`
2. **Keep a gesture log**: Write down which gestures you've collected
3. **Take breaks**: Your hand will get tired after 500 samples!
4. **Get help**: Ask friends/family to contribute samples for diversity
5. **Test early**: Train model with 10 gestures first before collecting all 50
6. **Backup your data**: Copy CSV files regularly

---

**Happy collecting! 🚀**

*Last updated: 2025-11-21*
