export function expression(r, { gaze = 0, lid = 0, brow = 0, jaw = 0 }) {
  for (const side of ["L", "R"]) {
    r["pupil" + side].position.x = 0.014 * gaze;
    const coverage = Math.max(0, Math.min(1, lid));
    r["lid" + side].scale.y = Math.max(0.01, coverage);
    r["lid" + side].position.y = 0.038 * (1 - coverage);
    r["brow" + side].rotation.z = (side === "L" ? 1 : -1) * brow;
  }
  r.mouth.scale.y = 1 + jaw;
}
