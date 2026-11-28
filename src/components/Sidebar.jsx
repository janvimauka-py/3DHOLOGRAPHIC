import React from 'react';
import {
  Home,
  Paintbrush,
  Box,
  Bot,
  FolderKanban,
  HelpCircle,
  Sparkles,
  Zap
} from 'lucide-react';

const NAV_ITEMS = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'air_drawing', label: '2D Air Drawing', icon: Paintbrush },
  { id: '3d_modelling', label: '3D Modelling', icon: Box },
  { id: 'holo_ai', label: 'HOLO AI Studio', icon: Bot },
  { id: 'projects', label: 'My Projects', icon: FolderKanban },
  { id: 'gesture_guide', label: 'Gesture Guide', icon: HelpCircle }
];

export default function Sidebar({ activeTab, onSelectTab }) {
  return (
    <aside className="w-16 md:w-56 glass-panel border-r border-cyan-500/20 flex flex-col justify-between py-4 shrink-0 z-20">
      <div className="flex flex-col gap-1 px-2 md:px-3">
        <div className="px-3 py-2 text-[11px] font-mono font-semibold text-cyan-400 tracking-wider hidden md:block">
          STUDIO NAVIGATION
        </div>

        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              onClick={() => onSelectTab(item.id)}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-xl font-tech font-bold text-sm transition-all duration-200 relative group ${
                isActive
                  ? 'bg-gradient-to-r from-cyan-500/20 to-purple-500/10 text-cyan-300 border border-cyan-500/40 shadow-lg shadow-cyan-500/10'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-slate-800/60'
              }`}
            >
              {/* Active neon left border line */}
              {isActive && (
                <div className="absolute left-0 top-1.5 bottom-1.5 w-1 bg-cyan-400 rounded-r shadow-[0_0_8px_#00f0ff]" />
              )}

              <Icon
                className={`w-5 h-5 shrink-0 transition-transform group-hover:scale-110 ${
                  isActive ? 'text-cyan-400' : 'text-slate-400'
                }`}
              />

              <span className="hidden md:inline truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom Tech Status Widget */}
      <div className="px-3 hidden md:flex flex-col gap-2 pt-4 border-t border-cyan-500/20">
        <div className="p-2.5 rounded-lg bg-slate-900/80 border border-cyan-500/20 flex flex-col gap-1 text-[11px] font-mono">
          <div className="flex items-center justify-between text-slate-300">
            <span className="text-cyan-400 font-bold">CORE ENGINE:</span>
            <span>v2.0</span>
          </div>
          <div className="text-slate-400 text-[10px]">
            MediaPipe + Three.js
          </div>
          <div className="mt-1 flex items-center gap-1.5 text-emerald-400 text-[10px]">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 animate-ping" />
            <span>Dark Hand CV Ready</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
