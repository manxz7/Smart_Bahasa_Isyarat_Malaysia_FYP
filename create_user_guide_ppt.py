"""
Create User Guide PowerPoint for Smart BIM Translator
Landscape orientation, ready to print on A4
"""

from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.enum.text import PP_ALIGN
from pptx.dml.color import RGBColor

def create_title_slide(prs, title, subtitle):
    """Create title slide"""
    slide = prs.slides.add_slide(prs.slide_layouts[0])

    title_shape = slide.shapes.title
    subtitle_shape = slide.placeholders[1]

    title_shape.text = title
    subtitle_shape.text = subtitle

    # Style title
    title_shape.text_frame.paragraphs[0].font.size = Pt(44)
    title_shape.text_frame.paragraphs[0].font.bold = True
    title_shape.text_frame.paragraphs[0].font.color.rgb = RGBColor(0, 0, 0)

    return slide

def create_content_slide(prs, title):
    """Create blank content slide with title"""
    slide = prs.slides.add_slide(prs.slide_layouts[5])  # Blank layout

    # Add title
    left = Inches(0.5)
    top = Inches(0.3)
    width = Inches(9)
    height = Inches(0.8)

    title_box = slide.shapes.add_textbox(left, top, width, height)
    text_frame = title_box.text_frame
    text_frame.text = title

    # Style title
    paragraph = text_frame.paragraphs[0]
    paragraph.font.size = Pt(32)
    paragraph.font.bold = True
    paragraph.font.color.rgb = RGBColor(0, 0, 0)
    paragraph.alignment = PP_ALIGN.CENTER

    return slide

def add_text_box(slide, left, top, width, height, text, font_size=18, bold=False):
    """Add text box to slide"""
    text_box = slide.shapes.add_textbox(left, top, width, height)
    text_frame = text_box.text_frame
    text_frame.text = text
    text_frame.word_wrap = True

    paragraph = text_frame.paragraphs[0]
    paragraph.font.size = Pt(font_size)
    paragraph.font.bold = bold
    paragraph.font.color.rgb = RGBColor(0, 0, 0)

    return text_box

def add_bullet_points(slide, left, top, width, height, points, font_size=16):
    """Add bullet points"""
    text_box = slide.shapes.add_textbox(left, top, width, height)
    text_frame = text_box.text_frame
    text_frame.word_wrap = True

    for i, point in enumerate(points):
        if i > 0:
            text_frame.add_paragraph()

        p = text_frame.paragraphs[i]
        p.text = point
        p.level = 0
        p.font.size = Pt(font_size)
        p.font.color.rgb = RGBColor(0, 0, 0)

    return text_box

def add_image_placeholder(slide, left, top, width, height, label):
    """Add placeholder box for image"""
    # Add rectangle
    shape = slide.shapes.add_shape(
        1,  # Rectangle
        left, top, width, height
    )
    shape.fill.solid()
    shape.fill.fore_color.rgb = RGBColor(240, 240, 240)
    shape.line.color.rgb = RGBColor(200, 200, 200)
    shape.line.width = Pt(1)

    # Add label text
    text_frame = shape.text_frame
    text_frame.text = label
    text_frame.vertical_anchor = 1  # Middle

    paragraph = text_frame.paragraphs[0]
    paragraph.font.size = Pt(12)
    paragraph.font.color.rgb = RGBColor(100, 100, 100)
    paragraph.alignment = PP_ALIGN.CENTER

    return shape

