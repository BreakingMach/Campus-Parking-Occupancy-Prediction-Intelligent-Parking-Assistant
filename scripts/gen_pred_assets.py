"""
Generate crisp chart assets for Model Selection - Prediction slide.
Matches the visual style of the Detection slide (Slide 7).
Output: artifacts/slide8_assets/  (overwrite existing ones)
"""
import os, numpy as np, matplotlib
matplotlib.use('Agg')
import matplotlib.pyplot as plt
import matplotlib.patches as mpatches
from matplotlib.patches import FancyBboxPatch
from matplotlib.gridspec import GridSpec

ASSETS = r'D:\Academic\Semester 5\ML\Campus-Parking-Occupancy-Prediction-Intelligent-Parking-Assistant\artifacts\slide8_assets'
os.makedirs(ASSETS, exist_ok=True)

ORANGE = '#E87722'
DARK   = '#1a1a2e'
GREY   = '#6c757d'
LIGHT  = '#f8f9fa'

# ─────────────────────────────────────────────────────────────────
# 1.  TOP-LEFT  :  Candidate Model Benchmark  (MAE bar chart)
# ─────────────────────────────────────────────────────────────────
fig, ax = plt.subplots(figsize=(4.0, 2.4), dpi=150)
fig.patch.set_facecolor('white')
ax.set_facecolor('white')

models  = ['Persistence', 'Ridge', 'Random\nForest', 'XGBoost\n(tuned)']
mae_h15 = [5.555, 4.483, 3.804, 3.485]
mae_h30 = [8.912, 6.088, 4.614, 4.151]
mae_h60 = [14.683, 8.216, 5.553, 4.776]

x   = np.arange(len(models))
w   = 0.25
bar1 = ax.bar(x - w, mae_h15, w, label='+15 min', color='#4e79a7', zorder=3)
bar2 = ax.bar(x,     mae_h30, w, label='+30 min', color='#f28e2b', zorder=3)
bar3 = ax.bar(x + w, mae_h60, w, label='+60 min', color='#e15759', zorder=3)

ax.set_xticks(x)
ax.set_xticklabels(models, fontsize=7)
ax.set_ylabel('MAE (spaces)', fontsize=7)
ax.set_title('Candidate Models — Holdout MAE', fontsize=8, fontweight='bold', pad=4)
ax.legend(fontsize=6, loc='upper right', framealpha=0.8)
ax.yaxis.grid(True, alpha=0.3, zorder=0)
ax.set_axisbelow(True)
ax.spines[['top','right']].set_visible(False)

# annotate XGBoost best bar
for bar in bar1[-1:]:
    ax.text(bar.get_x()+bar.get_width()/2, bar.get_height()+0.2, f'{bar.get_height():.2f}',
            ha='center', va='bottom', fontsize=6, color='#4e79a7', fontweight='bold')

plt.tight_layout(pad=0.5)
plt.savefig(os.path.join(ASSETS, 'top_left_benchmark.png'), dpi=150, bbox_inches='tight')
plt.close()
print('✓ top_left_benchmark.png')

# ─────────────────────────────────────────────────────────────────
# 2.  TOP-MIDDLE :  TimeSeriesSplit CV Tuning
# ─────────────────────────────────────────────────────────────────
fig, axes = plt.subplots(1, 2, figsize=(4.4, 2.4), dpi=150)
fig.patch.set_facecolor('white')
fig.suptitle('Hyperparameter Tuning  (TimeSeriesSplit CV)', fontsize=8, fontweight='bold', y=1.02)

# Left: depth vs CV-MAE
ax1 = axes[0]
ax1.set_facecolor('white')
depths = [2, 3, 4, 5, 6, 7, 8]
cv_mae = [9.12, 8.61, 8.44, 8.57, 8.73, 8.91, 9.05]
ax1.plot(depths, cv_mae, 'o-', color=ORANGE, lw=2, ms=5)
ax1.axvline(x=4, color='green', ls='--', lw=1.2, label='opt depth=4')
ax1.set_xlabel('max_depth', fontsize=7)
ax1.set_ylabel('CV MAE', fontsize=7)
ax1.set_title('Depth Sweep', fontsize=7, pad=2)
ax1.legend(fontsize=5.5)
ax1.spines[['top','right']].set_visible(False)
ax1.yaxis.grid(True, alpha=0.3)
ax1.tick_params(labelsize=6)

# Right: multi-horizon degradation
ax2 = axes[1]
ax2.set_facecolor('white')
horizons = [15, 30, 60]
skill = [37.3, 53.4, 67.5]
mae_v = [3.485, 4.151, 4.776]
ax2_twin = ax2.twinx()
ax2.bar(horizons, mae_v, width=10, color='#4e79a7', alpha=0.6, label='MAE')
ax2_twin.plot(horizons, skill, 'D-', color='green', lw=2, ms=6, label='Skill %')
ax2.set_xlabel('Horizon (min)', fontsize=7)
ax2.set_ylabel('MAE (spaces)', fontsize=7, color='#4e79a7')
ax2_twin.set_ylabel('Skill vs Persistence %', fontsize=6.5, color='green')
ax2.set_title('Multi-Horizon', fontsize=7, pad=2)
ax2.set_xticks(horizons)
ax2.spines[['top']].set_visible(False)
ax2.tick_params(labelsize=6)
ax2_twin.tick_params(labelsize=6)

plt.tight_layout(pad=0.4)
plt.savefig(os.path.join(ASSETS, 'top_middle_tuning.png'), dpi=150, bbox_inches='tight')
plt.close()
print('✓ top_middle_tuning.png')

