import { addWithFx, mulberry32 } from '../../../../skills/storybook-toon-stickman/lib/index.js';

function makeCanvasTexture(THREE, w, h, drawFn, repeat = null) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d');
  drawFn(ctx, w, h);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(repeat[0], repeat[1]);
  }
  return tex;
}

function makeSignTex(THREE, { bg, border, title, sub, titleColor = '#FFFFFF', subColor = '#FFE26A', w = 768, h = 256, radius = 22 }) {
  return makeCanvasTexture(THREE, w, h, (ctx) => {
    ctx.clearRect(0, 0, w, h);
    ctx.fillStyle = bg;
    ctx.beginPath();
    ctx.roundRect(10, 10, w - 20, h - 20, radius);
    ctx.fill();
    if (border) {
      ctx.strokeStyle = border;
      ctx.lineWidth = 14;
      ctx.stroke();
    }
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.font = `900 ${Math.round(h * (sub ? 0.29 : 0.42))}px "Montserrat", "Segoe UI", system-ui, sans-serif`;
    ctx.fillStyle = 'rgba(18,19,26,0.34)';
    ctx.fillText(title, w / 2 + 3, (sub ? h * 0.39 : h * 0.52) + 3);
    ctx.fillStyle = titleColor;
    ctx.fillText(title, w / 2, sub ? h * 0.39 : h * 0.52);
    if (sub) {
      ctx.font = `800 ${Math.round(h * 0.165)}px "Montserrat", "Segoe UI", system-ui, sans-serif`;
      ctx.fillStyle = subColor;
      ctx.fillText(sub, w / 2, h * 0.72);
    }
  });
}

function makeMarbleTileTex(THREE) {
  return makeCanvasTexture(THREE, 512, 512, (ctx) => {
    const step = 128;
    for (let y = 0; y < 4; y++) {
      for (let x = 0; x < 4; x++) {
        ctx.fillStyle = (x + y) % 2 === 0 ? '#F4F1E8' : '#E5E0D3';
        ctx.fillRect(x * step, y * step, step, step);
        ctx.strokeStyle = 'rgba(120, 114, 104, 0.32)';
        ctx.lineWidth = 3;
        ctx.strokeRect(x * step, y * step, step, step);
      }
    }
    const rand = mulberry32(4102);
    ctx.strokeStyle = 'rgba(165, 160, 150, 0.20)';
    ctx.lineWidth = 2;
    for (let i = 0; i < 24; i++) {
      ctx.beginPath();
      const sx = rand() * 512;
      const sy = rand() * 512;
      ctx.moveTo(sx, sy);
      ctx.quadraticCurveTo(sx + (rand() - 0.5) * 90, sy + 20, sx + (rand() - 0.5) * 140, sy + 60);
      ctx.stroke();
    }
  }, [6, 6]);
}

function makePlazaPaverTex(THREE) {
  return makeCanvasTexture(THREE, 512, 512, (ctx) => {
    ctx.fillStyle = '#CFC7B8';
    ctx.fillRect(0, 0, 512, 512);
    const rand = mulberry32(8201);
    const rows = 8;
    const cols = 4;
    const rh = 512 / rows;
    const cw = 512 / cols;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * (cw * 0.5);
      for (let c = -1; c <= cols; c++) {
        const v = 192 + Math.floor((rand() - 0.5) * 26);
        ctx.fillStyle = `rgb(${v + 8}, ${v + 2}, ${v - 8})`;
        ctx.fillRect(c * cw + off + 3, r * rh + 3, cw - 6, rh - 6);
      }
    }
  }, [8, 6]);
}

function makePowerMeterFaceTex(THREE) {
  return makeCanvasTexture(THREE, 512, 512, (ctx) => {
    ctx.fillStyle = '#F7F5EE';
    ctx.beginPath();
    ctx.arc(256, 256, 246, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#12131A';
    ctx.lineWidth = 14;
    ctx.stroke();

    // Colored demand arc (GREEN -> YELLOW -> RED)
    const arcs = [
      [Math.PI * 0.80, Math.PI * 1.25, '#2FA866'],
      [Math.PI * 1.25, Math.PI * 1.68, '#F2B938'],
      [Math.PI * 1.68, Math.PI * 2.20, '#DC3434'],
    ];
    for (const [a0, a1, col] of arcs) {
      ctx.beginPath();
      ctx.arc(256, 256, 178, a0, a1);
      ctx.strokeStyle = col;
      ctx.lineWidth = 42;
      ctx.stroke();
    }

    // Tick marks
    for (let i = 0; i <= 14; i++) {
      const a = Math.PI * 0.80 + (i / 14) * (Math.PI * 1.40);
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 145, 256 + Math.sin(a) * 145);
      ctx.lineTo(256 + Math.cos(a) * 204, 256 + Math.sin(a) * 204);
      ctx.strokeStyle = '#12131A';
      ctx.lineWidth = i % 2 === 0 ? 8 : 4;
      ctx.stroke();
    }

    ctx.fillStyle = '#12131A';
    ctx.textAlign = 'center';
    ctx.font = '900 44px "Montserrat", "Segoe UI", sans-serif';
    ctx.fillText('kWh LOAD', 256, 336);
    ctx.font = '800 30px "Montserrat", "Segoe UI", sans-serif';
    ctx.fillStyle = '#C93138';
    ctx.fillText('AIRCON PEAK', 256, 382);
  });
}

function makeAnalogClockTex(THREE, hour = 7, minute = 30, label = 'AM') {
  return makeCanvasTexture(THREE, 256, 256, (ctx) => {
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#12131A';
    ctx.lineWidth = 10;
    ctx.stroke();
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      ctx.beginPath();
      ctx.moveTo(128 + Math.cos(a) * 86, 128 + Math.sin(a) * 86);
      ctx.lineTo(128 + Math.cos(a) * 102, 128 + Math.sin(a) * 102);
      ctx.strokeStyle = '#12131A';
      ctx.lineWidth = i % 3 === 0 ? 7 : 4;
      ctx.stroke();
    }
    const minA = (minute / 60) * Math.PI * 2 - Math.PI / 2;
    const hrA = (((hour % 12) + minute / 60) / 12) * Math.PI * 2 - Math.PI / 2;
    ctx.strokeStyle = '#12131A';
    ctx.lineWidth = 10;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(hrA) * 58, 128 + Math.sin(hrA) * 58);
    ctx.stroke();
    ctx.strokeStyle = '#C93138';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(128, 128);
    ctx.lineTo(128 + Math.cos(minA) * 82, 128 + Math.sin(minA) * 82);
    ctx.stroke();
    ctx.fillStyle = '#1F5EC2';
    ctx.font = '900 32px "Montserrat", sans-serif';
    ctx.textAlign = 'center';
    // Place digital label above clock center so the minute hand at :30 never obscures digits
    ctx.fillText(label, 128, 86);
  });
}

