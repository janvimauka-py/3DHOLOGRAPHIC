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
  Palette,
  Maximize2
} from 'lucide-react';

export default function HomeHero({ onStartCreating, onExplore3D, onTryAI }) {
  return (
    <div className="flex flex-col h-full max-w-6xl mx-auto p-4 sm:p-6 gap-8 overflow-y-auto">
      {/* Hero Banner Section */}
      <div className="relative rounded-2xl glass-panel tech-corners p-6 sm:p-10 overflow-hidden border border-cyan-500/30">
        {/* Ambient Holographic Light Cones */}
        <div className="absolute top-0 right-1/4 w-96 h-96 bg-cyan-500/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 right-10 w-96 h-96 bg-purple-600/15 rounded-full blur-3xl pointer-events-none" />

        <div className="relative z-10 max-w-2xl flex flex-col gap-4">
          <div className="flex items-center gap-2">
            <span className="holo-badge">
              <Zap className="w-3.5 h-3.5 text-cyan-400" />
              <span>NEXT-GEN SPATIAL COMPUTING STUDIO</span>
            </span>
            <span className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono bg-emerald-500/15 border border-emerald-500/30 text-emerald-300">
              <EyeOff className="w-3 h-3 text-emerald-400" />
              <span>Face & Video Strictly Hidden</span>
            </span>
          </div>

          <h1 className="font-display font-extrabold text-3xl sm:text-5xl text-white leading-tight">
            HOLOGRAPHIC <br />
            <span className="bg-gradient-to-r from-cyan-400 via-sky-300 to-purple-400 bg-clip-text text-transparent glow-cyan">
              DESIGNER
            </span>
          </h1>

          <p className="text-sm sm:text-base text-slate-300 font-body leading-relaxed">
            Transform your ordinary laptop webcam into an interactive sci-fi holographic design studio. 
            Draw glowing 2D art in thin air, shape interactive 3D spatial models, and orchestrate virtual objects using real-time computer vision hand gestures.
          </p>

          {/* Action CTAs */}
          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              onClick={onStartCreating}
              className="holo-btn-primary px-6 py-3 text-sm flex items-center gap-2"
            >
              <span>START CREATING IN AIR</span>
              <ArrowRight className="w-4 h-4" />
            </button>

            <button
              onClick={onExplore3D}
              className="holo-btn-secondary px-5 py-3 text-sm flex items-center gap-2"
            >
              <Box className="w-4 h-4 text-cyan-400" />
              <span>Launch 3D Studio</span>
            </button>

            <button
              onClick={onTryAI}
              className="px-4 py-3 rounded-lg border border-purple-500/40 bg-purple-500/15 text-purple-300 hover:bg-purple-500/25 text-xs font-mono flex items-center gap-1.5 transition-all"
            >
              <Bot className="w-4 h-4 text-purple-400" />
              <span>HOLO AI Assistant</span>
            </button>
          </div>
        </div>

        {/* Floating 3D Holographic Hand Graphic */}
        <div className="hidden lg:block absolute right-8 top-1/2 -translate-y-1/2 w-80 h-80 pointer-events-none">
          <div className="relative w-full h-full flex items-center justify-center">
            {/* Concentric Radar Rings */}
            <div className="absolute w-72 h-72 rounded-full border border-cyan-500/20 animate-spin" style={{ animationDuration: '20s' }} />
            <div className="absolute w-56 h-56 rounded-full border border-dashed border-purple-500/30 animate-spin" style={{ animationDuration: '15s', animationDirection: 'reverse' }} />
            <div className="absolute w-40 h-40 rounded-full border border-cyan-400/40" />

            {/* Glowing Digital Hand Hologram */}
            <div className="relative z-10 flex flex-col items-center justify-center">
              <div className="w-32 h-32 rounded-2xl bg-gradient-to-tr from-cyan-500/20 to-purple-500/20 border border-cyan-400/60 backdrop-blur-md flex items-center justify-center shadow-2xl shadow-cyan-500/30">
                <Hand className="w-16 h-16 text-cyan-300 animate-pulse" />
              </div>
              <span className="font-mono text-xs text-cyan-300 mt-3 bg-slate-950/80 px-2.5 py-1 rounded border border-cyan-500/40">
                21-POINT SKELETON TRACKING
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Feature Capabilities Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Feature 1 */}
        <div className="glass-panel p-5 rounded-xl border border-cyan-500/20 flex flex-col gap-3 group hover:border-cyan-400/50 transition-all">
          <div className="w-10 h-10 rounded-lg bg-cyan-500/15 border border-cyan-500/30 flex items-center justify-center text-cyan-400">
            <EyeOff className="w-5 h-5" />
          </div>
          <h3 className="font-tech font-bold text-lg text-slate-100">
            Dark Holographic Vision
          </h3>
          <p className="text-xs font-mono text-slate-400 leading-relaxed">
            Zero webcam feed exposure. Your face and room remain strictly private while MediaPipe generates a digital holographic skeleton over a deep space coordinate field.
          </p>
        </div>

        {/* Feature 2 */}
        <div className="glass-panel p-5 rounded-xl border border-cyan-500/20 flex flex-col gap-3 group hover:border-cyan-400/50 transition-all">
          <div className="w-10 h-10 rounded-lg bg-purple-500/15 border border-purple-500/30 flex items-center justify-center text-purple-400">
            <Palette className="w-5 h-5" />
          </div>
          <h3 className="font-tech font-bold text-lg text-slate-100">
            2D Air Drawing Studio
          </h3>
          <p className="text-xs font-mono text-slate-400 leading-relaxed">
            Draw in the air with your index finger. Smooth Bézier interpolation, laser neon brushes, two-finger gesture eraser mode, and high-resolution PNG export.
          </p>
        </div>

        {/* Feature 3 */}
        <div className="glass-panel p-5 rounded-xl border border-cyan-500/20 flex flex-col gap-3 group hover:border-cyan-400/50 transition-all">
          <div className="w-10 h-10 rounded-lg bg-sky-500/15 border border-sky-500/30 flex items-center justify-center text-sky-400">
            <Box className="w-5 h-5" />
          </div>
          <h3 className="font-tech font-bold text-lg text-slate-100">
            Three.js 3D Studio & HOLO AI
          </h3>
          <p className="text-xs font-mono text-slate-400 leading-relaxed">
            Interactive Three.js 3D space. Grab and move objects with your fist, rotate with peace fingers, scale with two hands, or prompt HOLO AI to generate futuristic buildings.
          </p>
        </div>
      </div>
    </div>
  );
}
