import { ink, paper, teal, mango, wood } from './studio.js';

const digits = ['abcdef', 'bc', 'abdeg', 'abcdg', 'bcfg', 'acdfg', 'acdefg', 'abc', 'abcdefg', 'abcdfg'];
const layout = [
  ['a', 0, 0.092, 0.084, 0.022], ['b', 0.050, 0.047, 0.022, 0.071],
  ['c', 0.050, -0.047, 0.022, 0.071], ['d', 0, -0.092, 0.084, 0.022],
  ['e', -0.050, -0.047, 0.022, 0.071], ['f', -0.050, 0.047, 0.022, 0.071],
  ['g', 0, 0, 0.084, 0.022],
];

export function numberDisplay(api, parent, name, at, color = paper) {
  const { group, rounded, box, material } = api;
  const output = group(parent, name, at);
  rounded(output, 'display-bezel', ink, [0, 0, 0], [0.526, 0.273, 0.023], 0.04, false);
  const lit = material(color, true);
  const unlit = material('#493b39', true);
  const columns = [-0.149, 0, 0.149].map((x, i) =>
    layout.map(([id, dx, y, w, h]) => [
      id, box(output, 'digit-' + i + '-' + id, unlit, [x + dx, y, 0.026], [w, h, 0.009]),
    ]));
  return {
    output,
    set(value) {
      const text = String(value).padStart(3, ' ');
      columns.forEach((segments, i) => {
        const enabled = digits[Number.parseInt(text[i], 10)] || '';
        for (const [id, segment] of segments) segment.material = enabled.includes(id) ? lit : unlit;
      });
    },
  };
}

export function scaleProp(api, at) {
  const { scene, group, rounded, ball } = api;
  const scale = group(scene, 'digital-scale', at);
  rounded(scale, 'scale-body', teal, [0, 0.16, 0], [1.17, 0.30, 0.73], 0.08);
  rounded(scale, 'weighing-platform', '#687575', [0, 0.34, -0.045], [0.99, 0.065, 0.655], 0.048);
  rounded(scale, 'platform-inset', '#b9b4a0', [0, 0.375, -0.045], [0.90, 0.022, 0.59], 0.035, false);
  const readout = numberDisplay(api, scale, 'grams', [0.06, 0.147, 0.398]);
  const button = ball(scale, 'tare-button', mango, [-0.393, 0.15, 0.410], [0.083, 0.045, 0.035]);
  const surface = group(scale, 'jar-contact', [0, 0.400, -0.045]);
  const tare = group(button, 'tare-contact', [0, 0, 1.08]);
  return { scale, readout, button, surface, tare };
}

export function cutJar(api, parent) {
  const { THREE, group, mesh, rod, rounded } = api;
  const jar = group(parent, 'cutaway-jar');
  const r = 0.32, h = 0.65, angle = 0.95;
  const glass = '#87ada0';
  const jarWall = new THREE.CylinderGeometry(r, r, h, 42, 1, true, angle, 2 * Math.PI - angle * 2);
  mesh(jar, 'glass-wall', jarWall, glass, [0, h / 2, 0]);
  for (const y of [0.036, h - 0.026]) {
    const rim = new THREE.TorusGeometry(r, 0.025, 8, 48, 2 * Math.PI - angle * 2);
    const arc = mesh(jar, 'glass-rim-' + y, rim, teal, [0, y, 0]);
    arc.rotation.set(-Math.PI / 2, 0, angle - Math.PI / 2);
  }
  mesh(jar, 'weighted-glass-base', new THREE.CylinderGeometry(r, r * 0.97, 0.063, 36),
    '#5d8c83', [0, 0.032, 0], undefined, true);
  for (const s of [-1, 1]) {
    const x = s * r * Math.sin(angle), z = r * Math.cos(angle);
    rod(jar, 'cut-edge-' + s, mango, [x, 0.023, z], [x, h - 0.012, z], 0.016);
    rounded(jar, 'exposed-cut-face-' + s, paper, [x, h / 2, z + 0.005], [0.043, h - 0.052, 0.029], 0.012, false);
    for (let i = 0; i < 11; i++) {
      const y = 0.076 + i * 0.049;
      rod(jar, 'hatch-' + s + '-' + i, wood,
        [x - 0.013, y - 0.009, z + 0.034], [x + 0.013, y + 0.009, z + 0.034], 0.0035);
    }
  }
  return jar;
}

export function pathMarks(api, parent, name, color, count, radius) {
  const { group, rod, vector, track } = api;
  const path = group(parent, name);
  const marks = Array.from({ length: count }, (_, i) => rod(path, 'dash-' + i, color, [0, 0, 0], [0, 1, 0], radius));
  return {
    path,
    at(curve, phase = 0, taper = 0) {
      marks.forEach((mark, i) => {
        const u = ((i + phase) / count) % 1;
        track(mark, vector(curve(u)), vector(curve(u + 0.54 / count)), radius * (1 - taper * u));
      });
    },
  };
}