def main():
    # Create presentation (16:9 landscape)
    prs = Presentation()
    prs.slide_width = Inches(10)
    prs.slide_height = Inches(7.5)

    print("Creating Smart BIM Translator User Guide PPT...")

    # ===== SLIDE 1: Title =====
    print("Creating slide 1: Title...")
    create_title_slide(
        prs,
        "Smart BIM Translator",
        "Panduan Pengguna / User Guide"
    )

    # ===== SLIDE 2: Keyboard Shortcuts =====
    print("Creating slide 2: Keyboard Shortcuts...")
    slide = create_content_slide(prs, "Papan Kekunci Pintasan / Keyboard Shortcuts")

    shortcuts = [
        "Ctrl + M  →  Tukar Mod (Switch Mode: Normal ↔ Spelling)",
        "Ctrl + V  →  Hidupkan/Matikan Suara (Toggle Voice)",
        "Ctrl + R  →  Padam Semua Teks (Clear All Text)",
        "Ctrl + Space  →  Auto-betul Ejaan (Auto-correct Spelling)",
        "Ctrl + S  →  Simpan Terjemahan (Save Translation)"
    ]

    add_bullet_points(slide, Inches(1), Inches(1.5), Inches(8), Inches(5), shortcuts, font_size=20)

    # ===== SLIDE 3: Alphabet Signs =====
    print("Creating slide 3: BIM Alphabet...")
    slide = create_content_slide(prs, "Abjad Bahasa Isyarat Malaysia (BIM)")

    # Add note for image
    add_text_box(
        slide,
        Inches(1), Inches(1.5), Inches(8), Inches(0.5),
        "26 Huruf Abjad A-Z dalam Bahasa Isyarat Malaysia",
        font_size=18, bold=True
    )

    # Add large image placeholder
    add_image_placeholder(
        slide,
        Inches(1.5), Inches(2.2), Inches(7), Inches(4.2),
        "[Masukkan Gambar Abjad BIM A-Z Di Sini]\n[Insert BIM Alphabet A-Z Image Here]"
    )

    # ===== SLIDE 4: Dataset Words =====
    print("Creating slide 4: Training Dataset Words...")
    slide = create_content_slide(prs, "Perkataan dalam Dataset Latihan")

    words = [
        "Salam", "Terima Kasih", "Waalaikumussalam", "Makan",
        "Saya", "Rasa", "Bosan", "Hai",
        "Tidur", "Datang", "Pergi", "Nama",
        "Mahu", "Rumah", "Awak", "Jumpa", "Suka"
    ]

    add_text_box(
        slide,
        Inches(0.5), Inches(1.3), Inches(9), Inches(0.4),
        "Perkataan yang Dilatih dalam Model / Words Trained in Model:",
        font_size=16, bold=True
    )

    # Display words in grid
    words_text = "  •  ".join(words)
    add_text_box(
        slide,
        Inches(0.8), Inches(1.8), Inches(8.4), Inches(2),
        words_text,
        font_size=18
    )

    add_text_box(
        slide,
        Inches(0.5), Inches(4.2), Inches(9), Inches(0.8),
        "Sistem dapat mengenal dan menterjemah perkataan-perkataan di atas\nThe system can recognize and translate the words above",
        font_size=14
    )

    # ===== SLIDE 5-8: Example Sentences (4 slides, 4 sentences each) =====
    sentences = [
        "Saya rasa bosan",
        "Saya mahu makan",
        "Saya rasa mahu tidur",
        "Saya suka makan",
        "Saya mahu pergi",
        "Saya mahu datang rumah awak",
        "Saya rasa suka awak",
        "Saya rasa mahu jumpa awak",
        "Saya bosan, mahu tidur",
        "Saya datang rumah awak",
        "Saya pergi rumah",
        "Saya tidur di rumah",
        "Saya makan di rumah",
        "Saya suka awak",
        "Saya mahu jumpa awak",
        "Saya datang jumpa awak"
    ]

    sentences_per_slide = 4
    num_slides = (len(sentences) + sentences_per_slide - 1) // sentences_per_slide

    for slide_num in range(num_slides):
        print(f"Creating slide {5 + slide_num}: Example Sentences {slide_num + 1}...")

        start_idx = slide_num * sentences_per_slide
        end_idx = min(start_idx + sentences_per_slide, len(sentences))
        slide_sentences = sentences[start_idx:end_idx]

        slide = create_content_slide(
            prs,
            f"Contoh Ayat / Example Sentences ({slide_num + 1}/{num_slides})"
        )

        # Calculate layout for 4 sentences (2x2 grid)
        item_width = Inches(4.2)
        item_height = Inches(2.5)
        h_spacing = Inches(0.3)
        v_spacing = Inches(0.2)
        start_left = Inches(0.6)
        start_top = Inches(1.5)

        for i, sentence in enumerate(slide_sentences):
            row = i // 2
            col = i % 2

            left = start_left + col * (item_width + h_spacing)
            top = start_top + row * (item_height + v_spacing)

            # Sentence number and text
            num_text = f"{start_idx + i + 1}. {sentence}"
            add_text_box(
                slide,
                left, top, item_width, Inches(0.5),
                num_text,
                font_size=16, bold=True
            )

            # Image placeholder
            img_top = top + Inches(0.6)
            add_image_placeholder(
                slide,
                left, img_top, item_width, Inches(1.7),
                f"[Gambar Ayat {start_idx + i + 1}]\n[Sentence {start_idx + i + 1} Image]"
            )

    # ===== FINAL SLIDE: Tips =====
    print("Creating final slide: Tips...")
    slide = create_content_slide(prs, "Tips Penggunaan / Usage Tips")

    tips = [
        "✓ Pastikan pencahayaan mencukupi (Ensure good lighting)",
        "✓ Letakkan tangan di hadapan kamera (Position hands in front of camera)",
        "✓ Buat isyarat dengan jelas dan perlahan (Make gestures clearly and slowly)",
        "✓ Gunakan Mod Spelling untuk mengeja huruf (Use Spelling Mode to spell letters)",
        "✓ Gunakan Mod Normal untuk perkataan (Use Normal Mode for words)",
        "✓ Tekan Ctrl + M untuk tukar mod dengan cepat (Press Ctrl + M to switch modes quickly)",
        "✓ Hidupkan Auto-correct untuk betulkan ejaan (Enable Auto-correct to fix spelling)",
        "✓ Sistem akan bercakap jika Suara dihidupkan (System will speak if Voice is enabled)"
    ]

    add_bullet_points(slide, Inches(0.8), Inches(1.5), Inches(8.4), Inches(5), tips, font_size=16)

    # Save presentation
    output_file = "Smart_BIM_Translator_User_Guide.pptx"
    prs.save(output_file)

    print(f"\n[SUCCESS] PowerPoint created: {output_file}")
    print(f"\nPresentation Details:")
    print(f"  - Total slides: {len(prs.slides)}")
    print(f"  - Format: Landscape (16:9)")
    print(f"  - Ready to print on A4")
    print(f"\nNext steps:")
    print(f"  1. Open {output_file}")
    print(f"  2. Add BIM alphabet image to Slide 3")
    print(f"  3. Add sentence images to Slides 5-{4 + num_slides}")
    print(f"  4. Print in landscape orientation on A4 paper")

if __name__ == '__main__':
    try:
        main()
    except ImportError:
        print("[ERROR] python-pptx not installed!")
        print("\nInstall it with:")
        print("  pip install python-pptx")
    except Exception as e:
        print(f"[ERROR] {e}")
        import traceback
        traceback.print_exc()
