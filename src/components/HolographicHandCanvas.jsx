import React, { useEffect, useRef, useState } from 'react';
import handTracker, { TRACKING_STATUS } from '../services/handTracking';
import { GESTURE_INFO, GESTURES } from '../services/gestureEngine';
import {
  Camera,
  CameraOff,
  RefreshCw,
  Sliders,
  ShieldCheck,
  Activity,
  Zap,
  Hand,
  Maximize2
} from 'lucide-react';

const HAND_CONNECTIONS = [
  // Palm base
  [0, 1], [0, 5], [5, 9], [9, 13], [13, 17], [0, 17],
  // Thumb
  [1, 2], [2, 3], [3, 4],
  // Index
  [5, 6], [6, 7], [7, 8],
  // Middle
  [9, 10], [10, 11], [11, 12],
  // Ring
  [13, 14], [14, 15], [15, 16],
  // Pinky
  [17, 18], [18, 19], [19, 20]
];

const FINGERTIP_INDICES = [4, 8, 12, 16, 20];

export default function HolographicHandCanvas({
  compact = false,
  showControls = true,
  onPrimaryGesture = null,
  onHandUpdate = null
}) {
  const canvasRef = useRef(null);
  const containerRef = useRef(null);

  const [status, setStatus] = useState(handTracker.status);
  const [fps, setFps] = useState(0);
  const [latency, setLatency] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [detectedGesture, setDetectedGesture] = useState(GESTURES.NONE);
  const [activeHandsCount, setActiveHandsCount] = useState(0);
  const [showGrid, setShowGrid] = useState(true);
  const [glowIntensity, setGlowIntensity] = useState(1.0);
  const [isSimulating, setIsSimulating] = useState(handTracker.isSimulating);

  // Sync tracking status
  useEffect(() => {
    const unsubStatus = handTracker.onStatusChange((newStatus) => {
      setStatus(newStatus);
      setIsSimulating(newStatus === TRACKING_STATUS.SIMULATION);
    });

    const unsubResults = handTracker.onResults((payload) => {
      setFps(payload.fps);
      setLatency(payload.latency);
      setAccuracy(payload.accuracy);
      setActiveHandsCount(payload.hands.length);
      setDetectedGesture(payload.primaryGesture);

      if (onPrimaryGesture) onPrimaryGesture(payload.primaryGesture);
      if (onHandUpdate) onHandUpdate(payload);

      renderHologram(payload.hands);
    });

    return () => {
      unsubStatus();
      unsubResults();
    };
  }, [glowIntensity, showGrid]);

  // Handle canvas sizing
  useEffect(() => {
    const resizeCanvas = () => {
      if (!canvasRef.current || !containerRef.current) return;
      const rect = containerRef.current.getBoundingClientRect();
      canvasRef.current.width = rect.width * window.devicePixelRatio;
      canvasRef.current.height = rect.height * window.devicePixelRatio;
    };

    resizeCanvas();
    window.addEventListener('resize', resizeCanvas);
    return () => window.removeEventListener('resize', resizeCanvas);
  }, []);

  // Main holographic skeleton drawing routine
  const renderHologram = (hands) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    const width = canvas.width;
    const height = canvas.height;
    const dpr = window.devicePixelRatio || 1;

    // 1. Dark Holographic Background
    ctx.save();
    ctx.fillStyle = '#030713';
    ctx.fillRect(0, 0, width, height);

    // Subtle radial glow from center
    const radial = ctx.createRadialGradient(
      width / 2, height / 2, 10,
      width / 2, height / 2, Math.max(width, height) * 0.7
    );
    radial.addColorStop(0, 'rgba(15, 30, 65, 0.45)');
    radial.addColorStop(0.5, 'rgba(6, 15, 35, 0.6)');
    radial.addColorStop(1, '#02050c');
    ctx.fillStyle = radial;
    ctx.fillRect(0, 0, width, height);

    // 2. Holographic Cyber Grid Overlay
    if (showGrid) {
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.05)';
      ctx.lineWidth = 1 * dpr;
      const gridSize = 40 * dpr;

      ctx.beginPath();
      for (let x = 0; x < width; x += gridSize) {
        ctx.moveTo(x, 0);
        ctx.lineTo(x, height);
      }
      for (let y = 0; y < height; y += gridSize) {
        ctx.moveTo(0, y);
        ctx.lineTo(width, y);
      }
      ctx.stroke();

      // Radar Concentric Circles
      ctx.strokeStyle = 'rgba(139, 92, 246, 0.07)';
      ctx.beginPath();
      ctx.arc(width / 2, height / 2, 120 * dpr, 0, Math.PI * 2);
      ctx.arc(width / 2, height / 2, 240 * dpr, 0, Math.PI * 2);
      ctx.stroke();
    }

    // 3. Render Hand Skeleton(s)
    if (hands && hands.length > 0) {
      hands.forEach((hand, handIndex) => {
        const { landmarks, handedness, gesture, confidence } = hand;
        const isRight = handedness === 'Right';
        const primaryColor = isRight ? '#00f0ff' : '#8b5cf6';
        const secondaryColor = isRight ? '#3b82f6' : '#ec4899';

        // Convert normalized [0..1] coordinates to canvas pixels
        const pts = landmarks.map(p => ({
          x: p.x * width,
          y: p.y * height,
          z: p.z || 0
        }));

        // A. Draw Glowing Bones (Connections)
        HAND_CONNECTIONS.forEach(([startIdx, endIdx]) => {
          const p1 = pts[startIdx];
          const p2 = pts[endIdx];

          // Bone gradient
          const boneGrad = ctx.createLinearGradient(p1.x, p1.y, p2.x, p2.y);
          boneGrad.addColorStop(0, primaryColor);
          boneGrad.addColorStop(1, secondaryColor);

          // Outer Glow
          ctx.save();
          ctx.strokeStyle = primaryColor;
          ctx.lineWidth = 6 * dpr * glowIntensity;
          ctx.shadowBlur = 18 * glowIntensity;
          ctx.shadowColor = primaryColor;
          ctx.globalAlpha = 0.45;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
          ctx.restore();

          // Inner Core Laser Line
          ctx.save();
          ctx.strokeStyle = boneGrad;
          ctx.lineWidth = 2.5 * dpr;
          ctx.beginPath();
          ctx.moveTo(p1.x, p1.y);
          ctx.lineTo(p2.x, p2.y);
          ctx.stroke();
          ctx.restore();
        });

        // B. Draw Holographic Joints
        pts.forEach((p, idx) => {
          const isFingertip = FINGERTIP_INDICES.includes(idx);
          const isIndexTip = idx === 8;
          const nodeRadius = isFingertip ? 7 * dpr : (idx === 0 ? 8 * dpr : 4.5 * dpr);

          // Outer pulsing halo for fingertips
          if (isFingertip) {
            ctx.save();
            ctx.beginPath();
            ctx.arc(p.x, p.y, nodeRadius * 2.2, 0, Math.PI * 2);
            ctx.fillStyle = isIndexTip ? 'rgba(0, 240, 255, 0.25)' : 'rgba(139, 92, 246, 0.2)';
            ctx.fill();

            ctx.strokeStyle = isIndexTip ? '#00f0ff' : '#a855f7';
            ctx.lineWidth = 1.2 * dpr;
            ctx.setLineDash([3 * dpr, 3 * dpr]);
            ctx.stroke();
            ctx.restore();
          }

          // Joint glowing node
          ctx.save();
          ctx.shadowBlur = (isFingertip ? 22 : 12) * glowIntensity;
          ctx.shadowColor = isFingertip ? '#00f0ff' : '#8b5cf6';
          ctx.fillStyle = isIndexTip ? '#00f0ff' : (isFingertip ? '#a855f7' : '#38bdf8');
          ctx.beginPath();
          ctx.arc(p.x, p.y, nodeRadius, 0, Math.PI * 2);
          ctx.fill();

          // Inner bright white core
          ctx.fillStyle = '#ffffff';
          ctx.beginPath();
          ctx.arc(p.x, p.y, nodeRadius * 0.45, 0, Math.PI * 2);
          ctx.fill();
          ctx.restore();

          // Index Tip Special Reticle (Draw Pointer)
          if (isIndexTip) {
            ctx.save();
            ctx.strokeStyle = '#00f0ff';
            ctx.lineWidth = 2 * dpr;
            ctx.beginPath();
            ctx.arc(p.x, p.y, 18 * dpr, 0, Math.PI * 2);
            ctx.stroke();

            // Crosshair ticks
            ctx.beginPath();
            ctx.moveTo(p.x - 22 * dpr, p.y);
            ctx.lineTo(p.x - 14 * dpr, p.y);
            ctx.moveTo(p.x + 14 * dpr, p.y);
            ctx.lineTo(p.x + 22 * dpr, p.y);
            ctx.moveTo(p.x, p.y - 22 * dpr);
            ctx.lineTo(p.x, p.y - 14 * dpr);
            ctx.moveTo(p.x, p.y + 14 * dpr);
            ctx.lineTo(p.x, p.y + 22 * dpr);
            ctx.stroke();
            ctx.restore();
          }
        });

        // C. Floating Holographic Info Card near Wrist
        const wrist = pts[0];
        ctx.save();
        const tagX = wrist.x;
        const tagY = wrist.y + 35 * dpr;

        ctx.font = `600 ${11 * dpr}px 'Rajdhani', sans-serif`;
        const gestureText = `${handedness.toUpperCase()} HAND: ${gesture}`;
        const textMetrics = ctx.measureText(gestureText);
        const tagWidth = textMetrics.width + 24 * dpr;
        const tagHeight = 22 * dpr;

        ctx.fillStyle = 'rgba(7, 16, 38, 0.85)';
        ctx.strokeStyle = primaryColor;
        ctx.lineWidth = 1 * dpr;
        ctx.beginPath();
        ctx.roundRect(tagX - tagWidth / 2, tagY - tagHeight / 2, tagWidth, tagHeight, 4 * dpr);
        ctx.fill();
        ctx.stroke();

        ctx.fillStyle = '#ffffff';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText(gestureText, tagX, tagY);
        ctx.restore();
      });
    } else {
      // Idle standby message if no hand detected yet
      ctx.save();
      ctx.fillStyle = 'rgba(148, 163, 184, 0.6)';
      ctx.font = `500 ${13 * dpr}px 'Rajdhani', sans-serif`;
      ctx.textAlign = 'center';
      ctx.fillText(
        status === TRACKING_STATUS.ACTIVE
          ? 'RAISE YOUR HAND IN FRONT OF WEBCAM'
          : 'CAMERA STANDBY - CLICK ACTIVATE WEBCAM',
        width / 2,
        height / 2 + 50 * dpr
      );

      // Standby Hologram Rings
      ctx.strokeStyle = 'rgba(0, 240, 255, 0.15)';
      ctx.lineWidth = 1.5 * dpr;
      ctx.setLineDash([4 * dpr, 6 * dpr]);
      ctx.beginPath();
      ctx.arc(width / 2, height / 2 - 10 * dpr, 45 * dpr, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.restore();
  };

  const handleToggleCamera = () => {
    if (status === TRACKING_STATUS.ACTIVE) {
      handTracker.stopCamera();
    } else {
      handTracker.startCamera();
    }
  };

  const handleRecalibrate = () => {
    handTracker.recalibrate();
  };

  const handleToggleSimulation = () => {
    if (isSimulating) {
      handTracker.stopCamera();
    } else {
      handTracker.startSimulation();
    }
  };

  // Allow dragging simulation hand if simulating
  const handlePointerMove = (e) => {
    if (!isSimulating || !canvasRef.current) return;
    const rect = canvasRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width;
    const y = (e.clientY - rect.top) / rect.height;
    handTracker.updateSimulationPos(x, y);
  };

  const gestureDetails = GESTURE_INFO[detectedGesture] || GESTURE_INFO.NONE;

  return (
    <div
      ref={containerRef}
      className={`relative rounded-xl overflow-hidden dark-tracking-frame tech-corners flex flex-col ${
        compact ? 'h-64' : 'h-full min-h-[420px]'
      }`}
      onPointerMove={handlePointerMove}
    >
      {/* Top HUD Status Bar */}
      <div className="absolute top-3 left-3 right-3 flex items-center justify-between z-10 pointer-events-none">
        <div className="flex items-center gap-2">
          <div
            className={`flex items-center gap-2 px-3 py-1 rounded-full text-xs font-semibold backdrop-blur-md border ${
              status === TRACKING_STATUS.ACTIVE
                ? 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40'
                : status === TRACKING_STATUS.INITIALIZING
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40 animate-pulse'
                : status === TRACKING_STATUS.SIMULATION
                ? 'bg-purple-500/20 text-purple-300 border-purple-500/40'
                : 'bg-slate-700/40 text-slate-300 border-slate-600/40'
            }`}
          >
            <span
              className={`w-2 h-2 rounded-full ${
                status === TRACKING_STATUS.ACTIVE
                  ? 'bg-emerald-400 animate-ping'
                  : status === TRACKING_STATUS.SIMULATION
                  ? 'bg-purple-400'
                  : 'bg-slate-400'
              }`}
            />
            <span>
              {status === TRACKING_STATUS.ACTIVE
                ? 'DARK WEBCAM TRACKING ACTIVE'
                : status === TRACKING_STATUS.INITIALIZING
                ? 'SYNCHRONIZING COMPUTER VISION...'
                : status === TRACKING_STATUS.SIMULATION
                ? 'SYNTHETIC HOLOGRAPHIC SIMULATION'
                : 'CAMERA OFF'}
            </span>
          </div>

          <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/80 border border-cyan-500/20 text-[11px] text-cyan-300 font-mono">
            <ShieldCheck className="w-3.5 h-3.5 text-cyan-400" />
            <span>ORIGINAL VIDEO 100% HIDDEN</span>
          </div>
        </div>

        {/* Real-time Diagnostics Pill */}
        <div className="flex items-center gap-2">
          {status === TRACKING_STATUS.ACTIVE && (
            <div className="flex items-center gap-2 px-2.5 py-1 rounded-md bg-slate-900/80 border border-cyan-500/30 text-[11px] font-mono text-cyan-400">
              <Activity className="w-3.5 h-3.5 text-cyan-400" />
              <span>{fps} FPS</span>
              <span className="text-slate-600">|</span>
              <span>{latency}ms</span>
              <span className="text-slate-600">|</span>
              <span>{accuracy}% ACCURACY</span>
            </div>
          )}

          {/* Active Gesture Badge */}
          <div
            className="flex items-center gap-1.5 px-3 py-1 rounded-md font-mono text-xs font-bold border backdrop-blur-md"
            style={{
              backgroundColor: `${gestureDetails.color}20`,
              borderColor: `${gestureDetails.color}60`,
              color: gestureDetails.color
            }}
          >
            <Zap className="w-3 h-3" />
            <span>{gestureDetails.badge}</span>
          </div>
        </div>
      </div>

      {/* Main Holographic Canvas */}
      <canvas
        ref={canvasRef}
        className="w-full h-full block cursor-crosshair select-none"
      />

      {/* Scanline FX */}
      <div className="scanline-overlay" />

      {/* Bottom Control Bar */}
      {showControls && (
        <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between z-10">
          <div className="flex items-center gap-2 bg-slate-900/90 backdrop-blur-md p-1.5 rounded-lg border border-cyan-500/30">
            <button
              onClick={handleToggleCamera}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold transition-all ${
                status === TRACKING_STATUS.ACTIVE
                  ? 'bg-rose-500/20 text-rose-300 hover:bg-rose-500/30 border border-rose-500/40'
                  : 'bg-cyan-500/20 text-cyan-300 hover:bg-cyan-500/30 border border-cyan-500/40'
              }`}
            >
              {status === TRACKING_STATUS.ACTIVE ? (
                <>
                  <CameraOff className="w-3.5 h-3.5" />
                  <span>Disable Camera</span>
                </>
              ) : (
                <>
                  <Camera className="w-3.5 h-3.5" />
                  <span>Activate Webcam</span>
                </>
              )}
            </button>

            <button
              onClick={handleRecalibrate}
              title="Recalibrate tracking center & filter"
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium text-slate-300 hover:text-cyan-300 hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Recalibrate</span>
            </button>

            <button
              onClick={handleToggleSimulation}
              title="Test with simulated interactive hand"
              className={`flex items-center gap-1.5 px-2.5 py-1.5 rounded-md text-xs font-medium transition-colors ${
                isSimulating
                  ? 'bg-purple-500/30 text-purple-300 border border-purple-500/40'
                  : 'text-slate-400 hover:text-purple-300 hover:bg-slate-800'
              }`}
            >
              <Hand className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Simulation Test</span>
            </button>
          </div>

          <div className="flex items-center gap-2 bg-slate-900/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-cyan-500/30 text-xs text-slate-400">
            <span>Hands: {activeHandsCount}/2</span>
            <span className="text-slate-600">•</span>
            <span>Grid:</span>
            <button
              onClick={() => setShowGrid(!showGrid)}
              className={`text-xs font-mono ${
                showGrid ? 'text-cyan-400' : 'text-slate-500'
              }`}
            >
              {showGrid ? 'ON' : 'OFF'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
