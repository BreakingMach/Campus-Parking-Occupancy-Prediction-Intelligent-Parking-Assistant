from pptx import Presentation

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)

for s in prs.slides:
    for shape in s.shapes:
        if shape.has_text_frame:
            for p in shape.text_frame.paragraphs:
                for r in p.runs:
                    if r.font and r.font.name:
                        print("Found run font:", r.font.name, r.font.size.pt if r.font.size else "No size")
                        break
