/**
 * Storybook Toon Stickman — Engine-agnostic Three.js vertical slice.
 * Uses reusable modules:
 *   - lib/expressions.js  (8 deterministic expressions, gaze tracking, auto-blink, visemes)
 *   - lib/environments.js (makulay-day, malambot-night, sunset-fiesta 3D village presets)
 *
 * Contract: export createScene({ THREE, width, height }) -> { scene, camera, renderAt, meta }
 * Determinism: pure function of `t` (seconds), seeded PRNG only, zero rAF/Date.now().
 */

import {
  EXPRESSION_NAMES,
  EXPRESSIONS,
  blendExpression,
  evaluateExpressionTimeline,
  applyExpression,
} from '../skills/storybook-toon-stickman/lib/expressions.js';
import {
  ENVIRONMENT_PRESETS,
  createStorybookEnvironment,
  groundHeight,
  pathCenterX,
  mulberry32,
} from '../skills/storybook-toon-stickman/lib/environments.js';
import { createStorybookMaterialLibrary } from '../skills/storybook-toon-stickman/lib/materials.js';

export {
  EXPRESSION_NAMES,
  EXPRESSIONS,
  blendExpression,
  evaluateExpressionTimeline,
  ENVIRONMENT_PRESETS,
  createStorybookEnvironment,
  groundHeight,
  pathCenterX,
  mulberry32,
};

export function createInkMaterial(THREE, width = 0.012, color = 0x12131a) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uWidth: { value: width },
    },
    vertexShader: `
      uniform float uWidth;
      void main() {
        vec3 n = normalize(normal);
        vec3 extruded = position + n * uWidth;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });
}

export function createRimMaterial(THREE, color = 0xffd27a, power = 2.6, strength = 0.55) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uPower: { value: power },
      uStrength: { value: strength },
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
      uniform vec3 uColor;
      uniform float uPower;
      uniform float uStrength;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float ndotv = abs(dot(normalize(vNormal), normalize(vViewPos)));
        float fresnel = pow(1.0 - ndotv, uPower);
        gl_FragColor = vec4(uColor * fresnel * uStrength, fresnel * uStrength);
      }
    `,
  });
}

export function addWithFx(
  THREE,
  parent,
  geometry,
  material,
  { outlineWidth = 0.012, rimMat = null, castShadow = true, receiveShadow = true } = {}
) {
  const mesh = new THREE.Mesh(geometry, material);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  parent.add(mesh);

  if (outlineWidth > 0) {
    const ink = new THREE.Mesh(geometry, createInkMaterial(THREE, outlineWidth));
    ink.castShadow = false;
    ink.receiveShadow = false;
    mesh.add(ink);
  }
  if (rimMat) {
    const rim = new THREE.Mesh(geometry, rimMat);
    rim.castShadow = false;
    rim.receiveShadow = false;
    mesh.add(rim);
  }
  return mesh;
}

// ---------------------------------------------------------------------------
// Character Procedural Canvas Textures
// ---------------------------------------------------------------------------

