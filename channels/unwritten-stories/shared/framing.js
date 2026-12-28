export function visible(camera, point, margin = 0.05) {
  camera.updateMatrixWorld();
  const { x, y, z } = point.clone().project(camera);
  return Math.max(Math.abs(x), Math.abs(y)) <= 1 - margin && Math.abs(z) <= 1;
}

export function projectBounds(
  camera,
  box3,
  viewport = { width: 1920, height: 1080 },
) {
  camera.updateMatrixWorld();
  const { min, max } = box3;
  const corners = [
    min.clone(),
    min.clone().setX(max.x),
    min.clone().setY(max.y),
    min.clone().setZ(max.z),
    max.clone().setX(min.x),
    max.clone().setY(min.y),
    max.clone().setZ(min.z),
    max.clone(),
  ];
  let minX = Infinity,
    maxX = -Infinity,
    minY = Infinity,
    maxY = -Infinity,
    anyInFront = false;
  for (const c of corners) {
    c.project(camera);
    if (c.z >= -1 && c.z <= 1) anyInFront = true;
    const px = (c.x * 0.5 + 0.5) * viewport.width;
    const py = (-c.y * 0.5 + 0.5) * viewport.height;
    if (px < minX) minX = px;
    if (px > maxX) maxX = px;
    if (py < minY) minY = py;
    if (py > maxY) maxY = py;
  }
  const onScreen =
    anyInFront &&
    maxX >= 0 &&
    minX <= viewport.width &&
    maxY >= 0 &&
    minY <= viewport.height;
  return {
    x: minX,
    y: minY,
    width: Math.max(0, maxX - minX),
    height: Math.max(0, maxY - minY),
    minX,
    maxX,
    minY,
    maxY,
    inFront: anyInFront,
    visible: onScreen,
  };
}

function rectsOverlap(a, b) {
  return (
    a.x < b.x + b.width &&
    a.x + a.width > b.x &&
    a.y < b.y + b.height &&
    a.y + a.height > b.y
  );
}

export function verifySafeZones({ captionRect, protectedRects = [] }) {
  if (!captionRect) return { ok: true };
  for (const rect of protectedRects) {
    if (rect.visible === false) continue;
    if (rectsOverlap(captionRect, rect)) {
      throw Error(
        `Caption overlaps protected region${rect.label ? `: ${rect.label}` : ""}`,
      );
    }
  }
  return { ok: true };
}
