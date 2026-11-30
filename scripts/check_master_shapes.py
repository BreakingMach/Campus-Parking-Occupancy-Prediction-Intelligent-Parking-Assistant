from pptx import Presentation

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)
slide7 = prs.slides[6]
slide8 = prs.slides[7]

print("Slide 7 slide_layout:", slide7.slide_layout.name)
print("Slide 8 slide_layout:", slide8.slide_layout.name)

# Check master shapes
master = slide7.slide_layout.slide_master
print(f"Master shapes count: {len(master.shapes)}")
for s in master.shapes:
    print(f"  Master Shape: {s.name} ({s.shape_type})")

print(f"Layout shapes count: {len(slide7.slide_layout.shapes)}")
for s in slide7.slide_layout.shapes:
    print(f"  Layout Shape: {s.name} ({s.shape_type})")
