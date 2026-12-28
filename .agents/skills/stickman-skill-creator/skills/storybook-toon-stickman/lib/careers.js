/**
 * Storybook Toon Stickman — Multi-Career Character Kit.
 *
 * Builds 6 distinct, expressive career characters (plus `villager` default)
 * on top of `createStorybookStickman`, inheriting:
 *   - Full 8-expression facial rig (`lib/expressions.js`), eye gaze & auto-blink
 *   - Complete FK joint hierarchy (`hips -> spine -> chest -> neck -> head`, limbs)
 *   - Crisp `#12131A` inverted-hull `BackSide` ink outlines & warm Fresnel rim glow
 *   - Grounded soles flush at `y = 0` & PBR material contrast (`lib/materials.js`)
 *
 * Exports:
 *   - `CAREER_NAMES`
 *   - `CAREER_PRESETS`
 *   - `createCareerStickman(THREE, { career, materials, ...opts })`
 */

import {
  createStorybookStickman,
  addWithFx,
} from '../../../sandbox/storybook-toon-stickman.js';
import { createStorybookMaterialLibrary } from './materials.js';

export const CAREER_NAMES = [
  'villager',
  'chef',
  'doctor',
  'firefighter',
  'engineer',
  'police',
  'astronaut',
  'teacher',
  'scientist',
  'pilot',
  'artist',
];

export const CAREER_PRESETS = {
  villager: {
    id: 'villager',
    label: 'VILLAGER',
    title: 'Storybook Villager',
    defaultGender: 'male',
    defaultExpression: 'happy',
    showMustache: true,
    eyeColor: '#1FA3A3',
    accentColor: '#3A7EC2',
  },
  chef: {
    id: 'chef',
    label: 'CHEF',
    title: 'Master Chef',
    defaultGender: 'male',
    defaultExpression: 'happy',
    showMustache: true,
    eyeColor: '#C6822A',
    accentColor: '#C93138',
  },
  doctor: {
    id: 'doctor',
    label: 'DOCTOR',
    title: 'Friendly Doctor',
    defaultGender: 'male',
    defaultExpression: 'happy',
    showMustache: false,
    eyeColor: '#1FA3A3',
    accentColor: '#1F8A8C',
  },
  firefighter: {
    id: 'firefighter',
    label: 'FIREFIGHTER',
    title: 'Brave Firefighter',
    defaultGender: 'male',
    defaultExpression: 'determined',
    showMustache: true,
    eyeColor: '#7A4E2A',
    accentColor: '#CC2929',
  },
  engineer: {
    id: 'engineer',
    label: 'ENGINEER',
    title: 'Construction Engineer',
    defaultGender: 'male',
    defaultExpression: 'wink',
    showMustache: false,
    eyeColor: '#3A7CC2',
    accentColor: '#F06E1B',
  },
  police: {
    id: 'police',
    label: 'POLICE',
    title: 'Town Police Officer',
    defaultGender: 'male',
    defaultExpression: 'skeptical',
    showMustache: true,
    eyeColor: '#2E66B8',
    accentColor: '#1F355E',
  },
  astronaut: {
    id: 'astronaut',
    label: 'ASTRONAUT',
    title: 'Space Explorer',
    defaultGender: 'male',
    defaultExpression: 'surprised',
    showMustache: false,
    eyeColor: '#3C8AF0',
    accentColor: '#2668C8',
  },
  teacher: {
    id: 'teacher',
    label: 'TEACHER',
    title: 'Kind Teacher',
    defaultGender: 'female',
    defaultExpression: 'happy',
    showMustache: false,
    eyeColor: '#5B8A5E',
    accentColor: '#8C2D42',
    hairStyle: 'bun',
    hairColor: '#6B3E26',
    hairAccentColor: '#D9A441',
    lowerStyle: 'skirt',
    skirtColor: '#243456',
  },
  scientist: {
    id: 'scientist',
    label: 'SCIENTIST',
    title: 'Bright Scientist',
    defaultGender: 'female',
    defaultExpression: 'surprised',
    showMustache: false,
    eyeColor: '#299E86',
    accentColor: '#7B4FA3',
    hairStyle: 'ponytail',
    hairColor: '#A64B2A',
    hairAccentColor: '#7B4FA3',
    lowerStyle: 'pants',
  },
  pilot: {
    id: 'pilot',
    label: 'PILOT',
    title: 'Captain Pilot',
    defaultGender: 'female',
    defaultExpression: 'wink',
    showMustache: false,
    eyeColor: '#3A6FC2',
    accentColor: '#1C2F54',
    hairStyle: 'bob',
    hairColor: '#1E1A24',
    hairAccentColor: '#C93138',
    lowerStyle: 'pants',
  },
  artist: {
    id: 'artist',
    label: 'ARTIST',
    title: 'Creative Artist',
    defaultGender: 'female',
    defaultExpression: 'joyClosed',
    showMustache: false,
    eyeColor: '#7A54B8',
    accentColor: '#C93138',
    hairStyle: 'pigtails',
    hairColor: '#D9A94C',
    hairAccentColor: '#C93138',
    lowerStyle: 'skirt',
    skirtColor: '#3E6294',
  },
};

// ---------------------------------------------------------------------------
// Canvas Uniform Texture Helpers (aligned with torsoGeo Lathe UV:
// y = -0.025 bottom [canvas h] .. 0.496 top [canvas 0], u = 0.5 front [+Z])
// ---------------------------------------------------------------------------

function makeTorsoCanvas(THREE, drawFn) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const yToC = (y) => (1 - THREE.MathUtils.clamp((y + 0.025) / 0.521, 0, 1)) * h;
  const fx = w * 0.5;
  drawFn(ctx, w, h, fx, yToC);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawClothWeave(ctx, w, h, alpha = 0.026) {
  ctx.fillStyle = `rgba(0,0,0,${alpha})`;
  for (let x = 0; x < w; x += 12) ctx.fillRect(x, 0, 2, h);
  ctx.fillStyle = `rgba(255,255,255,${alpha * 0.9})`;
  for (let y = 0; y < h; y += 16) ctx.fillRect(0, y, w, 2);
}

function makeChefTexture(THREE) {
  return makeTorsoCanvas(THREE, (ctx, w, h, fx, yToC) => {
    const waistY = yToC(0.135);

    // Crisp white double-breasted chef jacket
    const g = ctx.createLinearGradient(0, 0, 0, waistY);
    g.addColorStop(0.0, '#FFFFFF');
    g.addColorStop(0.6, '#F5F5F7');
    g.addColorStop(1.0, '#E2E4E9');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, waistY + 8);
    drawClothWeave(ctx, w, waistY, 0.02);

    // Charcoal-slate chef pants under apron edge
    const pg = ctx.createLinearGradient(0, waistY, 0, h);
    pg.addColorStop(0.0, '#363B47');
    pg.addColorStop(1.0, '#20242D');
    ctx.fillStyle = pg;
    ctx.fillRect(0, waistY, w, h - waistY);

    // White apron front panel wrapping cleanly down over pants
    ctx.fillStyle = '#F7F8FA';
    ctx.fillRect(fx - 180, waistY - 12, 360, h - waistY + 12);
    ctx.strokeStyle = 'rgba(18, 19, 26, 0.25)';
    ctx.lineWidth = 4;
    ctx.strokeRect(fx - 180, waistY - 12, 360, h - waistY + 18);

    // Subtle apron waist tie band
    ctx.fillStyle = '#D8DCE4';
    ctx.fillRect(0, waistY - 10, w, 22);
    ctx.strokeStyle = 'rgba(18,19,26,0.32)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, waistY - 10); ctx.lineTo(w, waistY - 10);
    ctx.moveTo(0, waistY + 12); ctx.lineTo(w, waistY + 12);
    ctx.stroke();

    // Double-breasted diagonal lapel overlap seam
    ctx.strokeStyle = 'rgba(18, 19, 26, 0.35)';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(fx - 72, yToC(0.46));
    ctx.lineTo(fx + 56, yToC(0.37));
    ctx.lineTo(fx + 56, waistY - 12);
    ctx.stroke();

    // Twin vertical rows of dark chef buttons
    const btnYs = [0.355, 0.295, 0.235, 0.175];
    for (const by of btnYs) {
      for (const bx of [fx - 42, fx + 42]) {
        const cy = yToC(by);
        ctx.fillStyle = 'rgba(0,0,0,0.22)';
        ctx.beginPath(); ctx.arc(bx, cy + 3, 12, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#242731';
        ctx.beginPath(); ctx.arc(bx, cy, 11, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.28)';
        ctx.beginPath(); ctx.arc(bx - 3, cy - 3, 3.2, 0, Math.PI * 2); ctx.fill();
      }
    }

    // Subtle side stitch seams
    ctx.strokeStyle = 'rgba(18,19,26,0.16)';
    ctx.lineWidth = 3;
    for (const sx of [w * 0.25, w * 0.75]) {
      ctx.beginPath(); ctx.moveTo(sx, 0); ctx.lineTo(sx, waistY); ctx.stroke();
    }
  });
}

function makeDoctorTexture(THREE) {
  return makeTorsoCanvas(THREE, (ctx, w, h, fx, yToC) => {
    const waistY = yToC(0.13);

    // White lab coat base across torso
    const g = ctx.createLinearGradient(0, 0, 0, waistY);
    g.addColorStop(0.0, '#FFFFFF');
    g.addColorStop(0.55, '#F4F7FA');
    g.addColorStop(1.0, '#DDE4EC');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, waistY + 6);
    drawClothWeave(ctx, w, waistY, 0.018);

    // Dark charcoal trousers below coat hem
    ctx.fillStyle = '#2B333E';
    ctx.fillRect(0, waistY, w, h - waistY);

    // Open lab coat lower tails wrapping sides/back
    ctx.fillStyle = '#EEF2F7';
    ctx.fillRect(0, waistY, fx - 64, 72);
    ctx.fillRect(fx + 64, waistY, w - (fx + 64), 72);
    ctx.strokeStyle = 'rgba(18,19,26,0.32)';
    ctx.lineWidth = 4;
    ctx.strokeRect(0, waistY - 2, fx - 64, 74);
    ctx.strokeRect(fx + 64, waistY - 2, w - (fx + 64), 74);

    // Teal scrub shirt revealed in center opening!
    ctx.fillStyle = '#1F8A8C';
    ctx.beginPath();
    ctx.moveTo(fx - 92, 0);
    ctx.lineTo(fx + 92, 0);
    ctx.lineTo(fx + 62, waistY + 4);
    ctx.lineTo(fx - 62, waistY + 4);
    ctx.closePath();
    ctx.fill();

    // Scrub V-neck collar trim
    ctx.strokeStyle = '#156668';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(fx - 54, yToC(0.475));
    ctx.lineTo(fx, yToC(0.395));
    ctx.lineTo(fx + 54, yToC(0.475));
    ctx.stroke();

    // Lab coat notched lapels outlining the scrub opening
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(18,19,26,0.38)';
    ctx.lineWidth = 4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(fx + s * 86, yToC(0.48));
      ctx.lineTo(fx + s * 138, yToC(0.39));
      ctx.lineTo(fx + s * 112, yToC(0.36));
      ctx.lineTo(fx + s * 142, yToC(0.31));
      ctx.lineTo(fx + s * 62, yToC(0.14));
      ctx.lineTo(fx + s * 62, waistY + 6);
      ctx.lineTo(fx + s * 86, yToC(0.48));
      ctx.fill();
      ctx.stroke();
    }

    // Left chest coat pocket with blue & red pens + ID badge!
    const px = fx + 108;
    const py = yToC(0.305);
    // Pen barrels peeking above pocket
    ctx.fillStyle = '#2B62B8';
    ctx.fillRect(px - 18, py - 24, 10, 28);
    ctx.fillStyle = '#D93B3B';
    ctx.fillRect(px - 2, py - 28, 10, 32);
    // Pocket cloth
    ctx.fillStyle = '#E8EEF5';
    ctx.fillRect(px - 32, py, 64, 58);
    ctx.strokeStyle = 'rgba(18,19,26,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(px - 32, py, 64, 58);

    // Clipped hospital ID badge on right chest
    const bx = fx - 128;
    const by = yToC(0.315);
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(bx - 22, by, 44, 34);
    ctx.strokeStyle = '#1F8A8C';
    ctx.lineWidth = 3;
    ctx.strokeRect(bx - 22, by, 44, 34);
    ctx.fillStyle = '#1F8A8C';
    ctx.fillRect(bx - 16, by + 6, 14, 16);
    ctx.fillStyle = '#8FA0B0';
    ctx.fillRect(bx + 2, by + 8, 16, 4);
    ctx.fillRect(bx + 2, by + 16, 14, 4);
  });
}

