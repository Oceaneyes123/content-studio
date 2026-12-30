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
  ctx.fillStyle = '#252936';
  ctx.fillRect(0, 0, s, s);
  for (let i = 0; i < 4200; i++) {
    const v = 28 + Math.floor(rand() * 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 8})`;
    ctx.fillRect(rand() * s, rand() * s, 2 + rand() * 3, 2 + rand() * 3);
  }
  // Subtle wet puddle patches
  for (let i = 0; i < 12; i++) {
    const x = rand() * s;
    const y = rand() * s;
    const g = ctx.createRadialGradient(x, y, 4, x, y, 36 + rand() * 44);
    g.addColorStop(0, 'rgba(65, 85, 130, 0.35)');
    g.addColorStop(1, 'rgba(37, 41, 54, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, 80, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(8, 2);
  return tex;
}

function makeSkyDome(THREE) {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0.0, '#0B122A');
  g.addColorStop(0.32, '#1A244A');
  g.addColorStop(0.56, '#483862');
  g.addColorStop(0.76, '#A45F57');
  g.addColorStop(1.0, '#222638');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  const rand = mulberry32(9901);
  for (let i = 0; i < 180; i++) {
    const x = rand() * 512;
    const y = rand() * 210;
    const r = 0.8 + rand() * 1.5;
    ctx.fillStyle = `rgba(255,248,230,${0.35 + rand() * 0.55})`;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(62, 28, 20),
    new THREE.MeshBasicMaterial({ map: tex, side: THREE.BackSide, fog: false }),
  );
  return { dome, mat: dome.material };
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

function makeStylizedCar(THREE, bodyColor, dirX = 1) {
  const car = new THREE.Group();
  const baseMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.35, metalness: 0.25 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x263858, roughness: 0.15, metalness: 0.45 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a22, roughness: 0.9 });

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
  // Headlights & taillights
  const hlMat = new THREE.MeshBasicMaterial({ color: 0xfff0c2 });
  const tlMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  for (const sz of [-0.46, 0.46]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.26), hlMat);
    hl.position.set(1.56, 0.62, sz);
    car.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.18, 0.26), tlMat);
    tl.position.set(-1.56, 0.62, sz);
    car.add(tl);
  }
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(1.1, 3.8, 12, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffe9aa, transparent: true, opacity: 0.12, depthWrite: false, side: THREE.DoubleSide }),
  );
  beam.rotation.z = Math.PI / 2;
  beam.position.set(3.45, 0.52, 0);
  car.add(beam);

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
 * Connected wet Filipino highway corner featuring:
 *   - Chooks-to-Go-inspired bright modern storefront (North, z < -4.2)
 *   - Andok's-inspired classic smoky rotisserie stall (South, z > +4.2)
 *   - Passing traffic, delivery truck, rain, wind leaves, flickering bulb, jammed shutter
 */
export function createCornerHighwaySet(THREE) {
  const group = new THREE.Group();
  const sky = makeSkyDome(THREE);
  group.add(sky.dome);

  // Far ground apron so orbits never see void
  const baseGround = new THREE.Mesh(
    new THREE.CircleGeometry(60, 40),
    new THREE.MeshStandardMaterial({ color: 0x1d2332, roughness: 0.94 }),
  );
  baseGround.rotation.x = -Math.PI / 2;
  baseGround.position.y = -0.04;
  baseGround.receiveShadow = true;
  group.add(baseGround);

  // Highway asphalt (z in [-4.2, +4.2])
  const roadMat = new THREE.MeshStandardMaterial({
    map: makeAsphaltTexture(THREE),
    roughness: 0.42,
    metalness: 0.12,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(72, 8.4), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.y = 0.001;
  road.receiveShadow = true;
  group.add(road);

  // Yellow double center line + dashed lane edges
  const lineMat = new THREE.MeshBasicMaterial({ color: 0xf0c23b });
  for (const lz of [-0.14, 0.14]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(72, 0.09), lineMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.005, lz);
    group.add(line);
  }
  const whiteMat = new THREE.MeshBasicMaterial({ color: 0xd9dce6 });
  for (const ez of [-3.95, 3.95]) {
    const edge = new THREE.Mesh(new THREE.PlaneGeometry(72, 0.12), whiteMat);
    edge.rotation.x = -Math.PI / 2;
    edge.position.set(0, 0.005, ez);
    group.add(edge);
  }

  // Crosswalk stripes near x = 0 (lead sprints across here in Act 4!)
  for (let i = -3; i <= 3; i++) {
    const bar = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 7.2), new THREE.MeshBasicMaterial({ color: 0xd8dbe2, transparent: true, opacity: 0.7 }));
    bar.rotation.x = -Math.PI / 2;
    bar.position.set(i * 0.95, 0.004, 0);
    group.add(bar);
  }

  // Raised concrete sidewalks on North & South
  const curbMat = new THREE.MeshStandardMaterial({ color: 0x7b7f8c, roughness: 0.85 });
  for (const sz of [-7.6, 7.6]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(72, 0.08, 6.8), curbMat);
    sw.position.set(0, -0.04, sz);
    sw.receiveShadow = true;
    group.add(sw);
  }

  // =========================================================================
  // NORTH STORE: Modern Bright Chooks-to-Go-inspired corner shop (z = -6.8)
  // =========================================================================
  const chooks = new THREE.Group();
  chooks.position.set(0, 0, -6.9);

  const chooksWallMat = new THREE.MeshStandardMaterial({ color: 0xf7f5ef, roughness: 0.55 });
  const chooksOrange = new THREE.MeshStandardMaterial({ color: 0xf0651c, roughness: 0.42 });
  const chooksYellow = new THREE.MeshStandardMaterial({ color: 0xffc627, roughness: 0.4 });

  // Back & side walls
  const cBody = addWithFx(THREE, chooks, new THREE.BoxGeometry(5.8, 3.6, 2.8), chooksWallMat, { outlineWidth: 0.015 });
  cBody.position.set(0, 1.8, -1.0);
  // Crisp front counter
  const cCounter = addWithFx(THREE, chooks, new THREE.BoxGeometry(4.4, 0.96, 0.75), chooksOrange, { outlineWidth: 0.012 });
  cCounter.position.set(0, 0.48, 0.9);
  const cCounterTop = new THREE.Mesh(new THREE.BoxGeometry(4.56, 0.08, 0.88), new THREE.MeshStandardMaterial({ color: 0xfcfcfc, roughness: 0.25 }));
  cCounterTop.position.set(0, 0.98, 0.9);
  chooks.add(cCounterTop);
  // Cash register
  const reg = addWithFx(THREE, chooks, new THREE.BoxGeometry(0.42, 0.28, 0.34), new THREE.MeshStandardMaterial({ color: 0x2a2f3c, roughness: 0.4 }), { outlineWidth: 0.006 });
  reg.position.set(1.2, 1.15, 0.9);

  // Fascia canopy + bright glowing signboard
  const cCanopy = addWithFx(THREE, chooks, new THREE.BoxGeometry(6.4, 0.92, 1.8), chooksOrange, { outlineWidth: 0.016 });
  cCanopy.position.set(0, 3.55, 0.75);
  const cSignTex = makeSignTexture(THREE, {
    bg: '#F0651C',
    border: '#FFC627',
    title: 'CHOOKS-TO-GO',
    subtitle: 'OVEN-ROASTED CHICKEN',
    titleColor: '#FFFFFF',
    subColor: '#FFE875',
  });
  const cSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 0.78), new THREE.MeshBasicMaterial({ map: cSignTex }));
  cSign.position.set(0, 3.56, 1.67);
  chooks.add(cSign);

  // Hanging banner: "MASARAP KAHIT WALANG SAUCE" (drops in Act 1!)
  const bannerTex = makeSignTexture(THREE, {
    bg: '#FFC627',
    border: '#C8292F',
    title: 'MASARAP KAHIT WALANG SAUCE!',
    titleColor: '#C8292F',
    w: 1024,
    h: 192,
  });
  const bannerMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(4.6, 0.62),
    new THREE.MeshBasicMaterial({ map: bannerTex, side: THREE.DoubleSide }),
  );
  bannerMesh.position.set(0, 2.75, 1.62);
  bannerMesh.visible = false;
  chooks.add(bannerMesh);

  // Illuminated glass oven mounted forward of back wall so all 6 spinning chickens show clearly
  const ovenBackMat = new THREE.MeshStandardMaterial({ color: 0xffc86b, emissive: 0xff8c24, emissiveIntensity: 0.78, roughness: 0.35 });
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
  const chooksLight = new THREE.PointLight(0xffe6b8, 6.5, 16, 1.4);
  chooksLight.position.set(0, 2.7, 2.1);
  chooks.add(chooksLight);
  // Warm side pillars
  for (const px of [-2.8, 2.8]) {
    const pil = addWithFx(THREE, chooks, new THREE.BoxGeometry(0.28, 3.2, 0.28), chooksYellow, { outlineWidth: 0.008 });
    pil.position.set(px, 1.6, 1.45);
  }
  group.add(chooks);

  // Delivery truck (Act 3 supply squeeze!)
  const truck = new THREE.Group();
  truck.position.set(5.6, 0, -2.95);
  const trBox = addWithFx(THREE, truck, new THREE.BoxGeometry(4.4, 2.1, 1.9), new THREE.MeshStandardMaterial({ color: 0xf4f6f9, roughness: 0.45 }), { outlineWidth: 0.015 });
  trBox.position.set(0.8, 1.6, 0);
  const trStripe = new THREE.Mesh(new THREE.BoxGeometry(4.42, 0.4, 1.92), chooksOrange);
  trStripe.position.set(0.8, 1.35, 0);
  truck.add(trStripe);
  const trCab = addWithFx(THREE, truck, new THREE.BoxGeometry(1.5, 1.55, 1.75), chooksOrange, { outlineWidth: 0.014 });
  trCab.position.set(-2.1, 1.25, 0);
  for (const wx of [-2.1, 0.2, 2.1]) {
    for (const wz of [-0.92, 0.92]) {
      const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.28, 12), new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.9 }));
      wheel.rotation.x = Math.PI / 2;
      wheel.position.set(wx, 0.42, wz);
      truck.add(wheel);
    }
  }
  // Stacked fresh chicken crates behind truck
  const crates = new THREE.Group();
  const crateMat = new THREE.MeshStandardMaterial({ color: 0x3a8ad9, roughness: 0.55 });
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
  const tinMat = new THREE.MeshStandardMaterial({ color: 0x6f7480, roughness: 0.62, metalness: 0.55 });

  const aBody = addWithFx(THREE, andoks, new THREE.BoxGeometry(5.6, 3.3, 2.7), new THREE.MeshStandardMaterial({ color: 0xe6dac5, roughness: 0.85 }), { outlineWidth: 0.015 });
  aBody.position.set(0, 1.65, -0.95);

  // Awning corrugated tin roof
  const awning = addWithFx(THREE, andoks, new THREE.BoxGeometry(6.2, 0.14, 2.1), tinMat, { outlineWidth: 0.012 });
  awning.position.set(0, 2.92, 1.2);
  awning.rotation.x = 0.14;

  // Classic red & yellow fascia sign
  const aSignTex = makeSignTexture(THREE, {
    bg: '#C82424',
    border: '#F4C42E',
    title: "ANDOK'S",
    subtitle: 'LITSON MANOK & LIEMPO',
    titleColor: '#F4C42E',
    subColor: '#FFFFFF',
  });
  const aSign = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 0.82), new THREE.MeshBasicMaterial({ map: aSignTex }));
  aSign.position.set(0, 3.32, 1.55);
  andoks.add(aSign);

  const aBacking = addWithFx(THREE, andoks, new THREE.BoxGeometry(5.7, 0.96, 0.25), andoksRed, { outlineWidth: 0.012 });
  aBacking.position.set(0, 3.32, 1.4);

  // Classic wooden counter & charcoal rotisserie pit
  const aCounter = addWithFx(THREE, andoks, new THREE.BoxGeometry(4.2, 0.92, 0.82), andoksRed, { outlineWidth: 0.012 });
  aCounter.position.set(0, 0.46, 0.78);
  const aTrim = new THREE.Mesh(new THREE.BoxGeometry(4.3, 0.1, 0.92), andoksYellow);
  aTrim.position.set(0, 0.94, 0.78);
  andoks.add(aTrim);

  // Glowing coal bed + rotating skewers
  const coals = new THREE.Mesh(
    new THREE.BoxGeometry(2.0, 0.16, 0.6),
    new THREE.MeshBasicMaterial({ color: 0xff5b1c }),
  );
  coals.position.set(-0.6, 1.04, 0.28);
  andoks.add(coals);
  const andoksSpits = [];
  for (let k = 0; k < 4; k++) {
    const ck = makeRoastChicken(THREE, 0x9c4614);
    ck.position.set(-1.35 + k * 0.5, 1.48, 0.28);
    andoks.add(ck);
    andoksSpits.push(ck);
  }

  // Rolling rusted metal shutter (slides up/down & jams crooked in Act 4!)
  const shutterMat = new THREE.MeshStandardMaterial({ color: 0x5c5b61, roughness: 0.65, metalness: 0.68 });
  const shutter = addWithFx(THREE, andoks, new THREE.BoxGeometry(4.4, 2.2, 0.08), shutterMat, { outlineWidth: 0.008 });
  shutter.position.set(0, 3.7, 1.25); // Fully open above counter (hidden inside fascia when y=3.7)

  // "UBOS NA" cardboard sign (Act 3 supply squeeze!)
  const ubosTex = makeSignTexture(THREE, {
    bg: '#C8A574',
    border: '#5A3A1E',
    title: 'UBOS NA',
    subtitle: 'LITSON MANOK',
    titleColor: '#9A1414',
    subColor: '#2B180A',
    w: 512,
    h: 256,
  });
  const ubosSign = new THREE.Mesh(new THREE.PlaneGeometry(1.35, 0.68), new THREE.MeshBasicMaterial({ map: ubosTex, side: THREE.DoubleSide }));
  ubosSign.position.set(0.3, 1.45, 1.32);
  ubosSign.rotation.z = -0.05;
  ubosSign.visible = false;
  andoks.add(ubosSign);

  // Heavy liempo tray & yellow oil jugs (Act 4 closing night!)
  const heavyProps = new THREE.Group();
  const tray = addWithFx(THREE, heavyProps, new THREE.BoxGeometry(0.9, 0.14, 0.55), new THREE.MeshStandardMaterial({ color: 0x8e95a3, metalness: 0.8, roughness: 0.3 }), { outlineWidth: 0.008 });
  tray.position.set(-1.3, 0.07, 1.55);
  for (let j = 0; j < 2; j++) {
    const jug = addWithFx(THREE, heavyProps, new THREE.BoxGeometry(0.28, 0.42, 0.24), new THREE.MeshStandardMaterial({ color: 0xf0bc38, roughness: 0.3 }), { outlineWidth: 0.006 });
    jug.position.set(-0.55 + j * 0.34, 0.21, 1.55);
  }
  heavyProps.visible = false;
  andoks.add(heavyProps);

  // Two faded plastic stools + Tatay's dry lunch bag tucked in the corner (Act 5!)
  const stoolBlue = makePlasticStool(THREE, 0x3b6cb0);
  stoolBlue.position.set(-0.48, 0, 1.72);
  andoks.add(stoolBlue);
  const stoolRed = makePlasticStool(THREE, 0xb84742);
  stoolRed.position.set(0.42, 0, 1.72);
  andoks.add(stoolRed);

  const lunchBag = addWithFx(
    THREE,
    andoks,
    new THREE.BoxGeometry(0.32, 0.24, 0.22),
    new THREE.MeshStandardMaterial({ color: 0x3c5244, roughness: 0.8 }),
    { outlineWidth: 0.005 },
  );
  lunchBag.position.set(-1.12, 0.12, 1.62);
  lunchBag.visible = false;

  // Flickering yellow closing bulb + warm stall light
  const bulbMesh = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 10, 10),
    new THREE.MeshBasicMaterial({ color: 0xffd56a }),
  );
  bulbMesh.position.set(0, 2.55, 1.75);
  andoks.add(bulbMesh);
  const andoksLight = new THREE.PointLight(0xffb454, 6.2, 16, 1.4);
  andoksLight.position.set(0, 2.45, 1.85);
  andoks.add(andoksLight);

  // Support poles for tin awning
  for (const px of [-2.65, 2.65]) {
    const pole = addWithFx(THREE, andoks, new THREE.CylinderGeometry(0.06, 0.06, 2.86, 10), new THREE.MeshStandardMaterial({ color: 0x3e424d, metalness: 0.7, roughness: 0.4 }), { outlineWidth: 0.005 });
    pole.position.set(px, 1.43, 1.98);
  }

  // Rising smoke puffs from Andok's rotisserie (drifting across street toward Chooks-to-Go in Act 2!)
  const smokePuffs = [];
  const smokeMatBase = new THREE.MeshBasicMaterial({ color: 0xe6e0d8, transparent: true, opacity: 0.24, depthWrite: false });
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), smokeMatBase.clone());
    andoks.add(p);
    smokePuffs.push(p);
  }
  group.add(andoks);

  // =========================================================================
  // Surrounding Barangay Blocks, Trees, Utility Poles & Streetlamps
  // =========================================================================
  const rand = mulberry32(4217);
  const houseColors = [0x4c4d63, 0x5c4a4c, 0x3e5260, 0x625645];
  for (const sideZ of [-10.8, 10.8]) {
    for (const bx of [-16, -9.8, 9.8, 16, -22.5, 22.5]) {
      const h = 4.2 + rand() * 3.8;
      const bw = 4.8 + rand() * 1.4;
      const blk = new THREE.Mesh(
        new THREE.BoxGeometry(bw, h, 4.8),
        new THREE.MeshStandardMaterial({ color: houseColors[Math.floor(rand() * houseColors.length)], roughness: 0.9 }),
      );
      blk.position.set(bx, h / 2, sideZ);
      group.add(blk);
      // Warm distant apartment windows
      for (let r = 0; r < 2; r++) {
        for (let cIdx = -1; cIdx <= 1; cIdx += 2) {
          if (rand() > 0.35) {
            const win = new THREE.Mesh(
              new THREE.PlaneGeometry(0.65, 0.7),
              new THREE.MeshBasicMaterial({ color: rand() > 0.4 ? 0xffd17c : 0x7cb0e0 }),
            );
            win.position.set(bx + cIdx * 1.1, 1.8 + r * 1.7, sideZ > 0 ? sideZ - 2.42 : sideZ + 2.42);
            win.rotation.y = sideZ > 0 ? Math.PI : 0;
            group.add(win);
          }
        }
      }
    }
  }

  // Streetlamps along highway
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b303c, roughness: 0.65, metalness: 0.6 });
  for (const lx of [-10, -4.5, 4.5, 10]) {
    for (const lz of [-4.6, 4.6]) {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 5.2, 8), poleMat);
      pole.position.set(lx, 2.6, lz);
      group.add(pole);
      const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffd480 }));
      lamp.position.set(lx, 5.15, lz + (lz > 0 ? -0.35 : 0.35));
      group.add(lamp);
    }
  }

  // Tropical trees framing corners
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x4b3526, roughness: 0.92 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2d5432, roughness: 0.88 });
  for (const [tx, tz] of [[-7.2, -6.5], [7.2, -6.8], [-7.2, 6.8], [7.5, 6.6], [-13, -7], [13, 7]]) {
    const tr = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 2.6, 8), trunkMat);
    tr.position.set(tx, 1.3, tz);
    group.add(tr);
    const cr = new THREE.Mesh(new THREE.SphereGeometry(1.45, 12, 10), leafMat);
    cr.position.set(tx, 3.1, tz);
    cr.scale.set(1.1, 0.9, 1.0);
    group.add(cr);
  }

  // Passing stylized cars (deterministic X wrapping!)
  const cars = [
    { mesh: makeStylizedCar(THREE, 0xc9423a, 1), z: -1.8, speed: 9.5, offset: -12 },
    { mesh: makeStylizedCar(THREE, 0x3b78b8, 1), z: -1.8, speed: 9.5, offset: 14 },
    { mesh: makeStylizedCar(THREE, 0xe8d9b5, -1), z: 1.8, speed: -8.8, offset: 8 },
    { mesh: makeStylizedCar(THREE, 0x3f8f66, -1), z: 1.8, speed: -8.8, offset: -18 },
  ];
  for (const c of cars) group.add(c.mesh);

  // Deterministic falling rain streaks (LineSegments)
  const rainCount = 480;
  const rainGeo = new THREE.BufferGeometry();
  const rainPos = new Float32Array(rainCount * 6);
  const rainSeeds = [];
  for (let i = 0; i < rainCount; i++) {
    rainSeeds.push({
      x: (rand() - 0.5) * 28,
      y: rand() * 14,
      z: (rand() - 0.5) * 24,
      spd: 9.5 + rand() * 5.0,
    });
  }
  rainGeo.setAttribute('position', new THREE.BufferAttribute(rainPos, 3));
  const rainMat = new THREE.LineBasicMaterial({ color: 0xbad6ff, transparent: true, opacity: 0.45 });
  const rainLines = new THREE.LineSegments(rainGeo, rainMat);
  rainLines.visible = false;
  group.add(rainLines);

  // Blowing leaves (Act 4 typhoon!)
  const leaves = [];
  const lMat = new THREE.MeshBasicMaterial({ color: 0x4c6e38, side: THREE.DoubleSide });
  for (let i = 0; i < 24; i++) {
    const lf = new THREE.Mesh(new THREE.PlaneGeometry(0.18, 0.09), lMat);
    lf.visible = false;
    group.add(lf);
    leaves.push({ mesh: lf, seed: rand() * 100, y: 0.4 + rand() * 3.8, z: (rand() - 0.5) * 14, spd: 6 + rand() * 5 });
  }

  // Subtle wet road light reflections shimmering under both glowing corner signs (Finale shot!)
  const refChooks = new THREE.Mesh(
    new THREE.PlaneGeometry(5.8, 3.2),
    new THREE.MeshBasicMaterial({ color: 0xff8a2b, transparent: true, opacity: 0.18, depthWrite: false }),
  );
  refChooks.rotation.x = -Math.PI / 2;
  refChooks.position.set(0, 0.006, -2.5);
  group.add(refChooks);

  const refAndoks = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 3.2),
    new THREE.MeshBasicMaterial({ color: 0xffc63b, transparent: true, opacity: 0.18, depthWrite: false }),
  );
  refAndoks.rotation.x = -Math.PI / 2;
  refAndoks.position.set(0, 0.006, 2.5);
  group.add(refAndoks);

  // Lighting setup for exterior highway dusk/night
  const hemi = new THREE.HemisphereLight(0x7ca2dc, 0x3b3545, 0.82);
  const moonKey = new THREE.DirectionalLight(0xaec8f5, 1.05);
  moonKey.position.set(10, 18, 8);
  moonKey.castShadow = true;
  moonKey.shadow.mapSize.set(1024, 1024);
  moonKey.shadow.camera.near = 2;
  moonKey.shadow.camera.far = 45;
  moonKey.shadow.camera.left = -14;
  moonKey.shadow.camera.right = 14;
  moonKey.shadow.camera.top = 14;
  moonKey.shadow.camera.bottom = -14;
  const warmRim = new THREE.DirectionalLight(0xffb466, 1.35);
  warmRim.position.set(-10, 7, -10);

  return {
    group,
    lighting: { hemi, moonKey, warmRim, fog: new THREE.Fog(0x232844, 18, 52) },
    bannerMesh,
    ubosSign,
    heavyProps,
    truck,
    shutter,
    andoksLight,
    chooksLight,
    bulbMesh,
    stoolBlue,
    stoolRed,
    lunchBag,
    ovenBackMat,
    update(t, opts = {}) {
      const {
        rainIntensity = 0,
        stormWind = 0,
        smokeDriftNorth = false,
        carsActive = true,
        shutterY = 3.7,
        shutterTilt = 0,
        bannerVisible = false,
        bannerDrop = 1.0,
        ubosVisible = false,
        truckVisible = false,
        truckX = 5.6,
        heavyVisible = false,
        heavyLiftY = 0,
        lunchBagVisible = false,
        andoksFlicker = false,
        andoksDim = 1.0,
        chooksDim = 1.0,
        ovenOn = true,
        wetShimmer = 0.16,
      } = opts;

      bannerMesh.visible = bannerVisible;
      bannerMesh.position.y = 2.75 + (1 - bannerDrop) * 0.65;
      ubosSign.visible = ubosVisible;
      truck.visible = truckVisible;
      truck.position.x = truckX;
      heavyProps.visible = heavyVisible;
      heavyProps.position.y = heavyLiftY;
      lunchBag.visible = lunchBagVisible;
      shutter.position.y = shutterY;
      shutter.rotation.z = shutterTilt;

      // Oven lighting ON/OFF state (Act 3 close & Act 4 cleanup)
      ovenBackMat.emissiveIntensity = ovenOn ? 0.78 : 0.0;
      ovenBackMat.color.setHex(ovenOn ? 0xffc86b : 0x3b3f4a);

      // Wet asphalt sign reflections shimmer softly in finale
      refChooks.material.opacity = wetShimmer * chooksDim * (0.85 + 0.15 * Math.sin(t * 2.7));
      refAndoks.material.opacity = wetShimmer * andoksDim * (0.85 + 0.15 * Math.sin(t * 3.1 + 1.2));

      // Spin chickens continuously while oven is ON
      for (let i = 0; i < chooksSpits.length; i++) {
        chooksSpits[i].rotation.x = ovenOn ? t * 1.45 + i * 0.7 : i * 0.7;
      }
      for (let i = 0; i < andoksSpits.length; i++) {
        andoksSpits[i].rotation.x = t * 1.15 + i * 0.6;
      }

      // Passing traffic wrapping along [-28, +28]
      for (const c of cars) {
        c.mesh.visible = carsActive;
        if (carsActive) {
          const span = 58;
          let px = ((c.offset + t * c.speed + span / 2) % span + span) % span - span / 2;
          c.mesh.position.set(px, 0, c.z);
        }
      }

      // Rising rotisserie smoke (drifts strongly north in Act 2!)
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

      // Rain streaks
      rainLines.visible = rainIntensity > 0.02;
      if (rainLines.visible) {
        rainMat.opacity = Math.min(0.68, 0.25 + rainIntensity * 0.45);
        const slant = stormWind * 0.42;
        const arr = rainGeo.attributes.position.array;
        for (let i = 0; i < rainCount; i++) {
          const sd = rainSeeds[i];
          const py = ((sd.y - t * sd.spd) % 14 + 14) % 14;
          const px = sd.x + ((t * stormWind * 4.5 + i) % 28 - 14) * 0.02;
          const j = i * 6;
          arr[j] = px;
          arr[j + 1] = py;
          arr[j + 2] = sd.z;
          arr[j + 3] = px - slant;
          arr[j + 4] = py - 0.65 - rainIntensity * 0.45;
          arr[j + 5] = sd.z;
        }
        rainGeo.attributes.position.needsUpdate = true;
      }

      // Blowing storm leaves
      for (const lf of leaves) {
        lf.mesh.visible = stormWind > 0.4;
        if (lf.mesh.visible) {
          lf.mesh.position.set(
            ((lf.seed + t * lf.spd) % 24) - 12,
            lf.y + Math.sin(t * 4.2 + lf.seed) * 0.35,
            lf.z,
          );
          lf.mesh.rotation.set(t * 3.1 + lf.seed, t * 2.4, t * 1.9);
        }
      }

      // Flickering bulb in Act 4 closing night
      const flk = andoksFlicker ? (Math.sin(t * 19.0) * Math.sin(t * 7.3) > -0.35 ? 1.0 : 0.25) : 1.0;
      andoksLight.intensity = 6.2 * andoksDim * flk;
      bulbMesh.material.color.setHex(flk > 0.5 ? 0xffd56a : 0x5c4a22);
      chooksLight.intensity = 6.5 * chooksDim;
    },
  };
}

/**
 * Cozy modest Filipino home kitchen / dining room (for Act 1 flashback & Act 2 cold sauce lid).
 */
export function createHomeKitchenSet(THREE) {
  const group = new THREE.Group();

  const floorMat = new THREE.MeshStandardMaterial({ color: 0xc8bcaa, roughness: 0.58 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe8dcc8, roughness: 0.88 });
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

  // Night window with soft indigo glow
  const winPane = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 1.3), new THREE.MeshBasicMaterial({ color: 0x203152 }));
  winPane.position.set(-1.3, 2.25, -3.45);
  group.add(winPane);
  const winFrame = addWithFx(THREE, group, new THREE.BoxGeometry(1.85, 0.08, 0.08), new THREE.MeshStandardMaterial({ color: 0x5c3e26 }), { outlineWidth: 0.005 });
  winFrame.position.set(-1.3, 1.6, -3.42);

  // Wooden dining table at center
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6f4a2c, roughness: 0.72 });
  const tableTop = addWithFx(THREE, group, new THREE.BoxGeometry(2.1, 0.08, 1.15), woodMat, { outlineWidth: 0.01 });
  tableTop.position.set(0, 0.78, 0);
  for (const lx of [-0.9, 0.9]) {
    for (const lz of [-0.45, 0.45]) {
      const leg = addWithFx(THREE, group, new THREE.BoxGeometry(0.09, 0.78, 0.09), woodMat, { outlineWidth: 0.005 });
      leg.position.set(lx, 0.39, lz);
    }
  }

  // Water glass on table (Act 1 emotional anchor!) with visible translucent water fill
  const glass = addWithFx(
    THREE,
    group,
    new THREE.CylinderGeometry(0.06, 0.048, 0.18, 16),
    new THREE.MeshPhysicalMaterial({ color: 0xdff2ff, transparent: true, opacity: 0.42, roughness: 0.06, depthWrite: false }),
    { outlineWidth: 0.004 },
  );
  glass.position.set(-0.28, 0.91, 0.12);
  group.add(glass);
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.044, 0.12, 14),
    new THREE.MeshBasicMaterial({ color: 0x6ec6ff, transparent: true, opacity: 0.65 }),
  );
  water.position.set(-0.28, 0.885, 0.12);
  group.add(water);

  // Kitchen sink counter (Act 2 ending: cold sauce lid left on the edge!)
  const sinkCounter = addWithFx(THREE, group, new THREE.BoxGeometry(2.4, 0.88, 0.8), new THREE.MeshStandardMaterial({ color: 0xbcb3a4, roughness: 0.7 }), { outlineWidth: 0.01 });
  sinkCounter.position.set(2.2, 0.44, -2.5);
  const sauceLid = addWithFx(
    THREE,
    group,
    new THREE.CylinderGeometry(0.095, 0.095, 0.03, 14),
    new THREE.MeshStandardMaterial({ color: 0xf4f4f6, roughness: 0.35 }),
    { outlineWidth: 0.004 },
  );
  sauceLid.position.set(1.55, 0.90, -2.18);
  group.add(sauceLid);

  // Hanging warm bulb
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 10), new THREE.MeshBasicMaterial({ color: 0xffdf9e }));
  bulb.position.set(0, 3.1, 0);
  group.add(bulb);
  const kLight = new THREE.PointLight(0xffcb80, 5.2, 14, 1.3);
  kLight.position.set(0, 2.85, 0.35);
  group.add(kLight);

  const hemi = new THREE.HemisphereLight(0xaab8d8, 0x624e3c, 0.78);
  return {
    group,
    sauceLid,
    glass,
    lighting: { hemi, kLight, fog: new THREE.Fog(0x282636, 12, 30) },
  };
}

/**
 * Warm golden-amber Childhood Payday Memory Vignette (Act 2: 169.70 - 184.46s).
 * Clear visual shift from cool night highway so viewers read it instantly as a nostalgic memory.
 */
export function createMemorySet(THREE) {
  const group = new THREE.Group();

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 14),
    new THREE.MeshStandardMaterial({ color: 0xb98d59, roughness: 0.7 }),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xe6c38d, roughness: 0.9 });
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

  // Warm wooden front door framed with soft golden evening glow
  const door = addWithFx(
    THREE,
    group,
    new THREE.BoxGeometry(1.25, 2.35, 0.1),
    new THREE.MeshStandardMaterial({ color: 0x6f4324, roughness: 0.65 }),
    { outlineWidth: 0.01 },
  );
  door.position.set(0, 1.175, -2.72);
  const knob = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0xe0b44e, metalness: 0.85, roughness: 0.25 }),
  );
  knob.position.set(0.45, 1.05, -2.63);
  group.add(knob);

  // Small low mat where kids wait eagerly for Tatay's payday brown bag
  const mat = new THREE.Mesh(
    new THREE.BoxGeometry(1.9, 0.04, 1.25),
    new THREE.MeshStandardMaterial({ color: 0x9c422c, roughness: 0.92 }),
  );
  mat.position.set(0, 0.02, -0.5);
  mat.receiveShadow = true;
  group.add(mat);

  const glow = new THREE.PointLight(0xffcb6e, 6.4, 16, 1.2);
  glow.position.set(0, 2.8, 0.8);
  group.add(glow);
  const hemi = new THREE.HemisphereLight(0xffe1ad, 0x805530, 0.92);

  return {
    group,
    lighting: { hemi, glow, fog: new THREE.Fog(0x7c5838, 12, 28) },
  };
}

/**
 * Diegetic 3D storybook explainer cards appearing cleanly during business-insight beats.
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
    "HOTELLING'S LAW",
    ['Retail Clustering sa Kanto', 'Napatunayang may bumibili', 'Mas ligtas lumapit kaysa lumayo'],
    '#FFC627',
    '#1B2440',
  );
  const flavors = makeCard(
    'DALAWANG TIMPLA',
    ["Andok's (1980s): Klasikong sarsa", 'Chooks-to-Go: Marinated sa loob', 'Mabilisang hapunan kahit walang sauce'],
    '#FF8A2B',
    '#241B35',
  );
  const vertical = makeCard(
    'VERTICAL INTEGRATION',
    ['Patuka  ->  Farm', '->  Processing  ->  Oven', 'Tuloy-tuloy kahit may shortage'],
    '#66D9E8',
    '#142B36',
  );
  const menuLoad = makeCard(
    'MENU & OPERASYON',
    ['Chooks-to-Go: Compact, manok focus', "Andok's: Liempo, manok, ulam ng pamilya", 'Mas malawak = mas mabigat ang ligpit'],
    '#F4C42E',
    '#321B22',
  );
  const twoMoments = makeCard(
    'HINDI IISANG ORAS',
    ['Chooks-to-Go: Weekday rush dinner', "Andok's: Weekend salu-salo & alaala", 'Parehong panalo sa mesa ng Pinoy'],
    '#FFE26A',
    '#1F2D28',
  );

  return {
    group,
    cards: { hotelling, flavors, vertical, menuLoad, twoMoments },
    hideAll() {
      Object.values(this.cards).forEach((c) => { c.visible = false; });
    },
  };
}
