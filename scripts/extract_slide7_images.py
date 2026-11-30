from pptx import Presentation
import os

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)
slide7 = prs.slides[6]

os.makedirs('artifacts/slide7_extracted', exist_ok=True)

img_idx = 0
for s in slide7.shapes:
    if s.shape_type == 13: # PICTURE
        img = s.image
        ext = img.ext
        fname = f'artifacts/slide7_extracted/pic_{img_idx}_{s.name}.{ext}'
        with open(fname, 'wb') as f:
            f.write(img.blob)
        print(f"Extracted {fname} ({len(img.blob)} bytes)")
        img_idx += 1