function makeFirefighterTexture(THREE) {
  return makeTorsoCanvas(THREE, (ctx, w, h, fx, yToC) => {
    const waistY = yToC(0.11);

    // Heavy matte navy-charcoal turnout coat
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#32384A');
    g.addColorStop(0.55, '#262B38');
    g.addColorStop(1.0, '#1B1F29');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);
    drawClothWeave(ctx, w, h, 0.032);

    // High-visibility yellow & silver reflective safety bands (front, sides, back!)
    const drawReflectiveBand = (yTop, bandH) => {
      ctx.fillStyle = '#E8DF38';
      ctx.fillRect(0, yTop, w, bandH);
      ctx.fillStyle = '#E4EAF2';
      ctx.fillRect(0, yTop + bandH * 0.30, w, bandH * 0.40);
      ctx.strokeStyle = 'rgba(18,19,26,0.42)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, yTop); ctx.lineTo(w, yTop);
      ctx.moveTo(0, yTop + bandH); ctx.lineTo(w, yTop + bandH);
      ctx.stroke();
    };
    drawReflectiveBand(yToC(0.325), 34);
    drawReflectiveBand(yToC(0.165), 36);

    // Vertical storm flap down the front center
    ctx.fillStyle = '#202430';
    ctx.fillRect(fx - 26, yToC(0.47), 52, h - yToC(0.47));
    ctx.strokeStyle = '#12131A';
    ctx.lineWidth = 4;
    ctx.strokeRect(fx - 26, yToC(0.47), 52, h - yToC(0.47));

    // Metallic clasp buckles down the storm flap
    for (const cy of [0.36, 0.255, 0.145]) {
      const y = yToC(cy);
      ctx.fillStyle = '#AEB8C7';
      ctx.fillRect(fx - 22, y - 10, 44, 20);
      ctx.strokeStyle = '#12131A';
      ctx.lineWidth = 3;
      ctx.strokeRect(fx - 22, y - 10, 44, 20);
      ctx.fillStyle = '#5B6475';
      ctx.fillRect(fx - 12, y - 5, 24, 10);
    }

    // Reinforced dark pants edge below coat hem
    ctx.fillStyle = '#161922';
    ctx.fillRect(0, waistY + 42, w, h - waistY);

    // Yellow reflective trouser accent stripe
    ctx.fillStyle = '#D5CC32';
    ctx.fillRect(0, h - 38, w, 12);
  });
}

function makeEngineerTexture(THREE) {
  return makeTorsoCanvas(THREE, (ctx, w, h, fx, yToC) => {
    const waistY = yToC(0.13);

    // Blue cotton work shirt base
    const sg = ctx.createLinearGradient(0, 0, 0, waistY);
    sg.addColorStop(0.0, '#4571A8');
    sg.addColorStop(0.6, '#355C8C');
    sg.addColorStop(1.0, '#27466B');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, waistY + 8);
    drawClothWeave(ctx, w, waistY, 0.025);

    // Rugged slate-navy work pants
    ctx.fillStyle = '#2B3648';
    ctx.fillRect(0, waistY, w, h - waistY);

    // Neon-orange high-visibility safety vest wrapping torso (open V-neck in front!)
    ctx.fillStyle = '#F06E1B';
    ctx.fillRect(0, yToC(0.455), w, waistY - yToC(0.455) + 4);

    // Reveal blue shirt V-front & zipper edge
    ctx.fillStyle = '#355C8C';
    ctx.beginPath();
    ctx.moveTo(fx - 86, yToC(0.46));
    ctx.lineTo(fx + 86, yToC(0.46));
    ctx.lineTo(fx + 10, yToC(0.28));
    ctx.lineTo(fx - 10, yToC(0.28));
    ctx.closePath();
    ctx.fill();

    // Front black vest zipper
    ctx.fillStyle = '#20242E';
    ctx.fillRect(fx - 7, yToC(0.285), 14, waistY - yToC(0.285) + 4);

    // Reflective silver horizontal stripes on vest
    for (const ry of [0.225, 0.165]) {
      const y = yToC(ry);
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(0, y, w, 24);
      ctx.fillStyle = '#C6D0DE';
      ctx.fillRect(0, y + 8, w, 8);
      ctx.strokeStyle = 'rgba(18,19,26,0.28)';
      ctx.lineWidth = 2;
      ctx.strokeRect(0, y, w, 24);
    }

    // Twin vertical reflective stripes over shoulders (front + back)
    for (const vx of [fx - 105, fx + 81, 80, w - 104]) {
      ctx.fillStyle = '#E2E8F0';
      ctx.fillRect(vx, yToC(0.455), 24, yToC(0.225) - yToC(0.455));
      ctx.strokeStyle = 'rgba(18,19,26,0.26)';
      ctx.lineWidth = 2;
      ctx.strokeRect(vx, yToC(0.455), 24, yToC(0.225) - yToC(0.455));
    }

    // Dark edging trim along vest front & bottom hem
    ctx.strokeStyle = '#1E2430';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(0, waistY + 2);
    ctx.lineTo(w, waistY + 2);
    ctx.stroke();
  });
}

function makePoliceTexture(THREE) {
  return makeTorsoCanvas(THREE, (ctx, w, h, fx, yToC) => {
    const waistY = yToC(0.13);

    // Crisp navy-blue police shirt
    const g = ctx.createLinearGradient(0, 0, 0, waistY);
    g.addColorStop(0.0, '#2A477A');
    g.addColorStop(0.6, '#1F355E');
    g.addColorStop(1.0, '#162747');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, waistY + 8);
    drawClothWeave(ctx, w, waistY, 0.025);

    // Dark navy duty trousers
    ctx.fillStyle = '#141D32';
    ctx.fillRect(0, waistY, w, h - waistY);

    // Shirt collar points + dark navy uniform tie!
    ctx.fillStyle = '#141B2E';
    ctx.beginPath();
    ctx.moveTo(fx - 16, yToC(0.455));
    ctx.lineTo(fx + 16, yToC(0.455));
    ctx.lineTo(fx + 22, yToC(0.205));
    ctx.lineTo(fx, yToC(0.17));
    ctx.lineTo(fx - 22, yToC(0.205));
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#0D1220';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Tie knot
    ctx.fillStyle = '#1A233B';
    ctx.beginPath();
    ctx.moveTo(fx - 22, yToC(0.47));
    ctx.lineTo(fx + 22, yToC(0.47));
    ctx.lineTo(fx + 16, yToC(0.435));
    ctx.lineTo(fx - 16, yToC(0.435));
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Brass tie bar
    ctx.fillStyle = '#E8BE48';
    ctx.fillRect(fx - 20, yToC(0.295), 40, 8);

    // Buttoned uniform shirt chest pockets
    for (const s of [-1, 1]) {
      const px = fx + s * 102;
      const py = yToC(0.315);
      ctx.fillStyle = '#1A2E54';
      ctx.fillRect(px - 34, py, 68, 60);
      ctx.strokeStyle = 'rgba(12,18,32,0.55)';
      ctx.lineWidth = 3;
      ctx.strokeRect(px - 34, py, 68, 60);
      // Pocket flap
      ctx.fillStyle = '#243C6B';
      ctx.fillRect(px - 36, py, 72, 20);
      ctx.strokeRect(px - 36, py, 72, 20);
      // Gold pocket button
      ctx.fillStyle = '#E8BE48';
      ctx.beginPath(); ctx.arc(px, py + 11, 5, 0, Math.PI * 2); ctx.fill();
    }

    // Subtle crisp collar crease lines
    ctx.fillStyle = '#2C4B82';
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(fx + s * 14, yToC(0.47));
      ctx.lineTo(fx + s * 98, yToC(0.465));
      ctx.lineTo(fx + s * 66, yToC(0.415));
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(12,18,32,0.45)';
      ctx.lineWidth = 3;
      ctx.stroke();
    }
  });
}

function makeAstronautTexture(THREE) {
  return makeTorsoCanvas(THREE, (ctx, w, h, fx, yToC) => {
    const waistY = yToC(0.13);

    // Puffy white EVA spacesuit torso
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, '#FFFFFF');
    g.addColorStop(0.65, '#F0F3F8');
    g.addColorStop(1.0, '#D4DCE8');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // Quilted subtle horizontal suit seam lines
    ctx.strokeStyle = 'rgba(130, 148, 175, 0.35)';
    ctx.lineWidth = 3;
    for (const sy of [0.38, 0.27, 0.17, 0.08]) {
      const y = yToC(sy);
      ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(w, y); ctx.stroke();
    }

    // Blue & Red mission shoulder/side accent stripes
    ctx.fillStyle = '#2668C8';
    ctx.fillRect(0, yToC(0.44), w, 24);
    ctx.fillStyle = '#D93232';
    ctx.fillRect(0, yToC(0.415), w, 12);

    // Mission harness straps rising vertically over chest
    ctx.fillStyle = '#C4CEDC';
    ctx.fillRect(fx - 122, 0, 26, waistY + 40);
    ctx.fillRect(fx + 96, 0, 26, waistY + 40);
    ctx.strokeStyle = '#6A7A90';
    ctx.lineWidth = 3;
    ctx.strokeRect(fx - 122, 0, 26, waistY + 40);
    ctx.strokeRect(fx + 96, 0, 26, waistY + 40);

    // Waist ring band
    ctx.fillStyle = '#8FA0B8';
    ctx.fillRect(0, waistY - 8, w, 24);
    ctx.fillStyle = '#2668C8';
    ctx.fillRect(0, waistY + 16, w, 12);

    // Circular star mission patch on upper left chest
    const mx = fx + 150;
    const my = yToC(0.355);
    ctx.fillStyle = '#1E4C9A';
    ctx.beginPath(); ctx.arc(mx, my, 24, 0, Math.PI * 2); ctx.fill();
    ctx.strokeStyle = '#D93232';
    ctx.lineWidth = 4;
    ctx.stroke();
    ctx.fillStyle = '#FFD447';
    ctx.beginPath(); ctx.arc(mx, my, 8, 0, Math.PI * 2); ctx.fill();
  });
}

