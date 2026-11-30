from pptx import Presentation

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)

for idx, s in enumerate(prs.slides[:4]):
    print(f"Slide {idx+1}: shapes={len(s.shapes)}, bg={s.background}")
    for shape in s.shapes:
        if "logo" in shape.name.lower() or "naac" in shape.name.lower() or "lpu" in shape.name.lower() or "header" in shape.name.lower():
            print(f"  Found shape: {shape.name}")

# Check slide 7 background
s7 = prs.slides[6]
print("Slide 7 background:", s7.background)
print("Slide 7 background fill:", s7.background.fill.type if s7.background else "None")
