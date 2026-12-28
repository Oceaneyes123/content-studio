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

function addWithFx(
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

function makeBlushTexture(THREE) {
  const s = 128;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(s / 2, s / 2, 4, s / 2, s / 2, s / 2);
  g.addColorStop(0.0, 'rgba(232, 118, 122, 0.92)');
  g.addColorStop(0.55, 'rgba(234, 146, 146, 0.45)');
  g.addColorStop(1.0, 'rgba(234, 146, 146, 0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, s, s);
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

function makeIrisTexture(THREE) {
  const s = 256;
  const canvas = document.createElement('canvas');
  canvas.width = s;
  canvas.height = s;
  const ctx = canvas.getContext('2d');
  const cx = s / 2;
  const cy = s / 2;

  ctx.fillStyle = '#0D5259';
  ctx.fillRect(0, 0, s, s);

  const g = ctx.createRadialGradient(cx, cy, s * 0.14, cx, cy, s * 0.5);
  g.addColorStop(0.0, '#44DDD2');
  g.addColorStop(0.55, '#1FA3A3');
  g.addColorStop(0.85, '#127078');
  g.addColorStop(1.0, '#0B3A40');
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

export function createStorybookStickman(THREE) {
  const rimMat = createRimMaterial(THREE, 0xffdc88, 2.15, 0.95);
  const hatRimMat = createRimMaterial(THREE, 0xffe59e, 2.05, 0.92);

  const headTex = makeHeadTexture(THREE);
  const blushTex = makeBlushTexture(THREE);
  const tunicTex = makeTunicTexture(THREE);
  const irisTex = makeIrisTexture(THREE);

  const headMat = new THREE.MeshStandardMaterial({
    map: headTex,
    roughness: 0.48,
    metalness: 0.02,
    emissive: 0x2e231d,
    emissiveIntensity: 0.22,
  });
  const tunicMat = new THREE.MeshStandardMaterial({
    map: tunicTex,
    roughness: 0.52,
    metalness: 0.04,
  });
  const hatCrownMat = new THREE.MeshStandardMaterial({
    color: 0x263248,
    roughness: 0.56,
    metalness: 0.06,
  });
  const hatBandMat = new THREE.MeshStandardMaterial({
    color: 0xeae4d3,
    roughness: 0.62,
    metalness: 0.02,
  });
  const hatBrimMat = new THREE.MeshStandardMaterial({
    color: 0x6e3f24,
    roughness: 0.46,
    metalness: 0.05,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: 0xe8b931,
    roughness: 0.28,
    metalness: 0.72,
  });
  const badgeMat = new THREE.MeshStandardMaterial({
    color: 0xd9a84e,
    roughness: 0.34,
    metalness: 0.55,
  });
  const limbMat = new THREE.MeshStandardMaterial({
    color: 0x414866,
    roughness: 0.46,
    metalness: 0.08,
  });
  const handMat = new THREE.MeshStandardMaterial({
    color: 0x4a2e1b,
    roughness: 0.48,
    metalness: 0.04,
  });
  const inkDarkMat = new THREE.MeshBasicMaterial({ color: 0x111318 });
  const browMat = new THREE.MeshBasicMaterial({ color: 0x1a1b22 });
  const mustacheMat = new THREE.MeshStandardMaterial({
    color: 0x4e2c1e,
    roughness: 0.58,
    metalness: 0.02,
  });
  // Zero glare / zero specular blowout on eyeballs!
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const irisMat = new THREE.MeshBasicMaterial({ map: irisTex });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x0d1117 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  // Lit porcelain matching the egg head shader response (zero unlit white sticker box!)
  const lidPorcelainMat = new THREE.MeshStandardMaterial({
    color: 0xf1ebe4,
    roughness: 0.48,
    metalness: 0.02,
    emissive: 0x2e231d,
    emissiveIntensity: 0.22,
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

  // Gold belt buckle
  const buckleGroup = new THREE.Group();
  buckleGroup.position.set(0, 0.092, 0.174);
  addWithFx(THREE, buckleGroup, new THREE.BoxGeometry(0.09, 0.072, 0.02), goldMat, { outlineWidth: 0.004 });
  buckleGroup.add(new THREE.Mesh(new THREE.BoxGeometry(0.048, 0.036, 0.024), inkDarkMat));
  spine.add(buckleGroup);

  // Gold chest badge
  const badgeMesh = addWithFx(
    THREE,
    spine,
    new THREE.CylinderGeometry(0.025, 0.025, 0.012, 18),
    badgeMat,
    { outlineWidth: 0.003 }
  );
  badgeMesh.rotation.x = Math.PI / 2 + 0.06;
  badgeMesh.position.set(0.068, 0.305, 0.168);

  const chest = new THREE.Group();
  chest.position.y = 0.375;
  spine.add(chest);

  const neck = new THREE.Group();
  neck.position.y = 0.095;
  chest.add(neck);

  const headRadius = 0.265;
  const headGroup = new THREE.Group();
  headGroup.position.y = 0.268;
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

  // Double-Puff Brown Mustache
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

  // Signature Striped Boater Hat (tilted back slightly for clean brow clearance!)
  const hatGroup = new THREE.Group();
  hatGroup.position.set(0, 0.178, -0.010);
  hatGroup.rotation.x = -0.075;
  headGroup.add(hatGroup);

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

    const upperLen = 0.22;
    shoulder.add(new THREE.Mesh(new THREE.SphereGeometry(limbRadius * 1.05, 10, 10), limbMat));
    shoulder.add(makeLimbSegment(upperLen, limbRadius));

    const elbow = new THREE.Group();
    elbow.position.y = -upperLen;
    shoulder.add(elbow);
    addWithFx(THREE, elbow, new THREE.SphereGeometry(limbRadius * 1.02, 12, 10), limbMat, { outlineWidth: 0.005 });

    const lowerLen = 0.21;
    elbow.add(makeLimbSegment(lowerLen, limbRadius * 0.95));

    const cuff = addWithFx(
      THREE,
      elbow,
      new THREE.CylinderGeometry(0.026, 0.024, 0.024, 14),
      goldMat,
      { outlineWidth: 0.004 }
    );
    cuff.position.y = -lowerLen + 0.015;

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

    const footGeo = new THREE.CapsuleGeometry(0.019, 0.056, 8, 14);
    footGeo.rotateX(Math.PI / 2);
    footGeo.scale(1.08, 0.82, 1.0);
    const footMesh = addWithFx(THREE, footPivot, footGeo, limbMat, { outlineWidth: 0.0055 });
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
    hipHeight,
    face,
    setExpression,
    applyExpression: (exprOrState, t = 0, opts = {}) => applyExpression(face, exprOrState, t, opts),
    rimMat,
    hatRimMat,
    headMat,
    joints: {
      hips,
      spine,
      chest,
      neck,
      headGroup,
      hatGroup,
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

    const breath = Math.sin(t * 2.6) * 0.012;
    spine.rotation.z = Math.sin(t * 1.9) * 0.032;
    spine.rotation.x = 0.02 + breath * 0.5;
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
