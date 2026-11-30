from pptx import Presentation

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)

for idx in [6, 7]: # 0-indexed: slide 7 and slide 8
    slide = prs.slides[idx]
    print(f"\n==================== SLIDE {idx+1} ====================")
    for s_idx, shape in enumerate(slide.shapes):
        print(f"[{s_idx}] Shape: {shape.name} ({shape.shape_type})")
        print(f"     Position: left={shape.left.inches:.2f}, top={shape.top.inches:.2f}, width={shape.width.inches:.2f}, height={shape.height.inches:.2f}")
        if shape.has_text_frame:
            for p_idx, p in enumerate(shape.text_frame.paragraphs):
                if p.text.strip():
                    print(f"       P{p_idx}: {p.text}")
        elif shape.has_table:
            for r_idx, row in enumerate(shape.table.rows):
                row_txt = [c.text.strip().replace('\n', ' ') for c in row.cells]
                print(f"       Table Row {r_idx}: {row_txt}")