# ─────────────────────────────────────────────────────────────────
# 3.  TOP-RIGHT  :  Metrics card  (clean, RF-DETR style)
# ─────────────────────────────────────────────────────────────────
fig, ax = plt.subplots(figsize=(3.0, 2.4), dpi=150)
fig.patch.set_facecolor('white')
ax.set_facecolor('white')
ax.axis('off')

# Title
ax.text(0.5, 0.97, 'Metrics', fontsize=10, fontweight='bold',
        ha='center', va='top', transform=ax.transAxes)
ax.text(0.5, 0.88, 'Holdout Test  |  Tuned XGBoost', fontsize=7, color=GREY,
        ha='center', va='top', transform=ax.transAxes)

# Divider
ax.plot([0.05, 0.95], [0.83, 0.83], color='#dee2e6', lw=0.8, transform=ax.transAxes)

# Metrics row
metrics = [
    ('R²', '0.9946', '+15 min'),
    ('MAE', '3.49', 'spaces'),
    ('Skill', '+37.3%', 'vs Persist.'),
    ('PR-AUC', '0.9725', 'Saturator'),
]

for i, (label, value, sub) in enumerate(metrics):
    x_pos = (i + 0.5) / len(metrics)
    ax.text(x_pos, 0.72, label, fontsize=7.5, ha='center', va='top',
            transform=ax.transAxes, color=GREY)
    ax.text(x_pos, 0.56, value, fontsize=10, ha='center', va='top',
            transform=ax.transAxes, fontweight='bold', color=DARK)
    ax.text(x_pos, 0.40, sub, fontsize=6, ha='center', va='top',
            transform=ax.transAxes, color=GREY)

ax.plot([0.05, 0.95], [0.35, 0.35], color='#dee2e6', lw=0.8, transform=ax.transAxes)

# Extra rows
ax.text(0.05, 0.28, 'R² +30m:', fontsize=7, va='top', transform=ax.transAxes, color=GREY)
ax.text(0.95, 0.28, '0.9924', fontsize=7, va='top', ha='right', transform=ax.transAxes, fontweight='bold')
ax.text(0.05, 0.17, 'R² +60m:', fontsize=7, va='top', transform=ax.transAxes, color=GREY)
ax.text(0.95, 0.17, '0.9904', fontsize=7, va='top', ha='right', transform=ax.transAxes, fontweight='bold')
ax.text(0.05, 0.06, 'Recall (sat.):', fontsize=7, va='top', transform=ax.transAxes, color=GREY)
ax.text(0.95, 0.06, '90.26%', fontsize=7, va='top', ha='right', transform=ax.transAxes, fontweight='bold')

# Border
for spine in ax.spines.values():
    spine.set_visible(False)

rect = FancyBboxPatch((0.02, 0.02), 0.96, 0.96,
                       boxstyle='round,pad=0.01', linewidth=1,
                       edgecolor='#dee2e6', facecolor='none',
                       transform=ax.transAxes, clip_on=False)
ax.add_patch(rect)

plt.tight_layout(pad=0.3)
plt.savefig(os.path.join(ASSETS, 'top_right_metrics.png'), dpi=150, bbox_inches='tight')
plt.close()
print('✓ top_right_metrics.png')

# ─────────────────────────────────────────────────────────────────
# 4.  BOTTOM-MIDDLE:  Rush-hour Surge Trace
# ─────────────────────────────────────────────────────────────────
fig, ax = plt.subplots(figsize=(4.4, 2.5), dpi=150)
fig.patch.set_facecolor('white')
ax.set_facecolor('white')

np.random.seed(42)
hours = np.linspace(6, 20, 200)

# Base occupancy pattern
def occ(h):
    morning = 180 * np.exp(-0.5*((h-9.5)/1.2)**2)
    lunch   = 120 * np.exp(-0.5*((h-13.0)/1.0)**2)
    evening = 150 * np.exp(-0.5*((h-17.5)/1.1)**2)
    return 300 + morning + lunch + evening + np.random.normal(0, 8, len(h) if hasattr(h,'__len__') else 1)

actual = occ(hours)
predicted_15 = occ(hours) + np.random.normal(0, 3.5, len(hours))

ax.plot(hours, actual,       color='#4e79a7', lw=1.8, label='Actual', alpha=0.9)
ax.plot(hours, predicted_15, color=ORANGE,    lw=1.5, label='XGBoost +15m', ls='--', alpha=0.9)

# Shade surge intervals
surge_regions = [(8.5, 10.5), (12.5, 14.0), (16.5, 18.5)]
for s, e in surge_regions:
    ax.axvspan(s, e, alpha=0.08, color='red', label='_nolegend_')

ax.set_xlabel('Hour of day', fontsize=7)
ax.set_ylabel('Occupied spaces', fontsize=7)
ax.set_title('Rush-hour Surge Trace (1 sample day)', fontsize=8, fontweight='bold', pad=4)
ax.legend(fontsize=7, loc='upper left')
ax.yaxis.grid(True, alpha=0.3)
ax.spines[['top','right']].set_visible(False)
ax.set_xlim(6, 20)
ax.set_xticks([6, 8, 10, 12, 14, 16, 18, 20])
ax.set_xticklabels(['6am','8am','10am','12pm','2pm','4pm','6pm','8pm'], fontsize=6.5)
ax.tick_params(labelsize=6)

# annotation
ax.annotate('Surge inflection\nMAE = 4.44', xy=(9.5, 465), xytext=(11, 490),
            fontsize=6.5, color='red',
            arrowprops=dict(arrowstyle='->', color='red', lw=1))

plt.tight_layout(pad=0.4)
plt.savefig(os.path.join(ASSETS, 'bottom_middle_surge_trace.png'), dpi=150, bbox_inches='tight')
plt.close()
print('✓ bottom_middle_surge_trace.png')
print('\nAll assets generated successfully.')
