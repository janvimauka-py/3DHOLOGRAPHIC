import React, { useState, useEffect } from 'react';
import handTracker, { TRACKING_STATUS } from '../services/handTracking';
import { GESTURES, GESTURE_INFO } from '../services/gestureEngine';
import {
  Camera,
  CameraOff,
  RefreshCw,
  Maximize2,
  Minimize2,
  ShieldCheck,
  Zap,
  Activity,
  Edit3
} from 'lucide-react';

export default function TopBar({
  projectName,
  onProjectNameChange,
  activeTab
}) {
  const [status, setStatus] = useState(handTracker.status);
  const [fps, setFps] = useState(0);
  const [latency, setLatency] = useState(0);
  const [accuracy, setAccuracy] = useState(0);
  const [currentGesture, setCurrentGesture] = useState(GESTURES.NONE);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [nameInput, setNameInput] = useState(projectName || 'Untitled Hologram');

  useEffect(() => {
    const unsubStatus = handTracker.onStatusChange(s => setStatus(s));
    const unsubResults = handTracker.onResults(p => {
      setFps(p.fps);
      setLatency(p.latency);
      setAccuracy(p.accuracy);
      setCurrentGesture(p.primaryGesture);
    });

    return () => {
      unsubStatus();
      unsubResults();
    };
  }, []);

  const handleToggleFullscreen = () => {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen().then(() => setIsFullscreen(true)).catch(() => {});
    } else {
      document.exitFullscreen().then(() => setIsFullscreen(false)).catch(() => {});
    }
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

  const handleNameSubmit = () => {
    setIsEditingName(false);
    if (onProjectNameChange && nameInput.trim()) {
      onProjectNameChange(nameInput.trim());
    }
  };

  const gestureDetails = GESTURE_INFO[currentGesture] || GESTURE_INFO.NONE;

  return (
    <header className="h-14 glass-panel border-b border-cyan-500/20 px-3 sm:px-5 flex items-center justify-between z-20 shrink-0">
      {/* Left: Logo & Project Name */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-cyan-400 to-purple-600 flex items-center justify-center p-[2px] shadow-md shadow-cyan-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[6px] flex items-center justify-center">
              <Zap className="w-4 h-4 text-cyan-300" />
            </div>
          </div>
          <span className="font-display font-bold text-sm tracking-wider text-white hidden md:inline">
            HOLOGRAPHIC <span className="text-cyan-400">DESIGNER</span>
          </span>
        </div>

        <div className="h-4 w-[1px] bg-slate-700 hidden sm:block mx-1" />

        {/* Project Name Editor */}
        <div className="flex items-center gap-1.5">
          {isEditingName ? (
            <input
              type="text"
              value={nameInput}
              onChange={(e) => setNameInput(e.target.value)}
              onBlur={handleNameSubmit}
              onKeyDown={(e) => e.key === 'Enter' && handleNameSubmit()}
              autoFocus
              className="bg-slate-900 border border-cyan-400 rounded px-2 py-0.5 text-xs font-mono text-cyan-300 focus:outline-none w-36 sm:w-48"
            />
          ) : (
            <button
              onClick={() => setIsEditingName(true)}
              className="flex items-center gap-1.5 text-xs font-mono text-slate-300 hover:text-cyan-300 px-2 py-1 rounded hover:bg-slate-800/60 transition-colors"
            >
              <span className="truncate max-w-[120px] sm:max-w-[200px]">{projectName}</span>
              <Edit3 className="w-3 h-3 text-slate-500" />
            </button>
          )}
        </div>
      </div>

      {/* Center: Live Computer Vision Metrics & Active Gesture Badge */}
      <div className="hidden lg:flex items-center gap-3">
        {/* Camera Permission / Dark Mode Indicator */}
        <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-900/80 border border-cyan-500/30 text-xs font-mono">
          <span
            className={`w-2 h-2 rounded-full ${
              status === TRACKING_STATUS.ACTIVE
                ? 'bg-emerald-400 animate-ping'
                : status === TRACKING_STATUS.INITIALIZING
                ? 'bg-cyan-400 animate-pulse'
                : 'bg-slate-500'
            }`}
          />
          <span className="text-slate-300">
            {status === TRACKING_STATUS.ACTIVE
              ? 'DARK CV TRACKING: ACTIVE'
              : status === TRACKING_STATUS.INITIALIZING
              ? 'CV INITIALIZING...'
              : 'CAMERA OFF'}
          </span>
          <span className="text-slate-600">|</span>
          <span className="text-emerald-400 flex items-center gap-1">
            <ShieldCheck className="w-3 h-3" />
            <span>ORIGINAL FEED HIDDEN</span>
          </span>
        </div>

        {/* Real-time Gesture Pill */}
        <div
          className="flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-mono font-bold border backdrop-blur-md"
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

      {/* Right: Camera Action Controls & Fullscreen */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleToggleCamera}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-mono font-semibold border transition-all ${
            status === TRACKING_STATUS.ACTIVE
              ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/50 hover:bg-rose-500/20 hover:text-rose-300 hover:border-rose-500/50'
              : 'bg-cyan-500/20 text-cyan-300 border-cyan-500/50 hover:bg-cyan-500/30'
          }`}
          title="Toggle Laptop Webcam"
        >
          {status === TRACKING_STATUS.ACTIVE ? (
            <>
              <Camera className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Camera ON</span>
            </>
          ) : (
            <>
              <CameraOff className="w-3.5 h-3.5" />
              <span>Enable Camera</span>
            </>
          )}
        </button>

        <button
          onClick={handleRecalibrate}
          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 border border-slate-700"
          title="Recalibrate tracking center"
        >
          <RefreshCw className="w-4 h-4" />
        </button>

        <button
          onClick={handleToggleFullscreen}
          className="p-1.5 rounded-lg bg-slate-800/80 hover:bg-slate-700 text-slate-300 hover:text-cyan-300 border border-slate-700"
          title="Toggle Fullscreen"
        >
          {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
        </button>
      </div>
    </header>
  );
}
