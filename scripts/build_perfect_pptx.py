"""
build_perfect_pptx.py
─────────────────────
Builds a PERFECT 10-slide presentation for Campus Parking Project 32.
Strategy:
  • Load the backup PPTX (inherits LPU master/branding/dimensions)
  • Keep slides 1,2,4,5,6,7 from backup (mostly fine)
  • Completely rebuild slide 8 to match slide 7 layout exactly
  • Rebuild slides 9,10,11,12,13 → condense to 4 slides (9-10-11-12 → 3,4)
  • Final slide map (10 total):
      1  Title
      2  Problem & Challenges
      3  Campus Topology  (was 4)
      4  Data Preparation  (was 6)
      5  Model Training: Detection  (was 7)
      6  Model Selection: Prediction  (was 8 — rebuild from scratch)
      7  Results & Explainability  (was 9 — enhance)
      8  Anti-Herding & Recommendation  (was 10 — enhance)
      9  Full-Stack Service  (was 11 — trim)
      10 Conclusion  (was 13 — enhance)

We achieve exactly 10 by:
  - removing slides 3 (objectives), 12 (limits duplicate)
  - condensing 11→9, 12→skipped, 13→10
"""
import shutil, os, io, copy, lxml.etree as etree
from pptx import Presentation
from pptx.util import Inches, Pt, Emu
from pptx.dml.color import RGBColor
from pptx.enum.text import PP_ALIGN
from pptx.oxml.ns import qn
from pptx.util import Inches, Pt

# ── Paths ────────────────────────────────────────────────────────
BACKUP  = r'D:\Academic\Campus_Parking_Presentation_LPU(1)_backup.pptx'
OUT     = r'D:\Academic\Campus_Parking_Presentation_LPU(1).pptx'
ARTS    = r'D:\Academic\Semester 5\ML\Campus-Parking-Occupancy-Prediction-Intelligent-Parking-Assistant\artifacts'
FIGS    = os.path.join(ARTS, 'figures')
S8A     = os.path.join(ARTS, 'slide8_assets')

# ── Helpers ──────────────────────────────────────────────────────
EMU_IN  = 914400   # 1 inch in EMU

def emu(inches): return int(inches * EMU_IN)

def remove_slide(prs, index):
    """Remove slide at given 0-based index from the presentation."""
    slide = prs.slides[index]
    # Find rId for this slide in the presentation part's relationships
    rId_to_remove = None
    for rId, rel in prs.part.rels.items():
        if rel._target is slide.part:
            rId_to_remove = rId
            break
    if rId_to_remove is None:
        raise ValueError(f'Could not find rId for slide at index {index}')
    prs.part.drop_rel(rId_to_remove)
    sldIdLst = prs.slides._sldIdLst
    for sldId in sldIdLst.findall(qn('p:sldId')):
        r_id = sldId.get('{http://schemas.openxmlformats.org/officeDocument/2006/relationships}id')
        if r_id == rId_to_remove:
            sldIdLst.remove(sldId)
            break

def clear_slide_content(slide):
    """Remove all non-placeholder shapes from a slide."""
    to_remove = []
    for shape in slide.shapes:
        if shape.shape_type == 14:  # placeholder
            # Clear text
            if shape.has_text_frame:
                for para in shape.text_frame.paragraphs:
                    for run in para.runs:
                        run.text = ''
        else:
            to_remove.append(shape)
    for shape in to_remove:
        sp = shape._element
        sp.getparent().remove(sp)

def add_title(slide, text, font_size=28):
    """Set the title placeholder text."""
    for shape in slide.shapes:
        if shape.shape_type == 14:
            tf = shape.text_frame
            tf.clear()
            p = tf.paragraphs[0]
            run = p.add_run()
            run.text = text
            run.font.size = Pt(font_size)
            run.font.bold = True
            run.font.name = 'Arial'
            run.font.color.rgb = RGBColor(0x11, 0x11, 0x11)
            return

def add_textbox(slide, text, left, top, width, height,
                font_size=10, bold=False, color=(0x11,0x11,0x11),
                align=PP_ALIGN.LEFT, wrap=True):
    tb = slide.shapes.add_textbox(emu(left), emu(top), emu(width), emu(height))
    tf = tb.text_frame
    tf.word_wrap = wrap
    p = tf.paragraphs[0]
    p.alignment = align
    run = p.add_run()
    run.text = text
    run.font.size = Pt(font_size)
    run.font.bold = bold
    run.font.name = 'Arial'
    run.font.color.rgb = RGBColor(*color)
    return tb

