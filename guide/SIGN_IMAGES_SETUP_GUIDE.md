# Sign Images Setup Guide

This guide explains how to add gesture images to the Learning Mode.

## Folder Structure

```
frontend/public/sign-images/
├── static/         # Static hand gestures (no movement)
│   ├── A.png
│   ├── B.png
│   ├── C.png
│   └── ...
└── dynamic/        # Dynamic gestures (with movement)
    ├── SALAM.png
    ├── TERIMA KASIH.png
    ├── TOLONG.png
    ├── YA.png
    └── TIDAK.png
```

## Image Requirements

### File Format
- **Format**: PNG (recommended) or JPG
- **Naming**: Uppercase, matching gesture name
  - Alphabet: `A.png`, `B.png`, `C.png`, etc.
  - Words: `SALAM.png`, `TERIMA KASIH.png`, etc.

### Image Specifications
- **Size**: 400-800px width recommended
- **Aspect Ratio**: Portrait (3:4 or similar)
- **Background**: White or transparent preferred
- **Quality**: Clear, high-resolution images

### Content Guidelines
- Show clear hand position
- Include arrows for dynamic gestures (in dynamic folder)
- Good lighting and contrast
- Visible hand details

## How to Upload Images

### Step 1: Prepare Your Images
1. Capture or create images of each BIM sign gesture
2. Rename files to match the gesture name (uppercase)
3. Ensure proper format (.png or .jpg)

### Step 2: Upload to Correct Folder

**For Static Gestures (Alphabet, Numbers):**
```
Upload to: frontend/public/sign-images/static/
Examples: A.png, B.png, C.png, 1.png, 2.png
```

**For Dynamic Gestures (Words with movement):**
```
Upload to: frontend/public/sign-images/dynamic/
Examples: SALAM.png, TERIMA KASIH.png, TOLONG.png
```

### Step 3: Test in Learning Mode
1. Go to http://localhost:8080/learning
2. Start a lesson
3. Verify images appear correctly
4. Check that fallback placeholder doesn't show

## Current Gesture List

### Static Gestures (Alphabet)
- A, B, C, D, E, F, G, H, I, J, K, L, M, N, O, P, Q, R, S, T, U, V, W, X, Y, Z

### Static Gestures (Numbers)
- 0, 1, 2, 3, 4, 5, 6, 7, 8, 9

### Dynamic Gestures (Common Words)
- SALAM (Hello/Greeting)
- TERIMA KASIH (Thank You)
- TOLONG (Help/Please)
- YA (Yes)
- TIDAK (No)

## Fallback Behavior

If an image is missing, the system will show a placeholder with the gesture name. This helps you identify which images still need to be uploaded.

**Fallback displays:**
- Blue placeholder box
- Gesture name in white text
- Size: 160×192px (compact view)

## Image Path Examples

```javascript
// Static gesture
/sign-images/static/A.png

// Dynamic gesture
/sign-images/dynamic/SALAM.png

// Number
/sign-images/static/1.png
```

## Tips for Best Results

1. **Consistent Style**: Use similar backgrounds and lighting across all images
2. **Hand Visibility**: Ensure fingers and hand shapes are clearly visible
3. **Annotations**: For dynamic gestures, add small arrows showing movement direction
4. **Testing**: Upload a few test images first to verify they display correctly
5. **Compression**: Optimize images to keep file sizes under 200KB each

## Quick Upload Commands

### Windows (Command Prompt)
```bash
# Copy single image
copy your-image.png frontend\public\sign-images\static\A.png

# Copy multiple images
xcopy your-images\*.png frontend\public\sign-images\static\ /Y
```

### Windows (PowerShell)
```powershell
# Copy single image
Copy-Item your-image.png frontend/public/sign-images/static/A.png

# Copy folder of images
Copy-Item your-images\*.png frontend/public/sign-images/static\
```

## Troubleshooting

### Image Not Showing
1. Check filename matches exactly (case-sensitive)
2. Verify file is in correct folder (static vs dynamic)
3. Confirm file extension is .png or .jpg
4. Check browser console for 404 errors

### Image Too Large/Small
- Adjust the image dimensions before uploading
- Recommended: 400-500px width
- System will auto-resize to fit container

### Wrong Image Displays
- Verify filename spelling matches gesture name exactly
- Check for extra spaces in filename
- Ensure uppercase naming convention

## Example: Adding Alphabet Images

```bash
# 1. Navigate to static folder
cd frontend/public/sign-images/static

# 2. Copy your alphabet images
# Ensure they're named: A.png, B.png, C.png, etc.

# 3. Verify files
dir
# You should see: A.png, B.png, C.png...

# 4. Refresh browser to see changes
```

## Need Help?

If images aren't displaying:
1. Check browser DevTools Console (F12) for errors
2. Verify file paths in Network tab
3. Ensure dev server is running
4. Try hard refresh (Ctrl+Shift+R)

---

**Last Updated**: 2026-01-05
**Component**: LessonViewer.tsx (lines 26-40)
