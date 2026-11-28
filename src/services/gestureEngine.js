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
  INDEX_POINT: 'INDEX_POINT',   // Draw in 2D, Point/Raycast in 3D
  PINCH: 'PINCH',               // Select / Activate tool / Pick object
  OPEN_PALM: 'OPEN_PALM',       // Pause drawing / Hover
  TWO_FINGERS: 'TWO_FINGERS',   // Eraser mode / Tool switch / Rotate object
  CLOSED_FIST: 'CLOSED_FIST',   // Stop drawing / Grab & Move 3D object
  SCALE_UP: 'SCALE_UP',         // Both hands moving apart
  SCALE_DOWN: 'SCALE_DOWN'      // Both hands moving closer
};

export const GESTURE_INFO = {
  INDEX_POINT: {
    name: 'Index Pointing',
    action2D: 'Air Drawing (Continuous Stroke)',
    action3D: 'Point & Raycast Selection',
    color: '#00f0ff',
    badge: 'DRAWING'
  },
  PINCH: {
    name: 'Thumb & Index Pinch',
    action2D: 'Select / Pick Tool',
    action3D: 'Grab & Scale Object',
    color: '#f59e0b',
    badge: 'SELECT'
  },
  OPEN_PALM: {
    name: 'Open Palm',
    action2D: 'Pause Drawing (Hover)',
    action3D: 'Pan / Hover Mode',
    color: '#10b981',
    badge: 'PAUSED'
  },
  TWO_FINGERS: {
    name: 'Two Fingers Extended',
    action2D: 'Eraser Mode',
    action3D: 'Rotate 3D Object',
    color: '#8b5cf6',
    badge: 'ERASER'
  },
  CLOSED_FIST: {
    name: 'Closed Fist',
    action2D: 'Stop Drawing',
    action3D: 'Grab & Move 3D Object',
    color: '#ff5c72',
    badge: 'GRAB / MOVE'
  },
  SCALE_UP: {
    name: 'Both Hands Spread',
    action2D: 'Zoom In Canvas',
    action3D: 'Scale Up 3D Object',
    color: '#38bdf8',
    badge: 'SCALE UP'
  },
  SCALE_DOWN: {
    name: 'Both Hands Closer',
    action2D: 'Zoom Out Canvas',
    action3D: 'Scale Down 3D Object',
    color: '#e879f9',
    badge: 'SCALE DOWN'
  },
  NONE: {
    name: 'Tracking Hand...',
    action2D: 'Positioning',
    action3D: 'Idle',
    color: '#64748b',
    badge: 'STANDBY'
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

// 2D distance for screen space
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
export function isThumbExtended(landmarks, handedness = 'Right') {
  const wrist = landmarks[0];
  const thumbTip = landmarks[4];
  const thumbIp = landmarks[3];
  const indexMcp = landmarks[5];

  const tipDist = dist(thumbTip, wrist);
  const ipDist = dist(thumbIp, wrist);
  const mcpDist = dist(landmarks[2], wrist);

  // Also check lateral angle separation from index MCP
  const tipToIndex = dist(thumbTip, indexMcp);
  return tipDist > ipDist && tipDist > mcpDist && tipToIndex > 0.12;
}

/**
 * Classifies gesture of a single hand
 */
export function classifySingleHandGesture(landmarks, handedness = 'Right') {
  if (!landmarks || landmarks.length < 21) return GESTURES.NONE;

  const wrist = landmarks[0];
  const thumbTip = landmarks[4];
  const indexTip = landmarks[8];
  const middleTip = landmarks[12];
  const ringTip = landmarks[16];
  const pinkyTip = landmarks[20];

  const indexExtended = isFingerExtended(landmarks, 8, 6, 5);
  const middleExtended = isFingerExtended(landmarks, 12, 10, 9);
  const ringExtended = isFingerExtended(landmarks, 16, 14, 13);
  const pinkyExtended = isFingerExtended(landmarks, 20, 18, 17);
  const thumbExt = isThumbExtended(landmarks, handedness);

  // Pinch check: Distance between thumb tip and index tip is small
  const pinchDist = dist2D(thumbTip, indexTip);
  const isPinching = pinchDist < 0.075;

  if (isPinching) {
    return GESTURES.PINCH;
  }

  // Closed Fist: All 4 fingers are curled, tips close to wrist or MCPs
  const indexCurled = !indexExtended;
  const middleCurled = !middleExtended;
  const ringCurled = !ringExtended;
  const pinkyCurled = !pinkyExtended;

  if (indexCurled && middleCurled && ringCurled && pinkyCurled) {
    return GESTURES.CLOSED_FIST;
  }

  // Two fingers extended (Index & Middle extended, Ring & Pinky curled)
  if (indexExtended && middleExtended && ringCurled && pinkyCurled) {
    return GESTURES.TWO_FINGERS;
  }

  // Index Pointing (Index extended, Middle, Ring & Pinky curled)
  if (indexExtended && middleCurled && ringCurled && pinkyCurled) {
    return GESTURES.INDEX_POINT;
  }

  // Open Palm: All 5 fingers extended
  if (indexExtended && middleExtended && ringExtended && pinkyExtended && (thumbExt || pinchDist > 0.15)) {
    return GESTURES.OPEN_PALM;
  }

  // If index is extended but middle is slightly ambiguous
  if (indexExtended && ringCurled && pinkyCurled) {
    return GESTURES.INDEX_POINT;
  }

  return GESTURES.NONE;
}

/**
 * Multi-hand gesture classification (e.g. Scaling with 2 hands)
 */
export function classifyMultiHandGesture(handsLandmarks, prevTwoHandDist = null) {
  if (!handsLandmarks || handsLandmarks.length < 2) return null;

  const hand1 = handsLandmarks[0];
  const hand2 = handsLandmarks[1];

  const wrist1 = hand1[0];
  const wrist2 = hand2[0];
  const currentDist = dist2D(wrist1, wrist2);

  if (prevTwoHandDist !== null) {
    const diff = currentDist - prevTwoHandDist;
    if (diff > 0.02) {
      return { gesture: GESTURES.SCALE_UP, currentDist, delta: diff };
    } else if (diff < -0.02) {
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
      // Adaptive alpha: if velocity is high, increase alpha for instant responsiveness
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
