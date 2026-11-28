import { FilesetResolver, HandLandmarker } from '@mediapipe/tasks-vision';
import {
  classifySingleHandGesture,
  classifyMultiHandGesture,
  LandmarkSmoother,
  GestureDebouncer,
  GESTURES
} from './gestureEngine';

export const TRACKING_STATUS = {
  STOPPED: 'STOPPED',
  INITIALIZING: 'INITIALIZING',
  ACTIVE: 'ACTIVE',
  PERMISSION_DENIED: 'PERMISSION_DENIED',
  ERROR: 'ERROR',
  SIMULATION: 'SIMULATION'
};

class HandTrackingService {
  constructor() {
    this.videoElement = null;
    this.handLandmarker = null;
    this.stream = null;
    this.animationFrameId = null;
    this.status = TRACKING_STATUS.STOPPED;
    this.statusListeners = new Set();
    this.resultListeners = new Set();
    this.gestureListeners = new Set();

    this.smoothers = [new LandmarkSmoother(0.58), new LandmarkSmoother(0.58)];
    this.debouncers = [new GestureDebouncer(3), new GestureDebouncer(3)];
    this.lastVideoTime = -1;
    this.fps = 0;
    this.frameCount = 0;
    this.lastFpsCalcTime = performance.now();
    this.prevTwoHandDist = null;

    // Simulation state (for testing without camera)
    this.isSimulating = false;
    this.simulationPos = { x: 0.5, y: 0.5 };
    this.simulationGesture = GESTURES.ONE_FINGER;

    // Camera settings
    this.cameraSensitivity = 1.0;
  }

  onStatusChange(cb) {
    this.statusListeners.add(cb);
    cb(this.status);
    return () => this.statusListeners.delete(cb);
  }

  onResults(cb) {
    this.resultListeners.add(cb);
    return () => this.resultListeners.delete(cb);
  }

  onGesture(cb) {
    this.gestureListeners.add(cb);
    return () => this.gestureListeners.delete(cb);
  }

  _notifyStatus(status) {
    this.status = status;
    this.statusListeners.forEach(cb => cb(status));
  }

  /**
   * Initializes the offscreen video element.
   * STRICT PRIVACY: This element is hidden offscreen and is NEVER rendered or shown to the user.
   */
  _ensureHiddenVideo() {
    if (!this.videoElement) {
      const vid = document.createElement('video');
      vid.style.position = 'fixed';
      vid.style.top = '-9999px';
      vid.style.left = '-9999px';
      vid.style.width = '640px';
      vid.style.height = '480px';
      vid.style.opacity = '0';
      vid.style.pointerEvents = 'none';
      vid.style.zIndex = '-9999';
      vid.setAttribute('playsinline', '');
      vid.setAttribute('muted', '');
      vid.muted = true;
      document.body.appendChild(vid);
      this.videoElement = vid;
    }
    return this.videoElement;
  }

  /**
   * Loads MediaPipe Hand Landmarker model
   */
  async _initLandmarker() {
    if (this.handLandmarker) return this.handLandmarker;

    try {
      const vision = await FilesetResolver.forVisionTasks(
        'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@latest/wasm'
      );

      // Attempt GPU delegate first, fallback to CPU if GPU is unsupported
      try {
        this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'GPU'
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55
        });
      } catch (gpuErr) {
        console.warn('GPU delegate failed, falling back to CPU delegate:', gpuErr);
        this.handLandmarker = await HandLandmarker.createFromOptions(vision, {
          baseOptions: {
            modelAssetPath: 'https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/1/hand_landmarker.task',
            delegate: 'CPU'
          },
          runningMode: 'VIDEO',
          numHands: 2,
          minHandDetectionConfidence: 0.55,
          minHandPresenceConfidence: 0.55,
          minTrackingConfidence: 0.55
        });
      }