function makeTeacherTexture(THREE) {
  return makeTorsoCanvas(THREE, (ctx, w, h, fx, yToC) => {
    const waistY = yToC(0.13);

    // Warm burgundy knit cardigan base
    const g = ctx.createLinearGradient(0, 0, 0, waistY);
    g.addColorStop(0.0, '#A13A50');
    g.addColorStop(0.6, '#8C2D42');
    g.addColorStop(1.0, '#6E2032');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, waistY + 8);
    drawClothWeave(ctx, w, waistY, 0.030);

    // Navy pleated skirt backing below waist
    ctx.fillStyle = '#243456';
    ctx.fillRect(0, waistY, w, h - waistY);

    // Cream blouse revealed down center opening
    ctx.fillStyle = '#FAF5EA';
    ctx.beginPath();
    ctx.moveTo(fx - 76, 0);
    ctx.lineTo(fx + 76, 0);
    ctx.lineTo(fx + 44, waistY + 4);
    ctx.lineTo(fx - 44, waistY + 4);
    ctx.closePath();
    ctx.fill();

    // Ribbed cardigan front trim borders + small pearl buttons
    ctx.strokeStyle = '#5C1828';
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(fx - 76, 0); ctx.lineTo(fx - 44, waistY + 4);
    ctx.moveTo(fx + 76, 0); ctx.lineTo(fx + 44, waistY + 4);
    ctx.stroke();

    // Soft rounded Peter Pan blouse collar
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(18,19,26,0.32)';
    ctx.lineWidth = 3;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.ellipse(fx + s * 36, yToC(0.455), 34, 18, s * 0.25, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Tiny gold/pearl blouse buttons
    for (const by of [0.385, 0.315, 0.245, 0.175]) {
      ctx.fillStyle = '#F5E8C8';
      ctx.beginPath(); ctx.arc(fx, yToC(by), 7, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(18,19,26,0.35)';
      ctx.lineWidth = 2;
      ctx.stroke();
    }

    // Gold cardigan pocket trims
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#732236';
      ctx.fillRect(fx + s * 105 - 26, yToC(0.245), 52, 42);
      ctx.strokeStyle = '#D9A441';
      ctx.lineWidth = 3;
      ctx.strokeRect(fx + s * 105 - 26, yToC(0.245), 52, 42);
    }
  });
}

function makeScientistTexture(THREE) {
  return makeTorsoCanvas(THREE, (ctx, w, h, fx, yToC) => {
    const waistY = yToC(0.13);

    // Crisp white scientist lab coat
    const g = ctx.createLinearGradient(0, 0, 0, waistY);
    g.addColorStop(0.0, '#FFFFFF');
    g.addColorStop(0.6, '#F4F7FB');
    g.addColorStop(1.0, '#DCE4EE');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, waistY + 8);
    drawClothWeave(ctx, w, waistY, 0.018);

    // Dark slate lab trousers
    ctx.fillStyle = '#2B313F';
    ctx.fillRect(0, waistY, w, h - waistY);

    // Open lab coat lower tails
    ctx.fillStyle = '#EDF2F8';
    ctx.fillRect(0, waistY, fx - 58, 76);
    ctx.fillRect(fx + 58, waistY, w - (fx + 58), 76);

    // Lavender turtleneck sweater revealed down center opening!
    ctx.fillStyle = '#7B4FA3';
    ctx.beginPath();
    ctx.moveTo(fx - 88, 0);
    ctx.lineTo(fx + 88, 0);
    ctx.lineTo(fx + 56, waistY + 4);
    ctx.lineTo(fx - 56, waistY + 4);
    ctx.closePath();
    ctx.fill();
    // Subtle ribbed turtleneck texture lines
    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 3;
    for (let x = fx - 72; x <= fx + 72; x += 14) {
      ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, waistY); ctx.stroke();
    }

    // Lab coat notched lapels
    ctx.fillStyle = '#FFFFFF';
    ctx.strokeStyle = 'rgba(18,19,26,0.38)';
    ctx.lineWidth = 4;
    for (const s of [-1, 1]) {
      ctx.beginPath();
      ctx.moveTo(fx + s * 86, yToC(0.48));
      ctx.lineTo(fx + s * 134, yToC(0.39));
      ctx.lineTo(fx + s * 110, yToC(0.36));
      ctx.lineTo(fx + s * 140, yToC(0.31));
      ctx.lineTo(fx + s * 56, yToC(0.14));
      ctx.lineTo(fx + s * 56, waistY + 6);
      ctx.lineTo(fx + s * 86, yToC(0.48));
      ctx.fill();
      ctx.stroke();
    }

    // Left chest pocket with emerald highlighter + black pen
    const px = fx + 108;
    const py = yToC(0.30);
    ctx.fillStyle = '#38D48A';
    ctx.fillRect(px - 16, py - 24, 10, 28);
    ctx.fillStyle = '#202634';
    ctx.fillRect(px, py - 28, 9, 32);
    ctx.fillStyle = '#E8EEF5';
    ctx.fillRect(px - 30, py, 60, 56);
    ctx.strokeStyle = 'rgba(18,19,26,0.45)';
    ctx.lineWidth = 3;
    ctx.strokeRect(px - 30, py, 60, 56);

    // Subtle atom badge on right lapel
    ctx.strokeStyle = '#299E86';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(fx - 122, yToC(0.305), 18, 7, 0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(fx - 122, yToC(0.305), 18, 7, -0.5, 0, Math.PI * 2); ctx.stroke();
    ctx.fillStyle = '#299E86';
    ctx.beginPath(); ctx.arc(fx - 122, yToC(0.305), 5, 0, Math.PI * 2); ctx.fill();
  });
}

