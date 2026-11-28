import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import handTracker from '../services/handTracking';
import { GESTURES, GESTURE_INFO } from '../services/gestureEngine';
import HolographicHandCanvas from './HolographicHandCanvas';
import confetti from 'canvas-confetti';
import {
  Box,
  Circle,
  Cylinder,
  Pyramid,
  RotateCw,
  Maximize2,
  Trash2,
  Copy,
  Sparkles,
  Download,
  Save,
  Sun,
  Eye,
  Layers,
  ZoomIn,
  ZoomOut,
  RefreshCw,
  Move
} from 'lucide-react';

const SHAPE_TYPES = {
  CUBE: 'Cube',
  SPHERE: 'Sphere',
  CYLINDER: 'Cylinder',
  CONE: 'Cone',
  TORUS: 'Torus',
  DODECAHEDRON: 'Dodecahedron',
  PYRAMID: 'Pyramid',
  TOWER: 'Holo Tower'
};

const COLOR_PALETTE = [
  { name: 'Holo Cyan', hex: 0x00f0ff, css: '#00f0ff' },
  { name: 'Electric Blue', hex: 0x3b82f6, css: '#3b82f6' },
  { name: 'Neon Violet', hex: 0xa855f7, css: '#a855f7' },
  { name: 'Laser Coral', hex: 0xff5c72, css: '#ff5c72' },
  { name: 'Cyber Lime', hex: 0x10b981, css: '#10b981' },
  { name: 'Solar Amber', hex: 0xf59e0b, css: '#f59e0b' },
  { name: 'Ghost White', hex: 0xf8fafc, css: '#f8fafc' }
];

