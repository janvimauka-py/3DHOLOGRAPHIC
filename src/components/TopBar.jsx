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
    <header className="h-14 bg-white/85 backdrop-blur-md border-b border-sky-100 px-3 sm:px-5 flex items-center justify-between z-20 shrink-0 shadow-sm">
      {/* Left: Logo & Project Name */}
      <div className="flex items-center gap-3">
        <div className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl bg-gradient-to-tr from-blue-600 to-purple-600 flex items-center justify-center p-[2px] shadow-sm">
            <div className="w-full h-full bg-white rounded-[9px] flex items-center justify-center">
              <Zap className="w-4 h-4 text-blue-600" />
            </div>
          </div>
          <span className="font-display font-bold text-sm tracking-wider text-slate-800 hidden md:inline">
            HOLOGRAPHIC <span className="text-blue-600">DESIGNER</span>
          </span>
        </div>

        <div className="h-4 w-[1px] bg-slate-200 hidden sm:block mx-1" />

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
              className="bg-white border border-blue-500 rounded-lg px-2.5 py-0.5 text-xs font-mono text-blue-800 focus:outline-none w-36 sm:w-48 shadow-sm"
            />
          ) : (
            <button
              onClick={() => setIsEditingName(true)}
              className="flex items-center gap-1.5 text-xs font-mono text-slate-700 hover:text-blue-700 px-2 py-1 rounded-lg hover:bg-slate-100 transition-colors"
            >
              <span className="truncate max-w-[120px] sm:max-w-[200px] font-semibold">{projectName}</span>
              <Edit3 className="w-3 h-3 text-slate-400" />
            </button>
          )}
        </div>
      </div>

      {/* Center: Live Computer Vision Metrics & Active Gesture Badge */}
      <div className="hidden lg:flex items-center gap-3">
        {/* Camera Permission / Privacy Status Indicator */}
        <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-slate-50 border border-sky-200 text-xs font-mono">
          <span
            className={`w-2 h-2 rounded-full ${
              status === TRACKING_STATUS.ACTIVE
                ? 'bg-emerald-500 animate-ping'
                : status === TRACKING_STATUS.INITIALIZING
                ? 'bg-blue-500 animate-pulse'
                : 'bg-slate-400'
            }`}
          />
          <span className="text-slate-700 font-semibold">
            {status === TRACKING_STATUS.ACTIVE
              ? 'DARK CV SENSOR: ACTIVE'
              : status === TRACKING_STATUS.INITIALIZING
              ? 'CV INITIALIZING...'
              : 'CAMERA OFF'}
          </span>
          <span className="text-slate-300">|</span>
          <span className="text-emerald-700 font-semibold flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>VIDEO 100% HIDDEN</span>
          </span>
        </div>

        {/* Real-time Gesture Pill */}
        <div
          className="flex items-center gap-1.5 px-3 py-1 rounded-xl text-xs font-mono font-bold border shadow-sm backdrop-blur-md"
          style={{
            backgroundColor: `${gestureDetails.color}15`,
            borderColor: `${gestureDetails.color}50`,
            color: gestureDetails.color
          }}
        >
          <span>{gestureDetails.icon}</span>
          <span>{gestureDetails.badge}</span>
        </div>
      </div>

      {/* Right: Camera Action Controls & Fullscreen */}
      <div className="flex items-center gap-2">
        <button
          onClick={handleToggleCamera}
          className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-mono font-semibold border transition-all shadow-sm ${
            status === TRACKING_STATUS.ACTIVE
              ? 'bg-emerald-50 text-emerald-700 border-emerald-300 hover:bg-rose-50 hover:text-rose-700 hover:border-rose-300'
              : 'bg-blue-600 text-white border-blue-600 hover:bg-blue-700 shadow-blue-500/20'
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
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-blue-700 border border-slate-200"
          title="Recalibrate tracking center"
        >
          <RefreshCw className="w-3.5 h-3.5" />
        </button>

        <button
          onClick={handleToggleFullscreen}
          className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 hover:text-blue-700 border border-slate-200"
          title="Toggle Fullscreen"
        >
          {isFullscreen ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
        </button>
      </div>
    </header>
  );
}
