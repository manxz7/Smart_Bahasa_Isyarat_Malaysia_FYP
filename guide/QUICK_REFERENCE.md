# 🚀 Quick Reference Card - Sign Language Trainer

## 📋 Essential Commands

### 1. **Collect Data** (Unlimited Gestures)
```bash
cd backend
python collect_data.py
```
- Press `s` = Static gesture
- Press `d` = Dynamic gesture
- Type gesture name when prompted
- Collect 300-500 samples per gesture

---

### 2. **Check Dataset Statistics** ⭐ NEW!
```bash
cd backend
python check_dataset.py
```

**Shows**:
- Total gestures collected
- Gesture names list
- Sample count per gesture
- Quality status (Excellent/Good/Too Few)
- Balance warnings
- Exact NUM_CLASSES for training

**Example output**:
```
✅ Total Gestures: 5
📝 Gesture Names: ['Open', 'Close', 'Pointer', 'OK', 'A']

Label    Gesture Name         Samples    Status
0        Open                 500        ✅ Excellent
1        Close                480        ✅ Good
2        Pointer              520        ✅ Excellent
3        OK                   490        ✅ Good
4        A                    350        ✅ Good
```

---

### 3. **Train Models**
```bash
# Open Jupyter notebook
jupyter notebook keypoint_classification.ipynb
```

**Update NUM_CLASSES** (Cell 4):
```python
NUM_CLASSES = 5  # Change to match your gesture count
```

**Run all cells** → Model automatically saved as `.tflite`

---

### 4. **Test Real-time**
```bash
cd backend
python app.py
```

Then open React frontend at `http://localhost:5173`

---

## 🎯 Quick Workflow

```
1. Collect Data
   ↓
2. Check Dataset ← Use check_dataset.py
   ↓
3. Train Model (update NUM_CLASSES)
   ↓
4. Test in Flask App
   ↓
5. Deploy to Frontend
```

---

## 📊 Sample Count Guidelines

| Gesture Type | Minimum | Good | Excellent |
|--------------|---------|------|-----------|
| Static | 100 | 300-500 | 1000+ |
| Dynamic | 100 | 200-300 | 500+ |

---

## 🔍 Quick Dataset Check

### Option 1: Use Checker Script (Recommended)
```bash
python check_dataset.py
```

### Option 2: Manual Check
```bash
# Count samples per class
cd model/keypoint_classifier
python -c "import pandas as pd; df = pd.read_csv('keypoint.csv', header=None); print(df[0].value_counts())"
```

### Option 3: View Labels Only
```bash
# Static gestures
cat model/keypoint_classifier/keypoint_classifier_label.csv

# Dynamic gestures
cat model/point_history_classifier/point_history_classifier_label.csv
```

---

## 🐛 Common Issues

### Camera doesn't open
```bash
python test_camera.py
```

### Check if data files exist
```bash
ls -la model/keypoint_classifier/
ls -la model/point_history_classifier/
```

### Dataset imbalanced
- Use `check_dataset.py` to identify
- Collect more samples for gestures with low counts

### Training accuracy low (<90%)
- Collect more samples (aim for 500+ per gesture)
- Check dataset balance with `check_dataset.py`
- Ensure gestures are visually distinct

---

## 📁 Important Files

| File | Purpose |
|------|---------|
| `collect_data.py` | Data collection tool |
| `check_dataset.py` | Dataset statistics viewer ⭐ |
| `keypoint_classification.ipynb` | Train static gestures |
| `point_history_classification.ipynb` | Train dynamic gestures |
| `app.py` | Flask backend server |
| `keypoint.csv` | Static gesture data |
| `point_history.csv` | Dynamic gesture data |
| `keypoint_classifier_label.csv` | Static gesture labels |
| `point_history_classifier_label.csv` | Dynamic gesture labels |

---

## 🎓 Training Checklist

Before training, check:
- [ ] Run `python check_dataset.py`
- [ ] At least 300 samples per gesture (500+ recommended)
- [ ] Balanced dataset (similar counts per gesture)
- [ ] Update NUM_CLASSES in notebook to match gesture count
- [ ] Review confusion matrix after training
- [ ] Test accuracy >90%

---

## 💡 Pro Tips

### Efficient Collection
```
Day 1: Collect 10 gestures × 500 samples = 5,000 samples
Day 2: Collect 10 more gestures
Day 3: Train and test
```

### Check Progress Anytime
```bash
python check_dataset.py  # See current status
```

### Add More Samples to Existing Gesture
```
Press 's' → Type SAME gesture name → Keep collecting
```

### Quick Test After Collection
```bash
# 1. Check what you have
python check_dataset.py

# 2. If looks good, train immediately
jupyter notebook keypoint_classification.ipynb
```

---

## 🌟 Recommended BIM Gestures

**Start with these 10 common gestures**:
```
1. Hello (Hai)
2. Thank_You (Terima_Kasih)
3. Yes (Ya)
4. No (Tidak)
5. Good (Bagus)
6. Stop (Berhenti)
7. Help (Tolong)
8. Please (Tolong)
9. I (Saya)
10. You (Awak)
```

Collect 500 samples each = 5,000 total samples
Time: ~3-4 hours

---

## 📞 Need Help?

### Check Documentation
- [UNLIMITED_GESTURES_SUMMARY.md](UNLIMITED_GESTURES_SUMMARY.md) - Quick overview
- [DATA_COLLECTION_GUIDE.md](DATA_COLLECTION_GUIDE.md) - Complete guide
- [TRAINING_GUIDE.md](TRAINING_GUIDE.md) - Training instructions

### Quick Diagnosis
```bash
# 1. Check dataset
python check_dataset.py

# 2. Test camera
python test_camera.py

# 3. Check Flask backend
python app.py
```

---

**Last updated**: 2025-11-21