export default function ThreeModellingStudio({
  onSaveProject,
  pendingAICommand = null,
  onClearPendingAICommand = null
}) {
  const mountRef = useRef(null);
  const sceneRef = useRef(null);
  const cameraRef = useRef(null);
  const rendererRef = useRef(null);
  const objectsGroupRef = useRef(null);
  const selectionBoxRef = useRef(null);

  // Studio state
  const [objects, setObjects] = useState([]);
  const [selectedId, setSelectedId] = useState(null);
  const [wireframeMode, setWireframeMode] = useState(false);
  const [currentColor, setCurrentColor] = useState(COLOR_PALETTE[0].css);
  const [activeGesture, setActiveGesture] = useState(GESTURES.NONE);
  const [showSideTracker, setShowSideTracker] = useState(true);
  const [lightingPreset, setLightingPreset] = useState('cyberpunk');

  // Gesture interaction memory
  const prevHandPosRef = useRef(null);
  const selectedObjectRef = useRef(null);
  const raycasterRef = useRef(new THREE.Raycaster());
  const mouseRef = useRef(new THREE.Vector2());

  // Initialize Three.js scene
  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // Scene
    const scene = new THREE.Scene();
    sceneRef.current = scene;
    scene.background = new THREE.Color(0xf1f7fe);
    scene.fog = new THREE.FogExp2(0xf1f7fe, 0.025);

    // Camera
    const camera = new THREE.PerspectiveCamera(
      45,
      mount.clientWidth / mount.clientHeight,
      0.1,
      1000
    );
    camera.position.set(0, 5, 12);
    camera.lookAt(0, 1, 0);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    rendererRef.current = renderer;
    mount.appendChild(renderer.domElement);

    // Objects Group
    const objectsGroup = new THREE.Group();
    scene.add(objectsGroup);
    objectsGroupRef.current = objectsGroup;

    // Holographic Cyber Floor Grid
    const gridHelper = new THREE.GridHelper(30, 30, 0x0284c7, 0xbae6fd);
    gridHelper.position.y = -0.01;
    scene.add(gridHelper);

    // Subtle floor plane to catch soft reflections
    const floorGeo = new THREE.PlaneGeometry(40, 40);
    const floorMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.15,
      metalness: 0.2
    });
    const floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.receiveShadow = true;
    scene.add(floorMesh);

    // Lighting
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.1);
    scene.add(ambientLight);

    const dirLight = new THREE.DirectionalLight(0x0284c7, 1.6);
    dirLight.position.set(5, 12, 8);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const violetPointLight = new THREE.PointLight(0x7c3aed, 1.8, 25);
    violetPointLight.position.set(-6, 5, -4);
    scene.add(violetPointLight);
    scene.add(violetPointLight);

    // Floating Dust Particles
    const particlesGeo = new THREE.BufferGeometry();
    const particleCount = 200;
    const positions = new Float32Array(particleCount * 3);
    for (let i = 0; i < particleCount * 3; i += 3) {
      positions[i] = (Math.random() - 0.5) * 20;
      positions[i + 1] = Math.random() * 8;
      positions[i + 2] = (Math.random() - 0.5) * 20;
    }
    particlesGeo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const particlesMat = new THREE.PointsMaterial({
      color: 0x00f0ff,
      size: 0.08,
      transparent: true,
      opacity: 0.5
    });
    const particleSystem = new THREE.Points(particlesGeo, particlesMat);
    scene.add(particleSystem);

    // Add initial default showcase holographic object
    createInitialObject(objectsGroup);

    // Animation Loop
    let animationFrameId;
    const clock = new THREE.Clock();

    const animate = () => {
      animationFrameId = requestAnimationFrame(animate);
      const elapsedTime = clock.getElapsedTime();

      // Slow particle drift
      particleSystem.rotation.y = elapsedTime * 0.02;

      // Pulse floating wireframe glow on selected object
      if (selectedObjectRef.current) {
        const wireframeChild = selectedObjectRef.current.children.find(
          c => c.isLineSegments
        );
        if (wireframeChild) {
          wireframeChild.material.opacity = 0.5 + Math.sin(elapsedTime * 4) * 0.3;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    // Window resize handler
    const handleResize = () => {
      if (!mount) return;
      camera.aspect = mount.clientWidth / mount.clientHeight;
      camera.updateProjectionMatrix();
      renderer.setSize(mount.clientWidth, mount.clientHeight);
    };
    window.addEventListener('resize', handleResize);

    return () => {
      cancelAnimationFrame(animationFrameId);
      window.removeEventListener('resize', handleResize);
      if (renderer.domElement && mount.contains(renderer.domElement)) {
        mount.removeChild(renderer.domElement);
      }
      renderer.dispose();
    };
  }, []);

  // Helper to create initial object
  const createInitialObject = (group) => {
    const geo = new THREE.TorusGeometry(1.4, 0.45, 24, 64);
    const mesh = createHoloMesh(geo, 0x00f0ff, 'Holo Torus (Main)');
    mesh.position.set(0, 2.2, 0);
    group.add(mesh);
    setObjects([{ id: mesh.uuid, name: mesh.name, type: SHAPE_TYPES.TORUS, color: '#00f0ff' }]);
    selectObject(mesh.uuid);
  };

  // Create holographic material with wireframe edge glow
  const createHoloMesh = (geometry, hexColor, name) => {
    const material = new THREE.MeshStandardMaterial({
      color: hexColor,
      metalness: 0.3,
      roughness: 0.1,
      transparent: true,
      opacity: 0.85,
      emissive: hexColor,
      emissiveIntensity: 0.25
    });

    const mesh = new THREE.Mesh(geometry, material);
    mesh.castShadow = true;
    mesh.name = name;

    // Glowing wireframe shell
    const wireframeGeo = new THREE.WireframeGeometry(geometry);
    const wireframeMat = new THREE.LineBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.6,
      linewidth: 1.5
    });
    const wireframe = new THREE.LineSegments(wireframeGeo, wireframeMat);
    mesh.add(wireframe);

    return mesh;
  };

  // Process incoming commands from HOLO AI
  useEffect(() => {
    if (!pendingAICommand || !objectsGroupRef.current) return;

    if (pendingAICommand.type === 'CREATE_SHAPE') {
      if (pendingAICommand.color) setCurrentColor(pendingAICommand.color);
      handleAddShape(pendingAICommand.shape || SHAPE_TYPES.CUBE);
    } else if (pendingAICommand.type === 'CREATE_MULTIPLE') {
      const count = pendingAICommand.count || 3;
      for (let i = 0; i < count; i++) {
        handleAddShape(pendingAICommand.shape || SHAPE_TYPES.CUBE);
      }
    } else if (pendingAICommand.type === 'CLEAR_WORKSPACE') {
      if (objectsGroupRef.current) {
        while (objectsGroupRef.current.children.length > 0) {
          objectsGroupRef.current.remove(objectsGroupRef.current.children[0]);
        }
        setObjects([]);
        setSelectedId(null);
        selectedObjectRef.current = null;
      }
    } else if (pendingAICommand.type === 'ROTATE_SELECTED') {
      if (selectedObjectRef.current) {
        selectedObjectRef.current.rotation.y += Math.PI / 4;
      }
    } else if (pendingAICommand.type === 'SCALE_SELECTED') {
      if (selectedObjectRef.current) {
        const factor = pendingAICommand.factor || 1.5;
        selectedObjectRef.current.scale.multiplyScalar(factor);
      }
    } else if (pendingAICommand.type === 'EXPORT_SCENE') {
      handleExportGLTF();
    }

    if (onClearPendingAICommand) {
      onClearPendingAICommand();
    }
  }, [pendingAICommand]);

  // Keep selectedObjectRef in sync
  const selectObject = (id) => {
    setSelectedId(id);
    if (!objectsGroupRef.current) return;
    const found = objectsGroupRef.current.children.find(o => o.uuid === id);
    selectedObjectRef.current = found || null;
  };

  // Add 3D Primitive to scene
  const handleAddShape = (type) => {
    if (!objectsGroupRef.current) return;

    let geo;
    let name = `${type} #${objects.length + 1}`;
    const hexColor = parseInt(currentColor.replace('#', '0x'), 16);

    switch (type) {
      case SHAPE_TYPES.CUBE:
        geo = new THREE.BoxGeometry(1.8, 1.8, 1.8);
        break;
      case SHAPE_TYPES.SPHERE:
        geo = new THREE.SphereGeometry(1.2, 32, 32);
        break;
      case SHAPE_TYPES.CYLINDER:
        geo = new THREE.CylinderGeometry(1, 1, 2.2, 32);
        break;
      case SHAPE_TYPES.CONE:
        geo = new THREE.ConeGeometry(1.2, 2.4, 32);
        break;
      case SHAPE_TYPES.TORUS:
        geo = new THREE.TorusGeometry(1.2, 0.4, 24, 48);
        break;
      case SHAPE_TYPES.DODECAHEDRON:
        geo = new THREE.DodecahedronGeometry(1.3);
        break;
      case SHAPE_TYPES.PYRAMID:
        geo = new THREE.ConeGeometry(1.4, 2.2, 4);
        break;
      case SHAPE_TYPES.TOWER: {
        // Build multi-tier futuristic modular cyber tower
        const towerGroup = new THREE.Group();
        towerGroup.name = 'Cyber Tower';

        const base = createHoloMesh(new THREE.BoxGeometry(2, 2, 2), hexColor, 'Base');
        base.position.y = 1;
        towerGroup.add(base);

        const mid = createHoloMesh(new THREE.BoxGeometry(1.4, 2.4, 1.4), 0x3b82f6, 'Mid');
        mid.position.y = 3;
        towerGroup.add(mid);

        const spire = createHoloMesh(new THREE.ConeGeometry(0.6, 2, 8), 0xa855f7, 'Spire');
        spire.position.y = 5.2;
        towerGroup.add(spire);

        towerGroup.position.set((Math.random() - 0.5) * 4, 0, (Math.random() - 0.5) * 4);
        objectsGroupRef.current.add(towerGroup);

        setObjects(prev => [...prev, { id: towerGroup.uuid, name: towerGroup.name, type, color: currentColor }]);
        selectObject(towerGroup.uuid);
        return;
      }
      default:
        geo = new THREE.BoxGeometry(1.5, 1.5, 1.5);
    }

    const mesh = createHoloMesh(geo, hexColor, name);
    mesh.position.set(
      (Math.random() - 0.5) * 4,
      1.5 + Math.random() * 1.5,
      (Math.random() - 0.5) * 4
    );

    objectsGroupRef.current.add(mesh);
    setObjects(prev => [...prev, { id: mesh.uuid, name, type, color: currentColor }]);
    selectObject(mesh.uuid);
  };

  // Duplicate Selected Object
  const handleDuplicate = () => {
    if (!selectedObjectRef.current || !objectsGroupRef.current) return;
    const target = selectedObjectRef.current;
    const cloned = target.clone();
    cloned.position.x += 1.2;
    cloned.position.z += 1.2;
    cloned.name = `${target.name} (Copy)`;

    objectsGroupRef.current.add(cloned);
    setObjects(prev => [...prev, { id: cloned.uuid, name: cloned.name, type: 'Clone', color: currentColor }]);
    selectObject(cloned.uuid);
  };

  // Delete Selected Object
  const handleDelete = () => {
    if (!selectedObjectRef.current || !objectsGroupRef.current) return;
    const target = selectedObjectRef.current;
    objectsGroupRef.current.remove(target);
    setObjects(prev => prev.filter(o => o.id !== target.uuid));
    setSelectedId(null);
    selectedObjectRef.current = null;
  };

  // Reset transforms
  const handleResetTransforms = () => {
    if (!selectedObjectRef.current) return;
    selectedObjectRef.current.position.set(0, 1.8, 0);
    selectedObjectRef.current.rotation.set(0, 0, 0);
    selectedObjectRef.current.scale.set(1, 1, 1);
  };

  // Change Color of Selected Object
  const handleChangeColor = (hexStr) => {
    setCurrentColor(hexStr);
    if (!selectedObjectRef.current) return;
    const target = selectedObjectRef.current;
    const hexNum = parseInt(hexStr.replace('#', '0x'), 16);

    target.traverse((child) => {
      if (child.isMesh && child.material) {
        child.material.color.setHex(hexNum);
        child.material.emissive.setHex(hexNum);
      }
    });

    setObjects(prev => prev.map(o => o.id === target.uuid ? { ...o, color: hexStr } : o));
  };

  // Export 3D Model as GLTF / GLB
  const handleExportGLTF = () => {
    if (!objectsGroupRef.current) return;

    const exporter = new GLTFExporter();
    exporter.parse(
      objectsGroupRef.current,
      (gltf) => {
        const output = JSON.stringify(gltf, null, 2);
        const blob = new Blob([output], { type: 'application/json' });
        const link = document.createElement('a');
        link.href = URL.createObjectURL(blob);
        link.download = `holo-model-${Date.now()}.gltf`;
        link.click();

        confetti({
          particleCount: 60,
          spread: 70,
          colors: ['#00f0ff', '#3b82f6', '#8b5cf6']
        });
      },
      (error) => {
        console.error('An error happened during GLTF export:', error);
      },
      { binary: false }
    );
  };

  // Save 3D Scene to Project Store
  const handleSaveScene = () => {
    if (!objectsGroupRef.current) return;

    const serializedObjects = objectsGroupRef.current.children.map(child => ({
      name: child.name,
      position: [child.position.x, child.position.y, child.position.z],
      rotation: [child.rotation.x, child.rotation.y, child.rotation.z],
      scale: [child.scale.x, child.scale.y, child.scale.z]
    }));

    const project = {
      id: `3d-${Date.now()}`,
      type: '3D_SCENE',
      name: `3D Hologram ${new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`,
      thumbnail: null,
      updatedAt: new Date().toISOString(),
      details: {
        objectCount: objects.length,
        objects: serializedObjects
      }
    };

    if (onSaveProject) {
      onSaveProject(project);
    }

    confetti({
      particleCount: 40,
      spread: 60
    });
  };

  // Real-time Hand Gesture to 3D Manipulation Engine
  useEffect(() => {
    const unsub = handTracker.onResults((payload) => {
      const gesture = payload.primaryGesture;
      setActiveGesture(gesture);

      if (!payload.hands || payload.hands.length === 0) {
        prevHandPosRef.current = null;
        return;
      }

      const hand = payload.hands[0];
      const indexTip = hand.indexTip;
      const currentPos = { x: indexTip.x, y: indexTip.y, z: indexTip.z || 0 };

      // Convert index tip to normalized device coordinates [-1, 1] for raycasting
      mouseRef.current.x = (indexTip.x * 2) - 1;
      mouseRef.current.y = -(indexTip.y * 2) + 1;

      // 1. Raycast on Pointing to auto-select hovered object if none selected
      if (gesture === GESTURES.ONE_FINGER && cameraRef.current && objectsGroupRef.current) {
        raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
        const intersects = raycasterRef.current.intersectObjects(
          objectsGroupRef.current.children,
          true
        );
        if (intersects.length > 0) {
          let topParent = intersects[0].object;
          while (topParent.parent && topParent.parent !== objectsGroupRef.current) {
            topParent = topParent.parent;
          }
          if (topParent && topParent.uuid !== selectedId) {
            selectObject(topParent.uuid);
          }
        }
      }

      // 2. Gesture Manipulation of Selected Object
      const selected = selectedObjectRef.current;
      const prevPos = prevHandPosRef.current;

      if (selected && prevPos) {
        const dx = currentPos.x - prevPos.x;
        const dy = currentPos.y - prevPos.y;

        // A. Pinch or Grab: Move in 3D Space
        if (gesture === GESTURES.PINCH) {
          selected.position.x += dx * 10;
          selected.position.y -= dy * 10;
          if (Math.abs(currentPos.z - prevPos.z) > 0.01) {
            selected.position.z += (currentPos.z - prevPos.z) * 8;
          }
        }

        // B. Two Fingers: Rotate 3D Object
        else if (gesture === GESTURES.TWO_FINGERS) {
          selected.rotation.y += dx * 6;
          selected.rotation.x += dy * 6;
        }

        // C. Two Hands Spread / Pinch (Scale up / Scale down)
        else if (gesture === GESTURES.SCALE_UP) {
          const s = Math.min(3.5, selected.scale.x + 0.03);
          selected.scale.set(s, s, s);
        } else if (gesture === GESTURES.SCALE_DOWN) {
          const s = Math.max(0.3, selected.scale.x - 0.03);
          selected.scale.set(s, s, s);
        }

        // D. Open Palm: Deselect object
        else if (gesture === GESTURES.OPEN_PALM) {
          setSelectedId(null);
          selectedObjectRef.current = null;
        }
      }

      // E. Fist in empty space: Orbit Camera
      if (!selected && prevPos && cameraRef.current) {
        if (gesture === GESTURES.CLOSED_FIST) {
          const dx = currentPos.x - prevPos.x;
          cameraRef.current.position.x += dx * 8;
          cameraRef.current.lookAt(0, 1, 0);
        }
      }

      prevHandPosRef.current = currentPos;
    });

    return () => unsub();
  }, [selectedId]);

  // Click on canvas to select object
  const handleCanvasClick = (e) => {
    if (!mountRef.current || !cameraRef.current || !objectsGroupRef.current) return;
    const rect = mountRef.current.getBoundingClientRect();
    mouseRef.current.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    mouseRef.current.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

    raycasterRef.current.setFromCamera(mouseRef.current, cameraRef.current);
    const intersects = raycasterRef.current.intersectObjects(
      objectsGroupRef.current.children,
      true
    );

    if (intersects.length > 0) {
      let topParent = intersects[0].object;
      while (topParent.parent && topParent.parent !== objectsGroupRef.current) {
        topParent = topParent.parent;
      }
      selectObject(topParent.uuid);
    } else {
      setSelectedId(null);
      selectedObjectRef.current = null;
    }
  };

  return (
    <div className="flex flex-col lg:flex-row h-full gap-4 p-2 sm:p-4">
      {/* 3D Viewport Workspace */}
      <div className="flex-1 flex flex-col glass-panel tech-corners rounded-2xl overflow-hidden relative min-h-[500px]">
        {/* Top 3D Control Bar */}
        <div className="flex flex-wrap items-center justify-between p-3 border-b border-sky-100 bg-white/80 backdrop-blur-md gap-2 z-10">
          <div className="flex items-center gap-1.5 flex-wrap">
            <span className="text-xs font-mono text-blue-700 font-bold mr-1">ADD 3D:</span>
            <button
              onClick={() => handleAddShape(SHAPE_TYPES.CUBE)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 text-slate-700 hover:text-blue-700 text-xs font-mono border border-slate-200 shadow-sm"
            >
              <Box className="w-3.5 h-3.5 text-blue-600" />
              <span>Cube</span>
            </button>
            <button
              onClick={() => handleAddShape(SHAPE_TYPES.SPHERE)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 text-slate-700 hover:text-blue-700 text-xs font-mono border border-slate-200 shadow-sm"
            >
              <Circle className="w-3.5 h-3.5 text-blue-600" />
              <span>Sphere</span>
            </button>
            <button
              onClick={() => handleAddShape(SHAPE_TYPES.CYLINDER)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 text-slate-700 hover:text-blue-700 text-xs font-mono border border-slate-200 shadow-sm"
            >
              <Cylinder className="w-3.5 h-3.5 text-blue-600" />
              <span>Cylinder</span>
            </button>
            <button
              onClick={() => handleAddShape(SHAPE_TYPES.TORUS)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 text-slate-700 hover:text-blue-700 text-xs font-mono border border-slate-200 shadow-sm"
            >
              <RotateCw className="w-3.5 h-3.5 text-blue-600" />
              <span>Torus</span>
            </button>
            <button
              onClick={() => handleAddShape(SHAPE_TYPES.PYRAMID)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white hover:bg-sky-50 text-slate-700 hover:text-blue-700 text-xs font-mono border border-slate-200 shadow-sm"
            >
              <Pyramid className="w-3.5 h-3.5 text-blue-600" />
              <span>Pyramid</span>
            </button>
            <button
              onClick={() => handleAddShape(SHAPE_TYPES.TOWER)}
              className="flex items-center gap-1 px-2.5 py-1 rounded-lg bg-purple-50 hover:bg-purple-100 text-purple-700 text-xs font-mono border border-purple-200 shadow-sm"
            >
              <Sparkles className="w-3.5 h-3.5 text-purple-600" />
              <span>Holo Tower</span>
            </button>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={handleExportGLTF}
              className="holo-btn-secondary py-1 px-3 text-xs"
              title="Export 3D Model file as GLTF"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export GLTF</span>
            </button>
            <button
              onClick={handleSaveScene}
              className="holo-btn-primary py-1 px-3 text-xs"
              title="Save 3D Scene"
            >
              <Save className="w-3.5 h-3.5" />
              <span>Save Scene</span>
            </button>
          </div>
        </div>

        {/* Three.js Canvas Mount */}
        <div
          ref={mountRef}
          onClick={handleCanvasClick}
          className="flex-1 w-full h-full relative cursor-grab active:cursor-grabbing select-none"
        >
          {/* Active Gesture HUD Floating Pill */}
          <div className="absolute top-4 left-4 z-10 flex items-center gap-2 bg-white/90 backdrop-blur-md px-3 py-1.5 rounded-xl border border-sky-200 text-xs font-mono text-blue-800 shadow-sm pointer-events-none">
            <span className="w-2 h-2 rounded-full bg-blue-600 animate-ping" />
            <span className="font-bold">3D GESTURE: {GESTURE_INFO[activeGesture]?.badge || activeGesture}</span>
            <span className="text-slate-400">|</span>
            <span className="text-slate-600">
              {activeGesture === GESTURES.PINCH
                ? 'PINCH: GRAB & MOVE OBJECT IN 3D'
                : activeGesture === GESTURES.TWO_FINGERS
                ? 'TWO FINGERS: ROTATE 3D'
                : activeGesture === GESTURES.ONE_FINGER
                ? 'ONE FINGER: POINT & SELECT'
                : activeGesture === GESTURES.CLOSED_FIST
                ? 'CLOSED FIST: ORBIT CAMERA'
                : activeGesture === GESTURES.OPEN_PALM
                ? 'OPEN PALM: DESELECT'
                : 'USE HAND GESTURES TO TRANSFORM 3D OBJECTS'}
            </span>
          </div>

          {/* Camera View Controls */}
          <div className="absolute bottom-4 left-4 z-10 flex items-center gap-1.5 bg-white/90 backdrop-blur-md p-1.5 rounded-xl border border-sky-200 shadow-sm">
            <button
              onClick={() => {
                if (cameraRef.current) {
                  cameraRef.current.position.z = Math.max(4, cameraRef.current.position.z - 1.5);
                }
              }}
              className="p-1.5 rounded-lg bg-slate-50 text-slate-700 hover:text-blue-700 hover:bg-sky-50 text-xs border border-slate-200"
              title="Zoom In"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (cameraRef.current) {
                  cameraRef.current.position.z = Math.min(25, cameraRef.current.position.z + 1.5);
                }
              }}
              className="p-1.5 rounded-lg bg-slate-50 text-slate-700 hover:text-blue-700 hover:bg-sky-50 text-xs border border-slate-200"
              title="Zoom Out"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <button
              onClick={() => {
                if (cameraRef.current) {
                  cameraRef.current.position.set(0, 5, 12);
                  cameraRef.current.lookAt(0, 1, 0);
                }
              }}
              className="p-1.5 rounded-lg bg-slate-50 text-slate-700 hover:text-blue-700 hover:bg-sky-50 text-xs border border-slate-200"
              title="Reset Camera View"
            >
              <RefreshCw className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Object Properties Inspector Bar */}
        <div className="p-3 border-t border-sky-100 bg-white/90 backdrop-blur-md flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-mono text-slate-500 font-semibold">Selected:</span>
            <span className="text-xs font-mono text-blue-700 font-bold">
              {selectedObjectRef.current?.name || 'None (Click object to select)'}
            </span>

            {selectedObjectRef.current && (
              <>
                <div className="h-4 w-[1px] bg-slate-200" />
                <button
                  onClick={handleDuplicate}
                  className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 hover:text-blue-700 hover:bg-sky-50 text-xs font-mono flex items-center gap-1 border border-slate-200"
                  title="Duplicate Object"
                >
                  <Copy className="w-3.5 h-3.5 text-blue-600" />
                  <span>Duplicate</span>
                </button>
                <button
                  onClick={handleResetTransforms}
                  className="px-2 py-1 rounded-lg bg-slate-100 text-slate-700 hover:text-blue-700 hover:bg-sky-50 text-xs font-mono flex items-center gap-1 border border-slate-200"
                  title="Reset Position & Rotation"
                >
                  <RefreshCw className="w-3.5 h-3.5 text-blue-600" />
                  <span>Reset Transform</span>
                </button>
                <button
                  onClick={handleDelete}
                  className="px-2 py-1 rounded-lg bg-rose-50 text-rose-700 hover:bg-rose-100 text-xs font-mono flex items-center gap-1 border border-rose-200"
                  title="Delete Object"
                >
                  <Trash2 className="w-3.5 h-3.5 text-rose-600" />
                  <span>Delete</span>
                </button>
              </>
            )}
          </div>

          {/* Color Selector */}
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono text-slate-500 font-semibold">Material Glow:</span>
            <div className="flex items-center gap-1.5">
              {COLOR_PALETTE.map(c => (
                <button
                  key={c.css}
                  onClick={() => handleChangeColor(c.css)}
                  title={c.name}
                  className={`w-5 h-5 rounded-full transition-transform ${
                    currentColor === c.css
                      ? 'scale-125 ring-2 ring-blue-600'
                      : 'hover:scale-110 opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: c.css }}
                />
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Side DEDICATED DARK WEBCAM HAND TRACKING WINDOW + Scene Hierarchy */}
      <div className="w-full lg:w-80 flex flex-col gap-3">
        <div className="flex items-center justify-between px-1">
          <h3 className="font-display text-sm font-semibold text-slate-800 flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-blue-600" />
            <span>DARK SENSOR WINDOW</span>
          </h3>
          <span className="text-[11px] font-mono text-slate-500">Video Strictly Hidden</span>
        </div>

        {/* Dark Holographic Skeleton Display */}
        <div className="h-[260px]">
          <HolographicHandCanvas compact={true} showControls={true} />
        </div>

        {/* Scene Hierarchy Panel */}
        <div className="glass-panel p-3.5 rounded-2xl border border-sky-200 flex flex-col gap-2 flex-1 min-h-[180px]">
          <div className="flex items-center justify-between border-b border-sky-100 pb-1.5">
            <span className="text-xs font-mono font-bold text-slate-700 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-blue-600" />
              <span>OBJECT HIERARCHY ({objects.length})</span>
            </span>
          </div>

          <div className="flex flex-col gap-1.5 max-h-48 overflow-y-auto pr-1">
            {objects.length === 0 ? (
              <div className="text-xs font-mono text-slate-400 text-center py-4">
                No 3D objects in workspace
              </div>
            ) : (
              objects.map(obj => (
                <div
                  key={obj.id}
                  onClick={() => selectObject(obj.id)}
                  className={`flex items-center justify-between px-2.5 py-1.5 rounded-xl text-xs font-mono cursor-pointer transition-all border ${
                    selectedId === obj.id
                      ? 'bg-sky-50 text-blue-800 border-sky-300 shadow-sm font-semibold'
                      : 'bg-white/80 text-slate-600 border-slate-200 hover:border-sky-300'
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className="w-2.5 h-2.5 rounded-full shadow-sm"
                      style={{ backgroundColor: obj.color || '#00f0ff' }}
                    />
                    <span>{obj.name}</span>
                  </div>
                  <span className="text-[10px] text-slate-400 uppercase">{obj.type}</span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
