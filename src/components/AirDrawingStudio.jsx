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
  Eye,
  Sliders,
  Palette
} from 'lucide-react';

const BRUSH_COLORS = [
  { name: 'Holo Cyan', hex: '#00f0ff', glow: 'rgba(0, 240, 255, 0.8)' },
  { name: 'Electric Blue', hex: '#3b82f6', glow: 'rgba(59, 130, 246, 0.8)' },
  { name: 'Neon Violet', hex: '#a855f7', glow: 'rgba(168, 85, 247, 0.8)' },
  { name: 'Laser Coral', hex: '#ff5c72', glow: 'rgba(255, 92, 114, 0.8)' },
  { name: 'Cyber Lime', hex: '#10b981', glow: 'rgba(16, 185, 129, 0.8)' },
  { name: 'Solar Amber', hex: '#f59e0b', glow: 'rgba(245, 158, 11, 0.8)' },
  { name: 'Pure White', hex: '#ffffff', glow: 'rgba(255, 255, 255, 0.9)' }
];

const BRUSH_STYLES = [
  { id: 'glow', name: 'Laser Glow' },
  { id: 'solid', name: 'Clean Solid' },
  { id: 'dots', name: 'Cyber Pulse' }
];

export default function AirDrawingStudio({ onSaveProject }) {
  const drawingCanvasRef = useRef(null);
  const overlayCanvasRef = useRef(null);
  const containerRef = useRef(null);

  // Drawing state
  const [color, setColor] = useState(BRUSH_COLORS[0].hex);
  const [brushSize, setBrushSize] = useState(6);
  const [brushStyle, setBrushStyle] = useState('glow');
  const [isEraser, setIsEraser] = useState(false);
  const [history, setHistory] = useState([]);
  const [redoStack, setRedoStack] = useState([]);
  const [currentGesture, setCurrentGesture] = useState(GESTURES.NONE);
  const [showHandOverlay, setShowHandOverlay] = useState(true);
  const [showSideTracker, setShowSideTracker] = useState(true);

  // References for drawing tracking
  const isDrawingRef = useRef(false);
  const currentPathRef = useRef([]);
  const lastPointRef = useRef(null);
  const prevGestureRef = useRef(GESTURES.NONE);

  // Handle canvas sizing
  useEffect(() => {
    const resizeCanvases = () => {
      if (!containerRef.current || !drawingCanvasRef.current || !overlayCanvasRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      const dpr = window.devicePixelRatio || 1;

      // Save content before resize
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

  // Subscribe to hand tracking events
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

      // Clear overlay
      overlayCtx.clearRect(0, 0, width, height);

      // Render hand overlay directly on drawing canvas if enabled
      if (showHandOverlay && payload.hands && payload.hands.length > 0) {
        drawHandSkeletonOverlay(overlayCtx, payload.hands, width, height, dpr);
      }

      // Process drawing gesture
      if (payload.hands && payload.hands.length > 0) {
        const hand = payload.hands[0];
        const indexTip = hand.indexTip;

        const screenX = indexTip.x * width;
        const screenY = indexTip.y * height;

        // Draw cursor target on overlay
        drawAirBrushCursor(overlayCtx, screenX, screenY, gesture, dpr);

        // Gesture handling:
        // Two fingers -> Switch to eraser
        const isTwoFingers = gesture === GESTURES.TWO_FINGERS;
        if (isTwoFingers && !isEraser) {
          setIsEraser(true);
        } else if (gesture === GESTURES.INDEX_POINT && isEraser && prevGestureRef.current !== GESTURES.TWO_FINGERS) {
          setIsEraser(false);
        }

        // Pointing gesture -> Draw continuous stroke
        const activeDrawing = gesture === GESTURES.INDEX_POINT || (isTwoFingers && isEraser);

        if (activeDrawing) {
          if (!isDrawingRef.current) {
            // Start stroke
            isDrawingRef.current = true;
            lastPointRef.current = { x: screenX, y: screenY };
            currentPathRef.current = [{ x: screenX, y: screenY }];
          } else {
            // Continue stroke
            const prev = lastPointRef.current;
            if (prev) {
              const currentPoint = { x: screenX, y: screenY };
              drawSegment(drawCtx, prev, currentPoint, isEraser, dpr);
              lastPointRef.current = currentPoint;
              currentPathRef.current.push(currentPoint);
            }
          }
        } else {
          // Stopped or paused drawing
          if (isDrawingRef.current) {
            isDrawingRef.current = false;
            if (currentPathRef.current.length > 1) {
              // Save snapshot to history
              saveSnapshot();
            }
            currentPathRef.current = [];
            lastPointRef.current = null;
          }
        }

        prevGestureRef.current = gesture;
      } else {
        if (isDrawingRef.current) {
          isDrawingRef.current = false;
          saveSnapshot();
          currentPathRef.current = [];
          lastPointRef.current = null;
        }
      }
    });

    return () => unsub();
  }, [color, brushSize, brushStyle, isEraser, showHandOverlay]);

  const drawSegment = (ctx, p1, p2, eraserMode, dpr) => {
    ctx.save();
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (eraserMode) {
      ctx.globalCompositeOperation = 'destination-out';
      ctx.lineWidth = brushSize * 3.5 * dpr;
      ctx.beginPath();
      ctx.moveTo(p1.x, p1.y);
      ctx.lineTo(p2.x, p2.y);
      ctx.stroke();
    } else {
      ctx.globalCompositeOperation = 'source-over';

      if (brushStyle === 'glow') {
        // Outer glow
        ctx.strokeStyle = color;
        ctx.lineWidth = (brushSize + 10) * dpr;
        ctx.shadowBlur = 20 * dpr;
        ctx.shadowColor = color;
        ctx.globalAlpha = 0.45;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();

        // Core laser line
        ctx.globalAlpha = 1.0;
        ctx.lineWidth = brushSize * dpr;
        ctx.shadowBlur = 4 * dpr;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else if (brushStyle === 'dots') {
        ctx.strokeStyle = color;
        ctx.lineWidth = brushSize * dpr;
        ctx.setLineDash([4 * dpr, 6 * dpr]);
        ctx.shadowBlur = 8 * dpr;
        ctx.shadowColor = color;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      } else {
        // Clean solid
        ctx.strokeStyle = color;
        ctx.lineWidth = brushSize * dpr;
        ctx.beginPath();
        ctx.moveTo(p1.x, p1.y);
        ctx.lineTo(p2.x, p2.y);
        ctx.stroke();
      }
    }
    ctx.restore();
  };

  const drawAirBrushCursor = (ctx, x, y, gesture, dpr) => {
    ctx.save();
    const isPencil = gesture === GESTURES.INDEX_POINT;
    const isErase = isEraser || gesture === GESTURES.TWO_FINGERS;

    // Reticle ring
    ctx.strokeStyle = isErase ? '#ff5c72' : color;
    ctx.lineWidth = 2 * dpr;
    ctx.shadowBlur = 10 * dpr;
    ctx.shadowColor = isErase ? '#ff5c72' : color;

    const r = (isErase ? brushSize * 1.8 : brushSize) * dpr + 6 * dpr;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.stroke();

    // Center laser dot
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x, y, 3 * dpr, 0, Math.PI * 2);
    ctx.fill();

    // Floating gesture hint
    ctx.font = `600 ${11 * dpr}px 'Rajdhani', sans-serif`;
    ctx.fillStyle = isErase ? '#ff5c72' : color;
    ctx.fillText(
      isErase ? 'ERASER' : isPencil ? 'AIR DRAW' : gesture,
      x + r + 8 * dpr,
      y + 4 * dpr
    );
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

      // Semi-transparent ghost lines
      ctx.save();
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.4)';
      ctx.lineWidth = 1.5 * dpr;
      ctx.shadowBlur = 8 * dpr;
      ctx.shadowColor = '#00f0ff';

      connections.forEach(([i1, i2]) => {
        ctx.beginPath();
        ctx.moveTo(pts[i1].x, pts[i1].y);
        ctx.lineTo(pts[i2].x, pts[i2].y);
        ctx.stroke();
      });

      // Nodes
      pts.forEach((p, idx) => {
        ctx.fillStyle = idx === 8 ? '#00f0ff' : 'rgba(139, 92, 246, 0.7)';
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

  const handleClear = () => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    saveSnapshot();
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
  };

  const handleDownloadPNG = () => {
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;

    // Create export canvas with futuristic dark background
    const exportCanvas = document.createElement('canvas');
    exportCanvas.width = canvas.width;
    exportCanvas.height = canvas.height;
    const ctx = exportCanvas.getContext('2d');

    // Holographic studio background
    ctx.fillStyle = '#060c1d';
    ctx.fillRect(0, 0, exportCanvas.width, exportCanvas.height);

    // Draw grid
    ctx.strokeStyle = 'rgba(0, 240, 255, 0.08)';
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

    // Draw artwork
    ctx.drawImage(canvas, 0, 0);

    // Signature watermark
    ctx.font = '600 16px "Orbitron", sans-serif';
    ctx.fillStyle = 'rgba(0, 240, 255, 0.6)';
    ctx.fillText('HOLOGRAPHIC DESIGNER • AIR DRAWING STUDIO', 30, exportCanvas.height - 30);

    const link = document.createElement('a');
    link.download = `holo-air-drawing-${Date.now()}.png`;
    link.href = exportCanvas.toDataURL('image/png');
    link.click();

    confetti({
      particleCount: 60,
      spread: 70,
      origin: { y: 0.8 },
      colors: ['#00f0ff', '#3b82f6', '#8b5cf6']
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

  // Mouse / Touch fallback for testing without camera
  const handlePointerDown = (e) => {
    if (handTracker.status === 'ACTIVE') return;
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const x = (e.clientX - rect.left) * dpr;
    const y = (e.clientY - rect.top) * dpr;

    isDrawingRef.current = true;
    lastPointRef.current = { x, y };
  };

  const handlePointerMove = (e) => {
    if (handTracker.status === 'ACTIVE' || !isDrawingRef.current) return;
    const canvas = drawingCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    const x = (e.clientX - rect.left) * dpr;
    const y = (e.clientY - rect.top) * dpr;

    const ctx = canvas.getContext('2d');
    const prev = lastPointRef.current;
    if (prev) {
      drawSegment(ctx, prev, { x, y }, isEraser, dpr);
      lastPointRef.current = { x, y };
    }
  };

  const handlePointerUp = () => {
    if (handTracker.status === 'ACTIVE') return;
    if (isDrawingRef.current) {
      isDrawingRef.current = false;
      saveSnapshot();
      lastPointRef.current = null;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-full gap-4 p-2 sm:p-4">
      {/* Main Drawing Viewport */}
      <div className="flex-1 flex flex-col glass-panel tech-corners rounded-xl overflow-hidden relative min-h-[500px]">
        {/* Studio Top Control Strip */}
        <div className="flex flex-wrap items-center justify-between p-3 border-b border-cyan-500/20 bg-slate-900/60 backdrop-blur-md gap-2 z-10">
          <div className="flex items-center gap-2">
            {/* Color Palette */}
            <div className="flex items-center gap-1.5 p-1 bg-slate-950/70 rounded-lg border border-cyan-500/30">
              {BRUSH_COLORS.map(c => (
                <button
                  key={c.hex}
                  onClick={() => {
                    setColor(c.hex);
                    setIsEraser(false);
                  }}
                  title={c.name}
                  className={`w-6 h-6 rounded-full transition-transform ${
                    color === c.hex && !isEraser
                      ? 'scale-125 ring-2 ring-cyan-300 ring-offset-2 ring-offset-slate-900'
                      : 'hover:scale-110 opacity-80 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.hex, boxShadow: `0 0 10px ${c.glow}` }}
                />
              ))}
            </div>

            {/* Eraser Button */}
            <button
              onClick={() => setIsEraser(!isEraser)}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border transition-all ${
                isEraser
                  ? 'bg-rose-500/25 border-rose-400 text-rose-300 shadow-lg shadow-rose-500/20'
                  : 'bg-slate-800/80 border-slate-700 text-slate-300 hover:border-cyan-400'
              }`}
            >
              <Eraser className="w-3.5 h-3.5" />
              <span>Eraser (Two Fingers)</span>
            </button>
          </div>

          {/* Action buttons */}
          <div className="flex items-center gap-2">
            <button
              onClick={handleUndo}
              disabled={history.length === 0}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 disabled:opacity-30 border border-slate-700"
              title="Undo"
            >
              <Undo2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleRedo}
              disabled={redoStack.length === 0}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 disabled:opacity-30 border border-slate-700"
              title="Redo"
            >
              <Redo2 className="w-4 h-4" />
            </button>
            <button
              onClick={handleClear}
              className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-rose-950/50 text-rose-400 border border-slate-700 hover:border-rose-500"
              title="Clear Canvas"
            >
              <Trash2 className="w-4 h-4" />
            </button>
            <div className="h-4 w-[1px] bg-cyan-500/30 mx-1" />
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
          className="flex-1 relative cursor-crosshair overflow-hidden bg-slate-950/80"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
        >
          {/* Holographic cyber grid */}
          <div
            className="absolute inset-0 pointer-events-none opacity-20"
            style={{
              backgroundImage: `linear-gradient(to right, rgba(0, 240, 255, 0.1) 1px, transparent 1px),
                                linear-gradient(to bottom, rgba(0, 240, 255, 0.1) 1px, transparent 1px)`,
              backgroundSize: '40px 40px'
            }}
          />

          {/* Persistent drawing canvas */}
          <canvas ref={drawingCanvasRef} className="absolute inset-0 w-full h-full" />

          {/* Dynamic real-time overlay canvas (ghost hand skeleton & cursor) */}
          <canvas
            ref={overlayCanvasRef}
            className="absolute inset-0 w-full h-full pointer-events-none"
          />

          {/* Gesture Floating Status Pill */}
          <div className="absolute bottom-4 left-4 flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-cyan-500/40 text-xs font-mono text-cyan-300 pointer-events-none">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>GESTURE: {GESTURE_INFO[currentGesture]?.badge || currentGesture}</span>
            <span className="text-slate-500">|</span>
            <span className="text-slate-400">
              {currentGesture === GESTURES.INDEX_POINT
                ? 'INDEX EXTENDED: DRAWING'
                : currentGesture === GESTURES.TWO_FINGERS
                ? 'TWO FINGERS: ERASING'
                : currentGesture === GESTURES.OPEN_PALM
                ? 'OPEN PALM: PAUSED'
                : 'POINT INDEX FINGER IN AIR TO DRAW'}
            </span>
          </div>

          {/* Toggle Overlay & PiP buttons */}
          <div className="absolute bottom-4 right-4 flex items-center gap-2 z-10">
            <button
              onClick={() => setShowHandOverlay(!showHandOverlay)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono border backdrop-blur-md transition-all ${
                showHandOverlay
                  ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50'
                  : 'bg-slate-900/80 text-slate-400 border-slate-700'
              }`}
            >
              Ghost Hand: {showHandOverlay ? 'ON' : 'OFF'}
            </button>
            <button
              onClick={() => setShowSideTracker(!showSideTracker)}
              className={`px-2.5 py-1 rounded-md text-xs font-mono border backdrop-blur-md transition-all ${
                showSideTracker
                  ? 'bg-purple-500/20 text-purple-300 border-purple-500/50'
                  : 'bg-slate-900/80 text-slate-400 border-slate-700'
              }`}
            >
              HUD Tracker: {showSideTracker ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>

        {/* Brush Settings Bottom Drawer */}
        <div className="p-3 border-t border-cyan-500/20 bg-slate-900/70 backdrop-blur-md flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-mono text-slate-400">Brush Size:</span>
              <input
                type="range"
                min="2"
                max="36"
                value={brushSize}
                onChange={(e) => setBrushSize(Number(e.target.value))}
                className="w-28 accent-cyan-400 cursor-pointer"
              />
              <span className="text-xs font-mono text-cyan-300 w-6">{brushSize}px</span>
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-xs font-mono text-slate-400">Style:</span>
              {BRUSH_STYLES.map(style => (
                <button
                  key={style.id}
                  onClick={() => setBrushStyle(style.id)}
                  className={`px-2.5 py-1 rounded text-xs font-mono border transition-all ${
                    brushStyle === style.id
                      ? 'bg-cyan-500/25 border-cyan-400 text-cyan-300'
                      : 'bg-slate-800/60 border-slate-700 text-slate-400 hover:text-slate-200'
                  }`}
                >
                  {style.name}
                </button>
              ))}
            </div>
          </div>

          <div className="text-xs text-slate-400 font-mono hidden md:block">
            Tip: Keep hand ~1.5 - 2 feet away from webcam with good ambient lighting.
          </div>
        </div>
      </div>

      {/* Side Holographic Hand Tracking Canvas (Dark Skeleton Mode) */}
      {showSideTracker && (
        <div className="w-full lg:w-80 flex flex-col gap-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="font-display text-sm font-semibold text-cyan-400 flex items-center gap-1.5">
              <Sparkles className="w-4 h-4" />
              <span>HOLO HAND SENSOR</span>
            </h3>
            <span className="text-[11px] font-mono text-slate-400">MediaPipe Vision</span>
          </div>

          {/* Dark Webcam Holographic Skeleton */}
          <div className="h-[280px] lg:h-[320px]">
            <HolographicHandCanvas compact={true} showControls={true} />
          </div>

          {/* Gesture Quick Reference Card */}
          <div className="glass-panel p-3 rounded-xl border border-cyan-500/20 text-xs font-mono flex flex-col gap-2">
            <div className="text-slate-300 font-semibold text-xs border-b border-cyan-500/20 pb-1">
              Active Air Gestures:
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-cyan-300">☝️ Index Point:</span>
              <span>Draw Air Stroke</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-purple-300">✌️ Two Fingers:</span>
              <span>Eraser Tool</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-emerald-300">✋ Open Palm:</span>
              <span>Pause / Hover</span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="text-rose-300">✊ Closed Fist:</span>
              <span>Stop Drawing</span>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
