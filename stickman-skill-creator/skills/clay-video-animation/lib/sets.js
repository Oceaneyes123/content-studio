import { paper, teal, mango, tomato, wood, randomSequence } from './studio.js';

export function room(api, style) {
  const { scene, group, box, rod, rounded, material, ball } = api;
  const home = style === 'home';
  const shop = style === 'checkout';
  const colors = home ? ['#d5a978', '#e0b68a', '#a66957'] :
    shop ? ['#b88277', '#ba8b86', '#646276'] : ['#c69b73', '#ddae7b', '#977156'];
  const [wall, line, floor] = colors;
  const set = group(scene, 'room');
  box(set, 'ground', floor, [0, -0.056, 0], [24, 0.1, 18]);
  box(set, 'back-wall', wall, [0, 3.3, -2.43], [15, 7, 0.15]);
  box(set, 'painted-dado', home ? '#8d8171' : shop ? '#796977' : '#5e8174', [0, 0.72, -2.326], [15, 1.44, 0.07]);
  box(set, 'dado-rail', wood, [0, 1.46, -2.28], [15, 0.08, 0.1]);
  for (let i = -8; i <= 8; i++) {
    box(set, 'floor-long-' + i, '#a58171', [i * 0.8, 0.001, 0], [0.018, 0.003, 16]);
    box(set, 'floor-cross-' + i, '#a58171', [0, 0.001, i * 0.8], [16, 0.003, 0.018]);
  }
  const rng = randomSequence(home ? 27 : shop ? 71 : 193);
  for (let i = 0; i < 58; i++) {
    box(set, 'paint-fleck-' + i, line, [rng() * 8 - 4, rng() * 4 + 1.55, -2.34],
      [0.014 + rng() * 0.09, 0.011 + rng() * 0.016, 0.021]);
  }
  if (home) {
    box(set, 'window-trim', '#775142', [0.94, 2.31, -2.19], [2.53, 2.59, 0.16], true);
    box(set, 'outside-light', material('#f1cc8d', true), [0.94, 2.31, -2.085], [2.31, 2.32, 0.04]);
    for (let i = 0; i < 10; i++) {
      const slat = box(set, 'jalousie-' + i, i % 2 ? '#b5bd97' : '#cbd0af',
        [0.94, 1.24 + i * 0.235, -2.04], [2.30, 0.173, 0.065]);
      slat.rotation.x = -0.34;
    }
    box(set, 'window-mullion', wood, [0.94, 2.31, -1.975], [0.07, 2.35, 0.10]);
    box(set, 'windowsill', '#a96144', [0.94, 1.08, -1.91], [2.73, 0.10, 0.44]);
    rounded(set, 'wall-switch', paper, [-1.85, 1.91, -2.29], [0.19, 0.28, 0.06], 0.02);
    box(set, 'switch-lever', wood, [-1.85, 1.91, -2.24], [0.047, 0.065, 0.035]);
    return;
  }

  for (const [row, y] of [2.18, 3.02].entries()) {
    box(set, 'shelf-plank-' + row, '#77564c', [0, y, -2.05], [7, 0.11, 0.47], true);
    box(set, 'shelf-edge-' + row, '#b48662', [0, y + 0.043, -1.804], [7, 0.045, 0.03]);
    for (let i = 0; i < 17; i++) {
      if (rng() < 0.25) continue;
      const h = 0.23 + rng() * 0.34;
      const x = i * 0.39 - 3.2;
      const color = ['#909778', '#c6a473', '#b0806c', '#85928a'][i % 4];
      rounded(set, 'shelf-stock-' + row + '-' + i, color, [x, y + 0.06 + h / 2, -1.99], [0.26, h, 0.25], 0.036, false);
      box(set, 'stock-paper-' + row + '-' + i, '#c7ae8c', [x, y + h * 0.58, -1.855], [0.23, h * 0.42, 0.014]);
    }
  }
  if (!shop) {
    for (const [i, x] of [-2.47, -2.11, 2.38, 2.73].entries()) {
      rod(set, 'sachet-string-' + i, '#704b42', [x, 2.65, -1.65], [x, 4.51, -1.65], 0.016);
      for (let j = 0; j < 5; j++) {
        rounded(set, 'sachet-' + i + '-' + j, i % 2 ? '#889875' : '#d5ae74',
          [x, 2.79 + j * 0.27, -1.64], [0.21, 0.20, 0.045], 0.03, false);
        box(set, 'sachet-seal-' + i + '-' + j, '#e5c396', [x, 2.85 + j * 0.27, -1.609], [0.18, 0.026, 0.011]);
      }
    }
  }
}

export function counter(api, id, x, height, z, width, depth, color = teal) {
  const { scene, group, rounded, box, shadow } = api;
  const unit = group(scene, id, [x, 0, z]);
  shadow(unit, 0, 0, width * 0.55, depth * 0.58);
  rounded(unit, 'cabinet', color, [0, (height - 0.14) / 2, 0], [width - 0.10, height - 0.14, depth - 0.09], 0.065);
  rounded(unit, 'countertop', wood, [0, height - 0.065, 0], [width, 0.105, depth], 0.038);
  for (let i = 0; i < 7; i++) {
    box(unit, 'rib-' + i, '#438582', [(i - 3) * (width - 0.20) / 7, height * 0.41, depth / 2 - 0.041],
      [0.027, height * 0.71, 0.025]);
  }
  return unit;
}

export function snack(api, parent, name, at) {
  const { group, rounded, ball, box } = api;
  const pack = group(parent, name, at);
  rounded(pack, 'wrapper', mango, [0, 0, 0], [0.31, 0.44, 0.125], 0.045);
  for (const s of [-1, 1]) {
    rounded(pack, 'crimp-' + s, tomato, [0, s * 0.184, 0], [0.31, 0.052, 0.134], 0.016, false);
    for (let i = -4; i <= 4; i++) {
      box(pack, 'seal-' + s + '-' + i, '#a85743', [i * 0.03, s * 0.184, 0.073], [0.007, 0.030, 0.009]);
    }
  }
  ball(pack, 'wrapper-medallion', paper, [0, -0.006, 0.067], [0.103, 0.100, 0.015], false);
  rounded(pack, 'biscuit-emblem', '#9b6138', [0, 0, 0.082], [0.117, 0.066, 0.012], 0.018, false).rotation.z = -0.22;
  return pack;
}
