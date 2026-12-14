export function ownerAt(track, t) {
  return track.findLast((key) => key.start <= t)?.owner ?? null;
}
export function stepAt(distance, stride, side = 0) {
  const phase = distance / stride + side * 0.5,
    n = Math.floor(phase),
    u = Math.max(0, (phase - n) * 2 - 1);
  return {
    along: (n - side * 0.5 + 0.25 + u * u * (3 - 2 * u)) * stride,
    lift: Math.sin(Math.PI * u) * stride * 0.1,
    planted: u === 0,
  };
}