function makeHeadTexture(THREE) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Smooth porcelain cream base with gentle chin/forehead warmth
  const baseGrad = ctx.createLinearGradient(0, 0, 0, h);
  baseGrad.addColorStop(0.0, '#F1EBE5');
  baseGrad.addColorStop(0.42, '#F7F2ED');
  baseGrad.addColorStop(0.82, '#EDE5DE');
  baseGrad.addColorStop(1.0, '#DDD2C9');
  ctx.fillStyle = baseGrad;
  ctx.fillRect(0, 0, w, h);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeBlushTexture(THREE, warmer = false) {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  if (warmer) {
    g.addColorStop(0.0, 'rgba(240, 108, 128, 0.96)');
    g.addColorStop(0.55, 'rgba(242, 140, 152, 0.52)');
    g.addColorStop(1.0, 'rgba(242, 140, 152, 0.0)');
  } else {
    g.addColorStop(0.0, 'rgba(232, 118, 122, 0.92)');
    g.addColorStop(0.55, 'rgba(234, 146, 146, 0.45)');
    g.addColorStop(1.0, 'rgba(234, 146, 146, 0.0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function shadeHexColor(THREE, hex, lightnessMult = 0.84, satMult = 1.02) {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  c.setHSL(
    hsl.h,
    Math.max(0, Math.min(1, hsl.s * satMult)),
    Math.max(0, Math.min(1, hsl.l * lightnessMult))
  );
  return `#${c.getHexString()}`;
}

function makeRibbedCollarBump(THREE) {
  const w = 256;
  const h = 64;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, w, h);
  for (let x = 0; x < w; x += 4) {
    ctx.fillStyle = '#D8D8D8';
    ctx.fillRect(x, 0, 2, h);
    ctx.fillStyle = '#3A3A3A';
    ctx.fillRect(x + 2, 0, 2, h);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.needsUpdate = true;
  return tex;
}

function makePocketTexture(THREE, shirtColor = '#3A7EC2') {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');

  const pocketBase = shadeHexColor(THREE, shirtColor, 0.89, 1.02);
  const pocketBand = shadeHexColor(THREE, shirtColor, 0.78, 1.04);
  const stitch = shadeHexColor(THREE, shirtColor, 1.34, 0.70);

  ctx.fillStyle = pocketBase;
  ctx.fillRect(0, 0, s, s);

  // Folded top pocket hem band
  ctx.fillStyle = pocketBand;
  ctx.fillRect(0, 0, s, 26);

  // Subtle vertical cotton knit texture
  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 0; x < s; x += 8) ctx.fillRect(x, 0, 2, s);

  // Crisp stitched border & top hem double-stitch
  ctx.strokeStyle = stitch;
  ctx.lineWidth = 4;
  ctx.setLineDash([8, 6]);
  ctx.beginPath();
  ctx.moveTo(8, 22);
  ctx.lineTo(s - 8, 22);
  ctx.stroke();

  ctx.strokeRect(8, 8, s - 16, s - 16);
  ctx.setLineDash([]);

  // Crisp dark comic border outline along edges
  ctx.strokeStyle = 'rgba(18, 19, 26, 0.62)';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, 3, s - 6, s - 6);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeRegularShirtTexture(THREE, shirtColor = '#3A7EC2') {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  const rand = mulberry32(90210);

  // Matches torsoGeo LatheGeometry UV: y = -0.025 (bottom, canvas y = h) .. 0.496 (top, canvas y = 0)
  const yToCanvas = (y) => (1 - THREE.MathUtils.clamp((y + 0.025) / 0.521, 0, 1)) * h;
  const waistY = yToCanvas(0.132);
  const fx = w * 0.5;

  const shirtTop = shadeHexColor(THREE, shirtColor, 1.12, 0.96);
  const shirtMid = new THREE.Color(shirtColor).getStyle();
  const shirtBot = shadeHexColor(THREE, shirtColor, 0.80, 1.04);
  const collarTrim = shadeHexColor(THREE, shirtColor, 0.78, 1.06);
  const stitch = shadeHexColor(THREE, shirtColor, 1.35, 0.70);

  // Upper torso: everyday matte cotton crewneck t-shirt
  const shirtGrad = ctx.createLinearGradient(0, 0, 0, waistY);
  shirtGrad.addColorStop(0.0, shirtTop);
  shirtGrad.addColorStop(0.55, shirtMid);
  shirtGrad.addColorStop(1.0, shirtBot);
  ctx.fillStyle = shirtGrad;
  ctx.fillRect(0, 0, w, waistY + 6);

  // Subtle cotton jersey knit vertical lines & organic speckle
  for (let x = 0; x < w; x += 12) {
    ctx.fillStyle = x % 24 === 0 ? 'rgba(255,255,255,0.028)' : 'rgba(0,0,0,0.022)';
    ctx.fillRect(x, 0, 2, waistY);
  }
  for (let i = 0; i < 650; i++) {
    const gx = rand() * w;
    const gy = rand() * waistY;
    ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(12,18,28,0.035)';
    ctx.fillRect(gx, gy, 3, 2);
  }

  // Subtle side seams (u = 0.25 and u = 0.75)
  ctx.strokeStyle = 'rgba(18, 28, 44, 0.22)';
  ctx.lineWidth = 3;
  for (const sx of [w * 0.25, w * 0.75]) {
    ctx.beginPath();
    ctx.moveTo(sx, 0);
    ctx.lineTo(sx, waistY);
    ctx.stroke();
  }

  // Gentle crewneck front collar shadow scoop (frames the 3D ribbed collar cleanly)
  ctx.fillStyle = collarTrim;
  ctx.beginPath();
  ctx.ellipse(fx, yToCanvas(0.476), 148, 30, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(18, 19, 26, 0.30)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(fx, yToCanvas(0.476), 152, 33, 0, 0.12 * Math.PI, 0.88 * Math.PI);
  ctx.stroke();

  // Soft cast shadow on left chest beneath 3D pocket (matches pocketMesh theta = 0.415)
  const px = fx + Math.round((0.415 / (Math.PI * 2)) * w);
  const py = yToCanvas(0.306);
  ctx.fillStyle = 'rgba(12, 22, 36, 0.20)';
  ctx.beginPath();
  ctx.roundRect(px - 33, py - 30, 70, 72, [2, 2, 10, 10]);
  ctx.fill();

  // Double-stitched bottom shirt hem seam sitting cleanly above the 3D hem lip
  const hemY1 = yToCanvas(0.163);
  const hemY2 = yToCanvas(0.153);
  ctx.strokeStyle = stitch;
  ctx.lineWidth = 2.6;
  ctx.setLineDash([12, 7]);
  ctx.beginPath();
  ctx.moveTo(0, hemY1);
  ctx.lineTo(w, hemY1);
  ctx.moveTo(0, hemY2);
  ctx.lineTo(w, hemY2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Lower torso (~30%): classic dark denim/navy everyday pants (#2A3950)
  const pantsGrad = ctx.createLinearGradient(0, waistY, 0, h);
  pantsGrad.addColorStop(0.0, '#2F4059');
  pantsGrad.addColorStop(0.45, '#2A3950');
  pantsGrad.addColorStop(1.0, '#1D283A');
  ctx.fillStyle = pantsGrad;
  ctx.fillRect(0, waistY, w, h - waistY);

  // Subtle diagonal denim twill texture
  ctx.strokeStyle = 'rgba(255,255,255,0.032)';
  ctx.lineWidth = 2;
  for (let x = -h; x < w + h; x += 14) {
    ctx.beginPath();
    ctx.moveTo(x, waistY);
    ctx.lineTo(x + (h - waistY) * 0.42, h);
    ctx.stroke();
  }

  // Soft shadow lip directly beneath shirt hem / belt line
  const waistShadow = ctx.createLinearGradient(0, waistY - 2, 0, waistY + 26);
  waistShadow.addColorStop(0.0, 'rgba(10, 14, 22, 0.50)');
  waistShadow.addColorStop(1.0, 'rgba(10, 14, 22, 0.0)');
  ctx.fillStyle = waistShadow;
  ctx.fillRect(0, waistY - 2, w, 28);

  // Classic jeans topstitching (front fly J-curve + subtle curved hip pocket arcs)
  ctx.strokeStyle = 'rgba(196, 162, 106, 0.52)';
  ctx.lineWidth = 3;
  ctx.setLineDash([7, 5]);
  // Front fly seam
  ctx.beginPath();
  ctx.moveTo(fx, waistY + 18);
  ctx.lineTo(fx, h - 18);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(fx + 14, waistY + 22);
  ctx.lineTo(fx + 14, h - 54);
  ctx.quadraticCurveTo(fx + 14, h - 38, fx, h - 34);
  ctx.stroke();
  // Front hip pocket openings
  for (const s of [-1, 1]) {
    ctx.beginPath();
    ctx.moveTo(fx + s * 104, waistY + 22);
    ctx.quadraticCurveTo(fx + s * 136, waistY + 56, fx + s * 176, waistY + 54);
    ctx.stroke();
  }
  ctx.setLineDash([]);

  // Subtle belt loops rising across the upper denim band
  ctx.fillStyle = '#233045';
  for (const lx of [fx - 130, fx + 130, w * 0.25, w * 0.75, 4]) {
    ctx.fillRect(lx - 7, waistY - 2, 14, 34);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeTunicTexture(THREE) {
  const w = 1024;
  const h = 512;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');

  // Royal purple base
  const bodyGrad = ctx.createLinearGradient(0, 0, 0, h);
  bodyGrad.addColorStop(0.0, '#7834B8');
  bodyGrad.addColorStop(0.65, '#6A28A8');
  bodyGrad.addColorStop(1.0, '#4E1B80');
  ctx.fillStyle = bodyGrad;
  ctx.fillRect(0, 0, w, h);

  ctx.fillStyle = 'rgba(255,255,255,0.035)';
  for (let x = 0; x < w; x += 16) {
    ctx.fillRect(x, 0, 3, h);
  }

  const fx = w * 0.5;
  ctx.fillStyle = '#F2ECE4';
  ctx.beginPath();
  ctx.moveTo(fx - 185, 118);
  ctx.lineTo(fx + 185, 118);
  ctx.lineTo(fx, 296);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = 'rgba(62, 34, 92, 0.28)';
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(fx - 185, 118);
  ctx.lineTo(fx, 296);
  ctx.lineTo(fx + 185, 118);
  ctx.stroke();

  ctx.strokeStyle = '#191922';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(fx, 118);
  ctx.lineTo(fx, 294);
  ctx.stroke();

  const scarfGrad = ctx.createLinearGradient(0, 0, 0, 128);
  scarfGrad.addColorStop(0.0, '#F5AE2E');
  scarfGrad.addColorStop(0.58, '#E8961E');
  scarfGrad.addColorStop(1.0, '#C87810');
  ctx.fillStyle = scarfGrad;
  ctx.fillRect(0, 0, w, 128);

  ctx.fillStyle = 'rgba(40, 20, 12, 0.38)';
  ctx.fillRect(0, 123, w, 6);

  const beltTop = 374;
  const beltH = 54;
  ctx.fillStyle = '#2A1E24';
  ctx.fillRect(0, beltTop, w, beltH);
  ctx.fillStyle = '#3F2F37';
  ctx.fillRect(0, beltTop + 6, w, 6);
  ctx.fillStyle = '#191216';
  ctx.fillRect(0, beltTop + beltH - 5, w, 5);

  ctx.fillStyle = '#2D1446';
  ctx.fillRect(0, 466, w, 46);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function makeIrisTexture(THREE, baseColor = null) {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const cx = s / 2;
  const cy = s / 2;

  let outerRing = '#0D5259';
  let innerGlow = '#44DDD2';
  let midColor = '#1FA3A3';
  let rimColor = '#127078';
  let deepEdge = '#0B3A40';

  if (baseColor) {
    midColor = new THREE.Color(baseColor).getStyle();
    innerGlow = shadeHexColor(THREE, baseColor, 1.38, 0.95);
    rimColor = shadeHexColor(THREE, baseColor, 0.72, 1.05);
    outerRing = shadeHexColor(THREE, baseColor, 0.50, 1.06);
    deepEdge = shadeHexColor(THREE, baseColor, 0.36, 1.08);
  }

  ctx.fillStyle = outerRing;
  ctx.fillRect(0, 0, s, s);

  const g = ctx.createRadialGradient(cx, cy, s * 0.14, cx, cy, s * 0.5);
  g.addColorStop(0.0, innerGlow);
  g.addColorStop(0.55, midColor);
  g.addColorStop(0.85, rimColor);
  g.addColorStop(1.0, deepEdge);
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, s * 0.5, 0, Math.PI * 2);
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

// ---------------------------------------------------------------------------
// Hero Character Rig ("Cartoon-PBR Hybrid Stickman")
// ---------------------------------------------------------------------------

export function createStorybookStickman(THREE, opts = {}) {
  const gender = opts.gender === 'female' ? 'female' : 'male';
  const isFemale = gender === 'female';
  const {
    outfit = 'regular-shirt',
    shirtColor = '#3A7EC2',
    hat = 'straw',
    hatBandColor = '#B8292F',
    showMustache = !isFemale,
    showLashes = isFemale,
    hairStyle = isFemale ? 'ponytail' : 'none',
    hairColor = '#4E2C1E',
    hairAccentColor = '#C93B4B',
    lowerStyle = 'pants',
    skirtColor = '#283858',
    eyeColor = null,
    materials = null,
    torsoMatOverride = null,
    sleeveColor = null,
    sleeveCuffColor = null,
    showPocket = true,
    showBelt = true,
    showCollar = true,
    showSleeves = true,
    handColor = null,
    limbColor = null,
    bootColor = null,
    footScale = 1.0,
    pantsColor = null,
    beltColor = null,
    buckleColor = null,
  } = opts;
  const isRegularShirt = outfit !== 'explorer-tunic';

  const rimMat = createRimMaterial(THREE, 0xffdc88, 2.15, 0.95);
  const hatRimMat = createRimMaterial(THREE, 0xffe59e, 2.05, 0.92);
  const heroMatLib = materials || createStorybookMaterialLibrary(THREE, { preset: 'makulay-day', seed: 4099 });

  const headTex = makeHeadTexture(THREE);
  const blushTex = makeBlushTexture(THREE, isFemale);
  const torsoTex = torsoMatOverride
    ? null
    : isRegularShirt
      ? makeRegularShirtTexture(THREE, shirtColor)
      : makeTunicTexture(THREE);
  const irisTex = makeIrisTexture(THREE, eyeColor);

  // Smooth satin porcelain head (clean contrast against matte woven cloth & shiny brass!)
  const headMat = new THREE.MeshStandardMaterial({
    map: headTex,
    roughness: 0.34,
    metalness: 0.02,
    emissive: 0x2e231d,
    emissiveIntensity: 0.20,
    envMapIntensity: 0.62,
  });
  // Matte cotton woven cloth torso (regular shirt + denim pants, or explorer tunic variant, or custom override)
  const tunicMat = torsoMatOverride || new THREE.MeshStandardMaterial({
    map: torsoTex,
    bumpMap: heroMatLib.textures.wovenCloth.bumpMap,
    bumpScale: isRegularShirt ? 0.013 : 0.015,
    roughness: isRegularShirt ? 0.88 : 0.87,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  const activeSleeveHex = sleeveColor || shirtColor;
  const collarHex = sleeveCuffColor || shadeHexColor(THREE, activeSleeveHex, 0.82, 1.04);
  const sleeveMat = new THREE.MeshStandardMaterial({
    color: activeSleeveHex,
    bumpMap: heroMatLib.textures.wovenCloth.bumpMap,
    bumpScale: 0.013,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  const collarMat = isRegularShirt && showCollar
    ? new THREE.MeshStandardMaterial({
        color: collarHex,
        bumpMap: makeRibbedCollarBump(THREE),
        bumpScale: 0.016,
        roughness: 0.90,
        metalness: 0.0,
        envMapIntensity: 0.20,
      })
    : null;
  const sleeveCuffMat = isRegularShirt
    ? new THREE.MeshStandardMaterial({
        color: collarHex,
        bumpMap: heroMatLib.textures.wovenCloth.bumpMap,
        bumpScale: 0.014,
        roughness: 0.89,
        metalness: 0.0,
        envMapIntensity: 0.20,
      })
    : null;
  const pocketMat = isRegularShirt && showPocket
    ? new THREE.MeshStandardMaterial({
        map: makePocketTexture(THREE, shirtColor),
        bumpMap: heroMatLib.textures.wovenCloth.bumpMap,
        bumpScale: 0.013,
        roughness: 0.88,
        metalness: 0.0,
        envMapIntensity: 0.22,
        polygonOffset: true,
        polygonOffsetFactor: -1,
        polygonOffsetUnits: -1,
      })
    : null;
  // Matte woven cloth boater crown & band
  const hatCrownMat = new THREE.MeshStandardMaterial({
    color: 0x263248,
    bumpMap: heroMatLib.textures.wovenCloth.bumpMap,
    bumpScale: 0.014,
    roughness: 0.86,
    metalness: 0.0,
    envMapIntensity: 0.22,
  });
  const hatBandMat = new THREE.MeshStandardMaterial({
    color: 0xeae4d3,
    bumpMap: heroMatLib.textures.wovenCloth.bumpMap,
    bumpScale: 0.012,
    roughness: 0.88,
    metalness: 0.0,
    envMapIntensity: 0.20,
  });
  // Semi-gloss pebbled leather brim, belt & mittens
  const hatBrimMat = new THREE.MeshStandardMaterial({
    color: 0x6e3f24,
    bumpMap: heroMatLib.textures.leather.bumpMap,
    bumpScale: 0.012,
    roughness: 0.46,
    metalness: 0.04,
    envMapIntensity: 0.56,
  });
  const beltLeatherMat = new THREE.MeshStandardMaterial({
    color: beltColor !== null ? beltColor : (isRegularShirt ? 0x3d2a20 : 0x2d1e24),
    bumpMap: heroMatLib.textures.leather.bumpMap,
    bumpScale: 0.014,
    roughness: isRegularShirt ? 0.48 : 0.44,
    metalness: 0.04,
    envMapIntensity: 0.62,
  });
  // Brushed brass buckle for regular-shirt vs polished brass for explorer-tunic
  const regularBuckleMat = new THREE.MeshStandardMaterial({
    color: buckleColor !== null ? buckleColor : 0xc8a24a,
    bumpMap: heroMatLib.textures.polishedBrass.bumpMap,
    bumpScale: 0.008,
    roughness: 0.28,
    metalness: 0.86,
    envMapIntensity: 1.32,
  });
  const goldMat = heroMatLib.materials.polishedBrass;
  const badgeMat = heroMatLib.materials.polishedBrass;
  // Crisp satin dark navy-charcoal stick limbs & leather-sheen shoes
  const limbMat = new THREE.MeshStandardMaterial({
    color: limbColor !== null ? limbColor : 0x3b425d,
    roughness: 0.44,
    metalness: limbColor !== null ? 0.06 : 0.14,
    envMapIntensity: 0.52,
  });
  const bootMat = bootColor !== null
    ? new THREE.MeshStandardMaterial({
        color: bootColor,
        roughness: 0.36,
        metalness: 0.06,
        envMapIntensity: 0.62,
      })
    : limbMat;
  const handMat = new THREE.MeshStandardMaterial({
    color: handColor !== null ? handColor : 0x4a2e1b,
    bumpMap: heroMatLib.textures.leather.bumpMap,
    bumpScale: 0.012,
    roughness: 0.46,
    metalness: 0.04,
    envMapIntensity: 0.56,
  });
  const inkDarkMat = new THREE.MeshBasicMaterial({ color: 0x111318 });
  const browMat = new THREE.MeshBasicMaterial({ color: 0x1a1b22 });
  const mustacheMat = new THREE.MeshStandardMaterial({
    color: 0x4e2c1e,
    roughness: 0.62,
    metalness: 0.0,
    envMapIntensity: 0.25,
  });
  // Zero glare / zero specular blowout on eyeballs!
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshBasicMaterial({ map: irisTex });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0d1117 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  // Lit porcelain matching the egg head shader response (zero unlit white sticker box!)
  const lidPorcelainMat = new THREE.MeshStandardMaterial({
    color: 0xf1ebe4,
    roughness: 0.34,
    metalness: 0.02,
    emissive: 0x2e231d,
    emissiveIntensity: 0.20,
    envMapIntensity: 0.62,
  });
  const mouthInMat = new THREE.MeshBasicMaterial({ color: 0x3d151e });
  const tongueMat = new THREE.MeshBasicMaterial({ color: 0xd66a7a });
  const toothMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const blushMat = new THREE.MeshBasicMaterial({
    map: blushTex,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const root = new THREE.Group();

  // Proportions (total height ~1.85m, soles flush at y = 0)
  const footSoleY = 0.0;
  const footHalfH = 0.015;
  const legUpperLen = 0.325;
  const legLowerLen = 0.315;
  const hipHeight = legUpperLen + legLowerLen + footHalfH * 1.45;

  const hips = new THREE.Group();
  hips.position.y = hipHeight;
  root.add(hips);

  const spine = new THREE.Group();
  hips.add(spine);

  const torsoPts = [
    new THREE.Vector2(0.001, -0.025),
    new THREE.Vector2(0.11, -0.01),
    new THREE.Vector2(0.165, 0.045),
    new THREE.Vector2(0.175, 0.14),
    new THREE.Vector2(0.168, 0.30),
    new THREE.Vector2(0.152, 0.425),
    new THREE.Vector2(0.132, 0.478),
    new THREE.Vector2(0.08, 0.492),
    new THREE.Vector2(0.001, 0.496),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoPts, 40);
  const tPos = torsoGeo.attributes.position;
  const tUV = torsoGeo.attributes.uv;
  for (let i = 0; i < tPos.count; i++) {
    const y = tPos.getY(i);
    tUV.setY(i, THREE.MathUtils.clamp((y + 0.025) / 0.521, 0, 1));
  }
  tUV.needsUpdate = true;
  torsoGeo.rotateY(Math.PI);
  addWithFx(THREE, spine, torsoGeo, tunicMat, { outlineWidth: 0.013, rimMat });

  if (isRegularShirt) {
    if (showBelt) {
      // Clean everyday leather belt sitting over the denim pants waist
      const beltStrap = new THREE.Mesh(
        new THREE.TorusGeometry(0.169, 0.0115, 10, 36),
        beltLeatherMat
      );
      beltStrap.rotation.x = Math.PI / 2;
      beltStrap.scale.set(1.0, 1.0, 1.55);
      beltStrap.position.y = 0.118;
      spine.add(beltStrap);

      // Subtle raised shirt bottom hem lip overhanging the belt/pants top edge
      const hemLip = addWithFx(
        THREE,
        spine,
        new THREE.TorusGeometry(0.171, 0.007, 10, 38),
        sleeveCuffMat,
        { outlineWidth: 0.004, rimMat: null, castShadow: false }
      );
      hemLip.rotation.x = Math.PI / 2;
      hemLip.position.y = 0.141;

      // Modest brushed-brass belt buckle (#C8A24A) with leather center & prong pin
      const buckleGroup = new THREE.Group();
      buckleGroup.position.set(0, 0.118, 0.181);
      addWithFx(THREE, buckleGroup, new THREE.BoxGeometry(0.068, 0.048, 0.018), regularBuckleMat, {
        outlineWidth: 0.0035,
      });
      const innerStrap = new THREE.Mesh(new THREE.BoxGeometry(0.044, 0.028, 0.021), beltLeatherMat);
      buckleGroup.add(innerStrap);
      const prong = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.032, 0.023), regularBuckleMat);
      prong.position.x = -0.004;
      buckleGroup.add(prong);
      spine.add(buckleGroup);
    }

    if (showPocket && pocketMat) {
      // Curved stitched left chest pocket (character's left = viewer's right, +X)
      const pocketArc = new THREE.CylinderGeometry(0.168, 0.1715, 0.068, 12, 1, true, 0.22, 0.39);
      const pocketMesh = addWithFx(THREE, spine, pocketArc, pocketMat, {
        outlineWidth: 0.0,
        castShadow: false,
        receiveShadow: true,
      });
      pocketMesh.position.y = 0.306;
    }

    if (showCollar && collarMat) {
      // Clean ribbed crewneck collar ring sitting snugly at the shirt neckline
      const collarGeo = new THREE.TorusGeometry(0.103, 0.023, 16, 36);
      collarGeo.rotateX(Math.PI / 2);
      collarGeo.scale(1.06, 0.90, 1.0);
      const collarMesh = addWithFx(THREE, spine, collarGeo, collarMat, {
        outlineWidth: 0.006,
        rimMat,
      });
      collarMesh.position.set(0, 0.474, 0.015);
      collarMesh.rotation.x = 0.20;
    }
  } else {
    // Explorer tunic variant: semi-gloss pebbled leather waist belt strap
    const beltStrap = new THREE.Mesh(
      new THREE.TorusGeometry(0.168, 0.015, 10, 36),
      beltLeatherMat
    );
    beltStrap.rotation.x = Math.PI / 2;
    beltStrap.scale.set(1.02, 1.0, 1.45);
    beltStrap.position.y = 0.094;
    spine.add(beltStrap);

    // Shiny polished brass belt buckle
    const buckleGroup = new THREE.Group();
    buckleGroup.position.set(0, 0.092, 0.176);
    addWithFx(THREE, buckleGroup, new THREE.BoxGeometry(0.094, 0.074, 0.022), goldMat, {
      outlineWidth: 0.004,
    });
    buckleGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.026), inkDarkMat));
    spine.add(buckleGroup);

    // Shiny polished brass chest badge
    const badgeMesh = addWithFx(
      THREE,
      spine,
      new THREE.CylinderGeometry(0.026, 0.026, 0.014, 22),
      badgeMat,
      { outlineWidth: 0.003 }
    );
    badgeMesh.rotation.x = Math.PI / 2 + 0.06;
    badgeMesh.position.set(0.068, 0.305, 0.170);
  }

  // Optional flared pleated A-line skirt wrapped cleanly around the lower waist
  if (lowerStyle === 'skirt') {
    const skirtMat = new THREE.MeshStandardMaterial({
      color: skirtColor,
      bumpMap: heroMatLib.textures.wovenCloth.bumpMap,
      bumpScale: 0.015,
      roughness: 0.86,
      metalness: 0.0,
      side: THREE.DoubleSide,
      envMapIntensity: 0.24,
    });
    const skirtPts = [
      new THREE.Vector2(0.001, -0.145),
      new THREE.Vector2(0.288, -0.142),
      new THREE.Vector2(0.272, -0.075),
      new THREE.Vector2(0.236, 0.005),
      new THREE.Vector2(0.198, 0.082),
      new THREE.Vector2(0.175, 0.132),
      new THREE.Vector2(0.168, 0.142),
    ];
    const skirtGeo = new THREE.LatheGeometry(skirtPts, 48);
    const sp = skirtGeo.attributes.position;
    for (let i = 0; i < sp.count; i++) {
      const vx = sp.getX(i);
      const vy = sp.getY(i);
      const vz = sp.getZ(i);
      const r = Math.hypot(vx, vz);
      if (r > 0.05) {
        const ang = Math.atan2(vz, vx);
        const flareAmt = THREE.MathUtils.clamp((0.14 - vy) / 0.28, 0, 1);
        const pleat = Math.cos(ang * 12) * 0.011 * flareAmt;
        const nr = r + pleat;
        sp.setX(i, (vx / r) * nr);
        sp.setZ(i, (vz / r) * nr);
      }
    }
    sp.needsUpdate = true;
    skirtGeo.computeVertexNormals();
    addWithFx(THREE, spine, skirtGeo, skirtMat, { outlineWidth: 0.010, rimMat });

    // Clean waist band ring at top of skirt
    const skirtBand = addWithFx(
      THREE,
      spine,
      new THREE.TorusGeometry(0.172, 0.010, 10, 38),
      skirtMat,
      { outlineWidth: 0.004 }
    );
    skirtBand.rotation.x = Math.PI / 2;
    skirtBand.position.y = 0.134;
  }

  const chest = new THREE.Group();
  chest.position.y = 0.375;
  spine.add(chest);

  const neck = new THREE.Group();
  neck.position.y = 0.095;
  chest.add(neck);

  if (isRegularShirt) {
    // Short porcelain neck connector rising out of the crewneck collar into the head
    const neckGeo = new THREE.CylinderGeometry(0.068, 0.073, 0.088, 22);
    const neckMesh = addWithFx(THREE, neck, neckGeo, lidPorcelainMat, {
      outlineWidth: 0.006,
      rimMat: null,
    });
    neckMesh.position.y = 0.028;
  }

  const headRadius = 0.265;
  const headGroup = new THREE.Group();
  headGroup.position.y = isRegularShirt ? 0.288 : 0.268;
  neck.add(headGroup);

  const headGeo = new THREE.SphereGeometry(headRadius, 36, 28);
  headGeo.rotateY(-Math.PI / 2);
  headGeo.scale(1.06, 0.96, 0.94);
  addWithFx(THREE, headGroup, headGeo, headMat, { outlineWidth: 0.0135, rimMat });

  // Helper to place features cleanly hugging the scaled egg head surface
  const rx = headRadius * 1.06;
  const ry = headRadius * 0.96;
  const rz = headRadius * 0.94;
  function placeOnFace(obj, yaw, pitch, lift = 0.006) {
    const nx = Math.sin(yaw) * Math.cos(pitch);
    const ny = Math.sin(pitch);
    const nz = Math.cos(yaw) * Math.cos(pitch);
    const px = nx * rx;
    const py = ny * ry;
    const pz = nz * rz;
    const len = Math.sqrt(nx * nx + ny * ny + nz * nz);
    obj.position.set(px + (nx / len) * lift, py + (ny / len) * lift, pz + (nz / len) * lift);
    const lookTarget = obj.position
      .clone()
      .add(new THREE.Vector3(nx / (rx * rx), ny / (ry * ry), nz / (rz * rz)).normalize());
    obj.lookAt(lookTarget);
    obj.userData.basePos = obj.position.clone();
    obj.userData.baseRot = obj.rotation.clone();
  }

  // Animated Rosy Blush Cheek Decals
  const blushMeshes = [];
  for (const side of [-1, 1]) {
    const blush = new THREE.Mesh(new THREE.PlaneGeometry(0.118, 0.072), blushMat);
    placeOnFace(blush, side * 0.44, -0.145, 0.005);
    headGroup.add(blush);
    blushMeshes.push(blush);
  }

  // Expressive Cartoon Eyes (with zero-glare matte fills, gaze tracking, upper lid hood & clean closed ^ arcs)
  function buildEye(side) {
    const eyePivot = new THREE.Group();
    placeOnFace(eyePivot, side * 0.305, 0.115, 0.005);

    const scaleGroup = new THREE.Group();
    eyePivot.add(scaleGroup);

    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.068, 28), inkDarkMat);
    scaleGroup.add(ring);

    const sclera = new THREE.Mesh(new THREE.CircleGeometry(0.056, 28), scleraMat);
    sclera.position.z = 0.003;
    scaleGroup.add(sclera);

    const irisPivot = new THREE.Group();
    irisPivot.position.z = 0.006;
    scaleGroup.add(irisPivot);

    irisPivot.add(new THREE.Mesh(new THREE.CircleGeometry(0.035, 24), irisMat));

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.0165, 20), pupilMat);
    pupil.position.z = 0.002;
    irisPivot.add(pupil);

    const catchBig = new THREE.Mesh(new THREE.CircleGeometry(0.010, 14), catchMat);
    catchBig.position.set(-0.011, 0.012, 0.004);
    irisPivot.add(catchBig);

    const catchSmall = new THREE.Mesh(new THREE.CircleGeometry(0.005, 12), catchMat);
    catchSmall.position.set(0.010, -0.010, 0.004);
    irisPivot.add(catchSmall);

    // Optional crisp cartoon eyelashes fanning cleanly off the outer upper rim
    // Attached to scaleGroup so they auto-hide during wink / joyClosed and squash on blink!
    if (showLashes) {
      const lashDefs = [
        { ang: 0.24, len: 0.032, curl: 0.010 },
        { ang: 0.56, len: 0.036, curl: 0.012 },
        { ang: 0.90, len: 0.028, curl: 0.009 },
      ];
      for (const ld of lashDefs) {
        const a = side === 1 ? ld.ang : Math.PI - ld.ang;
        const r0 = 0.064;
        const r1 = r0 + ld.len;
        const x0 = Math.cos(a) * r0;
        const y0 = Math.sin(a) * r0;
        const x1 = Math.cos(a) * r1 + side * 0.005;
        const y1 = Math.sin(a) * r1 + ld.curl;
        const xm = (x0 + x1) * 0.5 + side * 0.002;
        const ym = (y0 + y1) * 0.5 - 0.002;
        const lCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(x0, y0, 0.003),
          new THREE.Vector3(xm, ym, 0.0035),
          new THREE.Vector3(x1, y1, 0.004),
        ]);
        scaleGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lCurve, 6, 0.0058, 6, false), inkDarkMat));
      }
    }

    // True circular-chord upper eyelid hood strictly clipped inside r = 0.0685
    // Centered at (0, 0) so tilting keeps the entire lid locked cleanly inside the eye ring!
    const lidR = 0.0685;
    const lidHood = new THREE.Group();
    lidHood.position.set(0, 0, 0.011);
    lidHood.visible = false;
    scaleGroup.add(lidHood);

    const lidCache = new Map();
    let activeLidKey = null;
    function updateLid(lidTop, lidTilt) {
      if (lidTop <= 0.02) {
        lidHood.visible = false;
        return;
      }
      lidHood.visible = true;
      lidHood.rotation.z = lidTilt;
      const bucket = Math.max(1, Math.min(20, Math.round(lidTop * 25)));
      if (activeLidKey === bucket) return;
      activeLidKey = bucket;

      while (lidHood.children.length) lidHood.remove(lidHood.children[0]);
      let cached = lidCache.get(bucket);
      if (!cached) {
        const lidFrac = bucket / 25;
        const cutY = Math.max(-0.02, Math.min(lidR - 0.008, lidR - lidFrac * 0.152));
        const startAng = Math.asin(cutY / lidR);
        const endAng = Math.PI - startAng;

        const capShape = new THREE.Shape();
        capShape.absarc(0, 0, lidR, startAng, endAng, false);
        capShape.closePath();
        const capMesh = new THREE.Mesh(new THREE.ShapeGeometry(capShape, 24), lidPorcelainMat);

        // Crisp dark curved/straight eyelid rim matching the exact chord width inside the circle
        const halfW = Math.sqrt(Math.max(0, lidR * lidR - cutY * cutY));
        const lineMesh = new THREE.Mesh(
          new THREE.BoxGeometry(Math.max(0.01, halfW * 2.02), 0.0115, 0.004),
          inkDarkMat
        );
        lineMesh.position.set(0, cutY, 0.002);

        cached = new THREE.Group();
        cached.add(capMesh, lineMesh);
        lidCache.set(bucket, cached);
      }
      lidHood.add(cached);
    }

    // Crisp cartoon closed-eyelid upward arc (used by wink & joyClosed ^ ^, mirrored cleanly!)
    const winkArc = new THREE.Group();
    const winkCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.054, -0.006, 0.004),
      new THREE.Vector3(-0.016, 0.024, 0.007),
      new THREE.Vector3(0.018, 0.024, 0.007),
      new THREE.Vector3(0.054, -0.006, 0.004),
    ]);
    winkArc.add(new THREE.Mesh(new THREE.TubeGeometry(winkCurve, 18, 0.0108, 8, false), inkDarkMat));
    // Outer lash flick mirrored per side (points outward away from nose)
    const lashCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.044, 0.003, 0.005),
      new THREE.Vector3(side * 0.068, 0.017, 0.004),
    ]);
    winkArc.add(new THREE.Mesh(new THREE.TubeGeometry(lashCurve, 6, 0.0065, 6, false), inkDarkMat));
    winkArc.visible = false;
    eyePivot.add(winkArc);

    headGroup.add(eyePivot);
    return { eyePivot, scaleGroup, irisPivot, pupil, lidHood, updateLid, winkArc };
  }

  const leftEye = buildEye(-1);  // character's right (viewer's left)
  const rightEye = buildEye(1);  // character's left (viewer's right)

  // Curved Dark Eyebrows (placed lower for generous porcelain forehead clearance below hat brim)
  function buildBrow(side) {
    const browPivot = new THREE.Group();
    placeOnFace(browPivot, side * 0.305, 0.395, 0.010);
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.046, -0.006, 0),
      new THREE.Vector3(0, 0.011, 0.003),
      new THREE.Vector3(0.046, -0.008, 0),
    ]);
    browPivot.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.0095, 8, false), browMat));
    headGroup.add(browPivot);
    return browPivot;
  }

  const leftBrow = buildBrow(-1);
  const rightBrow = buildBrow(1);

  // Double-Puff Brown Mustache (toggleable via showMustache)
  const mustacheGroup = new THREE.Group();
  placeOnFace(mustacheGroup, 0, -0.19, 0.007);
  const puffGeo = new THREE.SphereGeometry(0.036, 18, 14);
  puffGeo.scale(1.38, 0.86, 0.56);
  const leftPuff = addWithFx(THREE, mustacheGroup, puffGeo, mustacheMat, { outlineWidth: 0.0045 });
  leftPuff.position.set(-0.040, 0.004, 0.01);
  leftPuff.rotation.z = 0.24;
  const rightPuff = addWithFx(THREE, mustacheGroup, puffGeo, mustacheMat, { outlineWidth: 0.0045 });
  rightPuff.position.set(0.040, 0.004, 0.01);
  rightPuff.rotation.z = -0.24;
  mustacheGroup.visible = showMustache !== false;
  headGroup.add(mustacheGroup);

  // 5 Distinct Mouth Variants inside mouthPivot
  const mouthPivot = new THREE.Group();
  placeOnFace(mouthPivot, 0, -0.365, 0.006);

  // (a) Open happy smile cavity + tongue
  const openGroup = new THREE.Group();
  const mouthShape = new THREE.Shape();
  mouthShape.moveTo(-0.056, 0.012);
  mouthShape.quadraticCurveTo(0, -0.002, 0.056, 0.012);
  mouthShape.quadraticCurveTo(0.05, -0.056, 0, -0.058);
  mouthShape.quadraticCurveTo(-0.05, -0.056, -0.056, 0.012);
  const mOut = new THREE.Mesh(new THREE.ShapeGeometry(mouthShape, 20), inkDarkMat);
  mOut.scale.set(1.14, 1.16, 1);
  openGroup.add(mOut);
  const mIn = new THREE.Mesh(new THREE.ShapeGeometry(mouthShape, 20), mouthInMat);
  mIn.position.z = 0.002;
  openGroup.add(mIn);
  const tongueShape = new THREE.Shape();
  tongueShape.moveTo(-0.032, -0.032);
  tongueShape.quadraticCurveTo(0, -0.014, 0.032, -0.032);
  tongueShape.quadraticCurveTo(0.026, -0.052, 0, -0.053);
  tongueShape.quadraticCurveTo(-0.026, -0.052, -0.032, -0.032);
  const tongueMesh = new THREE.Mesh(new THREE.ShapeGeometry(tongueShape, 16), tongueMat);
  tongueMesh.position.z = 0.004;
  openGroup.add(tongueMesh);

  // (b) Gentle closed smile arc (neutral)
  const smileGroup = new THREE.Group();
  const smileCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.048, -0.002, 0.004),
    new THREE.Vector3(-0.018, -0.020, 0.006),
    new THREE.Vector3(0.018, -0.020, 0.006),
    new THREE.Vector3(0.048, -0.002, 0.004),
  ]);
  smileGroup.add(new THREE.Mesh(new THREE.TubeGeometry(smileCurve, 16, 0.0078, 8, false), inkDarkMat));
  smileGroup.visible = false;

  // (c) Round "O" mouth (surprised / talk open-O)
  const oGroup = new THREE.Group();
  const oOut = new THREE.Mesh(new THREE.CircleGeometry(0.042, 22), inkDarkMat);
  oOut.position.set(0, -0.022, 0);
  const oIn = new THREE.Mesh(new THREE.CircleGeometry(0.034, 22), mouthInMat);
  oIn.position.set(0, -0.022, 0.002);
  const oTongue = new THREE.Mesh(new THREE.CircleGeometry(0.018, 16), tongueMat);
  oTongue.scale.set(1.15, 0.72, 1);
  oTongue.position.set(0, -0.038, 0.004);
  oGroup.add(oOut, oIn, oTongue);
  oGroup.visible = false;

  // (d) Playful asymmetric half-smirk (skeptical)
  const smirkGroup = new THREE.Group();
  const smirkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.038, -0.016, 0.004),
    new THREE.Vector3(0.008, -0.018, 0.006),
    new THREE.Vector3(0.046, 0.008, 0.005),
  ]);
  smirkGroup.add(new THREE.Mesh(new THREE.TubeGeometry(smirkCurve, 14, 0.0082, 8, false), inkDarkMat));
  smirkGroup.visible = false;

  // (e) Wide shouting / clenched teeth action mouth (determined)
  const shoutGroup = new THREE.Group();
  const shoutShape = new THREE.Shape();
  shoutShape.moveTo(-0.060, 0.016);
  shoutShape.lineTo(0.060, 0.016);
  shoutShape.quadraticCurveTo(0.056, -0.044, 0, -0.046);
  shoutShape.quadraticCurveTo(-0.056, -0.044, -0.060, 0.016);
  const sOut = new THREE.Mesh(new THREE.ShapeGeometry(shoutShape, 18), inkDarkMat);
  sOut.scale.set(1.12, 1.15, 1);
  const sIn = new THREE.Mesh(new THREE.ShapeGeometry(shoutShape, 18), mouthInMat);
  sIn.position.z = 0.002;
  const teeth = new THREE.Mesh(new THREE.PlaneGeometry(0.104, 0.020), toothMat);
  teeth.position.set(0, 0.003, 0.004);
  const sTongue = new THREE.Mesh(new THREE.CircleGeometry(0.022, 14), tongueMat);
  sTongue.scale.set(1.4, 0.65, 1);
  sTongue.position.set(0, -0.030, 0.004);
  shoutGroup.add(sOut, sIn, teeth, sTongue);
  shoutGroup.visible = false;

  mouthPivot.add(openGroup, smileGroup, oGroup, smirkGroup, shoutGroup);
  headGroup.add(mouthPivot);

  const mouthVariants = {
    open: openGroup,
    smile: smileGroup,
    o: oGroup,
    smirk: smirkGroup,
    shout: shoutGroup,
  };

  // Headgear (`straw` default, `boater` optional variant, `none` hatless)
  const hatGroup = new THREE.Group();
  headGroup.add(hatGroup);

  if (hat === 'straw') {
    hatGroup.position.set(0, 0.168, -0.012);
    hatGroup.rotation.x = -0.10;

    const strawMat = heroMatLib.materials.braidedStraw;
    const strawRibbonMat = heroMatLib.makeWovenClothMaterial(hatBandColor, { side: THREE.FrontSide });

    // Solid wide-brimmed gently arched straw hat brim (closed loop CCW in (r,y) -> outward normals!)
    const brimPts = [
      new THREE.Vector2(0.210, 0.016),
      new THREE.Vector2(0.265, 0.008),
      new THREE.Vector2(0.335, -0.004),
      new THREE.Vector2(0.398, -0.016),
      new THREE.Vector2(0.428, -0.018),
      new THREE.Vector2(0.436, -0.009),
      new THREE.Vector2(0.430, 0.004),
      new THREE.Vector2(0.398, 0.008),
      new THREE.Vector2(0.335, 0.018),
      new THREE.Vector2(0.266, 0.028),
      new THREE.Vector2(0.216, 0.032),
    ];
    const strawBrimGeo = new THREE.LatheGeometry(brimPts, 52);
    const bPos = strawBrimGeo.attributes.position;
    const bUV = strawBrimGeo.attributes.uv;
    for (let i = 0; i < bPos.count; i++) {
      const bx = bPos.getX(i);
      const by = bPos.getY(i);
      const bz = bPos.getZ(i);
      const br = Math.hypot(bx, bz);
      const theta = Math.atan2(bx, bz);
      // Gentle classic straw-hat arch: lifts slightly in front/back for brow clearance, droops subtly at sides
      const archFactor = THREE.MathUtils.clamp((br - 0.24) / 0.19, 0, 1);
      bPos.setY(i, by + Math.cos(theta * 2) * 0.011 * archFactor * archFactor);
      bUV.setY(i, THREE.MathUtils.clamp((br - 0.21) / 0.226, 0, 1));
    }
    bPos.needsUpdate = true;
    bUV.needsUpdate = true;
    strawBrimGeo.scale(1.06, 1.0, 0.99);
    strawBrimGeo.computeVertexNormals();
    addWithFx(THREE, hatGroup, strawBrimGeo, strawMat, { outlineWidth: 0.0125, rimMat: hatRimMat });

    // Rounded golden-wheat dome crown (ascending Y -> outward normals!)
    const strawCrownPts = [
      new THREE.Vector2(0.001, 0.012),
      new THREE.Vector2(0.258, 0.014),
      new THREE.Vector2(0.267, 0.034),
      new THREE.Vector2(0.264, 0.092),
      new THREE.Vector2(0.248, 0.152),
      new THREE.Vector2(0.210, 0.205),
      new THREE.Vector2(0.145, 0.242),
      new THREE.Vector2(0.068, 0.259),
      new THREE.Vector2(0.001, 0.264),
    ];
    const strawCrownGeo = new THREE.LatheGeometry(strawCrownPts, 48);
    const cPos = strawCrownGeo.attributes.position;
    const cUV = strawCrownGeo.attributes.uv;
    for (let i = 0; i < cPos.count; i++) {
      cUV.setY(i, THREE.MathUtils.clamp((cPos.getY(i) - 0.012) / 0.252, 0, 1));
    }
    cUV.needsUpdate = true;
    strawCrownGeo.scale(1.06, 1.0, 0.96);
    strawCrownGeo.computeVertexNormals();
    addWithFx(THREE, hatGroup, strawCrownGeo, strawMat, { outlineWidth: 0.0125, rimMat: hatRimMat });

    // Classic crimson-red woven cloth ribbon band (closed solid profile -> zero z-fighting, crisp outline)
    const ribbonPts = [
      new THREE.Vector2(0.258, 0.025),
      new THREE.Vector2(0.273, 0.026),
      new THREE.Vector2(0.275, 0.033),
      new THREE.Vector2(0.273, 0.080),
      new THREE.Vector2(0.270, 0.087),
      new THREE.Vector2(0.255, 0.088),
    ];
    const ribbonGeo = new THREE.LatheGeometry(ribbonPts, 48);
    ribbonGeo.scale(1.06, 1.0, 0.96);
    ribbonGeo.computeVertexNormals();
    addWithFx(THREE, hatGroup, ribbonGeo, strawRibbonMat, { outlineWidth: 0.005, rimMat: hatRimMat });
  } else if (hat === 'boater') {
    // Optional boater hat variant (tilted back slightly for clean brow clearance!)
    hatGroup.position.set(0, 0.178, -0.010);
    hatGroup.rotation.x = -0.075;

    const brimGeo = new THREE.TorusGeometry(0.268, 0.049, 18, 42);
    brimGeo.rotateX(Math.PI / 2);
    brimGeo.scale(1.06, 0.88, 0.99);
    const brimMesh = addWithFx(THREE, hatGroup, brimGeo, hatBrimMat, { outlineWidth: 0.013, rimMat: hatRimMat });
    brimMesh.position.y = 0.012;

    const brimFill = new THREE.Mesh(new THREE.CylinderGeometry(0.275, 0.275, 0.052, 32), hatBrimMat);
    brimFill.scale.set(1.04, 1, 0.96);
    brimFill.position.y = 0.01;
    hatGroup.add(brimFill);

    const goldTrimGeo = new THREE.TorusGeometry(0.268, 0.010, 10, 40);
    goldTrimGeo.rotateX(Math.PI / 2);
    goldTrimGeo.scale(1.03, 1, 0.95);
    const goldTrim = new THREE.Mesh(goldTrimGeo, goldMat);
    goldTrim.position.y = 0.054;
    hatGroup.add(goldTrim);

    const crownPts = [
      new THREE.Vector2(0.001, 0.0),
      new THREE.Vector2(0.268, 0.0),
      new THREE.Vector2(0.274, 0.03),
      new THREE.Vector2(0.268, 0.165),
      new THREE.Vector2(0.256, 0.205),
      new THREE.Vector2(0.222, 0.222),
      new THREE.Vector2(0.001, 0.226),
    ];
    const crownGeo = new THREE.LatheGeometry(crownPts, 40);
    crownGeo.scale(1.04, 1.0, 0.96);
    const crownMesh = addWithFx(THREE, hatGroup, crownGeo, hatCrownMat, { outlineWidth: 0.013, rimMat: hatRimMat });
    crownMesh.position.y = 0.048;

    const bandGeo = new THREE.CylinderGeometry(0.272, 0.274, 0.036, 40, 1, true);
    bandGeo.scale(1.04, 1, 0.96);
    const bandMesh = new THREE.Mesh(bandGeo, hatBandMat);
    bandMesh.position.y = 0.186;
    hatGroup.add(bandMesh);
  }

  // Sculpted 3D Hairstyles (`ponytail`, `bob`, `bun`, `pigtails`, or `none`)
  const hairGroup = new THREE.Group();
  headGroup.add(hairGroup);
  if (hairStyle && hairStyle !== 'none') {
    const hairMat = new THREE.MeshStandardMaterial({
      color: hairColor,
      roughness: 0.46,
      metalness: 0.06,
      envMapIntensity: 0.56,
    });
    const hairTieMat = new THREE.MeshStandardMaterial({
      color: hairAccentColor,
      roughness: 0.56,
      metalness: 0.02,
      envMapIntensity: 0.35,
    });

    const addHairMesh = (geo, pos, rot = [0, 0, 0], scale = [1, 1, 1], outlineWidth = 0.009) => {
      const m = addWithFx(THREE, hairGroup, geo, hairMat, { outlineWidth, rimMat });
      m.position.set(...pos);
      m.rotation.set(...rot);
      m.scale.set(...scale);
      return m;
    };

    // Snug rear/top scalp cap (sits cleanly beneath hats/caps!)
    const crownCapGeo = new THREE.SphereGeometry(0.274, 32, 22, 0, Math.PI * 2, 0, Math.PI * 0.48);
    crownCapGeo.scale(1.07, 0.96, 0.97);
    addHairMesh(crownCapGeo, [0, 0.020, -0.026], [-0.46, 0, 0], [1, 1, 1], 0.0095);

    // Subtle swept forehead bangs peeking neatly below hat brim & clearly above eyebrows
    const bangL = new THREE.SphereGeometry(0.088, 16, 12);
    addHairMesh(bangL, [-0.105, 0.145, 0.192], [0.22, -0.32, 0.34], [1.45, 0.62, 0.68], 0.0055);
    const bangR = new THREE.SphereGeometry(0.082, 16, 12);
    addHairMesh(bangR, [0.118, 0.148, 0.188], [0.22, 0.36, -0.40], [1.32, 0.58, 0.65], 0.0055);

    if (hairStyle === 'ponytail') {
      // Hair tie scrunchie tucked cleanly at nape/back right so ponytail peeks visibly behind hats!
      const tie = addWithFx(THREE, hairGroup, new THREE.TorusGeometry(0.056, 0.020, 10, 20), hairTieMat, {
        outlineWidth: 0.004,
      });
      tie.position.set(0.068, 0.012, -0.258);
      tie.rotation.set(0.32, 0.42, 0);

      // Sweeping plump S-curve ponytail visible from front, side, and 3/4 angles
      const p1 = new THREE.SphereGeometry(0.095, 18, 14);
      addHairMesh(p1, [0.125, -0.025, -0.268], [0.25, 0.38, -0.42], [1.05, 1.48, 0.92], 0.0085);
      const p2 = new THREE.SphereGeometry(0.082, 18, 14);
      addHairMesh(p2, [0.205, -0.148, -0.215], [0.20, 0.25, -0.52], [0.88, 1.42, 0.84], 0.008);
      const pTip = new THREE.SphereGeometry(0.052, 14, 10);
      addHairMesh(pTip, [0.255, -0.245, -0.165], [0, 0, -0.62], [0.75, 1.35, 0.72], 0.006);
    } else if (hairStyle === 'bob') {
      // Classic rounded cheek-framing bob curtains + smooth back nape volume
      for (const s of [-1, 1]) {
        const lock = new THREE.SphereGeometry(0.118, 20, 16);
        addHairMesh(lock, [s * 0.246, -0.045, 0.008], [0.06, 0, s * 0.22], [0.72, 1.62, 1.18], 0.0085);
        const curlTip = new THREE.SphereGeometry(0.082, 16, 12);
        addHairMesh(curlTip, [s * 0.228, -0.175, 0.045], [0.12, 0, -s * 0.35], [0.86, 0.82, 1.12], 0.007);
      }
      const backBob = new THREE.SphereGeometry(0.188, 22, 16);
      addHairMesh(backBob, [0, -0.055, -0.148], [0.12, 0, 0], [1.28, 1.12, 0.88], 0.009);
    } else if (hairStyle === 'bun') {
      // Elegant high-back top bun + neat ribbon scrunchie + soft temple wisps
      const bun = new THREE.SphereGeometry(0.132, 22, 16);
      addHairMesh(bun, [0, 0.238, -0.118], [0, 0, 0], [1.08, 0.96, 1.02], 0.009);

      const bunTie = addWithFx(THREE, hairGroup, new THREE.TorusGeometry(0.086, 0.020, 10, 24), hairTieMat, {
        outlineWidth: 0.004,
      });
      bunTie.position.set(0, 0.172, -0.105);
      bunTie.rotation.x = Math.PI / 2 - 0.36;

      for (const s of [-1, 1]) {
        const wisp = new THREE.SphereGeometry(0.056, 14, 10);
        addHairMesh(wisp, [s * 0.256, 0.012, 0.065], [0.10, 0, s * 0.28], [0.58, 1.42, 0.72], 0.005);
      }
    } else if (hairStyle === 'pigtails') {
      // Twin bouncy side pigtails + bright hair-tie scrunchies peeking beneath hats/berets!
      for (const s of [-1, 1]) {
        const tie = addWithFx(THREE, hairGroup, new THREE.TorusGeometry(0.052, 0.018, 10, 20), hairTieMat, {
          outlineWidth: 0.004,
        });
        tie.position.set(s * 0.278, -0.025, -0.032);
        tie.rotation.y = Math.PI / 2;
        tie.rotation.z = s * 0.28;

        const puff1 = new THREE.SphereGeometry(0.092, 18, 14);
        addHairMesh(puff1, [s * 0.335, -0.088, -0.032], [0, 0, s * 0.38], [0.92, 1.28, 0.92], 0.0085);
        const puff2 = new THREE.SphereGeometry(0.072, 16, 12);
        addHairMesh(puff2, [s * 0.372, -0.195, -0.020], [0, 0, s * 0.22], [0.82, 1.18, 0.84], 0.007);
      }
    }
  }

  // Ultra-Thin Flexible FK Noodle Limbs
  const limbRadius = 0.0195;

  function makeLimbSegment(length, radius) {
    const geo = new THREE.CapsuleGeometry(radius, Math.max(0.01, length - radius * 2.0), 8, 16);
    const mesh = addWithFx(THREE, new THREE.Group(), geo, limbMat, { outlineWidth: 0.0055, rimMat: null });
    const wrapper = mesh.parent;
    mesh.position.y = -length / 2;
    return wrapper;
  }

  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.158, 0.01, 0);
    chest.add(shoulder);

    if (isRegularShirt && showSleeves) {
      // Sculpted rounded short sleeve rotating smoothly with the shoulder pivot (ascending Y -> outward normals!)
      const sleevePts = [
        new THREE.Vector2(0.001, -0.112),
        new THREE.Vector2(0.048, -0.112),
        new THREE.Vector2(0.059, -0.108),
        new THREE.Vector2(0.061, -0.096),
        new THREE.Vector2(0.058, -0.055),
        new THREE.Vector2(0.060, 0.000),
        new THREE.Vector2(0.055, 0.026),
        new THREE.Vector2(0.036, 0.052),
        new THREE.Vector2(0.001, 0.060),
      ];
      const sleeveGeo = new THREE.LatheGeometry(sleevePts, 28);
      addWithFx(THREE, shoulder, sleeveGeo, sleeveMat, { outlineWidth: 0.0075, rimMat });

      const sleeveCuff = addWithFx(
        THREE,
        shoulder,
        new THREE.TorusGeometry(0.058, 0.0085, 10, 28),
        sleeveCuffMat,
        { outlineWidth: 0.004, rimMat: null }
      );
      sleeveCuff.rotation.x = Math.PI / 2;
      sleeveCuff.position.y = -0.102;

      // Dark inner hollow disc so thin FK stick arm emerges cleanly from sleeve opening
      const hollow = new THREE.Mesh(new THREE.CircleGeometry(0.049, 22), inkDarkMat);
      hollow.rotation.x = Math.PI / 2;
      hollow.position.y = -0.113;
      shoulder.add(hollow);
    }

    const upperLen = 0.22;
    shoulder.add(new THREE.Mesh(new THREE.SphereGeometry(limbRadius * 1.05, 10, 10), limbMat));
    shoulder.add(makeLimbSegment(upperLen, limbRadius));

    const elbow = new THREE.Group();
    elbow.position.y = -upperLen;
    shoulder.add(elbow);
    addWithFx(THREE, elbow, new THREE.SphereGeometry(limbRadius * 1.02, 12, 10), limbMat, { outlineWidth: 0.005 });

    const lowerLen = 0.21;
    elbow.add(makeLimbSegment(lowerLen, limbRadius * 0.95));

    if (!isRegularShirt) {
      const cuff = addWithFx(
        THREE,
        elbow,
        new THREE.CylinderGeometry(0.026, 0.024, 0.024, 14),
        goldMat,
        { outlineWidth: 0.004 }
      );
      cuff.position.y = -lowerLen + 0.015;
    }

    const handGroup = new THREE.Group();
    handGroup.position.y = -lowerLen - 0.022;
    elbow.add(handGroup);

    const palmGeo = new THREE.SphereGeometry(0.038, 16, 14);
    palmGeo.scale(0.95, 1.15, 0.78);
    addWithFx(THREE, handGroup, palmGeo, handMat, { outlineWidth: 0.0075 });

    const thumbGeo = new THREE.SphereGeometry(0.019, 10, 8);
    thumbGeo.scale(0.9, 1.25, 0.85);
    const thumb = addWithFx(THREE, handGroup, thumbGeo, handMat, { outlineWidth: 0.005 });
    thumb.position.set(-side * 0.032, 0.012, 0.014);
    thumb.rotation.z = side * 0.55;

    return { shoulder, elbow, handGroup };
  }

  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.098, 0.005, 0);
    hips.add(hip);
    hip.add(makeLimbSegment(legUpperLen, limbRadius * 1.02));

    const knee = new THREE.Group();
    knee.position.y = -legUpperLen;
    hip.add(knee);
    addWithFx(THREE, knee, new THREE.SphereGeometry(limbRadius * 1.0, 12, 10), limbMat, { outlineWidth: 0.005 });
    knee.add(makeLimbSegment(legLowerLen, limbRadius * 0.98));

    const footPivot = new THREE.Group();
    footPivot.position.set(0, -legLowerLen - footHalfH * 0.45, 0.028);
    footPivot.rotation.y = side * 0.28;
    knee.add(footPivot);

    const footGeo = new THREE.CapsuleGeometry(0.019 * footScale, 0.056 * footScale, 8, 14);
    footGeo.rotateX(Math.PI / 2);
    footGeo.scale(1.08, 0.82, 1.0);
    const footMesh = addWithFx(THREE, footPivot, footGeo, bootMat, { outlineWidth: 0.0055 });
    footMesh.position.y = footSoleY;

    return { hip, knee, footPivot };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  const face = {
    leftEye,
    rightEye,
    leftBrow,
    rightBrow,
    mustacheGroup,
    mouthPivot,
    mouthVariants,
    blushMat,
    blushMeshes,
    headGroup,
  };

  function setExpression(state, talkPulseOrOpts = null, t = 0) {
    if (typeof talkPulseOrOpts === 'object' && talkPulseOrOpts !== null) {
      return applyExpression(face, state, t, talkPulseOrOpts);
    }
    return applyExpression(face, state, t, {
      talkPulse: typeof talkPulseOrOpts === 'number' && state === 'talk' ? talkPulseOrOpts : null,
      autoBlink: false,
    });
  }

  return {
    root,
    gender,
    hairStyle,
    lowerStyle,
    outfit: isRegularShirt ? 'regular-shirt' : 'explorer-tunic',
    hat,
    hipHeight,
    face,
    setExpression,
    applyExpression: (exprOrState, t = 0, opts = {}) => applyExpression(face, exprOrState, t, opts),
    rimMat,
    hatRimMat,
    headMat,
    matLib: heroMatLib,
    inkDarkMat,
    headRadius,
    placeOnFace,
    joints: {
      hips,
      spine,
      chest,
      neck,
      headGroup,
      hatGroup,
      hairGroup,
      leftArm,
      rightArm,
      leftLeg,
      rightLeg,
      leftEye,
      rightEye,
    },
  };
}

