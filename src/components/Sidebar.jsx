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
    <aside className="w-16 md:w-56 bg-white/85 backdrop-blur-md border-r border-sky-100 flex flex-col justify-between py-4 shrink-0 z-20 shadow-sm">
      <div className="flex flex-col gap-1.5 px-2 md:px-3">
        <div className="px-3 py-2 text-[11px] font-mono font-bold text-blue-700 tracking-wider hidden md:block">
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
                  ? 'bg-sky-50 text-blue-700 border border-sky-300 shadow-sm'
                  : 'text-slate-600 hover:text-blue-700 hover:bg-slate-50'
              }`}
            >
              {/* Active indicator bar */}
              {isActive && (
                <div className="absolute left-0 top-2 bottom-2 w-1.5 bg-blue-600 rounded-r-md shadow-sm" />
              )}

              <Icon
                className={`w-5 h-5 shrink-0 transition-transform group-hover:scale-110 ${
                  isActive ? 'text-blue-600' : 'text-slate-500'
                }`}
              />

              <span className="hidden md:inline truncate">{item.label}</span>
            </button>
          );
        })}
      </div>

      {/* Bottom Tech Status Widget */}
      <div className="px-3 hidden md:flex flex-col gap-2 pt-4 border-t border-sky-100">
        <div className="p-3 rounded-xl bg-slate-50/90 border border-sky-200 flex flex-col gap-1.5 text-[11px] font-mono">
          <div className="flex items-center justify-between text-slate-800 font-bold">
            <span className="text-blue-700">SPATIAL CORE:</span>
            <span>v2.2 ACTIVE</span>
          </div>
          <div className="text-slate-500 text-[10px]">
            MediaPipe + Three.js
          </div>
          <div className="flex items-center gap-1.5 text-emerald-700 text-[10px] font-semibold">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-ping" />
            <span>Dark Hand Sensor Ready</span>
          </div>
        </div>
      </div>
    </aside>
  );
}