function makePlanter(THREE, matLib, x, z) {
  const g = new THREE.Group();
  const box = addWithFx(
    THREE,
    g,
    new THREE.BoxGeometry(1.4, 0.56, 0.9),
    matLib.materials.matteStucco,
    { outlineWidth: 0.008 },
  );
  box.position.y = 0.28;
  const soil = new THREE.Mesh(
    new THREE.BoxGeometry(1.26, 0.06, 0.76),
    new THREE.MeshStandardMaterial({ color: 0x4b3828, roughness: 0.95 }),
  );
  soil.position.y = 0.55;
  g.add(soil);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x3f8a36, roughness: 0.85 });
  for (const [bx, by, br] of [[-0.36, 0.78, 0.34], [0.05, 0.88, 0.40], [0.40, 0.76, 0.32]]) {
    const b = addWithFx(THREE, g, new THREE.SphereGeometry(br, 14, 12), bushMat, { outlineWidth: 0.008 });
    b.position.set(bx, by, 0);
  }
  g.position.set(x, 0, z);
  return g;
}

/**
 * Keep only the storybook sky dome, celestial discs/halos, clouds, living particles
 * (and fiesta banderitas on sunset-fiesta), hiding village terrain/props/trees/snowman
 * so custom architectural sets never suffer ground/wall clipping.
 */
export function hideCentralVillageLandmarks(env, { keepBanderitas = false } = {}) {
  if (!env?.group) return;
  for (const child of env.group.children) {
    if (child.isPoints || child.isSprite) continue;
    // BackSide sky dome
    if (child.isMesh && child.material && child.material.side === 1 /* THREE.BackSide */) continue;
    // High clouds, sun/moon discs
    if (child.position.y >= 6.8) continue;
    // Keep fiesta banderitas overhead when requested
    if (keepBanderitas && child.isGroup && child.position.y === 0 && child.children.length >= 8 && child.children.every((c) => c.position.y >= 2.8)) {
      continue;
    }
    child.visible = false;
  }
}

