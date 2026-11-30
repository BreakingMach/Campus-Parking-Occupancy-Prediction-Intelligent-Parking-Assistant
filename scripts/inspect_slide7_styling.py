from pptx import Presentation
from pptx.enum.shapes import MSO_SHAPE

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)

slide7 = prs.slides[6]
print("=== SLIDE 7 SHAPES & FORMATTING ===")
for s in slide7.shapes:
    print(f"\nShape: {s.name} | Type: {s.shape_type}")
    print(f"  left={s.left.inches:.3f}, top={s.top.inches:.3f}, width={s.width.inches:.3f}, height={s.height.inches:.3f}")
    if s.has_text_frame:
        for p in s.text_frame.paragraphs:
            if p.text.strip():
                font_name = p.font.name if p.font else "Default"
                font_size = p.font.size.pt if p.font and p.font.size else "Default"
                font_bold = p.font.bold if p.font else "Default"
                color = "None"
                if p.font and p.font.color and p.font.color.type:
                    try:
                        color = str(p.font.color.rgb)
                    except:
                        color = "Theme/Other"
                print(f"    Text: {p.text[:60]} | Font: {font_name}, {font_size}pt, bold={font_bold}, color={color}")
    if hasattr(s, 'fill') and s.fill.type:
        try:
            print(f"  Fill: {s.fill.fore_color.rgb}")
        except:
            print(f"  Fill type: {s.fill.type}")