function makePilotTexture(THREE) {
  return makeTorsoCanvas(THREE, (ctx, w, h, fx, yToC) => {
    const waistY = yToC(0.13);

    // Crisp navy captain uniform jacket
    const g = ctx.createLinearGradient(0, 0, 0, waistY);
    g.addColorStop(0.0, '#27406E');
    g.addColorStop(0.6, '#1C2F54');
    g.addColorStop(1.0, '#12203B');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, waistY + 8);
    drawClothWeave(ctx, w, waistY, 0.025);

    // Dark navy uniform trousers
    ctx.fillStyle = '#111A30';
    ctx.fillRect(0, waistY, w, h - waistY);

    // White dress shirt V-front
    ctx.fillStyle = '#F7F9FC';
    ctx.beginPath();
    ctx.moveTo(fx - 66, 0);
    ctx.lineTo(fx + 66, 0);
    ctx.lineTo(fx, yToC(0.285));
    ctx.closePath();
    ctx.fill();

    // Tailored dark lapels
    ctx.strokeStyle = '#0D1426';
    ctx.lineWidth = 4;
    for (const s of [-1, 1]) {
      ctx.fillStyle = '#182A4D';
      ctx.beginPath();
      ctx.moveTo(fx + s * 64, yToC(0.47));
      ctx.lineTo(fx + s * 116, yToC(0.39));
      ctx.lineTo(fx + s * 86, yToC(0.34));
      ctx.lineTo(fx + s * 102, yToC(0.30));
      ctx.lineTo(fx + s * 2, yToC(0.26));
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    }

    // Double-breasted gleaming gold pilot buttons
    for (const by of [0.23, 0.17]) {
      for (const s of [-1, 1]) {
        const bx = fx + s * 42;
        const cy = yToC(by);
        ctx.fillStyle = '#F2C244';
        ctx.beginPath(); ctx.arc(bx, cy, 10, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#8F6A18';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    }

    // Twin gold captain cuff stripes across lower waist sleeve band hint
    ctx.fillStyle = '#F2C244';
    ctx.fillRect(0, yToC(0.16), 90, 8);
    ctx.fillRect(w - 90, yToC(0.16), 90, 8);
    ctx.fillRect(0, yToC(0.142), 90, 8);
    ctx.fillRect(w - 90, yToC(0.142), 90, 8);
  });
}

function makeArtistTexture(THREE) {
  return makeTorsoCanvas(THREE, (ctx, w, h, fx, yToC) => {
    const waistY = yToC(0.13);

    // Classic cream & navy striped Breton painter shirt
    ctx.fillStyle = '#FBF6EC';
    ctx.fillRect(0, 0, w, waistY + 8);
    ctx.fillStyle = '#243554';
    for (let y = 18; y < waistY; y += 36) {
      ctx.fillRect(0, y, w, 15);
    }

    // Denim skirt/smock backing below waist
    ctx.fillStyle = '#3E6294';
    ctx.fillRect(0, waistY, w, h - waistY);

    // Denim bib painter apron/smock front panel!
    ctx.fillStyle = '#4770A6';
    ctx.fillRect(fx - 138, yToC(0.36), 276, waistY - yToC(0.36) + 12);
    ctx.strokeStyle = 'rgba(18,19,26,0.45)';
    ctx.lineWidth = 4;
    ctx.strokeRect(fx - 138, yToC(0.36), 276, waistY - yToC(0.36) + 12);

    // Overall shoulder straps + gold clasp buttons
    ctx.fillStyle = '#3E6294';
    for (const s of [-1, 1]) {
      ctx.fillRect(fx + s * 102 - 16, 0, 32, yToC(0.36) + 8);
      ctx.fillStyle = '#E8BE48';
      ctx.beginPath(); ctx.arc(fx + s * 102, yToC(0.345), 9, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#3E6294';
    }

    // Playful colorful paint splatters across the denim smock!
    const splatters = [
      { x: -62, y: 0.28, r: 16, c: '#F24B5C' },
      { x: 54, y: 0.22, r: 14, c: '#FFD43B' },
      { x: -24, y: 0.19, r: 12, c: '#29C7AC' },
      { x: 22, y: 0.30, r: 10, c: '#FF8A2B' },
      { x: -84, y: 0.21, r: 9, c: '#A66CFF' },
      { x: 78, y: 0.29, r: 8, c: '#3AA6FF' },
    ];
    for (const sp of splatters) {
      ctx.fillStyle = sp.c;
      ctx.beginPath();
      ctx.ellipse(fx + sp.x, yToC(sp.y), sp.r, sp.r * 0.78, sp.x * 0.03, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(fx + sp.x + sp.r * 0.9, yToC(sp.y) - sp.r * 0.4, sp.r * 0.32, 0, Math.PI * 2);
      ctx.fill();
    }
  });
}

// ---------------------------------------------------------------------------
// Headwear & Uniform Attachments
// ---------------------------------------------------------------------------

function buildChefExtras(THREE, rig, matLib) {
  const { headGroup, spine, rightArm, leftArm } = rig.joints;
  const rim = rig.hatRimMat;
  const whiteMat = new THREE.MeshStandardMaterial({
    color: 0xfafafc,
    bumpMap: matLib.textures.wovenCloth.bumpMap,
    bumpScale: 0.012,
    roughness: 0.86,
    metalness: 0.0,
    envMapIntensity: 0.24,
  });
  const scarfMat = matLib.makeWovenClothMaterial(0xc93138, { side: THREE.FrontSide });

  // Tall puffy pleated chef toque on headGroup
  const toque = new THREE.Group();
  toque.position.set(0, 0.195, -0.018);
  toque.rotation.x = -0.09;

  // Lower band cylinder
  const bandGeo = new THREE.CylinderGeometry(0.246, 0.256, 0.145, 32);
  bandGeo.scale(1.06, 1.0, 0.96);
  addWithFx(THREE, toque, bandGeo, whiteMat, { outlineWidth: 0.011, rimMat: rim });

  // Subtle vertical pleats around band rim
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const pleat = new THREE.Mesh(new THREE.CapsuleGeometry(0.014, 0.095, 4, 8), whiteMat);
    pleat.position.set(Math.sin(a) * 0.246 * 1.05, 0.01, Math.cos(a) * 0.246 * 0.95);
    toque.add(pleat);
  }

  // Billowing multi-puff cloud dome atop the toque
  const topPuffs = [
    { x: 0, y: 0.205, z: 0, r: 0.195 },
    { x: -0.145, y: 0.165, z: 0.055, r: 0.132 },
    { x: 0.145, y: 0.165, z: 0.055, r: 0.132 },
    { x: -0.135, y: 0.168, z: -0.095, r: 0.128 },
    { x: 0.135, y: 0.168, z: -0.095, r: 0.128 },
    { x: 0, y: 0.18, z: 0.135, r: 0.126 },
    { x: 0, y: 0.175, z: -0.145, r: 0.125 },
  ];
  for (const p of topPuffs) {
    const pm = addWithFx(THREE, toque, new THREE.SphereGeometry(p.r, 18, 14), whiteMat, {
      outlineWidth: 0.0095,
      rimMat: rim,
    });
    pm.position.set(p.x, p.y, p.z);
  }
  headGroup.add(toque);

  // Crimson neckerchief collar + knotted front tails
  const neckRing = addWithFx(
    THREE,
    spine,
    new THREE.TorusGeometry(0.112, 0.025, 12, 32),
    scarfMat,
    { outlineWidth: 0.006, rimMat: rig.rimMat }
  );
  neckRing.rotation.x = Math.PI / 2;
  neckRing.rotation.y = 0.0;
  neckRing.position.set(0, 0.468, 0.015);
  neckRing.rotation.x += 0.18;

  const knot = addWithFx(
    THREE,
    spine,
    new THREE.SphereGeometry(0.030, 12, 10),
    scarfMat,
    { outlineWidth: 0.005 }
  );
  knot.position.set(0, 0.442, 0.128);

  for (const s of [-1, 1]) {
    const tail = addWithFx(
      THREE,
      spine,
      new THREE.ConeGeometry(0.028, 0.095, 8),
      scarfMat,
      { outlineWidth: 0.004 }
    );
    tail.position.set(s * 0.026, 0.398, 0.146);
    tail.rotation.z = s * 0.38;
    tail.rotation.x = Math.PI - 0.18;
  }

  // Brushed-iron frying pan in rightArm (angled cleanly toward camera so skillet + egg read proudly!)
  const pan = new THREE.Group();
  pan.position.set(0.0, 0.02, 0.04);
  pan.rotation.set(-0.22, -0.25, -0.18);

  const handle = addWithFx(
    THREE,
    pan,
    new THREE.CylinderGeometry(0.016, 0.019, 0.22, 12),
    matLib.materials.brushedIron,
    { outlineWidth: 0.005 }
  );
  handle.position.y = 0.09;

  const skillet = addWithFx(
    THREE,
    pan,
    new THREE.CylinderGeometry(0.135, 0.118, 0.044, 28),
    matLib.materials.brushedIron,
    { outlineWidth: 0.0075 }
  );
  skillet.position.set(0, 0.285, 0.014);
  skillet.rotation.x = Math.PI / 2;

  // Inner dark skillet floor + charming sunny-side-up egg!
  const eggWhite = new THREE.Mesh(
    new THREE.CylinderGeometry(0.084, 0.084, 0.01, 20),
    new THREE.MeshStandardMaterial({ color: 0xfbfaf6, roughness: 0.45 })
  );
  eggWhite.rotation.x = Math.PI / 2;
  eggWhite.scale.set(1.08, 1.0, 0.88);
  eggWhite.position.set(0.008, 0.282, 0.038);
  pan.add(eggWhite);

  const yolk = new THREE.Mesh(
    new THREE.SphereGeometry(0.034, 16, 12),
    matLib.makeGlossyProduceMaterial(0xffb41a, { roughness: 0.18 })
  );
  yolk.scale.set(1.0, 1.0, 0.52);
  yolk.position.set(0.008, 0.286, 0.045);
  pan.add(yolk);

  rightArm.handGroup.add(pan);

  // Wooden cooking spoon in leftArm (viewer's left, -X)
  const spoon = new THREE.Group();
  spoon.position.set(-0.01, 0.0, 0.02);
  spoon.rotation.set(-0.28, 0, 0.18);
  const sHandle = addWithFx(
    THREE,
    spoon,
    new THREE.CylinderGeometry(0.012, 0.014, 0.32, 10),
    matLib.materials.weatheredWood,
    { outlineWidth: 0.0045 }
  );
  sHandle.position.y = 0.13;
  const bowlGeo = new THREE.SphereGeometry(0.048, 14, 10);
  bowlGeo.scale(0.86, 1.25, 0.36);
  const bowl = addWithFx(THREE, spoon, bowlGeo, matLib.materials.weatheredWood, {
    outlineWidth: 0.0055,
  });
  bowl.position.set(0, 0.31, 0.008);
  leftArm.handGroup.add(spoon);
}

function buildDoctorExtras(THREE, rig, matLib) {
  const { headGroup, spine, leftArm } = rig.joints;
  const brass = matLib.materials.polishedBrass;
  const iron = matLib.materials.brushedIron;
  const rubberMat = new THREE.MeshStandardMaterial({
    color: 0x20242e,
    roughness: 0.52,
    metalness: 0.05,
  });
  const silverMirrorMat = new THREE.MeshStandardMaterial({
    color: 0xe6edf5,
    roughness: 0.12,
    metalness: 0.94,
    envMapIntensity: 1.65,
  });

  // Round gold-rimmed glasses (no lens fill -> eyes read 100% cleanly!)
  const glasses = new THREE.Group();
  for (const side of [-1, 1]) {
    const lensPivot = new THREE.Group();
    rig.placeOnFace(lensPivot, side * 0.305, 0.115, 0.028);
    const frame = addWithFx(
      THREE,
      lensPivot,
      new THREE.TorusGeometry(0.080, 0.0075, 10, 28),
      brass,
      { outlineWidth: 0.0025 }
    );
    frame.castShadow = false;
    glasses.add(lensPivot);
  }
  // Nose bridge connecting left & right rims
  const bridge = new THREE.Mesh(
    new THREE.TorusGeometry(0.028, 0.006, 8, 14, Math.PI),
    brass
  );
  bridge.position.set(0, 0.042, 0.272);
  glasses.add(bridge);
  headGroup.add(glasses);

  // Classic doctor head-mirror band hugged snugly around head curvature above brows
  const band = new THREE.Mesh(
    new THREE.TorusGeometry(0.244, 0.013, 10, 40),
    rubberMat
  );
  band.rotation.x = Math.PI / 2 - 0.10;
  band.scale.set(1.05, 0.94, 1.0);
  band.position.set(0, 0.148, -0.008);
  headGroup.add(band);

  // Concave shiny reflector disc cleanly seated on forehead band above brows
  const mirrorGroup = new THREE.Group();
  mirrorGroup.position.set(0, 0.172, 0.228);
  mirrorGroup.rotation.x = -0.18;
  const mirrorBack = addWithFx(
    THREE,
    mirrorGroup,
    new THREE.CylinderGeometry(0.068, 0.072, 0.016, 24),
    brass,
    { outlineWidth: 0.004 }
  );
  mirrorBack.rotation.x = Math.PI / 2;
  const mirrorFace = new THREE.Mesh(
    new THREE.CylinderGeometry(0.058, 0.058, 0.018, 24),
    silverMirrorMat
  );
  mirrorFace.rotation.x = Math.PI / 2;
  mirrorFace.position.z = 0.003;
  mirrorGroup.add(mirrorFace);
  const peephole = new THREE.Mesh(
    new THREE.CircleGeometry(0.013, 14),
    rig.inkDarkMat
  );
  peephole.position.z = 0.013;
  mirrorGroup.add(peephole);
  headGroup.add(mirrorGroup);

  // Stethoscope draped around neck + chestpiece resting on front chest
  const stethCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.075, 0.30, 0.155),
    new THREE.Vector3(-0.095, 0.435, 0.115),
    new THREE.Vector3(-0.105, 0.488, 0.01),
    new THREE.Vector3(0.0, 0.494, -0.088),
    new THREE.Vector3(0.105, 0.488, 0.01),
    new THREE.Vector3(0.095, 0.435, 0.115),
    new THREE.Vector3(0.055, 0.265, 0.172),
  ]);
  const stethTube = addWithFx(
    THREE,
    spine,
    new THREE.TubeGeometry(stethCurve, 36, 0.011, 8, false),
    rubberMat,
    { outlineWidth: 0.003 }
  );
  stethTube.castShadow = false;

  const chestPiece = addWithFx(
    THREE,
    spine,
    new THREE.CylinderGeometry(0.032, 0.032, 0.018, 20),
    iron,
    { outlineWidth: 0.004 }
  );
  chestPiece.rotation.x = Math.PI / 2 + 0.08;
  chestPiece.position.set(0.055, 0.258, 0.180);

  const earTipL = addWithFx(THREE, spine, new THREE.CylinderGeometry(0.014, 0.012, 0.022, 10), iron, { outlineWidth: 0.003 });
  earTipL.position.set(-0.075, 0.292, 0.158);

  // Wooden medical clipboard held in leftArm (viewer's left, -X)
  const board = new THREE.Group();
  board.position.set(-0.025, 0.035, 0.05);
  board.rotation.set(-0.18, 0.28, 0.12);

  addWithFx(THREE, board, new THREE.BoxGeometry(0.19, 0.26, 0.018), matLib.materials.weatheredWood, {
    outlineWidth: 0.0055,
  });
  const paper = new THREE.Mesh(
    new THREE.BoxGeometry(0.16, 0.215, 0.008),
    new THREE.MeshStandardMaterial({ color: 0xfbfcfe, roughness: 0.85 })
  );
  paper.position.set(0, -0.01, 0.012);
  board.add(paper);

  // Crisp chart cross & horizontal writing lines
  const crossMat = new THREE.MeshBasicMaterial({ color: 0xd93232 });
  const cV = new THREE.Mesh(new THREE.PlaneGeometry(0.016, 0.046), crossMat);
  cV.position.set(-0.045, 0.06, 0.017);
  const cH = new THREE.Mesh(new THREE.PlaneGeometry(0.046, 0.016), crossMat);
  cH.position.set(-0.045, 0.06, 0.017);
  board.add(cV, cH);

  const lineMat = new THREE.MeshBasicMaterial({ color: 0x62738a });
  for (let i = 0; i < 4; i++) {
    const ln = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.007), lineMat);
    ln.position.set(0, 0.015 - i * 0.028, 0.017);
    board.add(ln);
  }

  const clip = addWithFx(THREE, board, new THREE.BoxGeometry(0.078, 0.030, 0.022), iron, {
    outlineWidth: 0.003,
  });
  clip.position.set(0, 0.118, 0.015);
  leftArm.handGroup.add(board);
}

