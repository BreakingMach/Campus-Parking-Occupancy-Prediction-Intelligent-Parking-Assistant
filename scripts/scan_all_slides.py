from pptx import Presentation

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)

for idx, slide in enumerate(prs.slides):
    title = ""
    for shape in slide.shapes:
        if shape.has_text_frame and shape.text_frame.text.strip():
            title = shape.text_frame.text.strip().split('\n')[0]
            break
    print(f"Slide {idx+1}: {title} (Shapes: {len(slide.shapes)})")
    # check for empty or placeholder text
    for s_idx, shape in enumerate(slide.shapes):
        if shape.has_text_frame:
            for p in shape.text_frame.paragraphs:
                if "TODO" in p.text or "lorem" in p.text.lower() or "..." in p.text:
                    print(f"   [Slide {idx+1} Shape {s_idx}] Potential placeholder: {p.text}")
