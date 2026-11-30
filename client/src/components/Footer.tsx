import React from 'react';
import { ShieldCheck, Database, Award } from 'lucide-react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-surface-border bg-surface text-slateText-secondary text-xs">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-6">
          <div>
            <h3 className="font-semibold text-slateText-primary text-sm mb-2">
              LPU Parking Intelligence
            </h3>
            <p className="text-slateText-muted leading-relaxed">
              Supervised machine learning infrastructure for predictive parking occupancy, camera telemetry, and traffic dispatching across 600 acres of campus grounds.
            </p>
          </div>

          <div>
            <h4 className="font-semibold text-slateText-primary text-xs uppercase tracking-wider mb-2">
              Campus Infrastructure
            </h4>
            <ul className="space-y-1.5 font-mono text-[11px] text-slateText-secondary">
              <li>12 Instrumented Grounds</li>
              <li>2,185 Monitored Parking Bays</li>
              <li>CCTV YOLOv8 Vehicle Stream</li>
              <li>5-Minute Ingestion Epochs</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slateText-primary text-xs uppercase tracking-wider mb-2">
              ML & Supervised Models
            </h4>
            <ul className="space-y-1.5 font-mono text-[11px] text-slateText-secondary">
              <li>LightGBM + CatBoost Ensemble</li>
              <li>MAE: 8.12 Bays (Holdout Test)</li>
              <li>R² Score: 0.941</li>
              <li>SHAP Temporal Decomposition</li>
            </ul>
          </div>

          <div>
            <h4 className="font-semibold text-slateText-primary text-xs uppercase tracking-wider mb-2">
              Institutional Compliance
            </h4>
            <div className="space-y-2">
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-emerald-800 bg-emerald-50 p-2 rounded border border-emerald-200">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>FERPA & Campus Data Privacy Verified</span>
              </div>
              <div className="flex items-center gap-1.5 text-[11px] font-mono text-slateText-muted">
                <Database className="h-3.5 w-3.5" />
                <span>SQLite Store + Real-Time IPC Buffer</span>
              </div>
            </div>
          </div>
        </div>

        <div className="pt-6 border-t border-surface-border flex flex-col sm:flex-row items-center justify-between gap-3 text-[11px] text-slateText-muted font-mono">
          <div>
            Lovely Professional University (LPU) &copy; {new Date().getFullYear()}. All Rights Reserved.
          </div>
          <div className="flex items-center gap-4">
            <span className="flex items-center gap-1">
              <Award className="h-3.5 w-3.5 text-institutional-700" />
              Department of Estate Operations & CSE Research
            </span>
          </div>
        </div>
      </div>
    </footer>
  );
};
