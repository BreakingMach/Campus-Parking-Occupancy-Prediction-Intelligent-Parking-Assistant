import os
from pptx import Presentation

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)

print(f"Total slides: {len(prs.slides)}")
print(f"Width: {prs.slide_width.inches}, Height: {prs.slide_height.inches}")

for idx, slide in enumerate(prs.slides):
    print(f"\n==================== SLIDE {idx+1} ====================")
    for s_idx, shape in enumerate(slide.shapes):
        txt = ""
        if shape.has_text_frame:
            txt = shape.text_frame.text.strip().replace('\n', ' \n   ')
            print(f"[{s_idx}] Shape: {shape.name} ({shape.shape_type})")
            if txt:
                print(f"   Text: {txt[:250]}")
        elif shape.has_table:
            print(f"[{s_idx}] Table: {shape.name} ({len(shape.table.rows)} rows x {len(shape.table.columns)} cols)")
            for r_idx, row in enumerate(shape.table.rows):
                row_txt = [c.text.strip().replace('\n', ' ') for c in row.cells]
                print(f"      Row {r_idx}: {row_txt}")
        else:
            print(f"[{s_idx}] Other: {shape.name} ({shape.shape_type})")
