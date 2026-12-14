export function fluorescent(t, base, depth = 0.03) {
  return base * (1 + depth * Math.sin(43 * t) * Math.sin(7 * t));
}
