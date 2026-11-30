import React from 'react';

export const Footer: React.FC = () => {
  return (
    <footer className="mt-auto border-t border-surface-border bg-white/95 backdrop-blur-md text-slateText-secondary text-xs pointer-events-auto">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between gap-2 font-mono text-[11px] text-slateText-muted">
        <span>Lovely Professional University — Campus Parking Occupancy Prediction System</span>
        <span>12 Monitored Grounds · 2,185 Operational Bays · XGBoost + YOLO Telemetry</span>
      </div>
    </footer>
  );
};
