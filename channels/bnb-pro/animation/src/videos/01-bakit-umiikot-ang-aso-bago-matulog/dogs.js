import { addWithFx, createRimMaterial } from '../../../../skills/storybook-toon-stickman/lib/index.js';

/**
 * Storybook-toon 3D Dog / Wild Ancestor Wolf rig.
 * Matches storybook-toon-stickman rules:
 *  - `#12131A` inverted-hull ink outlines via `addWithFx`
 *  - Matte unlit `MeshBasicMaterial` eye fills (zero eye glare)
 *  - Warm Fresnel rim overlay
 *  - Articulated FK joints for circling, scratching, sniffing, and curling to sleep
 *  - Grounded soles at `y = 0` with contact AO
 */
export function createStorybookDog(THREE, opts = {}) {
  const isWolf = opts.variant === 'wolf';
  const scale = opts.scale ?? (isWolf ? 1.08 : 0.88);
  const rimMat = opts.rimMat || createRimMaterial(THREE, isWolf ? 0xffa652 : 0xffdc88, 2.2, 0.72);

  const furColor = opts.furColor ?? (isWolf ? 0x6b7280 : 0xd98c3f);
  const bellyColor = opts.bellyColor ?? (isWolf ? 0xd8dce3 : 0xf6ead6);
  const darkAccent = opts.darkAccent ?? (isWolf ? 0x3b404d : 0x7c4a1e);
  const noseColor = 0x1b1c24;

  const furMat = new THREE.MeshStandardMaterial({ color: furColor, roughness: 0.84, metalness: 0.02 });
  const bellyMat = new THREE.MeshStandardMaterial({ color: bellyColor, roughness: 0.88, metalness: 0.0 });
  const darkMat = new THREE.MeshStandardMaterial({ color: darkAccent, roughness: 0.86, metalness: 0.02 });
  const noseMat = new THREE.MeshStandardMaterial({ color: noseColor, roughness: 0.25, metalness: 0.08 });
  const collarMat = new THREE.MeshStandardMaterial({ color: 0xc93138, roughness: 0.55, metalness: 0.05 });
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.22, metalness: 0.9 });

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Soft ground contact shadow
  const aoCanvas = document.createElement('canvas');
  aoCanvas.width = 128;
  aoCanvas.height = 128;
  const ctx = aoCanvas.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(18, 19, 26, 0.42)');
  g.addColorStop(0.65, 'rgba(18, 19, 26, 0.16)');
  g.addColorStop(1, 'rgba(18, 19, 26, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const aoTex = new THREE.CanvasTexture(aoCanvas);
  const contactAO = new THREE.Mesh(
    new THREE.PlaneGeometry(0.95, 0.95),
    new THREE.MeshBasicMaterial({ map: aoTex, transparent: true, depthWrite: false }),
  );
  contactAO.rotation.x = -Math.PI / 2;
  contactAO.position.y = 0.008;
  root.add(contactAO);

  // Body pivot (standing hip height ~0.34m)
  const standHeight = isWolf ? 0.38 : 0.33;
  const body = new THREE.Group();
  body.position.set(0, standHeight, 0);
  root.add(body);

  // Torso capsule (oriented along +Z)
  const torsoGeo = new THREE.CapsuleGeometry(isWolf ? 0.155 : 0.165, isWolf ? 0.34 : 0.28, 10, 18);
  torsoGeo.rotateX(Math.PI / 2);
  addWithFx(THREE, body, torsoGeo, furMat, { outlineWidth: 0.011, rimMat });

  // Soft cream chest/belly patch
  const chestGeo = new THREE.SphereGeometry(isWolf ? 0.145 : 0.15, 16, 14);
  chestGeo.scale(0.92, 0.95, 1.15);
  const chest = addWithFx(THREE, body, chestGeo, bellyMat, { outlineWidth: 0, rimMat: null });
  chest.position.set(0, -0.025, isWolf ? 0.14 : 0.11);

  if (isWolf) {
    // Fluffy wolf mane ruff around neck
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2;
      const tuftGeo = new THREE.ConeGeometry(0.068, 0.14, 8);
      const tuft = addWithFx(THREE, body, tuftGeo, bellyMat, { outlineWidth: 0.007, rimMat });
      tuft.position.set(Math.sin(ang) * 0.11, 0.04 + Math.cos(ang) * 0.07, 0.19);
      tuft.rotation.set(0.55, 0, -ang);
    }
  } else {
    // Pet dog red collar + brass bell tag
    const collarGeo = new THREE.TorusGeometry(0.142, 0.022, 10, 22);
    const collar = addWithFx(THREE, body, collarGeo, collarMat, { outlineWidth: 0.006, rimMat });
    collar.position.set(0, 0.05, 0.175);
    collar.rotation.x = 0.42;

    const bell = addWithFx(THREE, body, new THREE.SphereGeometry(0.028, 12, 10), brassMat, {
      outlineWidth: 0.004,
    });
    bell.position.set(0, -0.045, 0.25);
  }

  // Neck + Head group
  const neck = new THREE.Group();
  neck.position.set(0, 0.09, isWolf ? 0.24 : 0.21);
  body.add(neck);

  const head = new THREE.Group();
  head.position.set(0, 0.10, 0.06);
  neck.add(head);

  // Main cranium sphere
  const craniumGeo = new THREE.SphereGeometry(isWolf ? 0.155 : 0.175, 20, 18);
  craniumGeo.scale(1.04, 0.96, 1.02);
  addWithFx(THREE, head, craniumGeo, furMat, { outlineWidth: 0.011, rimMat });

  // Muzzle / snout
  const snoutGeo = new THREE.CapsuleGeometry(isWolf ? 0.062 : 0.072, isWolf ? 0.12 : 0.065, 8, 14);
  snoutGeo.rotateX(Math.PI / 2);
  const snout = addWithFx(THREE, head, snoutGeo, bellyMat, { outlineWidth: 0.008, rimMat });
  snout.position.set(0, -0.032, isWolf ? 0.175 : 0.155);

  // Glossy dark button nose (sits cleanly at the tip of the muzzle)
  const noseGeo = new THREE.SphereGeometry(isWolf ? 0.038 : 0.040, 12, 10);
  noseGeo.scale(1.18, 0.85, 0.92);
  const nose = addWithFx(THREE, head, noseGeo, noseMat, { outlineWidth: 0.005 });
  nose.position.set(0, -0.014, isWolf ? 0.295 : 0.252);

  // Pink tongue (visible when panting/happy)
  const tongueGeo = new THREE.CapsuleGeometry(0.022, 0.032, 6, 10);
  const tongueMat = new THREE.MeshBasicMaterial({ color: 0xe36b7c });
  const tongue = addWithFx(THREE, head, tongueGeo, tongueMat, { outlineWidth: 0.004 });
  tongue.position.set(0, -0.078, isWolf ? 0.19 : 0.175);
  tongue.rotation.x = 0.35;
  tongue.visible = !isWolf;

  // Matte cartoon eyes (zero glare!) + sleepy lids
  const eyes = [];
  const lids = [];
  const scleraMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const ringMat = new THREE.MeshBasicMaterial({ color: 0x111318 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x111318 });
  const irisMat = new THREE.MeshBasicMaterial({ color: isWolf ? 0xd99b26 : 0x3b2416 });
  const catchMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.position.set(side * 0.078, 0.032, isWolf ? 0.128 : 0.145);
    eyeGroup.rotation.y = side * 0.32;
    head.add(eyeGroup);

    const ring = new THREE.Mesh(new THREE.CircleGeometry(0.044, 18), ringMat);
    eyeGroup.add(ring);

    const sclera = new THREE.Mesh(new THREE.CircleGeometry(0.037, 18), scleraMat);
    sclera.position.z = 0.002;
    eyeGroup.add(sclera);

    const iris = new THREE.Mesh(new THREE.CircleGeometry(0.024, 16), irisMat);
    iris.position.set(-side * 0.003, 0, 0.004);
    eyeGroup.add(iris);

    const pupil = new THREE.Mesh(new THREE.CircleGeometry(0.015, 14), pupilMat);
    pupil.position.set(-side * 0.003, 0, 0.006);
    eyeGroup.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.CircleGeometry(0.007, 10), catchMat);
    catchlight.position.set(0.009, 0.011, 0.008);
    eyeGroup.add(catchlight);

    // Closed/sleepy eyelid arc
    const lid = new THREE.Mesh(
      new THREE.TorusGeometry(0.028, 0.006, 6, 14, Math.PI),
      ringMat,
    );
    lid.position.set(0, -0.006, 0.012);
    lid.rotation.z = Math.PI; // gentle sleeping U curve
    lid.visible = false;
    eyeGroup.add(lid);

    eyes.push(eyeGroup);
    lids.push(lid);
  }

  // Ears
  const ears = [];
  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.115, 0.115, -0.01);
    head.add(earPivot);
    if (isWolf) {
      // Pointed alert wolf ears
      const earGeo = new THREE.ConeGeometry(0.056, 0.155, 8);
      const ear = addWithFx(THREE, earPivot, earGeo, darkMat, { outlineWidth: 0.007, rimMat });
      ear.position.set(side * 0.015, 0.068, 0);
      ear.rotation.z = -side * 0.22;
    } else {
      // Cute floppy folded pet dog ears
      const earGeo = new THREE.CapsuleGeometry(0.044, 0.085, 8, 12);
      const ear = addWithFx(THREE, earPivot, earGeo, darkMat, { outlineWidth: 0.008, rimMat });
      ear.position.set(side * 0.032, -0.042, 0.015);
      ear.rotation.z = side * 0.34;
      ear.rotation.x = 0.18;
    }
    ears.push(earPivot);
  }

  // Tail pivot
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, 0.06, isWolf ? -0.25 : -0.21);
  body.add(tailPivot);
  const tailGeo = new THREE.CapsuleGeometry(isWolf ? 0.046 : 0.038, isWolf ? 0.24 : 0.17, 8, 12);
  const tail = addWithFx(THREE, tailPivot, tailGeo, isWolf ? darkMat : furMat, {
    outlineWidth: 0.007,
    rimMat,
  });
  tail.position.set(0, 0.09, -0.08);
  tail.rotation.x = isWolf ? -0.75 : -0.45;

  // 4 Articulated FK Legs (fl, fr, bl, br)
  const legDefs = [
    { name: 'fl', x: -0.095, z: 0.145 },
    { name: 'fr', x: 0.095, z: 0.145 },
    { name: 'bl', x: -0.095, z: -0.145 },
    { name: 'br', x: 0.095, z: -0.145 },
  ];
  const legs = {};
  const upperLen = standHeight * 0.52;
  const lowerLen = standHeight * 0.48;

  for (const def of legDefs) {
    const hip = new THREE.Group();
    hip.position.set(def.x, -0.04, def.z);
    body.add(hip);

    const upperGeo = new THREE.CapsuleGeometry(0.038, upperLen * 0.58, 6, 12);
    const upper = addWithFx(THREE, hip, upperGeo, furMat, { outlineWidth: 0.006, rimMat });
    upper.position.y = -upperLen * 0.45;

    const knee = new THREE.Group();
    knee.position.y = -upperLen * 0.88;
    hip.add(knee);

    const lowerGeo = new THREE.CapsuleGeometry(0.032, lowerLen * 0.52, 6, 12);
    const lower = addWithFx(THREE, knee, lowerGeo, bellyMat, { outlineWidth: 0.006, rimMat });
    lower.position.y = -lowerLen * 0.42;

    const pawGeo = new THREE.SphereGeometry(0.044, 10, 8);
    pawGeo.scale(0.95, 0.55, 1.25);
    const paw = addWithFx(THREE, knee, pawGeo, bellyMat, { outlineWidth: 0.005 });
    paw.position.set(0, -lowerLen * 0.85, 0.022);

    legs[def.name] = { hip, knee, paw };
  }

  /**
   * Deterministic pose helper:
   * mode: 'idle' | 'walk' | 'scratch' | 'sleep' | 'sniff'
   */
  function setPose(mode, t, optsPose = {}) {
    const sleepMix = optsPose.sleepMix ?? (mode === 'sleep' ? 1 : 0);
    const walkSpeed = optsPose.walkSpeed ?? 7.5;
    const wagSpeed = optsPose.wagSpeed ?? (mode === 'sleep' ? 1.8 : 9.0);
    const wagAmp = optsPose.wagAmp ?? (mode === 'sleep' ? 0.08 : 0.42);

    // Reset baseline
    body.position.set(0, standHeight, 0);
    body.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    head.rotation.set(0, 0, 0);
    for (const k of ['fl', 'fr', 'bl', 'br']) {
      legs[k].hip.rotation.set(0, 0, 0);
      legs[k].knee.rotation.set(0, 0, 0);
    }

    // Tail wag
    tailPivot.rotation.y = Math.sin(t * wagSpeed) * wagAmp;
    tailPivot.rotation.x = mode === 'sleep' ? 0.4 : Math.sin(t * wagSpeed * 0.5) * 0.08;

    // Breathing
    const breath = Math.sin(t * (mode === 'sleep' ? 2.2 : 3.6)) * 0.012;
    body.scale.set(1 + breath, 1 - breath * 0.6, 1 + breath * 0.5);

    // Eye state (sleepy vs open + auto-blink)
    const blinkCycle = t % 3.2;
    const isBlinking = blinkCycle > 3.06;
    const isSleepyMode = mode === 'sleepyWalk';
    const eyesClosed = sleepMix > 0.55 || isBlinking || (isSleepyMode && Math.sin(t * 2.2) > -0.15);
    for (let i = 0; i < eyes.length; i++) {
      for (let c = 0; c < eyes[i].children.length - 1; c++) {
        eyes[i].children[c].visible = !eyesClosed;
      }
      lids[i].visible = eyesClosed;
    }
    tongue.visible = !isWolf && mode !== 'sleep' && mode !== 'sniff' && !isSleepyMode;

    if (mode === 'playbow') {
      // Front chest low, hindquarters high, frantic happy tail wag!
      body.position.y = standHeight - 0.06;
      body.rotation.x = 0.34;
      neck.rotation.x = -0.35;
      head.rotation.x = -0.15 + Math.sin(t * 7.5) * 0.08;
      head.rotation.z = Math.sin(t * 5.0) * 0.16;
      legs.fl.hip.rotation.x = -1.1;
      legs.fr.hip.rotation.x = -1.1;
      legs.fl.knee.rotation.x = 0.85;
      legs.fr.knee.rotation.x = 0.85;
      legs.bl.hip.rotation.x = -0.25;
      legs.br.hip.rotation.x = -0.25;
      tailPivot.rotation.y = Math.sin(t * 16.0) * 0.65;
    } else if (mode === 'walk' || mode === 'sleepyWalk') {
      const sp = isSleepyMode ? 3.8 : walkSpeed;
      const ph = t * sp;
      const bounce = Math.abs(Math.sin(ph)) * (isSleepyMode ? 0.012 : 0.025);
      body.position.y = standHeight + bounce - (isSleepyMode ? 0.035 : 0);
      body.rotation.z = Math.sin(ph) * (isSleepyMode ? 0.09 : 0.05);
      head.rotation.x = (isSleepyMode ? 0.32 : 0.14) + Math.sin(ph * 2) * 0.05;
      head.rotation.z = isSleepyMode ? Math.sin(t * 2.0) * 0.14 : 0;
      const stride = isSleepyMode ? 0.36 : 0.58;
      legs.fl.hip.rotation.x = Math.sin(ph) * stride;
      legs.br.hip.rotation.x = Math.sin(ph) * stride;
      legs.fr.hip.rotation.x = -Math.sin(ph) * stride;
      legs.bl.hip.rotation.x = -Math.sin(ph) * stride;
      legs.fl.knee.rotation.x = Math.max(0, -Math.cos(ph)) * 0.5;
      legs.fr.knee.rotation.x = Math.max(0, Math.cos(ph)) * 0.5;
      legs.bl.knee.rotation.x = Math.max(0, Math.cos(ph)) * 0.45;
      legs.br.knee.rotation.x = Math.max(0, -Math.cos(ph)) * 0.45;
    } else if (mode === 'scratch') {
      // Rapid alternating front paw digging/scratching
      const dig = t * 14.5;
      body.position.y = standHeight - 0.055;
      body.rotation.x = 0.24;
      head.rotation.x = 0.35 + Math.sin(dig * 0.5) * 0.06;
      legs.fr.hip.rotation.x = -0.75 + Math.sin(dig) * 0.55;
      legs.fr.knee.rotation.x = 0.65 + Math.cos(dig) * 0.35;
      legs.fl.hip.rotation.x = -0.35 + Math.sin(dig + Math.PI) * 0.45;
      legs.fl.knee.rotation.x = 0.45;
      legs.bl.hip.rotation.x = -0.22;
      legs.br.hip.rotation.x = -0.22;
    } else if (mode === 'sniff') {
      // Head lifted high, nose twitching into the breeze
      body.position.y = standHeight + 0.01;
      body.rotation.x = -0.10;
      neck.rotation.x = -0.28;
      head.rotation.x = -0.26 + Math.sin(t * 9.5) * 0.045;
      head.rotation.y = Math.sin(t * 2.4) * 0.26;
      ears[0].rotation.x = -0.15 + Math.sin(t * 5) * 0.06;
      ears[1].rotation.x = -0.15 - Math.sin(t * 5) * 0.06;
    } else if (mode === 'sleep' || sleepMix > 0) {
      const m = sleepMix;
      body.position.y = standHeight * (1 - m * 0.56);
      body.rotation.z = m * 0.14;
      neck.rotation.y = m * 0.62;
      head.rotation.x = m * 0.34;
      head.rotation.z = -m * 0.18;
      legs.fl.hip.rotation.x = -m * 1.15;
      legs.fr.hip.rotation.x = -m * 1.15;
      legs.bl.hip.rotation.x = m * 1.1;
      legs.br.hip.rotation.x = m * 1.1;
      legs.fl.knee.rotation.x = m * 0.9;
      legs.fr.knee.rotation.x = m * 0.9;
    } else {
      // Alert/curious idle
      head.rotation.z = Math.sin(t * 2.1) * 0.10;
      head.rotation.y = Math.sin(t * 1.4) * 0.14;
    }
  }

  return { root, body, neck, head, legs, tailPivot, setPose };
}

