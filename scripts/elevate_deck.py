import os
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
prs = Presentation(pptx_path)

print(f"[INFO] Loaded presentation with {len(prs.slides)} slides.")

# Colors
C_DARK = RGBColor(17, 17, 17)
C_WHITE = RGBColor(255, 255, 255)
C_NAVY_DARK = RGBColor(15, 23, 42)
C_PRIMARY_BLUE = RGBColor(37, 99, 235)
C_EMERALD = RGBColor(16, 185, 129)
C_ORANGE = RGBColor(227, 90, 31)
C_SLATE_BG = RGBColor(248, 250, 252)
C_BORDER = RGBColor(226, 232, 240)
C_TEXT_MUTED = RGBColor(100, 116, 139)

FONT_NAME = "Arial"

# ===========================================================================
# 1. UPGRADE SLIDE 1 (TITLE SLIDE)
# ===========================================================================
slide1 = prs.slides[0]
# Add a subtitle pill / badge for Project 32
tb_p32 = slide1.shapes.add_textbox(Inches(0.50), Inches(0.42), Inches(5.5), Inches(0.35))
tf = tb_p32.text_frame
tf.word_wrap = True
tf.margin_left = tf.margin_top = tf.margin_right = tf.margin_bottom = 0
p = tf.paragraphs[0]
p.text = "PROJECT 32  •  MACHINE LEARNING (SEMESTER 5)"
p.font.name = FONT_NAME
p.font.size = Pt(11)
p.font.bold = True
p.font.color.rgb = C_ORANGE

print("[INFO] Slide 1 upgraded.")

# ===========================================================================
# 2. UPGRADE SLIDE 6 (DATA PREPARATION - FIXING THE WEAKEST SLIDE)
# ===========================================================================
slide6 = prs.slides[5]

# Remove older text boxes that were confusing (Text 7, Text 9, Text 19)
shapes_to_del = []
for s in slide6.shapes:
    if s.has_text_frame and s.name in ['Text 7', 'Text 9', 'Text 19']:
        shapes_to_del.append(s)

for s in shapes_to_del:
    sp = s._element
    sp.getparent().remove(sp)

# Add clear section titles for the two data streams
# Stream A Header: Vision Benchmark (Left)
tb_va = slide6.shapes.add_textbox(Inches(0.50), Inches(1.45), Inches(4.2), Inches(0.4))
tf_va = tb_va.text_frame
tf_va.word_wrap = True
tf_va.margin_left = tf_va.margin_top = tf_va.margin_right = tf_va.margin_bottom = 0
p = tf_va.paragraphs[0]
p.text = "Perception Benchmark: PKLot & Campus Imagery"
p.font.name = FONT_NAME
p.font.size = Pt(11.5)
p.font.bold = True
p.font.color.rgb = C_PRIMARY_BLUE

# Subtext for Stream A
tb_va_sub = slide6.shapes.add_textbox(Inches(0.50), Inches(1.80), Inches(4.2), Inches(1.1))
tf_va_s = tb_va_sub.text_frame
tf_va_s.word_wrap = True
tf_va_s.margin_left = tf_va_s.margin_top = tf_va_s.margin_right = tf_va_s.margin_bottom = 0
p = tf_va_s.paragraphs[0]
p.text = "• 12,416 annotated surveillance images across sunny, cloudy, and rainy days.\n• Used for fine-tuning YOLO vehicle detection and stall classification benchmarks."
p.font.name = FONT_NAME
p.font.size = Pt(9.5)
p.font.color.rgb = C_NAVY_DARK

# Stream B Header: Time-Series Pipeline (Right)
tb_vb = slide6.shapes.add_textbox(Inches(4.90), Inches(1.45), Inches(4.6), Inches(0.4))
tf_vb = tb_vb.text_frame
tf_vb.word_wrap = True
tf_vb.margin_left = tf_vb.margin_top = tf_vb.margin_right = tf_vb.margin_bottom = 0
p = tf_vb.paragraphs[0]
p.text = "Temporal Time-Series: LPU Grounds (435k Logs)"
p.font.name = FONT_NAME
p.font.size = Pt(11.5)
p.font.bold = True
p.font.color.rgb = C_PRIMARY_BLUE