function buildFirefighterExtras(THREE, rig, matLib) {
  const { headGroup, rightArm } = rig.joints;
  const redGlossMat = new THREE.MeshStandardMaterial({
    color: 0xcc2929,
    roughness: 0.24,
    metalness: 0.06,
    envMapIntensity: 1.05,
  });
  const brass = matLib.materials.polishedBrass;

  // Iconic glossy red firefighter helmet with swept rear neck guard & gold front shield
  const helmet = new THREE.Group();
  helmet.position.set(0, 0.172, -0.014);
  helmet.rotation.x = -0.09;

  // Dome shell
  const domeGeo = new THREE.SphereGeometry(0.278, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.54);
  domeGeo.scale(1.06, 0.94, 0.99);
  addWithFx(THREE, helmet, domeGeo, redGlossMat, { outlineWidth: 0.012, rimMat: rig.hatRimMat });

  // Center raised comb ridge
  const ridgeGeo = new THREE.BoxGeometry(0.052, 0.072, 0.36);
  const ridge = addWithFx(THREE, helmet, ridgeGeo, redGlossMat, { outlineWidth: 0.007, rimMat: rig.hatRimMat });
  ridge.position.set(0, 0.232, -0.01);

  // Swept wide brim flaring longer in the rear (classic turnout helmet neck guard!)
  const brimPts = [
    new THREE.Vector2(0.250, -0.012),
    new THREE.Vector2(0.320, -0.020),
    new THREE.Vector2(0.368, -0.036),
    new THREE.Vector2(0.376, -0.022),
    new THREE.Vector2(0.330, 0.004),
    new THREE.Vector2(0.255, 0.018),
  ];
  const brimGeo = new THREE.LatheGeometry(brimPts, 44);
  const bp = brimGeo.attributes.position;
  for (let i = 0; i < bp.count; i++) {
    const bz = bp.getZ(i);
    if (bz < 0) {
      // Extend rear ducktail neck guard cleanly back & gently down
      bp.setZ(i, bz * 1.38);
      bp.setY(i, bp.getY(i) - Math.abs(bz) * 0.24);
    } else {
      bp.setZ(i, bz * 0.94);
    }
  }
  bp.needsUpdate = true;
  brimGeo.scale(1.04, 1.0, 1.0);
  brimGeo.computeVertexNormals();
  addWithFx(THREE, helmet, brimGeo, redGlossMat, { outlineWidth: 0.011, rimMat: rig.hatRimMat });

  // Gleaming gold front shield badge plaque
  const shieldShape = new THREE.Shape();
  shieldShape.moveTo(-0.064, 0.068);
  shieldShape.lineTo(0, 0.088);
  shieldShape.lineTo(0.064, 0.068);
  shieldShape.lineTo(0.056, -0.032);
  shieldShape.lineTo(0, -0.072);
  shieldShape.lineTo(-0.056, -0.032);
  shieldShape.closePath();
  const shieldGeo = new THREE.ExtrudeGeometry(shieldShape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.004, bevelSegments: 2 });
  const shield = addWithFx(THREE, helmet, shieldGeo, brass, { outlineWidth: 0.005 });
  shield.position.set(0, 0.112, 0.252);
  shield.rotation.x = -0.22;

  headGroup.add(helmet);

  // Firefighter axe in rightArm (angled slightly outward so blade + pick + red poll read clearly beside shoulder!)
  const axe = new THREE.Group();
  axe.position.set(0.02, 0.0, 0.04);
  axe.rotation.set(-0.10, 0.16, -0.46);

  const handle = addWithFx(
    THREE,
    axe,
    new THREE.CylinderGeometry(0.017, 0.020, 0.56, 12),
    matLib.materials.weatheredWood,
    { outlineWidth: 0.005 }
  );
  handle.position.y = 0.22;

  // Axe head collar (red painted)
  const poll = addWithFx(
    THREE,
    axe,
    new THREE.BoxGeometry(0.095, 0.068, 0.044),
    redGlossMat,
    { outlineWidth: 0.0055 }
  );
  poll.position.set(-0.012, 0.455, 0);

  // Sharp pick spike behind axe head
  const pick = addWithFx(
    THREE,
    axe,
    new THREE.ConeGeometry(0.026, 0.11, 6),
    matLib.materials.brushedIron,
    { outlineWidth: 0.0045 }
  );
  pick.rotation.z = -Math.PI / 2;
  pick.position.set(0.088, 0.455, 0);

  // Brushed iron curved wedge blade facing outward/forward
  const bladeGeo = new THREE.BoxGeometry(0.115, 0.135, 0.022);
  const blade = addWithFx(THREE, axe, bladeGeo, matLib.materials.brushedIron, { outlineWidth: 0.0055 });
  blade.position.set(-0.095, 0.445, 0);
  blade.rotation.z = 0.08;

  rightArm.handGroup.add(axe);
}

function buildEngineerExtras(THREE, rig, matLib) {
  const { headGroup, spine, rightArm, leftArm } = rig.joints;
  const hardHatMat = new THREE.MeshStandardMaterial({
    color: 0xf5c422,
    roughness: 0.22,
    metalness: 0.04,
    envMapIntensity: 1.12,
  });
  const leather = matLib.materials.leather;
  const brass = matLib.materials.polishedBrass;
  const iron = matLib.materials.brushedIron;

  // Glossy yellow hard hat with center ridge & front visor brim
  const hat = new THREE.Group();
  hat.position.set(0, 0.168, -0.010);
  hat.rotation.x = -0.08;

  const domeGeo = new THREE.SphereGeometry(0.276, 32, 20, 0, Math.PI * 2, 0, Math.PI * 0.54);
  domeGeo.scale(1.06, 0.94, 0.97);
  addWithFx(THREE, hat, domeGeo, hardHatMat, { outlineWidth: 0.012, rimMat: rig.hatRimMat });

  // Center stiffening crest rib + side ribs
  const mainRib = addWithFx(
    THREE,
    hat,
    new THREE.BoxGeometry(0.056, 0.052, 0.36),
    hardHatMat,
    { outlineWidth: 0.006, rimMat: rig.hatRimMat }
  );
  mainRib.position.set(0, 0.246, -0.005);

  for (const s of [-1, 1]) {
    const sideRib = addWithFx(THREE, hat, new THREE.BoxGeometry(0.022, 0.032, 0.28), hardHatMat, { outlineWidth: 0.003 });
    sideRib.position.set(s * 0.092, 0.228, -0.008);
    sideRib.rotation.z = -s * 0.38;
  }

  // Lower edge lip + front sun visor brim
  const lip = addWithFx(
    THREE,
    hat,
    new THREE.TorusGeometry(0.276, 0.016, 10, 38),
    hardHatMat,
    { outlineWidth: 0.006 }
  );
  lip.rotation.x = Math.PI / 2;
  lip.scale.set(1.06, 0.97, 1.0);
  hat.add(lip);

  const visorGeo = new THREE.CylinderGeometry(0.27, 0.30, 0.024, 24, 1, false, -0.78, 1.56);
  const visor = addWithFx(THREE, hat, visorGeo, hardHatMat, { outlineWidth: 0.007, rimMat: rig.hatRimMat });
  visor.position.set(0, 0.0, 0.085);
  visor.rotation.x = 0.08;

  headGroup.add(hat);

  // Side leather tool pouches mounted cleanly on belt
  for (const s of [-1, 1]) {
    const pouch = addWithFx(
      THREE,
      spine,
      new THREE.BoxGeometry(0.072, 0.086, 0.052),
      leather,
      { outlineWidth: 0.004 }
    );
    pouch.position.set(s * 0.168, 0.105, 0.068);
    pouch.rotation.y = s * 0.65;
    const snap = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.012, 10), brass);
    snap.rotation.x = Math.PI / 2;
    snap.position.set(0, 0.018, 0.026);
    pouch.add(snap);
  }

  // Brushed-iron wrench in rightArm (viewer's right, +X)
  const wrench = new THREE.Group();
  wrench.position.set(0.0, -0.01, 0.02);
  wrench.rotation.set(-0.22, 0.15, -0.18);

  const shaft = addWithFx(THREE, wrench, new THREE.BoxGeometry(0.030, 0.32, 0.018), iron, {
    outlineWidth: 0.0045,
  });
  shaft.position.y = 0.14;

  // Open C-jaw head
  const jawGeo = new THREE.TorusGeometry(0.048, 0.016, 10, 18, Math.PI * 1.48);
  const jaw = addWithFx(THREE, wrench, jawGeo, iron, { outlineWidth: 0.0045 });
  jaw.position.set(0, 0.315, 0);
  jaw.rotation.z = Math.PI * 0.76;

  rightArm.handGroup.add(wrench);

  // Rolled white blueprint scroll tied with crimson ribbon in leftArm (viewer's left, -X)
  const scroll = new THREE.Group();
  scroll.position.set(-0.02, 0.02, 0.035);
  scroll.rotation.set(0.32, 0.25, 0.38);

  const paperMat = new THREE.MeshStandardMaterial({ color: 0xf6f9fc, roughness: 0.85 });
  const blueprintMat = new THREE.MeshStandardMaterial({ color: 0x2c6eb8, roughness: 0.78 });

  const roll = addWithFx(THREE, scroll, new THREE.CylinderGeometry(0.038, 0.038, 0.34, 18), paperMat, {
    outlineWidth: 0.0055,
  });
  roll.position.y = 0.04;

  const core = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.344, 16), blueprintMat);
  core.position.y = 0.04;
  scroll.add(core);

  const ribbon = addWithFx(
    THREE,
    scroll,
    new THREE.TorusGeometry(0.040, 0.008, 8, 20),
    matLib.makeWovenClothMaterial(0xd93838),
    { outlineWidth: 0.003 }
  );
  ribbon.rotation.x = Math.PI / 2;
  ribbon.position.y = 0.04;
  leftArm.handGroup.add(scroll);
}

