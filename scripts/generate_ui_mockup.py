import matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as patches
from PIL import Image, ImageDraw, ImageFont
import numpy as np

# Create high-res UI preview composite (1200 x 900)
fig, (ax1, ax2) = plt.subplots(2, 1, figsize=(6.0, 4.8), dpi=250, gridspec_kw={'height_ratios': [1.1, 1.0]})
plt.subplots_adjust(hspace=0.28)

# Panel 1: Driver Assistant UI Mockup
ax1.set_facecolor('#0F172A') # Dark modern header
ax1.axis('off')

# Outer card frame
card1 = patches.FancyBboxPatch((0.02, 0.05), 0.96, 0.90, boxstyle="round,pad=0.03", facecolor='#F8FAFC', edgecolor='#CBD5E1', lw=1.5)
ax1.add_patch(card1)

ax1.text(0.06, 0.82, "DRIVER ASSISTANT  •  http://localhost:8000/", fontsize=8.5, fontweight='bold', color='#1E40AF')
ax1.text(0.06, 0.68, "Destination: Block 26 (School of CS)   |   Arrival: +30 min (Clock: 9:15 AM)", fontsize=8, color='#0F172A')

# Top 2 Recommended Zones
# Zone 1 (Main Park South - Recommended)
z1 = patches.FancyBboxPatch((0.06, 0.16), 0.42, 0.45, boxstyle="round,pad=0.02", facecolor='#ECFDF5', edgecolor='#10B981', lw=1.2)
ax1.add_patch(z1)
ax1.text(0.09, 0.48, "★ LPU Main Park (South)", fontsize=7.5, fontweight='bold', color='#065F46')
ax1.text(0.09, 0.35, "Free Bay Probability: 94.2%", fontsize=7.0, color='#047857')
ax1.text(0.09, 0.22, "Walking: 280m • Occupancy: 62%", fontsize=6.8, color='#065F46')

# Zone 2 (Main Park North - High Saturation Alert)
z2 = patches.FancyBboxPatch((0.52, 0.16), 0.42, 0.45, boxstyle="round,pad=0.02", facecolor='#FEF2F2', edgecolor='#EF4444', lw=1.2)
ax1.add_patch(z2)
ax1.text(0.55, 0.48, "⚠ LPU Main Park (North)", fontsize=7.5, fontweight='bold', color='#991B1B')
ax1.text(0.55, 0.35, "Saturation Risk: 92.5% [FULL]", fontsize=7.0, color='#B91C1C')
ax1.text(0.55, 0.22, "Rerouted to South via Anti-Herding", fontsize=6.8, color='#991B1B')

# Panel 2: Vision & ROI Studio Mockup
ax2.axis('off')
card2 = patches.FancyBboxPatch((0.02, 0.05), 0.96, 0.90, boxstyle="round,pad=0.03", facecolor='#F8FAFC', edgecolor='#CBD5E1', lw=1.5)
ax2.add_patch(card2)

ax2.text(0.06, 0.80, "VISION & ROI STUDIO  •  Interactive Polygon PIP + WebGPU YOLO", fontsize=8.5, fontweight='bold', color='#0284C7')

# Draw mini parking ground with polygon ROI
canvas = patches.Rectangle((0.06, 0.14), 0.88, 0.58, facecolor='#1E293B')
ax2.add_patch(canvas)

# Drawn Polygon ROI (Green dotted)
poly = patches.Polygon([[0.12, 0.20], [0.35, 0.62], [0.85, 0.58], [0.72, 0.18]], closed=True, fill=True, facecolor='#10B981', alpha=0.25, edgecolor='#10B981', lw=1.5, ls='--')
ax2.add_patch(poly)

# Cars inside ROI (Green boxes with ground-contact red dot)
for cx, cy in [(0.25, 0.32), (0.42, 0.45), (0.58, 0.38), (0.68, 0.28)]:
    car_box = patches.Rectangle((cx, cy), 0.08, 0.12, facecolor='#38BDF8', alpha=0.5, edgecolor='#38BDF8', lw=1.0)
    ax2.add_patch(car_box)
    ax2.plot(cx + 0.04, cy, 'ro', markersize=3) # Ground contact point

# Car OUTSIDE ROI (Ignored by Jordan PIP)
car_out = patches.Rectangle((0.15, 0.55), 0.08, 0.12, facecolor='#94A3B8', alpha=0.3, edgecolor='#94A3B8', lw=1.0)
ax2.add_patch(car_out)

ax2.text(0.10, 0.64, "Live ROI: ZONE_BLOCK26  •  Cars In ROI: 4 (Tire-Contact PIP: Active)", fontsize=7, color='#FFFFFF', fontweight='bold')

plt.savefig('artifacts/ui_preview_collage.png', dpi=250, bbox_inches='tight')
plt.close()
print("Saved artifacts/ui_preview_collage.png successfully!")
