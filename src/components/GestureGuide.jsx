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
    gesture: GESTURES.ONE_FINGER,
    icon: '☝️',
    title: 'One Finger (Index Finger Only)',
    studio2D: 'Write and draw in the air with precision laser cursor',
    studio3D: 'Raycast to hover, aim and select 3D objects',
    handPose: 'Extend index finger straight up. Curl thumb, middle, ring, and pinky into palm.',
    difficulty: 'Primary (Draw Mode)'
  },
  {
    gesture: GESTURES.OPEN_PALM,
    icon: '✋',
    title: 'Open Palm (All 5 Fingers Extended)',
    studio2D: 'Real-time eraser wherever palm glides across drawing',
    studio3D: 'Deselect current object / hover mode',
    handPose: 'Spread all 5 fingers outward facing the webcam.',
    difficulty: 'Primary (Eraser Mode)'
  },
  {
    gesture: GESTURES.CLOSED_FIST,
    icon: '✊',
    title: 'Closed Fist',
    studio2D: 'Pause drawing and stop interaction immediately',
    studio3D: 'Pause interaction or orbit camera in empty space',
    handPose: 'Curl all fingers tightly into a fist.',
    difficulty: 'Safety / Pause'
  },
  {
    gesture: GESTURES.PINCH,
    icon: '🤏',
    title: 'Pinch (Thumb + Index Finger)',
    studio2D: 'Select tools and pick options from toolbar',
    studio3D: 'Grab and move 3D objects across spatial coordinates',
    handPose: 'Bring tips of thumb and index finger close together (< 2cm).',
    difficulty: 'Selection'
  },
  {
    gesture: GESTURES.TWO_FINGERS,
    icon: '✌️',
    title: 'Two Fingers Extended',
    studio2D: 'Switch tools or cycle through brush color palettes',
    studio3D: 'Rotate selected 3D object along axes',
    handPose: 'Extend both Index and Middle fingers, curl Ring and Pinky.',
    difficulty: 'Tool Switch'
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
        <div className="glass-panel p-5 rounded-2xl border border-sky-200 flex items-center justify-between shadow-sm">
          <div>
            <h2 className="font-display font-bold text-xl text-slate-800 flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-blue-600" />
              <span>HAND GESTURE CONTROLS GUIDE</span>
            </h2>
            <p className="text-xs font-mono text-slate-500 mt-1">
              Exact gestures recognized by the studio. Practice in front of your camera to illuminate each card.
            </p>
          </div>

          <div className="flex items-center gap-2 bg-sky-50 border border-sky-200 px-3 py-1.5 rounded-xl text-xs font-mono">
            <span className="text-blue-700 font-bold">{completedCount} / {GUIDE_ITEMS.length}</span>
            <span className="text-slate-600">Verified</span>
          </div>
        </div>

        {/* Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {GUIDE_ITEMS.map((item) => {
            const isCurrentlyActive = activeGesture === item.gesture;
            const hasMatched = matchedGestures[item.gesture];

            return (
              <div
                key={item.gesture}
                className={`glass-panel p-4.5 rounded-2xl border transition-all duration-300 relative overflow-hidden shadow-sm ${
                  isCurrentlyActive
                    ? 'border-blue-500 bg-sky-50/80 shadow-md shadow-blue-500/10 scale-[1.01]'
                    : hasMatched
                    ? 'border-emerald-300 bg-emerald-50/50'
                    : 'border-slate-200 hover:border-sky-300'
                }`}
              >
                {/* Active highlight bar */}
                {isCurrentlyActive && (
                  <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-blue-600 to-purple-600 animate-pulse" />
                )}

                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <span className="text-3xl">{item.icon}</span>
                    <div>
                      <h3 className="font-tech font-bold text-base text-slate-800">
                        {item.title}
                      </h3>
                      <span className="text-[11px] font-mono text-blue-600 font-semibold">
                        Role: {item.difficulty}
                      </span>
                    </div>
                  </div>

                  {hasMatched && (
                    <div className="flex items-center gap-1 text-[11px] font-mono text-emerald-700 bg-emerald-100/80 px-2 py-0.5 rounded-full border border-emerald-300">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Verified</span>
                    </div>
                  )}
                </div>

                <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-col gap-1.5 text-xs font-mono">
                  <div className="flex items-start gap-1.5 text-slate-700">
                    <span className="text-blue-700 font-bold">2D Studio:</span>
                    <span>{item.studio2D}</span>
                  </div>
                  <div className="flex items-start gap-1.5 text-slate-700">
                    <span className="text-purple-700 font-bold">3D Studio:</span>
                    <span>{item.studio3D}</span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-500 italic">
                    💡 Pose: {item.handPose}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Right: Dedicated Dark Holographic Tracking Window */}
      <div className="w-full lg:w-80 flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <Zap className="w-4 h-4 text-blue-600" />
            <span>DARK SENSOR WINDOW</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-500">Dark Skeleton</span>
        </div>

        <div className="h-[320px]">
          <HolographicHandCanvas compact={true} showControls={true} />
        </div>

        <div className="glass-panel p-4 rounded-2xl border border-sky-200 flex flex-col gap-3 shadow-sm">
          <div className="text-xs font-mono text-slate-700">
            Detected Gesture: <span className="text-blue-700 font-bold">{activeGesture}</span>
          </div>

          <button
            onClick={onStartCreating}
            className="holo-btn-primary w-full py-2.5 text-xs font-mono flex items-center justify-center gap-2"
          >
            <span>LAUNCH AIR DRAWING</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
}
