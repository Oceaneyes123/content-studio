import { studio, mix, ease, ink, paper, teal, mango, indigo, wood } from '../lib/studio.js';
import { room, counter } from '../lib/sets.js';
import { pathMarks } from '../lib/props.js';

const period = 7;
const tau = 2 * Math.PI;
const cycle = (t) => (t + period) % period;
const curtainBearing = 1.24;
const aim = (t) => curtainBearing - 1.20 * (ease(cycle(t), 3.70, 4.94) * (1 - ease(cycle(t), 5.38, 6.61)));
const onCloth = (t) => Math.max(0, Math.cos((aim(t) - curtainBearing) * 1.28)) ** 2;

export function createScene(context) {
  return studio(context, {
    title: 'Bakit gumagalaw ang kurtina?', duration: period, target: [0.12, 1.63, -0.54], eye: [0.28, 2.02, 4.61],
  }, (api) => {
    const { THREE, scene, group, rounded, ball, ring, rod, mesh, world, vector } = api;
    room(api, 'home');
    counter(api, 'low-fan-table', -0.92, 0.58, -0.81, 0.78, 0.68, '#6b837c');

    const stand = group(scene, 'desk-fan', [-0.94, 0.58, -0.85]);
    ball(stand, 'fan-foot', teal, [0, 0.053, 0.022], [0.31, 0.064, 0.28]);
    rounded(stand, 'switch-bar', paper, [0, 0.101, 0.13], [0.26, 0.06, 0.107], 0.028);
    for (const [i, x] of [-0.072, 0, 0.072].entries()) {
      rounded(stand, 'speed-' + i, i === 1 ? mango : '#898875', [x, 0.138, 0.152], [0.041, 0.029, 0.052], 0.01, false);
    }
    rod(stand, 'fan-neck', teal, [0, 0.09, 0], [0, 0.92, 0], 0.085, true);
    ball(stand, 'tilt-hinge', indigo, [0, 0.84, 0], [0.135, 0.12, 0.115]);
    const head = group(stand, 'oscillating-head', [0, 0.99, 0]);
    const cage = group(head, 'wire-cage');
    ball(cage, 'motor-housing', teal, [0, 0, -0.12], [0.22, 0.21, 0.26]);
    for (const [i, z] of [-0.11, 0.052, 0.22].entries()) {
      ring(cage, 'outer-frame-' + i, i === 1 ? teal : ink, [0, 0, z], 0.47, i === 1 ? 0.029 : 0.016);
    }
    for (const radius of [0.25, 0.35]) {
      ring(cage, 'concentric-guard-' + radius, '#455554', [0, 0, 0.231], radius, 0.009);
    }
    for (let i = 0; i < 15; i++) {
      const a = i / 15 * tau;
      const x = Math.cos(a), y = Math.sin(a);
      rod(cage, 'guard-spoke-' + i, '#344640', [x * 0.116, y * 0.116, 0.277], [x * 0.469, y * 0.469, 0.22], 0.0075);
      rod(cage, 'guard-depth-' + i, '#344640', [x * 0.469, y * 0.469, 0.22], [x * 0.469, y * 0.469, -0.11], 0.0075);
    }
    const rotor = group(cage, 'fan-rotor', [0, 0, 0.071]);
    for (let i = 0; i < 3; i++) {
      const blade = group(rotor, 'blade-root-' + i);
      blade.rotation.z = i * tau / 3;
      ball(blade, 'swept-blade-' + i, '#e4ad63', [0.08, 0.253, 0], [0.122, 0.214, 0.031]).rotation.z = -0.45;
    }
    ball(cage, 'hub', teal, [0, 0, 0.274], [0.119, 0.119, 0.037]);
    ball(cage, 'hub-medallion', paper, [0, 0, 0.31], [0.068, 0.068, 0.012], false);
    const outlet = group(cage, 'air-outlet', [0, 0, 0.31]);
    const streams = [0, 1, 2].map((i) => pathMarks(api, scene, 'air-path-' + i, i === 1 ? '#304b51' : '#435767', 7, 0.029));

    const curtain = group(scene, 'gingham-curtain', [1.0, 2.88, -0.92]);
    rod(curtain, 'curtain-rod', wood, [-0.94, 0.072, 0], [0.94, 0.072, 0], 0.032, true);
    for (const s of [-1, 1]) ball(curtain, 'rod-finial-' + s, wood, [s * 0.95, 0.072, 0], [0.071, 0.071, 0.071]);
    for (let i = 0; i < 9; i++) {
      ring(curtain, 'brass-loop-' + i, '#a87b46', [-0.80 + i * 0.20, 0.002, 0], 0.072, 0.012).rotation.y = Math.PI / 2;
    }
    const cols = 56, rows = 56;
    const geometry = new THREE.PlaneGeometry(1.60, 1.77, cols, rows);
    const positions = geometry.attributes.position;
    const colors = [];
    const clothPalette = ['#f5d69e', '#d78964', '#aa5849', '#995748'].map((c) => new THREE.Color(c));
    for (let r = 0; r <= rows; r++) {
      for (let c = 0; c <= cols; c++) {
        const stripe = Number(Math.floor(c / 4) % 2 === 1) + Number(Math.floor(r / 5) % 2 === 1);
        colors.push(...clothPalette[r <= 2 || r >= 53 ? 3 : stripe].toArray());
      }
    }
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    const cloth = api.material('#fff0cd').clone();
    cloth.onBeforeCompile = api.material('#fff0cd').onBeforeCompile;
    cloth.vertexColors = true;
    const surface = mesh(curtain, 'deforming-fabric', geometry, cloth);
    surface.frustumCulled = false;
    // Draw a contrasting hem along the actual deformed fabric edge.
    const hem = Array.from({ length: 20 }, (_, i) =>
      rod(curtain, 'hem-' + i, '#984c40', [0, 0, 0], [0.1, 0, 0], 0.009));

    function fabric(u, v, t, force) {
      const wave = Math.sin(tau * (2 * t / period - u * 1.30 - v * 0.70));
      const pleat = Math.cos(u * tau * 8);
      return [
        mix(-0.8, 0.8, u) + v ** 1.45 * force * (0.30 + 0.11 * wave),
        -0.064 - 1.73 * v + v * v * force * (0.40 + 0.15 * wave),
        (0.018 + v * 0.049) * pleat + v ** 1.25 * force * (0.63 + 0.16 * wave),
      ];
    }
    return (t) => {
      const angle = aim(t);
      const force = onCloth(t - 0.25);
      head.rotation.y = angle;
      rotor.rotation.z = -tau * 30 * cycle(t) / period;
      for (let r = 0; r <= rows; r++) {
        for (let c = 0; c <= cols; c++) {
          positions.setXYZ(r * (cols + 1) + c, ...fabric(c / cols, r / rows, t, force));
        }
      }
      positions.needsUpdate = true;
      geometry.computeVertexNormals();
      hem.forEach((line, i) => api.track(line,
        vector(fabric(i / hem.length, 1, t, force)), vector(fabric((i + 1) / hem.length, 1, t, force)), 0.009));
      const source = world(outlet);
      // Use the real outlet direction. When the fan turns away, its traces miss the fabric.
      const trace = (u, strand) => {
        const lane = strand - 1;
        return [
          source.x + Math.sin(angle) * u * 1.82,
          source.y + lane * 0.14 + Math.sin(u * 3.2 + lane * 0.41) * 0.12 + u * 0.18,
          source.z + Math.cos(angle) * u * 1.82 + lane * 0.07,
        ];
      };
      streams.forEach((stream, i) => {
        stream.path.visible = t >= 1.83 && t < 6.17;
        const length = t < 2.18 ? mix(0.34, 1, ease(t, 1.83, 2.18)) : 1;
        stream.at((u) => trace(u * length, i), (cycle(t) * 2.3) % 1, 0.72);
      });
      const reveal = ease(t, 0.63, 1.77) * (1 - ease(t, 6.21, 6.91));
      return {
        eye: [mix(1.02, -0.27, reveal), mix(2.16, 2.19, reveal), mix(3.88, 7.39, reveal)],
        focus: [mix(1.02, -0.13, reveal), mix(1.95, 1.69, reveal), -0.61],
        fanAngle: angle, force, source: source.toArray(), traceEnd: trace(1, 1),
        fabricHem: fabric(0.54, 1, t, force),
        header: fabric(0.54, 0, t, force),
      };
    };
  });
}
