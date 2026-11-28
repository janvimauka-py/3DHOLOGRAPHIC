import React, { useEffect, useRef, useState } from 'react';
import handTracker from '../services/handTracking';
import { GESTURES, GESTURE_INFO } from '../services/gestureEngine';
import HolographicHandCanvas from './HolographicHandCanvas';
import confetti from 'canvas-confetti';
import {
  Paintbrush,
  Eraser,
  Undo2,
  Redo2,
  Trash2,
  Download,
  Save,
  Layers,
  Sparkles,
  Sliders,
  Palette,
  RotateCcw
} from 'lucide-react';

const BRUSH_COLORS = [
  { name: 'Cobalt Blue', hex: '#1d4ed8', glow: 'rgba(29, 78, 216, 0.4)' },
  { name: 'Ice Cyan', hex: '#0284c7', glow: 'rgba(2, 132, 199, 0.4)' },
  { name: 'Soft Violet', hex: '#7c3aed', glow: 'rgba(124, 58, 237, 0.4)' },
  { name: 'Laser Coral', hex: '#f43f5e', glow: 'rgba(244, 63, 94, 0.4)' },
  { name: 'Cyber Emerald', hex: '#059669', glow: 'rgba(5, 150, 105, 0.4)' },
  { name: 'Solar Amber', hex: '#d97706', glow: 'rgba(217, 119, 6, 0.4)' },
  { name: 'Deep Slate', hex: '#0f172a', glow: 'rgba(15, 23, 42, 0.3)' }
];

const BRUSH_STYLES = [
  { id: 'glow', name: 'Laser Glow' },
  { id: 'solid', name: 'Clean Solid' },
  { id: 'pulse', name: 'Pulse Dotted' }
];

