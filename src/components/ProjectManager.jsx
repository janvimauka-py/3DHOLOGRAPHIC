import React, { useState } from 'react';
import confetti from 'canvas-confetti';
import {
  FolderKanban,
  Download,
  Trash2,
  ExternalLink,
  Layers,
  Sparkles,
  Calendar,
  Box
} from 'lucide-react';

export default function ProjectManager({
  projects,
  onOpenProject,
  onDeleteProject
}) {
  const [filterType, setFilterType] = useState('ALL');

  const filteredProjects = projects.filter(p => {
    if (filterType === 'ALL') return true;
    return p.type === filterType;
  });

  const handleDownloadItem = (proj) => {
    if (proj.type === '2D_DRAWING' && proj.thumbnail) {
      const link = document.createElement('a');
      link.href = proj.thumbnail;
      link.download = `${proj.name.toLowerCase().replace(/\s+/g, '-')}.png`;
      link.click();
    } else {
      const jsonStr = JSON.stringify(proj.details, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = `${proj.name.toLowerCase().replace(/\s+/g, '-')}.json`;
      link.click();
    }

    confetti({
      particleCount: 30,
      spread: 50
    });
  };

  return (
    <div className="flex flex-col h-full max-w-6xl mx-auto p-2 sm:p-4 gap-4">
      {/* Top Header & Filter Controls */}
      <div className="glass-panel tech-corners p-5 rounded-2xl flex flex-wrap items-center justify-between gap-3 border border-sky-200 shadow-sm bg-white/80">
        <div>
          <h2 className="font-display font-bold text-xl text-slate-900 flex items-center gap-2">
            <FolderKanban className="w-5 h-5 text-blue-600" />
            <span>MY HOLOGRAPHIC PROJECTS</span>
          </h2>
          <p className="text-xs font-mono text-slate-500 mt-1">
            Persisted studio archives: 2D air sketches and interactive 3D spatial scenes.
          </p>
        </div>

        {/* Filter Tabs */}
        <div className="flex items-center gap-1.5 bg-slate-100 p-1 rounded-xl border border-slate-200">
          {['ALL', '2D_DRAWING', '3D_SCENE'].map((type) => (
            <button
              key={type}
              onClick={() => setFilterType(type)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-all ${
                filterType === type
                  ? 'bg-white text-blue-700 font-bold border border-slate-200 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {type === 'ALL' ? 'All Projects' : type === '2D_DRAWING' ? '2D Air Drawings' : '3D Scenes'}
            </button>
          ))}
        </div>
      </div>

      {/* Projects Grid */}
      <div className="flex-1 overflow-y-auto">
        {filteredProjects.length === 0 ? (
          <div className="h-64 flex flex-col items-center justify-center text-center glass-panel rounded-2xl border border-sky-200 p-6 shadow-sm">
            <Sparkles className="w-10 h-10 text-blue-400 mb-3" />
            <h3 className="font-tech text-base font-semibold text-slate-700">No Projects Found</h3>
            <p className="text-xs font-mono text-slate-500 mt-1 max-w-sm">
              Use the 2D Air Drawing or 3D Modelling Studio to create your first design and click "Save Project".
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-4">
            {filteredProjects.map((proj) => {
              const is2D = proj.type === '2D_DRAWING';

              return (
                <div
                  key={proj.id}
                  className="glass-panel-interactive rounded-2xl overflow-hidden border border-sky-200 flex flex-col group shadow-sm bg-white"
                >
                  {/* Thumbnail / 3D Icon Preview */}
                  <div className="h-44 bg-slate-50 relative flex items-center justify-center overflow-hidden border-b border-sky-100">
                    {is2D && proj.thumbnail ? (
                      <img
                        src={proj.thumbnail}
                        alt={proj.name}
                        className="w-full h-full object-contain p-2 group-hover:scale-105 transition-transform duration-300"
                      />
                    ) : (
                      <div className="flex flex-col items-center justify-center gap-2 text-blue-600">
                        <Box className="w-14 h-14 opacity-75 group-hover:scale-110 group-hover:text-blue-700 transition-all duration-300" />
                        <span className="text-xs font-mono text-slate-500">3D Holographic Geometry</span>
                      </div>
                    )}

                    <div className="absolute top-2 left-2">
                      <span className="holo-badge text-[10px]">
                        {is2D ? '2D AIR DRAWING' : '3D MODEL'}
                      </span>
                    </div>
                  </div>

                  {/* Project Info */}
                  <div className="p-4 flex flex-col gap-2 flex-1 justify-between">
                    <div>
                      <h4 className="font-tech font-bold text-sm text-slate-900 truncate">
                        {proj.name}
                      </h4>
                      <div className="flex items-center gap-1.5 text-[11px] font-mono text-slate-500 mt-1">
                        <Calendar className="w-3 h-3 text-blue-600" />
                        <span>{new Date(proj.updatedAt).toLocaleDateString()}</span>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                      <button
                        onClick={() => onOpenProject(proj)}
                        className="flex items-center gap-1 text-xs font-mono text-blue-700 font-semibold hover:text-blue-800 transition-colors"
                      >
                        <ExternalLink className="w-3.5 h-3.5" />
                        <span>Open Studio</span>
                      </button>

                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => handleDownloadItem(proj)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-blue-700"
                          title="Download Asset"
                        >
                          <Download className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => onDeleteProject(proj.id)}
                          className="p-1.5 rounded-lg bg-slate-100 hover:bg-rose-100 text-slate-500 hover:text-rose-600"
                          title="Delete Project"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
