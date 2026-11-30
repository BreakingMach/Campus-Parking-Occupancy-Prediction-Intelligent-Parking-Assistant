from pptx import Presentation

prs = Presentation(r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx')
slide7 = prs.slides[6]

for s in slide7.shapes:
    if s.name == 'Text 10':
        tf = s.text_frame
        print("margins:", tf.margin_left.inches, tf.margin_top.inches, tf.margin_right.inches, tf.margin_bottom.inches)
        for i, p in enumerate(tf.paragraphs):
            for r in p.runs:
                color = r.font.color.rgb if r.font and r.font.color and r.font.color.type else 'None'
                size = r.font.size.pt if r.font and r.font.size else 'None'
                bold = r.font.bold
                print(f"P{i}: '{r.text}' | size={size}, bold={bold}, color={color}")