// ---------------------------------------------------------------------------
// SET 0 & 4: Mall Plaza Exterior (`makulay-day`)
// ---------------------------------------------------------------------------
export function createMallPlazaSet(THREE, matLib) {
  const group = new THREE.Group();

  // Flat paved plaza ground at y = 0 (covers grass blades cleanly!)
  const plaza = new THREE.Mesh(
    new THREE.BoxGeometry(36, 0.06, 26),
    new THREE.MeshStandardMaterial({ map: makePlazaPaverTex(THREE), roughness: 0.86 }),
  );
  plaza.position.set(0, -0.03, 1.0);
  plaza.receiveShadow = true;
  group.add(plaza);

  // Decorative blue sidewalk curb strip
  const curb = addWithFx(
    THREE,
    group,
    new THREE.BoxGeometry(28, 0.09, 0.35),
    new THREE.MeshStandardMaterial({ color: 0x1d58c4, roughness: 0.62 }),
    { outlineWidth: 0.006 },
  );
  curb.position.set(0, 0.02, 2.8);

  // Brass bollards along plaza edge
  for (const bx of [-5.2, -3.2, 3.2, 5.2]) {
    const post = addWithFx(
      THREE,
      group,
      new THREE.CylinderGeometry(0.08, 0.095, 0.78, 12),
      matLib.materials.brushedIron,
      { outlineWidth: 0.005 },
    );
    post.position.set(bx, 0.39, 2.3);
    const cap = new THREE.Mesh(
      new THREE.SphereGeometry(0.085, 10, 8),
      matLib.materials.polishedBrass,
    );
    cap.position.set(bx, 0.79, 2.3);
    group.add(cap);
  }

  // SM-inspired Mall Building Facade at z = -4.2
  const mall = new THREE.Group();
  mall.position.set(0, 0, -4.2);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.58 });
  const smBlueMat = new THREE.MeshStandardMaterial({ color: 0x1759c4, roughness: 0.42, metalness: 0.08 });
  const darkFrameMat = new THREE.MeshStandardMaterial({ color: 0x243145, roughness: 0.38, metalness: 0.62 });

  // Warm interior backing room visible through glass doors
  const interiorBack = new THREE.Mesh(
    new THREE.BoxGeometry(10.5, 5.4, 3.6),
    new THREE.MeshStandardMaterial({ color: 0xfff3d8, roughness: 0.85, emissive: 0x5c4220, emissiveIntensity: 0.45 }),
  );
  interiorBack.position.set(0, 2.7, -2.1);
  mall.add(interiorBack);

  // Side walls flanking the glass doorway
  for (const sx of [-1, 1]) {
    const sideWall = addWithFx(THREE, mall, new THREE.BoxGeometry(5.6, 5.6, 1.2), wallMat, { outlineWidth: 0.014 });
    sideWall.position.set(sx * 4.5, 2.8, -0.5);

    const bluePanel = addWithFx(THREE, mall, new THREE.BoxGeometry(4.6, 1.6, 0.14), smBlueMat, { outlineWidth: 0.010 });
    bluePanel.position.set(sx * 4.4, 4.45, 0.14);

    // Tall storefront showcase windows
    const showcase = new THREE.Mesh(
      new THREE.BoxGeometry(2.8, 2.4, 0.10),
      new THREE.MeshStandardMaterial({ color: 0x99d0f2, roughness: 0.10, metalness: 0.18, transparent: true, opacity: 0.58 }),
    );
    showcase.position.set(sx * 4.3, 1.65, 0.12);
    mall.add(showcase);

    const trimFrame = addWithFx(THREE, mall, new THREE.BoxGeometry(3.0, 2.6, 0.14), darkFrameMat, { outlineWidth: 0.008 });
    trimFrame.position.set(sx * 4.3, 1.65, 0.04);
  }

  // Overhead bold SM SUPERMALL fascia header
  const header = addWithFx(THREE, mall, new THREE.BoxGeometry(14.8, 2.25, 1.55), smBlueMat, { outlineWidth: 0.016 });
  header.position.set(0, 6.25, -0.35);

  const logoTex = makeSignTex(THREE, {
    bg: '#1759C4',
    border: '#FFFFFF',
    title: 'SM',
    sub: 'SUPERMALL',
    titleColor: '#FFFFFF',
    subColor: '#D8ECFF',
    w: 768,
    h: 320,
    radius: 28,
  });
  const logoBoard = new THREE.Mesh(
    new THREE.PlaneGeometry(5.6, 2.05),
    new THREE.MeshBasicMaterial({ map: logoTex, transparent: true }),
  );
  logoBoard.position.set(0, 6.28, 0.45);
  mall.add(logoBoard);

  // Overhanging curved canopy slab above glass doors
  const canopy = addWithFx(THREE, mall, new THREE.BoxGeometry(6.8, 0.36, 2.1), wallMat, { outlineWidth: 0.012 });
  canopy.position.set(0, 3.38, 0.72);
  const canopyTrim = new THREE.Mesh(new THREE.BoxGeometry(6.88, 0.12, 2.16), smBlueMat);
  canopyTrim.position.set(0, 3.55, 0.72);
  mall.add(canopyTrim);

  // Door frame lintel & side pillars
  const lintel = addWithFx(THREE, mall, new THREE.BoxGeometry(3.6, 0.24, 0.26), darkFrameMat, { outlineWidth: 0.008 });
  lintel.position.set(0, 3.08, 0.08);
  for (const sx of [-1.72, 1.72]) {
    const pillar = addWithFx(THREE, mall, new THREE.BoxGeometry(0.18, 3.1, 0.26), darkFrameMat, { outlineWidth: 0.008 });
    pillar.position.set(sx, 1.55, 0.08);
  }

  // Twin animated sliding glass doors
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0xb8e4ff,
    roughness: 0.08,
    metalness: 0.15,
    transparent: true,
    opacity: 0.44,
    depthWrite: false,
  });
  const makeDoorLeaf = (side) => {
    const leaf = new THREE.Group();
    const pane = new THREE.Mesh(new THREE.BoxGeometry(1.58, 2.94, 0.06), glassMat);
    pane.position.y = 1.48;
    leaf.add(pane);

    const frameBottom = addWithFx(THREE, leaf, new THREE.BoxGeometry(1.62, 0.16, 0.08), darkFrameMat, { outlineWidth: 0.005 });
    frameBottom.position.y = 0.08;
    const frameTop = addWithFx(THREE, leaf, new THREE.BoxGeometry(1.62, 0.10, 0.08), darkFrameMat, { outlineWidth: 0.005 });
    frameTop.position.y = 2.92;

    // Brushed-brass vertical pull handle near center seam
    const handle = addWithFx(
      THREE,
      leaf,
      new THREE.CylinderGeometry(0.024, 0.024, 0.72, 10),
      matLib.materials.polishedBrass,
      { outlineWidth: 0.004 },
    );
    handle.position.set(side * -0.58, 1.18, 0.09);

    leaf.position.set(side * 0.80, 0, 0.08);
    return leaf;
  };
  const leftDoor = makeDoorLeaf(-1);
  const rightDoor = makeDoorLeaf(1);
  mall.add(leftDoor, rightDoor);

  // Cool AC mist puffs drifting outward when doors slide open (Seg 4)
  const mistMat = new THREE.MeshBasicMaterial({
    color: 0xbde8ff,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
  });
  const mistPuffs = [];
  for (let i = 0; i < 8; i++) {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32 + (i % 3) * 0.1, 10, 8), mistMat);
    puff.position.set((i - 3.5) * 0.28, 0.45 + (i % 2) * 0.65, 0.1);
    mall.add(puff);
    mistPuffs.push(puff);
  }

  // Freestanding OPEN 10:00 AM stanchion plaque (cleanly right of guard & door)
  const plaqueGroup = new THREE.Group();
  plaqueGroup.position.set(2.38, 0, -2.55);
  const base = addWithFx(THREE, plaqueGroup, new THREE.CylinderGeometry(0.28, 0.32, 0.08, 16), matLib.materials.brushedIron, { outlineWidth: 0.006 });
  base.position.y = 0.04;
  const stem = addWithFx(THREE, plaqueGroup, new THREE.CylinderGeometry(0.04, 0.04, 1.12, 12), matLib.materials.polishedBrass, { outlineWidth: 0.004 });
  stem.position.y = 0.58;
  const boardBack = addWithFx(THREE, plaqueGroup, new THREE.BoxGeometry(0.96, 0.62, 0.07), smBlueMat, { outlineWidth: 0.007 });
  boardBack.position.y = 1.48;
  const plaqueTex = makeSignTex(THREE, {
    bg: '#FFFDF6',
    border: '#1759C4',
    title: '10:00 AM',
    sub: 'BUKAS ANG MALL',
    titleColor: '#1759C4',
    subColor: '#C93138',
    w: 512,
    h: 320,
    radius: 20,
  });
  const plaqueFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.84, 0.54),
    new THREE.MeshBasicMaterial({ map: plaqueTex }),
  );
  plaqueFace.position.set(0, 1.48, 0.04);
  plaqueGroup.add(plaqueFace);
  group.add(plaqueGroup);

  // Digital clock post on far left reading 9:45 -> 10:00
  const clockTex945 = makeAnalogClockTex(THREE, 9, 45, '9:45');
  const clockTex1000 = makeAnalogClockTex(THREE, 10, 0, '10:00');
  const clockPost = new THREE.Group();
  clockPost.position.set(-2.55, 0, -2.85);
  const cPole = addWithFx(THREE, clockPost, new THREE.CylinderGeometry(0.06, 0.075, 2.35, 12), matLib.materials.brushedIron, { outlineWidth: 0.005 });
  cPole.position.y = 1.18;
  const cRing = addWithFx(THREE, clockPost, new THREE.CylinderGeometry(0.46, 0.46, 0.14, 24), smBlueMat, { outlineWidth: 0.009 });
  cRing.rotation.x = Math.PI / 2;
  cRing.position.y = 2.52;
  const clockFaceMat = new THREE.MeshBasicMaterial({ map: clockTex945 });
  const cFace = new THREE.Mesh(new THREE.CircleGeometry(0.40, 24), clockFaceMat);
  cFace.position.set(0, 2.52, 0.08);
  clockPost.add(cFace);
  group.add(clockPost);

  // Planters flanking facade
  group.add(makePlanter(THREE, matLib, -4.4, -2.4));
  group.add(makePlanter(THREE, matLib, 4.4, -2.4));

  group.add(mall);

  function update(t, { doorOpen = 0, isTenAM = false, mistStrength = 0 } = {}) {
    leftDoor.position.x = -0.80 - doorOpen * 1.18;
    rightDoor.position.x = 0.80 + doorOpen * 1.18;
    clockFaceMat.map = isTenAM ? clockTex1000 : clockTex945;
    clockFaceMat.needsUpdate = true;

    mistMat.opacity = Math.max(0, Math.min(0.24, mistStrength * 0.6));
    for (let i = 0; i < mistPuffs.length; i++) {
      const life = ((t * 0.65 + i * 0.19) % 1);
      mistPuffs[i].position.set(
        (i - 3.5) * 0.28 + Math.sin(t * 2 + i) * 0.12,
        0.28 + life * 0.58,
        0.2 + life * 2.2,
      );
      mistPuffs[i].scale.setScalar(0.48 + life * 0.85);
    }
  }

  return { group, update, plaquePos: [2.38, 1.48, -2.55], doorCenter: [0, 1.4, -4.1] };
}

