import * as THREE from "three";

interface Keyframe {
  /** Scroll progress 0..1 */
  t: number;
  pos: [number, number, number];
  lookAt: [number, number, number];
}

const KEYFRAMES: Keyframe[] = [
  { t: 0.00, pos: [0, 0, 0],       lookAt: [0, 0, -10] }, // Hero
  { t: 0.18, pos: [0, 0, -30],     lookAt: [0, 0, -50] }, // Mission entry
  { t: 0.36, pos: [4, -2, -70],    lookAt: [4, -2, -90] }, // Worlds approach
  { t: 0.55, pos: [-2, -3, -120],  lookAt: [-2, -3, -140] }, // Telemetry
  { t: 0.75, pos: [0, -4, -170],   lookAt: [0, -4, -190] }, // Chronicle
  { t: 1.00, pos: [0, -6, -240],   lookAt: [0, 6, -260] },  // Launch (looking up)
];

const tmpA = new THREE.Vector3();
const tmpB = new THREE.Vector3();
const tmpLookA = new THREE.Vector3();
const tmpLookB = new THREE.Vector3();

export function applyScrollCamera(camera: THREE.Camera, progress: number): void {
  // Find surrounding keyframes
  let i = 0;
  for (; i < KEYFRAMES.length - 1; i++) {
    if (progress < KEYFRAMES[i + 1].t) break;
  }
  const a = KEYFRAMES[Math.min(i, KEYFRAMES.length - 1)];
  const b = KEYFRAMES[Math.min(i + 1, KEYFRAMES.length - 1)];
  const span = Math.max(0.0001, b.t - a.t);
  const lt = THREE.MathUtils.clamp((progress - a.t) / span, 0, 1);
  // Smooth-step easing for cinematic feel
  const e = lt * lt * (3 - 2 * lt);

  tmpA.fromArray(a.pos);
  tmpB.fromArray(b.pos);
  camera.position.lerpVectors(tmpA, tmpB, e);

  tmpLookA.fromArray(a.lookAt);
  tmpLookB.fromArray(b.lookAt);
  const look = tmpLookA.lerp(tmpLookB, e);
  camera.lookAt(look);
}
