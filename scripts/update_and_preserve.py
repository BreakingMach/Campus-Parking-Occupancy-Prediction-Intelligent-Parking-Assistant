import os
import shutil
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

src_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1)_backup.pptx'
dst_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'

prs = Presentation(src_path)
print(f"Loaded {src_path}: {len(prs.slides)} slides.")

# Slide 8 is index 7
slide8 = prs.slides[7]
print(f"Slide 8 initial title: {slide8.shapes[0].text_frame.text}")

# Safely delete any non-title shapes from Slide 8
shapes_to_remove = [s for s in slide8.shapes if s.name != 'Text 0']
for s in shapes_to_remove:
    sp = s._element
    sp.getparent().remove(sp)

# Color definitions
C_DARK = RGBColor(17, 17, 17)
C_WHITE = RGBColor(255, 255, 255)
C_TEXT_DARK = RGBColor(15, 23, 42)
C_BLUE_VERDICT = RGBColor(30, 58, 138)
C_BG_VERDICT = RGBColor(238, 242, 255)
FONT_NAME = "Arial"

# 1. Top-Left: Candidate Models Benchmark Plot
p_left_path = 'artifacts/slide8_assets/top_left_benchmark.png'
slide8.shapes.add_picture(p_left_path, Inches(0.475), Inches(1.243), width=Inches(2.325), height=Inches(1.163))
tb_tl = slide8.shapes.add_textbox(Inches(0.500), Inches(2.299), Inches(2.142), Inches(0.404))
p = tb_tl.text_frame.paragraphs[0]
p.text = "model=Ridge / Random Forest"
p.font.name = FONT_NAME
p.font.size = Pt(13)

# 2. Top-Middle: XGBoost CV Tuning & Multi-Horizon Plot
p_mid_path = 'artifacts/slide8_assets/top_middle_tuning.png'
slide8.shapes.add_picture(p_mid_path, Inches(3.000), Inches(1.215), width=Inches(2.350), height=Inches(1.219))
tb_tm = slide8.shapes.add_textbox(Inches(3.000), Inches(2.299), Inches(2.226), Inches(0.404))
p = tb_tm.text_frame.paragraphs[0]
p.text = " model=Tuned XGBoost"
p.font.name = FONT_NAME
p.font.size = Pt(13)

# 3. Top-Right: Metrics Box
p_tr_path = 'artifacts/slide8_assets/top_right_metrics.png'
slide8.shapes.add_picture(p_tr_path, Inches(5.784), Inches(1.179), width=Inches(3.081), height=Inches(1.120))
tb_tr = slide8.shapes.add_textbox(Inches(5.588), Inches(2.284), Inches(3.617), Inches(0.404))
p = tb_tr.text_frame.paragraphs[0]
p.text = "Tuned XGBoost Forecaster (+15m) & Dual-Head"
p.font.name = FONT_NAME
p.font.size = Pt(12)

# 4. Bottom-Left: Feature Pipeline & Validation Rigor (Dark Card)
card_shape = slide8.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.500), Inches(2.700), Inches(2.300), Inches(2.500))
card_shape.fill.solid()
card_shape.fill.fore_color.rgb = C_DARK
card_shape.line.fill.background()

tb_card = slide8.shapes.add_textbox(Inches(0.692), Inches(2.800), Inches(1.950), Inches(2.300))
tf_card = tb_card.text_frame
tf_card.word_wrap = True
tf_card.margin_left = tf_card.margin_top = tf_card.margin_right = tf_card.margin_bottom = 0

p_hdr = tf_card.paragraphs[0]
p_hdr.text = "Feature Pipeline & Validation:"
p_hdr.font.name = FONT_NAME
p_hdr.font.size = Pt(10.5)
p_hdr.font.bold = True
p_hdr.font.color.rgb = C_WHITE
p_hdr.space_after = Pt(2)

