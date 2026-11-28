import React, { useState, useEffect } from 'react';
import handTracker from '../services/handTracking';
import { GESTURES, GESTURE_INFO } from '../services/gestureEngine';
import HolographicHandCanvas from './HolographicHandCanvas';
import confetti from 'canvas-confetti';
import {
  CheckCircle2,
  Sparkles,
  Zap,
  Hand,
  Layers,
  ArrowRight
} from 'lucide-react';

const GUIDE_ITEMS = [
  {
    gesture: GESTURES.INDEX_POINT,
    icon: '☝️',
    title: 'Index Finger Pointing',
    studio2D: 'Continuous Air Drawing with laser cursor',
    studio3D: 'Raycast to hover & select 3D objects',
    handPose: 'Extend index finger straight, curl middle, ring and pinky fingers into palm.',
    difficulty: 'Easy'
  },
  {
    gesture: GESTURES.PINCH,
    icon: '🤏',
    title: 'Thumb & Index Pinch',
    studio2D: 'Select tools or pick colors from palette',
    studio3D: 'Grab & translate 3D object in space',
    handPose: 'Bring tips of thumb and index finger close together (< 2cm apart).',
    difficulty: 'Easy'
  },
  {
    gesture: GESTURES.OPEN_PALM,
    icon: '✋',
    title: 'Open Palm',
    studio2D: 'Pause drawing without losing brush position',
    studio3D: 'Hover / Pan camera view',
    handPose: 'Spread all 5 fingers outward facing the webcam.',
    difficulty: 'Easy'
  },
  {
    gesture: GESTURES.TWO_FINGERS,
    icon: '✌️',
    title: 'Two Fingers Extended (Peace)',
    studio2D: 'Switch directly to Eraser mode',
    studio3D: 'Rotate selected 3D object along axes',
    handPose: 'Extend both Index and Middle fingers, curl Ring and Pinky.',
    difficulty: 'Medium'
  },
  {
    gesture: GESTURES.CLOSED_FIST,
    icon: '✊',
    title: 'Closed Fist',
    studio2D: 'Stop drawing stroke immediately',
    studio3D: 'Grab & Move object, or orbit camera in empty space',
    handPose: 'Curl all fingers tightly into a fist.',
    difficulty: 'Easy'
  },
  {
    gesture: GESTURES.SCALE_UP,
    icon: '👐',
    title: 'Both Hands Spread Apart',
    studio2D: 'Zoom in air canvas',
    studio3D: 'Scale up selected 3D model (Magnify)',
    handPose: 'Raise both hands in front of camera and move them outward.',
    difficulty: 'Advanced'
  },
  {
    gesture: GESTURES.SCALE_DOWN,
    icon: '🤲',
    title: 'Both Hands Moving Closer',
    studio2D: 'Zoom out air canvas',
    studio3D: 'Scale down selected 3D model (Shrink)',
    handPose: 'Raise both hands in front of camera and bring them closer together.',
    difficulty: 'Advanced'
  }
];

export default function GestureGuide({ onStartCreating }) {
  const [activeGesture, setActiveGesture] = useState(GESTURES.NONE);
  const [matchedGestures, setMatchedGestures] = useState({});

  useEffect(() => {
    const unsub = handTracker.onResults((payload) => {
      const g = payload.primaryGesture;
      setActiveGesture(g);

      if (g && g !== GESTURES.NONE && !matchedGestures[g]) {
        setMatchedGestures(prev => ({ ...prev, [g]: true }));
        confetti({
          particleCount: 20,
          spread: 40,
          origin: { y: 0.85 }
        });
      }
    });

    return () => unsub();
  }, [matchedGestures]);

  const completedCount = Object.keys(matchedGestures).length;

  return (
    <div className="flex flex-col lg:flex-row h-full gap-4 p-2 sm:p-4 max-w-6xl mx-auto">
      {/* Left: Gesture Cards Grid */}
      <div className="flex-1 flex flex-col gap-4 overflow-y-auto pr-1">
        <div className="glass-panel p-4 rounded-xl border border-cyan-500/30 flex items-center justify-between">
          <div>
            <h2 className="font-display font-bold text-xl text-white flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-cyan-400" />
              <span>INTERACTIVE GESTURE GUIDE</span>
            </h2>
            <p className="text-xs font-mono text-slate-400 mt-1">
              Test your hand gestures in real-time. Cards will illuminate green when successfully detected.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-slate-900/90 border border-cyan-500/40 px-3 py-1.5 rounded-lg text-xs font-mono">
            <span className="text-cyan-400 font-bold">{completedCount} / {GUIDE_ITEMS.length}</span>
            <span className="text-slate-400">Mastered</span>
          </div>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {GUIDE_ITEMS.map((item) => {
            const isCurrentlyActive = activeGesture === item.gesture;
            const hasMatched = matchedGestures[item.gesture];

            return (
              <div
                key={item.gesture}
                className={`glass-panel p-4 rounded-xl border transition-all duration-300 relative overflow-hidden ${
                  isCurrentlyActive
                    ? 'border-cyan-400 bg-cyan-950/40 shadow-lg shadow-cyan-500/20 scale-[1.01]'
                    : hasMatched
                    ? 'border-emerald-500/50 bg-emerald-950/20'
                    : 'border-slate-800 hover:border-slate-700'
                }`}
              >
                {/* Active highlight bar */}
                {isCurrentlyActive && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-cyan-400 to-purple-500 animate-pulse" />
                )}

                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{item.icon}</span>
                    <div>
                      <h3 className="font-tech font-bold text-base text-slate-100">
                        {item.title}
                      </h3>
                      <span className="text-[11px] font-mono text-cyan-400">
                        Gesture ID: {item.gesture}
                      </span>
                    </div>
                  </div>

                  {hasMatched && (
                    <div className="flex items-center gap-1 text-[11px] font-mono text-emerald-400 bg-emerald-500/20 px-2 py-0.5 rounded-full border border-emerald-500/40">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified</span>
                    </div>
                  )}
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-800/80 flex flex-col gap-1.5 text-xs font-mono">
                  <div className="flex items-start gap-1.5 text-slate-300">
                    <span className="text-cyan-400 font-bold">2D Studio:</span>
                    <span>{item.studio2D}</span>
                  </div>
                  <div className="flex items-start gap-1.5 text-slate-300">
                    <span className="text-purple-400 font-bold">3D Studio:</span>
                    <span>{item.studio3D}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400 italic">
                    💡 How to perform: {item.handPose}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Live Dark Holographic Sensor for Practice */}
      <div className="w-full lg:w-80 flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display text-sm font-semibold text-cyan-400 flex items-center gap-1.5">
            <Zap className="w-4 h-4" />
            <span>LIVE GESTURE TEST SENSOR</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-400">Dark Skeleton</span>
        </div>

        <div className="h-[320px]">
          <HolographicHandCanvas compact={true} showControls={true} />
        </div>

        <div className="glass-panel p-4 rounded-xl border border-cyan-500/30 flex flex-col gap-3">
          <div className="text-xs font-mono text-slate-300">
            Detected: <span className="text-cyan-300 font-bold">{activeGesture}</span>
          </div>

          <button
            onClick={onStartCreating}
            className="holo-btn-primary w-full py-2.5 text-xs font-mono flex items-center justify-center gap-2"
          >
            <span>START AIR CREATION</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