// ---------------------------------------------------------------------------
// Ground Contact AO Helper (reusable across showcases)
// ---------------------------------------------------------------------------

export function createGroundContactAO(THREE, y = 0.0165) {
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 128;
  aoCanvas.height = 128;
  const aoCtx = aoCanvas.getContext('2d');
  const aoGrad = aoCtx.createRadialGradient(64, 64, 6, 64, 64, 62);
  aoGrad.addColorStop(0.0, 'rgba(22, 16, 12, 0.56)');
  aoGrad.addColorStop(0.48, 'rgba(22, 16, 12, 0.24)');
  aoGrad.addColorStop(1.0, 'rgba(22, 16, 12, 0.0)');
  aoCtx.fillStyle = aoGrad;
  aoCtx.fillRect(0, 0, 128, 128);
  const aoTex = new THREE.CanvasTexture(aoCanvas);
  const aoMat = new THREE.MeshBasicMaterial({
    map: aoTex,
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });

  const group = new THREE.Group();
  const baseAo = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 0.36), aoMat);
  baseAo.rotation.x = -Math.PI / 2;
  baseAo.position.set(0, y, 0.03);
  group.add(baseAo);
  for (const fx of [-0.098, 0.098]) {
    const footAo = new THREE.Mesh(new THREE.PlaneGeometry(0.19, 0.21), aoMat);
    footAo.rotation.x = -Math.PI / 2;
    footAo.position.set(fx, y + 0.001, 0.032);
    group.add(footAo);
  }
  return group;
}

