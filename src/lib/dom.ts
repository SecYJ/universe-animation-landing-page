import * as THREE from "three";

/**
 * Convert a DOM client rect's center to a world-space position
 * at a given depth from the camera.
 */
export function rectCenterToWorld(
  rect: DOMRect,
  camera: THREE.PerspectiveCamera,
  viewport: { width: number; height: number },
  depth: number,
): THREE.Vector3 {
  const ndcX = (rect.left + rect.width / 2) / viewport.width * 2 - 1;
  const ndcY = -((rect.top + rect.height / 2) / viewport.height * 2 - 1);
  const v = new THREE.Vector3(ndcX, ndcY, 0.5).unproject(camera);
  const dir = v.sub(camera.position).normalize();
  const distance = depth / dir.dot(new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion));
  return camera.position.clone().add(dir.multiplyScalar(distance));
}

export function debounce<T extends (...args: unknown[]) => void>(fn: T, ms: number): T {
  let timer: ReturnType<typeof setTimeout> | null = null;
  return ((...args: Parameters<T>) => {
    if (timer) clearTimeout(timer);
    timer = setTimeout(() => fn(...args), ms);
  }) as T;
}
