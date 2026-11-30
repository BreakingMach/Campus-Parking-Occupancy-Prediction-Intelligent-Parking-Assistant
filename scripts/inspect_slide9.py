from pptx import Presentation

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)

slide9 = prs.slides[8]
print("=== SLIDE 9 SHAPES ===")
for s in slide9.shapes:
    print(f"\nShape: {s.name} | Type: {s.shape_type}")
    print(f"  left={s.left.inches:.3f}, top={s.top.inches:.3f}, width={s.width.inches:.3f}, height={s.height.inches:.3f}")
    if s.has_text_frame:
        for p in s.text_frame.paragraphs:
            if p.text.strip():
                print(f"    Text: {p.text[:80]}")
    elif s.has_table:
        for r_idx, row in enumerate(s.table.rows):
            print(f"    Row {r_idx}: {[c.text.strip() for c in row.cells]}")