      return this.handLandmarker;
    } catch (err) {
      console.error('Failed to initialize MediaPipe Hand Landmarker:', err);
      throw err;
    }
  }

  /**
   * Starts real webcam tracking
   */
  async startCamera() {
    try {
      this.isSimulating = false;
      this._notifyStatus(TRACKING_STATUS.INITIALIZING);
      const video = this._ensureHiddenVideo();

      // Check MediaDevices
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        throw new Error('Webcam mediaDevices API not supported in this browser.');
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          width: { ideal: 1280, min: 640 },
          height: { ideal: 720, min: 480 },
          facingMode: 'user'
        },
        audio: false
      });

      this.stream = stream;
      video.srcObject = stream;

      await new Promise((resolve) => {
        video.onloadedmetadata = () => {
          video.play().then(resolve);
        };
      });

      await this._initLandmarker();

      this._notifyStatus(TRACKING_STATUS.ACTIVE);
      this._startProcessingLoop();
    } catch (err) {
      console.error('HandTracking start error:', err);
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        this._notifyStatus(TRACKING_STATUS.PERMISSION_DENIED);
      } else {
        this._notifyStatus(TRACKING_STATUS.ERROR);
      }
    }
  }

  /**
   * Stops camera stream
   */
  stopCamera() {
    if (this.animationFrameId) {
      cancelAnimationFrame(this.animationFrameId);
      this.animationFrameId = null;
    }
    if (this.stream) {
      this.stream.getTracks().forEach(track => track.stop());
      this.stream = null;
    }
    if (this.videoElement) {
      this.videoElement.srcObject = null;
    }
    this.isSimulating = false;
    this._notifyStatus(TRACKING_STATUS.STOPPED);
  }

  /**
   * Recalibrate: resets filters and smoothing history
   */
  recalibrate() {
    this.smoothers.forEach(s => s.reset());
    this.prevTwoHandDist = null;
  }

  /**
   * Real-time computer vision frame processing loop
   */
  _startProcessingLoop() {
    const processFrame = () => {
      if (this.status !== TRACKING_STATUS.ACTIVE && !this.isSimulating) {
        return;
      }

      const now = performance.now();

      // Calculate FPS
      this.frameCount++;
      if (now - this.lastFpsCalcTime >= 1000) {
        this.fps = Math.round((this.frameCount * 1000) / (now - this.lastFpsCalcTime));
        this.frameCount = 0;
        this.lastFpsCalcTime = now;
      }

      if (this.isSimulating) {
        this._processSimulationFrame(now);
      } else if (this.handLandmarker && this.videoElement && this.videoElement.readyState >= 2) {
        if (this.videoElement.currentTime !== this.lastVideoTime) {
          this.lastVideoTime = this.videoElement.currentTime;

          const startTime = performance.now();
          const results = this.handLandmarker.detectForVideo(this.videoElement, now);
          const latency = Math.round(performance.now() - startTime);

          this._handleLandmarkResults(results, latency);
        }
      }

      this.animationFrameId = requestAnimationFrame(processFrame);
    };

    if (this.animationFrameId) cancelAnimationFrame(this.animationFrameId);
    this.animationFrameId = requestAnimationFrame(processFrame);
  }

  _handleLandmarkResults(results, latency) {
    if (!results || !results.landmarks || results.landmarks.length === 0) {
      this._emitResults({
        hands: [],
        primaryGesture: GESTURES.NONE,
        fps: this.fps,
        latency,
        accuracy: 0
      });
      return;
    }

    const processedHands = [];
    const detectedGestures = [];

    results.landmarks.forEach((rawLandmarks, index) => {
      const handedness = results.handednesses && results.handednesses[index] && results.handednesses[index][0]
        ? results.handednesses[index][0].categoryName
        : (index === 0 ? 'Right' : 'Left');
      
      const score = results.handednesses && results.handednesses[index] && results.handednesses[index][0]
        ? results.handednesses[index][0].score
        : 0.95;

      // Note: Video is mirrored for natural interaction, so flip X coordinate
      const mirroredLandmarks = rawLandmarks.map(p => ({
        x: 1 - p.x,
        y: p.y,
        z: p.z
      }));

      // Smooth landmarks
      const smoother = this.smoothers[index] || this.smoothers[0];
      const smoothedLandmarks = smoother.smooth(mirroredLandmarks);

      // Classify gesture and debounce to prevent accidental switching
      const rawGesture = classifySingleHandGesture(smoothedLandmarks, handedness);
      const debouncer = this.debouncers[index] || this.debouncers[0];
      const gesture = debouncer.update(rawGesture);
      detectedGestures.push(gesture);

      processedHands.push({
        landmarks: smoothedLandmarks,
        rawLandmarks: mirroredLandmarks,
        handedness,
        confidence: Math.round(score * 100),
        gesture,
        indexTip: smoothedLandmarks[8],
        thumbTip: smoothedLandmarks[4],
        wrist: smoothedLandmarks[0]
      });
    });

    // Check multi-hand gesture if 2 hands present
    let primaryGesture = detectedGestures[0] || GESTURES.NONE;
    if (processedHands.length >= 2) {
      const multi = classifyMultiHandGesture(
        processedHands.map(h => h.landmarks),
        this.prevTwoHandDist
      );
      if (multi) {
        this.prevTwoHandDist = multi.currentDist;
        if (multi.gesture) {
          primaryGesture = multi.gesture;
        }
      }
    } else {
      this.prevTwoHandDist = null;
    }

    const payload = {
      hands: processedHands,
      primaryGesture,
      fps: this.fps,
      latency,
      accuracy: processedHands[0]?.confidence || 95
    };

    this._emitResults(payload);
  }

  _emitResults(payload) {
    this.resultListeners.forEach(cb => cb(payload));
    if (payload.primaryGesture) {
      this.gestureListeners.forEach(cb => cb(payload.primaryGesture, payload));
    }
  }

  /**
   * Simulation Mode: Generates a realistic synthetic 21-landmark holographic hand skeleton
   * allows complete testing without a webcam.
   */
  startSimulation() {
    this.isSimulating = true;
    this._notifyStatus(TRACKING_STATUS.SIMULATION);
    this._startProcessingLoop();
  }

  setSimulationGesture(gesture) {
    this.simulationGesture = gesture;
  }

  updateSimulationPos(x, y) {
    this.simulationPos = { x, y };
  }

  _processSimulationFrame(now) {
    const t = now * 0.002;
    const cx = this.simulationPos.x;
    const cy = this.simulationPos.y;

    // Generate 21 landmarks based on simulated gesture
    const landmarks = this._generateSimulatedHand(cx, cy, this.simulationGesture, t);
    const smoother = this.smoothers[0];
    const smoothed = smoother.smooth(landmarks);

    const handData = {
      landmarks: smoothed,
      rawLandmarks: landmarks,
      handedness: 'Right',
      confidence: 99,
      gesture: this.simulationGesture,
      indexTip: smoothed[8],
      thumbTip: smoothed[4],
      wrist: smoothed[0]
    };

    this._emitResults({
      hands: [handData],
      primaryGesture: this.simulationGesture,
      fps: 60,
      latency: 4,
      accuracy: 99
    });
  }

  _generateSimulatedHand(cx, cy, gesture, t) {
    const base = [
      { x: cx, y: cy + 0.18, z: 0 }, // 0: Wrist
      // Thumb 1..4
      { x: cx - 0.05, y: cy + 0.12, z: -0.01 },
      { x: cx - 0.09, y: cy + 0.07, z: -0.02 },
      { x: cx - 0.11, y: cy + 0.02, z: -0.025 },
      { x: cx - 0.11, y: cy - 0.03, z: -0.03 },
      // Index 5..8
      { x: cx - 0.04, y: cy + 0.04, z: 0 },
      { x: cx - 0.045, y: cy - 0.04, z: 0 },
      { x: cx - 0.05, y: cy - 0.10, z: 0 },
      { x: cx - 0.05, y: cy - 0.16, z: 0 },
      // Middle 9..12
      { x: cx, y: cy + 0.03, z: 0.01 },
      { x: cx, y: cy - 0.05, z: 0.01 },
      { x: cx, y: cy - 0.12, z: 0.01 },
      { x: cx, y: cy - 0.18, z: 0.01 },
      // Ring 13..16
      { x: cx + 0.04, y: cy + 0.04, z: 0 },
      { x: cx + 0.045, y: cy - 0.03, z: 0 },
      { x: cx + 0.05, y: cy - 0.09, z: 0 },
      { x: cx + 0.05, y: cy - 0.15, z: 0 },
      // Pinky 17..20
      { x: cx + 0.07, y: cy + 0.06, z: -0.01 },
      { x: cx + 0.08, y: cy + 0.01, z: -0.01 },
      { x: cx + 0.085, y: cy - 0.04, z: -0.01 },
      { x: cx + 0.09, y: cy - 0.09, z: -0.01 }
    ];

    // Adjust fingers according to simulated gesture
    if (gesture === GESTURES.ONE_FINGER) {
      // Index extended only, Middle, Ring, Pinky curled
      [10, 11, 12, 14, 15, 16, 18, 19, 20].forEach(i => {
        base[i].y += 0.12;
      });
    } else if (gesture === GESTURES.OPEN_PALM) {
      // All 5 extended (default outstretched hand)
    } else if (gesture === GESTURES.PINCH) {
      // Index tip meets thumb tip
      base[4].x = cx - 0.04;
      base[4].y = cy - 0.08;
      base[8].x = cx - 0.04;
      base[8].y = cy - 0.08;
      [10, 11, 12, 14, 15, 16, 18, 19, 20].forEach(i => {
        base[i].y += 0.08;
      });
    } else if (gesture === GESTURES.TWO_FINGERS) {
      // Ring & Pinky curled, Index & Middle extended
      [14, 15, 16, 18, 19, 20].forEach(i => {
        base[i].y += 0.12;
      });
    } else if (gesture === GESTURES.CLOSED_FIST) {
      // All curled into fist
      [3, 4, 7, 8, 11, 12, 15, 16, 19, 20].forEach(i => {
        base[i].y += 0.15;
      });
    }

    return base;
  }
}

export const handTracker = new HandTrackingService();
export default handTracker;
