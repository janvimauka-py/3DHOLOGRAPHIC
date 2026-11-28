import React, { useState, useEffect, useRef } from 'react';
import TopBar from './components/TopBar';
import Sidebar from './components/Sidebar';
import HomeHero from './components/HomeHero';
import AirDrawingStudio from './components/AirDrawingStudio';
import ThreeModellingStudio from './components/ThreeModellingStudio';
import HoloAIAssistant from './components/HoloAIAssistant';
import ProjectManager from './components/ProjectManager';
import GestureGuide from './components/GestureGuide';
import handTracker from './services/handTracking';

// Default initial projects for gallery
const INITIAL_PROJECTS = [
  {
    id: 'sample-3d-scene',
    type: '3D_SCENE',
    name: 'Cyber City Spire Matrix',
    thumbnail: null,
    updatedAt: new Date(Date.now() - 3600000 * 24).toISOString(),
    details: {
      objectCount: 4,
      objects: []
    }
  },
  {
    id: 'sample-2d-drawing',
    type: '2D_DRAWING',
    name: 'Quantum Circuit Air Sketch',
    thumbnail: 'data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" width="300" height="200" viewBox="0 0 300 200"><rect width="300" height="200" fill="%23050c1f"/><path d="M50 100 Q150 20 250 100 T50 100" stroke="%2300f0ff" stroke-width="4" fill="none"/><circle cx="150" cy="100" r="30" stroke="%23a855f7" stroke-width="3" fill="none"/></svg>',
    updatedAt: new Date(Date.now() - 3600000 * 48).toISOString(),
    details: {
      brushColor: '#00f0ff',
      brushSize: 8,
      strokesCount: 12
    }
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('home');
  const [projectName, setProjectName] = useState('Holographic Studio Project 01');
  const [projects, setProjects] = useState(() => {
    try {
      const saved = localStorage.getItem('holo_projects');
      return saved ? JSON.parse(saved) : INITIAL_PROJECTS;
    } catch (e) {
      return INITIAL_PROJECTS;
    }
  });

  // Save projects to LocalStorage
  useEffect(() => {
    try {
      localStorage.setItem('holo_projects', JSON.stringify(projects));
    } catch (e) {
      console.warn('LocalStorage save failed:', e);
    }
  }, [projects]);

  const handleSaveProject = (newProject) => {
    setProjects(prev => [newProject, ...prev]);
    alert(`Project "${newProject.name}" saved to My Projects gallery!`);
  };

  const handleDeleteProject = (id) => {
    if (window.confirm('Delete this project from your gallery?')) {
      setProjects(prev => prev.filter(p => p.id !== id));
    }
  };

  const handleOpenProject = (proj) => {
    setProjectName(proj.name);
    if (proj.type === '2D_DRAWING') {
      setActiveTab('air_drawing');
    } else {
      setActiveTab('3d_modelling');
    }
  };

  // HOLO AI execution handler: can trigger 3D updates
  const [pendingAICommand, setPendingAICommand] = useState(null);

  const handleAICommand = (action) => {
    console.log('HOLO AI Executed Action:', action);
    setPendingAICommand(action);
  };

  const handleClearPendingAICommand = () => {
    setPendingAICommand(null);
  };

  return (
    <div className="flex flex-col h-screen w-screen overflow-hidden bg-slate-50/60 text-slate-900 select-none">
      {/* Top Header Bar */}
      <TopBar
        projectName={projectName}
        onProjectNameChange={setProjectName}
        activeTab={activeTab}
      />

      {/* Main Body with Sidebar + Active Viewport */}
      <div className="flex flex-1 overflow-hidden relative">
        <Sidebar
          activeTab={activeTab}
          onSelectTab={setActiveTab}
        />

        <main className="flex-1 overflow-hidden relative flex flex-col">
          {activeTab === 'home' && (
            <HomeHero
              onStartCreating={() => setActiveTab('air_drawing')}
              onExplore3D={() => setActiveTab('3d_modelling')}
              onTryAI={() => setActiveTab('holo_ai')}
            />
          )}

          {activeTab === 'air_drawing' && (
            <AirDrawingStudio onSaveProject={handleSaveProject} />
          )}

          {activeTab === '3d_modelling' && (
            <ThreeModellingStudio
              onSaveProject={handleSaveProject}
              pendingAICommand={pendingAICommand}
              onClearPendingAICommand={handleClearPendingAICommand}
            />
          )}

          {activeTab === 'holo_ai' && (
            <HoloAIAssistant
              onExecuteCommand={handleAICommand}
              onNavigateTo3D={() => setActiveTab('3d_modelling')}
            />
          )}

          {activeTab === 'projects' && (
            <ProjectManager
              projects={projects}
              onOpenProject={handleOpenProject}
              onDeleteProject={handleDeleteProject}
            />
          )}

          {activeTab === 'gesture_guide' && (
            <GestureGuide onStartCreating={() => setActiveTab('air_drawing')} />
          )}
        </main>
      </div>
    </div>
  );
}