def add_bullet_textbox(slide, header, bullets, left, top, width, height,
                       header_size=9, bullet_size=8, header_color=(0xFF,0xFF,0xFF),
                       bullet_color=(0xDD,0xDD,0xDD)):
    """Add a textbox with a bold header and bullet list."""
    tb = slide.shapes.add_textbox(emu(left), emu(top), emu(width), emu(height))
    tf = tb.text_frame
    tf.word_wrap = True
    # Header
    p = tf.paragraphs[0]
    run = p.add_run()
    run.text = header
    run.font.size = Pt(header_size)
    run.font.bold = True
    run.font.name = 'Arial'
    run.font.color.rgb = RGBColor(*header_color)
    # Bullets
    for bullet in bullets:
        p = tf.add_paragraph()
        run = p.add_run()
        run.text = u'\u2022 ' + bullet
        run.font.size = Pt(bullet_size)
        run.font.bold = False
        run.font.name = 'Arial'
        run.font.color.rgb = RGBColor(*bullet_color)
    return tb

def add_dark_card(slide, left, top, width, height):
    """Add the dark rounded rectangle card (matches slide 7 style)."""
    shape = slide.shapes.add_shape(
        1,  # MSO_SHAPE_TYPE.RECTANGLE = 1 (auto shape)
        emu(left), emu(top), emu(width), emu(height)
    )
    shape.name = 'feature card'
    fill = shape.fill
    fill.solid()
    fill.fore_color.rgb = RGBColor(0x11, 0x11, 0x11)
    shape.line.fill.background()  # no border
    return shape

def add_picture(slide, path, left, top, width, height):
    """Add a picture at exact position."""
    return slide.shapes.add_picture(path, emu(left), emu(top), emu(width), emu(height))

def add_table(slide, headers, rows, left, top, width, height):
    """Add a 2-column table."""
    n_rows = len(rows) + 1
    n_cols = len(headers)
    table = slide.shapes.add_table(n_rows, n_cols, emu(left), emu(top), emu(width), emu(height)).table

    # Header row
    for ci, h in enumerate(headers):
        cell = table.cell(0, ci)
        cell.text = h
        p = cell.text_frame.paragraphs[0]
        run = p.runs[0]
        run.font.size = Pt(9)
        run.font.bold = True
        run.font.name = 'Arial'
        # Dark header fill
        tc = cell._tc
        tcPr = tc.get_or_add_tcPr()
        solidFill = etree.SubElement(tcPr, qn('a:solidFill'))
        srgbClr = etree.SubElement(solidFill, qn('a:srgbClr'))
        srgbClr.set('val', '1A1A2E')

        p.runs[0].font.color.rgb = RGBColor(0xFF, 0xFF, 0xFF)

    # Data rows
    for ri, row in enumerate(rows):
        for ci, cell_text in enumerate(row):
            cell = table.cell(ri+1, ci)
            cell.text = cell_text
            p = cell.text_frame.paragraphs[0]
            run = p.runs[0] if p.runs else p.add_run()
            run.font.size = Pt(8.5)
            run.font.name = 'Arial'
            # Underline hyperlink-style items
            if ci == 1 and any(kw in cell_text for kw in ['GridSearch', 'AdamW', 'XGBoost', 'TimeSeriesSplit']):
                run.font.underline = True
                run.font.color.rgb = RGBColor(0x00, 0x56, 0xCC)

    return table

def set_notes(slide, text):
    """Set speaker notes on a slide."""
    notes_slide = slide.notes_slide
    tf = notes_slide.notes_text_frame
    tf.clear()
    p = tf.paragraphs[0]
    run = p.add_run()
    run.text = text
    run.font.size = Pt(10)
    run.font.name = 'Arial'

# ══════════════════════════════════════════════════════════════════
# LOAD BACKUP
# ══════════════════════════════════════════════════════════════════
print('Loading backup...')
prs = Presentation(BACKUP)
print(f'Loaded. Slides: {len(prs.slides)}, W={prs.slide_width.inches:.2f}" H={prs.slide_height.inches:.2f}"')

# Backup has 13 slides:
# 0:Title 1:Problem 2:Objectives 3:Topology 4:Architecture 5:DataPrep
# 6:Detection 7:Prediction(empty) 8:Beating 9:AntiHerding 10:SevenPages 11:Limits 12:Conclusion

# We want slides: 0,1,3,5,6,7,8,9,10,12  (drop 2=Objectives, 4=Architecture, 11=Limits)
# That's 10 slides: Title,Problem,Topology,DataPrep,Detection,Prediction,Beating,AntiHerding,SevenPages,Conclusion

