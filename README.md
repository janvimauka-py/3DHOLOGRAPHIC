# 🌌 HOLOGRAPHIC DESIGNER
### Futuristic Real-Time Hand-Tracking Spatial Studio & 3D Holographic CAD

[![React](https://img.shields.io/badge/React-19-blue.svg?logo=react)](https://react.dev/)
[![Three.js](https://img.shields.io/badge/Three.js-WebGL-black.svg?logo=three.js)](https://threejs.org/)
[![MediaPipe](https://img.shields.io/badge/MediaPipe-HandLandmarker-00f0ff.svg?logo=google)](https://developers.google.com/mediapipe)
[![Vite](https://img.shields.io/badge/Vite-8.4-646CFF.svg?logo=vite)](https://vitejs.dev/)
[![TailwindCSS](https://img.shields.io/badge/TailwindCSS-v4-38bdf8.svg?logo=tailwindcss)](https://tailwindcss.com/)

**Holographic Designer** transforms an ordinary laptop webcam into an interactive, sci-fi spatial computing studio where users can draw in the air, create 3D models, and manipulate virtual objects in real time using 21-point hand gestures.

---

## ⚡ Core Highlights & Engineering Priorities

### 🛡️ 1. Dark Webcam Hand Tracking Mode (100% Privacy)
- **Zero Video Exposure**: The physical webcam feed (`<video>`) is strictly quarantined in an off-screen, zero-opacity memory container. Your face, clothes, and physical surroundings are **never** rendered on screen.
- **MediaPipe Hand Landmarker Vision**: 21 3D joint landmarks are captured at high framerate with automatic GPU-accelerated delegates and CPU fallback.
- **Cybernetic Skeleton Display**:
  - Deep space navy coordinate field (`#020612`) with animated holographic cyber grids and concentric radar rings.
  - Glowing laser gradient connections (`#00f0ff` cyan to `#8b5cf6` violet) with multi-stage canvas blur halos.
  - Joint nodes with pulsing rings and bright photon cores.
  - Special targeting crosshair on the index fingertip for sub-pixel precision.
  - Dual-hand detection with individual Left/Right handedness labeling.
  - **Exponential Moving Average (EMA) Smoothing**: Velocity-adaptive smoothing algorithm eliminates laptop camera jitter while keeping latency ultra-low.

---

### 🎨 2. 2D Air Drawing Studio
- **Index Fingertip Drawing**: Move your index finger in thin air to draw flowing neon strokes.
- **Dynamic Gesture Switching**:
  - `☝️` **Index Pointing**: Continuous Air Drawing with laser cursor.
  - `✌️` **Two Fingers Extended (Peace)**: Instant Eraser Mode.
  - `✋` **Open Palm**: Pause drawing without dropping position.
  - `✊` **Closed Fist**: Stop stroke and commit to history.
- **Palette**: Holo Cyan, Electric Blue, Neon Violet, Laser Coral, Cyber Lime, Solar Amber, and Pure White.
- **Brushes**: Laser Glow, Clean Solid, Cyber Pulse.
- **Export**: Export high-resolution PNGs with holographic cyber grid watermarks.

---

### 🧊 3. 3D Holographic Modelling Studio (Three.js)
- **Interactive Three.js Spatial Viewport**: Volumetric fog, cybernetic infinite grid floor, ambient lighting, directional cyan beam, and floating ambient dust particles.
- **Primitives Library**:
  - Cube
  - Sphere
  - Cylinder
  - Cone
  - Torus
  - Pyramid / Octahedron
  - Modular Cyber Tower / Skyscraper
- **Holographic Materials**: Translucent glassmorphic surfaces (`opacity: 0.85, metalness: 0.3, roughness: 0.1`) with glowing edge wireframe overlays.
- **Hand Gesture Manipulation**:
  - **Hover & Raycast**: Hover over 3D objects with your index finger to target and select.
  - **Fist / Pinch**: Grab and translate objects in 3D space (X, Y, and Z depth).
  - **Two Fingers**: Rotate the selected 3D object along multiple axes.
  - **Both Hands Spread / Closer**: Scale models up or down.
  - **Empty Space Fist**: Orbit camera smoothly around the scene.
- **Export**: Real GLTF/GLB 3D model export via Three.js `GLTFExporter`.

---

### 🤖 4. HOLO AI Spatial Design Assistant
- **Natural Language 3D Synthesis**: Speak or type natural language instructions to construct and modify the scene in real time.
- **Instant Local Intent Engine**:
  - *"Create a blue sphere"* $\rightarrow$ spawns a blue sphere in the coordinate center.
  - *"Add three cubes"* $\rightarrow$ builds a 3-cube triangular lattice.
  - *"Make a purple cylinder"* $\rightarrow$ synthesizes a neon violet cylinder.
  - *"Create a futuristic building"* $\rightarrow$ constructs a multi-tier cyber skyscraper with spire.
  - *"Rotate the selected object"* $\rightarrow$ spins active geometry.
  - *"Clear the workspace"* $\rightarrow$ cleans the scene graph.
- **Voice Synthesis**: Futuristic auditory feedback via Web Speech API (`speechSynthesis`).
- **Direct 3D Link**: One-click "View in 3D Studio" action button.

---

### 📖 5. Interactive Gesture Guide
- Interactive visual cards documenting all 7 gestures with difficulty ratings, pose mechanics, and actions in 2D vs 3D.
- **Live Webcam Practice Mode**: Test gestures live in front of the camera; cards automatically light up with emerald verification badges upon matching.

---

### 📁 6. Projects Manager
- LocalStorage persistence for both 2D Air Drawings and 3D Spatial Scenes.
- Filter, view thumbnails, reload creations into active studios, or download assets.

---

## 🖐️ Gesture Quick Reference

| Gesture | Pose | 2D Air Studio | 3D Studio |
| :--- | :--- | :--- | :--- |
| **Index Pointing** (`☝️`) | Index straight, others curled | Draw Air Stroke | Raycast / Point Selection |
| **Thumb & Index Pinch** (`🤏`) | Tips touching (< 2cm) | Pick Tools / Select | Grab & Scale Object |
| **Open Palm** (`✋`) | All 5 fingers extended | Pause Drawing / Hover | Pan Camera / Hover Mode |
| **Two Fingers** (`✌️`) | Index + Middle extended | Eraser Tool | Rotate 3D Object |
| **Closed Fist** (`✊`) | All fingers in fist | Stop Drawing | Grab & Move in 3D / Orbit Camera |
| **Both Hands Spread** (`👐`) | Two hands moving apart | Zoom In Canvas | Scale Up 3D Model |
| **Both Hands Closer** (`🤲`) | Two hands moving closer | Zoom Out Canvas | Scale Down 3D Model |

---

## 🛠️ Technology Stack

- **Frontend Core**: React 19, Vite 8
- **3D Graphics**: Three.js, GLTFExporter
- **Computer Vision**: Google MediaPipe Hand Landmarker (`@mediapipe/tasks-vision`)
- **Styling**: Tailwind CSS v4, Glassmorphism, CSS Custom Properties
- **Icons & FX**: Lucide React, Canvas Confetti
- **Audio**: Web Speech API (`SpeechSynthesis`)

---

## 🚀 Getting Started

### 1. Clone & Install
```bash
git clone https://github.com/janvimauka-py/3DHOLOGRAPHIC.git
cd 3DHOLOGRAPHIC
npm install
```

### 2. Run Dev Server
```bash
npm run dev
```
Open **`http://localhost:5173/`** in your browser.

### 3. Build for Production
```bash
npm run build
npm run preview
```

---

## 🔒 Privacy Guarantee
This application processes all computer vision algorithms **100% locally on your machine**. No video frames or camera feeds are ever recorded, saved, or uploaded to any external server.
