"""
Restore default Vite-style favicon
"""

from PIL import Image, ImageDraw
import os

def create_vite_style_favicon(size):
    """Create a simple Vite-style icon"""
    # Create image with gradient blue background
    img = Image.new('RGB', (size, size), '#646cff')
    draw = ImageDraw.Draw(img)

    # Draw a simple "V" or lightning bolt style
    center = size // 2

    # Simple geometric shape - triangle/V
    points = [
        (center - size//4, size//4),
        (center, size - size//4),
        (center + size//4, size//4),
        (center, center)
    ]

    # Fill with lighter blue
    draw.polygon([
        (center, size//6),
        (center + size//3, size//2),
        (center + size//6, size//2),
        (center + size//3, size*5//6),
        (center, size*2//3),
        (center - size//3, size*5//6),
        (center - size//6, size//2),
        (center - size//3, size//2)
    ], fill='#747bff')

    return img

def main():
    script_dir = os.path.dirname(os.path.abspath(__file__))
    public_dir = os.path.join(script_dir, 'frontend', 'public')

    print("Restoring default favicon...")

    # Create default favicon.ico
    ico_path = os.path.join(public_dir, 'favicon.ico')

    # Create images at different sizes
    sizes = [16, 32, 48]
    icons = [create_vite_style_favicon(s) for s in sizes]

    # Save as ICO
    icons[0].save(ico_path, format='ICO', sizes=[(s, s) for s in sizes])

    print(f"[OK] Restored: {ico_path}")
    print("\nDefault Vite-style favicon restored!")
    print("Refresh your browser to see the default icon.")

if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print(f"[ERROR] {e}")
        print("Make sure Pillow is installed: pip install Pillow")
