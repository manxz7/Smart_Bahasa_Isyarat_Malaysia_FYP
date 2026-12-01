"""
Generate favicon files from BIM logo SVG
Creates 16x16, 32x32, and 180x180 PNG versions
"""

from PIL import Image, ImageDraw, ImageFont
import os

def create_bim_logo(size):
    """Create BIM logo at specified size"""
    # Create white background
    img = Image.new('RGB', (size, size), 'white')
    draw = ImageDraw.Draw(img)

    # Calculate proportions
    hand_size = int(size * 0.5)
    text_size = int(size * 0.3)
    stroke_width = max(2, size // 40)

    # Draw hand OK sign (simplified)
    center_x = size // 2
    hand_y = int(size * 0.35)

    # Draw circle (OK sign)
    circle_radius = hand_size // 3
    circle_bbox = [
        center_x - circle_radius,
        hand_y - circle_radius,
        center_x + circle_radius,
        hand_y + circle_radius
    ]
    draw.ellipse(circle_bbox, outline='black', width=stroke_width)

    # Draw fingers (three lines above)
    finger_spacing = circle_radius // 2
    finger_height = hand_size // 2

    for i in [-1, 0, 1]:
        x = center_x + (i * finger_spacing)
        draw.line([x, hand_y - circle_radius - 5, x, hand_y - circle_radius - finger_height],
                  fill='black', width=stroke_width)

    # Draw palm (rectangle below)
    palm_width = hand_size
    palm_height = hand_size // 3
    palm_bbox = [
        center_x - palm_width // 2,
        hand_y + circle_radius,
        center_x + palm_width // 2,
        hand_y + circle_radius + palm_height
    ]
    draw.rounded_rectangle(palm_bbox, radius=stroke_width*2, outline='black', width=stroke_width)

    # Draw BIM text
    try:
        # Try to use a bold font
        font = ImageFont.truetype("arialbd.ttf", text_size)
    except:
        try:
            font = ImageFont.truetype("arial.ttf", text_size)
        except:
            # Fallback to default
            font = ImageFont.load_default()

    text = "BIM"
    text_bbox = draw.textbbox((0, 0), text, font=font)
    text_width = text_bbox[2] - text_bbox[0]
    text_height = text_bbox[3] - text_bbox[1]

    text_x = (size - text_width) // 2
    text_y = int(size * 0.75)

    draw.text((text_x, text_y), text, fill='black', font=font)

    return img

def main():
    # Get the frontend/public directory
    script_dir = os.path.dirname(os.path.abspath(__file__))
    public_dir = os.path.join(script_dir, 'frontend', 'public')

    if not os.path.exists(public_dir):
        print(f"Error: {public_dir} not found!")
        return

    print("Creating BIM favicon files...")

    # Create different sizes
    sizes = {
        'favicon-16x16.png': 16,
        'favicon-32x32.png': 32,
        'apple-touch-icon.png': 180,
        'favicon-192x192.png': 192,
    }

    for filename, size in sizes.items():
        print(f"Creating {filename} ({size}x{size})...")
        img = create_bim_logo(size)
        output_path = os.path.join(public_dir, filename)
        img.save(output_path, 'PNG')
        print(f"  [OK] Saved: {output_path}")

    # Create .ico file (multi-size)
    print("Creating favicon.ico (multi-size)...")
    ico_path = os.path.join(public_dir, 'favicon.ico')

    # Create images for ICO (16, 32, 48)
    ico_images = [create_bim_logo(s) for s in [16, 32, 48]]
    ico_images[0].save(ico_path, format='ICO', sizes=[(16,16), (32,32), (48,48)])
    print(f"  [OK] Saved: {ico_path}")

    print("\n[SUCCESS] All favicon files created successfully!")
    print(f"\nFiles created in: {public_dir}")
    print("  - favicon-16x16.png")
    print("  - favicon-32x32.png")
    print("  - apple-touch-icon.png")
    print("  - favicon-192x192.png")
    print("  - favicon.ico")
    print("\nRefresh your browser to see the new BIM logo!")

if __name__ == '__main__':
    try:
        main()
    except Exception as e:
        print(f"[ERROR] {e}")
        print("\nMake sure Pillow is installed:")
        print("  pip install Pillow")
