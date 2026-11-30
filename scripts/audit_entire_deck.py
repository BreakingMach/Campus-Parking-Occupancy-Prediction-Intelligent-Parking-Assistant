from pptx import Presentation

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)

print(f"Total slides: {len(prs.slides)}\n")

for i, slide in enumerate(prs.slides):
    print(f"==================== SLIDE {i+1} ====================")
    for s_idx, shape in enumerate(slide.shapes):
        if shape.has_text_frame:
            full_txt = " // ".join([p.text.strip() for p in shape.text_frame.paragraphs if p.text.strip()])
            if full_txt:
                print(f"  [{shape.name}] Text: {full_txt}")
        elif shape.has_table:
            print(f"  [{shape.name}] Table: {len(shape.table.rows)}x{len(shape.table.columns)}")
            for r_idx, row in enumerate(shape.table.rows):
                print(f"     R{r_idx}: {[c.text.strip() for c in row.cells]}")
        elif shape.has_chart:
            chart = shape.chart
            print(f"  [{shape.name}] Chart: title='{chart.chart_title.text_frame.text if chart.has_title else 'No Title'}', type={chart.chart_type}")
        elif shape.shape_type == 13: # Picture
            print(f"  [{shape.name}] Picture: {shape.width.inches:.2f}x{shape.height.inches:.2f}")
    if slide.has_notes_slide and slide.notes_slide.notes_text_frame.text.strip():
        print(f"  [Notes]: {slide.notes_slide.notes_text_frame.text.strip()[:150]}...")