function buildPoliceExtras(THREE, rig, matLib) {
  const { headGroup, spine, rightArm } = rig.joints;
  const navyClothMat = matLib.makeWovenClothMaterial(0x1f355e, { side: THREE.FrontSide });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x11131a,
    roughness: 0.16,
    metalness: 0.12,
    envMapIntensity: 1.25,
  });
  const brass = matLib.materials.polishedBrass;
  const iron = matLib.materials.brushedIron;

  // Classic peaked navy police cap with glossy black visor & gold front emblem
  const cap = new THREE.Group();
  cap.position.set(0, 0.180, -0.008);
  cap.rotation.x = -0.08;

  // Dark cap band
  const bandGeo = new THREE.CylinderGeometry(0.258, 0.256, 0.068, 36);
  bandGeo.scale(1.06, 1.0, 0.96);
  addWithFx(THREE, cap, bandGeo, visorMat, { outlineWidth: 0.008 });

  // Flared peaked crown top
  const crownPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.256, 0.0),
    new THREE.Vector2(0.285, 0.068),
    new THREE.Vector2(0.302, 0.125),
    new THREE.Vector2(0.270, 0.156),
    new THREE.Vector2(0.145, 0.168),
    new THREE.Vector2(0.001, 0.172),
  ];
  const crownGeo = new THREE.LatheGeometry(crownPts, 40);
  crownGeo.scale(1.06, 1.0, 0.99);
  const crown = addWithFx(THREE, cap, crownGeo, navyClothMat, { outlineWidth: 0.011, rimMat: rig.hatRimMat });
  crown.position.y = 0.032;

  // Glossy black front visor bill
  const billGeo = new THREE.CylinderGeometry(0.25, 0.30, 0.022, 24, 1, false, -0.88, 1.76);
  const bill = addWithFx(THREE, cap, billGeo, visorMat, { outlineWidth: 0.007 });
  bill.position.set(0, -0.022, 0.082);
  bill.rotation.x = 0.14;

  // Gold front cap emblem
  const emblem = addWithFx(THREE, cap, new THREE.OctahedronGeometry(0.034, 0), brass, {
    outlineWidth: 0.0035,
  });
  emblem.scale.set(0.95, 1.18, 0.42);
  emblem.position.set(0, 0.095, 0.278);

  headGroup.add(cap);

  // Gleaming 3D gold shield chest badge on upper left chest (viewer's right, +X)
  const badgeShape = new THREE.Shape();
  badgeShape.moveTo(-0.028, 0.030);
  badgeShape.lineTo(0, 0.042);
  badgeShape.lineTo(0.028, 0.030);
  badgeShape.lineTo(0.024, -0.018);
  badgeShape.lineTo(0, -0.038);
  badgeShape.lineTo(-0.024, -0.018);
  badgeShape.closePath();
  const badgeGeo = new THREE.ExtrudeGeometry(badgeShape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.002, bevelSegments: 1 });
  const badge = addWithFx(THREE, spine, badgeGeo, brass, { outlineWidth: 0.0035 });
  badge.position.set(0.068, 0.352, 0.168);
  badge.rotation.set(-0.08, 0.36, 0);

  // Walkie-talkie radio held in rightArm (viewer's right, +X)
  const radio = new THREE.Group();
  radio.position.set(0.01, 0.02, 0.032);
  radio.rotation.set(-0.18, -0.18, -0.10);

  const bodyMat = new THREE.MeshStandardMaterial({ color: 0x222630, roughness: 0.65, metalness: 0.15 });
  addWithFx(THREE, radio, new THREE.BoxGeometry(0.068, 0.135, 0.038), bodyMat, {
    outlineWidth: 0.0045,
  });
  // Speaker grille lines
  for (let i = 0; i < 3; i++) {
    const slot = new THREE.Mesh(
      new THREE.BoxGeometry(0.042, 0.007, 0.004),
      new THREE.MeshBasicMaterial({ color: 0x0c0e12 })
    );
    slot.position.set(0, 0.028 - i * 0.016, 0.020);
    radio.add(slot);
  }
  // Glowing green LED indicator
  const led = new THREE.Mesh(
    new THREE.SphereGeometry(0.008, 10, 8),
    new THREE.MeshBasicMaterial({ color: 0x3ae86b })
  );
  led.position.set(-0.018, 0.056, 0.020);
  radio.add(led);

  // Whip antenna
  const ant = addWithFx(THREE, radio, new THREE.CylinderGeometry(0.005, 0.008, 0.16, 8), iron, {
    outlineWidth: 0.0025,
  });
  ant.position.set(0.020, 0.145, 0);

  rightArm.handGroup.add(radio);
}