bullets_text = [
    "Chronological: 70/15/15 split",
    "1-Hour Purge: Zero data leakage",
    "Harmonic Cyclics: sin/cos curves",
    "Causal Auto-Lags: t-15 to t-60m",
    "Demand Velocity: Δ_15m & Δ_30m",
    "Shifted Rolling: 30m & 60m stats",
    "Normal-Day Profile: Zone baseline",
    "Lookaheads: Class bells & exams",
    "Groupby Isolation: No zone bleed"
]

for b_txt in bullets_text:
    p_b = tf_card.add_paragraph()
    p_b.text = f"• {b_txt}"
    p_b.font.name = FONT_NAME
    p_b.font.size = Pt(8.5)
    p_b.font.color.rgb = RGBColor(228, 228, 231)
    p_b.space_after = Pt(1)

# 5. Bottom-Middle: Rush-Hour Bell Surge Time-Series Trace Plot
p_bm_path = 'artifacts/slide8_assets/bottom_middle_surge_trace.png'
slide8.shapes.add_picture(p_bm_path, Inches(3.000), Inches(2.700), width=Inches(2.350), height=Inches(2.500))

# 6. Bottom-Right: Table
table_shape = slide8.shapes.add_table(6, 2, Inches(5.696), Inches(3.025), Inches(3.508), Inches(2.000))
tbl = table_shape.table
tbl.columns[0].width = Inches(1.65)
tbl.columns[1].width = Inches(1.858)

table_rows = [
    ("Component", "Optimisation technique"),
    ("YOLO vehicle detection", "AdamW"),
    ("XGBoost parking forecasting", "GridSearchCV + TimeSeriesSplit"),
    ("XGBoost internal training", "Gradient boosting with regularisation"),
    ("Saturation classifier", "Scale-pos-weight + Isotonic calibration"),
    ("Model selection verdict", "Tuned XGBoost chosen (<3ms latency, 40% surge gain)")
]

for r_idx, row in enumerate(table_rows):
    is_hdr = (r_idx == 0)
    is_verdict = (r_idx == 5)
    for c_idx, val in enumerate(row):
        cell = tbl.cell(r_idx, c_idx)
        cell.fill.solid()
        if is_hdr:
            cell.fill.fore_color.rgb = C_WHITE
        elif is_verdict:
            cell.fill.fore_color.rgb = C_BG_VERDICT
        else:
            cell.fill.fore_color.rgb = C_WHITE

        p = cell.text_frame.paragraphs[0]
        p.text = val
        p.font.name = FONT_NAME
        p.font.size = Pt(8.5 if is_verdict else 9.5)
        p.font.bold = is_hdr or (is_verdict and c_idx == 0)
        p.font.color.rgb = C_BLUE_VERDICT if is_verdict else C_TEXT_DARK

# 7. Speaker Notes
slide8.notes_slide.notes_text_frame.text = (
    "SPEAKER SCRIPT FOR 'MODEL SELECTION - PREDICTION PART':\n"
    "Respected examiners, while our detection model used AdamW to fine-tune YOLO, our prediction stage "
    "evaluates and selects the optimal machine learning model for time-series forecasting.\n"
    "Referencing Notebook 02, we benchmarked Persistence, Seasonal Historical Mean, Ridge Regression, Random Forest, "
    "and Tuned XGBoost. During calm hours, naive persistence achieves an MAE of 6.6 cars, but during rush-hour lecture "
    "transitions, its error explodes to 15.3 cars. Tuned XGBoost cuts this rush surge error down to 9.8 cars—a 40% error reduction.\n"
    "Hyperparameters were optimized via GridSearchCV across a 5-fold TimeSeriesSplit with a 1-hour temporal purge buffer, "
    "yielding an R-squared of 0.9905 with sub-3 millisecond inference latency. Combined with our dual-head saturation classifier "
    "achieving 0.9498 PR-AUC, Tuned XGBoost was conclusively selected for deployment."
)

prs.save(dst_path)
print(f"[SUCCESS] Preserved all {len(prs.slides)} slides in {dst_path}!")