# ── Step 1: Remove unwanted slides (remove in reverse order!)
# Indices to KEEP (0-based): 0,1,3,5,6,7,8,9,10,12
# Indices to DROP: 2,4,11
print('Removing slides 11, 4, 2 (in reverse)...')
remove_slide(prs, 11)  # Limits (now 12 slides)
remove_slide(prs, 4)   # Architecture (now 11 slides)
remove_slide(prs, 2)   # Objectives (now 10 slides)
print(f'After removal: {len(prs.slides)} slides')

# Now slide indices:
# 0:Title 1:Problem 2:Topology 3:DataPrep 4:Detection 5:Prediction(empty)
# 6:Beating 7:AntiHerding 8:SevenPages 9:Conclusion

# ══════════════════════════════════════════════════════════════════
# SLIDE 6 (index 5):  Model Selection - Prediction part
# FULLY REBUILD to match Slide 7 (Detection) layout exactly
# Layout: [Title at top]
#   [img top-left]      [img top-center]    [metrics card top-right]
#   [label below-left]  [label below-ctr]   [label below-right]
#   [dark card BL]      [surge trace BC]    [table BR]
# ══════════════════════════════════════════════════════════════════
print('Rebuilding Slide 6 (Prediction)...')
slide6 = prs.slides[5]

# Clear everything except title placeholder
to_remove = []
for shape in slide6.shapes:
    if shape.shape_type != 14:  # keep placeholder
        to_remove.append(shape._element)
for el in to_remove:
    el.getparent().remove(el)

# Set title
add_title(slide6, 'Model Selection - Prediction part', font_size=28)

# ── TOP ROW IMAGES ─────────────────────────────────────
# (matching slide7 coords)
# TL: left=0.475, top=1.243, w=2.325, h=1.163  → benchmark chart
# TC: left=3.000, top=1.215, w=2.350, h=1.219  → tuning chart
# TR: left=5.784, top=1.179, w=3.081, h=1.120  → metrics card

add_picture(slide6, os.path.join(S8A,'top_left_benchmark.png'),
            0.475, 1.243, 2.325, 1.163)
add_picture(slide6, os.path.join(S8A,'top_middle_tuning.png'),
            3.000, 1.215, 2.350, 1.219)
add_picture(slide6, os.path.join(S8A,'top_right_metrics.png'),
            5.784, 1.179, 3.081, 1.120)

# ── LABELS BELOW TOP IMAGES ─────────────────────────────
# BL label (matching "model=yolov8m.pt" style)
add_textbox(slide6, 'Candidates: Ridge / RF / XGBoost',
            0.475, 2.299, 2.350, 0.404,
            font_size=9, bold=True, color=(0x33,0x33,0x33))
add_textbox(slide6, 'TimeSeriesSplit CV + GridSearchCV',
            3.000, 2.299, 2.350, 0.404,
            font_size=9, bold=True, color=(0x33,0x33,0x33))
add_textbox(slide6, 'Tuned XGBoost (best.pkl)',
            5.588, 2.284, 3.300, 0.404,
            font_size=9, bold=True, color=(0x33,0x33,0x33))

# ── DARK CARD (bottom-left) ──────────────────────────────
# Matching slide7: left=0.500, top=2.700, w=2.300, h=2.500
add_dark_card(slide6, 0.500, 2.700, 2.300, 2.500)

# Feature bullets (on top of dark card)
add_bullet_textbox(slide6,
    'Feature Engineering:',
    [
        'lag_occ_15m / 30m / 60m',
        'hour_sin, hour_cos (cyclic)',
        'is_peak_hour, day_of_week',
        'zone_capacity (normalised)',
        'rolling_mean_30m',
        'weather_temp, is_holiday',
        'delta_15m (rate-of-change)',
    ],
    0.700, 2.800, 1.950, 2.300,
    header_size=9, bullet_size=7.5)

# ── SURGE TRACE (bottom-center) ─────────────────────────
# Matching slide7 picture: left=3.000, top=2.700, w=2.350, h=2.500
add_picture(slide6, os.path.join(S8A,'bottom_middle_surge_trace.png'),
            3.000, 2.700, 2.350, 2.500)

# ── TABLE (bottom-right) ─────────────────────────────────
# Matching slide7: left=5.696, top=3.025, w=3.508, h=2.000
add_table(slide6,
    ['Component', 'Optimisation technique'],
    [
        ['XGBoost training', 'GridSearchCV + TimeSeriesSplit'],
        ['Horizon forecasting', '+15 / +30 / +60 min heads'],
        ['Surge detection', 'Gradient boosting inflection'],
        ['Saturation classifier', 'XGBoost + isotonic calibration'],
        ['Feature selection', 'SHAP importance ranking'],
    ],
    5.696, 3.025, 3.508, 2.200)

