/**
 * Advanced Hand Gesture Recognition & Smoothing Engine
 * MediaPipe 21 Hand Landmarks:
 * 0: Wrist
 * 1-4: Thumb (1: CMC, 2: MCP, 3: IP, 4: TIP)
 * 5-8: Index (5: MCP, 6: PIP, 7: DIP, 8: TIP)
 * 9-12: Middle (9: MCP, 10: PIP, 11: DIP, 12: TIP)
 * 13-16: Ring (13: MCP, 14: PIP, 15: DIP, 16: TIP)
 * 17-20: Pinky (17: MCP, 18: PIP, 19: DIP, 20: TIP)
 */

export const GESTURES = {
  NONE: 'NONE',
  ONE_FINGER: 'ONE_FINGER',     // Index finger only: Write and draw in air
  OPEN_PALM: 'OPEN_PALM',       // All 5 fingers extended: Real-time eraser
  CLOSED_FIST: 'CLOSED_FIST',   // Closed fist: Pause drawing & stop interaction
  PINCH: 'PINCH',               // Thumb + Index: Select tools & interact with 3D objects
  TWO_FINGERS: 'TWO_FINGERS',   // Two fingers: Switch tools or move between options
  SCALE_UP: 'SCALE_UP',         // Both hands moving apart
  SCALE_DOWN: 'SCALE_DOWN'      // Both hands moving closer
};

export const GESTURE_INFO = {
  ONE_FINGER: {
    name: 'One Finger (Index)',
    action2D: 'Write & Draw in Air',
    action3D: 'Point & Raycast Aim',
    color: '#0284c7', // Cobalt / Cyan
    badge: 'DRAWING',
    icon: '☝️'
  },
  OPEN_PALM: {
    name: 'Open Palm',
    action2D: 'Real-Time Eraser',
    action3D: 'Deselect / Clear',
    color: '#e11d48', // Coral Rose
    badge: 'ERASING',
    icon: '✋'
  },
  CLOSED_FIST: {
    name: 'Closed Fist',
    action2D: 'Pause Drawing (Stopped)',
    action3D: 'Pause / Orbit Camera',
    color: '#d97706', // Amber
    badge: 'PAUSED',
    icon: '✊'
  },
  PINCH: {
    name: 'Pinch (Thumb + Index)',
    action2D: 'Select Tool / Option',
    action3D: 'Grab & Move 3D Object',
    color: '#7c3aed', // Violet
    badge: 'SELECT',
    icon: '🤏'
  },
  TWO_FINGERS: {
    name: 'Two Fingers Extended',
    action2D: 'Switch Tools / Palettes',
    action3D: 'Rotate 3D Object',
    color: '#2563eb', // Cobalt Blue
    badge: 'SWITCH TOOL',
    icon: '✌️'
  },
  SCALE_UP: {
    name: 'Both Hands Spread',
    action2D: 'Zoom In Canvas',
    action3D: 'Scale Up 3D Model',
    color: '#0284c7',
    badge: 'SCALE UP',
    icon: '👐'
  },
  SCALE_DOWN: {
    name: 'Both Hands Closer',
    action2D: 'Zoom Out Canvas',
    action3D: 'Scale Down 3D Model',
    color: '#9333ea',
    badge: 'SCALE DOWN',
    icon: '🤲'
  },
  NONE: {
    name: 'Tracking Hand...',
    action2D: 'Positioning',
    action3D: 'Idle',
    color: '#64748b',
    badge: 'STANDBY',
    icon: '🖐️'
  }
};

// Euclidean distance helper
export function dist(p1, p2) {
  if (!p1 || !p2) return 999;
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  const dz = (p1.z || 0) - (p2.z || 0);
  return Math.sqrt(dx * dx + dy * dy + dz * dz);
}

