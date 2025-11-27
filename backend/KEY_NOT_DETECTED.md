# 🔑 Troubleshooting: Keys Not Detected

## ⚠️ Problem: Pressing 'n' (or any key) does nothing

### **Root Cause:**
OpenCV windows only capture keyboard input when the **window has focus** (is active/clicked).

---

## ✅ Solution

### **MUST DO BEFORE PRESSING ANY KEY:**

1. **Click on the camera window** with your mouse
2. Make sure the window border is highlighted/active
3. **THEN** press your key ('n', 's', 'd', ESC)

---

## 🎯 Quick Test

### Test if window has focus:

```
Step 1: Run collect.bat
        ↓
Step 2: Camera window opens
        ↓
Step 3: >>> CLICK THE CAMERA WINDOW <<<
        ↓
Step 4: Press 'n'
        ↓
Step 5: ✅ Should see: "[DEBUG] 'n' key detected!"
```

---

## 🖼️ Visual Indicators

### On the camera window (bottom), you'll see:

```
>>> CLICK THIS WINDOW FIRST before pressing keys! <<<
Press 'n' = NEW gesture | ESC = Quit
```

**This bright yellow text reminds you to click the window first!**

---

## 🐛 Debugging

### If 'n' still not working after clicking window:

1. **Check Terminal Output**
   - When you press 'n', you should see:
   ```
   [DEBUG] 'n' key detected! Starting new gesture setup...
   ```
   - If you don't see this, the window doesn't have focus

2. **Try Alt+Tab**
   - Press Alt+Tab to switch to camera window
   - Or click directly on the window

3. **Check Window State**
   - Make sure window is not minimized
   - Window should be visible and in front

---

## 💡 Why This Happens

**Technical Explanation:**

OpenCV's `cv.waitKey()` function only captures keyboard events when:
- The OpenCV window is the **active/focused window**
- The window is created with `cv.namedWindow()`
- The window is visible (not minimized)

This is standard behavior for all OpenCV applications!

---

## 🎮 All Keys That Need Window Focus

| Key | Function | Needs Focus? |
|-----|----------|--------------|
| **n** | NEW gesture setup | ✅ Yes |
| **s** | SAVE static sample | ✅ Yes |
| **d** | SAVE dynamic motion | ✅ Yes |
| **ESC** | Quit program | ✅ Yes |

**ALL KEYS** require the camera window to be active/focused!

---

## ✅ Best Practice Workflow

```
1. Run: collect.bat
   ↓
2. Camera window opens
   ↓
3. >>> IMMEDIATELY CLICK THE WINDOW <<<
   ↓
4. Keep window focused during collection
   ↓
5. Only switch to terminal when:
   - Prompted to enter gesture type (s/d)
   - Prompted to enter gesture name
   ↓
6. After entering name, CLICK WINDOW AGAIN
   ↓
7. Now press 's' or 'd' to save samples
```

---

## 📝 Quick Checklist

Before pressing ANY key, make sure:
- ✅ Camera window is visible
- ✅ Window is not minimized
- ✅ You clicked the window (mouse cursor clicked inside)
- ✅ Window border is highlighted (active)
- ✅ You see the camera feed updating

**Then press your key!**

---

## 🔄 Alternative: Keep Window Always on Top (Optional)

If you want the window to stay in front, add this to `collect_data.py` after line 284:

```python
cv.setWindowProperty(window_name, cv.WND_PROP_TOPMOST, 1)
```

This keeps the camera window always on top of other windows.

---

## ⚠️ Common Mistakes

### ❌ Mistake 1: Pressing key while terminal is active
**Solution**: Click camera window first!

### ❌ Mistake 2: Window minimized
**Solution**: Restore window, then click it

### ❌ Mistake 3: Pressing key immediately after entering name
**Solution**: After typing name in terminal, click camera window again!

### ❌ Mistake 4: Multiple monitors - window on wrong screen
**Solution**: Find the camera window and click it

---

## 🎯 Summary

**The #1 rule:**

```
╔════════════════════════════════════════════╗
║  ALWAYS CLICK THE CAMERA WINDOW FIRST!   ║
║      BEFORE PRESSING ANY KEY!            ║
╚════════════════════════════════════════════╝
```

That's it! Once you click the window, all keys will work! 🎉

---

**Last updated**: 2025-11-23
