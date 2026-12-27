export function bindPetMotion(model, breedId, species) {
  const earLeft = model.getObjectByName('EarLeft');
  const earRight = model.getObjectByName('EarRight');
  const tail = model.getObjectByName('Tail');
  const baseLeft = earLeft ? earLeft.rotation.clone() : null;
  const baseRight = earRight ? earRight.rotation.clone() : null;
  const baseTail = tail ? tail.rotation.clone() : null;

  return function updateMotion(seconds, poseAt) {
    const t = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    const dt = 0.04;
    const cur = poseAt ? poseAt(t) : {yaw: 0, pitch: 0, wag: 0};
    const prev = poseAt ? poseAt(Math.max(0, t - dt)) : cur;
    const dyaw = t > 0 ? (cur.yaw - prev.yaw) / dt : 0;
    const dpitch = t > 0 ? (cur.pitch - prev.pitch) / dt : 0;
    const wagAmp = Number.isFinite(cur.wag) ? cur.wag : 0;

    if (earLeft && baseLeft) {
      earLeft.rotation.set(
        baseLeft.x + Math.max(-0.22, Math.min(0.22, -dpitch * 0.08)),
        baseLeft.y,
        baseLeft.z + Math.max(-0.24, Math.min(0.24, -dyaw * 0.06)),
      );
    }
    if (earRight && baseRight) {
      earRight.rotation.set(
        baseRight.x + Math.max(-0.22, Math.min(0.22, -dpitch * 0.08)),
        baseRight.y,
        baseRight.z + Math.max(-0.24, Math.min(0.24, -dyaw * 0.06)),
      );
    }
    if (tail && baseTail) {
      const freq = species === 'cat' ? 2.4 : 7.5;
      const sway = wagAmp === 0 ? 0 : Math.sin(t * freq + breedId * 0.7) * 0.38 * wagAmp;
      tail.rotation.set(baseTail.x, baseTail.y + sway, baseTail.z + sway * 0.35);
    }
  };
}