tb_vb_sub = slide6.shapes.add_textbox(Inches(4.90), Inches(1.80), Inches(4.6), Inches(1.1))
tf_vb_s = tb_vb_sub.text_frame
tf_vb_s.word_wrap = True
tf_vb_s.margin_left = tf_vb_s.margin_top = tf_vb_s.margin_right = tf_vb_s.margin_bottom = 0
p = tf_vb_s.paragraphs[0]
p.text = "• 18 continuous weeks of 5-minute vehicle telemetry across all 12 campus zones.\n• Chronological Partitioning: 70% Train, 15% Val, 15% Test with a strict 1-Hour Purge Buffer."
p.font.name = FONT_NAME
p.font.size = Pt(9.5)
p.font.color.rgb = C_NAVY_DARK

# Move the 3 split blocks (Train 70%, Val 15%, Test 15%) cleanly to top right
# We adjust existing shapes positions
for s in slide6.shapes:
    if s.name in ['Train 70%', 'Text 2']:
        s.left = Inches(4.90)
        s.top = Inches(2.65)
        s.width = Inches(1.40)
        s.height = Inches(0.35)
    elif s.name in ['Val 15%', 'Text 4']:
        s.left = Inches(6.45)
        s.top = Inches(2.65)
        s.width = Inches(1.40)
        s.height = Inches(0.35)
    elif s.name in ['Test 15%', 'Text 6']:
        s.left = Inches(8.00)
        s.top = Inches(2.65)
        s.width = Inches(1.40)
        s.height = Inches(0.35)

# Add SMOTE ablation callout card at bottom right
card_smote = slide6.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(4.90), Inches(3.20), Inches(4.55), Inches(2.05))
card_smote.fill.solid()
card_smote.fill.fore_color.rgb = C_SLATE_BG
card_smote.line.color.rgb = C_BORDER
card_smote.line.width = Pt(1.0)

tb_smote = slide6.shapes.add_textbox(Inches(5.05), Inches(3.28), Inches(4.25), Inches(1.90))
tf_sm = tb_smote.text_frame
tf_sm.word_wrap = True
tf_sm.margin_left = tf_sm.margin_top = tf_sm.margin_right = tf_sm.margin_bottom = 0

p = tf_sm.paragraphs[0]
p.text = "Imbalance & SMOTE Ablation (Saturation Risk: P ≥ 90%)"
p.font.name = FONT_NAME
p.font.size = Pt(10)
p.font.bold = True
p.font.color.rgb = C_NAVY_DARK
p.space_after = Pt(2)

p = tf_sm.add_paragraph()
p.text = "• Baseline Imbalance: Recall = 0.875, F1 = 0.903\n• With SMOTE Oversampling: Recall = 0.875, F1 = 0.700 (-22.5% drop)\n• Finding: Synthetic interpolation broke natural temporal autocorrelation.\n• Deployed Solution: Cost-sensitive scale_pos_weight + Isotonic calibration (PR-AUC: 0.9725, Recall: 90.3%)."
p.font.name = FONT_NAME
p.font.size = Pt(8.5)
p.font.color.rgb = C_NAVY_DARK

print("[INFO] Slide 6 redesigned into 2-stream data pipeline.")

# ===========================================================================
# 3. UPGRADE SLIDE 11 (SEVEN PAGES, ONE SERVICE - ADDING REAL UI PROOF)
# ===========================================================================
slide11 = prs.slides[10]

# Add the UI mockup collage onto Slide 11 right side
ui_img_path = 'artifacts/ui_preview_collage.png'
if os.path.exists(ui_img_path):
    # Place on right side: left=5.20, top=1.45, width=4.30, height=3.55
    slide11.shapes.add_picture(ui_img_path, Inches(5.15), Inches(1.45), width=Inches(4.45), height=Inches(3.55))

