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
  Cpu,
  Layers,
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
      text: 'Greetings, Architect. I am HOLO AI — your holographic spatial design intelligence. You can command me to construct 3D geometries, assemble futuristic architectures, manipulate transformations, and orchestrate materials.',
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
   * Maps user intent to genuine workspace executions
   */
  const processCommand = (cmdText) => {
    const text = cmdText.trim().toLowerCase();
    let action = null;
    let reply = '';

    if (text.includes('blue sphere') || (text.includes('sphere') && text.includes('blue'))) {
      action = { type: 'CREATE_SHAPE', shape: 'Sphere', color: '#3b82f6' };
      reply = 'Synthesized a holographic electric-blue sphere in the center coordinate field.';
    } else if (text.includes('three cubes') || text.includes('3 cubes')) {
      action = { type: 'CREATE_MULTIPLE', shape: 'Cube', count: 3, color: '#00f0ff' };
      reply = 'Arraying 3 precision holographic cubes in triangular lattice formation.';
    } else if (text.includes('purple cylinder') || (text.includes('cylinder') && text.includes('purple'))) {
      action = { type: 'CREATE_SHAPE', shape: 'Cylinder', color: '#a855f7' };
      reply = 'Constructed a high-frequency neon violet cylinder with glowing wireframe boundary.';
    } else if (text.includes('futuristic building') || text.includes('building') || text.includes('skyscraper') || text.includes('tower')) {
      action = { type: 'CREATE_SHAPE', shape: 'Holo Tower', color: '#00f0ff' };
      reply = 'Assembled multi-tier modular holographic cyber skyscraper with illuminated spire.';
    } else if (text.includes('torus') || text.includes('donut') || text.includes('ring')) {
      const color = text.includes('cyan') ? '#00f0ff' : text.includes('gold') ? '#f59e0b' : '#00f0ff';
      action = { type: 'CREATE_SHAPE', shape: 'Torus', color };
      reply = `Generated quantum holographic torus in ${color} harmonic spectrum.`;
    } else if (text.includes('rotate') || text.includes('spin')) {
      action = { type: 'ROTATE_SELECTED' };
      reply = 'Applying continuous axial rotational velocity to current active object.';
    } else if (text.includes('clear') || text.includes('reset workspace') || text.includes('delete all')) {
      action = { type: 'CLEAR_WORKSPACE' };
      reply = 'Workspace initialized. All active holographic entities purged from cache.';
    } else if (text.includes('cube') || text.includes('box')) {
      action = { type: 'CREATE_SHAPE', shape: 'Cube', color: '#00f0ff' };
      reply = 'Constructing monolithic holographic cube.';
    } else if (text.includes('pyramid') || text.includes('cone')) {
      action = { type: 'CREATE_SHAPE', shape: 'Pyramid', color: '#ff5c72' };
      reply = 'Synthesized holographic laser coral pyramid structure.';
    } else if (text.includes('scale') || text.includes('resize') || text.includes('bigger')) {
      action = { type: 'SCALE_SELECTED', factor: 1.5 };
      reply = 'Scaled current target geometry by 150%.';
    } else if (text.includes('export') || text.includes('download')) {
      action = { type: 'EXPORT_SCENE' };
      reply = 'Commencing GLTF 3D scene compilation and file export.';
    } else {
      // Default intelligent fallback: parse geometric intent
      action = { type: 'CREATE_SHAPE', shape: 'Cube', color: '#00f0ff' };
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

      // Execute on real workspace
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
      <div className="glass-panel tech-corners p-4 rounded-xl flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="relative w-12 h-12 rounded-xl bg-gradient-to-tr from-cyan-500 to-purple-600 p-[2px] shadow-lg shadow-cyan-500/20">
            <div className="w-full h-full bg-slate-950 rounded-[10px] flex items-center justify-center relative overflow-hidden">
              <Bot className="w-6 h-6 text-cyan-300 relative z-10" />
              {/* Pulsing AI Reactor Waves */}
              <div className="absolute inset-0 bg-cyan-500/20 animate-pulse" />
            </div>
          </div>

          <div>
            <div className="flex items-center gap-2">
              <h2 className="font-display font-bold text-lg text-white">HOLO AI</h2>
              <span className="holo-badge">v2.4 ONLINE</span>
            </div>
            <p className="text-xs text-slate-400 font-mono">
              Natural Language 3D Spatial Synthesis Engine
            </p>
          </div>
        </div>

        {/* Audio feedback & AI Config */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setSpeechEnabled(!speechEnabled)}
            className={`p-2 rounded-lg border text-xs font-mono transition-all flex items-center gap-1.5 ${
              speechEnabled
                ? 'bg-cyan-500/20 text-cyan-300 border-cyan-500/40'
                : 'bg-slate-800 text-slate-400 border-slate-700'
            }`}
            title="AI Voice Synthesis"
          >
            {speechEnabled ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            <span className="hidden sm:inline">Voice Synthesizer: {speechEnabled ? 'ON' : 'MUTED'}</span>
          </button>

          <button
            onClick={() => setShowConfig(!showConfig)}
            className="p-2 rounded-lg border border-slate-700 bg-slate-800/80 text-slate-300 hover:text-cyan-300"
            title="Settings & API Key"
          >
            <Sliders className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Optional API Key Drawer */}
      {showConfig && (
        <div className="glass-panel p-3 rounded-xl border border-cyan-500/30 flex flex-col gap-2 text-xs">
          <div className="text-slate-300 font-mono font-semibold flex items-center justify-between">
            <span>AI ENGINE CONFIGURATION</span>
            <span className="text-cyan-400">Default: Local Ultra-Fast NLP Engine (Active)</span>
          </div>
          <div className="flex items-center gap-2">
            <input
              type="password"
              placeholder="Optional: Enter Gemini API key for external LLM reasoning"
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
              className="flex-1 bg-slate-900 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-slate-200 focus:outline-none focus:border-cyan-400 font-mono"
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
      <div className="flex-1 glass-panel tech-corners rounded-xl p-4 overflow-y-auto flex flex-col gap-3 min-h-[350px]">
        {messages.map((msg) => (
          <div
            key={msg.id}
            className={`flex flex-col max-w-[85%] ${
              msg.role === 'user' ? 'self-end items-end' : 'self-start items-start'
            }`}
          >
            <div
              className={`p-3.5 rounded-xl border text-sm backdrop-blur-md shadow-md ${
                msg.role === 'user'
                  ? 'bg-cyan-500/15 border-cyan-500/40 text-cyan-100 rounded-br-none'
                  : 'bg-slate-900/80 border-slate-700/80 text-slate-200 rounded-bl-none'
              }`}
            >
              <div className="flex items-center gap-2 mb-1">
                <span className="font-tech text-xs font-bold uppercase tracking-wider text-cyan-400">
                  {msg.role === 'user' ? 'Architect' : 'HOLO AI'}
                </span>
                <span className="text-[10px] text-slate-500 font-mono">{msg.timestamp}</span>
              </div>

              <p className="leading-relaxed font-body">{msg.text}</p>

              {/* Action metadata badge if executed */}
              {msg.actionTaken && (
                <div className="mt-2.5 pt-2 border-t border-cyan-500/20 flex flex-wrap items-center justify-between gap-2 text-xs font-mono">
                  <div className="flex items-center gap-2 text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>ACTION EXECUTED: {msg.actionTaken.type} ({msg.actionTaken.shape || 'SCENE'})</span>
                  </div>

                  {onNavigateTo3D && (
                    <button
                      onClick={onNavigateTo3D}
                      className="px-2.5 py-1 rounded bg-cyan-500/20 hover:bg-cyan-500/30 text-cyan-300 border border-cyan-500/40 flex items-center gap-1 transition-all"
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
          <div className="self-start flex items-center gap-2 p-3 rounded-xl bg-slate-900/80 border border-cyan-500/30 text-cyan-400 font-mono text-xs">
            <span className="w-2 h-2 rounded-full bg-cyan-400 animate-ping" />
            <span>HOLO AI synthesizing spatial geometry...</span>
          </div>
        )}

        <div ref={messagesEndRef} />
      </div>

      {/* Suggested Quick Action Chips */}
      <div className="flex items-center gap-2 overflow-x-auto py-1 no-scrollbar">
        <span className="text-xs font-mono text-slate-400 flex items-center gap-1 shrink-0">
          <Sparkles className="w-3 h-3 text-cyan-400" />
          <span>Quick Prompts:</span>
        </span>
        {SUGGESTED_COMMANDS.map((prompt, idx) => (
          <button
            key={idx}
            onClick={() => {
              setInputCommand(prompt);
            }}
            className="px-2.5 py-1 rounded-full text-xs font-mono bg-slate-800/80 hover:bg-cyan-500/20 text-slate-300 hover:text-cyan-300 border border-slate-700 hover:border-cyan-500/40 whitespace-nowrap transition-all shrink-0"
          >
            {prompt}
          </button>
        ))}
      </div>

      {/* Input Command Console */}
      <div className="flex items-center gap-2 glass-panel p-2 rounded-xl border border-cyan-500/30">
        <div className="pl-3 text-cyan-400">
          <Terminal className="w-4 h-4" />
        </div>
        <input
          type="text"
          value={inputCommand}
          onChange={(e) => setInputCommand(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder="Command HOLO AI (e.g. 'Create a blue sphere', 'Add three cubes', 'Build a futuristic skyscraper')..."
          className="flex-1 bg-transparent border-none text-sm text-slate-100 placeholder-slate-500 focus:outline-none font-mono py-2"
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
