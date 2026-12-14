export function visible(camera, point, margin = 0.05) {
  camera.updateMatrixWorld();
  const { x, y, z } = point.clone().project(camera);
  return Math.max(Math.abs(x), Math.abs(y)) <= 1 - margin && Math.abs(z) <= 1;
}