// ---------------------------------------------------------------------------
// SET 1: Mall Atrium Pre-Opening (`makulay-day` indoor stack)
// ---------------------------------------------------------------------------
export function createAtriumPreOpenSet(THREE, matLib) {
  const group = new THREE.Group();

  // Gleaming marble checkerboard floor strictly at y = 0
  const floor = new THREE.Mesh(
    new THREE.BoxGeometry(22, 0.06, 22),
    new THREE.MeshStandardMaterial({ map: makeMarbleTileTex(THREE), roughness: 0.22, metalness: 0.06 }),
  );
  floor.position.set(0, -0.03, 0);
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf7f3ea, roughness: 0.72 });
  const accentBlue = new THREE.MeshStandardMaterial({ color: 0x1e5fc4, roughness: 0.48 });

  // Back atrium wall + mezzanine balcony
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(20, 9.5, 0.5), wallMat);
  backWall.position.set(0, 4.75, -8.5);
  group.add(backWall);

  const mezzSlab = addWithFx(THREE, group, new THREE.BoxGeometry(20, 0.35, 3.2), wallMat, { outlineWidth: 0.01 });
  mezzSlab.position.set(0, 4.2, -6.9);
  const mezzRail = new THREE.Mesh(
    new THREE.BoxGeometry(19.6, 0.95, 0.08),
    new THREE.MeshStandardMaterial({ color: 0x9bd2f5, roughness: 0.12, transparent: true, opacity: 0.42 }),
  );
  mezzRail.position.set(0, 4.82, -5.35);
  group.add(mezzRail);
  const railCap = new THREE.Mesh(new THREE.BoxGeometry(19.6, 0.09, 0.14), matLib.materials.brushedIron);
  railCap.position.set(0, 5.32, -5.35);
  group.add(railCap);

  // Overhead skylight glass arches & soft golden morning sunbeam sheets
  for (const az of [-4.0, 0.0, 4.0]) {
    const arch = new THREE.Mesh(new THREE.BoxGeometry(18, 0.28, 0.36), accentBlue);
    arch.position.set(0, 8.6, az);
    group.add(arch);
  }
  const beamMat = new THREE.MeshBasicMaterial({
    color: 0xfff0c4,
    transparent: true,
    opacity: 0.11,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (const bx of [-2.4, 1.8]) {
    const beam = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 10.2), beamMat);
    beam.position.set(bx, 4.2, -2.5);
    beam.rotation.set(0, 0.2, 0.24);
    group.add(beam);
  }

  // Left hero tenant storefront with animated corrugated steel ROLLING SHUTTER
  const storeLeft = new THREE.Group();
  storeLeft.position.set(-4.3, 0, -2.2);
  storeLeft.rotation.y = Math.PI / 2;

  const sWall = addWithFx(THREE, storeLeft, new THREE.BoxGeometry(6.2, 4.3, 2.2), wallMat, { outlineWidth: 0.014 });
  sWall.position.set(0, 2.15, -1.35);

  const sHeader = addWithFx(THREE, storeLeft, new THREE.BoxGeometry(5.6, 0.92, 0.35), new THREE.MeshStandardMaterial({ color: 0xe87b35, roughness: 0.52 }), { outlineWidth: 0.01 });
  sHeader.position.set(0, 3.65, -0.18);
  const sSignTex = makeSignTex(THREE, {
    bg: '#E87B35',
    border: '#FFFDF5',
    title: 'RESTOCKING',
    sub: 'BUKAS 10:00 AM',
    titleColor: '#FFFFFF',
    subColor: '#FFE58A',
    w: 512,
    h: 192,
  });
  const sSign = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.78), new THREE.MeshBasicMaterial({ map: sSignTex }));
  sSign.position.set(0, 3.65, 0.02);
  storeLeft.add(sSign);

  // Bright stocked interior visible once shutter rolls up
  const shopRoom = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 3.0, 1.4),
    new THREE.MeshStandardMaterial({ color: 0xfff5e0, roughness: 0.8, emissive: 0x6b5228, emissiveIntensity: 0.35 }),
  );
  shopRoom.position.set(0, 1.5, -0.82);
  storeLeft.add(shopRoom);
  for (let row = 0; row < 3; row++) {
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 0.4), matLib.materials.weatheredWood);
    shelf.position.set(0, 0.8 + row * 0.75, -0.75);
    storeLeft.add(shelf);
    for (let c = 0; c < 6; c++) {
      const col = [0xd94b4b, 0x3a7ec2, 0xe8b931, 0x4ca864][((row + c) % 4)];
      const item = new THREE.Mesh(
        new THREE.BoxGeometry(0.32, 0.34, 0.26),
        new THREE.MeshStandardMaterial({ color: col, roughness: 0.45 }),
      );
      item.position.set(-1.35 + c * 0.54, 1.0 + row * 0.75, -0.75);
      storeLeft.add(item);
    }
  }

  // Corrugated steel shutter curtain (scales Y from 1.0 -> 0.08 as it rolls up!)
  const shutterTex = makeCanvasTexture(THREE, 256, 256, (ctx) => {
    ctx.fillStyle = '#8F99A8';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 16) {
      ctx.fillStyle = '#6D7787';
      ctx.fillRect(0, y, 256, 5);
      ctx.fillStyle = '#B8C2D1';
      ctx.fillRect(0, y + 5, 256, 4);
    }
  });
  const shutter = new THREE.Mesh(
    new THREE.BoxGeometry(4.4, 3.0, 0.12),
    new THREE.MeshStandardMaterial({ map: shutterTex, roughness: 0.38, metalness: 0.65 }),
  );
  shutter.position.set(0, 1.5, -0.10);
  storeLeft.add(shutter);

  // Shutter roller drum at top
  const drum = addWithFx(THREE, storeLeft, new THREE.CylinderGeometry(0.20, 0.20, 4.6, 16), matLib.materials.brushedIron, { outlineWidth: 0.006 });
  drum.rotation.z = Math.PI / 2;
  drum.position.set(0, 3.05, -0.05);
  group.add(storeLeft);

  // Right-side tenant storefront wall
  const storeRight = new THREE.Mesh(new THREE.BoxGeometry(1.5, 4.3, 14), wallMat);
  storeRight.position.set(5.4, 2.15, -1.5);
  group.add(storeRight);

  // Delivery pallet & caution cone on right aisle
  const pallet = addWithFx(THREE, group, new THREE.BoxGeometry(1.4, 0.16, 1.2), matLib.materials.weatheredWood, { outlineWidth: 0.006 });
  pallet.position.set(3.2, 0.08, -3.5);
  const crateMat = new THREE.MeshStandardMaterial({ color: 0xc2986a, roughness: 0.86 });
  const c1 = addWithFx(THREE, group, new THREE.BoxGeometry(0.7, 0.56, 0.68), crateMat, { outlineWidth: 0.006 });
  c1.position.set(2.98, 0.44, -3.5);
  const c2 = addWithFx(THREE, group, new THREE.BoxGeometry(0.62, 0.46, 0.58), crateMat, { outlineWidth: 0.006 });
  c2.position.set(3.52, 0.39, -3.4);

  const cone = addWithFx(
    THREE,
    group,
    new THREE.ConeGeometry(0.20, 0.56, 12),
    new THREE.MeshStandardMaterial({ color: 0xf4c422, roughness: 0.42 }),
    { outlineWidth: 0.005 },
  );
  cone.position.set(-2.2, 0.28, 1.6);

  // Planters down the center-back aisle
  group.add(makePlanter(THREE, matLib, -2.5, -5.8));
  group.add(makePlanter(THREE, matLib, 2.5, -5.8));

  // Sparkle glints along freshly swept marble tiles
  const sparkles = [];
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.85 });
  for (let i = 0; i < 6; i++) {
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), sparkleMat);
    sp.position.set(-1.3 + i * 0.48, 0.08, 0.55 + (i % 2) * 0.45);
    group.add(sp);
    sparkles.push(sp);
  }

  function update(t, { shutterOpen = 0, showSparkles = 0 } = {}) {
    const scaleY = Math.max(0.06, 1.0 - shutterOpen * 0.94);
    shutter.scale.y = scaleY;
    shutter.position.y = 3.0 - (3.0 * scaleY) * 0.5;
    for (let i = 0; i < sparkles.length; i++) {
      const pulse = Math.max(0, Math.sin(t * 5.2 + i * 1.15));
      sparkles[i].scale.setScalar(showSparkles * pulse * 1.25);
      sparkles[i].rotation.y = t * 2.5 + i;
    }
  }

  return { group, update, shutterAnchor: [-3.9, 1.8, -2.2] };
}

