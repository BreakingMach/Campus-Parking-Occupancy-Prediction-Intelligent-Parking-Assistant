import os
import shutil
from pptx import Presentation
from pptx.util import Inches, Pt
from pptx.dml.color import RGBColor
from pptx.enum.shapes import MSO_SHAPE

pptx_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
backup_path = r'D:\Academic\Campus_Parking_Presentation_LPU(1)_backup.pptx'

# 1. Create a safe backup of the original presentation
if not os.path.exists(backup_path):
    shutil.copy2(pptx_path, backup_path)
    print(f"[INFO] Created backup at {backup_path}")
else:
    print(f"[INFO] Backup already exists at {backup_path}")

prs = Presentation(pptx_path)

# Slide 8 is index 7
slide8 = prs.slides[7]
print(f"[INFO] Updating Slide 8: Title = '{slide8.shapes[0].text_frame.text}'")

# Clean up shapes on Slide 8, keeping shape 0 (the title)
# We iterate in reverse to safely delete
for i in range(len(slide8.shapes) - 1, 0, -1):
    shape = slide8.shapes[i]
    sp_elem = shape._element
    sp_elem.getparent().remove(sp_elem)

print(f"[INFO] Cleared dummy shapes. Current shapes count: {len(slide8.shapes)}")

# Color definitions matching Slide 7 & Presentation Theme
C_DARK = RGBColor(17, 17, 17)       # #111111
C_WHITE = RGBColor(255, 255, 255)
C_TEXT_DARK = RGBColor(15, 23, 42)
C_BLUE_VERDICT = RGBColor(30, 58, 138)
C_BG_VERDICT = RGBColor(238, 242, 255)

FONT_NAME = "Arial"

# ---------------------------------------------------------------------------
# 1. TOP-LEFT: Candidate Models Benchmark Plot
# ---------------------------------------------------------------------------
# Position matches Slide 7 Picture 25: left=0.475, top=1.243, width=2.325, height=1.163
p_left_path = 'artifacts/slide8_assets/top_left_benchmark.png'
slide8.shapes.add_picture(p_left_path, Inches(0.475), Inches(1.243), width=Inches(2.325), height=Inches(1.163))

# Label below Top-Left (matches Slide 7 TextBox 23: left=0.500, top=2.299, width=2.142, height=0.404)
tb_tl = slide8.shapes.add_textbox(Inches(0.500), Inches(2.299), Inches(2.142), Inches(0.404))
tf_tl = tb_tl.text_frame
tf_tl.word_wrap = True
tf_tl.margin_left = tf_tl.margin_top = tf_tl.margin_right = tf_tl.margin_bottom = 0
p = tf_tl.paragraphs[0]
p.text = "model=Ridge / Random Forest"
p.font.name = FONT_NAME
p.font.size = Pt(13)
p.font.bold = False

# ---------------------------------------------------------------------------
# 2. TOP-MIDDLE: XGBoost CV Tuning & Multi-Horizon Plot
# ---------------------------------------------------------------------------
# Position matches Slide 7 Picture 24: left=3.000, top=1.215, width=2.350, height=1.219
p_mid_path = 'artifacts/slide8_assets/top_middle_tuning.png'
slide8.shapes.add_picture(p_mid_path, Inches(3.000), Inches(1.215), width=Inches(2.350), height=Inches(1.219))

# Label below Top-Middle (matches Slide 7 TextBox 19: left=3.000, top=2.299, width=2.226, height=0.404)
tb_tm = slide8.shapes.add_textbox(Inches(3.000), Inches(2.299), Inches(2.226), Inches(0.404))
tf_tm = tb_tm.text_frame
tf_tm.word_wrap = True
tf_tm.margin_left = tf_tm.margin_top = tf_tm.margin_right = tf_tm.margin_bottom = 0
p = tf_tm.paragraphs[0]
p.text = " model=Tuned XGBoost"
p.font.name = FONT_NAME
p.font.size = Pt(13)
p.font.bold = False

# ---------------------------------------------------------------------------
# 3. TOP-RIGHT: Metrics Box (Matching RF-DETR Style)
# ---------------------------------------------------------------------------
# Position matches Slide 7 Picture 13: left=5.784, top=1.179, width=3.081, height=1.120
p_tr_path = 'artifacts/slide8_assets/top_right_metrics.png'
slide8.shapes.add_picture(p_tr_path, Inches(5.784), Inches(1.179), width=Inches(3.081), height=Inches(1.120))

# Label below Top-Right (matches Slide 7 TextBox 15: left=5.588, top=2.284, width=3.617, height=0.404)
tb_tr = slide8.shapes.add_textbox(Inches(5.588), Inches(2.284), Inches(3.617), Inches(0.404))
tf_tr = tb_tr.text_frame
tf_tr.word_wrap = True
tf_tr.margin_left = tf_tr.margin_top = tf_tr.margin_right = tf_tr.margin_bottom = 0
p = tf_tr.paragraphs[0]
p.text = "Tuned XGBoost Forecaster (+15m) & Dual-Head"
p.font.name = FONT_NAME
p.font.size = Pt(12)
p.font.bold = False

# ---------------------------------------------------------------------------
# 4. BOTTOM-LEFT: Feature Pipeline & Validation Rigor (Dark Card)
# ---------------------------------------------------------------------------
# Position matches Slide 7 feature card: left=0.500, top=2.700, width=2.300, height=2.500
card_shape = slide8.shapes.add_shape(MSO_SHAPE.ROUNDED_RECTANGLE, Inches(0.500), Inches(2.700), Inches(2.300), Inches(2.500))
card_shape.fill.solid()
card_shape.fill.fore_color.rgb = C_DARK
card_shape.line.fill.background()

# Text box inside dark card (matches Slide 7 Text 10: left=0.692, top=2.850, width=1.950, height=2.200)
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
    p_b.font.bold = False
    p_b.font.color.rgb = RGBColor(228, 228, 231)
    p_b.space_after = Pt(1)

# ---------------------------------------------------------------------------
# 5. BOTTOM-MIDDLE: Rush-Hour Bell Surge Time-Series Trace Plot
# ---------------------------------------------------------------------------
# Position matches Slide 7 Picture 22: left=3.000, top=2.700, width=2.350, height=2.500
p_bm_path = 'artifacts/slide8_assets/bottom_middle_surge_trace.png'
slide8.shapes.add_picture(p_bm_path, Inches(3.000), Inches(2.700), width=Inches(2.350), height=Inches(2.500))

# ---------------------------------------------------------------------------
# 6. BOTTOM-RIGHT: Table (Component | Optimisation technique & Verdict)
# ---------------------------------------------------------------------------
# Position matches Slide 7 Table 27: left=5.696, top=3.025, width=3.508, height=2.000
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

# ---------------------------------------------------------------------------
# 7. SPEAKER NOTES FOR SLIDE 8
# ---------------------------------------------------------------------------
notes_slide = slide8.notes_slide
text_frame = notes_slide.notes_text_frame
text_frame.text = (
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

prs.save(pptx_path)
print(f"[SUCCESS] Updated {pptx_path} with complete Slide 8!")
