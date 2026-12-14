import { Vector3 } from "three";
// Solve in world space for rigid limbs. Apply after acting layers.
export function reach(
  { shoulder, elbow, hand },
  target,
  pole = new Vector3(0, -1, 0),
) {
  const a = elbow.position.length(),
    b = hand.position.length(),
    o = shoulder.getWorldPosition(new Vector3());
  const dir = target.clone().sub(o),
    distance = dir.length(),
    d = Math.min(a + b, Math.max(0.00001, Math.abs(a - b), distance));
  if (!distance) dir.set(0, 0, 1);
  dir.normalize();
  const side = pole.clone().addScaledVector(dir, -pole.dot(dir));
  if (side.lengthSq() < 1e-9)
    side.crossVectors(
      dir,
      new Vector3(...(Math.abs(dir.x) < 0.9 ? [1, 0, 0] : [0, 1, 0])),
    );
  const x = (a * a - b * b + d * d) / (2 * d);
  const joint = o
    .clone()
    .addScaledVector(dir, x)
    .addScaledVector(side.normalize(), Math.sqrt(Math.max(0, a * a - x * x)));
  function aim(node, end, point) {
    const local = node.parent
      .worldToLocal(point.clone())
      .sub(node.position)
      .normalize();
    node.quaternion.setFromUnitVectors(end.position.clone().normalize(), local);
  }
  aim(shoulder, elbow, joint);
  aim(elbow, hand, o.addScaledVector(dir, d));
  if (Math.abs(distance - d) > 0.001)
    console.warn("Unreachable grip", distance);
  return hand.getWorldPosition(new Vector3()).distanceTo(target);
}