// ---------------------------------------------------------------------------
// SET 2: HVAC Chiller Room & Empty 7:30 AM Atrium (`malambot-night` -> warm shift)
// ---------------------------------------------------------------------------
export function createChillerAndEscalatorSet(THREE, matLib) {
  const group = new THREE.Group();

  // Floor split: left dark brushed-steel mechanical deck, right cool marble atrium
  const mechFloor = new THREE.Mesh(
    new THREE.BoxGeometry(11, 0.06, 18),
    new THREE.MeshStandardMaterial({ color: 0x2c3648, roughness: 0.55, metalness: 0.35 }),
  );
  mechFloor.position.set(-5.0, -0.03, 0);
  mechFloor.receiveShadow = true;
  group.add(mechFloor);

  const atriumFloor = new THREE.Mesh(
    new THREE.BoxGeometry(13, 0.06, 18),
    new THREE.MeshStandardMaterial({ map: makeMarbleTileTex(THREE), color: 0xdce6f2, roughness: 0.25 }),
  );
  atriumFloor.position.set(6.5, -0.03, 0);
  atriumFloor.receiveShadow = true;
  group.add(atriumFloor);

  // Back continuous wall connecting chiller room -> open empty atrium
  const backWall = new THREE.Mesh(
    new THREE.BoxGeometry(24, 9.0, 0.4),
    new THREE.MeshStandardMaterial({ color: 0x29334d, roughness: 0.78 }),
  );
  backWall.position.set(0.8, 4.5, -5.2);
  group.add(backWall);

  // Left HVAC Chiller Tank & vibrating frost-blue manifold pipes
  const chillerGroup = new THREE.Group();
  chillerGroup.position.set(-4.35, 0, -2.2);

  const tankMat = new THREE.MeshStandardMaterial({ color: 0x2d89b8, roughness: 0.35, metalness: 0.45 });
  const tank = addWithFx(THREE, chillerGroup, new THREE.CylinderGeometry(1.05, 1.05, 3.2, 24), tankMat, { outlineWidth: 0.014 });
  tank.position.set(0, 1.65, 0);

  const tankCap = addWithFx(THREE, chillerGroup, new THREE.SphereGeometry(1.05, 22, 12, 0, Math.PI * 2, 0, Math.PI * 0.5), tankMat, { outlineWidth: 0.012 });
  tankCap.position.set(0, 3.22, 0);

  // Curved manifold pipes feeding overhead (clears thermometer completely!)
  const pipeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.4, 3.3, 0.2),
    new THREE.Vector3(1.8, 4.35, 0.0),
    new THREE.Vector3(4.2, 4.55, -0.4),
    new THREE.Vector3(6.6, 4.35, -0.6),
  ]);
  const pipeMat = new THREE.MeshStandardMaterial({ color: 0x62b8e8, roughness: 0.28, metalness: 0.58 });
  addWithFx(THREE, chillerGroup, new THREE.TubeGeometry(pipeCurve, 26, 0.22, 12, false), pipeMat, { outlineWidth: 0.010 });

  // Brass valve stem + wheel mounted cleanly outside tank wall
  const valveStem = addWithFx(THREE, chillerGroup, new THREE.CylinderGeometry(0.05, 0.05, 0.28, 10), matLib.materials.brushedIron, { outlineWidth: 0.004 });
  valveStem.rotation.x = Math.PI / 2;
  valveStem.position.set(0.0, 1.75, 1.10);
  const valve = addWithFx(THREE, chillerGroup, new THREE.TorusGeometry(0.28, 0.045, 8, 18), matLib.materials.polishedBrass, { outlineWidth: 0.005 });
  valve.position.set(0.0, 1.75, 1.24);
  const valveSpoke = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.04, 0.04), matLib.materials.polishedBrass);
  valveSpoke.position.set(0.0, 1.75, 1.24);
  chillerGroup.add(valveSpoke);
  group.add(chillerGroup);

  // Giant analog electric POWER METER mounted visibly on back wall [-2.2, 2.25, -4.7]
  const meterGroup = new THREE.Group();
  meterGroup.position.set(-2.3, 2.25, -4.75);
  const mBox = addWithFx(THREE, meterGroup, new THREE.BoxGeometry(2.5, 2.7, 0.35), matLib.materials.brushedIron, { outlineWidth: 0.014 });
  mBox.position.y = 0;

  const dial = new THREE.Mesh(
    new THREE.CircleGeometry(1.06, 32),
    new THREE.MeshBasicMaterial({ map: makePowerMeterFaceTex(THREE) }),
  );
  dial.position.z = 0.20;
  meterGroup.add(dial);

  const needlePivot = new THREE.Group();
  needlePivot.position.z = 0.24;
  const needle = new THREE.Mesh(
    new THREE.BoxGeometry(0.08, 0.88, 0.04),
    new THREE.MeshBasicMaterial({ color: 0xc93138 }),
  );
  needle.position.y = 0.36;
  needlePivot.add(needle);
  meterGroup.add(needlePivot);
  const capPin = new THREE.Mesh(new THREE.CircleGeometry(0.11, 14), matLib.materials.brushedIron);
  capPin.position.z = 0.26;
  meterGroup.add(capPin);

  // Spinning kilowatt disk indicator
  const disk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.56, 0.56, 0.05, 18),
    new THREE.MeshStandardMaterial({ color: 0xd9e0eb, roughness: 0.35, metalness: 0.72 }),
  );
  disk.position.set(0, -1.06, 0.20);
  const diskStripe = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.06, 0.58), new THREE.MeshBasicMaterial({ color: 0xc93138 }));
  disk.add(diskStripe);
  meterGroup.add(disk);
  group.add(meterGroup);

  // Frost-blue translucent AC air ribbons surging out from chiller pipes
  const ribbons = [];
  const ribbonMat = new THREE.MeshBasicMaterial({
    color: 0x7fd6ff,
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 6; i++) {
    const rib = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.14, 0.36), ribbonMat);
    rib.position.set(-1.0 + i * 1.4, 3.2 - (i % 2) * 0.45, -1.6 + (i % 3) * 0.55);
    group.add(rib);
    ribbons.push(rib);
  }

  // Right Zone: Empty 7:30 AM Atrium Escalator
  const escGroup = new THREE.Group();
  escGroup.position.set(4.1, 0, -1.8);
  escGroup.rotation.y = -0.35;

  const escBaseMat = new THREE.MeshStandardMaterial({ color: 0x526074, roughness: 0.38, metalness: 0.62 });
  const escGlassMat = new THREE.MeshStandardMaterial({ color: 0x99d9ff, roughness: 0.10, transparent: true, opacity: 0.34, depthWrite: false });
  const stepMat = new THREE.MeshStandardMaterial({ color: 0x9aa6b8, roughness: 0.32, metalness: 0.75 });

  // Diagonal trusses & glass balustrades
  for (const sx of [-0.66, 0.66]) {
    const truss = addWithFx(THREE, escGroup, new THREE.BoxGeometry(0.14, 0.52, 5.4), escBaseMat, { outlineWidth: 0.008 });
    truss.position.set(sx, 1.42, -0.3);
    truss.rotation.x = 0.56;
    const glass = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.85, 5.3), escGlassMat);
    glass.position.set(sx, 2.02, -0.3);
    glass.rotation.x = 0.56;
    escGroup.add(glass);
    const rail = addWithFx(THREE, escGroup, new THREE.BoxGeometry(0.12, 0.09, 5.4), new THREE.MeshStandardMaterial({ color: 0x161820, roughness: 0.38 }), { outlineWidth: 0.005 });
    rail.position.set(sx, 2.46, -0.3);
    rail.rotation.x = 0.56;
  }

  const escSteps = [];
  for (let i = 0; i < 12; i++) {
    const st = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.14, 0.38), stepMat);
    escGroup.add(st);
    escSteps.push(st);
  }
  group.add(escGroup);

  // Wall clock 7:30 AM cleanly above & right of escalator handrail
  const clock730 = new THREE.Mesh(
    new THREE.CircleGeometry(0.72, 28),
    new THREE.MeshBasicMaterial({ map: makeAnalogClockTex(THREE, 7, 30, '7:30') }),
  );
  clock730.position.set(4.95, 4.78, -4.85);
  group.add(clock730);

  // Oversized Indoor Temperature Thermometer Gauge (right wall)
  const thermo = new THREE.Group();
  thermo.position.set(2.3, 2.75, -4.78);
  addWithFx(THREE, thermo, new THREE.BoxGeometry(0.76, 2.4, 0.20), matLib.materials.matteStucco, { outlineWidth: 0.01 });
  const barBg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 1.85, 0.04), new THREE.MeshBasicMaterial({ color: 0x262c3b }));
  barBg.position.set(0, 0.08, 0.12);
  thermo.add(barBg);
  const thermoFillMat = new THREE.MeshBasicMaterial({ color: 0xff5a36 });
  const thermoFill = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.6, 0.05), thermoFillMat);
  thermoFill.position.set(0, 0.08, 0.14);
  thermo.add(thermoFill);
  const bulb = new THREE.Mesh(new THREE.CircleGeometry(0.24, 18), thermoFillMat);
  bulb.position.set(0, -0.82, 0.15);
  thermo.add(bulb);
  group.add(thermo);

  // Warm midday skylight glow sheet (activates at 54.12s!)
  const sunBeamMat = new THREE.MeshBasicMaterial({
    color: 0xffdc80,
    transparent: true,
    opacity: 0.0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });
  const sunBeam = new THREE.Mesh(new THREE.PlaneGeometry(6.5, 11.0), sunBeamMat);
  sunBeam.position.set(3.2, 4.2, -1.6);
  sunBeam.rotation.set(0.18, -0.25, 0.14);
  group.add(sunBeam);

  function update(t, { meterLoad = 0.2, shudder = 0, frostActive = 0.4, coolProgress = 0 } = {}) {
    // Needle sweeps from left (green) -> right (red)
    const angle = 2.0 - meterLoad * 3.8 + Math.sin(t * 28) * 0.04 * shudder;
    needlePivot.rotation.z = angle;
    disk.rotation.y = t * (2.0 + meterLoad * 14.0);

    chillerGroup.position.x = -4.35 + Math.sin(t * 42) * 0.03 * shudder;

    ribbonMat.opacity = frostActive * 0.52;
    for (let i = 0; i < ribbons.length; i++) {
      const flow = ((t * 1.6 + i * 0.31) % 1);
      ribbons[i].position.x = -1.6 + flow * 7.6;
      ribbons[i].position.y = 3.15 - flow * 1.1 + Math.sin(t * 4 + i) * 0.16;
    }

    // Continuous upward empty escalator steps
    for (let i = 0; i < escSteps.length; i++) {
      const u = ((t * 0.35 + i / escSteps.length) % 1);
      escSteps[i].position.set(0, 0.22 + u * 2.75, 2.0 - u * 4.55);
    }

    // Temperature gauge cools from orange-red to crisp emerald green at 54.12s!
    const hFill = 1.0 - coolProgress * 0.58;
    thermoFill.scale.y = hFill;
    thermoFill.position.y = -0.78 + hFill * 0.85;
    thermoFillMat.color.setHex(coolProgress > 0.45 ? 0x2fd674 : 0xff6236);
    sunBeamMat.opacity = coolProgress * 0.22;
  }

  return {
    group,
    update,
    meterAnchor: [-2.3, 2.25, -4.6],
    chillerAnchor: [-4.0, 1.8, -2.0],
    escalatorAnchor: [4.1, 1.5, -1.8],
    thermoAnchor: [2.3, 2.75, -4.7],
  };
}

