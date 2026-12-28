import { mountStorybookScene } from '../../renderer.js';
import { createScene } from '../../../../skills/storybook-toon-stickman/lib/index.js';

export function createFilm(canvas) {
  return mountStorybookScene(canvas, createScene, { envPreset: 'makulay-day' });
}
