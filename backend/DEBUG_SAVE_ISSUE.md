# 🐛 Debug: Save Not Working

## What to Check

### Run with Debug Mode

```bash
cd backend
collect.bat
```

### Test Scenario:
1. Press 'n'
2. Type: s
3. Enter name: TEST
4. Show hand to camera
5. Press 's'

### What You Should See:

```
[DEBUG] 's' pressed - Mode: STATIC, Gesture: TEST, Hand: True
[DEBUG] Inside save block - About to save!
[DEBUG] Label num: X, Gesture: TEST
   ✅ Saved sample #1 for 'TEST'
```

---

## Possible Issues:

### Issue 1: 's' Key Not Detected
**Symptoms**: No `[DEBUG] 's' pressed` message

**Solution**: Window not in focus
- Click on camera window
- Try pressing 's' again

---

### Issue 2: Mode Not STATIC
**Symptoms**: `[DEBUG] 's' pressed - Mode: READY`

**Solution**: Didn't set up properly
1. Press 'n' first
2. Type 's' for static
3. Enter gesture name
4. THEN press 's' to save

---

### Issue 3: No Hand Detected
**Symptoms**: `[DEBUG] ... Hand: False`

**Solution**: Camera can't see hand
- Show hand to camera
- Wait for green bounding box
- Wait for "HAND DETECTED" (green)
- Then press 's'

---

### Issue 4: Gesture Name is "None"
**Symptoms**: `Gesture: None`

**Solution**: Name not set
- Press 'n' to start
- Enter a proper gesture name

---

## Quick Test

Run this simple test:

```bash
cd backend
python test_save.py
```

Should create `test_output.csv` with test data.

---

## Manual Verification

Check if file is being written:

```bash
# Check last line of CSV
tail -1 model/keypoint_classifier/keypoint.csv

# Count total lines
wc -l model/keypoint_classifier/keypoint.csv
```

Or in Python:

```python
import pandas as pd
df = pd.read_csv('model/keypoint_classifier/keypoint.csv', header=None)
print(f"Total samples: {len(df)}")
print(f"Last few rows:")
print(df.tail())
```

---

## Common Problems:

### Problem 1: Window Not in Focus
- Camera window must be active
- Click on window before pressing keys

### Problem 2: Typing in Terminal
- Don't type in terminal during collection
- Only type when prompted for name

### Problem 3: Wrong Mode
- Make sure you see "Mode: STATIC" on screen
- If it says "Mode: READY", press 'n' first

### Problem 4: Hand Detection
- Screen must show "HAND DETECTED" (green)
- If red "NO HAND", show hand to camera

---

## Step-by-Step Test:

```
1. Run: collect.bat
   ✅ Camera window opens

2. Press 'n'
   ✅ Terminal asks: "Gesture type:"

3. Type: s
   ✅ Terminal asks: "Enter gesture name:"

4. Type: TEST
   ✅ Terminal shows: "STATIC MODE: 'TEST'"

5. Show hand to camera
   ✅ Screen shows: "HAND DETECTED" (green)
   ✅ Green box around hand

6. Press 's'
   ✅ Terminal shows: "[DEBUG] 's' pressed..."
   ✅ Terminal shows: "[DEBUG] Inside save block..."
   ✅ Terminal shows: "✅ Saved sample #1"

7. Check file:
   cd backend
   python check_dataset.py
   ✅ Should show TEST gesture with 1+ samples
```

---

## Still Not Working?

Send me the exact debug output you see when you:
1. Press 'n'
2. Type 's'
3. Enter name 'TEST'
4. Show hand
5. Press 's'

I need to see ALL the terminal messages!

---

**Last updated**: 2025-11-21