// ---------------------------------------------------------------------------
// SET 3: Morning Avenue / EDSA Rush -> Holiday 11 AM Shift
// ---------------------------------------------------------------------------
function makeJeepney(THREE, bodyCol, stripeCol) {
  const g = new THREE.Group();
  const body = addWithFx(THREE, g, new THREE.BoxGeometry(3.5, 1.45, 1.62), new THREE.MeshStandardMaterial({ color: bodyCol, roughness: 0.38 }), { outlineWidth: 0.014 });
  body.position.y = 1.02;
  const stripe = new THREE.Mesh(new THREE.BoxGeometry(3.54, 0.26, 1.66), new THREE.MeshStandardMaterial({ color: stripeCol, roughness: 0.35 }));
  stripe.position.y = 0.82;
  g.add(stripe);
  const roof = addWithFx(THREE, g, new THREE.BoxGeometry(3.2, 0.16, 1.48), new THREE.MeshStandardMaterial({ color: 0xf4f6fa, roughness: 0.42 }), { outlineWidth: 0.01 });
  roof.position.y = 1.82;
  const hood = addWithFx(THREE, g, new THREE.BoxGeometry(0.92, 0.82, 1.42), new THREE.MeshStandardMaterial({ color: 0xd9e0ec, roughness: 0.28, metalness: 0.65 }), { outlineWidth: 0.01 });
  hood.position.set(1.85, 0.72, 0);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a22, roughness: 0.9 });
  for (const wx of [-1.05, 1.15]) {
    for (const wz of [-0.76, 0.76]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.22, 12), tireMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.32, wz);
      g.add(w);
    }
  }
  return g;
}