function buildAstronautExtras(THREE, rig, matLib) {
  const { headGroup, spine, rightArm } = rig.joints;
  const whiteSuitMat = new THREE.MeshStandardMaterial({
    color: 0xf0f3f8,
    roughness: 0.42,
    metalness: 0.04,
    envMapIntensity: 0.72,
  });
  const iron = matLib.materials.brushedIron;
  const blueMat = new THREE.MeshStandardMaterial({ color: 0x2668c8, roughness: 0.42 });
  const redMat = new THREE.MeshStandardMaterial({ color: 0xd93232, roughness: 0.36 });

  // Metallic neck collar locking ring for bubble helmet
  const collarRing = addWithFx(
    THREE,
    spine,
    new THREE.TorusGeometry(0.165, 0.026, 14, 36),
    iron,
    { outlineWidth: 0.006, rimMat: rig.rimMat }
  );
  collarRing.rotation.x = Math.PI / 2;
  collarRing.position.set(0, 0.486, 0.004);

  // Clear glossy bubble space helmet with crisp Fresnel rim sheen so the glass dome reads unmistakably
  // while keeping the center crystal clear over the face!
  const bubbleGeo = new THREE.SphereGeometry(0.326, 36, 28);
  const glassDomeMat = new THREE.MeshPhysicalMaterial({
    color: 0xc2e6ff,
    transparent: true,
    opacity: 0.14,
    roughness: 0.06,
    metalness: 0.06,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.85,
    depthWrite: false,
  });
  const bubble = new THREE.Mesh(bubbleGeo, glassDomeMat);
  bubble.position.set(0, 0.032, 0.005);
  bubble.castShadow = false;
  bubble.renderOrder = 10;
  headGroup.add(bubble);

  const bubbleRimMat = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.NormalBlending,
    uniforms: {
      uRimColor: { value: new THREE.Color(0x88ccff) },
      uInkColor: { value: new THREE.Color(0x1f3a5c) },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uRimColor;
      uniform vec3 uInkColor;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float ndotv = abs(dot(normalize(vNormal), normalize(vViewPos)));
        float fresnel = pow(1.0 - ndotv, 2.2);
        float edge = smoothstep(0.55, 0.94, 1.0 - ndotv);
        vec3 col = mix(uRimColor, uInkColor, edge * 0.55);
        float alpha = clamp(fresnel * 0.62 + edge * 0.35, 0.0, 0.88);
        gl_FragColor = vec4(col, alpha);
      }
    `,
  });
  const bubbleRim = new THREE.Mesh(bubbleGeo, bubbleRimMat);
  bubbleRim.position.copy(bubble.position);
  bubbleRim.renderOrder = 11;
  headGroup.add(bubbleRim);

  // Subtle glossy curved reflection streak on upper-left glass visor quadrant
  const glintMat = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
  });
  const glint = new THREE.Mesh(new THREE.PlaneGeometry(0.095, 0.032), glintMat);
  glint.position.set(-0.185, 0.215, 0.228);
  glint.rotation.set(-0.55, -0.52, 0.68);
  glint.renderOrder = 12;
  headGroup.add(glint);
  const glintDot = new THREE.Mesh(new THREE.CircleGeometry(0.016, 12), glintMat);
  glintDot.position.set(-0.228, 0.145, 0.225);
  glintDot.lookAt(-0.4, 0.25, 0.6);
  glintDot.renderOrder = 12;
  headGroup.add(glintDot);

  // Subtle metallic helmet rim ring & side comm antenna mounted on base ring
  const helmetRim = addWithFx(
    THREE,
    headGroup,
    new THREE.TorusGeometry(0.242, 0.022, 12, 34),
    iron,
    { outlineWidth: 0.005 }
  );
  helmetRim.rotation.x = Math.PI / 2;
  helmetRim.position.set(0, -0.222, 0.002);

  // Side helmet comms pod + whip antenna
  const commPod = addWithFx(THREE, headGroup, new THREE.CylinderGeometry(0.034, 0.038, 0.065, 14), whiteSuitMat, { outlineWidth: 0.0045 });
  commPod.rotation.z = Math.PI / 2;
  commPod.position.set(0.322, 0.02, -0.02);
  const commAnt = addWithFx(THREE, headGroup, new THREE.CylinderGeometry(0.007, 0.009, 0.22, 8), iron, { outlineWidth: 0.003 });
  commAnt.position.set(0.342, 0.14, -0.02);
  const antTip = new THREE.Mesh(
    new THREE.SphereGeometry(0.020, 12, 10),
    new THREE.MeshBasicMaterial({ color: 0xff6a2b })
  );
  antTip.position.set(0.342, 0.258, -0.02);
  headGroup.add(antTip);

  // Raised chest life-support control box with glowing buttons
  const ctrlBox = addWithFx(THREE, spine, new THREE.BoxGeometry(0.155, 0.118, 0.056), whiteSuitMat, {
    outlineWidth: 0.005,
  });
  ctrlBox.position.set(0, 0.305, 0.180);

  const btnColors = [0xe83b3b, 0x3896f2, 0x39c96b];
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(
      new THREE.BoxGeometry(0.026, 0.024, 0.014),
      new THREE.MeshBasicMaterial({ color: btnColors[i] })
    );
    btn.position.set(-0.042 + i * 0.042, 0.024, 0.028);
    ctrlBox.add(btn);
  }
  const dial = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.018, 0.014, 14),
    iron
  );
  dial.rotation.x = Math.PI / 2;
  dial.position.set(-0.032, -0.022, 0.028);
  ctrlBox.add(dial);
  const screen = new THREE.Mesh(
    new THREE.PlaneGeometry(0.056, 0.030),
    new THREE.MeshBasicMaterial({ color: 0x162b40 })
  );
  screen.position.set(0.028, -0.022, 0.029);
  ctrlBox.add(screen);

  // Compact white & brushed-iron jetpack backpack mounted cleanly on back
  const pack = new THREE.Group();
  pack.position.set(0, 0.305, -0.205);
  addWithFx(THREE, pack, new THREE.BoxGeometry(0.275, 0.335, 0.135), whiteSuitMat, {
    outlineWidth: 0.0085,
    rimMat: rig.rimMat,
  });
  const topCap = addWithFx(THREE, pack, new THREE.BoxGeometry(0.255, 0.042, 0.125), blueMat, {
    outlineWidth: 0.004,
  });
  topCap.position.set(0, 0.175, 0);
  const redStripe = new THREE.Mesh(new THREE.BoxGeometry(0.280, 0.032, 0.140), redMat);
  redStripe.position.set(0, 0.06, 0);
  pack.add(redStripe);

  // Dual thruster nozzles at bottom of jetpack
  for (const s of [-1, 1]) {
    const nozzle = addWithFx(
      THREE,
      pack,
      new THREE.CylinderGeometry(0.030, 0.046, 0.095, 16),
      iron,
      { outlineWidth: 0.0045 }
    );
    nozzle.position.set(s * 0.082, -0.195, -0.01);
  }
  spine.add(pack);

  // Mini mission flag held in rightArm (waving proudly outward beside shoulder!)
  const flag = new THREE.Group();
  flag.position.set(0.02, 0.0, 0.04);
  flag.rotation.set(-0.08, -0.12, -0.38);

  const pole = addWithFx(THREE, flag, new THREE.CylinderGeometry(0.009, 0.011, 0.58, 10), iron, {
    outlineWidth: 0.0035,
  });
  pole.position.y = 0.25;
  const finial = addWithFx(THREE, flag, new THREE.SphereGeometry(0.019, 10, 8), matLib.materials.polishedBrass, {
    outlineWidth: 0.003,
  });
  finial.position.y = 0.548;

  const cloth = addWithFx(
    THREE,
    flag,
    new THREE.BoxGeometry(0.24, 0.145, 0.008),
    matLib.makeWovenClothMaterial(0x2668c8, { side: THREE.FrontSide }),
    { outlineWidth: 0.004 }
  );
  cloth.position.set(0.125, 0.46, 0);

  // Crisp gold star diamond emblem on both sides of flag
  const star = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.038, 0),
    new THREE.MeshBasicMaterial({ color: 0xffd447 })
  );
  star.scale.set(1.0, 1.0, 0.28);
  star.position.set(0.125, 0.46, 0);
  flag.add(star);

  const flagStripe = new THREE.Mesh(
    new THREE.BoxGeometry(0.242, 0.028, 0.011),
    redMat
  );
  flagStripe.position.set(0.125, 0.405, 0);
  flag.add(flagStripe);

  rightArm.handGroup.add(flag);
}

function buildTeacherExtras(THREE, rig, matLib) {
  const { headGroup, leftArm, rightArm } = rig.joints;
  const brass = matLib.materials.polishedBrass;

  // Round gold-rimmed reading glasses (zero lens fill -> eyes & lashes shine cleanly!)
  const glasses = new THREE.Group();
  for (const side of [-1, 1]) {
    const lensPivot = new THREE.Group();
    rig.placeOnFace(lensPivot, side * 0.305, 0.115, 0.029);
    const frame = addWithFx(
      THREE,
      lensPivot,
      new THREE.TorusGeometry(0.080, 0.007, 10, 28),
      brass,
      { outlineWidth: 0.0025 }
    );
    frame.castShadow = false;
    glasses.add(lensPivot);
  }
  const bridge = new THREE.Mesh(new THREE.TorusGeometry(0.028, 0.006, 8, 14, Math.PI), brass);
  bridge.position.set(0, 0.042, 0.274);
  glasses.add(bridge);
  headGroup.add(glasses);

  // Wooden classroom pointer in rightArm
  const pointer = new THREE.Group();
  pointer.position.set(0.01, 0.0, 0.03);
  pointer.rotation.set(-0.12, 0.10, -0.34);
  const rod = addWithFx(
    THREE,
    pointer,
    new THREE.CylinderGeometry(0.008, 0.014, 0.56, 10),
    matLib.materials.weatheredWood,
    { outlineWidth: 0.0038 }
  );
  rod.position.y = 0.24;
  const tip = addWithFx(
    THREE,
    pointer,
    new THREE.SphereGeometry(0.018, 10, 8),
    matLib.makeGlossyProduceMaterial(0xe04a3f, { roughness: 0.24 }),
    { outlineWidth: 0.003 }
  );
  tip.position.y = 0.525;
  rightArm.handGroup.add(pointer);

  // Burgundy hardcover textbook + glossy red apple perched neatly on top in leftArm
  const stack = new THREE.Group();
  stack.position.set(-0.02, 0.02, 0.055);
  stack.rotation.set(0.16, 0.28, 0.18);

  const bookCoverMat = matLib.makeWovenClothMaterial(0x8c2d42);
  addWithFx(THREE, stack, new THREE.BoxGeometry(0.20, 0.048, 0.155), bookCoverMat, { outlineWidth: 0.005 });
  const pages = new THREE.Mesh(
    new THREE.BoxGeometry(0.184, 0.036, 0.148),
    new THREE.MeshStandardMaterial({ color: 0xfbf5e6, roughness: 0.85 })
  );
  pages.position.set(0.008, 0, 0.004);
  stack.add(pages);

  // Shiny red apple on book!
  const apple = addWithFx(
    THREE,
    stack,
    new THREE.SphereGeometry(0.052, 16, 12),
    matLib.makeGlossyProduceMaterial(0xe53434, { roughness: 0.16 }),
    { outlineWidth: 0.004 }
  );
  apple.scale.set(1.06, 0.94, 1.06);
  apple.position.set(0, 0.072, 0);
  const stem = new THREE.Mesh(
    new THREE.CylinderGeometry(0.005, 0.006, 0.028, 6),
    matLib.materials.darkTimber
  );
  stem.position.set(0, 0.125, 0);
  stem.rotation.z = 0.2;
  stack.add(stem);
  const leaf = new THREE.Mesh(
    new THREE.SphereGeometry(0.022, 8, 6),
    new THREE.MeshStandardMaterial({ color: 0x3ea642, roughness: 0.55 })
  );
  leaf.scale.set(1.2, 0.45, 0.65);
  leaf.position.set(0.018, 0.126, 0.006);
  leaf.rotation.z = 0.45;
  stack.add(leaf);

  leftArm.handGroup.add(stack);
}

function buildScientistExtras(THREE, rig, matLib) {
  const { headGroup, rightArm } = rig.joints;

  // Clear cyan-tinted lab safety goggles resting proudly on forehead clearly in front of bangs!
  const goggles = new THREE.Group();
  goggles.position.set(0, 0.162, 0.238);
  goggles.rotation.x = -0.26;

  const strapMat = new THREE.MeshStandardMaterial({ color: 0x31384a, roughness: 0.72 });
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.248, 0.015, 10, 40), strapMat);
  strap.rotation.x = Math.PI / 2 + 0.14;
  strap.scale.set(1.07, 0.96, 1.0);
  strap.position.set(0, 0.004, -0.235);
  goggles.add(strap);

  const goggleFrameMat = new THREE.MeshStandardMaterial({ color: 0x24a2cc, roughness: 0.30, metalness: 0.18 });
  const lensGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0xaef4ff,
    transparent: true,
    opacity: 0.56,
    roughness: 0.06,
    clearcoat: 1.0,
    depthWrite: false,
  });

  for (const s of [-1, 1]) {
    const rim = addWithFx(THREE, goggles, new THREE.CylinderGeometry(0.060, 0.062, 0.042, 22), goggleFrameMat, {
      outlineWidth: 0.0045,
    });
    rim.rotation.x = Math.PI / 2;
    rim.position.set(s * 0.074, 0.0, 0.016);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(0.050, 20), lensGlassMat);
    lens.position.set(s * 0.074, 0.0, 0.039);
    goggles.add(lens);
  }
  const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.046, 0.024, 0.028), goggleFrameMat);
  bridge.position.set(0, 0, 0.020);
  goggles.add(bridge);
  headGroup.add(goggles);

  // Glowing emerald glass Erlenmeyer flask held proudly in rightArm!
  const flask = new THREE.Group();
  flask.position.set(0.02, 0.02, 0.045);
  flask.rotation.set(-0.08, 0.0, -0.44);

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xdaf8ff,
    transparent: true,
    opacity: 0.38,
    roughness: 0.06,
    clearcoat: 1.0,
    depthWrite: false,
  });
  const potionMat = new THREE.MeshStandardMaterial({
    color: 0x26e68a,
    emissive: 0x16c96c,
    emissiveIntensity: 1.15,
    roughness: 0.16,
  });

  const bodyGeo = new THREE.CylinderGeometry(0.032, 0.105, 0.175, 22);
  const body = new THREE.Mesh(bodyGeo, glassMat);
  body.position.y = 0.095;
  flask.add(body);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.034, 0.095, 18), glassMat);
  neck.position.y = 0.228;
  flask.add(neck);
  const lip = addWithFx(THREE, flask, new THREE.TorusGeometry(0.038, 0.008, 8, 20), matLib.materials.brushedIron, {
    outlineWidth: 0.003,
  });
  lip.rotation.x = Math.PI / 2;
  lip.position.y = 0.276;

  // Glowing bubbling emerald liquid filling lower cone
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.096, 0.095, 20), potionMat);
  liquid.position.y = 0.060;
  flask.add(liquid);

  // Subtle cartoon bubble spheres floating upward out of flask!
  const bubbleMat = new THREE.MeshBasicMaterial({ color: 0x8dffbf });
  for (const b of [
    { x: 0.0, y: 0.165, z: 0.0, r: 0.014 },
    { x: 0.015, y: 0.295, z: 0.01, r: 0.016 },
    { x: -0.014, y: 0.345, z: -0.008, r: 0.012 },
  ]) {
    const bm = new THREE.Mesh(new THREE.SphereGeometry(b.r, 12, 10), bubbleMat);
    bm.position.set(b.x, b.y, b.z);
    flask.add(bm);
  }
  rightArm.handGroup.add(flask);
}

function buildPilotExtras(THREE, rig, matLib) {
  const { headGroup, spine, chest, leftArm } = rig.joints;
  const navyClothMat = matLib.makeWovenClothMaterial(0x1c2f54, { side: THREE.FrontSide });
  const visorMat = new THREE.MeshStandardMaterial({
    color: 0x11131a,
    roughness: 0.16,
    metalness: 0.12,
    envMapIntensity: 1.25,
  });
  const scarfMat = matLib.makeWovenClothMaterial(0xc93138, { side: THREE.FrontSide });
  const brass = matLib.materials.polishedBrass;

  // Peaked navy captain cap with gold wing emblem
  const cap = new THREE.Group();
  cap.position.set(0, 0.176, -0.008);
  cap.rotation.x = -0.08;

  const bandGeo = new THREE.CylinderGeometry(0.262, 0.258, 0.064, 36);
  bandGeo.scale(1.06, 1.0, 0.96);
  addWithFx(THREE, cap, bandGeo, visorMat, { outlineWidth: 0.008 });

  const crownPts = [
    new THREE.Vector2(0.001, 0.0),
    new THREE.Vector2(0.258, 0.0),
    new THREE.Vector2(0.288, 0.064),
    new THREE.Vector2(0.304, 0.118),
    new THREE.Vector2(0.272, 0.148),
    new THREE.Vector2(0.145, 0.160),
    new THREE.Vector2(0.001, 0.164),
  ];
  const crownGeo = new THREE.LatheGeometry(crownPts, 40);
  crownGeo.scale(1.06, 1.0, 0.99);
  const crown = addWithFx(THREE, cap, crownGeo, navyClothMat, { outlineWidth: 0.011, rimMat: rig.hatRimMat });
  crown.position.y = 0.028;

  const billGeo = new THREE.CylinderGeometry(0.25, 0.30, 0.022, 24, 1, false, -0.88, 1.76);
  const bill = addWithFx(THREE, cap, billGeo, visorMat, { outlineWidth: 0.007 });
  bill.position.set(0, -0.020, 0.082);
  bill.rotation.x = 0.14;

  // Gold wing emblem centered on cap crown
  const capCenter = addWithFx(THREE, cap, new THREE.OctahedronGeometry(0.026, 0), brass, { outlineWidth: 0.003 });
  capCenter.position.set(0, 0.092, 0.280);
  for (const s of [-1, 1]) {
    const wing = addWithFx(THREE, cap, new THREE.BoxGeometry(0.062, 0.018, 0.012), brass, { outlineWidth: 0.0025 });
    wing.position.set(s * 0.044, 0.092, 0.276);
    wing.rotation.z = s * 0.18;
  }
  headGroup.add(cap);

  // Gleaming gold shoulder epaulettes
  for (const s of [-1, 1]) {
    const ep = addWithFx(THREE, chest, new THREE.BoxGeometry(0.085, 0.022, 0.058), brass, { outlineWidth: 0.004 });
    ep.position.set(s * 0.145, 0.068, 0.0);
    ep.rotation.z = -s * 0.20;
  }

  // Chest gold wings badge
  const wBadge = addWithFx(THREE, spine, new THREE.BoxGeometry(0.086, 0.018, 0.012), brass, { outlineWidth: 0.003 });
  wBadge.position.set(0.068, 0.345, 0.168);
  wBadge.rotation.y = 0.36;

  // Crimson silk flight scarf ring & trailing front knot
  const neckRing = addWithFx(
    THREE,
    spine,
    new THREE.TorusGeometry(0.108, 0.022, 12, 32),
    scarfMat,
    { outlineWidth: 0.0055, rimMat: rig.rimMat }
  );
  neckRing.rotation.x = Math.PI / 2 + 0.18;
  neckRing.position.set(0, 0.468, 0.014);
  const scarfTail = addWithFx(THREE, spine, new THREE.BoxGeometry(0.044, 0.13, 0.016), scarfMat, { outlineWidth: 0.004 });
  scarfTail.position.set(-0.022, 0.388, 0.148);
  scarfTail.rotation.z = 0.18;

  // Leather flight logbook held in leftArm
  const logbook = new THREE.Group();
  logbook.position.set(-0.02, 0.02, 0.05);
  logbook.rotation.set(-0.18, 0.28, 0.12);
  addWithFx(THREE, logbook, new THREE.BoxGeometry(0.175, 0.235, 0.028), matLib.materials.leather, { outlineWidth: 0.005 });
  const emblem = new THREE.Mesh(new THREE.OctahedronGeometry(0.028, 0), brass);
  emblem.scale.set(1.0, 1.0, 0.35);
  emblem.position.set(0, 0.02, 0.016);
  logbook.add(emblem);
  const goldBar = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.010, 0.006), brass);
  goldBar.position.set(0, -0.045, 0.016);
  logbook.add(goldBar);
  leftArm.handGroup.add(logbook);
}

function buildArtistExtras(THREE, rig, matLib) {
  const { headGroup, leftArm, rightArm } = rig.joints;
  const beretMat = matLib.makeWovenClothMaterial(0xc93138, { side: THREE.FrontSide });

  // Charming tilted crimson French beret atop the pigtails!
  const beret = new THREE.Group();
  beret.position.set(-0.035, 0.215, -0.012);
  beret.rotation.set(-0.08, 0.0, 0.24);

  const puffGeo = new THREE.SphereGeometry(0.248, 32, 20);
  puffGeo.scale(1.16, 0.42, 1.08);
  addWithFx(THREE, beret, puffGeo, beretMat, { outlineWidth: 0.011, rimMat: rig.hatRimMat });

  // Tiny classic beret stem nub at top
  const stem = addWithFx(THREE, beret, new THREE.CylinderGeometry(0.014, 0.018, 0.056, 10), beretMat, {
    outlineWidth: 0.004,
  });
  stem.position.set(0, 0.112, 0);
  stem.rotation.z = -0.18;
  headGroup.add(beret);

  // Wooden paint palette with bright glossy paint dabs in leftArm!
  const palette = new THREE.Group();
  palette.position.set(-0.03, 0.03, 0.055);
  palette.rotation.set(-0.14, 0.22, 0.14);

  const pShape = new THREE.Shape();
  pShape.absellipse(0, 0, 0.128, 0.102, 0, Math.PI * 2, false, 0);
  const thumbHole = new THREE.Path();
  thumbHole.absarc(-0.055, -0.025, 0.022, 0, Math.PI * 2, true);
  pShape.holes.push(thumbHole);
  const pGeo = new THREE.ExtrudeGeometry(pShape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
  addWithFx(THREE, palette, pGeo, matLib.materials.weatheredWood, { outlineWidth: 0.005 });

  const dabs = [
    { x: -0.02, y: 0.058, c: 0xf24b5c },
    { x: 0.042, y: 0.052, c: 0xffd43b },
    { x: 0.082, y: 0.008, c: 0x29c7ac },
    { x: 0.068, y: -0.045, c: 0x3a82f2 },
    { x: 0.012, y: -0.064, c: 0xa66cff },
  ];
  for (const d of dabs) {
    const dm = new THREE.Mesh(
      new THREE.SphereGeometry(0.022, 12, 10),
      matLib.makeGlossyProduceMaterial(d.c, { roughness: 0.18 })
    );
    dm.scale.set(1.0, 1.0, 0.45);
    dm.position.set(d.x, d.y, 0.022);
    palette.add(dm);
  }
  leftArm.handGroup.add(palette);

  // Wooden paintbrush with dipped teal bristle tip in rightArm!
  const brush = new THREE.Group();
  brush.position.set(0.02, 0.01, 0.04);
  brush.rotation.set(-0.10, 0.0, -0.42);
  const bHandle = addWithFx(
    THREE,
    brush,
    new THREE.CylinderGeometry(0.010, 0.014, 0.36, 10),
    matLib.materials.weatheredWood,
    { outlineWidth: 0.004 }
  );
  bHandle.position.y = 0.16;
  const ferrule = addWithFx(THREE, brush, new THREE.CylinderGeometry(0.015, 0.012, 0.048, 10), matLib.materials.brushedIron, {
    outlineWidth: 0.003,
  });
  ferrule.position.y = 0.355;
  const bristles = addWithFx(
    THREE,
    brush,
    new THREE.ConeGeometry(0.022, 0.068, 12),
    matLib.makeGlossyProduceMaterial(0x29c7ac, { roughness: 0.22 }),
    { outlineWidth: 0.004 }
  );
  bristles.position.y = 0.412;
  rightArm.handGroup.add(brush);
}

// ---------------------------------------------------------------------------
// Public Career Stickman Factory
// ---------------------------------------------------------------------------

/**
 * Create a career-uniformed Storybook Toon Stickman with full facial rig,
 * FK joints, `#12131A` ink outlines, Fresnel rim glow, and PBR accessories.
 *
 * @param {object} THREE
 * @param {object} [opts]
 * @param {string} [opts.career='villager'] - One of CAREER_NAMES
 * @param {object} [opts.materials] - Optional shared createStorybookMaterialLibrary() instance
 */
export function createCareerStickman(THREE, opts = {}) {
  const { career = 'villager', materials = null, gender: genderOpt, ...rest } = opts;
  const preset = CAREER_PRESETS[career] || CAREER_PRESETS.villager;
  const matLib = materials || createStorybookMaterialLibrary(THREE, { preset: 'makulay-day', seed: 4099 });
  const gender = genderOpt === 'female' || genderOpt === 'male' ? genderOpt : (preset.defaultGender || 'male');
  const isFemale = gender === 'female';

  const resolvedHairStyle =
    rest.hairStyle !== undefined
      ? rest.hairStyle
      : preset.hairStyle !== undefined
        ? preset.hairStyle
        : isFemale
          ? 'ponytail'
          : 'none';
  const resolvedHairColor = rest.hairColor || preset.hairColor || '#4E2C1E';
  const resolvedHairAccent = rest.hairAccentColor || preset.hairAccentColor || '#C93B4B';
  const resolvedLowerStyle = rest.lowerStyle || preset.lowerStyle || 'pants';
  const resolvedSkirtColor = rest.skirtColor || preset.skirtColor || '#283858';
  const resolvedMustache =
    rest.showMustache !== undefined
      ? rest.showMustache
      : isFemale
        ? false
        : preset.showMustache;

  if (preset.id === 'villager') {
    const hero = createStorybookStickman(THREE, {
      materials: matLib,
      gender,
      showMustache: resolvedMustache,
      hairStyle: resolvedHairStyle,
      hairColor: resolvedHairColor,
      hairAccentColor: resolvedHairAccent,
      lowerStyle: resolvedLowerStyle,
      skirtColor: resolvedSkirtColor,
      ...rest,
    });
    hero.career = 'villager';
    hero.careerMeta = preset;
    return hero;
  }

  let torsoTex = null;
  let rigOpts = {
    materials: matLib,
    gender,
    hat: 'none',
    showMustache: resolvedMustache,
    hairStyle: resolvedHairStyle,
    hairColor: resolvedHairColor,
    hairAccentColor: resolvedHairAccent,
    lowerStyle: resolvedLowerStyle,
    skirtColor: resolvedSkirtColor,
    eyeColor: preset.eyeColor,
    showPocket: false,
    showBelt: false,
    showCollar: false,
    showSleeves: true,
    ...rest,
  };

  if (preset.id === 'chef') {
    torsoTex = makeChefTexture(THREE);
    rigOpts = {
      ...rigOpts,
      sleeveColor: '#F5F5F7',
      sleeveCuffColor: '#D8DCE4',
    };
  } else if (preset.id === 'doctor') {
    torsoTex = makeDoctorTexture(THREE);
    rigOpts = {
      ...rigOpts,
      sleeveColor: '#F4F7FA',
      sleeveCuffColor: '#D6E0EC',
    };
  } else if (preset.id === 'firefighter') {
    torsoTex = makeFirefighterTexture(THREE);
    rigOpts = {
      ...rigOpts,
      sleeveColor: '#262B38',
      sleeveCuffColor: '#E8DF38',
      handColor: '#22242C',
      limbColor: '#1E222D',
      bootColor: '#161922',
    };
  } else if (preset.id === 'engineer') {
    torsoTex = makeEngineerTexture(THREE);
    rigOpts = {
      ...rigOpts,
      sleeveColor: '#355C8C',
      sleeveCuffColor: '#25446B',
      showBelt: true,
      beltColor: 0x4b2e1b,
      buckleColor: 0xc8a24a,
    };
  } else if (preset.id === 'police') {
    torsoTex = makePoliceTexture(THREE);
    rigOpts = {
      ...rigOpts,
      sleeveColor: '#1F355E',
      sleeveCuffColor: '#D9B146',
      showBelt: true,
      beltColor: 0x16181f,
      buckleColor: 0xe8be48,
      bootColor: '#11141C',
    };
  } else if (preset.id === 'astronaut') {
    torsoTex = makeAstronautTexture(THREE);
    rigOpts = {
      ...rigOpts,
      sleeveColor: '#F0F3F8',
      sleeveCuffColor: '#D93232',
      handColor: '#E8EDF5',
      limbColor: '#B8C2D1',
      bootColor: '#EAEFF6',
      footScale: 1.06,
    };
  } else if (preset.id === 'teacher') {
    torsoTex = makeTeacherTexture(THREE);
    rigOpts = {
      ...rigOpts,
      sleeveColor: '#8C2D42',
      sleeveCuffColor: '#6E2032',
      bootColor: '#3D241C',
    };
  } else if (preset.id === 'scientist') {
    torsoTex = makeScientistTexture(THREE);
    rigOpts = {
      ...rigOpts,
      sleeveColor: '#F4F7FB',
      sleeveCuffColor: '#D6E0EC',
      bootColor: '#262C3B',
    };
  } else if (preset.id === 'pilot') {
    torsoTex = makePilotTexture(THREE);
    rigOpts = {
      ...rigOpts,
      sleeveColor: '#1C2F54',
      sleeveCuffColor: '#F2C244',
      bootColor: '#121828',
    };
  } else if (preset.id === 'artist') {
    torsoTex = makeArtistTexture(THREE);
    rigOpts = {
      ...rigOpts,
      sleeveColor: '#FBF6EC',
      sleeveCuffColor: '#243554',
      bootColor: '#593322',
    };
  }

  const torsoMatOverride = new THREE.MeshStandardMaterial({
    map: torsoTex,
    bumpMap: matLib.textures.wovenCloth.bumpMap,
    bumpScale: preset.id === 'astronaut' ? 0.008 : 0.013,
    roughness: preset.id === 'astronaut' ? 0.48 : 0.86,
    metalness: preset.id === 'astronaut' ? 0.04 : 0.0,
    envMapIntensity: preset.id === 'astronaut' ? 0.62 : 0.24,
  });

  const rig = createStorybookStickman(THREE, {
    ...rigOpts,
    torsoMatOverride,
  });

  if (preset.id === 'chef') buildChefExtras(THREE, rig, matLib);
  else if (preset.id === 'doctor') buildDoctorExtras(THREE, rig, matLib);
  else if (preset.id === 'firefighter') buildFirefighterExtras(THREE, rig, matLib);
  else if (preset.id === 'engineer') buildEngineerExtras(THREE, rig, matLib);
  else if (preset.id === 'police') buildPoliceExtras(THREE, rig, matLib);
  else if (preset.id === 'astronaut') buildAstronautExtras(THREE, rig, matLib);
  else if (preset.id === 'teacher') buildTeacherExtras(THREE, rig, matLib);
  else if (preset.id === 'scientist') buildScientistExtras(THREE, rig, matLib);
  else if (preset.id === 'pilot') buildPilotExtras(THREE, rig, matLib);
  else if (preset.id === 'artist') buildArtistExtras(THREE, rig, matLib);

  rig.career = preset.id;
  rig.careerMeta = preset;
  return rig;
}