export default function AirDrawingStudio({ onSaveProject }) {
  const drawingCanvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const containerRef = useRef(null);

  // Drawing state
  const [colorIndex, setColorIndex] = useState(0);
  const color = BRUSH_COLORS[colorIndex].hex;
  const [brushSize, setBrushSize] = useState(7);
  const [brushStyle, setBrushStyle] = useState('glow');
  const [history, setHistory] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [currentGesture, setCurrentGesture] = useState(GESTURES.NONE);
  const [showHandOverlay, setShowHandOverlay] = useState(true);
  const [showSideTracker, setShowSideTracker] = useState(true);

  // References for drawing tracking
  const isDrawingRef = useRef(false);
  const isErasingRef = useRef(false);
  const lastPointRef = useRef(null);
  const lastPalmRef = useRef(null);
  const prevGestureRef = useRef(GESTURES.NONE);
  const toolSwitchCooldownRef = useRef(0);

  // Handle canvas sizing
  useEffect(() => {
    const resizeCanvases = () => {
      if (!containerRef.current || !drawingCanvasRef.current || !overlayCanvasRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      const drawingCanvas = drawingCanvasRef.current;
      const ctx = drawingCanvas.getContext('2d');
      let imgData = null;
      if (drawingCanvas.width > 0 && drawingCanvas.height > 0) {
        try {
          imgData = ctx.getImageData(0, 0, drawingCanvas.width, drawingCanvas.height);
        } catch (e) {}
      }

      drawingCanvas.width = rect.width * dpr;
      drawingCanvas.height = rect.height * dpr;
      overlayCanvasRef.current.width = rect.width * dpr;
      overlayCanvasRef.current.height = rect.height * dpr;

      if (imgData) {
        ctx.putImageData(imgData, 0, 0);
      }
    };

    resizeCanvases();
    window.addEventListener('resize', resizeCanvases);
    return () => window.removeEventListener('resize', resizeCanvases);
  }, []);

  // Subscribe to hand tracking events with exact gestures
  useEffect(() => {
    const unsub = handTracker.onResults((payload) => {
      const gesture = payload.primaryGesture;
      setCurrentGesture(gesture);

      const dpr = window.devicePixelRatio || 1;
      const overlay = overlayCanvasRef.current;
      const drawingCanvas = drawingCanvasRef.current;
      if (!overlay || !drawingCanvas) return;

      const overlayCtx = overlay.getContext('2d');
      const drawCtx = drawingCanvas.getContext('2d');
      const width = overlay.width;
      const height = overlay.height;

      // Clear overlay each frame
      overlayCtx.clearRect(0, 0, width, height);

      // Render digital hand skeleton overlay on drawing canvas if enabled
      if (showHandOverlay && payload.hands && payload.hands.length > 0) {
        drawHandSkeletonOverlay(overlayCtx, payload.hands, width, height, dpr);
      }

      if (payload.hands && payload.hands.length > 0) {
        const hand = payload.hands[0];
        const indexTip = hand.indexTip;
        // Palm center (landmark 9: Middle MCP or midpoint with wrist)
        const palmCenter = hand.landmarks[9] || hand.landmarks[0];

        const screenIndexX = indexTip.x * width;
        const screenIndexY = indexTip.y * height;
        const screenPalmX = palmCenter.x * width;
        const screenPalmY = palmCenter.y * height;

        // 1. ONE FINGER (INDEX ONLY): WRITE AND DRAW IN AIR
        if (gesture === GESTURES.ONE_FINGER) {
          isErasingRef.current = false;
          drawAirBrushCursor(overlayCtx, screenIndexX, screenIndexY, dpr, color);

          if (!isDrawingRef.current) {
            isDrawingRef.current = true;
            lastPointRef.current = { x: screenIndexX, y: screenIndexY };
          } else {
            const prev = lastPointRef.current;
            if (prev) {
              const curr = { x: screenIndexX, y: screenIndexY };
              drawSegment(drawCtx, prev, curr, dpr, color, brushSize, brushStyle);
              lastPointRef.current = curr;
            }
          }
        }

        // 2. OPEN PALM: REAL-TIME ERASER WHEREVER PALM GLIDES
        else if (gesture === GESTURES.OPEN_PALM) {
          if (isDrawingRef.current) {
            isDrawingRef.current = false;
            saveSnapshot();
            lastPointRef.current = null;
          }

          isErasingRef.current = true;
          const eraserRadius = 55 * dpr;

          // Render glowing real-time open-palm eraser reticle
          drawPalmEraserReticle(overlayCtx, screenPalmX, screenPalmY, eraserRadius, dpr);

          // Erase from drawing canvas in real time
          drawCtx.save();
          drawCtx.globalCompositeOperation = 'destination-out';
          drawCtx.beginPath();
          drawCtx.arc(screenPalmX, screenPalmY, eraserRadius, 0, Math.PI * 2);
          drawCtx.fill();

          // Connect with previous palm point to avoid skipping during fast hand sweeps
          if (lastPalmRef.current) {
            drawCtx.lineWidth = eraserRadius * 2;
            drawCtx.lineCap = 'round';
            drawCtx.lineJoin = 'round';
            drawCtx.beginPath();
            drawCtx.moveTo(lastPalmRef.current.x, lastPalmRef.current.y);
            drawCtx.lineTo(screenPalmX, screenPalmY);
            drawCtx.stroke();
          }
          drawCtx.restore();

          lastPalmRef.current = { x: screenPalmX, y: screenPalmY };
        }

        // 3. CLOSED FIST: PAUSE DRAWING AND STOP INTERACTION
        else if (gesture === GESTURES.CLOSED_FIST) {
          if (isDrawingRef.current || isErasingRef.current) {
            isDrawingRef.current = false;
            isErasingRef.current = false;
            saveSnapshot();
            lastPointRef.current = null;
            lastPalmRef.current = null;
          }
          drawFistPauseIndicator(overlayCtx, screenPalmX, screenPalmY, dpr);
        }

        // 4. TWO FINGERS: SWITCH TOOLS OR MOVE BETWEEN OPTIONS
        else if (gesture === GESTURES.TWO_FINGERS) {
          if (isDrawingRef.current) {
            isDrawingRef.current = false;
            saveSnapshot();
            lastPointRef.current = null;
          }

          const now = Date.now();
          if (now - toolSwitchCooldownRef.current > 700) {
            toolSwitchCooldownRef.current = now;
            setColorIndex((prev) => (prev + 1) % BRUSH_COLORS.length);
          }

          drawToolSwitchCursor(overlayCtx, screenIndexX, screenIndexY, dpr);
        }

        // 5. PINCH: SELECT TOOL
        else if (gesture === GESTURES.PINCH) {
          if (isDrawingRef.current) {
            isDrawingRef.current = false;
            saveSnapshot();
            lastPointRef.current = null;
          }
          drawPinchCursor(overlayCtx, screenIndexX, screenIndexY, dpr);
        }

        // Other gestures: finalize strokes
        else {
          if (isDrawingRef.current || isErasingRef.current) {
            isDrawingRef.current = false;
            isErasingRef.current = false;
            saveSnapshot();
            lastPointRef.current = null;
            lastPalmRef.current = null;
          }
        }

        prevGestureRef.current = gesture;
      } else {
        if (isDrawingRef.current || isErasingRef.current) {
          isDrawingRef.current = false;
          isErasingRef.current = false;
          saveSnapshot();
          lastPointRef.current = null;
          lastPalmRef.current = null;
        }
      }
    });

    return () => unsub();
  }, [colorIndex, brushSize, brushStyle, showHandOverlay]);

  // Stroke rendering
  const drawSegment = (ctx, p1, p2, dpr, strokeColor, size, style) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.globalCompositeOperation = 'source-over';

    if (style === 'glow') {
      // Soft outer aura
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = (size + 8) * dpr;
      ctx.shadowBlur = 14 * dpr;
      ctx.shadowColor = strokeColor;
      ctx.globalAlpha = 0.35;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();

      // Sharp inner laser core
      ctx.globalAlpha = 1.0;
      ctx.lineWidth = size * dpr;
      ctx.shadowBlur = 3 * dpr;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else if (style === 'pulse') {
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = size * dpr;
      ctx.setLineDash([4 * dpr, 6 * dpr]);
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else {
      // Clean solid
      ctx.strokeStyle = strokeColor;
      ctx.lineWidth = size * dpr;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    }

    ctx.restore();
  };

  // One Finger (Drawing) cursor
  const drawAirBrushCursor = (ctx, x, y, dpr, strokeColor) => {
    ctx.save();
    ctx.strokeStyle = strokeColor;
    ctx.lineWidth = 2 * dpr;
    ctx.shadowBlur = 10 * dpr;
    ctx.shadowColor = strokeColor;

    const r = (brushSize + 5) * dpr;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 3 * dpr, 0, Math.PI * 2);
    ctx.fill();

    ctx.font = `bold ${11 * dpr}px 'Rajdhani', sans-serif`;
    ctx.fillStyle = strokeColor;
    ctx.fillText('WRITING (INDEX)', x + r + 8 * dpr, y + 4 * dpr);
    ctx.restore();
  };

  // Open Palm (Eraser) reticle
  const drawPalmEraserReticle = (ctx, x, y, radius, dpr) => {
    ctx.save();
    ctx.strokeStyle = '#f43f5e';
    ctx.lineWidth = 2.5 * dpr;
    ctx.shadowBlur = 16 * dpr;
    ctx.shadowColor = '#f43f5e';

    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.stroke();

    // Inner translucent wipe circle
    ctx.fillStyle = 'rgba(244, 63, 94, 0.15)';
    ctx.beginPath();
    ctx.arc(x, y, radius, 0, Math.PI * 2);
    ctx.fill();

    // Crosshair tick marks
    ctx.beginPath();
    ctx.moveTo(x - radius - 6 * dpr, y);
    ctx.lineTo(x + radius + 6 * dpr, y);
    ctx.moveTo(x, y - radius - 6 * dpr);
    ctx.lineTo(x, y + radius + 6 * dpr);
    ctx.stroke();

    ctx.font = `bold ${12 * dpr}px 'Rajdhani', sans-serif`;
    ctx.fillStyle = '#e11d48';
    ctx.textAlign = 'center';
    ctx.fillText('OPEN PALM ERASER', x, y - radius - 8 * dpr);
    ctx.restore();
  };

  // Fist pause indicator
  const drawFistPauseIndicator = (ctx, x, y, dpr) => {
    ctx.save();
    ctx.strokeStyle = '#d97706';
    ctx.lineWidth = 2 * dpr;
    ctx.setLineDash([4 * dpr, 4 * dpr]);
    ctx.beginPath();
    ctx.arc(x, y, 28 * dpr, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `bold ${11 * dpr}px 'Rajdhani', sans-serif`;
    ctx.fillStyle = '#d97706';
    ctx.textAlign = 'center';
    ctx.fillText('PAUSED (FIST)', x, y + 40 * dpr);
    ctx.restore();
  };

  // Two fingers tool switch cursor
  const drawToolSwitchCursor = (ctx, x, y, dpr) => {
    ctx.save();
    ctx.strokeStyle = '#2563eb';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.arc(x, y, 20 * dpr, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `bold ${11 * dpr}px 'Rajdhani', sans-serif`;
    ctx.fillStyle = '#2563eb';
    ctx.fillText('SWITCHING TOOL...', x + 26 * dpr, y + 4 * dpr);
    ctx.restore();
  };

  // Pinch cursor
  const drawPinchCursor = (ctx, x, y, dpr) => {
    ctx.save();
    ctx.strokeStyle = '#7c3aed';
    ctx.lineWidth = 2 * dpr;
    ctx.beginPath();
    ctx.arc(x, y, 16 * dpr, 0, Math.PI * 2);
    ctx.stroke();

    ctx.font = `bold ${11 * dpr}px 'Rajdhani', sans-serif`;
    ctx.fillStyle = '#7c3aed';
    ctx.fillText('PINCH (SELECT)', x + 22 * dpr, y + 4 * dpr);
    ctx.restore();
  };

  const drawHandSkeletonOverlay = (ctx, hands, width, height, dpr) => {
    const connections = [
      [0, 1], [0, 5], [5, 9], [9, 13], [13, 17], [0, 17],
      [1, 2], [2, 3], [3, 4],
      [5, 6], [6, 7], [7, 8],
      [9, 10], [10, 11], [11, 12],
      [13, 14], [14, 15], [15, 16],
      [17, 18], [18, 19], [19, 20]
    ];

    hands.forEach((hand) => {
      const pts = hand.landmarks.map(p => ({
        x: p.x * width,
        y: p.y * height
      }));

      ctx.save();
      ctx.strokeStyle = 'rgba(2, 132, 199, 0.4)';
      ctx.lineWidth = 1.5 * dpr;

      connections.forEach(([i1, i2]) => {
        ctx.beginPath();
        ctx.moveTo(pts[i1].x, pts[i1].y);
        ctx.lineTo(pts[i2].x, pts[i2].y);
        ctx.stroke();
      });

      pts.forEach((p, idx) => {
        ctx.fillStyle = idx === 8 ? '#0284c7' : 'rgba(124, 58, 237, 0.6)';
        ctx.beginPath();
        ctx.arc(p.x, p.y, (idx === 8 ? 5 : 2.5) * dpr, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    });
  };

  const saveSnapshot = () => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const snapshot = ctx.getImageData(0, 0, canvas.width, canvas.height);
    setHistory(prev => [...prev.slice(-25), snapshot]);
    setRedoStack([]);
  };

  const handleUndo = () => {
    if (history.length === 0) return;
    const canvas = drawingCanvasRef.current;
    const ctx = canvas.getContext('2d');
    const current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const prevHistory = [...history];
    const last = prevHistory.pop();
    setRedoStack(r => [...r, current]);
    setHistory(prevHistory);

    if (last) {
      ctx.putImageData(last, 0, 0);
    } else {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleRedo = () => {
    if (redoStack.length === 0) return;
    const canvas = drawingCanvasRef.current;
    const ctx = canvas.getContext('2d');
    const current = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const nextStack = [...redoStack];
    const restored = nextStack.pop();
    setHistory(h => [...h, current]);
    setRedoStack(nextStack);

    if (restored) {
      ctx.putImageData(restored, 0, 0);
    }
  };

  // Clear entire canvas separately with safety
  const handleClearEntireCanvas = () => {
    if (window.confirm('Clear the entire air drawing canvas?')) {
      const canvas = drawingCanvasRef.current;
      if (!canvas) return;
      saveSnapshot();
      const ctx = canvas.getContext('2d');
      ctx.clearRect(0, 0, canvas.width, canvas.height);
    }
  };

  const handleDownloadPNG = () => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;

    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext('2d');

    // Light pearl futuristic backdrop for export
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Subtle cyan grid
    ctx.strokeStyle = 'rgba(2, 132, 199, 0.08)';
    ctx.lineWidth = 1;
    for (let x = 0; x < exportCanvas.width; x += 40) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, exportCanvas.height);
      ctx.stroke();
    }
    for (let y = 0; y < exportCanvas.height; y += 40) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(exportCanvas.width, y);
      ctx.stroke();
    }

    ctx.drawImage(canvas, 0, 0);

    ctx.font = '600 16px "Orbitron", sans-serif';
    ctx.fillStyle = '#0284c7';
    ctx.fillText('HOLOGRAPHIC DESIGNER • AIR DRAWING STUDIO', 30, exportCanvas.height - 30);

    const link = document.createElement('a');
    link.download = `air-drawing-${Date.now()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();

    confetti({
      particleCount: 50,
      spread: 60,
      origin: { y: 0.85 }
    });
  };

  const handleSaveToProjects = () => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;

    const dataUrl = canvas.toDataURL('image/png');
    const project = {
      id: `drawing-${Date.now()}`,
      type: '2D_DRAWING',
      name: `Holo Drawing ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      thumbnail: dataUrl,
      updatedAt: new Date().toISOString(),
      details: {
        brushColor: color,
        brushSize,
        strokesCount: history.length + 1
      }
    };

    if (onSaveProject) {
      onSaveProject(project);
    }

    confetti({
      particleCount: 40,
      spread: 60,
      origin: { y: 0.85 }
    });
  };

  return (
    <div className="flex flex-col lg:flex-row h-full gap-4 p-2 sm:p-4">
      {/* Main Drawing Studio Panel */}
      <div className="flex-1 flex flex-col glass-panel tech-corners rounded-2xl overflow-hidden relative min-h-[520px]">
        {/* Dynamic Mode Announcement Banner */}
        <div
          className={`px-4 py-2 flex items-center justify-between text-xs font-mono font-bold transition-colors ${
            currentGesture === GESTURES.ONE_FINGER
              ? 'bg-sky-500/15 text-sky-800 border-b border-sky-300'
              : currentGesture === GESTURES.OPEN_PALM
              ? 'bg-rose-500/15 text-rose-800 border-b border-rose-300'
              : currentGesture === GESTURES.CLOSED_FIST
              ? 'bg-amber-500/15 text-amber-800 border-b border-amber-300'
              : currentGesture === GESTURES.TWO_FINGERS
              ? 'bg-blue-500/15 text-blue-800 border-b border-blue-300'
              : 'bg-slate-100/80 text-slate-700 border-b border-slate-200'
          }`}
        >
          <div className="flex items-center gap-2">
            <span className="text-base">
              {GESTURE_INFO[currentGesture]?.icon || '🖐️'}
            </span>
            <span className="tracking-wide">
              {currentGesture === GESTURES.ONE_FINGER
                ? '✍️ ONE FINGER: AIR WRITING / DRAWING ACTIVE'
                : currentGesture === GESTURES.OPEN_PALM
                ? '✋ OPEN PALM: REAL-TIME ERASER ACTIVE (GLIDE PALM OVER DRAWING)'
                : currentGesture === GESTURES.CLOSED_FIST
                ? '✊ CLOSED FIST: PAUSED / STOPPED'
                : currentGesture === GESTURES.TWO_FINGERS
                ? '✌️ TWO FINGERS: SWITCHING TOOLS / PALETTE'
                : 'RAISE HAND IN FRONT OF CAMERA TO DRAW OR ERASE'}
            </span>
          </div>

          <span className="text-[11px] font-semibold opacity-75 hidden sm:inline">
            Active Mode: {GESTURE_INFO[currentGesture]?.badge || 'STANDBY'}
          </span>
        </div>

        {/* Studio Toolbar */}
        <div className="flex flex-wrap items-center justify-between p-3 border-b border-sky-100 bg-white/80 backdrop-blur-md gap-2 z-10">
          <div className="flex items-center gap-3">
            {/* Color Palette */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-50/90 rounded-xl border border-sky-200">
              {BRUSH_COLORS.map((c, idx) => (
                <button
                  key={c.hex}
                  onClick={() => setColorIndex(idx)}
                  title={c.name}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    colorIndex === idx
                      ? 'scale-125 ring-2 ring-blue-600 ring-offset-2 ring-offset-white'
                      : 'hover:scale-110 opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex, boxShadow: `0 2px 6px ${c.glow}` }}
                />
              ))}
            </div>

            {/* Clear Entire Canvas Separately */}
            <button
              onClick={handleClearEntireCanvas}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold bg-rose-50 text-rose-700 border border-rose-200 hover:bg-rose-100 transition-all shadow-sm"
              title="Clear Entire Drawing Canvas"
            >
              <Trash2 className="w-3.5 h-3.5 text-rose-600" />
              <span>Clear Canvas</span>
            </button>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-30 border border-slate-200"
              title="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 disabled:opacity-30 border border-slate-200"
              title="Redo"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <div className="h-5 w-[1px] bg-slate-200 mx-1" />
            <button
              onClick={handleDownloadPNG}
              className="holo-btn-secondary py-1.5 px-3 text-xs"
              title="Download High-Res PNG"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export PNG</span>
            </button>
            <button
              onClick={handleSaveToProjects}
              className="holo-btn-primary py-1.5 px-3 text-xs"
              title="Save to My Projects"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Project</span>
            </button>
          </div>
        </div>

        {/* Canvases Workspace Container */}
        <div
          ref={containerRef}
          className="flex-1 relative cursor-crosshair overflow-hidden bg-white"
        >
          {/* Subtle light cyber grid */}
          <div
            className="absolute inset-0 pointer-events-none opacity-40"
            style={{
              backgroundImage: `linear-gradient(to right, rgba(2, 132, 199, 0.08) 1px, transparent 1px),
                                linear-gradient(to bottom, rgba(2, 132, 199, 0.08) 1px, transparent 1px)`,
              backgroundSize: '40px 40px'
            }}
          />

          {/* Persistent drawing canvas */}
          <canvas ref={drawingCanvasRef} className="absolute inset-0 w-full h-full" />

          {/* Overlay canvas (cursor, open-palm eraser ring, ghost hand) */}
          <canvas
            ref={overlayCanvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* Toggle buttons in corner */}
          <div className="absolute bottom-4 right-4 flex items-center gap-2 z-10">
            <button
              onClick={() => setShowHandOverlay(!showHandOverlay)}
              className={`px-3 py-1 rounded-lg text-xs font-mono border backdrop-blur-md transition-all shadow-sm ${
                showHandOverlay
                  ? 'bg-sky-50 text-sky-700 border-sky-300'
                  : 'bg-white/90 text-slate-500 border-slate-200'
              }`}
            >
              Ghost Hand: {showHandOverlay ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => setShowSideTracker(!showSideTracker)}
              className={`px-3 py-1 rounded-lg text-xs font-mono border backdrop-blur-md transition-all shadow-sm ${
                showSideTracker
                  ? 'bg-purple-50 text-purple-700 border-purple-300'
                  : 'bg-white/90 text-slate-500 border-slate-200'
              }`}
            >
              Sensor Window: {showSideTracker ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Brush Settings Bottom Drawer */}
        <div className="p-3 border-t border-sky-100 bg-slate-50/80 backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-600 font-semibold">Brush Size:</span>
              <input
                type="range"
                min="2"
                max="36"
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-28 accent-blue-600 cursor-pointer"
              />
              <span className="text-xs font-mono text-blue-700 font-bold w-6">{brushSize}px</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono text-slate-600 font-semibold">Style:</span>
              {BRUSH_STYLES.map(style => (
                <button
                  key={style.id}
                  onClick={() => setBrushStyle(style.id)}
                  className={`px-2.5 py-1 rounded-md text-xs font-mono border transition-all ${
                    brushStyle === style.id
                      ? 'bg-blue-600 text-white border-blue-600 shadow-sm'
                      : 'bg-white text-slate-600 border-slate-200 hover:border-blue-400'
                  }`}
                >
                  {style.name}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-500 font-mono hidden md:block">
            ✨ Tip: Open palm glides across drawing to erase in real time.
          </div>
        </div>
      </div>

      {/* Side DEDICATED DARK WEBCAM HAND TRACKING WINDOW (Contrast Feature) */}
      {showSideTracker && (
        <div className="w-full lg:w-80 flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-display text-sm font-semibold text-slate-800 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4 text-blue-600" />
              <span>DARK SENSOR WINDOW</span>
            </h3>
            <span className="text-[11px] font-mono text-slate-500">Video Strictly Hidden</span>
          </div>

          {/* Dark Webcam Holographic Skeleton */}
          <div className="h-[280px] lg:h-[320px]">
            <HolographicHandCanvas compact={true} showControls={true} />
          </div>

          {/* Exact Hand Gestures Card */}
          <div className="glass-panel p-3.5 rounded-xl border border-sky-200 text-xs font-mono flex flex-col gap-2">
            <div className="text-slate-800 font-bold text-xs border-b border-sky-100 pb-1.5">
              Updated Gesture Controls:
            </div>
            <div className="flex items-center justify-between">
              <span className="text-blue-700 font-bold">☝️ One Finger:</span>
              <span className="text-slate-700">Write / Draw Air Stroke</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-rose-600 font-bold">✋ Open Palm:</span>
              <span className="text-slate-700">Real-Time Eraser</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-amber-600 font-bold">✊ Closed Fist:</span>
              <span className="text-slate-700">Pause / Stop Drawing</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-purple-700 font-bold">🤏 Pinch:</span>
              <span className="text-slate-700">Select Tool / Option</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-indigo-600 font-bold">✌️ Two Fingers:</span>
              <span className="text-slate-700">Switch Tools / Colors</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