export function dist2D(p1, p2) {
  if (!p1 || !p2) return 999;
  const dx = p1.x - p2.x;
  const dy = p1.y - p2.y;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Checks if a finger is extended by comparing TIP to PIP and MCP distances to wrist
 */
export function isFingerExtended(landmarks, tipIdx, pipIdx, mcpIdx) {
  const wrist = landmarks[0];
  const tip = landmarks[tipIdx];
  const pip = landmarks[pipIdx];
  const mcp = landmarks[mcpIdx];

  const tipDist = dist(tip, wrist);
  const pipDist = dist(pip, wrist);
  const mcpDist = dist(mcp, wrist);

  // Extended if tip is farther from wrist than PIP and MCP
  return tipDist > pipDist && tipDist > mcpDist && (pipDist >= mcpDist * 0.95);
}

/**
 * Checks if thumb is extended
 */
export function isThumbExtended(landmarks) {
  const wrist = landmarks[0];
  const thumbTip = landmarks[4];
  const thumbIp = landmarks[3];
  const indexMcp = landmarks[5];

  const tipDist = dist(thumbTip, wrist);
  const ipDist = dist(thumbIp, wrist);
  const mcpDist = dist(landmarks[2], wrist);
  const tipToIndex = dist(thumbTip, indexMcp);

  return tipDist > ipDist && tipDist > mcpDist && tipToIndex > 0.11;
}

/**
 * Classifies gesture of a single hand
 */
export function classifySingleHandGesture(landmarks, handedness = 'Right') {
  if (!landmarks || landmarks.length < 21) return GESTURES.NONE;

  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];

  const indexExtended = isFingerExtended(landmarks, 8, 6, 5);
  const middleExtended = isFingerExtended(landmarks, 12, 10, 9);
  const ringExtended = isFingerExtended(landmarks, 16, 14, 13);
  const pinkyExtended = isFingerExtended(landmarks, 20, 18, 17);
  const thumbExt = isThumbExtended(landmarks);

  // 1. PINCH: Distance between thumb tip and index tip is very small (< 0.06)
  const pinchDist = dist2D(thumbTip, indexTip);
  if (pinchDist < 0.065) {
    return GESTURES.PINCH;
  }

  // 2. CLOSED FIST: All 4 main fingers curled tight
  const indexCurled = !indexExtended;
  const middleCurled = !middleExtended;
  const ringCurled = !ringExtended;
  const pinkyCurled = !pinkyExtended;

  if (indexCurled && middleCurled && ringCurled && pinkyCurled) {
    return GESTURES.CLOSED_FIST;
  }

  // 3. OPEN PALM (ERASER): All 5 fingers extended outward
  // Clear distinction: at least 4 fingers extended, including index, middle, ring, pinky
  if (indexExtended && middleExtended && ringExtended && pinkyExtended) {
    return GESTURES.OPEN_PALM;
  }

  // 4. TWO FINGERS: Index & Middle extended, Ring & Pinky curled
  if (indexExtended && middleExtended && ringCurled && pinkyCurled) {
    return GESTURES.TWO_FINGERS;
  }

  // 5. ONE FINGER (DRAWING): Index extended, Middle, Ring & Pinky curled
  if (indexExtended && middleCurled && ringCurled && pinkyCurled) {
    return GESTURES.ONE_FINGER;
  }

  // Fallback: If index is extended and at most 1 other finger is ambiguous
  if (indexExtended && ringCurled && pinkyCurled) {
    return GESTURES.ONE_FINGER;
  }

  return GESTURES.NONE;
}

/**
 * Multi-hand gesture classification (e.g. Scaling with 2 hands)
 */
export function classifyMultiHandGesture(handsLandmarks, prevTwoHandDist = null) {
  if (!handsLandmarks || handsLandmarks.length < 2) return null;

  const wrist1 = handsLandmarks[0][0];
  const wrist2 = handsLandmarks[1][0];
  const currentDist = dist2D(wrist1, wrist2);

  if (prevTwoHandDist !== null) {
    const diff = currentDist - prevTwoHandDist;
    if (diff > 0.025) {
      return { gesture: GESTURES.SCALE_UP, currentDist, delta: diff };
    } else if (diff < -0.025) {
      return { gesture: GESTURES.SCALE_DOWN, currentDist, delta: diff };
    }
  }

  return { gesture: null, currentDist, delta: 0 };
}

/**
 * Smoothing Filter: Exponential Moving Average (EMA) with speed compensation
 */
export class LandmarkSmoother {
  constructor(alpha = 0.55) {
    this.alpha = alpha;
    this.prevLandmarks = null;
  }

  smooth(currentLandmarks) {
    if (!currentLandmarks) return null;
    if (!this.prevLandmarks || this.prevLandmarks.length !== currentLandmarks.length) {
      this.prevLandmarks = currentLandmarks.map(p => ({ ...p }));
      return currentLandmarks;
    }

    const smoothed = currentLandmarks.map((curr, idx) => {
      const prev = this.prevLandmarks[idx];
      const velocity = dist2D(curr, prev);
      const adaptiveAlpha = Math.min(0.9, Math.max(this.alpha, this.alpha + velocity * 2.5));

      return {
        x: prev.x * (1 - adaptiveAlpha) + curr.x * adaptiveAlpha,
        y: prev.y * (1 - adaptiveAlpha) + curr.y * adaptiveAlpha,
        z: (prev.z || 0) * (1 - adaptiveAlpha) + (curr.z || 0) * adaptiveAlpha
      };
    });

    this.prevLandmarks = smoothed.map(p => ({ ...p }));
    return smoothed;
  }

  reset() {
    this.prevLandmarks = null;
  }
}

/**
 * Gesture Debouncer: Prevents accidental switching between gestures
 */
export class GestureDebouncer {
  constructor(requiredFrames = 3) {
    this.requiredFrames = requiredFrames;
    this.currentGesture = GESTURES.NONE;
    this.candidateGesture = GESTURES.NONE;
    this.candidateCount = 0;
  }

  update(rawGesture) {
    if (rawGesture === this.candidateGesture) {
      this.candidateCount++;
    } else {
      this.candidateGesture = rawGesture;
      this.candidateCount = 1;
    }

    if (this.candidateCount >= this.requiredFrames) {
      this.currentGesture = this.candidateGesture;
    }

    return this.currentGesture;
  }

  reset() {
    this.currentGesture = GESTURES.NONE;
    this.candidateGesture = GESTURES.NONE;
    this.candidateCount = 0;
  }
}