# Compact the 7 route boxes on the left side (left=0.50 to 5.00)
# We adjust the routes on the left:
# Route 0 (/): top 1.45
# Route 1 (/admin): top 1.98
# Route 2 (/vision): top 2.51
# Route 3 (/analytics): top 3.04
# Route 4 (/zones): top 3.57
# Route 5 (/calendar): top 4.10
# Route 6 (/model): top 4.63

route_tops = [1.45, 1.98, 2.51, 3.04, 3.57, 4.10, 4.63]

# Mapping route shapes
route_map = {
    0: (['route0', 'Text 2'], ['Text 3'], ['Text 4']),
    1: (['route1', 'Text 6'], ['Text 7'], ['Text 8']),
    2: (['route2', 'Text 10'], ['Text 11'], ['Text 12']),
    3: (['route3', 'Text 14'], ['Text 15'], ['Text 16']),
    4: (['route4', 'Text 18'], ['Text 19'], ['Text 20']),
    5: (['route5', 'Text 22'], ['Text 23'], ['Text 24']),
    6: (['route6', 'Text 26'], ['Text 27'], ['Text 28']),
}

for r_idx, (badge_names, title_names, desc_names) in route_map.items():
    top_y = route_tops[r_idx]
    for s in slide11.shapes:
        if s.name in badge_names:
            s.left = Inches(0.50)
            s.top = Inches(top_y)
            s.width = Inches(1.10)
            s.height = Inches(0.42)
            if s.has_text_frame and s.text_frame.paragraphs:
                s.text_frame.paragraphs[0].font.size = Pt(11)
        elif s.name in title_names:
            s.left = Inches(1.68)
            s.top = Inches(top_y)
            s.width = Inches(3.30)
            s.height = Inches(0.22)
            if s.has_text_frame and s.text_frame.paragraphs:
                s.text_frame.paragraphs[0].font.size = Pt(10.5)
                s.text_frame.paragraphs[0].font.bold = True
        elif s.name in desc_names:
            s.left = Inches(1.68)
            s.top = Inches(top_y + 0.20)
            s.width = Inches(3.30)
            s.height = Inches(0.24)
            if s.has_text_frame and s.text_frame.paragraphs:
                s.text_frame.paragraphs[0].font.size = Pt(8.5)

print("[INFO] Slide 11 upgraded with live UI preview collage.")

# ===========================================================================
# 4. UPGRADE SLIDE 13 (CONCLUSION - ADDING XAI & ANTI-HERDING CALLOUT)
# ===========================================================================
slide13 = prs.slides[12]

# Add a pill callout highlighting Explainable AI and Anti-Herding
card_xai = slide13.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.50), Inches(4.30), Inches(4.30), Inches(0.65))
card_xai.fill.solid()
card_xai.fill.fore_color.rgb = C_SLATE_BG
card_xai.line.color.rgb = C_BORDER
card_xai.line.width = Pt(1.0)

tb_cx = slide13.shapes.add_textbox(Inches(0.60), Inches(4.35), Inches(4.10), Inches(0.55))
tf_cx = tb_cx.text_frame
tf_cx.word_wrap = True
tf_cx.margin_left = tf_cx.margin_top = tf_cx.margin_right = tf_cx.margin_bottom = 0

p = tf_cx.paragraphs[0]
p.text = "✔ TreeSHAP Explainability & Anti-Herding Dispatch"
p.font.name = FONT_NAME
p.font.size = Pt(10.5)
p.font.bold = True
p.font.color.rgb = C_PRIMARY_BLUE

p2 = tf_cx.add_paragraph()
p2.text = "In-flight 15-min TTL buffering eliminates herd collapse during surges."
p2.font.name = FONT_NAME
p2.font.size = Pt(8.5)
p2.font.color.rgb = C_TEXT_MUTED

print("[INFO] Slide 13 upgraded with XAI & Anti-Herding callout.")

# Save presentation
prs.save(pptx_path)
print(f"[SUCCESS] All peak upgrades saved into {pptx_path}!")
