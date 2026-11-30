from pptx import Presentation

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)
slide7 = prs.slides[6]

for s in slide7.shapes:
    if s.has_table:
        t = s.table
        print(f"Table rows: {len(t.rows)}, cols: {len(t.columns)}")
        for r_idx, r in enumerate(t.rows):
            for c_idx, c in enumerate(r.cells):
                txt = c.text_frame.text
                font_name = None
                font_size = None
                bold = None
                if c.text_frame.paragraphs and c.text_frame.paragraphs[0].runs:
                    run = c.text_frame.paragraphs[0].runs[0]
                    font_name = run.font.name
                    font_size = run.font.size.pt if run.font.size else None
                    bold = run.font.bold
                print(f"  R{r_idx}C{c_idx}: '{txt}' | font={font_name}, size={font_size}, bold={bold}")
