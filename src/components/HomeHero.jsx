import React from 'react';
import {
  Sparkles,
  Hand,
  Box,
  Bot,
  ShieldCheck,
  Zap,
  ArrowRight,
  EyeOff,
  Palette
} from 'lucide-react';

export default function HomeHero({ onStartCreating, onExplore3D, onTryAI }) {
  return (
    <div className="flex flex-col h-full max-w-6xl mx-auto p-4 sm:p-6 gap-6 overflow-y-auto">
      {/* Hero Banner Section */}
      <div className="relative rounded-3xl glass-panel tech-corners p-6 sm:p-10 overflow-hidden border border-sky-200 shadow-sm bg-gradient-to-br from-white/95 via-sky-50/70 to-purple-50/60">
        {/* Ambient Subtle Gradients */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-sky-200/40 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-10 w-96 h-96 bg-purple-200/35 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="holo-badge">
              <Zap className="w-3.5 h-3.5 text-blue-600" />
              <span>SPATIAL COMPUTING AIR STUDIO</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-emerald-50 border border-emerald-200 text-emerald-800 font-semibold">
              <EyeOff className="w-3 h-3 text-emerald-600" />
              <span>Face & Video Strictly Hidden</span>
            </span>
          </div>

          <h1 className="font-display font-black text-3xl sm:text-5xl text-slate-900 leading-tight">
            HOLOGRAPHIC <br />
            <span className="bg-gradient-to-r from-blue-700 via-indigo-600 to-purple-700 bg-clip-text text-transparent">
              DESIGNER
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-700 font-body leading-relaxed">
            Transform your ordinary laptop webcam into an interactive spatial studio. 
            Write and draw with one finger in the air, erase in real time with an open palm, shape interactive 3D models, and command virtual entities using computer vision hand gestures.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={onStartCreating}
              className="holo-btn-primary px-6 py-3 text-sm flex items-center gap-2"
            >
              <span>START AIR DRAWING</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onExplore3D}
              className="holo-btn-secondary px-5 py-3 text-sm flex items-center gap-2"
            >
              <Box className="w-4 h-4 text-blue-600" />
              <span>Launch 3D Studio</span>
            </button>

            <button
              onClick={onTryAI}
              className="px-4 py-3 rounded-xl border border-purple-200 bg-purple-50 text-purple-800 hover:bg-purple-100 text-xs font-mono font-semibold flex items-center gap-1.5 transition-all shadow-sm"
            >
              <Bot className="w-4 h-4 text-purple-600" />
              <span>HOLO AI Assistant</span>
            </button>
          </div>
        </div>

        {/* Floating 3D Holographic Hand Graphic */}
        <div className="hidden lg:block absolute right-8 top-1/2 -translate-y-1/2 w-80 h-80 pointer-events-none">
          <div className="relative w-full h-full flex items-center justify-center">
            <div className="absolute w-72 h-72 rounded-full border border-sky-300/40 animate-spin" style={{ animationDuration: '20s' }} />
            <div className="absolute w-56 h-56 rounded-full border border-dashed border-purple-300/50 animate-spin" style={{ animationDuration: '15s', animationDirection: 'reverse' }} />
            <div className="absolute w-40 h-40 rounded-full border border-blue-400/40" />

            <div className="relative z-10 flex flex-col items-center justify-center">
              <div className="w-32 h-32 rounded-2xl bg-gradient-to-tr from-sky-100 to-purple-100 border border-sky-300 backdrop-blur-md flex items-center justify-center shadow-lg shadow-blue-500/10">
                <Hand className="w-16 h-16 text-blue-600 animate-pulse" />
              </div>
              <span className="font-mono text-xs text-blue-800 font-bold mt-3 bg-white/90 px-3 py-1 rounded-lg border border-sky-200 shadow-sm">
                21-POINT SKELETON TRACKING
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Feature Capabilities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Feature 1 */}
        <div className="glass-panel p-5 rounded-2xl border border-sky-200 flex flex-col gap-3 group hover:border-blue-400 transition-all shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-sky-50 border border-sky-200 flex items-center justify-center text-blue-600">
            <EyeOff className="w-5 h-5" />
          </div>
          <h3 className="font-tech font-bold text-lg text-slate-900">
            Dedicated Dark Sensor Window
          </h3>
          <p className="text-xs font-mono text-slate-600 leading-relaxed">
            The overall studio is bright and clean, while the dedicated tracking window stays deep black/navy. Your face and room remain 100% private.
          </p>
        </div>

        {/* Feature 2 */}
        <div className="glass-panel p-5 rounded-2xl border border-sky-200 flex flex-col gap-3 group hover:border-blue-400 transition-all shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-purple-50 border border-purple-200 flex items-center justify-center text-purple-600">
            <Palette className="w-5 h-5" />
          </div>
          <h3 className="font-tech font-bold text-lg text-slate-900">
            One Finger Draw & Open Palm Erase
          </h3>
          <p className="text-xs font-mono text-slate-600 leading-relaxed">
            Write with your index finger. Erase wherever your open palm glides across the drawing. Fist pauses, pinch selects, and two fingers switch tools.
          </p>
        </div>

        {/* Feature 3 */}
        <div className="glass-panel p-5 rounded-2xl border border-sky-200 flex flex-col gap-3 group hover:border-blue-400 transition-all shadow-sm">
          <div className="w-10 h-10 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center text-blue-600">
            <Box className="w-5 h-5" />
          </div>
          <h3 className="font-tech font-bold text-lg text-slate-900">
            Interactive 3D Three.js Studio
          </h3>
          <p className="text-xs font-mono text-slate-600 leading-relaxed">
            Shape spatial geometric primitives and cyber towers. Rotate and move objects with hand gestures, or instruct HOLO AI to construct designs.
          </p>
        </div>
      </div>
    </div>
  );
}
