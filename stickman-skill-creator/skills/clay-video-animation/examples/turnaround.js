import { studio, ease, mix, teal, mango, tomato } from '../lib/studio.js';
import { performer, blinkAt } from '../lib/cast.js';
import { room } from '../lib/sets.js';

export function createScene(context) {
  return studio(context, {
    title: 'Clay Video Animation cast turnaround', duration: 5, target: [0, 1.16, 0.03], eye: [0, 1.73, 5.52],
  }, (api) => {
    room(api, 'market');
    const people = [
      performer(api, 'vendor', 'vendor', [-0.95, 0, -0.17], 0.12),
      performer(api, 'shopper', 'shopper', [0, 0, 0.32]),
      performer(api, 'clerk', 'clerk', [0.95, 0, -0.18], -0.16),
    ];
    const pins = [teal, tomato, mango];
    people.forEach((p, i) => api.box(api.scene, 'cast-mark-' + i, pins[i], [p.root.position.x, 0.009, 0.73], [0.34, 0.011, 0.045]));
    return (t) => {
      const turn = ease(t, 0.54, 4.48);
      people.forEach((p, i) => {
        p.pose({
          gaze: [0.36, 1.95, 3],
          attention: ease(t, 0.45 + i * 0.18, 0.57 + i * 0.18),
          headFollow: ease(t, 0.56 + i * 0.18, 0.82 + i * 0.18),
          expression: mix(-0.42 + i * 0.25, 0.73 - i * 0.3, ease(t, 2.61, 3.10)),
          blink: blinkAt(t, 1.36 + 0.59 * i),
          reach: i === 1 ? [0.36, mix(0.7, 1.29, ease(t, 2.30, 2.74)), 0.63] : undefined,
        });
      });
      return {
        eye: [Math.sin(turn * 1.05 - 0.43) * 7.76, 1.78, Math.cos(turn * 1.05 - 0.43) * 7.76],
        performers: people.map((p) => p.sample()),
      };
    };
  });
}
