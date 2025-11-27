# 📹 Camera Settings Guide

## Current Settings

**File**: `collect_data.py` (lines 236-237)

```python
cap_width = 1280   # Camera resolution width
cap_height = 720   # Camera resolution height
```

**Window**: Resizable (you can drag corners to resize)

---

## Common Resolutions

| Name | Width x Height | Good For |
|------|----------------|----------|
| **720p HD** (current) | 1280 x 720 | Most laptops, good balance |
| **1080p Full HD** | 1920 x 1080 | Large monitors, very detailed |
| **480p SD** | 640 x 480 | Older/slower computers |
| **VGA** | 640 x 480 | Very low performance |
| **SVGA** | 800 x 600 | Low performance |
| **XGA** | 1024 x 768 | Medium performance |

---

## How to Change Resolution

### Option 1: Edit the File

1. Open `backend/collect_data.py`
2. Find lines 236-237:
   ```python
   cap_width = 1280  # Change this
   cap_height = 720  # Change this
   ```
3. Change to your preferred resolution
4. Save and run again

### Option 2: Make it Bigger (1080p)

Change to:
```python
cap_width = 1920
cap_height = 1080
```

### Option 3: Make it Smaller (480p)

Change to:
```python
cap_width = 640
cap_height = 480
```

---

## Window Size Tips

### 1. **Drag to Resize** (Easiest!)
- Just drag any corner of the window
- No code changes needed!
- Window remembers your size

### 2. **Start Fullscreen**
Add after line 278:
```python
cv.setWindowProperty(window_name, cv.WND_PROP_FULLSCREEN, cv.WINDOW_FULLSCREEN)
```

### 3. **Custom Window Size**
Change line 278:
```python
cv.resizeWindow(window_name, 1600, 900)  # Your custom size
```

---

## Performance Issues?

If camera is slow/laggy:

### Solution 1: Lower Resolution
```python
cap_width = 640   # Lower = faster
cap_height = 480
```

### Solution 2: Reduce Processing
The script already runs at ~30 FPS, which is optimal.

---

## Camera Not Detected?

### Check Available Cameras:
```python
# Try different camera IDs
cap_device = 0  # Default (usually built-in webcam)
cap_device = 1  # External USB webcam
cap_device = 2  # Second external camera
```

### Test All Cameras:
```bash
cd backend
python test_camera.py
```

---

## Summary

| Setting | Current | Change in Line |
|---------|---------|----------------|
| Resolution | 1280x720 | Lines 236-237 |
| Window Mode | Resizable | Line 277 |
| Window Size | 1280x720 | Line 278 |
| Camera ID | 0 | Line 235 |

**Tip**: Window is now resizable - just drag the corner! 🖱️

---

**Last updated**: 2025-11-21