/**
 * Storybook-toon coiled green snake + 2 scurrying beetles for the wilderness danger beat.
 */
export function createForestCritters(THREE, rimMat) {
  const group = new THREE.Group();

  // Snake built from segmented spheres along a dynamic sine curve
  const snakeGroup = new THREE.Group();
  const snakeMat = new THREE.MeshStandardMaterial({ color: 0x4ca64c, roughness: 0.45, metalness: 0.04 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: 0xdbe85c, roughness: 0.5 });
  const snakeSegments = [];
  const segCount = 14;
  for (let i = 0; i < segCount; i++) {
    const r = i === 0 ? 0.048 : 0.042 * (1 - (i / segCount) * 0.65);
    const seg = addWithFx(
      THREE,
      snakeGroup,
      new THREE.SphereGeometry(r, 10, 8),
      i % 2 === 0 ? snakeMat : stripeMat,
      { outlineWidth: 0.005, rimMat },
    );
    snakeSegments.push(seg);
  }
  // Tiny snake eyes on head segment
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111318 });
  for (const s of [-1, 1]) {
    const e = new THREE.Mesh(new THREE.SphereGeometry(0.011, 8, 6), eyeMat);
    e.position.set(s * 0.025, 0.022, 0.032);
    snakeSegments[0].add(e);
  }
  group.add(snakeGroup);

  // Two glossy storybook beetles
  const bugMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.22, metalness: 0.18 });
  const bugs = [];
  for (let i = 0; i < 2; i++) {
    const b = addWithFx(THREE, group, new THREE.SphereGeometry(0.038, 10, 8), bugMat, {
      outlineWidth: 0.004,
      rimMat,
    });
    b.scale.set(0.85, 0.65, 1.25);
    bugs.push(b);
  }

  function update(t, fleeProgress) {
    // fleeProgress: 0 = hidden/coiled near nest, 0..1 = slithering/scurrying away
    const p = Math.max(0, Math.min(1, fleeProgress));
    const visible = p > 0.01 && p < 0.99;
    group.visible = visible;
    if (!visible) return;

    const travel = p * 1.45;
    for (let i = 0; i < segCount; i++) {
      const lag = i * 0.062;
      const dist = Math.max(0, travel - lag);
      const sx = 0.22 + dist * 0.45;
      const sz = 0.36 + Math.sin(t * 14 - i * 0.7) * 0.09 + dist * 0.35;
      snakeSegments[i].position.set(sx, 0.052, sz);
    }

    bugs[0].position.set(-0.22 - p * 0.85, 0.038, 0.32 + Math.sin(t * 18) * 0.05 + p * 0.45);
    bugs[0].rotation.y = -Math.PI * 0.4;
    bugs[1].position.set(0.08 - p * 0.75, 0.038, 0.46 + p * 0.38);
    bugs[1].rotation.y = -Math.PI * 0.7;
  }

  return { group, update };
}
