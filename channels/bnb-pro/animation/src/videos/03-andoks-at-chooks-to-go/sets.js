import { addWithFx, mulberry32 } from '../../../../skills/storybook-toon-stickman/lib/index.js';

function makeSignTexture(THREE, { bg, border, title, subtitle, titleColor = '#FFFFFF', subColor = '#FFE26A', w = 1024, h = 256 }) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);
  ctx.strokeStyle = border;
  ctx.lineWidth = 18;
  ctx.strokeRect(12, 12, w - 24, h - 24);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `900 ${Math.round(h * (subtitle ? 0.36 : 0.44))}px system-ui, "Segoe UI", sans-serif`;
  ctx.fillStyle = '#12131A';
  ctx.fillText(title, w / 2 + 5, (subtitle ? h * 0.40 : h * 0.52) + 5);
  ctx.fillStyle = titleColor;
  ctx.fillText(title, w / 2, subtitle ? h * 0.40 : h * 0.52);
  if (subtitle) {
    ctx.font = `800 ${Math.round(h * 0.21)}px system-ui, "Segoe UI", sans-serif`;
    ctx.fillStyle = subColor;
    ctx.fillText(subtitle, w / 2, h * 0.74);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeAsphaltTexture(THREE) {
  const s = 512;
  const c = document.createElement('canvas');
  c.width = s;
  c.height = s;
  const ctx = c.getContext('2d');
  const rand = mulberry32(3031);
  ctx.fillStyle = '#4B505C';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 4800; i++) {
    const v = 58 + Math.floor(rand() * 34);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 6})`;
    ctx.fillRect(rand() * s, rand() * s, 2 + rand() * 3, 2 + rand() * 3);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

function makeSkyCanvasTex(THREE, stops) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  stops.forEach(([pos, col]) => g.addColorStop(pos, col));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function makeSkyDomes(THREE) {
  // Bright Sunday noon sky ("makulay-day")
  const noonTex = makeSkyCanvasTex(THREE, [
    [0.0, '#1D5EC2'],
    [0.36, '#4F9BF5'],
    [0.62, '#A9D6FF'],
    [0.78, '#E4F2FF'],
    [1.0, '#CBE2CE'],
  ]);
  const noonDome = new THREE.Mesh(
    new THREE.SphereGeometry(62, 28, 20),
    new THREE.MeshBasicMaterial({ map: noonTex, side: THREE.BackSide, fog: false }),
  );

  // Warm 4:30 PM golden hour sky ("sunset-fiesta") blended cleanly via opacity
  const goldTex = makeSkyCanvasTex(THREE, [
    [0.0, '#3D2259'],
    [0.32, '#8F3E63'],
    [0.56, '#DB6D4C'],
    [0.76, '#FBC26B'],
    [1.0, '#E8A568'],
  ]);
  const goldMat = new THREE.MeshBasicMaterial({
    map: goldTex,
    side: THREE.BackSide,
    fog: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const goldDome = new THREE.Mesh(new THREE.SphereGeometry(60.5, 28, 20), goldMat);

  // Sun disc + soft halo shifting smoothly from high noon to low golden sunset
  const sunGroup = new THREE.Group();
  const sunCore = new THREE.Mesh(
    new THREE.SphereGeometry(2.6, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0xfff8dc, fog: false }),
  );
  const sunHalo = new THREE.Mesh(
    new THREE.SphereGeometry(5.6, 16, 14),
    new THREE.MeshBasicMaterial({ color: 0xffe49c, transparent: true, opacity: 0.28, fog: false, depthWrite: false }),
  );
  sunGroup.add(sunCore, sunHalo);
  sunGroup.position.set(16, 30, -34);

  // Drifting stylized clouds
  const clouds = [];
  const cloudMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.88, fog: false });
  const rand = mulberry32(7721);
  for (let i = 0; i < 8; i++) {
    const cg = new THREE.Group();
    for (let b = 0; b < 3; b++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(1.7 + rand() * 1.1, 10, 8), cloudMat);
      puff.position.set((b - 1) * 1.8, (b === 1 ? 0.55 : 0), 0);
      puff.scale.set(1.3, 0.72, 0.9);
      cg.add(puff);
    }
    cg.position.set(-34 + i * 11, 15 + (i % 3) * 3.5, -24 + (i % 2) * 44);
    clouds.push({ g: cg, x0: cg.position.x, spd: 0.35 + rand() * 0.25 });
  }

  // Subtle vintage sepia wash dome for 20-year history flashback (12.92-15.76s)
  const sepiaTex = makeSkyCanvasTex(THREE, [
    [0.0, '#7B5E3A'],
    [0.45, '#B38C5C'],
    [0.78, '#D9BD8E'],
    [1.0, '#A68356'],
  ]);
  const sepiaMat = new THREE.MeshBasicMaterial({
    map: sepiaTex,
    side: THREE.BackSide,
    fog: false,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const sepiaDome = new THREE.Mesh(new THREE.SphereGeometry(59.5, 28, 20), sepiaMat);

  return { noonDome, goldDome, goldMat, sepiaDome, sepiaMat, sunGroup, sunCore, sunHalo, clouds, cloudMat };
}

function makeRoastChicken(THREE, color = 0xc97428) {
  const g = new THREE.Group();
  const body = addWithFx(
    THREE,
    g,
    new THREE.SphereGeometry(0.14, 14, 12),
    new THREE.MeshStandardMaterial({ color, roughness: 0.34, metalness: 0.04 }),
    { outlineWidth: 0.006, castShadow: true },
  );
  body.scale.set(1.28, 0.82, 0.92);
  for (const s of [-1, 1]) {
    const drum = addWithFx(
      THREE,
      g,
      new THREE.CapsuleGeometry(0.042, 0.08, 6, 8),
      new THREE.MeshStandardMaterial({ color: 0xa8581c, roughness: 0.38 }),
      { outlineWidth: 0.004, castShadow: false },
    );
    drum.position.set(0.08, -0.04, s * 0.11);
    drum.rotation.z = Math.PI * 0.38;
  }
  return g;
}

function makeJeepney(THREE, bodyColor, stripeColor, dirX = 1) {
  const j = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.38, metalness: 0.18 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.42, metalness: 0.15 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.4 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xd8dfe8, roughness: 0.22, metalness: 0.85 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e2028, roughness: 0.9 });

  // Lower hull + bright racing stripe
  const lower = addWithFx(THREE, j, new THREE.BoxGeometry(4.1, 0.82, 1.62), bodyMat, { outlineWidth: 0.015 });
  lower.position.set(0, 0.72, 0);
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(4.14, 0.22, 1.65), stripeMat);
  stripe.position.set(0, 0.84, 0);
  j.add(stripe);

  // Open passenger side canopy roof + corner pillars
  const roof = addWithFx(THREE, j, new THREE.BoxGeometry(3.45, 0.14, 1.66), roofMat, { outlineWidth: 0.012 });
  roof.position.set(-0.32, 1.88, 0);
  for (const px of [-1.92, -0.6, 0.65, 1.32]) {
    for (const pz of [-0.74, 0.74]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.82, 0.08), chromeMat);
      pil.position.set(px, 1.48, pz);
      j.add(pil);
    }
  }
  // Iconic elongated chrome hood + windshield
  const hood = addWithFx(THREE, j, new THREE.BoxGeometry(1.05, 0.46, 1.34), bodyMat, { outlineWidth: 0.012 });
  hood.position.set(1.72, 0.98, 0);
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 1.02), chromeMat);
  grille.position.set(2.26, 0.94, 0);
  j.add(grille);
  const ws = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.56, 1.46),
    new THREE.MeshStandardMaterial({ color: 0x3a6a9c, roughness: 0.12, metalness: 0.4 }),
  );
  ws.position.set(1.36, 1.48, 0);
  ws.rotation.z = 0.18;
  j.add(ws);

  // Front route signboard, chrome roof rack, side bars & spinning wheel refs for authentic Filipino jeepney!
  const routeTex = makeSignTexture(THREE, {
    bg: '#FFF8E0',
    border: '#1A1C22',
    title: 'HIGHWAY · BAYAN',
    titleColor: '#C82424',
    w: 512,
    h: 96,
  });
  const routeBoard = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.22), new THREE.MeshBasicMaterial({ map: routeTex }));
  routeBoard.rotation.y = Math.PI / 2;
  routeBoard.position.set(1.42, 1.32, 0.0);
  const routePlate = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.20, 0.92), new THREE.MeshBasicMaterial({ map: routeTex }));
  routePlate.position.set(1.41, 1.30, 0);
  j.add(routePlate);
  // Roof luggage rack rails
  for (const rz of [-0.72, 0.72]) {
    const rail = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.06, 0.06), chromeMat);
    rail.position.set(-0.32, 2.00, rz);
    j.add(rail);
  }
  const wheelRefs = [];
  for (const wx of [-1.25, 1.45]) {
    for (const wz of [-0.78, 0.78]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.24, 12), tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.34, wz);
      j.add(wheel);
      wheelRefs.push(wheel);
    }
  }
  j.userData.wheels = wheelRefs;
  // Headlights & signboard
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff2c6 });
  for (const sz of [-0.48, 0.48]) {
    const hl = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), hlMat);
    hl.position.set(2.26, 0.88, sz);
    j.add(hl);
  }
  j.rotation.y = dirX >= 0 ? 0 : Math.PI;
  return j;
}

function makeStylizedCar(THREE, bodyColor, dirX = 1) {
  const car = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.2 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x3b638f, roughness: 0.14, metalness: 0.42 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1e2028, roughness: 0.9 });

  const chassis = addWithFx(THREE, car, new THREE.BoxGeometry(3.1, 0.62, 1.48), baseMat, { outlineWidth: 0.014 });
  chassis.position.y = 0.56;
  const cabin = addWithFx(THREE, car, new THREE.BoxGeometry(1.75, 0.54, 1.28), glassMat, { outlineWidth: 0.012 });
  cabin.position.set(-0.1, 1.08, 0);

  for (const wx of [-0.95, 0.95]) {
    for (const wz of [-0.72, 0.72]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 0.22, 12), tireMat);
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.3, wz);
      car.add(wheel);
    }
  }
  car.rotation.y = dirX >= 0 ? 0 : Math.PI;
  return car;
}

function makePlasticStool(THREE, color = 0x2f68c4) {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.04 });
  const seat = addWithFx(THREE, g, new THREE.BoxGeometry(0.38, 0.045, 0.38), mat, { outlineWidth: 0.006 });
  seat.position.y = 0.44;
  for (const sx of [-0.14, 0.14]) {
    for (const sz of [-0.14, 0.14]) {
      const leg = addWithFx(THREE, g, new THREE.BoxGeometry(0.045, 0.44, 0.045), mat, { outlineWidth: 0.004 });
      leg.position.set(sx * 1.08, 0.22, sz * 1.08);
      leg.rotation.z = -sx * 0.16;
      leg.rotation.x = sz * 0.16;
    }
  }
  return g;
}

/**
 * Connected sunlit Filipino highway corner featuring:
 *   - Chooks-to-Go-inspired bright modern storefront (North, z = -6.9)
 *   - Andok's-inspired classic smoky rotisserie stall with retractable TOLDA sun-awning (South, z = +6.9)
 *   - Passing colorful jeepneys & cars, white delivery truck, drifting smoke, sunlit heatwave motes
 *   - Seamless transition from Sunday noon ("makulay-day") -> 4:30 PM golden hour ("sunset-fiesta")
 */
export function createCornerHighwaySet(THREE, logos = {}) {
  const group = new THREE.Group();
  const sky = makeSkyDomes(THREE);
  group.add(sky.noonDome, sky.goldDome, sky.sepiaDome, sky.sunGroup);
  for (const c of sky.clouds) group.add(c.g);

  // Far sunlit ground apron so orbits never see void
  const baseGround = new THREE.Mesh(
    new THREE.CircleGeometry(60, 40),
    new THREE.MeshStandardMaterial({ color: 0x5c7d48, roughness: 0.94 }),
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.y = -0.04;
  baseGround.receiveShadow = true;
  group.add(baseGround);

  // Highway asphalt (z in [-4.2, +4.2])
  const roadMat = new THREE.MeshStandardMaterial({
    map: makeAsphaltTexture(THREE),
    roughness: 0.86,
    metalness: 0.02,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(72, 8.4), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.001;
  road.receiveShadow = true;
  group.add(road);

  // Yellow double center line + crisp white lane edges
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf4c63a });
  for (const lz of [-0.14, 0.14]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(72, 0.09), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.005, lz);
    group.add(line);
  }
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xf2f4f8 });
  for (const ez of [-3.95, 3.95]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(72, 0.12), whiteMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(0, 0.005, ez);
    group.add(edge);
  }

  // Crosswalk stripes near x = 0 (lead sprints across here in Act 4!)
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 7.2), new THREE.MeshBasicMaterial({ color: 0xf0f2f6, transparent: true, opacity: 0.8 }));
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(i * 0.95, 0.004, 0);
    group.add(bar);
  }

  // Raised concrete sidewalks on North & South
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xc2c0ba, roughness: 0.88 });
  for (const sz of [-7.6, 7.6]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(72, 0.08, 6.8), curbMat);
    sw.position.set(0, -0.04, sz);
    sw.receiveShadow = true;
    group.add(sw);
  }

  // =========================================================================
  // NORTH STORE: Modern Bright Chooks-to-Go-inspired corner shop (z = -6.9)
  // =========================================================================
  const chooks = new THREE.Group();
  chooks.position.set(0, 0, -6.9);

  const chooksWallMat = new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.55 });
  const chooksOrange = new THREE.MeshStandardMaterial({ color: 0xf0651c, roughness: 0.42 });
  const chooksYellow = new THREE.MeshStandardMaterial({ color: 0xffc627, roughness: 0.4 });

  const cBody = addWithFx(THREE, chooks, new THREE.BoxGeometry(5.8, 3.6, 2.8), chooksWallMat, { outlineWidth: 0.015 });
  cBody.position.set(0, 1.8, -1.0);
  cBody.castShadow = true;
  cBody.receiveShadow = true;

  const cCounter = addWithFx(THREE, chooks, new THREE.BoxGeometry(4.4, 0.96, 0.75), chooksOrange, { outlineWidth: 0.012 });
  cCounter.position.set(0, 0.48, 0.9);
  const cCounterTop = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.08, 0.88), new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.25 }));
  cCounterTop.position.set(0, 0.98, 0.9);
  chooks.add(cCounterTop);

  // Detailed cash register (screen, keypad buttons, paper receipt!) + stacked white takeaway bags + menu board!
  const reg = addWithFx(THREE, chooks, new THREE.BoxGeometry(0.42, 0.24, 0.34), new THREE.MeshStandardMaterial({ color: 0x2f3542, roughness: 0.4 }), { outlineWidth: 0.006 });
  reg.position.set(1.2, 1.13, 0.9);
  const regScreen = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.04), new THREE.MeshBasicMaterial({ color: 0x72d4a8 }));
  regScreen.position.set(1.2, 1.30, 0.80);
  regScreen.rotation.x = -0.25;
  chooks.add(regScreen);
  const regSlip = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.12, 0.01), new THREE.MeshBasicMaterial({ color: 0xfcfcfc }));
  regSlip.position.set(1.06, 1.29, 0.96);
  chooks.add(regSlip);
  const keys = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.04, 0.14), new THREE.MeshStandardMaterial({ color: 0xd0d6e0, roughness: 0.5 }));
  keys.position.set(1.2, 1.25, 0.97);
  keys.rotation.x = 0.22;
  chooks.add(keys);
  // Stacked white takeaway bags beside counter
  for (let bi = 0; bi < 3; bi++) {
    const tBag = addWithFx(THREE, chooks, new THREE.BoxGeometry(0.20, 0.24, 0.12), new THREE.MeshStandardMaterial({ color: 0xfaf7f0, roughness: 0.65 }), { outlineWidth: 0.004 });
    tBag.position.set(-1.35 - bi * 0.22, 1.14, 0.88 + (bi % 2) * 0.04);
  }
  // Wall menu board behind counter
  const menuTex = makeSignTexture(THREE, {
    bg: '#1F2430',
    border: '#FFC627',
    title: 'ROAST MENU',
    subtitle: 'SWEET · PEPPER · SPICY',
    titleColor: '#FFC627',
    subColor: '#FFFFFF',
    w: 512,
    h: 192,
  });
  const wallMenu = new THREE.Mesh(new THREE.PlaneGeometry(1.45, 0.55), new THREE.MeshBasicMaterial({ map: menuTex }));
  wallMenu.position.set(-1.82, 2.38, 0.42);
  chooks.add(wallMenu);

  const cCanopy = addWithFx(THREE, chooks, new THREE.BoxGeometry(6.4, 1.48, 1.8), new THREE.MeshStandardMaterial({ color: 0xcc0000, roughness: 0.42 }), { outlineWidth: 0.016 });
  cCanopy.position.set(0, 3.72, 0.75);
  cCanopy.castShadow = true;
  let cSignMat;
  if (logos.chooksImg) {
    const chTex = new THREE.Texture(logos.chooksImg);
    chTex.colorSpace = THREE.SRGBColorSpace;
    chTex.needsUpdate = true;
    cSignMat = new THREE.MeshBasicMaterial({ map: chTex });
  } else {
    const cSignTex = makeSignTexture(THREE, {
      bg: '#CC0000',
      border: '#FFC627',
      title: 'CHOOKS-TO-GO',
      subtitle: 'OVEN-ROASTED CHICKEN',
      titleColor: '#FFE838',
      subColor: '#FFFFFF',
    });
    cSignMat = new THREE.MeshBasicMaterial({ map: cSignTex });
  }
  const cSign = new THREE.Mesh(new THREE.PlaneGeometry(3.46, 1.38), cSignMat);
  cSign.position.set(0, 3.72, 1.67);
  chooks.add(cSign);

  // Illuminated glass rotisserie oven (6 spinning chickens)
  const ovenBackMat = new THREE.MeshStandardMaterial({ color: 0xffc86b, emissive: 0xff8c24, emissiveIntensity: 0.68, roughness: 0.35 });
  const ovenBox = new THREE.Mesh(new THREE.BoxGeometry(2.1, 1.6, 0.14), ovenBackMat);
  ovenBox.position.set(-0.25, 1.75, 0.45);
  chooks.add(ovenBox);
  const ovenFrame = addWithFx(
    THREE,
    chooks,
    new THREE.BoxGeometry(2.24, 1.72, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x383c48, roughness: 0.45, metalness: 0.6 }),
    { outlineWidth: 0.008 },
  );
  ovenFrame.position.set(-0.25, 1.75, 0.41);
  const ovenGlass = new THREE.Mesh(
    new THREE.PlaneGeometry(1.96, 1.44),
    new THREE.MeshPhysicalMaterial({ color: 0xffeacc, transparent: true, opacity: 0.18, roughness: 0.08 }),
  );
  ovenGlass.position.set(-0.25, 1.75, 0.92);
  chooks.add(ovenGlass);
  const chooksSpits = [];
  for (let r = 0; r < 2; r++) {
    for (let k = 0; k < 3; k++) {
      const ck = makeRoastChicken(THREE, 0xd47d2a);
      ck.position.set(-0.77 + k * 0.52, 1.45 + r * 0.52, 0.68);
      chooks.add(ck);
      chooksSpits.push(ck);
    }
  }
  // Wall clock on Chooks-to-Go back wall (spins visibly during 10-minute lunch rush delay!)
  const clockGroup = new THREE.Group();
  clockGroup.position.set(1.55, 2.32, 0.48);
  const cFace = addWithFx(THREE, clockGroup, new THREE.CylinderGeometry(0.32, 0.32, 0.05, 20), new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.3 }), { outlineWidth: 0.008 });
  cFace.rotation.x = Math.PI / 2;
  const cRim = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.03, 8, 20), new THREE.MeshStandardMaterial({ color: 0xc82424, roughness: 0.35 }));
  cRim.position.z = 0.025;
  clockGroup.add(cRim);
  const clockHand = new THREE.Mesh(new THREE.BoxGeometry(0.038, 0.24, 0.03), new THREE.MeshBasicMaterial({ color: 0x1a1c22 }));
  clockHand.position.set(0, 0.1, 0.04);
  const clockPivot = new THREE.Group();
  clockPivot.add(clockHand);
  clockGroup.add(clockPivot);
  clockGroup.visible = false;
  chooks.add(clockGroup);

  const chooksLight = new THREE.PointLight(0xffe6b8, 3.0, 14, 1.4);
  chooksLight.position.set(0, 2.7, 2.1);
  chooks.add(chooksLight);

  for (const px of [-2.8, 2.8]) {
    const pil = addWithFx(THREE, chooks, new THREE.BoxGeometry(0.28, 3.2, 0.28), chooksYellow, { outlineWidth: 0.008 });
    pil.position.set(px, 1.6, 1.45);
    pil.castShadow = true;
  }
  group.add(chooks);

  // White delivery truck (Act 3!)
  const truck = new THREE.Group();
  truck.position.set(5.6, 0, -2.95);
  const trBox = addWithFx(THREE, truck, new THREE.BoxGeometry(4.4, 2.1, 1.9), new THREE.MeshStandardMaterial({ color: 0xfafbfc, roughness: 0.42 }), { outlineWidth: 0.015 });
  trBox.position.set(0.8, 1.6, 0);
  trBox.castShadow = true;
  const trStripe = new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.4, 1.92), chooksOrange);
  trStripe.position.set(0.8, 1.35, 0);
  truck.add(trStripe);
  const trCab = addWithFx(THREE, truck, new THREE.BoxGeometry(1.5, 1.55, 1.75), chooksOrange, { outlineWidth: 0.014 });
  trCab.position.set(-2.1, 1.25, 0);
  for (const wx of [-2.1, 0.2, 2.1]) {
    for (const wz of [-0.92, 0.92]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0x1e2028, roughness: 0.9 }));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.42, wz);
      truck.add(wheel);
    }
  }
  const crates = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x3a8ad9, roughness: 0.52 });
  for (let i = 0; i < 4; i++) {
    const cr = addWithFx(THREE, crates, new THREE.BoxGeometry(0.62, 0.42, 0.52), crateMat, { outlineWidth: 0.008 });
    cr.position.set(3.4 + (i % 2) * 0.68, 0.21 + Math.floor(i / 2) * 0.43, -0.4 + (i % 2) * 0.35);
  }
  truck.add(crates);
  truck.visible = false;
  group.add(truck);

  // =========================================================================
  // SOUTH STALL: Classic Warm Andok's-inspired corner stall (z = +6.9)
  // =========================================================================
  const andoks = new THREE.Group();
  andoks.position.set(0, 0, 6.9);
  andoks.rotation.y = Math.PI; // Faces -Z across highway!

  const andoksRed = new THREE.MeshStandardMaterial({ color: 0xc82424, roughness: 0.58 });
  const andoksYellow = new THREE.MeshStandardMaterial({ color: 0xf4c42e, roughness: 0.52 });
  const tinMat = new THREE.MeshStandardMaterial({ color: 0x858b98, roughness: 0.58, metalness: 0.48 });

  const aBody = addWithFx(THREE, andoks, new THREE.BoxGeometry(5.6, 3.3, 2.5), new THREE.MeshStandardMaterial({ color: 0xf0e4cf, roughness: 0.85 }), { outlineWidth: 0.015 });
  aBody.position.set(0, 1.65, -1.25);
  aBody.castShadow = true;
  aBody.receiveShadow = true;

  // Corrugated tin awning roof
  const awning = addWithFx(THREE, andoks, new THREE.BoxGeometry(6.2, 0.14, 2.1), tinMat, { outlineWidth: 0.012 });
  awning.position.set(0, 2.92, 1.2);
  awning.rotation.x = 0.14;
  awning.castShadow = true;

  // Retractable striped TOLDA sun-awning tarp (jams crooked in Act 4, pulled down in rescue!)
  const toldaPivot = new THREE.Group();
  toldaPivot.position.set(0, 2.76, 2.18);
  const toldaCanvas = document.createElement('canvas');
  toldaCanvas.width = 512;
  toldaCanvas.height = 128;
  const tctx = toldaCanvas.getContext('2d');
  for (let i = 0; i < 16; i++) {
    tctx.fillStyle = i % 2 === 0 ? '#2E6BD1' : '#F6C942';
    tctx.fillRect(i * 32, 0, 32, 128);
  }
  const toldaTex = new THREE.CanvasTexture(toldaCanvas);
  toldaTex.colorSpace = THREE.SRGBColorSpace;
  const toldaMesh = addWithFx(
    THREE,
    toldaPivot,
    new THREE.BoxGeometry(5.2, 0.07, 1.15),
    new THREE.MeshStandardMaterial({ map: toldaTex, roughness: 0.78 }),
    { outlineWidth: 0.01, castShadow: true },
  );
  toldaMesh.position.set(0, -0.25, 0.48);
  toldaPivot.rotation.x = 0.35;
  // Hanging pull-rope handle attached to the front corner of the tolda!
  const toldaRope = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.78, 8), new THREE.MeshStandardMaterial({ color: 0xe6d3a3, roughness: 0.9 }));
  toldaRope.position.set(-0.22, -0.62, 0.98);
  toldaPivot.add(toldaRope);
  const toldaHandle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), new THREE.MeshStandardMaterial({ color: 0xc82424, roughness: 0.5 }));
  toldaHandle.position.set(-0.22, -1.02, 0.98);
  toldaPivot.add(toldaHandle);
  // Subtle dust burst when tolda jams!
  const toldaDust = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffe8c2, transparent: true, opacity: 0.0, depthWrite: false }));
  toldaDust.position.set(-0.2, 1.9, 2.7);
  andoks.add(toldaDust);
  // Warm golden-hour festoon string bulbs strung under Andok's awning (softly glow at 173.5s+!)
  const festoonMats = [];
  for (let fi = 0; fi < 7; fi++) {
    const fm = new THREE.MeshBasicMaterial({ color: 0xf0eee6 });
    festoonMats.push(fm);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), fm);
    bulb.position.set(-2.4 + fi * 0.8, 2.68, 2.02);
    andoks.add(bulb);
  }
  andoks.add(toldaPivot);

  // Subtle warm flash puff for 20-year history era transitions
  const eraFlash = new THREE.Mesh(new THREE.SphereGeometry(2.6, 12, 10), new THREE.MeshBasicMaterial({ color: 0xffebc2, transparent: true, opacity: 0.0, depthWrite: false }));
  eraFlash.position.set(0, 1.8, 1.2);
  andoks.add(eraFlash);

  // Classic red & yellow fascia sign with OFFICIAL Andok's rooster logo
  let aSignMat;
  if (logos.andoksImg) {
    const akTex = new THREE.Texture(logos.andoksImg);
    akTex.colorSpace = THREE.SRGBColorSpace;
    akTex.needsUpdate = true;
    aSignMat = new THREE.MeshBasicMaterial({ map: akTex });
  } else {
    const aSignTex = makeSignTexture(THREE, {
      bg: '#C82424',
      border: '#F4C42E',
      title: "ANDOK'S",
      subtitle: 'LITSON MANOK & LIEMPO',
      titleColor: '#F4C42E',
      subColor: '#FFFFFF',
    });
    aSignMat = new THREE.MeshBasicMaterial({ map: aSignTex });
  }
  const aBacking = addWithFx(THREE, andoks, new THREE.BoxGeometry(5.7, 1.56, 0.25), andoksRed, { outlineWidth: 0.012 });
  aBacking.position.set(0, 3.58, 1.4);
  const aSign = new THREE.Mesh(new THREE.PlaneGeometry(1.95, 1.48), aSignMat);
  aSign.position.set(0, 3.58, 1.55);
  andoks.add(aSign);
  // Subtle subtitle strip on sides of the official Andok's rooster emblem
  const subStripTex = makeSignTexture(THREE, {
    bg: '#C82424',
    border: '#F4C42E',
    title: 'LITSON MANOK',
    subtitle: '& LIEMPO',
    titleColor: '#FFE26A',
    subColor: '#FFFFFF',
    w: 512,
    h: 256,
  });
  const subStrips = [];
  for (const sx of [-1.85, 1.85]) {
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(1.65, 0.82), new THREE.MeshBasicMaterial({ map: subStripTex }));
    strip.position.set(sx, 3.58, 1.55);
    andoks.add(strip);
    subStrips.push(strip);
  }

  // Counter & charcoal rotisserie pit
  const aCounter = addWithFx(THREE, andoks, new THREE.BoxGeometry(4.2, 0.92, 0.82), andoksRed, { outlineWidth: 0.012 });
  aCounter.position.set(0, 0.46, 0.78);
  const aTrim = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.1, 0.92), andoksYellow);
  aTrim.position.set(0, 0.94, 0.78);
  andoks.add(aTrim);

  const coals = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 0.18, 0.62),
    new THREE.MeshBasicMaterial({ color: 0xff5b1c }),
  );
  coals.position.set(-0.6, 1.04, 0.34);
  andoks.add(coals);
  // Horizontal metal skewer rod & side uprights so roast chickens never appear floating
  const rodMat = new THREE.MeshStandardMaterial({ color: 0x5c6270, metalness: 0.85, roughness: 0.3 });
  const spitRod = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 2.35, 10), rodMat);
  spitRod.rotation.z = Math.PI / 2;
  spitRod.position.set(-0.6, 1.48, 0.36);
  andoks.add(spitRod);
  for (const ux of [-1.72, 0.52]) {
    const post = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.52, 0.06), rodMat);
    post.position.set(ux, 1.26, 0.36);
    andoks.add(post);
  }
  const andoksSpits = [];
  for (let k = 0; k < 4; k++) {
    const ck = makeRoastChicken(THREE, 0x9c4614);
    ck.position.set(-1.35 + k * 0.5, 1.48, 0.36);
    andoks.add(ck);
    andoksSpits.push(ck);
  }

  // "UBOS NA" cardboard sign (Act 3 Week 6 heatwave shortage!)
  const ubosTex = makeSignTexture(THREE, {
    bg: '#D4B07A',
    border: '#5A3A1E',
    title: 'UBOS NA',
    subtitle: 'LITSON MANOK',
    titleColor: '#A61414',
    subColor: '#2B180A',
    w: 512,
    h: 256,
  });
  const ubosSign = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.68), new THREE.MeshBasicMaterial({ map: ubosTex, side: THREE.DoubleSide }));
  ubosSign.position.set(0.3, 1.45, 1.32);
  ubosSign.rotation.z = -0.05;
  ubosSign.visible = false;
  andoks.add(ubosSign);

  // Heavy liempo tray & yellow oil jugs positioned clear of the plastic stools
  const heavyProps = new THREE.Group();
  const tray = addWithFx(THREE, heavyProps, new THREE.BoxGeometry(0.9, 0.14, 0.55), new THREE.MeshStandardMaterial({ color: 0x9ca3b0, metalness: 0.78, roughness: 0.3 }), { outlineWidth: 0.008 });
  tray.position.set(-1.75, 0.07, 1.72);
  for (let j = 0; j < 2; j++) {
    const jug = addWithFx(THREE, heavyProps, new THREE.BoxGeometry(0.28, 0.42, 0.24), new THREE.MeshStandardMaterial({ color: 0xf0bc38, roughness: 0.3 }), { outlineWidth: 0.006 });
    jug.position.set(-1.62 + j * 0.34, 0.21, 2.18);
  }
  heavyProps.visible = false;
  andoks.add(heavyProps);

  // Wrapping station on Andok's counter: SINGLE open brown paper box right in front of Tatay! (20.06-22.84s)
  const wrapStation = new THREE.Group();
  wrapStation.position.set(0.05, 0.99, 0.86);
  const boxBase = addWithFx(THREE, wrapStation, new THREE.BoxGeometry(0.50, 0.16, 0.38), new THREE.MeshStandardMaterial({ color: 0xb07c49, roughness: 0.85 }), { outlineWidth: 0.007 });
  boxBase.position.y = 0.08;
  // Dark interior cavity so lowering the chicken inside reads visibly from above!
  const boxInside = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.02, 0.32), new THREE.MeshBasicMaterial({ color: 0x5c3c1e }));
  boxInside.position.set(0, 0.155, 0);
  wrapStation.add(boxInside);
  const wrapFlapPivot = new THREE.Group();
  wrapFlapPivot.position.set(0, 0.165, -0.19);
  const boxFlap = addWithFx(THREE, wrapFlapPivot, new THREE.BoxGeometry(0.50, 0.028, 0.38), new THREE.MeshStandardMaterial({ color: 0xc8965d, roughness: 0.82 }), { outlineWidth: 0.006 });
  boxFlap.position.set(0, 0.0, 0.19);
  wrapStation.add(wrapFlapPivot);
  // Subtle red twine ribbon / tape band appearing once closed
  const boxTape = new THREE.Mesh(new THREE.BoxGeometry(0.52, 0.032, 0.055), new THREE.MeshBasicMaterial({ color: 0xc82424 }));
  boxTape.position.set(0, 0.18, 0);
  boxTape.visible = false;
  wrapStation.add(boxTape);
  const wrapChicken = makeRoastChicken(THREE, 0xc96b22);
  wrapChicken.scale.setScalar(0.95);
  wrapChicken.position.set(0, 0.42, 0);
  wrapStation.add(wrapChicken);
  wrapStation.visible = false;
  andoks.add(wrapStation);

  // =========================================================================
  // ERA 1 (20 years ago): Humble wooden pushcart, bamboo poles, patched blue tarp & crates!
  // =========================================================================
  const era1Group = new THREE.Group();
  const woodDark = new THREE.MeshStandardMaterial({ color: 0x6f4b2b, roughness: 0.9 });
  const woodPlank = new THREE.MeshStandardMaterial({ color: 0x8f6239, roughness: 0.88 });
  const bambooMat = new THREE.MeshStandardMaterial({ color: 0xb69554, roughness: 0.82 });
  // Humble weathered wooden grill cart table
  const cartTop = addWithFx(THREE, era1Group, new THREE.BoxGeometry(2.3, 0.10, 0.92), woodPlank, { outlineWidth: 0.01 });
  cartTop.position.set(0, 0.86, 0.72);
  const cartBody = addWithFx(THREE, era1Group, new THREE.BoxGeometry(2.05, 0.64, 0.74), woodDark, { outlineWidth: 0.01 });
  cartBody.position.set(0, 0.50, 0.72);
  // Simple cart spoked wheels
  for (const wx of [-0.95, 0.95]) {
    const wh = addWithFx(THREE, era1Group, new THREE.CylinderGeometry(0.28, 0.28, 0.09, 14), new THREE.MeshStandardMaterial({ color: 0x3b2a1c, roughness: 0.9 }), { outlineWidth: 0.008 });
    wh.rotation.x = Math.PI / 2;
    wh.position.set(wx, 0.28, 1.12);
    era1Group.add(wh);
  }
  // Tiny rusty charcoal box + 2 humble hand-skewered chickens
  const oldPit = addWithFx(THREE, era1Group, new THREE.BoxGeometry(1.15, 0.22, 0.52), new THREE.MeshStandardMaterial({ color: 0x4f4742, roughness: 0.82, metalness: 0.3 }), { outlineWidth: 0.008 });
  oldPit.position.set(-0.25, 1.00, 0.68);
  const oldCoals = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.06, 0.38), new THREE.MeshBasicMaterial({ color: 0xe65319 }));
  oldCoals.position.set(-0.25, 1.11, 0.68);
  era1Group.add(oldCoals);
  const oldRod = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 1.12, 8), new THREE.MeshStandardMaterial({ color: 0x3b3532, metalness: 0.6, roughness: 0.5 }));
  oldRod.rotation.z = Math.PI / 2;
  oldRod.position.set(-0.25, 1.32, 0.68);
  era1Group.add(oldRod);
  for (const px of [-0.78, 0.28]) {
    const op = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.30, 0.04), new THREE.MeshStandardMaterial({ color: 0x3b3532, metalness: 0.6 }));
    op.position.set(px, 1.19, 0.68);
    era1Group.add(op);
  }
  for (const cx of [-0.52, 0.04]) {
    const ck = makeRoastChicken(THREE, 0x9c4d18);
    ck.scale.setScalar(0.86);
    ck.position.set(cx, 1.32, 0.68);
    era1Group.add(ck);
  }
  // 2 raw bamboo poles holding a humble faded blue tarp roof
  for (const px of [-1.25, 1.25]) {
    const bp = addWithFx(THREE, era1Group, new THREE.CylinderGeometry(0.05, 0.06, 2.38, 8), bambooMat, { outlineWidth: 0.006 });
    bp.position.set(px, 1.19, 1.18);
    era1Group.add(bp);
  }
  const era1Tarp = addWithFx(THREE, era1Group, new THREE.BoxGeometry(3.05, 0.06, 1.65), new THREE.MeshStandardMaterial({ color: 0x3b6cb0, roughness: 0.88 }), { outlineWidth: 0.01 });
  era1Tarp.position.set(0, 2.38, 0.72);
  era1Tarp.rotation.x = 0.20;
  // Rustic wooden crate seats instead of modern plastic stools
  for (const cx of [-0.55, 0.55]) {
    const crSeat = addWithFx(THREE, era1Group, new THREE.BoxGeometry(0.42, 0.38, 0.36), woodPlank, { outlineWidth: 0.007 });
    crSeat.position.set(cx, 0.19, 1.68);
  }
  // Plain painted cardboard sign: humble beginnings
  const e1SignTex = makeSignTexture(THREE, {
    bg: '#E8D6B5',
    border: '#5C3A1E',
    title: "ANDOK'S",
    subtitle: 'NOON · SMALL GRILL',
    titleColor: '#9E2A2B',
    subColor: '#4A311B',
    w: 512,
    h: 192,
  });
  const e1Sign = new THREE.Mesh(new THREE.PlaneGeometry(1.75, 0.66), new THREE.MeshBasicMaterial({ map: e1SignTex }));
  e1Sign.position.set(0, 2.02, 1.38);
  era1Group.add(e1Sign);
  era1Group.visible = false;
  andoks.add(era1Group);

  // Mid-era plain wood/tin sign for Era 2 (~10 years ago)
  const e2SignTex = makeSignTexture(THREE, {
    bg: '#B83227',
    border: '#E8B838',
    title: "ANDOK'S",
    subtitle: 'LITSON MANOK',
    titleColor: '#FFE066',
    subColor: '#FFFFFF',
    w: 512,
    h: 192,
  });
  const e2Sign = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 0.85), new THREE.MeshBasicMaterial({ map: e2SignTex }));
  e2Sign.position.set(0, 3.35, 1.56);
  e2Sign.visible = false;
  andoks.add(e2Sign);

  // Unworn extra yellow apron hanging on front pole ("dahil may sakit ang kasama niya", Act 4!)
  const emptyApron = addWithFx(THREE, andoks, new THREE.BoxGeometry(0.32, 0.48, 0.04), new THREE.MeshStandardMaterial({ color: 0xf4c42e, roughness: 0.72 }), { outlineWidth: 0.005 });
  emptyApron.position.set(-2.55, 1.48, 1.98);
  emptyApron.visible = false;
  andoks.add(emptyApron);

  // Overloaded Andok's menu trays (liempo slab, bamboo skewers, steel pans) for Act 4 workload contrast!
  const menuSpread = new THREE.Group();
  const liempo = addWithFx(THREE, menuSpread, new THREE.BoxGeometry(0.55, 0.12, 0.24), new THREE.MeshStandardMaterial({ color: 0x9c4820, roughness: 0.38 }), { outlineWidth: 0.005 });
  liempo.position.set(-0.65, 1.05, 0.78);
  const pan = addWithFx(THREE, menuSpread, new THREE.BoxGeometry(0.46, 0.08, 0.36), new THREE.MeshStandardMaterial({ color: 0xbec5d1, metalness: 0.75, roughness: 0.3 }), { outlineWidth: 0.005 });
  pan.position.set(1.25, 1.03, 0.78);
  for (let sk = 0; sk < 4; sk++) {
    const stick = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.36, 6), new THREE.MeshStandardMaterial({ color: 0xc27028 }));
    stick.rotation.z = Math.PI / 2;
    stick.position.set(-0.65, 1.13, 0.68 + sk * 0.07);
    menuSpread.add(stick);
  }
  menuSpread.visible = false;
  andoks.add(menuSpread);

  // Shared Act 5 Golden-Hour Feast Tray between the two stools: half roasted chicken + steaming central sauce cup!
  const shareTray = new THREE.Group();
  shareTray.position.set(-0.03, 0, 1.24);
  const crateBase = addWithFx(THREE, shareTray, new THREE.BoxGeometry(0.76, 0.38, 0.48), new THREE.MeshStandardMaterial({ color: 0x7c5432, roughness: 0.85 }), { outlineWidth: 0.008 });
  crateBase.position.y = 0.19;
  const wrapPaper = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.018, 0.42), new THREE.MeshStandardMaterial({ color: 0xc89b66, roughness: 0.82 }));
  wrapPaper.position.y = 0.39;
  shareTray.add(wrapPaper);
  const halfChicken = makeRoastChicken(THREE, 0xd47d2a);
  halfChicken.scale.set(0.88, 0.88, 0.88);
  halfChicken.position.set(-0.14, 0.48, 0);
  shareTray.add(halfChicken);
  const cCup = addWithFx(THREE, shareTray, new THREE.CylinderGeometry(0.085, 0.068, 0.12, 14), new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.25 }), { outlineWidth: 0.005 });
  cCup.position.set(0.16, 0.45, 0);
  const cGravy = new THREE.Mesh(new THREE.CylinderGeometry(0.076, 0.076, 0.02, 14), new THREE.MeshStandardMaterial({ color: 0x5c3014, roughness: 0.2 }));
  cGravy.position.set(0.16, 0.505, 0);
  shareTray.add(cGravy);
  shareTray.visible = false;
  andoks.add(shareTray);

  // Two faded plastic stools in the shade (Act 5 golden hour!)
  const stoolBlue = makePlasticStool(THREE, 0x3b6cb0);
  stoolBlue.position.set(-0.48, 0, 1.72);
  andoks.add(stoolBlue);
  const stoolRed = makePlasticStool(THREE, 0xb84742);
  stoolRed.position.set(0.42, 0, 1.72);
  andoks.add(stoolRed);

  const andoksLight = new THREE.PointLight(0xffb454, 2.8, 14, 1.4);
  andoksLight.position.set(0, 2.45, 1.85);
  andoks.add(andoksLight);

  for (const px of [-2.65, 2.65]) {
    const pole = addWithFx(THREE, andoks, new THREE.CylinderGeometry(0.06, 0.06, 2.86, 10), new THREE.MeshStandardMaterial({ color: 0x3e424d, metalness: 0.65, roughness: 0.4 }), { outlineWidth: 0.005 });
    pole.position.set(px, 1.43, 1.98);
    pole.castShadow = true;
  }

  // Rising smoke puffs from Andok's rotisserie (drifts across highway in Act 2!)
  const smokePuffs = [];
  const smokeMatBase = new THREE.MeshBasicMaterial({ color: 0xf0eae0, transparent: true, opacity: 0.26, depthWrite: false });
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), smokeMatBase.clone());
    andoks.add(p);
    smokePuffs.push(p);
  }
  group.add(andoks);

  // =========================================================================
  // Surrounding Warm Sunlit Barangay Blocks, Trees, Poles & Jeepney Traffic
  // =========================================================================
  const rand = mulberry32(4217);
  const houseColors = [0xe8dac5, 0xd8c2b0, 0xc7d6e0, 0xdfd3b4, 0xd2b8ba];
  const roofColors = [0xb85233, 0x4b6a82, 0x8f4e32];
  for (const sideZ of [-10.8, 10.8]) {
    for (const bx of [-16, -9.8, 9.8, 16, -22.5, 22.5]) {
      const h = 4.0 + rand() * 3.2;
      const bw = 4.8 + rand() * 1.4;
      const blk = new THREE.Mesh(
        new THREE.BoxGeometry(bw, h, 4.8),
        new THREE.MeshStandardMaterial({ color: houseColors[Math.floor(rand() * houseColors.length)], roughness: 0.88 }),
      );
      blk.position.set(bx, h / 2, sideZ);
      blk.receiveShadow = true;
      group.add(blk);
      const rf = new THREE.Mesh(
        new THREE.BoxGeometry(bw + 0.35, 0.35, 5.1),
        new THREE.MeshStandardMaterial({ color: roofColors[Math.floor(rand() * roofColors.length)], roughness: 0.72 }),
      );
      rf.position.set(bx, h + 0.17, sideZ);
      group.add(rf);
      for (let r = 0; r < 2; r++) {
        for (let cIdx = -1; cIdx <= 1; cIdx += 2) {
          if (rand() > 0.35) {
            const win = new THREE.Mesh(
              new THREE.PlaneGeometry(0.68, 0.72),
              new THREE.MeshBasicMaterial({ color: 0x6ea0c9 }),
            );
            win.position.set(bx + cIdx * 1.1, 1.8 + r * 1.6, sideZ > 0 ? sideZ - 2.42 : sideZ + 2.42);
            win.rotation.y = sideZ > 0 ? Math.PI : 0;
            group.add(win);
          }
        }
      }
    }
  }

  // Streetlamps along highway (warm up at golden hour!)
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x454c5a, roughness: 0.65, metalness: 0.55 });
  const lampMats = [];
  for (const lx of [-10, -4.5, 4.5, 10]) {
    for (const lz of [-4.6, 4.6]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 8), poleMat);
      pole.position.set(lx, 2.6, lz);
      group.add(pole);
      const lm = new THREE.MeshBasicMaterial({ color: 0xf4f4ec });
      lampMats.push(lm);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), lm);
      lamp.position.set(lx, 5.15, lz + (lz > 0 ? -0.35 : 0.35));
      group.add(lamp);
    }
  }

  // Lush sunny tropical trees framing corners
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b472b, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x468934, roughness: 0.84 });
  const trees = [];
  for (const [tx, tz] of [[-7.2, -6.5], [7.2, -6.8], [-7.2, 6.8], [7.5, 6.6], [-13, -7], [13, 7]]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.6, 8), trunkMat);
    tr.position.set(tx, 1.3, tz);
    tr.castShadow = true;
    group.add(tr);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(1.48, 12, 10), leafMat);
    cr.position.set(tx, 3.15, tz);
    cr.scale.set(1.12, 0.92, 1.0);
    cr.castShadow = true;
    group.add(cr);
    trees.push(cr);
  }

  // Passing colorful Filipino JEEPNEYS & cars (deterministic X wrapping!)
  const vehicles = [
    { mesh: makeJeepney(THREE, 0xe03e2d, 0xf8d03a, 1), z: -1.85, speed: 7.4, offset: -11 },
    { mesh: makeStylizedCar(THREE, 0x3b78b8, 1), z: -1.85, speed: 7.4, offset: 14 },
    { mesh: makeJeepney(THREE, 0x268a5c, 0xfafafa, -1), z: 1.85, speed: -7.0, offset: 6 },
    { mesh: makeStylizedCar(THREE, 0xf2c94c, -1), z: 1.85, speed: -7.0, offset: -19 },
  ];
  for (const v of vehicles) group.add(v.mesh);

  // Subtle rising heat-shimmer bands over hot Sunday asphalt ("Tirik ang araw / nakakapaso ang init")
  const heatWaves = [];
  for (let i = 0; i < 6; i++) {
    const hw = new THREE.Mesh(
      new THREE.PlaneGeometry(3.2, 0.55),
      new THREE.MeshBasicMaterial({ color: 0xfff0c8, transparent: true, opacity: 0.08, depthWrite: false, side: THREE.DoubleSide }),
    );
    hw.position.set(-6 + i * 2.5, 0.45, (i % 2 === 0 ? -0.9 : 0.9));
    group.add(hw);
    heatWaves.push({ mesh: hw, y0: 0.45, ph: i * 1.1 });
  }

  // Subtle sunlit warm dust motes (brighter gold during 4:30 PM golden hour!)
  const moteCount = 65;
  const moteGeo = new THREE.BufferGeometry();
  const moteArr = new Float32Array(moteCount * 3);
  const moteSeeds = [];
  for (let i = 0; i < moteCount; i++) {
    moteSeeds.push({ x: (rand() - 0.5) * 20, y: 0.6 + rand() * 4.2, z: (rand() - 0.5) * 18, ph: rand() * Math.PI * 2 });
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(moteArr, 3));
  const moteMat = new THREE.PointsMaterial({ color: 0xffe49e, size: 0.09, transparent: true, opacity: 0.55, depthWrite: false });
  const motes = new THREE.Points(moteGeo, moteMat);
  group.add(motes);

  // Focused hero chicken + animated seasoning particles streaming INWARD ("sa loob ng karne nila inilagay ang timpla")
  const marinadeHero = new THREE.Group();
  marinadeHero.position.set(0, 2.22, -4.65);
  const heroCk = makeRoastChicken(THREE, 0xd8802b);
  heroCk.scale.setScalar(2.35);
  marinadeHero.add(heroCk);
  const marinadeRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.032, 10, 28),
    new THREE.MeshBasicMaterial({ color: 0xffd24c, transparent: true, opacity: 0.72 }),
  );
  marinadeRing.rotation.x = Math.PI * 0.12;
  marinadeHero.add(marinadeRing);
  // Colorful seasoning bits: garlic cream, paprika orange, herb green, black pepper, salt white
  const spiceColors = [0xf8efd4, 0xe85d22, 0x3f8f45, 0x262426, 0xffffff, 0xf2c94c];
  const spiceBits = [];
  for (let i = 0; i < 18; i++) {
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.055 + (i % 3) * 0.015, 8, 8),
      new THREE.MeshStandardMaterial({ color: spiceColors[i % spiceColors.length], roughness: 0.45 }),
    );
    const angle = (i / 18) * Math.PI * 2;
    const elev = ((i % 5) - 2) * 0.24;
    marinadeHero.add(sp);
    spiceBits.push({ mesh: sp, angle, elev, phase: i / 18 });
  }
  marinadeHero.visible = false;
  group.add(marinadeHero);

  // Oversized glowing golden sauce cup & ladle on Andok's side (visual "dekada 80 klasikong sarsa" beat — NO text card!)
  const demoSauceCup = new THREE.Group();
  const dCup = addWithFx(THREE, demoSauceCup, new THREE.CylinderGeometry(0.28, 0.22, 0.34, 18), new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.28 }), { outlineWidth: 0.008 });
  dCup.position.y = 0.17;
  const dGravy = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.04, 18), new THREE.MeshStandardMaterial({ color: 0x5c3014, roughness: 0.18 }));
  dGravy.position.y = 0.33;
  demoSauceCup.add(dGravy);
  demoSauceCup.position.set(-0.95, 0.99, 6.08);
  demoSauceCup.visible = false;
  group.add(demoSauceCup);

  // 3-Stage Miniature Farm-to-Oven Vertical Integration Props (visible during 131-141s, zero text!)
  const farmDiorama = new THREE.Group();
  // Stage 1: Burlap feed sack (paggawa ng pagkain ng manok) — tucked clear behind crate lane!
  const sack = addWithFx(THREE, farmDiorama, new THREE.CylinderGeometry(0.24, 0.30, 0.62, 12), new THREE.MeshStandardMaterial({ color: 0xc8a36a, roughness: 0.92 }), { outlineWidth: 0.008 });
  sack.position.set(4.15, 0.31, -4.95);
  const feedHeap = new THREE.Mesh(new THREE.ConeGeometry(0.21, 0.18, 12), new THREE.MeshStandardMaterial({ color: 0xf2c94c, roughness: 0.85 }));
  feedHeap.position.set(4.15, 0.66, -4.95);
  farmDiorama.add(feedHeap);
  // Stage 2: Mini wooden poultry coop / A-frame farm with tiny white chickens (pagpapalaki nito)
  const coop = addWithFx(THREE, farmDiorama, new THREE.BoxGeometry(1.05, 0.54, 0.68), new THREE.MeshStandardMaterial({ color: 0x9c6a3e, roughness: 0.82 }), { outlineWidth: 0.008 });
  coop.position.set(2.95, 0.27, -5.05);
  const coopRoof = addWithFx(THREE, farmDiorama, new THREE.ConeGeometry(0.72, 0.40, 4), new THREE.MeshStandardMaterial({ color: 0xb84e32, roughness: 0.72 }), { outlineWidth: 0.008 });
  coopRoof.rotation.y = Math.PI / 4;
  coopRoof.position.set(2.95, 0.72, -5.05);
  for (const cx of [2.68, 3.18]) {
    const chick = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.5 }));
    chick.position.set(cx, 0.13, -4.52);
    farmDiorama.add(chick);
    const comb = new THREE.Mesh(new THREE.SphereGeometry(0.035, 6, 6), new THREE.MeshBasicMaterial({ color: 0xd93025 }));
    comb.position.set(cx, 0.24, -4.52);
    farmDiorama.add(comb);
  }
  farmDiorama.visible = false;
  group.add(farmDiorama);

  // Blue feed/farm crate chain running from delivery truck to Chooks oven (visual vertical integration!)
  const crateChain = [];
  const chainMat = new THREE.MeshStandardMaterial({ color: 0x2e86de, roughness: 0.48 });
  for (let i = 0; i < 6; i++) {
    const cr = addWithFx(THREE, group, new THREE.BoxGeometry(0.50, 0.34, 0.42), chainMat, { outlineWidth: 0.007 });
    cr.visible = false;
    group.add(cr);
    crateChain.push(cr);
  }

  // Bright Sunday daylight lighting (smoothly morphs to 4:30 PM golden hour via sunsetBlend!)
  const hemi = new THREE.HemisphereLight(0xbbe0ff, 0xa89b78, 1.12);
  const sunKey = new THREE.DirectionalLight(0xfff2d6, 2.35);
  sunKey.position.set(10, 20, 8);
  sunKey.castShadow = true;
  sunKey.shadow.mapSize.set(1024, 1024);
  sunKey.shadow.camera.near = 2;
  sunKey.shadow.camera.far = 48;
  sunKey.shadow.camera.left = -14;
  sunKey.shadow.camera.right = 14;
  sunKey.shadow.camera.top = 14;
  sunKey.shadow.camera.bottom = -14;
  const warmRim = new THREE.DirectionalLight(0xffcf70, 1.65);
  warmRim.position.set(-10, 8, -10);
  const fog = new THREE.Fog(0xb5d8fc, 22, 58);

  const cNoonSkyH = new THREE.Color(0xbbe0ff);
  const cNoonSkyG = new THREE.Color(0xa89b78);
  const cGoldSkyH = new THREE.Color(0xffcfa0);
  const cGoldSkyG = new THREE.Color(0x9c6548);
  const cNoonKey = new THREE.Color(0xfff2d6);
  const cGoldKey = new THREE.Color(0xffb466);
  const cNoonRim = new THREE.Color(0xffcf70);
  const cGoldRim = new THREE.Color(0xff8a2b);
  const cNoonFog = new THREE.Color(0xb5d8fc);
  const cGoldFog = new THREE.Color(0xd6906c);
  const cNoonSun = new THREE.Color(0xfff8dc);
  const cGoldSun = new THREE.Color(0xffaa44);

  return {
    group,
    lighting: { hemi, moonKey: sunKey, warmRim, fog },
    ubosSign,
    heavyProps,
    truck,
    toldaPivot,
    andoksLight,
    chooksLight,
    stoolBlue,
    stoolRed,
    ovenBackMat,
    marinadeHero,
    demoSauceCup,
    crateChain,
    farmDiorama,
    clockGroup,
    clockPivot,
    wrapStation,
    wrapFlapPivot,
    wrapChicken,
    boxTape,
    era1Group,
    e2Sign,
    aBacking,
    aSign,
    aBody,
    aCounter,
    aTrim,
    coals,
    spitRod,
    awning,
    toldaMesh,
    emptyApron,
    menuSpread,
    shareTray,
    toldaDust,
    eraFlash,
    update(t, opts = {}) {
      const {
        sunsetBlend = 0, // 0 = bright noon, 1 = 4:30 PM golden hour
        smokeDriftNorth = false,
        carsActive = true,
        toldaTilt = 0,
        toldaPitch = 0.35,
        ubosVisible = false,
        truckVisible = false,
        truckX = 5.6,
        heavyVisible = false,
        heavyLiftY = 0,
        andoksDim = 1.0,
        chooksDim = 1.0,
        ovenOn = true,
        showSauceCompare = false,
        showMarinadeGlow = false,
        showCratePipeline = false,
        showDelayClock = false,
        wrapProgress = -1, // >=0 shows chicken going into box + flap folding
        andoksEra = 3, // 1=humble wooden cart, 2=growing tin awning stall, 3=today's full stall
        eraBounce = 1.0,
        eraFlashAlpha = 0.0,
        toldaJamBurst = 0.0,
        sepiaBlend = 0,
        showEmptyApron = false,
        showMenuSpread = false,
        showShareTray = false,
      } = opts;

      // Sky & lighting blend smoothly from scorching Sunday noon to golden hour!
      const b = Math.max(0, Math.min(1, sunsetBlend));
      const sp = Math.max(0, Math.min(1, sepiaBlend));
      sky.goldMat.opacity = b;
      sky.sepiaMat.opacity = sp * 0.88;
      sky.sunGroup.position.set(16 - b * 4, 30 - b * 21.5, -34);
      sky.sunCore.material.color.copy(cNoonSun).lerp(cGoldSun, b);
      sky.sunHalo.material.opacity = 0.25 + b * 0.28;
      sky.cloudMat.color.setHex(0xffffff).lerp(new THREE.Color(0xffcf9b), b);

      for (const c of sky.clouds) {
        const span = 88;
        c.g.position.x = ((c.x0 + t * c.spd + span / 2) % span + span) % span - span / 2;
      }

      hemi.color.copy(cNoonSkyH).lerp(cGoldSkyH, b);
      hemi.groundColor.copy(cNoonSkyG).lerp(cGoldSkyG, b);
      hemi.intensity = 1.12 - b * 0.16;
      sunKey.color.copy(cNoonKey).lerp(cGoldKey, b);
      sunKey.intensity = 2.35 - b * 0.2;
      sunKey.position.set(10 + b * 4, 20 - b * 11.5, 8 - b * 14);
      warmRim.color.copy(cNoonRim).lerp(cGoldRim, b);
      warmRim.intensity = 1.65 + b * 0.95;
      fog.color.copy(cNoonFog).lerp(cGoldFog, b);
      fog.near = 22 - b * 4;
      fog.far = 58 - b * 6;

      // Lamps & golden-hour festoon string bulbs softly warm up at sunset
      for (const lm of lampMats) {
        lm.color.setHex(b > 0.45 ? 0xffdb88 : 0xf4f4ec);
      }
      festoonMats.forEach((fm) => {
        fm.color.setHex(b > 0.35 ? 0xffde7a : 0xf0eee6);
      });
      // Rising midday asphalt heat shimmer (fades peacefully into golden hour)
      heatWaves.forEach((hw) => {
        const life = (t * 0.55 + hw.ph) % 1;
        hw.mesh.visible = b < 0.7;
        hw.mesh.position.y = hw.y0 + life * 0.9;
        hw.mesh.material.opacity = (1 - b) * (1 - life) * 0.085;
      });
      // Dim coals clearly when UBOS NA is hanging!
      coals.material.color.setHex(ubosVisible ? 0x5c2c18 : 0xff5b1c);
      // Tolda jam dust puff + era transition flash/bounce
      toldaDust.visible = toldaJamBurst > 0.01;
      toldaDust.material.opacity = toldaJamBurst * 0.55;
      toldaDust.scale.setScalar(0.8 + (1 - toldaJamBurst) * 1.4);
      eraFlash.visible = eraFlashAlpha > 0.01;
      eraFlash.material.opacity = eraFlashAlpha * 0.42;

      // Gentle canopy breeze sway
      trees.forEach((cr, idx) => {
        cr.rotation.z = Math.sin(t * 1.1 + idx * 1.4) * 0.022;
      });

      // Sunlit dust motes floating lazily
      const mArr = moteGeo.attributes.position.array;
      for (let i = 0; i < moteCount; i++) {
        const sd = moteSeeds[i];
        mArr[i * 3] = sd.x + Math.sin(t * 0.5 + sd.ph) * 0.6;
        mArr[i * 3 + 1] = sd.y + Math.sin(t * 0.7 + sd.ph * 1.3) * 0.35;
        mArr[i * 3 + 2] = sd.z + Math.cos(t * 0.45 + sd.ph) * 0.5;
      }
      moteGeo.attributes.position.needsUpdate = true;
      moteMat.opacity = 0.35 + b * 0.35;

      ubosSign.visible = ubosVisible;
      truck.visible = truckVisible;
      truck.position.x = truckX;
      heavyProps.visible = heavyVisible;
      heavyProps.position.y = heavyLiftY;

      demoSauceCup.visible = showSauceCompare;
      if (showSauceCompare) {
        demoSauceCup.rotation.y = t * 1.4;
        demoSauceCup.position.y = 1.0 + Math.sin(t * 3.0) * 0.08;
      }
      marinadeHero.visible = showMarinadeGlow;
      if (showMarinadeGlow) {
        heroCk.rotation.y = t * 1.15;
        const pulse = 1.0 + 0.08 * Math.sin(t * 6.0);
        marinadeRing.scale.set(pulse, pulse, pulse);
        marinadeRing.material.opacity = 0.45 + 0.3 * Math.sin(t * 6.0);
        // Seasonings spiral inward from radius 1.15 -> 0.08 straight into the chicken!
        for (const sb of spiceBits) {
          const u = ((t * 0.65 + sb.phase) % 1);
          const r = 1.18 * (1 - u * u);
          const a = sb.angle + u * 1.4;
          sb.mesh.position.set(
            Math.cos(a) * r,
            sb.elev * (1 - u) + Math.sin(u * Math.PI) * 0.08,
            Math.sin(a) * r * 0.65,
          );
          const sScale = u < 0.85 ? 1.0 : (1 - u) / 0.15;
          sb.mesh.scale.setScalar(Math.max(0.01, sScale));
        }
      }
      farmDiorama.visible = showCratePipeline;
      clockGroup.visible = showDelayClock;
      if (showDelayClock) {
        clockPivot.rotation.z = -t * 3.8;
      }
      wrapStation.visible = wrapProgress >= 0;
      if (wrapProgress >= 0) {
        const p = Math.max(0, Math.min(1, wrapProgress));
        // Stage 1 (0..0.30): chicken hovers lifted from spit -> Stage 2 (0.30..0.60): lowers cleanly into box cavity!
        const dropU = Math.max(0, Math.min(1, (p - 0.15) / 0.40));
        const easeDrop = dropU * dropU * (3 - 2 * dropU);
        wrapChicken.position.set(0, 0.48 - easeDrop * 0.30, 0.08 * (1 - easeDrop));
        wrapChicken.visible = p < 0.78;
        // Stage 3 (0.55..0.85): hinged brown wrapper flap folds smoothly shut over chicken!
        const flapU = Math.max(0, Math.min(1, (p - 0.55) / 0.30));
        const easeFlap = flapU * flapU * (3 - 2 * flapU);
        wrapFlapPivot.rotation.x = -Math.PI * 0.84 + easeFlap * (Math.PI * 0.84);
        // Stage 4 (0.85..1.0): crisp red sealing tape appears & box slides slightly forward!
        boxTape.visible = p >= 0.85;
        const slideU = Math.max(0, (p - 0.85) / 0.15);
        wrapStation.position.set(0.05, 0.99, 0.86 + slideU * 0.18);
      } else {
        wrapStation.position.set(0.05, 0.99, 0.86);
        boxTape.visible = false;
      }
      // 20-year Andok's history evolution (Era 1 humble pushcart -> Era 2 growing tin stall -> Era 3 today!)
      const isEra1 = andoksEra === 1;
      const isEra2 = andoksEra === 2;
      const isEra3 = andoksEra >= 3;
      era1Group.visible = isEra1;
      aBody.visible = !isEra1;
      aCounter.visible = !isEra1;
      aTrim.visible = !isEra1;
      coals.visible = !isEra1;
      spitRod.visible = !isEra1;
      andoksSpits.forEach((ck) => { ck.visible = !isEra1; });
      stoolBlue.visible = !isEra1;
      stoolRed.visible = !isEra1;
      awning.visible = !isEra1;
      e2Sign.visible = isEra2;
      aBacking.visible = isEra3;
      aSign.visible = isEra3;
      subStrips.forEach((st) => { st.visible = isEra3; });
      toldaPivot.visible = isEra3;
      era1Group.scale.setScalar(isEra1 ? eraBounce : 1);
      awning.scale.set(isEra2 ? eraBounce : 1, isEra2 ? eraBounce : 1, 1);
      aBacking.scale.setScalar(isEra3 ? eraBounce : 1);
      emptyApron.visible = showEmptyApron;
      if (showEmptyApron) {
        emptyApron.rotation.z = Math.sin(t * 2.2) * 0.08;
      }
      menuSpread.visible = showMenuSpread;
      shareTray.visible = showShareTray;
      crateChain.forEach((cr, i) => {
        cr.visible = showCratePipeline;
        if (showCratePipeline) {
          const u = ((t * 0.42 + i / crateChain.length) % 1);
          cr.position.set(
            4.8 + (0.4 - 4.8) * u,
            0.32 + Math.abs(Math.sin(u * Math.PI * 3)) * 0.14,
            -3.72 + (-4.9 - -3.72) * u,
          );
          cr.rotation.y = u * 0.6;
        }
      });

      toldaPivot.rotation.z = toldaTilt;
      toldaPivot.rotation.x = toldaPitch;

      ovenBackMat.emissiveIntensity = ovenOn ? 0.68 : 0.0;
      ovenBackMat.color.setHex(ovenOn ? 0xffc86b : 0x3b3f4a);

      for (let i = 0; i < chooksSpits.length; i++) {
        chooksSpits[i].rotation.x = ovenOn ? t * 1.45 + i * 0.7 : i * 0.7;
      }
      for (let i = 0; i < andoksSpits.length; i++) {
        andoksSpits[i].rotation.x = t * 1.15 + i * 0.6;
      }

      for (const v of vehicles) {
        v.mesh.visible = carsActive;
        if (carsActive) {
          const span = 58;
          const px = ((v.offset + t * v.speed + span / 2) % span + span) % span - span / 2;
          v.mesh.position.set(px, 0, v.z);
          if (v.mesh.userData.wheels) {
            v.mesh.userData.wheels.forEach((wh) => { wh.rotation.y = -t * v.speed * 1.4; });
          }
        }
      }

      // Rising grill smoke drifting north toward Chooks-to-Go in Act 2
      for (let i = 0; i < smokePuffs.length; i++) {
        const life = ((t * 0.42 + i / smokePuffs.length) % 1);
        const p = smokePuffs[i];
        p.position.set(
          -0.6 + Math.sin(t * 1.2 + i * 1.7) * 0.35 + (smokeDriftNorth ? life * 0.8 : 0),
          1.6 + life * 2.2,
          0.35 + (smokeDriftNorth ? life * 9.5 : life * 0.8),
        );
        const sc = 0.5 + life * (smokeDriftNorth ? 2.6 : 1.5);
        p.scale.set(sc, sc * 0.75, sc);
        p.material.opacity = (1 - life) * (smokeDriftNorth ? 0.30 : 0.18);
      }

      andoksLight.intensity = (2.8 + b * 2.4) * andoksDim;
      chooksLight.intensity = (3.0 + b * 2.4) * chooksDim;
    },
  };
}

/**
 * Cozy modest Filipino home kitchen / dining room (warm daylight coffee table + late-afternoon rinsed sauce lid).
 */
export function createHomeKitchenSet(THREE) {
  const group = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({ color: 0xd1c4b2, roughness: 0.58 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf2e8d6, roughness: 0.88 });
  for (const [w, h, x, z, ry] of [
    [12, 5.5, 0, -3.5, 0],
    [12, 5.5, -5.0, 0, Math.PI / 2],
    [12, 5.5, 5.0, 0, -Math.PI / 2],
    [12, 5.5, 0, 5.0, Math.PI],
  ]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    wall.position.set(x, h / 2, z);
    wall.rotation.y = ry;
    wall.receiveShadow = true;
    group.add(wall);
  }

  // Bright sunlit window (switches warmly in late afternoon)
  const winMat = new THREE.MeshBasicMaterial({ color: 0xbde0ff });
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.8, 1.35), winMat);
  winPane.position.set(-1.3, 2.25, -3.45);
  group.add(winPane);
  const winFrame = addWithFx(THREE, group, new THREE.BoxGeometry(1.95, 0.08, 0.08), new THREE.MeshStandardMaterial({ color: 0x6b472b }), { outlineWidth: 0.005 });
  winFrame.position.set(-1.3, 1.58, -3.42);

  // Wooden dining table at center + two simple chairs matching sitting positions
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x7c5432, roughness: 0.7 });
  const tableTop = addWithFx(THREE, group, new THREE.BoxGeometry(1.75, 0.08, 1.05), woodMat, { outlineWidth: 0.01 });
  tableTop.position.set(0, 0.78, 0);
  for (const lx of [-0.72, 0.72]) {
    for (const lz of [-0.4, 0.4]) {
      const leg = addWithFx(THREE, group, new THREE.BoxGeometry(0.09, 0.78, 0.09), woodMat, { outlineWidth: 0.005 });
      leg.position.set(lx, 0.39, lz);
    }
  }
  // Wooden dining chairs facing table at x = +-1.15
  for (const cx of [-1.15, 1.15]) {
    const stool = makePlasticStool(THREE, 0x6b472b);
    stool.position.set(cx, 0, 0.05);
    group.add(stool);
  }

  // Two ceramic coffee mugs + Nanay's recovery medicine bottle, hospital bill & Lead's contract!
  const mugMat = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.28 });
  const coffeeMat = new THREE.MeshBasicMaterial({ color: 0x422414 });
  for (const mx of [-0.42, 0.42]) {
    const mug = addWithFx(THREE, group, new THREE.CylinderGeometry(0.055, 0.048, 0.11, 14), mugMat, { outlineWidth: 0.004 });
    mug.position.set(mx, 0.875, 0.06);
    const cof = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.015, 12), coffeeMat);
    cof.position.set(mx, 0.922, 0.06);
    group.add(cof);
  }
  // Medicine pill bottle + orange cap + folded hospital receipt
  const medBottle = addWithFx(THREE, group, new THREE.CylinderGeometry(0.036, 0.036, 0.11, 12), new THREE.MeshStandardMaterial({ color: 0xf5f5f5, roughness: 0.25 }), { outlineWidth: 0.003 });
  medBottle.position.set(0.08, 0.875, -0.22);
  const medCap = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.025, 12), new THREE.MeshStandardMaterial({ color: 0xf0651c, roughness: 0.4 }));
  medCap.position.set(0.08, 0.94, -0.22);
  group.add(medCap);
  // Lead's promotion contract paper + yellow pen
  const contract = addWithFx(THREE, group, new THREE.BoxGeometry(0.26, 0.01, 0.34), new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.72 }), { outlineWidth: 0.003 });
  contract.position.set(-0.18, 0.826, 0.12);
  contract.rotation.y = 0.2;
  const pen = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 8), new THREE.MeshStandardMaterial({ color: 0xf4c42e, roughness: 0.35 }));
  pen.rotation.z = Math.PI / 2;
  pen.position.set(-0.08, 0.838, 0.16);
  group.add(pen);

  // Detailed Kitchen Sink Counter (basin, curved chrome faucet, sponge, empty plate, rinsed sauce lid!)
  const sinkCounter = addWithFx(THREE, group, new THREE.BoxGeometry(2.4, 0.88, 0.8), new THREE.MeshStandardMaterial({ color: 0xc8bfb2, roughness: 0.68 }), { outlineWidth: 0.01 });
  sinkCounter.position.set(2.2, 0.44, -2.5);
  const basin = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.04, 0.52), new THREE.MeshStandardMaterial({ color: 0x8b95a5, metalness: 0.72, roughness: 0.25 }));
  basin.position.set(2.25, 0.882, -2.5);
  group.add(basin);
  const faucetPipe = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.34, 8), new THREE.MeshStandardMaterial({ color: 0xd0d7e2, metalness: 0.9, roughness: 0.2 }));
  faucetPipe.position.set(2.25, 1.05, -2.74);
  group.add(faucetPipe);
  const faucetSpout = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.04, 0.22), new THREE.MeshStandardMaterial({ color: 0xd0d7e2, metalness: 0.9, roughness: 0.2 }));
  faucetSpout.position.set(2.25, 1.21, -2.64);
  group.add(faucetSpout);
  const sponge = addWithFx(THREE, group, new THREE.BoxGeometry(0.14, 0.06, 0.09), new THREE.MeshStandardMaterial({ color: 0xf4c42e, roughness: 0.9 }), { outlineWidth: 0.003 });
  sponge.position.set(2.85, 0.91, -2.35);
  const emptyPlate = addWithFx(THREE, group, new THREE.CylinderGeometry(0.15, 0.12, 0.025, 16), new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.22 }), { outlineWidth: 0.004 });
  emptyPlate.position.set(1.30, 0.90, -2.42);
  const sauceLid = addWithFx(
    THREE,
    group,
    new THREE.CylinderGeometry(0.095, 0.095, 0.03, 14),
    new THREE.MeshStandardMaterial({ color: 0xf8f8fa, roughness: 0.3 }),
    { outlineWidth: 0.004 },
  );
  sauceLid.position.set(1.62, 0.90, -2.18);
  group.add(sauceLid);

  const kLight = new THREE.PointLight(0xffe6b8, 4.4, 15, 1.3);
  kLight.position.set(0, 2.85, 0.65);
  group.add(kLight);
  const hemi = new THREE.HemisphereLight(0xd9ecff, 0x806a52, 0.95);

  return {
    group,
    sauceLid,
    winMat,
    lighting: { hemi, kLight, fog: new THREE.Fog(0xd4c8b8, 12, 32) },
  };
}

/**
 * Warm golden-amber Childhood Memory Vignette (Act 2: 68.50 - 74.09s).
 */
export function createMemorySet(THREE) {
  const group = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({ color: 0xc4955e, roughness: 0.7 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xebcb94, roughness: 0.9 });
  for (const [w, h, x, z, ry] of [
    [12, 5.5, 0, -2.8, 0],
    [12, 5.5, -5.0, 0, Math.PI / 2],
    [12, 5.5, 5.0, 0, -Math.PI / 2],
    [12, 5.5, 0, 5.0, Math.PI],
  ]) {
    const wall = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    wall.position.set(x, h / 2, z);
    wall.rotation.y = ry;
    wall.receiveShadow = true;
    group.add(wall);
  }

  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.04, 1.25),
    new THREE.MeshStandardMaterial({ color: 0xa8482f, roughness: 0.92 }),
  );
  mat.position.set(0, 0.02, -0.5);
  mat.receiveShadow = true;
  group.add(mat);

  // Small shared steaming sauce bowl in front of childhood Lead & sibling
  const bowl = addWithFx(THREE, group, new THREE.CylinderGeometry(0.16, 0.12, 0.12, 16), new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.25 }), { outlineWidth: 0.005 });
  bowl.position.set(0, 0.09, -0.2);
  const gravy = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.02, 16), new THREE.MeshStandardMaterial({ color: 0x5c3014, roughness: 0.2 }));
  gravy.position.set(0, 0.15, -0.2);
  group.add(gravy);
  const memSteam = [];
  for (let i = 0; i < 4; i++) {
    const sp = new THREE.Mesh(
      new THREE.SphereGeometry(0.035, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.38, depthWrite: false }),
    );
    sp.position.set((i - 1.5) * 0.04, 0.22 + i * 0.07, -0.2);
    group.add(sp);
    memSteam.push(sp);
  }

  const glow = new THREE.PointLight(0xffcb6e, 6.2, 16, 1.2);
  glow.position.set(0, 2.8, 0.8);
  group.add(glow);
  const hemi = new THREE.HemisphereLight(0xffe1ad, 0x805530, 0.95);

  return {
    group,
    memSteam,
    lighting: { hemi, glow, fog: new THREE.Fog(0xa87846, 12, 28) },
  };
}

/**
 * Diegetic 3D storybook explainer cards matched verbatim to storytelling-v6 script.
 */
export function createExplainerBoards(THREE) {
  const group = new THREE.Group();

  function makeCard(title, lines, accent = '#FFC627', bg = '#1A2138') {
    const c = document.createElement('canvas');
    c.width = 900;
    c.height = 520;
    const ctx = c.getContext('2d');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 16;
    ctx.strokeRect(14, 14, c.width - 28, c.height - 28);
    ctx.textAlign = 'center';
    ctx.fillStyle = accent;
    ctx.font = '900 48px system-ui, "Segoe UI", sans-serif';
    ctx.fillText(title, c.width / 2, 102);
    ctx.strokeStyle = 'rgba(255,255,255,0.22)';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(80, 140);
    ctx.lineTo(c.width - 80, 140);
    ctx.stroke();

    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 36px system-ui, "Segoe UI", sans-serif';
    lines.forEach((ln, idx) => {
      ctx.fillText(ln, c.width / 2, 225 + idx * 80);
    });

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    const card = new THREE.Group();
    const plane = addWithFx(
      THREE,
      card,
      new THREE.BoxGeometry(2.6, 1.5, 0.08),
      [
        new THREE.MeshStandardMaterial({ color: 0x161822 }),
        new THREE.MeshStandardMaterial({ color: 0x161822 }),
        new THREE.MeshStandardMaterial({ color: 0x161822 }),
        new THREE.MeshStandardMaterial({ color: 0x161822 }),
        new THREE.MeshBasicMaterial({ map: tex }),
        new THREE.MeshBasicMaterial({ map: tex }),
      ],
      { outlineWidth: 0.015 },
    );
    plane.castShadow = false;
    card.visible = false;
    group.add(card);
    return card;
  }

  const hotelling = makeCard(
    'RETAIL CLUSTERING',
    ['Malakas na ang isang kanto', 'Karaniwang tumatapat ang kalaban', 'Mas ligtas sumunod kaysa magsimula'],
    '#FFC627',
    '#1B2440',
  );
  const flavors = makeCard(
    'DALAWANG TIMPLA',
    ["Andok's (Dekada 80): Klasikong sarsa", 'Chooks-to-Go: Timpla sa loob ng karne', 'Mabilisang ulam kahit walang sauce'],
    '#FF8A2B',
    '#241B35',
  );
  const vertical = makeCard(
    'VERTICAL INTEGRATION',
    ['Pagkain ng manok  ->  Pagpapalaki', '->  Truck  ->  Oven', 'Tuloy-tuloy kahit may shortage'],
    '#66D9E8',
    '#142B36',
  );

  return {
    group,
    cards: { hotelling, flavors, vertical },
    hideAll() {
      Object.values(this.cards).forEach((c) => { c.visible = false; });
    },
  };
}