function makeCityBus(THREE, color) {
  const g = new THREE.Group();
  const body = addWithFx(THREE, g, new THREE.BoxGeometry(5.6, 2.35, 2.02), new THREE.MeshStandardMaterial({ color, roughness: 0.42 }), { outlineWidth: 0.016 });
  body.position.y = 1.52;
  const win = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.78, 2.06), new THREE.MeshStandardMaterial({ color: 0x263858, roughness: 0.15, metalness: 0.35 }));
  win.position.y = 1.88;
  g.add(win);
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x181a22, roughness: 0.9 });
  for (const wx of [-1.8, 1.8]) {
    for (const wz of [-0.94, 0.94]) {
      const w = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.26, 12), tireMat);
      w.rotation.x = Math.PI / 2;
      w.position.set(wx, 0.38, wz);
      g.add(w);
    }
  }
  return g;
}

function makeStarParol(THREE, colorHex) {
  const g = new THREE.Group();
  const starMat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.25,
    roughness: 0.32,
  });
  const s1 = addWithFx(THREE, g, new THREE.OctahedronGeometry(0.46, 0), starMat, { outlineWidth: 0.008 });
  s1.scale.set(1.0, 1.0, 0.32);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.56, 0.045, 8, 24), new THREE.MeshBasicMaterial({ color: 0xffe26a }));
  g.add(ring);
  return { group: g, starMat };
}