// ---------------------------------------------------------------------------
// Public Engine-Agnostic Scene Export
// ---------------------------------------------------------------------------

export function createScene({ THREE, width, height, envPreset = 'makulay-day' }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 120);

  const env = createStorybookEnvironment(THREE, { preset: envPreset });
  scene.add(env.group);

  const hero = createStorybookStickman(THREE);
  scene.add(hero.root);
  env.applyToScene(scene, hero);

  scene.add(createGroundContactAO(THREE, 0.0165));

  const presets = {
    front: { pos: [0, 1.08, 4.55], target: [0, 1.0, 0] },
    'three-quarter': { pos: [2.35, 1.26, 3.8], target: [0, 1.0, 0] },
    side: { pos: [4.3, 1.08, 0.05], target: [0, 1.0, 0] },
    top: { pos: [0, 4.8, 1.9], target: [0, 0.85, 0] },
  };

  function renderAt(t = 0, opts = {}) {
    const preset = opts.cameraPreset || 'shot';
    const { hips, spine, neck, headGroup, leftArm, rightArm, leftLeg, rightLeg } = hero.joints;

    env.update(t);

    hips.position.y = hero.hipHeight;
    hips.rotation.y = 0;
    spine.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    headGroup.rotation.set(0, 0, 0);
    headGroup.scale.set(1, 1, 1);
    leftLeg.hip.rotation.set(0, 0, 0);
    rightLeg.hip.rotation.set(0, 0, 0);
    leftLeg.knee.rotation.set(0, 0, 0);
    rightLeg.knee.rotation.set(0, 0, 0);

    if (preset === 'front' || preset === 'three-quarter' || preset === 'side' || preset === 'top') {
      hero.applyExpression('happy', t, { autoBlink: false });
      leftArm.shoulder.rotation.set(0, 0, -0.34);
      leftArm.elbow.rotation.set(-0.18, 0, 0.14);
      rightArm.shoulder.rotation.set(0, 0, 0.34);
      rightArm.elbow.rotation.set(-0.18, 0, -0.14);

      const p = presets[preset];
      camera.position.set(...p.pos);
      camera.lookAt(...p.target);
      return;
    }

    const breath = Math.sin(t * 2.6) * 0.014;
    spine.rotation.z = Math.sin(t * 1.9) * 0.032;
    spine.rotation.x = 0.02 + breath * 0.5;
    spine.scale.set(1.0 + breath * 0.8, 1.0 + breath * 0.45, 1.0 + breath * 1.1);
    hips.rotation.y = Math.sin(t * 1.35) * 0.07;

    if (t < 0.65) {
      hero.applyExpression('happy', t, { applyHeadMotion: true });
      const wave = Math.sin(t * 8.5) * 0.22;
      rightArm.shoulder.rotation.set(-0.18, 0, 1.48 + wave);
      rightArm.elbow.rotation.set(-0.18, 0, 0.96 + wave * 0.45);
      leftArm.shoulder.rotation.set(-0.14, 0, -1.42 - wave * 0.65);
      leftArm.elbow.rotation.set(-0.18, 0, -0.92);
      headGroup.rotation.z += Math.sin(t * 2.8) * 0.05;
    } else if (t < 1.35) {
      hero.applyExpression('talk', t, { applyHeadMotion: true });
      const pulse = 0.65 + 0.35 * Math.abs(Math.sin((t - 0.65) * 11.0));
      rightArm.shoulder.rotation.set(-0.36, 0, 1.05 + Math.sin(t * 6.5) * 0.16);
      rightArm.elbow.rotation.set(-0.32, 0, 0.98);
      leftArm.shoulder.rotation.set(0.06, 0, -0.46);
      leftArm.elbow.rotation.set(-0.26, 0, -0.58);
      headGroup.rotation.x += -0.02 + pulse * 0.05;
      headGroup.rotation.y += Math.sin(t * 2.4) * 0.10;
    } else if (t < 2.05) {
      hero.applyExpression('wink', t, { applyHeadMotion: true });
      rightArm.shoulder.rotation.set(-0.22, 0, 1.46 + Math.sin(t * 5.0) * 0.12);
      rightArm.elbow.rotation.set(-0.20, 0, 0.98);
      leftArm.shoulder.rotation.set(0.12, 0, -0.56);
      leftArm.elbow.rotation.set(-0.22, 0, 0.78);
    } else {
      hero.applyExpression(t < 2.65 ? 'surprised' : 'joyClosed', t, { applyHeadMotion: true });
      rightArm.shoulder.rotation.set(-0.18, 0, 1.62 + Math.sin(t * 7.0) * 0.14);
      rightArm.elbow.rotation.set(-0.16, 0, 0.92);
      leftArm.shoulder.rotation.set(-0.18, 0, -1.62);
      leftArm.elbow.rotation.set(-0.16, 0, -0.92);
    }

    const progress = Math.min(1, Math.max(0, t / 2.6));
    const camX = -0.38 + progress * 0.80;
    const camY = 1.02 + Math.sin(progress * Math.PI) * 0.08;
    const camZ = 4.30 - progress * 0.65;
    camera.position.set(camX, camY, camZ);
    camera.lookAt(0, 1.06, 0);
  }

  return {
    scene,
    camera,
    renderAt,
    meta: { duration: 3.0, width, height, style: 'storybook-toon-stickman', envPreset },
  };
}
