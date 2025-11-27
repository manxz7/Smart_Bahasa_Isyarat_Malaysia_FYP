# 🗑️ Delete Gesture Guide

## How to Delete a Gesture from Your Dataset

### Quick Method (Easiest!)

```bash
cd backend
delete.bat
```

**OR**

```bash
cd backend
venv\Scripts\python.exe delete_gesture.py
```

---

## 📋 Step-by-Step Example

### Example: Delete "TEST" gesture

```
Step 1: Run delete.bat
        ↓
Step 2: Tool shows all gestures:

        📋 STATIC GESTURES:
           0. A
           1. B
           2. C
           3. TEST

        📋 DYNAMIC GESTURES:
           0. Wave
           1. Swipe
        ↓
Step 3: Choose type:
        Delete from (s=static, d=dynamic): s
        ↓
Step 4: Enter gesture number:
        Enter gesture number to delete: 3
        ↓
Step 5: Confirm deletion:
        ⚠️  Delete 'TEST' and all its samples? (yes/no): yes
        ↓
Step 6: ✅ Done!

        🗑️  Deleting 'TEST'...
           ✅ Deleted 150 samples from dataset
           ✅ Reassigned label numbers
           ✅ Labels saved

        ✅ Successfully deleted 'TEST'!
        📊 Remaining static gestures: ['A', 'B', 'C']
```

---

## ⚠️ IMPORTANT: After Deletion

### You MUST retrain your model!

1. **Open training notebook:**
   - For static gestures: `keypoint_classification.ipynb`
   - For dynamic gestures: `point_history_classification.ipynb`

2. **Update NUM_CLASSES:**
   ```python
   # If you had 4 gestures and deleted 1:
   NUM_CLASSES = 3  # Update to new count!
   ```

3. **Retrain:**
   - Click **"Restart & Run All"**
   - Wait for training to complete
   - New model will be saved

---

## 🎯 What the Delete Tool Does

### 1. **Shows All Gestures**
Lists both static and dynamic gestures with their numbers

### 2. **Deletes Samples**
Removes ALL training samples for that gesture from the CSV

### 3. **Updates Labels**
Removes gesture from the label list

### 4. **Reassigns Numbers**
Shifts label numbers down to keep them sequential
```
Before deletion:        After deleting "B":
0. A                   0. A
1. B  ← Delete this    1. C  ← Was 2, now 1
2. C                   2. D  ← Was 3, now 2
3. D
```

---

## 💡 Use Cases

### Use Case 1: Delete Test Gesture
You created "TEST" for testing, now you want to remove it:
```bash
delete.bat
→ Choose 's' for static
→ Enter gesture number
→ Type 'yes' to confirm
```

### Use Case 2: Delete Wrong Gesture
You accidentally collected wrong samples for a gesture:
```bash
# Option 1: Delete and recollect
delete.bat  # Delete wrong gesture
collect.bat # Collect it again correctly

# Option 2: Just add more correct samples
collect.bat # Press 'n', enter same name, collect 500+ samples
# The new samples will be added to existing ones
```

### Use Case 3: Simplify Dataset
You have too many gestures and want to focus on fewer:
```bash
delete.bat  # Delete gesture 1
delete.bat  # Delete gesture 2
delete.bat  # Delete gesture 3
# Then retrain with remaining gestures
```

---

## 🔍 Check What Was Deleted

After deletion, verify with:

```bash
check.bat
```

Should show updated gesture count and samples.

---

## ⚠️ Safety Features

### 1. **Confirmation Required**
You must type "yes" to confirm deletion (prevents accidents)

### 2. **Shows Sample Count**
Tells you how many samples will be deleted

### 3. **No Undo!**
Once deleted, samples are gone forever
- **Tip**: Backup your CSV files before deleting:
  ```bash
  copy model\keypoint_classifier\keypoint.csv keypoint_backup.csv
  ```

---

## 🐛 Troubleshooting

### Problem: "No gestures found in dataset!"
**Solution**: You haven't collected any gestures yet. Use `collect.bat` first.

### Problem: "Invalid gesture number!"
**Solution**: Enter a number from the list shown (0, 1, 2, etc.)

### Problem: Deleted wrong gesture by accident
**Solution**:
1. If you have a backup CSV, restore it
2. Otherwise, recollect the gesture with `collect.bat`

### Problem: Model still detects deleted gesture
**Solution**: You forgot to retrain! Open the notebook and click "Restart & Run All"

---

## 📊 Complete Workflow

### Example: Managing Your Dataset

```bash
# 1. Check current gestures
check.bat

# 2. Collect new gestures
collect.bat

# 3. Check again
check.bat

# 4. Delete unwanted ones
delete.bat

# 5. Balance dataset
balance.bat

# 6. Final check
check.bat

# 7. Train model
# Open keypoint_classification.ipynb
# Update NUM_CLASSES
# Click "Restart & Run All"
```

---

## 🎓 Pro Tips

### Tip 1: Backup Before Deletion
```bash
cd backend\model\keypoint_classifier
copy keypoint.csv keypoint_backup.csv
```

### Tip 2: Delete Multiple Gestures
Run `delete.bat` multiple times:
```bash
delete.bat  # Delete first gesture
delete.bat  # Delete second gesture
delete.bat  # Delete third gesture
```
**NOTE**: After each deletion, numbers shift down!

### Tip 3: Keep Test Gestures Separate
Don't add test gestures to your main dataset. Use a separate test CSV.

### Tip 4: Document Your Gestures
Keep a list of what each gesture means:
```
A - Letter A in sign language
B - Letter B in sign language
Wave - Waving goodbye
...
```

---

## 🚀 Quick Reference

| Task | Command |
|------|---------|
| **Delete gesture** | `delete.bat` |
| **Check gestures** | `check.bat` |
| **Collect gestures** | `collect.bat` |
| **Balance dataset** | `balance.bat` |
| **Train model** | Open `.ipynb`, update NUM_CLASSES, "Restart & Run All" |

---

## ⚙️ Technical Details

### Files Modified:
- `model/keypoint_classifier/keypoint.csv` - Training samples removed
- `model/keypoint_classifier/keypoint_classifier_label.csv` - Label removed
- `model/point_history_classifier/point_history.csv` - Training samples removed
- `model/point_history_classifier/point_history_classifier_label.csv` - Label removed

### How Label Reassignment Works:
```python
# If you delete label 1 from [A, B, C, D]:
# All samples with label 2 → become label 1
# All samples with label 3 → become label 2
# Result: [A, C, D] with labels [0, 1, 2]
```

This keeps label numbers sequential (0, 1, 2, 3...) as required by the model.

---

**Last updated**: 2025-11-23
