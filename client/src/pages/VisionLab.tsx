import React, { useState, useRef } from 'react';
import {
  Eye,
  Camera,
  Upload,
  Layers,
  Cpu,
  Sliders,
  CheckCircle2,
  Box,
  Crosshair,
  Maximize2,
  RefreshCw,
  Video
} from 'lucide-react';

interface DetectionBox {
  id: number;
  label: 'car' | 'two-wheeler' | 'bus';
  confidence: number;
  x: number;
  y: number;
  w: number;
  h: number;
}

const SAMPLE_DETECTIONS: DetectionBox[] = [
  { id: 1, label: 'car', confidence: 0.94, x: 120, y: 160, w: 110, h: 70 },
  { id: 2, label: 'car', confidence: 0.91, x: 260, y: 165, w: 105, h: 72 },
  { id: 3, label: 'car', confidence: 0.88, x: 400, y: 170, w: 112, h: 75 },
  { id: 4, label: 'two-wheeler', confidence: 0.89, x: 550, y: 220, w: 45, h: 50 },
  { id: 5, label: 'two-wheeler', confidence: 0.86, x: 610, y: 225, w: 42, h: 48 },
  { id: 6, label: 'car', confidence: 0.92, x: 180, y: 280, w: 120, h: 80 },
  { id: 7, label: 'car', confidence: 0.85, x: 330, y: 290, w: 118, h: 82 },
  { id: 8, label: 'bus', confidence: 0.96, x: 510, y: 130, w: 220, h: 100 },
];