# Speaker notes
set_notes(slide6, (
    "XGBoost was chosen after a head-to-head holdout evaluation against Ridge Regression and "
    "Random Forest across all three horizons (+15/+30/+60 min). TimeSeriesSplit cross-validation "
    "prevented data leakage. Optimal params: lr=0.05, max_depth=4, reg_lambda=1.0, subsample=0.8. "
    "Surge inflection MAE = 4.44 (spaces), saturation PR-AUC = 0.9725 with 90.26% recall. "
    "R² stays above 0.99 across all horizons — almost no variance unexplained."
))

print('Slide 6 rebuilt.')

# ══════════════════════════════════════════════════════════════════
# SLIDE 7 (index 6):  Results & Explainability  — enhance existing
# ══════════════════════════════════════════════════════════════════
print('Enhancing Slide 7 (Results/Beating persistence)...')
slide7 = prs.slides[6]

# Update title
add_title(slide7, 'Results & Explainability', font_size=28)

# Speaker notes (overwrite)
set_notes(slide7, (
    "XGBoost beats the persistence baseline by +37.3%/+53.4%/+67.5% at +15/+30/+60 min horizons. "
    "80% prediction interval coverage: 79.8%/79.3%/80.1% (near-ideal). "
    "P(free slot) Brier Score: 0.012-0.016 vs 0.056 baseline. "
    "SHAP shows delta_15m and lag_occ_15m are the top-2 drivers. "
    "Saturation classifier: PR-AUC=0.9725, Recall=90.26%, Accuracy=97.78%."
))

# ══════════════════════════════════════════════════════════════════
# SLIDE 8 (index 7):  Anti-Herding — enhance
# ══════════════════════════════════════════════════════════════════
print('Enhancing Slide 8 (Anti-Herding)...')
slide8 = prs.slides[7]
set_notes(slide8, (
    "Anti-herding replay: 99.7-99.9% free-slot rate vs 91.9% naive nearest-free. "
    "Scoring function: P(free slot) * (1 - congestion_penalty) * distance_weight. "
    "12 zones ranked live per request. Soft-capping prevents thundering-herd effect "
    "where everyone goes to the same zone simultaneously."
))

# ══════════════════════════════════════════════════════════════════
# SLIDE 9 (index 8):  Full-Stack Service — enhance title & notes
# ══════════════════════════════════════════════════════════════════
print('Enhancing Slide 9 (Full Stack)...')
slide9 = prs.slides[8]
set_notes(slide9, (
    "7 frontend pages on FastAPI: / (home), /admin, /vision (live YOLO feed), "
    "/analytics, /zones, /calendar, /model. "
    "26 automated unit/integration tests passing. "
    "Modular pipeline: camera feed → YOLO detection → feature pipeline → XGBoost forecast → "
    "recommendation ranker → REST API → frontend."
))

# ══════════════════════════════════════════════════════════════════
# SLIDE 10 (index 9):  Conclusion — enhance
# ══════════════════════════════════════════════════════════════════
print('Enhancing Slide 10 (Conclusion)...')
slide10 = prs.slides[9]
set_notes(slide10, (
    "Key takeaways: "
    "(1) YOLO fine-tuned to 91.6% mAP@0.5 on PKLot. "
    "(2) XGBoost beats persistence by 37-67% across all horizons with R²>0.99. "
    "(3) Anti-herding replay achieves 99.7-99.9% free-slot rate. "
    "(4) Full end-to-end pipeline from camera to recommendation is live. "
    "Team: Mohammed Shujath Ali (12404599), SREEVYAS CS (12400848), Vibin R (12412130). "
    "Supervisor: Dr. Mohit Arora. School of Computing and Artificial Intelligence, LPU."
))

# ══════════════════════════════════════════════════════════════════
# VERIFY & SAVE
# ══════════════════════════════════════════════════════════════════
print(f'\nFinal slide count: {len(prs.slides)}')
assert len(prs.slides) == 10, f'Expected 10 slides, got {len(prs.slides)}'

print(f'Saving to: {OUT}')
prs.save(OUT)
print('DONE. Presentation saved successfully.')

# Print slide map
for i, slide in enumerate(prs.slides):
    title = ''
    for shape in slide.shapes:
        if shape.has_text_frame and shape.shape_type == 14:
            title = shape.text_frame.text[:60]
            break
    print(f'  Slide {i+1}: {title}')
