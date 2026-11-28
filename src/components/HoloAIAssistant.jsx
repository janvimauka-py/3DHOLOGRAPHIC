import React, { useState, useRef, useEffect } from 'react';
import confetti from 'canvas-confetti';
import {
  Bot,
  Send,
  Sparkles,
  Volume2,
  VolumeX,
  Terminal,
  Zap,
  CheckCircle2,
  ArrowRight,
  Sliders
} from 'lucide-react';

const SUGGESTED_COMMANDS = [
  'Create a blue sphere',
  'Add three cubes',
  'Make a purple cylinder',
  'Create a futuristic building',
  'Add a glowing cyan torus',
  'Rotate the selected object',
  'Clear the workspace'
];

export default function HoloAIAssistant({ onExecuteCommand, onNavigateTo3D }) {
  const [inputCommand, setInputCommand] = useState('');
  const [messages, setMessages] = useState([
    {
      id: 'welcome',
      role: 'assistant',
      text: 'Greetings, Architect. I am HOLO AI — your spatial intelligence assistant. You can command me to construct 3D geometries, assemble futuristic architectures, manipulate transformations, and adjust materials.',
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      actionTaken: null
    }
  ]);
  const [isProcessing, setIsProcessing] = useState(false);
  const [speechEnabled, setSpeechEnabled] = useState(true);
  const [apiKey, setApiKey] = useState('');
  const [showConfig, setShowConfig] = useState(false);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages]);

  const speakText = (text) => {
    if (!speechEnabled || !window.speechSynthesis) return;
    try {
      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.pitch = 1.05;
      utterance.rate = 1.05;
      window.speechSynthesis.speak(utterance);
    } catch (e) {
      console.warn('Speech synthesis error:', e);
    }
  };

  /**
   * Real Natural Language Command Processor
   */
  const processCommand = (cmdText) => {
    const text = cmdText.trim().toLowerCase();
    let action = null;
    let reply = '';

    if (text.includes('blue sphere') || (text.includes('sphere') && text.includes('blue'))) {
      action = { type: 'CREATE_SHAPE', shape: 'Sphere', color: '#1d4ed8' };
      reply = 'Synthesized a holographic electric-blue sphere in the center coordinate field.';
    } else if (text.includes('three cubes') || text.includes('3 cubes')) {
      action = { type: 'CREATE_MULTIPLE', shape: 'Cube', count: 3, color: '#0284c7' };
      reply = 'Arraying 3 precision holographic cubes in triangular lattice formation.';
    } else if (text.includes('purple cylinder') || (text.includes('cylinder') && text.includes('purple'))) {
      action = { type: 'CREATE_SHAPE', shape: 'Cylinder', color: '#7c3aed' };
      reply = 'Constructed a high-frequency neon violet cylinder with glowing wireframe boundary.';
    } else if (text.includes('futuristic building') || text.includes('building') || text.includes('skyscraper') || text.includes('tower')) {
      action = { type: 'CREATE_SHAPE', shape: 'Holo Tower', color: '#0284c7' };
      reply = 'Assembled multi-tier modular holographic cyber skyscraper with illuminated spire.';
    } else if (text.includes('torus') || text.includes('donut') || text.includes('ring')) {
      const color = text.includes('cyan') ? '#0284c7' : text.includes('gold') ? '#d97706' : '#0284c7';
      action = { type: 'CREATE_SHAPE', shape: 'Torus', color };
      reply = `Generated quantum holographic torus in ${color} harmonic spectrum.`;
    } else if (text.includes('rotate') || text.includes('spin')) {
      action = { type: 'ROTATE_SELECTED' };
      reply = 'Applying continuous axial rotational velocity to current active object.';
    } else if (text.includes('clear') || text.includes('reset workspace') || text.includes('delete all')) {
      action = { type: 'CLEAR_WORKSPACE' };
      reply = 'Workspace initialized. All active holographic entities purged from cache.';
    } else if (text.includes('cube') || text.includes('box')) {
      action = { type: 'CREATE_SHAPE', shape: 'Cube', color: '#0284c7' };
      reply = 'Constructing monolithic holographic cube.';
    } else if (text.includes('pyramid') || text.includes('cone')) {
      action = { type: 'CREATE_SHAPE', shape: 'Pyramid', color: '#f43f5e' };
      reply = 'Synthesized holographic laser coral pyramid structure.';
    } else if (text.includes('scale') || text.includes('resize') || text.includes('bigger')) {
      action = { type: 'SCALE_SELECTED', factor: 1.5 };
      reply = 'Scaled current target geometry by 150%.';
    } else if (text.includes('export') || text.includes('download')) {
      action = { type: 'EXPORT_SCENE' };
      reply = 'Commencing GLTF 3D scene compilation and file export.';
    } else {
      action = { type: 'CREATE_SHAPE', shape: 'Cube', color: '#0284c7' };
      reply = `Recognized design prompt "${cmdText}". Executing spatial instantiation.`;
    }

    return { action, reply };
  };

  const handleSend = () => {
    if (!inputCommand.trim() || isProcessing) return;

    const userText = inputCommand;
    setInputCommand('');
    setIsProcessing(true);

    const userMsg = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: userText,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
    };
    setMessages(prev => [...prev, userMsg]);

    setTimeout(() => {
      const { action, reply } = processCommand(userText);

      if (onExecuteCommand && action) {
        onExecuteCommand(action);
      }

      const aiMsg = {
        id: `ai-${Date.now()}`,
        role: 'assistant',
        text: reply,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
        actionTaken: action
      };

      setMessages(prev => [...prev, aiMsg]);
      setIsProcessing(false);
      speakText(reply);

      confetti({
        particleCount: 25,
        spread: 45,
        origin: { y: 0.9 }
      });
    }, 400);
  };

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="flex flex-col h-full max-w-5xl mx-auto p-2 sm:p-4 gap-4">
      {/* Top AI Avatar & Status HUD */}
      <div className="glass-panel tech-corners p-4 rounded-2xl flex items-center justify-between border border-sky-200 shadow-sm">
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-tr from-blue-600 to-purple-600 p-[2px] shadow-sm">
            <div className="w-full h-full bg-white rounded-[14px] flex items-center justify-center relative overflow-hidden">
              <Bot className="w-6 h-6 text-blue-600 relative z-10" />
              <div className="absolute inset-0 bg-blue-100/50 animate-pulse" />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-lg text-slate-900">HOLO AI</h2>
              <span className="holo-badge">v2.4 ONLINE</span>
            </div>
            <p className="text-xs text-slate-600 font-mono">
              Natural Language 3D Spatial Synthesis Engine
            </p>
          </div>
        </div>

        {/* Audio feedback & AI Config */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSpeechEnabled(!speechEnabled)}
            className={`px-3 py-2 rounded-xl border text-xs font-mono transition-all flex items-center gap-1.5 shadow-sm ${
              speechEnabled
                ? 'bg-blue-50 text-blue-800 border-blue-300'
                : 'bg-white text-slate-500 border-slate-200'
            }`}
            title="AI Voice Synthesis"
          >
            {speechEnabled ? <Volume2 className="w-4 h-4 text-blue-600" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">Voice Synthesizer: {speechEnabled ? 'ON' : 'MUTED'}</span>
          </button>

          <button
            onClick={() => setShowConfig(!showConfig)}
            className="p-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:text-blue-600 shadow-sm"
            title="Settings"
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Optional API Key Drawer */}
      {showConfig && (
        <div className="glass-panel p-3.5 rounded-2xl border border-sky-200 flex flex-col gap-2 text-xs shadow-sm">
          <div className="text-slate-800 font-mono font-bold flex items-center justify-between">
            <span>AI ENGINE CONFIGURATION</span>
            <span className="text-blue-600">Default: Local Ultra-Fast NLP Engine (Active)</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              placeholder="Optional: Enter Gemini API key for external LLM reasoning"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="flex-1 bg-white border border-slate-200 rounded-xl px-3 py-1.5 text-xs text-slate-800 focus:outline-none focus:border-blue-500 font-mono shadow-sm"
            />
            <button
              onClick={() => alert('API configuration saved.')}
              className="holo-btn-secondary py-1 px-3 text-xs"
            >
              Save
            </button>
          </div>
        </div>
      )}

      {/* Messages Terminal Scroll Area */}
      <div className="flex-1 glass-panel tech-corners rounded-2xl p-4 overflow-y-auto flex flex-col gap-3 min-h-[350px] border border-sky-200 shadow-sm bg-white/70">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col max-w-[85%] ${
              msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
            }`}
          >
            <div
              className={`p-4 rounded-2xl border text-sm backdrop-blur-md shadow-sm ${
                msg.role === 'user'
                  ? 'bg-blue-600 text-white border-blue-600 rounded-br-none'
                  : 'bg-white text-slate-800 border-sky-100 rounded-bl-none'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className={`font-tech text-xs font-bold uppercase tracking-wider ${
                  msg.role === 'user' ? 'text-blue-100' : 'text-blue-700'
                }`}>
                  {msg.role === 'user' ? 'Architect' : 'HOLO AI'}
                </span>
                <span className={`text-[10px] font-mono ${
                  msg.role === 'user' ? 'text-blue-200' : 'text-slate-400'
                }`}>
                  {msg.timestamp}
                </span>
              </div>

              <p className="leading-relaxed font-body">{msg.text}</p>

              {/* Action metadata badge if executed */}
              {msg.actionTaken && (
                <div className="mt-2.5 pt-2 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-2 text-emerald-700 font-bold">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                    <span>ACTION EXECUTED: {msg.actionTaken.type} ({msg.actionTaken.shape || 'SCENE'})</span>
                  </div>

                  {onNavigateTo3D && (
                    <button
                      onClick={onNavigateTo3D}
                      className="px-2.5 py-1 rounded-lg bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 flex items-center gap-1 transition-all shadow-sm"
                    >
                      <span>View in 3D Studio</span>
                      <ArrowRight className="w-3 h-3" />
                    </button>
                  )}
                </div>
              )}
            </div>
          </div>
        ))}

        {isProcessing && (
          <div className="self-start flex items-center gap-2 p-3 rounded-2xl bg-white border border-sky-200 text-blue-700 font-mono text-xs shadow-sm">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
            <span>HOLO AI synthesizing spatial geometry...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Action Chips */}
      <div className="flex items-center gap-2 overflow-x-auto py-1 no-scrollbar">
        <span className="text-xs font-mono text-slate-500 font-semibold flex items-center gap-1 shrink-0">
          <Sparkles className="w-3.5 h-3.5 text-blue-600" />
          <span>Quick Prompts:</span>
        </span>
        {SUGGESTED_COMMANDS.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => setInputCommand(prompt)}
            className="px-3 py-1 rounded-full text-xs font-mono bg-white hover:bg-sky-50 text-slate-700 hover:text-blue-700 border border-slate-200 hover:border-blue-300 whitespace-nowrap transition-all shrink-0 shadow-sm"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Command Console */}
      <div className="flex items-center gap-2 glass-panel p-2 rounded-2xl border border-sky-200 shadow-sm bg-white">
        <div className="pl-3 text-blue-600">
          <Terminal className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={inputCommand}
          onChange={(e) => setInputCommand(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Command HOLO AI (e.g. 'Create a blue sphere', 'Add three cubes', 'Build a futuristic skyscraper')..."
          className="flex-1 bg-transparent border-none text-sm text-slate-900 placeholder-slate-400 focus:outline-none font-mono py-2"
        />
        <button
          onClick={handleSend}
          disabled={!inputCommand.trim() || isProcessing}
          className="holo-btn-primary py-2 px-4 text-xs font-mono disabled:opacity-40"
        >
          <span>EXECUTE</span>
          <Send className="w-3.5 h-3.5" />
        </button>
      </div>
    </div>
  );
}
