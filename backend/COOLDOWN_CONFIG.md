# ⏱️ Gesture Detection Cooldown Configuration

## What is Cooldown?

**Cooldown** prevents the same gesture from being detected multiple times in rapid succession.

### Without Cooldown (Problem):
```
You show "A" → Detected "A"
               → Detected "A" again (0.1s later)
               → Detected "A" again (0.2s later)
               → Detected "A" again (0.3s later)
               ...30 times in 3 seconds!
```

### With Cooldown (Solution):
```
You show "A" → Detected "A" ✅
               → [Cooldown 1.5s]
               → Ignoring detections...
You change to "B" → Detected "B" ✅ (immediate, different gesture)
                   → [Cooldown 1.5s]
```

---

## 🎯 Current Settings

**File:** `backend/camera_module.py` (Line 243)

```python
COOLDOWN_SECONDS = 1.5  # Wait 1.5 seconds before detecting same gesture again
```

---

## ⚙️ How to Change Cooldown Time

### Method 1: Edit the File (Recommended)

1. Open [camera_module.py](camera_module.py)
2. Find line 243:
   ```python
   COOLDOWN_SECONDS = 1.5
   ```
3. Change to your preferred value:
   ```python
   # Examples:
   COOLDOWN_SECONDS = 1.0   # Fast (1 second)
   COOLDOWN_SECONDS = 1.5   # Medium (1.5 seconds) ← Current
   COOLDOWN_SECONDS = 2.0   # Slow (2 seconds)
   COOLDOWN_SECONDS = 0.5   # Very fast (0.5 seconds)
   COOLDOWN_SECONDS = 0     # No cooldown (not recommended!)
   ```
4. Save and restart your Flask app

---

## 💡 Recommended Values

| Use Case | Cooldown | Description |
|----------|----------|-------------|
| **Fast sign language** | 0.8 - 1.0s | Quick gestures, minimal delay |
| **Normal use** (recommended) | 1.5 - 2.0s | Balance between speed and accuracy |
| **Learning/Demo** | 2.0 - 3.0s | Slow, clear detections for showing |
| **Real-time chat** | 1.0 - 1.5s | Fast enough for conversation |

---

## 🎮 How Cooldown Works

### Behavior Rules:

1. **First Detection:**
   - Gesture "A" detected → ✅ Sent to frontend
   - Timer starts (1.5s countdown)

2. **Same Gesture (within cooldown):**
   - Gesture "A" detected again (0.5s later)
   - ❌ Ignored (still in cooldown)
   - On-screen shows: "Cooldown: 1.0s"

3. **Different Gesture (immediate):**
   - Gesture "B" detected
   - ✅ Sent immediately (different gesture, no wait!)
   - New timer starts for "B"

4. **Same Gesture (after cooldown):**
   - Gesture "A" detected (2.0s later)
   - ✅ Sent to frontend (cooldown finished!)
   - Timer resets

---

## 📊 Visual Feedback

### On-Screen Display:

```
┌──────────────────────────────────┐
│ FPS: 30.5                       │
│ Cooldown: 1.2s  ← Shows timer!  │
│                                  │
│ Sign: A                          │
│ Gesture: Stop                    │
└──────────────────────────────────┘
```

When cooldown is active, you'll see **"Cooldown: X.Xs"** on screen in orange.

---

## 🧪 Testing Different Values

### Test Scenario: Switch between "A" and "B" gestures

```bash
cd backend
python app.py
# Open http://localhost:5173 in browser
```

**Try these values:**

### COOLDOWN_SECONDS = 0.5 (Very Fast)
```
Show A → Detected!
(0.5s) → Can detect A again
Switch to B → Detected immediately!

Pros: Very responsive
Cons: Might detect same gesture too many times
```

### COOLDOWN_SECONDS = 1.5 (Recommended)
```
Show A → Detected!
(1.5s) → Can detect A again
Switch to B → Detected immediately!

Pros: Good balance, prevents spam
Cons: Slightly slower for repeated gestures
```

### COOLDOWN_SECONDS = 3.0 (Slow)
```
Show A → Detected!
(3.0s) → Can detect A again
Switch to B → Detected immediately!

Pros: Very clear, no spam
Cons: Feels slow if you want to repeat gestures
```

---

## 🎯 Example Use Cases

### Use Case 1: Sign Language Translation
**Best setting:** `1.0 - 1.5 seconds`
```python
COOLDOWN_SECONDS = 1.2
```
- Fast enough for natural signing
- Prevents word repetition
- Good for full sentences

### Use Case 2: Gesture Controls (e.g., Games)
**Best setting:** `0.5 - 1.0 seconds`
```python
COOLDOWN_SECONDS = 0.8
```
- Quick response for gaming
- Still prevents accidental double-triggers
- Feels responsive

### Use Case 3: Demo/Teaching
**Best setting:** `2.0 - 3.0 seconds`
```python
COOLDOWN_SECONDS = 2.5
```
- Clear, slow detections
- Easy to see each gesture
- Good for presentations

### Use Case 4: Real-time Chat
**Best setting:** `1.0 - 1.5 seconds`
```python
COOLDOWN_SECONDS = 1.0
```
- Fast for conversation flow
- Prevents message spam
- Natural pacing

---

## ⚠️ Important Notes

### Note 1: Different Gestures = No Wait
Cooldown only applies to the **same gesture**. If you change gestures, it detects immediately!

```
Show A → Detected A ✅
       → [Cooldown for A: 1.5s]
Show B → Detected B ✅ (immediate!)
       → [Cooldown for B: 1.5s]
Show A → Detected A ✅ (immediate, cooldown finished!)
```

### Note 2: Restart Required
After changing `COOLDOWN_SECONDS`, you must restart the Flask server:
```bash
# Stop server (Ctrl+C)
python app.py  # Start again
```

### Note 3: Too Low = Spam
If cooldown is too low (e.g., 0.1s), you might get:
```
A A A A A A A A A A  ← Too many detections!
```

### Note 4: Too High = Slow
If cooldown is too high (e.g., 5s), you might miss gestures:
```
Show A → Detected
Show A → (Ignored, still in cooldown)
Show A → (Ignored, still in cooldown)
Show A → (Finally detected, 5s later)
```

---

## 🔧 Advanced: Per-Gesture Cooldown

If you want different cooldown for different gestures, modify `camera_module.py`:

```python
# Example: Different cooldowns per gesture
COOLDOWN_MAP = {
    'A': 1.0,
    'B': 1.5,
    'Wave': 2.0,
    'Stop': 0.8,
}

# Get cooldown for current gesture
cooldown = COOLDOWN_MAP.get(hand_sign_text, 1.5)  # Default 1.5s
```

---

## 📈 Performance Impact

Cooldown has **ZERO performance impact**!

- It's just a simple time comparison
- No extra processing
- No FPS reduction
- Same CPU/GPU usage

---

## Summary

✅ **Added cooldown feature to prevent rapid re-detection**

**Current setting:** 1.5 seconds (line 243 in camera_module.py)

**How to change:**
1. Edit `camera_module.py` line 243
2. Change `COOLDOWN_SECONDS = 1.5` to your preferred value
3. Restart Flask server

**Recommended:** 1.0 - 2.0 seconds for most use cases

**Visual indicator:** Shows "Cooldown: X.Xs" on screen when active

---

**Last updated**: 2025-11-23