export function createEdsaRushSet(THREE, matLib) {
  const group = new THREE.Group();

  // Wide asphalt highway
  const road = new THREE.Mesh(
    new THREE.BoxGeometry(56, 0.06, 9.6),
    new THREE.MeshStandardMaterial({ color: 0x2d3240, roughness: 0.72 }),
  );
  road.position.set(0, -0.03, -0.2);
  road.receiveShadow = true;
  group.add(road);

  // Double yellow lane lines
  const yellowMat = new THREE.MeshBasicMaterial({ color: 0xf2c23b });
  for (const lz of [-0.35, -0.05]) {
    const line = new THREE.Mesh(new THREE.PlaneGeometry(56, 0.12), yellowMat);
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.01, lz);
    group.add(line);
  }

  // Raised sidewalks on North (z = -6.2) and South (z = +5.2)
  const curbMat = new THREE.MeshStandardMaterial({ color: 0xc2bcb0, roughness: 0.85 });
  for (const sz of [-6.2, 5.2]) {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(56, 0.10, 3.6), curbMat);
    sw.position.set(0, -0.03, sz);
    sw.receiveShadow = true;
    group.add(sw);
  }

  // Distant MRT/flyover deck & concrete pillars
  const flyover = addWithFx(THREE, group, new THREE.BoxGeometry(56, 0.9, 3.8), new THREE.MeshStandardMaterial({ color: 0x8e95a3, roughness: 0.84 }), { outlineWidth: 0.016 });
  flyover.position.set(0, 6.2, -9.2);
  for (const px of [-14, -5, 4, 13]) {
    const pillar = addWithFx(THREE, group, new THREE.BoxGeometry(1.15, 6.2, 1.15), new THREE.MeshStandardMaterial({ color: 0x7a8190, roughness: 0.88 }), { outlineWidth: 0.014 });
    pillar.position.set(px, 3.1, -9.2);
  }

  // Background skyline towers
  const bSpecs = [
    [-11, 11.5, 4.5, 0x7d9ac4],
    [-4.5, 14.5, 5.2, 0x6280ab],
    [2.5, 12.2, 4.8, 0x9aa4b8],
    [9.8, 15.0, 5.4, 0x5c7aa6],
  ];
  for (const [bx, bh, bw, col] of bSpecs) {
    const b = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 4.0), new THREE.MeshStandardMaterial({ color: col, roughness: 0.72 }));
    b.position.set(bx, bh * 0.5, -14.8);
    group.add(b);
  }

  // Stoplight gantry overhead
  const pole = addWithFx(THREE, group, new THREE.CylinderGeometry(0.14, 0.16, 5.8, 12), matLib.materials.brushedIron, { outlineWidth: 0.008 });
  pole.position.set(4.5, 2.9, -4.6);
  const arm = addWithFx(THREE, group, new THREE.BoxGeometry(8.5, 0.18, 0.18), matLib.materials.brushedIron, { outlineWidth: 0.008 });
  arm.position.set(0.4, 5.45, -4.6);
  const lightBox = addWithFx(THREE, group, new THREE.BoxGeometry(0.68, 1.55, 0.36), new THREE.MeshStandardMaterial({ color: 0x1a1e28, roughness: 0.45 }), { outlineWidth: 0.008 });
  lightBox.position.set(-2.2, 4.95, -4.4);
  const redMat = new THREE.MeshBasicMaterial({ color: 0xff3b30 });
  const greenMat = new THREE.MeshBasicMaterial({ color: 0x204028 });
  const rLamp = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), redMat);
  rLamp.position.set(-2.2, 5.34, -4.2);
  const gLamp = new THREE.Mesh(new THREE.CircleGeometry(0.22, 16), greenMat);
  gLamp.position.set(-2.2, 4.56, -4.2);
  group.add(rLamp, gLamp);

  // Holiday Star Parol Lanterns strung overhead (brighten warmly at 73.96s!)
  const parols = [];
  for (const [px, py, pz, col] of [
    [-2.4, 4.4, 2.2, 0xf5c422],
    [0.2, 4.6, 2.3, 0xe84848],
    [2.25, 3.05, 3.45, 0xf5c422],
  ]) {
    const p = makeStarParol(THREE, col);
    p.group.position.set(px, py, pz);
    group.add(p.group);
    parols.push(p);
  }

  // Stylized rush-hour vehicles on 2 lanes
  const vehicles = [
    { mesh: makeCityBus(THREE, 0xe68b2e), laneZ: -2.2, baseX: -1.8, speed: 9.5 },
    { mesh: makeJeepney(THREE, 0x2a78d4, 0xf5c422), laneZ: -2.2, baseX: -7.8, speed: 9.5 },
    { mesh: makeJeepney(THREE, 0xc93138, 0xf8d04a), laneZ: 1.0, baseX: 1.2, speed: 10.5 },
    { mesh: makeCityBus(THREE, 0x2f8a5c), laneZ: 1.0, baseX: -4.6, speed: 10.5 },
  ];
  for (const v of vehicles) {
    v.mesh.position.set(v.baseX, 0, v.laneZ);
    group.add(v.mesh);
  }

  // Freestanding hinged FLIP-SIGN BOARD on South sidewalk (`10:00 AM` -> `11:00 AM`)
  const flipGroup = new THREE.Group();
  flipGroup.position.set(2.35, 0, 3.65);
  const fBase = addWithFx(THREE, flipGroup, new THREE.CylinderGeometry(0.32, 0.36, 0.09, 16), matLib.materials.brushedIron, { outlineWidth: 0.006 });
  fBase.position.y = 0.045;
  // Post terminates cleanly beneath the bottom edge of the hinged panel!
  const fPost = addWithFx(THREE, flipGroup, new THREE.CylinderGeometry(0.048, 0.048, 1.12, 12), matLib.materials.polishedBrass, { outlineWidth: 0.005 });
  fPost.position.y = 0.62;

  const flipPivot = new THREE.Group();
  flipPivot.position.set(0, 1.56, 0);
  const panel = addWithFx(THREE, flipPivot, new THREE.BoxGeometry(1.18, 0.74, 0.08), new THREE.MeshStandardMaterial({ color: 0x1759c4, roughness: 0.42 }), { outlineWidth: 0.008 });
  panel.position.set(0, 0, 0);

  const tex10 = makeSignTex(THREE, {
    bg: '#FFFDF5', border: '#1759C4', title: '10:00 AM', sub: 'REGULAR OPEN',
    titleColor: '#1759C4', subColor: '#243145', w: 512, h: 320,
  });
  const tex11 = makeSignTex(THREE, {
    bg: '#FFF7E0', border: '#C93138', title: '11:00 AM', sub: 'HOLIDAY / MMDA',
    titleColor: '#C93138', subColor: '#1759C4', w: 512, h: 320,
  });
  const frontFace = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.64), new THREE.MeshBasicMaterial({ map: tex10 }));
  frontFace.position.z = 0.045;
  const backFace = new THREE.Mesh(new THREE.PlaneGeometry(1.08, 0.64), new THREE.MeshBasicMaterial({ map: tex11 }));
  backFace.position.z = -0.045;
  backFace.rotation.y = Math.PI;
  flipPivot.add(frontFace, backFace);
  flipGroup.add(flipPivot);
  group.add(flipGroup);

  function update(t, { trafficClear = 0, greenLight = false, parolGlow = 0, signFlip = 0 } = {}) {
    redMat.color.setHex(greenLight ? 0x4a1919 : 0xff3b30);
    greenMat.color.setHex(greenLight ? 0x2fd674 : 0x193822);

    for (const v of vehicles) {
      // Idling bump during rush hour, smoothly clears off right when trafficClear -> 1
      const idleJitter = Math.sin(t * 20 + v.laneZ) * 0.015 * (1 - trafficClear);
      v.mesh.position.x = v.baseX + trafficClear * trafficClear * 24.0;
      v.mesh.position.y = idleJitter;
    }

    for (let i = 0; i < parols.length; i++) {
      parols[i].starMat.emissiveIntensity = 0.15 + parolGlow * (1.15 + Math.sin(t * 4.5 + i) * 0.25);
      parols[i].group.rotation.z = Math.sin(t * 1.4 + i) * 0.05;
    }

    flipPivot.rotation.y = signFlip * Math.PI;
  }

  return { group, update, signAnchor: [2.35, 1.56, 3.65] };
}