export const VisionLab: React.FC = () => {
  const [selectedModel, setSelectedModel] = useState<'yolov8-custom' | 'yolo26l-base'>('yolov8-custom');
  const [confidenceThreshold, setConfidenceThreshold] = useState<number>(0.50);
  const [activeTab, setActiveTab] = useState<'feed' | 'roi' | 'benchmark'>('feed');
  const [isLiveCamera, setIsLiveCamera] = useState<boolean>(false);
  const [selectedGround, setSelectedGround] = useState<string>('CAM_BLOCK26_01');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const filteredDetections = SAMPLE_DETECTIONS.filter(d => d.confidence >= confidenceThreshold);

  const carCount = filteredDetections.filter(d => d.label === 'car').length;
  const twoWheelerCount = filteredDetections.filter(d => d.label === 'two-wheeler').length;
  const busCount = filteredDetections.filter(d => d.label === 'bus').length;
  const totalVehicles = filteredDetections.length;

  const toggleWebcam = async () => {
    if (isLiveCamera) {
      if (videoRef.current && videoRef.current.srcObject) {
        const stream = videoRef.current.srcObject as MediaStream;
        stream.getTracks().forEach(track => track.stop());
        videoRef.current.srcObject = null;
      }
      setIsLiveCamera(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ video: true });
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          videoRef.current.play();
        }
        setIsLiveCamera(true);
      } catch (err) {
        alert('Could not access local webcam. Please verify browser media permissions.');
      }
    }
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8">
      {/* Title */}
      <div className="mb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2 text-xs font-mono text-slateText-muted uppercase tracking-wider mb-1">
            <span>Computer Vision</span>
            <span>/</span>
            <span className="text-institutional-700">YOLO Ground Bay Telemetry</span>
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slateText-primary">
            Vision AI Laboratory
          </h1>
          <p className="text-sm text-slateText-secondary mt-0.5">
            CCTV stream inference, vehicle object detection, and polygon Region-of-Interest (ROI) demarcation.
          </p>
        </div>

        {/* Model Switcher Pill */}
        <div className="flex items-center gap-2 bg-surface p-1 rounded-md border border-surface-border shadow-sm text-xs font-mono">
          <span className="px-2 text-slateText-muted flex items-center gap-1">
            <Cpu className="h-3.5 w-3.5 text-institutional-700" />
            Model:
          </span>
          <button
            onClick={() => setSelectedModel('yolov8-custom')}
            className={`px-2.5 py-1 rounded transition-colors font-medium ${
              selectedModel === 'yolov8-custom'
                ? 'bg-institutional-900 text-white shadow-xs'
                : 'text-slateText-secondary hover:text-slateText-primary'
            }`}
          >
            YOLOv8x (best.pt)
          </button>
          <button
            onClick={() => setSelectedModel('yolo26l-base')}
            className={`px-2.5 py-1 rounded transition-colors font-medium ${
              selectedModel === 'yolo26l-base'
                ? 'bg-institutional-900 text-white shadow-xs'
                : 'text-slateText-secondary hover:text-slateText-primary'
            }`}
          >
            YOLO26-Large (Baseline)
          </button>
        </div>
      </div>

      {/* Main Viewport & Controls Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: Live Vision Canvas */}
        <div className="lg:col-span-8 space-y-4">
          <div className="bg-surface rounded-lg border border-surface-border overflow-hidden shadow-sm">
            {/* Viewport Header */}
            <div className="p-3.5 border-b border-surface-border bg-surface-subtle flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-1.5 font-mono text-xs text-slateText-secondary">
                  <Camera className="h-3.5 w-3.5 text-institutional-700" />
                  <select
                    value={selectedGround}
                    onChange={(e) => setSelectedGround(e.target.value)}
                    className="bg-surface border border-surface-border rounded px-2 py-0.5 text-xs text-slateText-primary focus:outline-none"
                  >
                    <option value="CAM_BLOCK26_01">CAM_BLOCK26_01 (School of CSE Ground)</option>
                    <option value="CAM_MAINGATE_01">CAM_MAINGATE_01 (LPU Main Gate)</option>
                    <option value="CAM_UNIMALL_01">CAM_UNIMALL_01 (Uni-Mall Deck)</option>
                    <option value="CAM_BLOCK34_01">CAM_BLOCK34_01 (Mechanical Engineering)</option>
                  </select>
                </div>
                <span className="font-mono text-[11px] text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                  {isLiveCamera ? 'WEBCAM ACTIVE' : 'STREAM: 1080p @ 30 FPS'}
                </span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  onClick={toggleWebcam}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded text-xs font-mono font-medium border transition-colors ${
                    isLiveCamera
                      ? 'bg-rose-50 text-rose-800 border-rose-300'
                      : 'bg-surface text-slateText-secondary border-surface-border hover:bg-surface-muted'
                  }`}
                >
                  <Video className="h-3.5 w-3.5" />
                  <span>{isLiveCamera ? 'Stop Webcam' : 'Use Webcam'}</span>
                </button>
              </div>
            </div>

            {/* Canvas / Video Container */}
            <div className="relative w-full aspect-video bg-slate-950 flex items-center justify-center overflow-hidden">
              {isLiveCamera ? (
                <video ref={videoRef} className="w-full h-full object-cover" autoPlay muted playsInline />
              ) : (
                /* Simulated Campus CCTV Frame */
                <div className="relative w-full h-full bg-slate-900 bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] flex items-center justify-center">
                  {/* Subtle Grid & Ground Markings */}
                  <div className="absolute inset-x-8 bottom-6 top-16 border-2 border-dashed border-slate-700/60 rounded flex items-center justify-center pointer-events-none">
                    <span className="font-mono text-xs uppercase tracking-widest text-slate-500">
                      Demarcated Parking Lot ROI (Zone CSE Ground)
                    </span>
                  </div>

                  {/* Render Bounding Boxes */}
                  {filteredDetections.map((det) => {
                    const color =
                      det.label === 'car'
                        ? 'border-blue-400 bg-blue-500/15 text-blue-200'
                        : det.label === 'two-wheeler'
                        ? 'border-emerald-400 bg-emerald-500/15 text-emerald-200'
                        : 'border-amber-400 bg-amber-500/15 text-amber-200';

                    return (
                      <div
                        key={det.id}
                        className={`absolute border-2 rounded ${color} transition-all pointer-events-none`}
                        style={{
                          left: `${(det.x / 800) * 100}%`,
                          top: `${(det.y / 450) * 100}%`,
                          width: `${(det.w / 800) * 100}%`,
                          height: `${(det.h / 450) * 100}%`,
                        }}
                      >
                        <span className="absolute -top-5 left-0 px-1 py-0.2 bg-slate-950/90 text-[10px] font-mono border border-slate-700 rounded text-slate-200">
                          {det.label} {(det.confidence * 100).toFixed(0)}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              )}

              {/* Live Inference HUD */}
              <div className="absolute bottom-3 left-3 bg-slate-950/80 backdrop-blur border border-slate-800 rounded px-3 py-1.5 text-[11px] font-mono text-slate-300 flex items-center gap-4">
                <span>Inference: <strong className="text-white">14.8 ms</strong> (TensorRT FP16)</span>
                <span>Resolution: <strong className="text-white">1920 &times; 1080</strong></span>
                <span>Active Model: <strong className="text-institutional-400">{selectedModel}</strong></span>
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Telemetry & Detections Breakdown */}
        <div className="lg:col-span-4 space-y-4">
          {/* Real-time Detections Card */}
          <div className="bg-surface rounded-lg border border-surface-border p-5 shadow-sm">
            <h2 className="text-sm font-semibold text-slateText-primary mb-3 flex items-center justify-between">
              <span>Vehicle Class Telemetry</span>
              <span className="font-mono text-xs text-institutional-700 bg-institutional-50 px-2 py-0.5 rounded border border-institutional-200">
                {totalVehicles} Detected
              </span>
            </h2>

            <div className="space-y-3 font-mono text-xs">
              <div className="p-3 bg-surface-subtle rounded-md border border-surface-border flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slateText-primary block">Four-Wheelers (Cars)</span>
                  <span className="text-[11px] text-slateText-muted">Standard parking bay</span>
                </div>
                <span className="text-xl font-bold text-slateText-primary tabular-nums">
                  {carCount}
                </span>
              </div>

              <div className="p-3 bg-surface-subtle rounded-md border border-surface-border flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slateText-primary block">Two-Wheelers (Motorcycles)</span>
                  <span className="text-[11px] text-slateText-muted">Compact bay slot</span>
                </div>
                <span className="text-xl font-bold text-slateText-primary tabular-nums">
                  {twoWheelerCount}
                </span>
              </div>

              <div className="p-3 bg-surface-subtle rounded-md border border-surface-border flex items-center justify-between">
                <div>
                  <span className="font-semibold text-slateText-primary block">Buses & Shuttles</span>
                  <span className="text-[11px] text-slateText-muted">Heavy transit bay</span>
                </div>
                <span className="text-xl font-bold text-slateText-primary tabular-nums">
                  {busCount}
                </span>
              </div>
            </div>
          </div>

          {/* Model Hyperparameters & Thresholds */}
          <div className="bg-surface rounded-lg border border-surface-border p-5 shadow-sm space-y-4">
            <h2 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
              <Sliders className="h-4 w-4 text-institutional-700" />
              Detection Hyperparameters
            </h2>

            <div>
              <div className="flex justify-between text-xs font-mono mb-1">
                <span className="text-slateText-secondary">Confidence Threshold:</span>
                <span className="font-semibold text-slateText-primary">
                  {(confidenceThreshold * 100).toFixed(0)}%
                </span>
              </div>
              <input
                type="range"
                min="0.20"
                max="0.95"
                step="0.05"
                value={confidenceThreshold}
                onChange={(e) => setConfidenceThreshold(parseFloat(e.target.value))}
                className="w-full accent-institutional-800"
              />
              <span className="text-[10px] text-slateText-muted block mt-1">
                Filters spurious ground artifacts and low-confidence shadows.
              </span>
            </div>

            <div className="pt-3 border-t border-surface-border space-y-2 text-xs font-mono text-slateText-secondary">
              <div className="flex justify-between">
                <span>mAP@50 (Vehicles):</span>
                <span className="font-semibold text-emerald-700">92.4%</span>
              </div>
              <div className="flex justify-between">
                <span>mAP@50-95 (Strict):</span>
                <span className="font-semibold text-slateText-primary">76.8%</span>
              </div>
              <div className="flex justify-between">
                <span>Weights Source:</span>
                <span className="text-slateText-muted">models/best.pt</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
