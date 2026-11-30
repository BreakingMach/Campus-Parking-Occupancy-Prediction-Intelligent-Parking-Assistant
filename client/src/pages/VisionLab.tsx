import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Camera,
  Video,
  VideoOff,
  Sliders,
  Square,
  Pentagon,
  Trash2,
  Upload,
  Save,
  Download,
  Radio,
  Crosshair,
  Scale,
} from 'lucide-react';
import {
  fetchCameras,
  updateCamera,
  fetchCameraRoi,
  fetchCameraRoiHistory,
  saveCameraRoi,
  activateCameraRoiVersion,
  detectImage,
  detectFrame,
  ingestCameraCount,
} from '../api/client';
import type { CameraItem, RoiVersion } from '../types';

export const VisionLab: React.FC = () => {
  const [cameras, setCameras] = useState<CameraItem[]>([]);
  const [sourceTypes, setSourceTypes] = useState<string[]>([]);
  const [camEdits, setCamEdits] = useState<Record<string, { source_type: string; source_url: string; enabled: boolean }>>({});

  // Webcam state
  const [webcamActive, setWebcamActive] = useState(false);
  const [detectingWebcam, setDetectingWebcam] = useState(false);
  const [webcamStats, setWebcamStats] = useState({ count: 0, latencyMs: 0, fps: 0 });
  const [webcamAnnotatedSrc, setWebcamAnnotatedSrc] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const detectTimerRef = useRef<number | null>(null);

  // ROI Studio & Upload state
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [loadedImg, setLoadedImg] = useState<HTMLImageElement | null>(null);
  const [roiMode, setRoiMode] = useState<'polygon' | 'box'>('polygon');
  const [roiPoints, setRoiPoints] = useState<number[][]>([]);
  const [boxStart, setBoxStart] = useState<number[] | null>(null);
  const [isDrawingBox, setIsDrawingBox] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  // Camera ROI Persistence
  const [roiCameraId, setRoiCameraId] = useState<string>('');
  const [roiHistory, setRoiHistory] = useState<RoiVersion[]>([]);

  // Detection Results
  const [modelChoice, setModelChoice] = useState<'both' | 'best' | 'yolo26l'>('both');
  const [runningDetect, setRunningDetect] = useState(false);
  const [detectResult, setDetectResult] = useState<Record<string, any> | null>(null);
  const [notice, setNotice] = useState<{ tone: 'ok' | 'err' | 'warn'; text: string } | null>(null);

  const notify = (text: string, tone: 'ok' | 'err' | 'warn' = 'ok') => {
    setNotice({ tone, text });
    setTimeout(() => setNotice(null), 5000);
  };

  const loadCamerasList = useCallback(async () => {
    try {
      const res = await fetchCameras();
      setCameras(res.cameras);
      setSourceTypes(res.source_types);
      const map: Record<string, { source_type: string; source_url: string; enabled: boolean }> = {};
      res.cameras.forEach((c) => {
        map[c.camera_id] = {
          source_type: c.source_type || 'none',
          source_url: c.source_url || '',
          enabled: c.enabled,
        };
      });
      setCamEdits(map);
      if (res.cameras.length > 0) {
        setRoiCameraId((prev) => prev || res.cameras[0].camera_id);
      }
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load cameras', 'err');
    }
  }, []);

  useEffect(() => {
    loadCamerasList();
    return () => {
      if (detectTimerRef.current) clearInterval(detectTimerRef.current);
      if (streamRef.current) streamRef.current.getTracks().forEach((t) => t.stop());
    };
  }, [loadCamerasList]);

  useEffect(() => {
    if (!roiCameraId) return;
    fetchCameraRoiHistory(roiCameraId)
      .then((res) => setRoiHistory(res.versions))
      .catch(() => setRoiHistory([]));
  }, [roiCameraId]);

  // Redraw canvas whenever image or ROI points change
  const redrawCanvas = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas || !loadedImg) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(loadedImg, 0, 0, canvas.width, canvas.height);

    if (roiPoints.length < 2) return;
    ctx.save();
    ctx.strokeStyle = '#1e3a8a';
    ctx.lineWidth = Math.max(3, Math.round(canvas.width / 400));
    ctx.fillStyle = 'rgba(37, 99, 235, 0.22)';
    ctx.beginPath();
    ctx.moveTo(roiPoints[0][0], roiPoints[0][1]);
    for (let i = 1; i < roiPoints.length; i++) {
      ctx.lineTo(roiPoints[i][0], roiPoints[i][1]);
    }
    if (roiPoints.length >= 3) {
      ctx.closePath();
      ctx.fill();
    }
    ctx.stroke();

    ctx.fillStyle = '#2563eb';
    roiPoints.forEach(([x, y]) => {
      ctx.beginPath();
      ctx.arc(x, y, Math.max(4, Math.round(canvas.width / 200)), 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.restore();
  }, [loadedImg, roiPoints]);

  useEffect(() => {
    redrawCanvas();
  }, [redrawCanvas]);

  const handleSaveCamera = async (cameraId: string) => {
    const edit = camEdits[cameraId];
    if (!edit) return;
    try {
      await updateCamera(cameraId, {
        source_type: edit.source_type,
        source_url: edit.source_url.trim() || null,
        enabled: edit.enabled,
      });
      notify(`Camera ${cameraId} settings saved.`);
      loadCamerasList();
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Camera update failed', 'err');
    }
  };

  // Webcam controls
  const toggleWebcam = async () => {
    if (webcamActive) {
      if (detectTimerRef.current) {
        clearInterval(detectTimerRef.current);
        detectTimerRef.current = null;
      }
      setDetectingWebcam(false);
      setWebcamAnnotatedSrc(null);
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((t) => t.stop());
        streamRef.current = null;
      }
      if (videoRef.current) videoRef.current.srcObject = null;
      setWebcamActive(false);
    } else {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play();
        }
        setWebcamActive(true);
      } catch (err) {
        notify(`Camera access denied: ${err instanceof Error ? err.message : 'Unavailable'}`, 'err');
      }
    }
  };

  const captureFrameAndDetect = useCallback(async () => {
    const vid = videoRef.current;
    if (!vid || !vid.videoWidth) return;
    const c = document.createElement('canvas');
    c.width = vid.videoWidth;
    c.height = vid.videoHeight;
    c.getContext('2d')?.drawImage(vid, 0, 0);

    c.toBlob(
      async (blob) => {
        if (!blob) return;
        const fd = new FormData();
        fd.append('file', blob, 'frame.jpg');
        try {
          const d = await detectFrame(fd);
          if (typeof d.annotated_image_base64 === 'string' && d.annotated_image_base64) {
            setWebcamAnnotatedSrc(`data:image/jpeg;base64,${d.annotated_image_base64}`);
          }
          setWebcamStats((prev) => ({
            count: Number(d.vehicle_count ?? d.vehicle_count_total ?? 0),
            latencyMs: Number(d.inference_time_ms ?? 0),
            fps: prev.fps + 1,
          }));
        } catch (err) {
          notify(err instanceof Error ? err.message : 'Frame inference error', 'warn');
        }
      },
      'image/jpeg',
      0.82
    );
  }, []);

  const toggleWebcamInference = () => {
    if (detectingWebcam) {
      if (detectTimerRef.current) {
        clearInterval(detectTimerRef.current);
        detectTimerRef.current = null;
      }
      setDetectingWebcam(false);
      setWebcamAnnotatedSrc(null);
    } else {
      setDetectingWebcam(true);
      captureFrameAndDetect();
      detectTimerRef.current = window.setInterval(captureFrameAndDetect, 1800);
    }
  };

  // Image Upload + Canvas
  const loadImageFile = (file: File) => {
    setSelectedFile(file);
    const reader = new FileReader();
    reader.onload = (ev) => {
      const img = new Image();
      img.onload = () => {
        setLoadedImg(img);
        setRoiPoints([]);
        if (canvasRef.current) {
          canvasRef.current.width = img.naturalWidth || img.width;
          canvasRef.current.height = img.naturalHeight || img.height;
        }
      };
      img.src = String(ev.target?.result || '');
    };
    reader.readAsDataURL(file);
  };

  const canvasCoords = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    if (!canvas) return [0, 0];
    const rect = canvas.getBoundingClientRect();
    return [
      Math.round(((e.clientX - rect.left) * canvas.width) / rect.width),
      Math.round(((e.clientY - rect.top) * canvas.height) / rect.height),
    ];
  };

  const handleCanvasMouseDown = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const pt = canvasCoords(e);
    if (roiMode === 'polygon') {
      setRoiPoints((prev) => [...prev, pt]);
    } else {
      setIsDrawingBox(true);
      setBoxStart(pt);
      setRoiPoints([pt]);
    }
  };

  const handleCanvasMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (roiMode !== 'box' || !isDrawingBox || !boxStart) return;
    const pt = canvasCoords(e);
    const x1 = Math.min(boxStart[0], pt[0]);
    const y1 = Math.min(boxStart[1], pt[1]);
    const x2 = Math.max(boxStart[0], pt[0]);
    const y2 = Math.max(boxStart[1], pt[1]);
    setRoiPoints([
      [x1, y1],
      [x2, y1],
      [x2, y2],
      [x1, y2],
    ]);
  };

  const handleCanvasMouseUp = () => {
    if (roiMode === 'box' && isDrawingBox) {
      setIsDrawingBox(false);
    }
  };

  const handleSaveRoi = async () => {
    if (!roiCameraId) return;
    if (roiPoints.length < 3) {
      notify('Draw a polygon or box ROI with at least 3 vertices first.', 'warn');
      return;
    }
    try {
      const saved = await saveCameraRoi(roiCameraId, {
        polygon: roiPoints,
        image_width: canvasRef.current?.width || null,
        image_height: canvasRef.current?.height || null,
        note: 'Updated from Studio',
      });
      notify(`Saved ROI v${saved.version} for ${roiCameraId}.`);
      loadCamerasList();
      fetchCameraRoiHistory(roiCameraId).then((r) => setRoiHistory(r.versions)).catch(() => {});
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to save ROI', 'err');
    }
  };

  const handleLoadRoi = async () => {
    if (!roiCameraId) return;
    try {
      const res = await fetchCameraRoi(roiCameraId);
      if (!res.active) {
        notify(`${roiCameraId} has no saved ROI (using full frame).`, 'warn');
        return;
      }
      setRoiPoints(res.active.polygon);
      notify(`Loaded ROI v${res.active.version} (${res.active.polygon.length} points).`);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load ROI', 'err');
    }
  };

  const handleActivateHistoryVersion = async (v: number) => {
    if (!roiCameraId || !v) return;
    try {
      const res = await activateCameraRoiVersion(roiCameraId, v);
      setRoiPoints(res.polygon);
      notify(`Activated ROI v${res.version} for ${roiCameraId}.`);
      loadCamerasList();
      fetchCameraRoiHistory(roiCameraId).then((r) => setRoiHistory(r.versions)).catch(() => {});
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Rollback failed', 'err');
    }
  };

  const handleRunDetection = async () => {
    if (!selectedFile) return;
    if (roiPoints.length > 0 && roiPoints.length < 3) {
      notify('Complete ROI polygon with at least 3 vertices or clear ROI.', 'warn');
      return;
    }
    setRunningDetect(true);
    try {
      const fd = new FormData();
      fd.append('file', selectedFile);
      fd.append('model_choice', modelChoice);
      if (roiPoints.length >= 3) {
        fd.append('roi', JSON.stringify(roiPoints));
      }
      const res = await detectImage(fd);
      setDetectResult(res);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Server detection failed', 'err');
    } finally {
      setRunningDetect(false);
    }
  };

  const handlePublishCount = async () => {
    const cam = cameras.find((c) => c.camera_id === roiCameraId);
    if (!cam) return;
    const count = detectResult
      ? Number(detectResult.vehicle_count ?? detectResult.best_model?.vehicle_count_roi ?? NaN)
      : detectingWebcam
      ? webcamStats.count
      : NaN;
    if (isNaN(count)) {
      notify('Run image or live webcam detection before publishing count.', 'warn');
      return;
    }
    try {
      const r = await ingestCameraCount({
        zone_id: cam.zone_id,
        camera_id: cam.camera_id,
        count,
        source: 'camera',
      });
      notify(
        `Ingested ${r.zone_total} vehicles into ${cam.zone_name} (${Math.round(r.occupancy_rate * 100)}% capacity).`
      );
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to publish count', 'err');
    }
  };

  const bestModel = detectResult?.best_model || (modelChoice === 'best' ? detectResult : null);
  const yoloModel = detectResult?.yolo26l_model || (modelChoice === 'yolo26l' ? detectResult : null);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 space-y-6 pointer-events-none">
      {/* Header */}
      <div className="bg-slate-950/75 backdrop-blur-md border border-white/15 rounded-lg p-5 text-white shadow-lg flex flex-col md:flex-row justify-between md:items-center gap-4 pointer-events-auto">
        <div>
          <div className="text-[11px] font-mono uppercase tracking-wider text-slate-300">
            Computer Vision Pipeline · Point-in-Polygon Filtering
          </div>
          <h1 className="text-xl font-bold tracking-tight mt-0.5">Camera Perception & ROI Studio</h1>
          <p className="text-xs text-slate-300 mt-1">
            Configure camera streams, calibrate ROI boundaries, execute dual-model YOLO inference (<code className="text-slate-100">best.pt</code> vs <code className="text-slate-100">yolo26l.pt</code>), and ingest ground vehicle counts.
          </p>
        </div>
        <span className="text-xs font-mono px-3 py-1.5 rounded bg-black/40 border border-white/15 text-slate-200 self-start md:self-auto">
          Server Inference Endpoint Active
        </span>
      </div>

      {notice && (
        <div
          className={`rounded-md px-4 py-2.5 text-xs font-medium border pointer-events-auto shadow-sm backdrop-blur-md ${
            notice.tone === 'err'
              ? 'bg-rose-50/95 border-rose-200 text-rose-800'
              : notice.tone === 'warn'
              ? 'bg-amber-50/95 border-amber-200 text-amber-900'
              : 'bg-emerald-50/95 border-emerald-200 text-emerald-800'
          }`}
        >
          {notice.text}
        </div>
      )}

      {/* Camera Admin Table */}
      <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border shadow-sm overflow-hidden pointer-events-auto">
        <div className="px-5 py-4 border-b border-surface-border flex flex-col sm:flex-row justify-between sm:items-center gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
              <Sliders className="h-4 w-4 text-institutional-800" />
              <span>Camera Control & Stream Sources</span>
            </h2>
            <p className="text-xs text-slateText-muted">
              Assign camera stream protocols, toggle active monitoring, and bind versioned ROI polygons.
            </p>
          </div>
          <span className="text-[10px] font-mono uppercase tracking-wider px-2.5 py-1 rounded bg-slate-900 text-white self-start">
            Administrator Only
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-surface-subtle border-b border-surface-border font-mono uppercase text-[11px] text-slateText-secondary">
              <tr>
                <th className="px-4 py-3 font-semibold">Camera</th>
                <th className="px-4 py-3 font-semibold">Ground</th>
                <th className="px-4 py-3 font-semibold">Source Type</th>
                <th className="px-4 py-3 font-semibold min-w-[14rem]">Stream URL / File</th>
                <th className="px-4 py-3 font-semibold">Enabled</th>
                <th className="px-4 py-3 font-semibold">Active ROI</th>
                <th className="px-4 py-3 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-surface-border">
              {cameras.map((c) => {
                const edit = camEdits[c.camera_id] || {
                  source_type: c.source_type,
                  source_url: c.source_url || '',
                  enabled: c.enabled,
                };
                return (
                  <tr key={c.camera_id} className="hover:bg-surface-subtle/60">
                    <td className="px-4 py-2.5 font-mono font-semibold text-slateText-primary whitespace-nowrap">
                      {c.camera_id}
                    </td>
                    <td className="px-4 py-2.5 text-slateText-primary">{c.zone_name}</td>
                    <td className="px-4 py-2.5">
                      <select
                        value={edit.source_type}
                        onChange={(e) =>
                          setCamEdits((p) => ({
                            ...p,
                            [c.camera_id]: { ...edit, source_type: e.target.value },
                          }))
                        }
                        className="bg-surface-subtle border border-surface-border rounded px-2 py-1 text-xs font-mono"
                      >
                        {sourceTypes.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="text"
                        value={edit.source_url}
                        onChange={(e) =>
                          setCamEdits((p) => ({
                            ...p,
                            [c.camera_id]: { ...edit, source_url: e.target.value },
                          }))
                        }
                        placeholder="rtsp://... or https://..."
                        className="w-full bg-surface-subtle border border-surface-border rounded px-2.5 py-1 text-xs font-mono"
                      />
                    </td>
                    <td className="px-4 py-2.5">
                      <input
                        type="checkbox"
                        checked={edit.enabled}
                        onChange={(e) =>
                          setCamEdits((p) => ({
                            ...p,
                            [c.camera_id]: { ...edit, enabled: e.target.checked },
                          }))
                        }
                        className="h-4 w-4 accent-institutional-800"
                      />
                    </td>
                    <td className="px-4 py-2.5 font-mono text-xs">
                      {c.active_roi_version ? (
                        <span className="text-emerald-700 font-semibold">
                          v{c.active_roi_version}{' '}
                          <span className="text-slateText-muted font-normal">({c.active_roi_points} pts)</span>
                        </span>
                      ) : (
                        <span className="text-slateText-muted">Full frame</span>
                      )}
                    </td>
                    <td className="px-4 py-2.5 text-right whitespace-nowrap space-x-1.5">
                      <button
                        type="button"
                        onClick={() => handleSaveCamera(c.camera_id)}
                        className="px-2.5 py-1 bg-institutional-900 hover:bg-institutional-800 text-white rounded text-xs font-medium"
                      >
                        Save
                      </button>
                      <button
                        type="button"
                        onClick={() => setRoiCameraId(c.camera_id)}
                        className="px-2.5 py-1 bg-white border border-surface-border hover:bg-surface-muted rounded text-xs font-medium text-slateText-primary"
                      >
                        Target ROI
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {/* Workbench Two Columns */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pointer-events-auto">
        {/* Panel 1: Webcam Inference */}
        <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-surface-border pb-3">
            <h2 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
              <Camera className="h-4 w-4 text-institutional-800" />
              <span>Hardware Webcam Feed</span>
            </h2>
            <span
              className={`text-[11px] font-mono px-2.5 py-0.5 rounded border ${
                detectingWebcam
                  ? 'bg-institutional-50 text-institutional-900 border-institutional-200 font-semibold'
                  : webcamActive
                  ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                  : 'bg-surface-muted text-slateText-muted border-surface-border'
              }`}
            >
              {detectingWebcam ? 'Inferring Frames' : webcamActive ? 'Camera Active' : 'Idle'}
            </span>
          </div>

          <div className="relative bg-slate-950 rounded-md overflow-hidden aspect-video flex items-center justify-center border border-slate-800">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-contain ${webcamActive ? 'block' : 'hidden'}`}
            />
            {webcamAnnotatedSrc && (
              <img
                src={webcamAnnotatedSrc}
                alt="Annotated frame"
                className="absolute inset-0 w-full h-full object-contain pointer-events-none"
              />
            )}
            {!webcamActive && (
              <div className="text-center text-slate-400 p-6 flex flex-col items-center">
                <VideoOff className="h-9 w-9 mb-2 text-slate-600" />
                <p className="text-xs font-medium text-slate-300">Webcam inactive</p>
                <p className="text-[11px] text-slate-500 mt-1">Start webcam to sample live optical frames.</p>
              </div>
            )}
            {detectingWebcam && (
              <div className="absolute top-3 left-3 bg-slate-950/85 text-white px-3 py-1.5 rounded border border-white/15 text-[11px] font-mono space-y-0.5 tabular-nums">
                <div>Vehicles: <strong className="text-emerald-400">{webcamStats.count}</strong></div>
                <div>Latency: <strong>{webcamStats.latencyMs} ms</strong></div>
              </div>
            )}
          </div>

          <div className="flex gap-2">
            <button
              type="button"
              onClick={toggleWebcam}
              className="flex-1 py-2 px-3 rounded-md bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium flex items-center justify-center gap-2"
            >
              <Video className="h-3.5 w-3.5" />
              <span>{webcamActive ? 'Stop Webcam' : 'Start Webcam'}</span>
            </button>
            <button
              type="button"
              disabled={!webcamActive}
              onClick={toggleWebcamInference}
              className="flex-1 py-2 px-3 rounded-md bg-institutional-900 hover:bg-institutional-800 disabled:bg-surface-muted disabled:text-slateText-muted text-white text-xs font-medium flex items-center justify-center gap-2"
            >
              <Crosshair className="h-3.5 w-3.5" />
              <span>{detectingWebcam ? 'Stop Inference' : 'Start Inference'}</span>
            </button>
          </div>
        </div>

        {/* Panel 2: Interactive ROI Studio & Image Upload */}
        <div className="bg-white/95 backdrop-blur-md p-5 rounded-lg border border-surface-border shadow-sm space-y-4">
          <div className="flex justify-between items-center border-b border-surface-border pb-3">
            <h2 className="text-sm font-semibold text-slateText-primary flex items-center gap-2">
              <Pentagon className="h-4 w-4 text-institutional-800" />
              <span>Interactive ROI & Dual-Model Inference</span>
            </h2>
            <span className="text-[11px] font-mono px-2.5 py-0.5 rounded bg-surface-muted text-slateText-secondary border border-surface-border">
              {roiPoints.length === 0 ? 'Full Lot' : `${roiPoints.length} vertices`}
            </span>
          </div>

          {/* Canvas Frame */}
          <div className="relative bg-slate-950 rounded-md overflow-hidden aspect-video flex items-center justify-center border border-slate-800">
            <canvas
              ref={canvasRef}
              onMouseDown={handleCanvasMouseDown}
              onMouseMove={handleCanvasMouseMove}
              onMouseUp={handleCanvasMouseUp}
              className={`w-full h-full object-contain cursor-crosshair ${loadedImg ? 'block' : 'hidden'}`}
            />
            {!loadedImg && (
              <div className="text-center text-slate-400 p-6 flex flex-col items-center">
                <Upload className="h-9 w-9 mb-2 text-slate-600" />
                <p className="text-xs font-medium text-slate-300">Upload a parking lot frame</p>
                <p className="text-[11px] text-slate-500 mt-1">
                  Draw bounding boxes or polygon vertices to exclude perimeter through-traffic.
                </p>
              </div>
            )}
          </div>

          {/* Drawing Tools */}
          <div className="flex flex-wrap items-center gap-1.5 p-2 bg-surface-subtle rounded-md border border-surface-border text-xs">
            <span className="font-mono text-[11px] text-slateText-muted mr-1">ROI Mode:</span>
            <button
              type="button"
              onClick={() => setRoiMode('polygon')}
              className={`px-2.5 py-1 rounded border text-xs font-medium flex items-center gap-1 ${
                roiMode === 'polygon'
                  ? 'bg-institutional-900 text-white border-institutional-900'
                  : 'bg-white text-slateText-secondary border-surface-border'
              }`}
            >
              <Pentagon className="h-3 w-3" />
              <span>Polygon</span>
            </button>
            <button
              type="button"
              onClick={() => setRoiMode('box')}
              className={`px-2.5 py-1 rounded border text-xs font-medium flex items-center gap-1 ${
                roiMode === 'box'
                  ? 'bg-institutional-900 text-white border-institutional-900'
                  : 'bg-white text-slateText-secondary border-surface-border'
              }`}
            >
              <Square className="h-3 w-3" />
              <span>Box</span>
            </button>
            <button
              type="button"
              onClick={() => setRoiPoints([])}
              className="px-2.5 py-1 rounded border border-surface-border bg-white hover:bg-rose-50 hover:text-rose-700 text-xs font-medium flex items-center gap-1"
            >
              <Trash2 className="h-3 w-3" />
              <span>Clear</span>
            </button>
          </div>

          {/* Camera ROI Persistence & Ingest */}
          <div className="flex flex-wrap items-center gap-1.5 p-2 bg-institutional-50/70 rounded-md border border-institutional-200 text-xs">
            <select
              value={roiCameraId}
              onChange={(e) => setRoiCameraId(e.target.value)}
              className="bg-white border border-surface-border rounded px-2 py-1 text-xs font-mono"
            >
              {cameras.map((c) => (
                <option key={c.camera_id} value={c.camera_id}>
                  {c.camera_id}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handleSaveRoi}
              className="px-2.5 py-1 rounded bg-slate-900 hover:bg-institutional-800 text-white font-medium flex items-center gap-1"
            >
              <Save className="h-3 w-3" />
              <span>Save ROI</span>
            </button>
            <button
              type="button"
              onClick={handleLoadRoi}
              className="px-2.5 py-1 rounded bg-white border border-surface-border hover:bg-surface-muted font-medium flex items-center gap-1"
            >
              <Download className="h-3 w-3" />
              <span>Load</span>
            </button>
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) handleActivateHistoryVersion(parseInt(e.target.value, 10));
              }}
              className="bg-white border border-surface-border rounded px-2 py-1 text-xs font-mono"
            >
              <option value="">History ({roiHistory.length})</option>
              {roiHistory.map((h) => (
                <option key={h.version} value={h.version}>
                  v{h.version} {h.is_active ? '(active)' : ''} · {h.created_by}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={handlePublishCount}
              className="ml-auto px-2.5 py-1 rounded bg-emerald-700 hover:bg-emerald-800 text-white font-medium flex items-center gap-1"
              title="Publish last detected count into ground history"
            >
              <Radio className="h-3 w-3" />
              <span>Publish Count</span>
            </button>
          </div>

          {/* Upload + Execute */}
          <div className="flex flex-col sm:flex-row gap-2 text-xs">
            <label className="flex-1 border border-dashed border-slate-300 hover:border-institutional-700 rounded-md p-2 text-center font-medium text-slateText-secondary cursor-pointer bg-surface-subtle">
              <Upload className="h-3.5 w-3.5 inline mr-1.5" />
              <span>{selectedFile ? selectedFile.name : 'Choose Lot Image'}</span>
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => {
                  if (e.target.files?.[0]) loadImageFile(e.target.files[0]);
                }}
              />
            </label>
            <select
              value={modelChoice}
              onChange={(e) => setModelChoice(e.target.value as 'both' | 'best' | 'yolo26l')}
              className="bg-white border border-surface-border rounded-md px-3 py-2 text-xs font-mono"
            >
              <option value="both">Compare Both Models</option>
              <option value="best">Only best.pt (Fine-Tuned)</option>
              <option value="yolo26l">Only yolo26l.pt (Pretrained)</option>
            </select>
          </div>

          <button
            type="button"
            disabled={!selectedFile || runningDetect}
            onClick={handleRunDetection}
            className="w-full py-2 px-4 rounded-md bg-institutional-900 hover:bg-institutional-800 disabled:bg-surface-muted disabled:text-slateText-muted text-white text-xs font-medium flex items-center justify-center gap-2 transition-colors"
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>{runningDetect ? 'Running Detection...' : 'Run Detection in ROI'}</span>
          </button>
        </div>
      </div>

      {/* Side-by-Side Comparison Output */}
      {detectResult && (
        <div className="space-y-4 pointer-events-auto">
          <div className="bg-slate-950/80 backdrop-blur-md text-white p-4 rounded-lg border border-white/15 flex flex-col sm:flex-row justify-between sm:items-center gap-2">
            <div className="flex items-center gap-2 text-sm font-semibold">
              <Scale className="h-4 w-4 text-institutional-300" />
              <span>Detection Results ({detectResult.roi_defined ? 'Custom ROI' : 'Full Lot'})</span>
            </div>
            {detectResult.comparison?.speed_summary && (
              <span className="text-xs font-mono bg-black/40 px-3 py-1 rounded border border-white/15">
                {detectResult.comparison.speed_summary}
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {bestModel && (
              <div className="bg-white/95 backdrop-blur-md rounded-lg border border-emerald-500 p-4 space-y-3 shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-emerald-50 text-emerald-800 border border-emerald-200">
                      Fine-Tuned Weights
                    </span>
                    <h3 className="text-sm font-semibold text-slateText-primary mt-1">best.pt</h3>
                  </div>
                  <span className="text-xs font-mono text-slateText-secondary">
                    {bestModel.inference_time_ms ?? 0} ms
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                  <div className="bg-emerald-50 p-2 rounded border border-emerald-200">
                    <span className="text-[10px] text-slateText-muted block">In ROI</span>
                    <strong className="text-base text-emerald-800">{bestModel.vehicle_count_roi ?? 0}</strong>
                  </div>
                  <div className="bg-surface-subtle p-2 rounded border border-surface-border">
                    <span className="text-[10px] text-slateText-muted block">Total Lot</span>
                    <strong className="text-base text-slateText-primary">{bestModel.vehicle_count_total ?? 0}</strong>
                  </div>
                  <div className="bg-surface-subtle p-2 rounded border border-surface-border">
                    <span className="text-[10px] text-slateText-muted block">Avg Conf</span>
                    <strong className="text-base text-slateText-primary">
                      {bestModel.avg_confidence != null ? `${Math.round(bestModel.avg_confidence * 100)}%` : '—'}
                    </strong>
                  </div>
                </div>
                {bestModel.annotated_image_base64 && (
                  <img
                    src={`data:image/jpeg;base64,${bestModel.annotated_image_base64}`}
                    alt="best.pt detection output"
                    className="w-full rounded border border-surface-border bg-black object-contain aspect-video"
                  />
                )}
              </div>
            )}

            {yoloModel && (
              <div className="bg-white/95 backdrop-blur-md rounded-lg border border-surface-border p-4 space-y-3 shadow-sm">
                <div className="flex justify-between items-start">
                  <div>
                    <span className="text-[10px] font-mono uppercase px-2 py-0.5 rounded bg-institutional-50 text-institutional-900 border border-institutional-200">
                      Pretrained Baseline
                    </span>
                    <h3 className="text-sm font-semibold text-slateText-primary mt-1">yolo26l.pt</h3>
                  </div>
                  <span className="text-xs font-mono text-slateText-secondary">
                    {yoloModel.inference_time_ms ?? 0} ms
                  </span>
                </div>
                <div className="grid grid-cols-3 gap-2 text-center font-mono text-xs">
                  <div className="bg-institutional-50 p-2 rounded border border-institutional-200">
                    <span className="text-[10px] text-slateText-muted block">In ROI</span>
                    <strong className="text-base text-institutional-900">{yoloModel.vehicle_count_roi ?? 0}</strong>
                  </div>
                  <div className="bg-surface-subtle p-2 rounded border border-surface-border">
                    <span className="text-[10px] text-slateText-muted block">Total Lot</span>
                    <strong className="text-base text-slateText-primary">{yoloModel.vehicle_count_total ?? 0}</strong>
                  </div>
                  <div className="bg-surface-subtle p-2 rounded border border-surface-border">
                    <span className="text-[10px] text-slateText-muted block">Avg Conf</span>
                    <strong className="text-base text-slateText-primary">
                      {yoloModel.avg_confidence != null ? `${Math.round(yoloModel.avg_confidence * 100)}%` : '—'}
                    </strong>
                  </div>
                </div>
                {yoloModel.annotated_image_base64 && (
                  <img
                    src={`data:image/jpeg;base64,${yoloModel.annotated_image_base64}`}
                    alt="yolo26l.pt detection output"
                    className="w-full rounded border border-surface-border bg-black object-contain aspect-video"
                  />
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
};
