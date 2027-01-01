import { addWithFx, mulberry32 } from '../../../../skills/storybook-toon-stickman/lib/index.js';

function makeCanvasTex(THREE, w, h, drawFn, repeat = null) {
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

export function hideCentralVillageLandmarks(env) {
  if (!env || !env.group) return;
  for (const child of env.group.children) {
    if (child.isMesh && child.geometry && child.geometry.type === 'PlaneGeometry') {
      child.position.y -= 0.65;
      continue;
    }
    if (child.name === 'sky' || child.name === 'terrain' || child.name === 'ground') {
      if (child.name === 'terrain' || child.name === 'ground') child.position.y -= 0.65;
      continue;
    }
    if (child.isMesh && child.geometry && child.geometry.type === 'SphereGeometry' && child.scale.x > 20) continue;
    const pos = child.position;
    const distSq = pos.x * pos.x + pos.z * pos.z;
    if (distSq < 130) {
      child.visible = false;
    }
  }
}

/**
 * High-res front artwork texture for Maggi Magic Sarap & Ajinomoto Umami Seasoning
 * compositing the ACTUAL official brand logos with clean foil blending.
 */
function makeSachetFrontTex(THREE, kind, logoImg) {
  return makeCanvasTex(THREE, 512, 680, (ctx, w, h) => {
    if (kind === 'magic') {
      // Iconic Maggi Magic Sarap yellow sachet
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#FFE41A');
      grad.addColorStop(0.55, '#FFD000');
      grad.addColorStop(1, '#F5A800');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      // Crimp bands top & bottom
      ctx.fillStyle = '#E09600';
      ctx.fillRect(0, 0, w, 34);
      ctx.fillRect(0, h - 34, w, 34);

      // Subtle warm sunburst behind logo
      ctx.save();
      ctx.translate(w / 2, h * 0.36);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
      for (let i = 0; i < 12; i++) {
        ctx.rotate((Math.PI * 2) / 12);
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(-22, -260);
        ctx.lineTo(22, -260);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();

      // Official Maggi Logo — clipped inside clean rounded oval so PNG card drop-shadow never shows!
      if (logoImg) {
        const maxW = w * 0.72;
        const aspect = logoImg.naturalHeight / Math.max(1, logoImg.naturalWidth);
        const lw = maxW;
        const lh = lw * aspect;
        const lx = (w - lw) / 2;
        const ly = 54;
        ctx.save();
        ctx.beginPath();
        ctx.ellipse(w / 2, ly + lh * 0.50, lw * 0.43, lh * 0.41, 0, 0, Math.PI * 2);
        ctx.clip();
        ctx.drawImage(logoImg, lx, ly, lw, lh);
        ctx.restore();
      } else {
        ctx.fillStyle = '#E11D25';
        ctx.beginPath();
        ctx.ellipse(w / 2, 145, 160, 74, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#FFDE00';
        ctx.font = '900 76px "Montserrat", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('Maggi', w / 2, 148);
      }

      // Red arched ribbon for MAGIC SARAP
      ctx.fillStyle = '#D91E28';
      ctx.beginPath();
      ctx.roundRect(36, 290, w - 72, 138, 28);
      ctx.fill();
      ctx.strokeStyle = '#FFFFFF';
      ctx.lineWidth = 8;
      ctx.stroke();

      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 66px "Montserrat", "Segoe UI", sans-serif';
      ctx.fillStyle = '#FFE838';
      ctx.fillText('MAGIC', w / 2, 336);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillText('SARAP', w / 2, 396);

      // Green banner: ALL-IN-ONE SEASONING
      ctx.fillStyle = '#1E8B45';
      ctx.beginPath();
      ctx.roundRect(62, 448, w - 124, 56, 16);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.font = '900 28px "Montserrat", "Segoe UI", sans-serif';
      ctx.fillText('ALL-IN-ONE SEASONING', w / 2, 477);

      // Ingredient medallions at bottom
      const badges = [
        { x: 112, col: '#FFF7E0', txt: 'GARLIC' },
        { x: 208, col: '#D8B4E2', txt: 'ONION' },
        { x: 304, col: '#5C5852', txt: 'PEPPER' },
        { x: 400, col: '#E8F6FF', txt: 'SALT' },
      ];
      for (const b of badges) {
        ctx.fillStyle = b.col;
        ctx.beginPath();
        ctx.arc(b.x, 568, 36, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#12131A';
        ctx.lineWidth = 5;
        ctx.stroke();
        ctx.fillStyle = b.col === '#5C5852' ? '#FFFFFF' : '#12131A';
        ctx.font = '900 13px "Montserrat", "Segoe UI", sans-serif';
        ctx.fillText(b.txt, b.x, 570);
      }
    } else {
      // Iconic Ajinomoto white & red Umami Seasoning packet
      const grad = ctx.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, '#FFFFFF');
      grad.addColorStop(0.75, '#F6F7FA');
      grad.addColorStop(1, '#E6E9F0');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#E31E24';
      ctx.fillRect(0, 0, w, 44);
      ctx.fillRect(0, h - 54, w, 54);

      ctx.fillStyle = 'rgba(227, 30, 36, 0.14)';
      ctx.fillRect(16, 44, 14, h - 98);
      ctx.fillRect(w - 30, 44, 14, h - 98);

      if (logoImg) {
        const maxW = w * 0.74;
        const aspect = logoImg.naturalHeight / Math.max(1, logoImg.naturalWidth);
        const lw = maxW;
        const lh = Math.min(260, lw * aspect);
        const drawW = lh / aspect;
        ctx.drawImage(logoImg, (w - drawW) / 2, 74, drawW, lh);
      } else {
        ctx.fillStyle = '#E31E24';
        ctx.font = '900 66px "Montserrat", "Segoe UI", sans-serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('AJINOMOTO', w / 2, 195);
      }

      ctx.fillStyle = '#E31E24';
      ctx.beginPath();
      ctx.roundRect(48, 370, w - 96, 84, 20);
      ctx.fill();
      ctx.fillStyle = '#FFFFFF';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.font = '900 42px "Montserrat", "Segoe UI", sans-serif';
      ctx.fillText('UMAMI', w / 2, 398);
      ctx.font = '800 24px "Montserrat", "Segoe UI", sans-serif';
      ctx.fillText('SEASONING', w / 2, 434);

      ctx.fillStyle = '#FFF0F0';
      ctx.beginPath();
      ctx.roundRect(104, 480, w - 208, 104, 22);
      ctx.fill();
      ctx.strokeStyle = '#E31E24';
      ctx.lineWidth = 6;
      ctx.stroke();

      ctx.fillStyle = '#E31E24';
      ctx.font = '900 38px "Montserrat", "Segoe UI", sans-serif';
      ctx.fillText('PURE MSG', w / 2, 520);
      ctx.fillStyle = '#3A3E4A';
      ctx.font = '700 20px "Montserrat", "Segoe UI", sans-serif';
      ctx.fillText('MONOSODIUM GLUTAMATE', w / 2, 558);

      ctx.fillStyle = '#FFFFFF';
      ctx.font = '800 22px "Montserrat", "Segoe UI", sans-serif';
      ctx.fillText('EAT WELL, LIVE WELL.', w / 2, h - 27);
    }
  });
}

export function createSeasoningSachet(THREE, { kind, logoImg, scale = 1 }) {
  const g = new THREE.Group();
  const frontTex = makeSachetFrontTex(THREE, kind, logoImg);
  const baseColor = kind === 'magic' ? 0xffd000 : 0xf8f9fb;
  const crimpColor = kind === 'magic' ? 0xe09600 : 0xe31e24;

  const sideMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.32,
    metalness: 0.12,
  });
  const frontMat = new THREE.MeshStandardMaterial({
    map: frontTex,
    roughness: 0.28,
    metalness: 0.08,
  });
  const crimpMat = new THREE.MeshStandardMaterial({
    color: crimpColor,
    roughness: 0.36,
    metalness: 0.22,
  });

  const w = 0.34;
  const h = 0.44;
  const d = 0.075;
  const body = addWithFx(
    THREE,
    g,
    new THREE.BoxGeometry(w, h, d),
    [sideMat, sideMat, sideMat, sideMat, frontMat, frontMat],
    { outlineWidth: 0.009 },
  );
  body.position.y = h / 2 + 0.025;

  const topSeal = addWithFx(
    THREE,
    g,
    new THREE.BoxGeometry(w + 0.012, 0.032, 0.016),
    crimpMat,
    { outlineWidth: 0.005 },
  );
  topSeal.position.y = h + 0.038;

  const botSeal = addWithFx(
    THREE,
    g,
    new THREE.BoxGeometry(w + 0.012, 0.032, 0.016),
    crimpMat,
    { outlineWidth: 0.005 },
  );
  botSeal.position.y = 0.016;

  g.scale.setScalar(scale);
  return g;
}

function makeTileFloorTex(THREE) {
  return makeCanvasTex(
    THREE,
    512,
    512,
    (ctx) => {
      const step = 128;
      for (let y = 0; y < 4; y++) {
        for (let x = 0; x < 4; x++) {
          ctx.fillStyle = (x + y) % 2 === 0 ? '#F4E8D4' : '#DFC29E';
          ctx.fillRect(x * step, y * step, step, step);
          ctx.strokeStyle = 'rgba(130, 96, 66, 0.28)';
          ctx.lineWidth = 4;
          ctx.strokeRect(x * step, y * step, step, step);
        }
      }
    },
    [6, 5],
  );
}

function makeBacksplashTex(THREE) {
  return makeCanvasTex(
    THREE,
    512,
    256,
    (ctx) => {
      const cols = 8;
      const rows = 4;
      const cw = 512 / cols;
      const rh = 256 / rows;
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          ctx.fillStyle = (r + c) % 2 === 0 ? '#FFFBF0' : '#F3E5CE';
          ctx.fillRect(c * cw, r * rh, cw, rh);
          ctx.strokeStyle = 'rgba(148, 124, 96, 0.35)';
          ctx.lineWidth = 3;
          ctx.strokeRect(c * cw, r * rh, cw, rh);
        }
      }
    },
    [4, 1],
  );
}

function makeAsinLabelTex(THREE) {
  return makeCanvasTex(THREE, 256, 128, (ctx) => {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, 256, 128);
    ctx.strokeStyle = '#2B6CB0';
    ctx.lineWidth = 10;
    ctx.strokeRect(8, 8, 240, 112);
    ctx.fillStyle = '#1E4E8C';
    ctx.font = '900 58px "Montserrat", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('ASIN', 128, 66);
  });
}

function makeClockFaceTex(THREE) {
  return makeCanvasTex(THREE, 512, 512, (ctx) => {
    ctx.fillStyle = '#FFFDF5';
    ctx.beginPath();
    ctx.arc(256, 256, 240, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#12131A';
    ctx.lineWidth = 16;
    ctx.stroke();

    ctx.fillStyle = 'rgba(227, 48, 48, 0.22)';
    ctx.beginPath();
    ctx.moveTo(256, 256);
    ctx.arc(256, 256, 200, -Math.PI / 2 - Math.PI / 3, -Math.PI / 2);
    ctx.closePath();
    ctx.fill();

    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2 - Math.PI / 2;
      const major = i % 3 === 0;
      ctx.strokeStyle = '#12131A';
      ctx.lineWidth = major ? 12 : 6;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * (major ? 165 : 185), 256 + Math.sin(a) * (major ? 165 : 185));
      ctx.lineTo(256 + Math.cos(a) * 214, 256 + Math.sin(a) * 214);
      ctx.stroke();
    }
    ctx.fillStyle = '#12131A';
    ctx.font = '900 44px "Montserrat", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('12', 256, 108);
    ctx.fillText('3', 402, 258);
    ctx.fillText('6', 256, 408);
    ctx.fillText('9', 110, 258);
  });
}

function makeKnobDialTex(THREE) {
  return makeCanvasTex(THREE, 512, 512, (ctx) => {
    ctx.fillStyle = '#1E2233';
    ctx.beginPath();
    ctx.arc(256, 256, 246, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FF5C5C';
    ctx.lineWidth = 10;
    ctx.stroke();

    for (let i = 0; i <= 10; i++) {
      const a = Math.PI * 0.75 + (i / 10) * Math.PI * 1.5;
      ctx.strokeStyle = i >= 7 ? '#FFD152' : '#FFFFFF';
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * 182, 256 + Math.sin(a) * 182);
      ctx.lineTo(256 + Math.cos(a) * 218, 256 + Math.sin(a) * 218);
      ctx.stroke();
    }
    ctx.fillStyle = '#FFE484';
    ctx.font = '900 40px "Montserrat", "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('UMAMI VOL', 256, 434);
  });
}

/**
 * 3D Musical Eighth-Note (♪) prop for Magic Sarap Spice Band.
 */
function createMusicNote3D(THREE, colorHex = 0xffe44d) {
  const g = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const head = addWithFx(THREE, g, new THREE.SphereGeometry(0.085, 12, 10), mat, { outlineWidth: 0.006 });
  head.scale.set(1.25, 0.9, 0.7);
  head.rotation.z = 0.35;

  const stem = addWithFx(THREE, g, new THREE.CylinderGeometry(0.018, 0.018, 0.34, 8), mat, { outlineWidth: 0.004 });
  stem.position.set(0.08, 0.16, 0);

  const flag = addWithFx(THREE, g, new THREE.BoxGeometry(0.14, 0.065, 0.03), mat, { outlineWidth: 0.004 });
  flag.position.set(0.14, 0.29, 0);
  flag.rotation.z = -0.35;

  return g;
}

/**
 * SET 1 & 4: Lived-in Sunlit Filipino Home Kitchen (`makulay-day`)
 */
export function createKitchenSet(THREE, matLib, logos) {
  const group = new THREE.Group();

  const floorTex = makeTileFloorTex(THREE);
  const floorMat = new THREE.MeshStandardMaterial({ map: floorTex, roughness: 0.55 });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 12), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.position.set(1.2, 0.015, -0.5);
  floor.receiveShadow = true;
  group.add(floor);

  const wallMat = new THREE.MeshStandardMaterial({ color: 0xfbf1de, roughness: 0.85 });
  const hallWallMat = new THREE.MeshStandardMaterial({ color: 0xeed9bc, roughness: 0.88 });
  const trimMat = matLib.makePaintedWoodMaterial(0x9a643c);
  const counterWoodMat = matLib.makePaintedWoodMaterial(0xb97c4c);
  const counterTopMat = new THREE.MeshStandardMaterial({ color: 0xe6dfd3, roughness: 0.35 });

  // Back wall around sunlit kitchen window
  const backLower = addWithFx(THREE, group, new THREE.BoxGeometry(10.5, 1.35, 0.24), wallMat, { outlineWidth: 0.01 });
  backLower.position.set(0, 0.675, -3.5);
  const backLeft = addWithFx(THREE, group, new THREE.BoxGeometry(3.6, 3.2, 0.24), wallMat, { outlineWidth: 0.01 });
  backLeft.position.set(-3.45, 2.95, -3.5);
  const backRight = addWithFx(THREE, group, new THREE.BoxGeometry(3.4, 3.2, 0.24), wallMat, { outlineWidth: 0.01 });
  backRight.position.set(3.55, 2.95, -3.5);
  const backTop = addWithFx(THREE, group, new THREE.BoxGeometry(3.8, 1.1, 0.24), wallMat, { outlineWidth: 0.01 });
  backTop.position.set(0.1, 4.0, -3.5);

  // Ceramic tile backsplash along counter back
  const backsplash = new THREE.Mesh(
    new THREE.PlaneGeometry(6.8, 0.44),
    new THREE.MeshStandardMaterial({ map: makeBacksplashTex(THREE), roughness: 0.42 }),
  );
  backsplash.position.set(-0.2, 1.18, -3.37);
  group.add(backsplash);

  // Window sill, wooden mullions (cross-bars), & cozy side curtains!
  const winSill = addWithFx(THREE, group, new THREE.BoxGeometry(3.55, 0.1, 0.32), trimMat, { outlineWidth: 0.008 });
  winSill.position.set(0.1, 1.38, -3.48);
  const winMulV = addWithFx(THREE, group, new THREE.BoxGeometry(0.06, 2.08, 0.08), trimMat, { outlineWidth: 0.004 });
  winMulV.position.set(0.1, 2.42, -3.48);
  const winMulH = addWithFx(THREE, group, new THREE.BoxGeometry(3.46, 0.06, 0.08), trimMat, { outlineWidth: 0.004 });
  winMulH.position.set(0.1, 2.42, -3.48);

  const curtainMat = matLib.makeWovenClothMaterial(0xfff5e4);
  const curtainTrimMat = matLib.makeWovenClothMaterial(0xd9483b);
  for (const cx of [-1.42, 1.62]) {
    const drape = addWithFx(THREE, group, new THREE.BoxGeometry(0.42, 2.06, 0.08), curtainMat, { outlineWidth: 0.005 });
    drape.position.set(cx, 2.44, -3.34);
    const tie = addWithFx(THREE, group, new THREE.BoxGeometry(0.45, 0.07, 0.1), curtainTrimMat, { outlineWidth: 0.003 });
    tie.position.set(cx, 2.05, -3.33);
  }

  // Ceiling crown molding & warm overhead brass-and-enamel pendant lamp!
  const crownMold = addWithFx(THREE, group, new THREE.BoxGeometry(10.5, 0.16, 0.22), trimMat, { outlineWidth: 0.008 });
  crownMold.position.set(0, 4.42, -3.36);
  const lampCord = addWithFx(THREE, group, new THREE.CylinderGeometry(0.015, 0.015, 1.25, 8), matLib.materials.brushedIron, {
    outlineWidth: 0.003,
  });
  lampCord.position.set(0.0, 3.85, -2.45);
  const lampShade = addWithFx(
    THREE,
    group,
    new THREE.ConeGeometry(0.32, 0.22, 18, 1, true),
    matLib.makePaintedWoodMaterial(0xd98a2b),
    { outlineWidth: 0.007 },
  );
  lampShade.position.set(0.0, 3.22, -2.45);
  const lampBulb = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), new THREE.MeshBasicMaterial({ color: 0xfff5c4 }));
  lampBulb.position.set(0.0, 3.12, -2.45);
  group.add(lampBulb);

  // Hanging Utensil Rack on back-left wall (x = -2.2, y = 1.65, z = -3.33)
  const rail = addWithFx(THREE, group, new THREE.CylinderGeometry(0.016, 0.016, 1.1, 10), matLib.materials.brushedIron, {
    outlineWidth: 0.004,
  });
  rail.rotation.z = Math.PI / 2;
  rail.position.set(-2.25, 1.72, -3.32);
  // Hanging frying pan & spatula
  const hangPan = addWithFx(THREE, group, new THREE.CylinderGeometry(0.14, 0.12, 0.04, 16), matLib.materials.brushedIron, {
    outlineWidth: 0.006,
  });
  hangPan.rotation.x = Math.PI / 2;
  hangPan.position.set(-2.5, 1.46, -3.31);
  const hangPanStem = addWithFx(THREE, group, new THREE.BoxGeometry(0.035, 0.2, 0.02), trimMat, { outlineWidth: 0.003 });
  hangPanStem.position.set(-2.5, 1.64, -3.31);
  const hangSpatula = addWithFx(THREE, group, new THREE.BoxGeometry(0.09, 0.14, 0.015), matLib.materials.brushedIron, {
    outlineWidth: 0.004,
  });
  hangSpatula.position.set(-2.05, 1.45, -3.31);
  const hangSpatStem = addWithFx(THREE, group, new THREE.BoxGeometry(0.024, 0.2, 0.015), trimMat, { outlineWidth: 0.003 });
  hangSpatStem.position.set(-2.05, 1.62, -3.31);

  // Left wall
  const leftWall = addWithFx(THREE, group, new THREE.BoxGeometry(0.24, 4.6, 8.6), wallMat, { outlineWidth: 0.01 });
  leftWall.position.set(-5.1, 2.3, 0.6);

  // Right wall with proper wooden doorframe + enclosed interior hallway alcove behind Mama!
  const rightWallBack = addWithFx(THREE, group, new THREE.BoxGeometry(0.24, 4.6, 2.2), wallMat, { outlineWidth: 0.01 });
  rightWallBack.position.set(4.1, 2.3, -2.5);
  const rightWallFront = addWithFx(THREE, group, new THREE.BoxGeometry(0.24, 4.6, 4.6), wallMat, { outlineWidth: 0.01 });
  rightWallFront.position.set(4.1, 2.3, 2.5);
  const rightWallHeader = addWithFx(THREE, group, new THREE.BoxGeometry(0.24, 2.1, 1.6), wallMat, { outlineWidth: 0.01 });
  rightWallHeader.position.set(4.1, 3.55, -0.6);

  // Wooden doorframe posts & lintel
  const frameL = addWithFx(THREE, group, new THREE.BoxGeometry(0.32, 2.52, 0.12), trimMat, { outlineWidth: 0.008 });
  frameL.position.set(4.1, 1.26, -1.4);
  const frameR = addWithFx(THREE, group, new THREE.BoxGeometry(0.32, 2.52, 0.12), trimMat, { outlineWidth: 0.008 });
  frameR.position.set(4.1, 1.26, 0.2);
  const frameTop = addWithFx(THREE, group, new THREE.BoxGeometry(0.32, 0.14, 1.72), trimMat, { outlineWidth: 0.008 });
  frameTop.position.set(4.1, 2.52, -0.6);

  // Enclosed interior hallway alcove behind doorway (so Mama never stands in front of bare grass/sky!)
  const hallBack = addWithFx(THREE, group, new THREE.BoxGeometry(0.24, 4.2, 4.8), hallWallMat, { outlineWidth: 0.01 });
  hallBack.position.set(6.4, 2.1, -0.6);
  const hallSideN = addWithFx(THREE, group, new THREE.BoxGeometry(2.6, 4.2, 0.24), hallWallMat, { outlineWidth: 0.01 });
  hallSideN.position.set(5.3, 2.1, -2.8);
  const hallSideS = addWithFx(THREE, group, new THREE.BoxGeometry(2.6, 4.2, 0.24), hallWallMat, { outlineWidth: 0.01 });
  hallSideS.position.set(5.3, 2.1, 1.6);
  const hallCeil = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.2, 4.8), hallWallMat);
  hallCeil.position.set(5.3, 3.6, -0.6);
  group.add(hallCeil);

  // Hinged kitchen door (swings outward into hallway)
  const doorPivot = new THREE.Group();
  doorPivot.position.set(4.02, 0, -1.4);
  const doorPanel = addWithFx(
    THREE,
    doorPivot,
    new THREE.BoxGeometry(0.1, 2.45, 1.54),
    matLib.makePaintedWoodMaterial(0x8d522e),
    { outlineWidth: 0.01 },
  );
  doorPanel.position.set(0, 1.225, 0.77);
  const doorKnob = addWithFx(THREE, doorPivot, new THREE.SphereGeometry(0.055, 12, 10), matLib.materials.polishedBrass, {
    outlineWidth: 0.005,
  });
  doorKnob.position.set(-0.08, 1.12, 1.35);
  group.add(doorPivot);

  // Kitchen Counter (along back wall z = -2.85) with paneled cabinet doors & brass pulls!
  const counterBase = addWithFx(THREE, group, new THREE.BoxGeometry(6.8, 0.92, 1.05), counterWoodMat, { outlineWidth: 0.012 });
  counterBase.position.set(-0.2, 0.46, -2.85);
  const panelMat = matLib.makePaintedWoodMaterial(0xa4693d);
  for (let i = 0; i < 6; i++) {
    const px = -2.95 + i * 1.1;
    const doorPanel = addWithFx(THREE, group, new THREE.BoxGeometry(0.96, 0.72, 0.04), panelMat, { outlineWidth: 0.005 });
    doorPanel.position.set(px, 0.46, -2.32);
    const pull = addWithFx(THREE, group, new THREE.SphereGeometry(0.032, 10, 8), matLib.materials.polishedBrass, {
      outlineWidth: 0.003,
    });
    pull.position.set(px + (i % 2 === 0 ? 0.34 : -0.34), 0.56, -2.28);
  }
  const counterTop = addWithFx(THREE, group, new THREE.BoxGeometry(6.95, 0.08, 1.14), counterTopMat, { outlineWidth: 0.01 });
  counterTop.position.set(-0.2, 0.96, -2.83);

  // Detailed 2-burner gas stove (x = -0.25, z = -2.82) with grates & red control knobs
  const stoveBody = addWithFx(
    THREE,
    group,
    new THREE.BoxGeometry(1.42, 0.14, 0.74),
    matLib.materials.brushedIron,
    { outlineWidth: 0.009 },
  );
  stoveBody.position.set(-0.25, 1.07, -2.82);

  // Two stove grates + red dial knobs
  for (const bx of [-0.62, 0.12]) {
    const grate = addWithFx(
      THREE,
      group,
      new THREE.TorusGeometry(0.21, 0.016, 8, 16),
      new THREE.MeshStandardMaterial({ color: 0x1d1f26, roughness: 0.7 }),
      { outlineWidth: 0.004 },
    );
    grate.rotation.x = Math.PI / 2;
    grate.position.set(bx, 1.155, -2.82);

    const knob = addWithFx(
      THREE,
      group,
      new THREE.CylinderGeometry(0.036, 0.036, 0.035, 12),
      new THREE.MeshStandardMaterial({ color: 0xd93830, roughness: 0.35 }),
      { outlineWidth: 0.004 },
    );
    knob.rotation.x = Math.PI / 2;
    knob.position.set(bx, 1.07, -2.44);
  }

  // Blue burner flame ring under the soup pot (right burner x = 0.12? No, keep pot on center-right x = -0.05!)
  const flameMat = new THREE.MeshBasicMaterial({ color: 0x3ec5ff });
  const flameRing = new THREE.Mesh(new THREE.TorusGeometry(0.19, 0.022, 8, 20), flameMat);
  flameRing.rotation.x = Math.PI / 2;
  flameRing.position.set(-0.15, 1.155, -2.82);
  group.add(flameRing);

  // Steaming Enamel Soup Pot (Kaldero) — positioned clearly beside Cook!
  const potGroup = new THREE.Group();
  potGroup.position.set(-0.15, 1.16, -2.82);
  const potMat = new THREE.MeshStandardMaterial({ color: 0xc93b34, roughness: 0.25, metalness: 0.2 });
  const potBody = addWithFx(THREE, potGroup, new THREE.CylinderGeometry(0.29, 0.26, 0.35, 22), potMat, {
    outlineWidth: 0.01,
  });
  potBody.position.y = 0.175;
  const potRim = addWithFx(
    THREE,
    potGroup,
    new THREE.TorusGeometry(0.29, 0.02, 10, 22),
    matLib.materials.brushedIron,
    { outlineWidth: 0.005 },
  );
  potRim.rotation.x = Math.PI / 2;
  potRim.position.y = 0.35;

  // Pot side handles
  for (const sx of [-0.31, 0.31]) {
    const h = addWithFx(THREE, potGroup, new THREE.TorusGeometry(0.055, 0.014, 8, 12, Math.PI), matLib.materials.brushedIron, {
      outlineWidth: 0.004,
    });
    h.position.set(sx, 0.26, 0);
    h.rotation.z = sx > 0 ? -Math.PI / 2 : Math.PI / 2;
  }

  const brothMat = new THREE.MeshBasicMaterial({ color: 0xe8a838 });
  const broth = new THREE.Mesh(new THREE.CircleGeometry(0.27, 20), brothMat);
  broth.rotation.x = -Math.PI / 2;
  broth.position.y = 0.32;
  potGroup.add(broth);

  // Chunky simmering soup veggies (carrots, potatoes, green bok choy) bobbing in the broth!
  const veggieGroup = new THREE.Group();
  const carrotMat = new THREE.MeshStandardMaterial({ color: 0xf27127, roughness: 0.45 });
  const potatoMat = new THREE.MeshStandardMaterial({ color: 0xf4dca4, roughness: 0.55 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x3b9c43, roughness: 0.5 });
  const veggies = [
    addWithFx(THREE, veggieGroup, new THREE.CylinderGeometry(0.055, 0.055, 0.03, 12), carrotMat, { outlineWidth: 0.004 }),
    addWithFx(THREE, veggieGroup, new THREE.BoxGeometry(0.075, 0.055, 0.075), potatoMat, { outlineWidth: 0.004 }),
    addWithFx(THREE, veggieGroup, new THREE.SphereGeometry(0.06, 10, 8), leafMat, { outlineWidth: 0.004 }),
    addWithFx(THREE, veggieGroup, new THREE.CylinderGeometry(0.05, 0.05, 0.03, 12), carrotMat, { outlineWidth: 0.004 }),
  ];
  veggies[0].position.set(-0.1, 0.335, 0.06);
  veggies[1].position.set(0.09, 0.34, 0.05);
  veggies[2].position.set(0.0, 0.34, -0.09);
  veggies[3].position.set(-0.08, 0.335, -0.07);
  potGroup.add(veggieGroup);

  // Time-Freeze Ripple Ring ("Huminto ang orasan!")
  const freezeRingMat = new THREE.MeshBasicMaterial({ color: 0x5ce1ff, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const freezeRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.52, 32), freezeRingMat);
  freezeRing.position.set(0, 0.58, -0.15);
  potGroup.add(freezeRing);

  // Rising steam puffs
  const steamPuffs = [];
  const steamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.72 });
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.08 + (i % 3) * 0.02, 10, 8), steamMat);
    p.position.set(((i % 3) - 1) * 0.09, 0.45 + i * 0.16, ((i % 2) - 0.5) * 0.07);
    potGroup.add(p);
    steamPuffs.push(p);
  }

  // UPGRADED "Tubig-Dagat" Curling Ocean Wave + Sea-Foam Bubbles + Salt Crystals!
  const saltyWaveGroup = new THREE.Group();
  const waveMat = new THREE.MeshStandardMaterial({ color: 0x1b8cd8, roughness: 0.2, metalness: 0.1 });
  const foamMat = new THREE.MeshBasicMaterial({ color: 0xeefaff });
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2;
    const curl = addWithFx(
      THREE,
      saltyWaveGroup,
      new THREE.TorusGeometry(0.24, 0.068, 10, 18, Math.PI * 1.15),
      waveMat,
      { outlineWidth: 0.006 },
    );
    curl.position.set(Math.cos(a) * 0.14, 0.46, Math.sin(a) * 0.14);
    curl.rotation.y = a;
    curl.rotation.z = 0.35;

    // White sea-foam bubbles riding the wave crest
    const foam = addWithFx(THREE, saltyWaveGroup, new THREE.SphereGeometry(0.062, 10, 8), foamMat, { outlineWidth: 0.004 });
    foam.position.set(Math.cos(a) * 0.3, 0.68, Math.sin(a) * 0.3);
  }
  // Sparkling salt cubes popping up
  for (let i = 0; i < 5; i++) {
    const saltCube = addWithFx(THREE, saltyWaveGroup, new THREE.BoxGeometry(0.065, 0.065, 0.065), foamMat, {
      outlineWidth: 0.004,
    });
    saltCube.position.set(((i % 3) - 1) * 0.18, 0.78 + (i % 2) * 0.14, ((i % 2) - 0.5) * 0.16);
    saltCube.rotation.set(i * 0.5, i * 0.7, 0);
  }
  saltyWaveGroup.visible = false;
  potGroup.add(saltyWaveGroup);

  // Falling MSG pinch sparkles
  const pinchGroup = new THREE.Group();
  const sparkleMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const pinchParticles = [];
  for (let i = 0; i < 12; i++) {
    const sp = new THREE.Mesh(new THREE.OctahedronGeometry(0.026, 0), sparkleMat);
    pinchGroup.add(sp);
    pinchParticles.push(sp);
  }
  pinchGroup.visible = false;
  potGroup.add(pinchGroup);
  group.add(potGroup);

  // Upgraded Chopping Board (x = -1.78, z = -2.75) with Garlic Bulb, Sliced Purple Onion, and Labeled "ASIN" Jar!
  const boardGroup = new THREE.Group();
  boardGroup.position.set(-1.78, 1.02, -2.75);
  addWithFx(THREE, boardGroup, new THREE.BoxGeometry(0.74, 0.045, 0.48), matLib.makePaintedWoodMaterial(0xd8a86e), {
    outlineWidth: 0.006,
  });
  // Garlic bulb with clustered cloves & stem
  const garlicMat = new THREE.MeshStandardMaterial({ color: 0xfbf4e4, roughness: 0.55 });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const lobe = addWithFx(THREE, boardGroup, new THREE.SphereGeometry(0.048, 10, 8), garlicMat, { outlineWidth: 0.004 });
    lobe.position.set(-0.22 + Math.cos(a) * 0.032, 0.065, 0.02 + Math.sin(a) * 0.032);
  }
  const gStem = addWithFx(THREE, boardGroup, new THREE.CylinderGeometry(0.014, 0.02, 0.06, 8), garlicMat, {
    outlineWidth: 0.003,
  });
  gStem.position.set(-0.22, 0.12, 0.02);

  // Purple Onion + sliced rings
  const onionMat = new THREE.MeshStandardMaterial({ color: 0x8f3985, roughness: 0.38 });
  const onion = addWithFx(THREE, boardGroup, new THREE.SphereGeometry(0.082, 14, 10), onionMat, { outlineWidth: 0.005 });
  onion.position.set(0.02, 0.095, -0.05);
  const onionRing = addWithFx(THREE, boardGroup, new THREE.TorusGeometry(0.055, 0.014, 8, 16), onionMat, {
    outlineWidth: 0.004,
  });
  onionRing.rotation.x = Math.PI / 2;
  onionRing.position.set(0.04, 0.035, 0.11);

  // Labeled "ASIN" Glass Salt Jar
  const jar = addWithFx(
    THREE,
    boardGroup,
    new THREE.CylinderGeometry(0.068, 0.072, 0.19, 16),
    new THREE.MeshStandardMaterial({ color: 0xeef7ff, roughness: 0.2 }),
    { outlineWidth: 0.005 },
  );
  jar.position.set(0.24, 0.115, 0.02);
  const jarLid = addWithFx(THREE, boardGroup, new THREE.CylinderGeometry(0.072, 0.072, 0.035, 16), matLib.materials.brushedIron, {
    outlineWidth: 0.004,
  });
  jarLid.position.set(0.24, 0.22, 0.02);
  const asinLabel = new THREE.Mesh(
    new THREE.CylinderGeometry(0.074, 0.075, 0.095, 16, 1, true, -Math.PI * 0.42, Math.PI * 0.84),
    new THREE.MeshBasicMaterial({ map: makeAsinLabelTex(THREE) }),
  );
  asinLabel.position.set(0.24, 0.115, 0.02);
  boardGroup.add(asinLabel);
  group.add(boardGroup);

  // Upper Kitchen Cabinet (x = 1.65, y = 2.05, z = -3.1) with Brass Handles
  const cabGroup = new THREE.Group();
  cabGroup.position.set(1.65, 2.05, -3.1);
  const cabMat = matLib.makePaintedWoodMaterial(0xa4693d);
  const cabInnerMat = new THREE.MeshStandardMaterial({ color: 0x3b2618, roughness: 0.85 });

  const cabBack = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.92, 0.08), cabInnerMat);
  cabBack.position.set(0, 0, -0.26);
  cabGroup.add(cabBack);
  const cabTop = addWithFx(THREE, cabGroup, new THREE.BoxGeometry(1.58, 0.08, 0.62), cabMat, { outlineWidth: 0.008 });
  cabTop.position.set(0, 0.46, 0);
  const cabBot = addWithFx(THREE, cabGroup, new THREE.BoxGeometry(1.58, 0.08, 0.62), cabMat, { outlineWidth: 0.008 });
  cabBot.position.set(0, -0.46, 0);
  const cabSideL = addWithFx(THREE, cabGroup, new THREE.BoxGeometry(0.08, 0.92, 0.62), cabMat, { outlineWidth: 0.008 });
  cabSideL.position.set(-0.76, 0, 0);
  const cabSideR = addWithFx(THREE, cabGroup, new THREE.BoxGeometry(0.08, 0.92, 0.62), cabMat, { outlineWidth: 0.008 });
  cabSideR.position.set(0.76, 0, 0);

  const cabDoorL = new THREE.Group();
  cabDoorL.position.set(-0.74, 0, 0.3);
  const dMeshL = addWithFx(THREE, cabDoorL, new THREE.BoxGeometry(0.72, 0.86, 0.06), cabMat, { outlineWidth: 0.008 });
  dMeshL.position.set(0.36, 0, 0);
  const hL = addWithFx(THREE, cabDoorL, new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8), matLib.materials.polishedBrass, {
    outlineWidth: 0.003,
  });
  hL.position.set(0.62, -0.1, 0.05);
  cabGroup.add(cabDoorL);

  const cabDoorR = new THREE.Group();
  cabDoorR.position.set(0.74, 0, 0.3);
  const dMeshR = addWithFx(THREE, cabDoorR, new THREE.BoxGeometry(0.72, 0.86, 0.06), cabMat, { outlineWidth: 0.008 });
  dMeshR.position.set(-0.36, 0, 0);
  const hR = addWithFx(THREE, cabDoorR, new THREE.CylinderGeometry(0.014, 0.014, 0.14, 8), matLib.materials.polishedBrass, {
    outlineWidth: 0.003,
  });
  hR.position.set(-0.62, -0.1, 0.05);
  cabGroup.add(cabDoorR);

  // Two Suspects inside cabinet (actual official logos!)
  const cabMagic = createSeasoningSachet(THREE, { kind: 'magic', logoImg: logos?.maggiImg, scale: 1.28 });
  cabMagic.position.set(-0.32, -0.4, 0.02);
  cabGroup.add(cabMagic);

  const cabAji = createSeasoningSachet(THREE, { kind: 'ajinomoto', logoImg: logos?.ajinomotoImg, scale: 1.28 });
  cabAji.position.set(0.32, -0.4, 0.02);
  cabGroup.add(cabAji);

  const bombHaloMat = new THREE.MeshBasicMaterial({ color: 0xff3b30, transparent: true, opacity: 0.0, side: THREE.DoubleSide });
  const bombHalo = new THREE.Mesh(new THREE.RingGeometry(0.38, 0.64, 28), bombHaloMat);
  bombHalo.position.set(0, -0.04, -0.14);
  cabGroup.add(bombHalo);

  // Bomb-defusal red & yellow curving wires + glowing digital LED countdown timer (00:10)!
  const bombProps = new THREE.Group();
  const redWire = addWithFx(
    THREE,
    bombProps,
    new THREE.TorusGeometry(0.26, 0.018, 8, 20, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xff2b2b }),
    { outlineWidth: 0.004 },
  );
  redWire.position.set(0, 0.14, 0.06);
  const yelWire = addWithFx(
    THREE,
    bombProps,
    new THREE.TorusGeometry(0.22, 0.018, 8, 20, Math.PI),
    new THREE.MeshBasicMaterial({ color: 0xffe438 }),
    { outlineWidth: 0.004 },
  );
  yelWire.position.set(0, 0.1, 0.07);
  yelWire.rotation.z = Math.PI;

  const timerTex = makeCanvasTex(THREE, 256, 96, (ctx) => {
    ctx.fillStyle = '#12131A';
    ctx.beginPath();
    ctx.roundRect(4, 4, 248, 88, 12);
    ctx.fill();
    ctx.strokeStyle = '#FF3B30';
    ctx.lineWidth = 6;
    ctx.stroke();
    ctx.fillStyle = '#FF3B30';
    ctx.font = '900 58px "Consolas", "Courier New", monospace';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('00:10', 128, 50);
  });
  const ledTimer = addWithFx(
    THREE,
    bombProps,
    new THREE.BoxGeometry(0.36, 0.14, 0.05),
    new THREE.MeshBasicMaterial({ map: timerTex }),
    { outlineWidth: 0.005 },
  );
  ledTimer.position.set(0, -0.34, 0.24);
  bombProps.visible = false;
  cabGroup.add(bombProps);
  group.add(cabGroup);

  // Countertop Hero Sachets (for opening hook & finale side-by-side)
  const counterMagic = createSeasoningSachet(THREE, { kind: 'magic', logoImg: logos?.maggiImg, scale: 1.24 });
  counterMagic.position.set(0.88, 1.0, -2.55);
  counterMagic.rotation.y = -0.1;
  group.add(counterMagic);

  const counterAji = createSeasoningSachet(THREE, { kind: 'ajinomoto', logoImg: logos?.ajinomotoImg, scale: 1.24 });
  counterAji.position.set(1.48, 1.0, -2.55);
  counterAji.rotation.y = -0.16;
  group.add(counterAji);

  // Kitchen Wall Clock (x = -2.25, y = 2.55, z = -3.32)
  const clockGroup = new THREE.Group();
  clockGroup.position.set(-2.25, 2.55, -3.32);
  const clockCase = addWithFx(
    THREE,
    clockGroup,
    new THREE.CylinderGeometry(0.46, 0.46, 0.08, 28),
    matLib.makePaintedWoodMaterial(0xd9483b),
    { outlineWidth: 0.01 },
  );
  clockCase.rotation.x = Math.PI / 2;
  const clockFace = new THREE.Mesh(new THREE.CircleGeometry(0.41, 28), new THREE.MeshBasicMaterial({ map: makeClockFaceTex(THREE) }));
  clockFace.position.z = 0.045;
  clockGroup.add(clockFace);

  const clockMinPivot = new THREE.Group();
  clockMinPivot.position.z = 0.055;
  const minHand = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.3, 0.01), new THREE.MeshBasicMaterial({ color: 0xe31e24 }));
  minHand.position.y = 0.13;
  clockMinPivot.add(minHand);
  clockGroup.add(clockMinPivot);

  const clockHourPivot = new THREE.Group();
  clockHourPivot.position.z = 0.052;
  const hourHand = new THREE.Mesh(new THREE.BoxGeometry(0.042, 0.2, 0.01), new THREE.MeshBasicMaterial({ color: 0x12131a }));
  hourHand.position.y = 0.08;
  clockHourPivot.add(hourHand);
  clockGroup.add(clockHourPivot);
  group.add(clockGroup);

  // Dynamic Suspense Rim/Spot Light for Bomb Defusal & Mama Patis Reveal
  const suspenseLight = new THREE.PointLight(0xff3b30, 0, 8, 1.5);
  suspenseLight.position.set(1.65, 2.3, -1.8);
  group.add(suspenseLight);

  function update(
    t,
    {
      cabOpen = 0,
      bombPulse = 0,
      doorOpen = 0,
      clockMinutesLeft = 10,
      saltyWave = 0,
      pinchProgress = -1,
      finalePresent = 0,
      showCounterSachets = true,
      mamaDrama = 0,
      timeFreeze = 0,
    },
  ) {
    cabDoorL.rotation.y = -cabOpen * 2.15;
    cabDoorR.rotation.y = cabOpen * 2.15;

    bombHaloMat.opacity = bombPulse * (0.35 + Math.sin(t * 11) * 0.25);
    bombHalo.scale.setScalar(1 + bombPulse * Math.sin(t * 11) * 0.08);
    bombProps.visible = bombPulse > 0.05;
    cabMagic.position.y = -0.4 + bombPulse * Math.sin(t * 5.2) * 0.03;
    cabAji.position.y = -0.4 + bombPulse * Math.cos(t * 5.2) * 0.03;

    doorPivot.rotation.y = doorOpen * 1.65;
    clockMinPivot.rotation.z = (clockMinutesLeft / 60) * Math.PI * 2;
    clockHourPivot.rotation.z = -0.52;

    // Freeze steam & veggies dead-still during "Huminto ang orasan"!
    const steamT = timeFreeze > 0.5 ? 75.26 : t;
    for (let i = 0; i < steamPuffs.length; i++) {
      const ph = (steamT * 0.65 + i / steamPuffs.length) % 1;
      steamPuffs[i].position.y = 0.36 + ph * 0.95;
      steamPuffs[i].position.x = Math.sin(steamT * 2 + i * 1.4) * 0.11;
      steamPuffs[i].scale.setScalar(0.5 + ph * 0.95);
    }
    veggieGroup.rotation.y = steamT * 0.7;
    freezeRingMat.opacity = timeFreeze * 0.75;
    freezeRing.scale.setScalar(0.6 + timeFreeze * 1.15);

    flameRing.scale.setScalar(0.96 + Math.sin(t * 24) * 0.05);

    saltyWaveGroup.visible = saltyWave > 0.01;
    if (saltyWaveGroup.visible) {
      saltyWaveGroup.scale.setScalar(0.45 + saltyWave * 0.85);
      saltyWaveGroup.rotation.y = t * 3.8;
    }

    pinchGroup.visible = pinchProgress >= 0 && pinchProgress <= 1;
    if (pinchGroup.visible) {
      for (let i = 0; i < pinchParticles.length; i++) {
        const p = Math.min(1, Math.max(0, pinchProgress * 1.25 - i * 0.03));
        const a = i * 2.1;
        pinchParticles[i].position.set(
          Math.cos(a) * (0.04 + p * 0.09),
          0.95 - p * 0.65,
          Math.sin(a) * (0.04 + p * 0.09),
        );
        pinchParticles[i].rotation.y = t * 6 + i;
      }
    }

    counterMagic.visible = showCounterSachets;
    counterAji.visible = showCounterSachets;
    counterMagic.position.y = 1.0 + finalePresent * (0.12 + Math.sin(t * 3.5) * 0.03);
    counterAji.position.y = 1.0 + finalePresent * (0.12 + Math.cos(t * 3.5) * 0.03);
    counterMagic.rotation.y = -0.1 + finalePresent * 0.1;
    counterAji.rotation.y = -0.16 + finalePresent * 0.16;

    // Dramatic suspense light pulse (red during bomb defusal, warm crimson-amber on Mama's patis!)
    if (mamaDrama > 0.05) {
      suspenseLight.color.setHex(0xff7a2e);
      suspenseLight.position.set(3.4, 2.35, -0.5);
      suspenseLight.intensity = mamaDrama * 4.5;
    } else if (bombPulse > 0.05) {
      suspenseLight.color.setHex(0xff3328);
      suspenseLight.position.set(1.65, 2.2, -1.9);
      suspenseLight.intensity = bombPulse * (2.6 + Math.sin(t * 11) * 1.4);
    } else {
      suspenseLight.intensity = 0;
    }
  }

  return { group, update };
}

/**
 * SET 2: Upgraded Ajinomoto Pure MSG + Volume Knob Studio (`malambot-night`)
 */
export function createAjinomotoStageSet(THREE, matLib, logos) {
  const group = new THREE.Group();

  const podiumMat = new THREE.MeshStandardMaterial({ color: 0x222638, roughness: 0.45, metalness: 0.2 });
  const podium = addWithFx(THREE, group, new THREE.CylinderGeometry(4.2, 4.5, 0.26, 36), podiumMat, {
    outlineWidth: 0.015,
  });
  podium.position.set(0, -0.13, -1.6);

  // Concentric glowing studio rings (fills lower podium cleanly!)
  for (const [rad, col] of [
    [4.22, 0xe31e24],
    [2.65, 0xffd152],
    [1.45, 0xe31e24],
  ]) {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(rad, 0.038, 10, 48), new THREE.MeshBasicMaterial({ color: col }));
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, 0.015, -1.6);
    group.add(ring);
  }

  // Soft vertical spotlight beam cone behind hero Ajinomoto packet
  const beam = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 1.45, 4.2, 24, 1, true),
    new THREE.MeshBasicMaterial({ color: 0xffd8a8, transparent: true, opacity: 0.11, side: THREE.DoubleSide }),
  );
  beam.position.set(-1.15, 2.1, -2.55);
  group.add(beam);

  const heroAji = createSeasoningSachet(THREE, { kind: 'ajinomoto', logoImg: logos?.ajinomotoImg, scale: 3.1 });
  heroAji.position.set(-1.15, 0.54, -2.55);
  heroAji.rotation.y = 0.22;
  group.add(heroAji);

  // "NO GARLIC / NO ONION / NO SALT" crossed-out medallions (visible 35.7 -> 38.8s)
  const noBadgesGroup = new THREE.Group();
  noBadgesGroup.position.set(-0.05, 1.85, -2.25);
  const noLabels = ['GARLIC', 'ONION', 'SALT'];
  const noBadges = [];
  for (let i = 0; i < 3; i++) {
    const tex = makeCanvasTex(THREE, 256, 256, (ctx) => {
      ctx.fillStyle = '#FFFDF5';
      ctx.beginPath();
      ctx.arc(128, 128, 114, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#E31E24';
      ctx.lineWidth = 18;
      ctx.stroke();
      ctx.fillStyle = '#12131A';
      ctx.font = '900 44px "Montserrat", "Segoe UI", sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(noLabels[i], 128, 128);
      // Red diagonal slash
      ctx.strokeStyle = '#E31E24';
      ctx.lineWidth = 18;
      ctx.beginPath();
      ctx.moveTo(46, 46);
      ctx.lineTo(210, 210);
      ctx.stroke();
    });
    const m = addWithFx(
      THREE,
      noBadgesGroup,
      new THREE.CylinderGeometry(0.24, 0.24, 0.04, 24),
      new THREE.MeshBasicMaterial({ map: tex }),
      { outlineWidth: 0.005 },
    );
    m.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    m.position.set((i - 1) * 0.58, 0, 0);
    noBadges.push(m);
  }
  noBadgesGroup.visible = false;
  group.add(noBadgesGroup);

  const crystalGroup = new THREE.Group();
  crystalGroup.position.set(-1.15, 2.58, -2.55);
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    emissive: 0x4a6fa5,
    emissiveIntensity: 0.35,
    roughness: 0.1,
    metalness: 0.05,
    clearcoat: 1.0,
  });
  for (let i = 0; i < 4; i++) {
    const cr = addWithFx(THREE, crystalGroup, new THREE.OctahedronGeometry(i === 0 ? 0.26 : 0.14, 0), crystalMat, {
      outlineWidth: 0.008,
    });
    if (i > 0) {
      const a = (i / 3) * Math.PI * 2;
      cr.position.set(Math.cos(a) * 0.28, Math.sin(a) * 0.12, Math.sin(a) * 0.22);
    }
  }
  group.add(crystalGroup);

  // Lowered Volume Knob Console (0.82m tall so Cook's hand touches the silver dial!) + 5-bar UMAMI LED Meter on front!
  const knobConsole = new THREE.Group();
  knobConsole.position.set(0.92, 0.0, -1.45);
  const consoleBase = addWithFx(
    THREE,
    knobConsole,
    new THREE.BoxGeometry(1.12, 0.82, 0.82),
    new THREE.MeshStandardMaterial({ color: 0x2b3148, roughness: 0.4 }),
    { outlineWidth: 0.012 },
  );
  consoleBase.position.y = 0.41;

  // 5-bar glowing UMAMI LEVEL EQ meter on front of console
  const ledBars = [];
  const ledColors = [0x38d975, 0x7ae55a, 0xffd152, 0xff8c38, 0xff3b30];
  for (let i = 0; i < 5; i++) {
    const barMat = new THREE.MeshBasicMaterial({ color: 0x181c2b });
    const bar = addWithFx(THREE, knobConsole, new THREE.BoxGeometry(0.13, 0.14 + i * 0.07, 0.03), barMat, {
      outlineWidth: 0.004,
    });
    bar.position.set(-0.34 + i * 0.17, 0.34 + i * 0.035, 0.42);
    ledBars.push({ mesh: bar, mat: barMat, onColor: ledColors[i], threshold: (i + 0.3) / 5 });
  }

  const dialFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.44, 32),
    new THREE.MeshBasicMaterial({ map: makeKnobDialTex(THREE) }),
  );
  dialFace.position.set(0, 0.84, 0.0);
  dialFace.rotation.x = -Math.PI / 2 + 0.35;
  knobConsole.add(dialFace);

  const knobPivot = new THREE.Group();
  knobPivot.position.set(0, 0.88, 0.02);
  knobPivot.rotation.x = 0.35;
  const knobCyl = addWithFx(
    THREE,
    knobPivot,
    new THREE.CylinderGeometry(0.24, 0.27, 0.22, 24),
    matLib.materials.brushedIron,
    { outlineWidth: 0.009 },
  );
  knobCyl.position.y = 0.11;
  const knobPointer = addWithFx(
    THREE,
    knobPivot,
    new THREE.BoxGeometry(0.055, 0.05, 0.19),
    new THREE.MeshBasicMaterial({ color: 0xffd152 }),
    { outlineWidth: 0.004 },
  );
  knobPointer.position.set(0, 0.23, -0.09);
  knobConsole.add(knobPivot);
  group.add(knobConsole);

  // Unblocked Demo Pot shifted right-back (x = 1.65) on a taller pedestal so knob + glowing pot both shine!
  const demoPot = new THREE.Group();
  demoPot.position.set(1.65, 0.0, -2.55);
  const stand = addWithFx(
    THREE,
    demoPot,
    new THREE.CylinderGeometry(0.54, 0.62, 0.92, 24),
    new THREE.MeshStandardMaterial({ color: 0x30364f, roughness: 0.5 }),
    { outlineWidth: 0.01 },
  );
  stand.position.y = 0.46;
  const pot = addWithFx(
    THREE,
    demoPot,
    new THREE.CylinderGeometry(0.42, 0.38, 0.45, 22),
    new THREE.MeshStandardMaterial({ color: 0xd9483b, roughness: 0.28 }),
    { outlineWidth: 0.01 },
  );
  pot.position.y = 1.14;
  const broth = new THREE.Mesh(new THREE.CircleGeometry(0.39, 20), new THREE.MeshBasicMaterial({ color: 0xf4b942 }));
  broth.rotation.x = -Math.PI / 2;
  broth.position.y = 1.35;
  demoPot.add(broth);

  const waveRings = [];
  for (let i = 0; i < 4; i++) {
    const r = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.032, 8, 28),
      new THREE.MeshBasicMaterial({ color: 0xffd95a, transparent: true, opacity: 0.85 }),
    );
    r.rotation.x = Math.PI / 2;
    r.position.y = 1.42;
    demoPot.add(r);
    waveRings.push(r);
  }
  group.add(demoPot);

  function update(t, knobLevel = 0, noBadgesAlpha = 0) {
    heroAji.position.y = 0.54 + Math.sin(t * 2.4) * 0.06;
    crystalGroup.rotation.y = t * 1.6;
    crystalGroup.position.y = 2.58 + Math.cos(t * 2.6) * 0.07;
    knobPivot.rotation.y = 1.9 - knobLevel * 3.8;

    // Light up 5-bar UMAMI LED meter
    for (const b of ledBars) {
      b.mat.color.setHex(knobLevel >= b.threshold ? b.onColor : 0x181c2b);
    }

    // Pop up NO GARLIC / NO ONION / NO SALT badges
    noBadgesGroup.visible = noBadgesAlpha > 0.05;
    if (noBadgesGroup.visible) {
      noBadgesGroup.scale.setScalar(0.5 + noBadgesAlpha * 0.55);
      for (let i = 0; i < noBadges.length; i++) {
        noBadges[i].position.y = Math.sin(t * 4.5 + i * 1.1) * 0.05;
      }
    }

    for (let i = 0; i < waveRings.length; i++) {
      const ph = (t * (0.7 + knobLevel * 1.1) + i / waveRings.length) % 1;
      waveRings[i].position.y = 1.38 + ph * (0.7 + knobLevel * 1.2);
      waveRings[i].scale.setScalar(0.75 + ph * (0.8 + knobLevel * 1.4));
      waveRings[i].material.opacity = (0.15 + knobLevel * 0.75) * (1 - ph);
    }
  }

  return { group, update };
}

/**
 * SET 3: Upgraded Magic Sarap Spice Band + Crisp Sizzling Egg (`sunset-fiesta`)
 */
export function createMagicSarapStageSet(THREE, matLib, logos) {
  const group = new THREE.Group();

  const deckMat = matLib.makePaintedWoodMaterial(0x9b572d);
  const goldMat = matLib.materials.polishedBrass;
  const deck = addWithFx(THREE, group, new THREE.CylinderGeometry(4.4, 4.7, 0.3, 36), deckMat, {
    outlineWidth: 0.015,
  });
  deck.position.set(0, -0.15, -1.6);

  const stageTrim = new THREE.Mesh(new THREE.TorusGeometry(4.42, 0.055, 10, 48), goldMat);
  stageTrim.rotation.x = Math.PI / 2;
  stageTrim.position.set(0, 0.01, -1.6);
  group.add(stageTrim);

  // Giant Hero Maggi Magic Sarap Sachet raised cleanly above the band!
  const heroMagic = createSeasoningSachet(THREE, { kind: 'magic', logoImg: logos?.maggiImg, scale: 3.15 });
  heroMagic.position.set(0.0, 0.85, -3.05);
  group.add(heroMagic);

  // 5-Piece Spice Band with distinct silhouettes & mini instruments!
  const bandMembers = [];
  const bandSpecs = [
    { x: -1.85, z: -1.95, col: 0xeef8ff, kind: 'salt' },
    { x: -0.95, z: -1.65, col: 0xfff3d4, kind: 'garlic' },
    { x: 0.0, z: -1.45, col: 0x9c3d94, kind: 'onion' },
    { x: 0.95, z: -1.65, col: 0x3a3734, kind: 'pepper' },
    { x: 1.85, z: -1.95, col: 0xffffff, kind: 'msg' },
  ];

  for (let i = 0; i < bandSpecs.length; i++) {
    const s = bandSpecs[i];
    const mGroup = new THREE.Group();
    mGroup.position.set(s.x, 0, s.z);
    const mat = new THREE.MeshStandardMaterial({ color: s.col, roughness: 0.35 });

    if (s.kind === 'salt') {
      const body = addWithFx(THREE, mGroup, new THREE.CylinderGeometry(0.21, 0.24, 0.56, 16), mat, { outlineWidth: 0.01 });
      body.position.y = 0.3;
      const cap = addWithFx(THREE, mGroup, new THREE.CylinderGeometry(0.21, 0.21, 0.1, 16), matLib.materials.brushedIron, {
        outlineWidth: 0.007,
      });
      cap.position.y = 0.62;
    } else if (s.kind === 'garlic') {
      const body = addWithFx(THREE, mGroup, new THREE.SphereGeometry(0.29, 16, 14), mat, { outlineWidth: 0.01 });
      body.position.y = 0.32;
      const sprout = addWithFx(THREE, mGroup, new THREE.ConeGeometry(0.06, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0x5ca946 }), {
        outlineWidth: 0.005,
      });
      sprout.position.y = 0.66;
    } else if (s.kind === 'onion') {
      const body = addWithFx(THREE, mGroup, new THREE.SphereGeometry(0.29, 16, 14), mat, { outlineWidth: 0.01 });
      body.position.y = 0.32;
      const shoot = addWithFx(THREE, mGroup, new THREE.CylinderGeometry(0.03, 0.05, 0.22, 8), new THREE.MeshStandardMaterial({ color: 0x4ba33a }), {
        outlineWidth: 0.005,
      });
      shoot.position.y = 0.65;
    } else if (s.kind === 'pepper') {
      const body = addWithFx(THREE, mGroup, new THREE.CylinderGeometry(0.2, 0.25, 0.6, 16), mat, { outlineWidth: 0.01 });
      body.position.y = 0.32;
      const grinder = addWithFx(THREE, mGroup, new THREE.SphereGeometry(0.16, 14, 12), matLib.makePaintedWoodMaterial(0x8c522a), {
        outlineWidth: 0.007,
      });
      grinder.position.y = 0.68;
    } else {
      const body = addWithFx(THREE, mGroup, new THREE.OctahedronGeometry(0.32, 0), mat, { outlineWidth: 0.01 });
      body.position.y = 0.36;
    }

    // Cartoon eyes
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x12131a });
    const lEye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), eyeMat);
    lEye.position.set(-0.08, 0.38, 0.26);
    const rEye = new THREE.Mesh(new THREE.SphereGeometry(0.038, 10, 8), eyeMat);
    rEye.position.set(0.08, 0.38, 0.26);
    mGroup.add(lEye, rEye);

    // Mini band instrument prop (drumstick / maraca / trumpet accent)
    const inst = addWithFx(
      THREE,
      mGroup,
      new THREE.CylinderGeometry(0.02, 0.035, 0.32, 8),
      goldMat,
      { outlineWidth: 0.004 },
    );
    inst.position.set(0.26, 0.35, 0.14);
    inst.rotation.z = -0.65;

    group.add(mGroup);
    bandMembers.push({ group: mGroup, idx: i });
  }

  // Real 3D Musical Eighth-Notes (♪) placed on LEFT & RIGHT sides (never blocking MAGIC SARAP logo!)
  const sideNotes = [];
  for (const [nx, ny, nz, col] of [
    [-1.65, 1.55, -2.35, 0xffe44d],
    [1.65, 1.65, -2.35, 0xff9f43],
    [-1.25, 2.25, -2.55, 0x54e38e],
    [1.25, 2.15, -2.55, 0xffe44d],
  ]) {
    const n = createMusicNote3D(THREE, col);
    n.position.set(nx, ny, nz);
    group.add(n);
    sideNotes.push({ mesh: n, baseY: ny });
  }

  // Foreground Cast-Iron Skillet + Crispy Sunny-Side-Up Egg + Golden Granule Shower!
  const eggGroup = new THREE.Group();
  eggGroup.position.set(0.0, 0.55, -0.15);
  const panMat = new THREE.MeshStandardMaterial({ color: 0x262830, roughness: 0.55, metalness: 0.35 });
  addWithFx(THREE, eggGroup, new THREE.CylinderGeometry(0.62, 0.54, 0.14, 24), panMat, { outlineWidth: 0.012 });
  const handle = addWithFx(THREE, eggGroup, new THREE.BoxGeometry(0.14, 0.06, 0.65), panMat, { outlineWidth: 0.008 });
  handle.position.set(0, 0.03, 0.85);

  // Crispy lacy golden-brown fried edge rim under the egg white
  const crispRim = addWithFx(
    THREE,
    eggGroup,
    new THREE.CylinderGeometry(0.455, 0.465, 0.032, 24),
    new THREE.MeshStandardMaterial({ color: 0xd48b28, roughness: 0.65 }),
    { outlineWidth: 0.006 },
  );
  crispRim.position.y = 0.075;

  const eggWhite = addWithFx(
    THREE,
    eggGroup,
    new THREE.CylinderGeometry(0.415, 0.43, 0.045, 22),
    new THREE.MeshStandardMaterial({ color: 0xfffef8, roughness: 0.25 }),
    { outlineWidth: 0.006 },
  );
  eggWhite.position.y = 0.088;

  const yolk = addWithFx(
    THREE,
    eggGroup,
    new THREE.SphereGeometry(0.165, 18, 14, 0, Math.PI * 2, 0, Math.PI * 0.6),
    new THREE.MeshPhysicalMaterial({ color: 0xffa800, roughness: 0.12, clearcoat: 0.9 }),
    { outlineWidth: 0.007 },
  );
  yolk.position.y = 0.098;

  // Falling golden Magic Sarap seasoning granules + rising sizzle steam wisps!
  const granules = [];
  const granMat = new THREE.MeshBasicMaterial({ color: 0xffd738 });
  for (let i = 0; i < 16; i++) {
    const gr = new THREE.Mesh(new THREE.SphereGeometry(0.022, 8, 6), granMat);
    eggGroup.add(gr);
    granules.push(gr);
  }
  const eggSteam = [];
  const eggSteamMat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.55 });
  for (let i = 0; i < 5; i++) {
    const st = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 6), eggSteamMat);
    eggGroup.add(st);
    eggSteam.push(st);
  }
  group.add(eggGroup);

  function update(t, bandEnergy = 0, eggBurst = 0) {
    heroMagic.position.y = 0.85 + Math.sin(t * 3.8) * 0.06;
    heroMagic.rotation.y = Math.sin(t * 1.4) * 0.12;

    for (const m of bandMembers) {
      const bounce = Math.abs(Math.sin(t * 6.2 + m.idx * 0.9)) * (0.06 + bandEnergy * 0.22);
      m.group.position.y = bounce;
      m.group.rotation.z = Math.sin(t * 3.1 + m.idx) * 0.12 * bandEnergy;
    }

    for (let i = 0; i < sideNotes.length; i++) {
      const n = sideNotes[i];
      n.mesh.position.y = n.baseY + Math.sin(t * 4.2 + i * 1.2) * 0.16;
      n.mesh.rotation.z = Math.sin(t * 3.4 + i) * 0.18;
      n.mesh.scale.setScalar(0.5 + bandEnergy * 0.65);
    }

    eggGroup.position.y = 0.52 + eggBurst * 0.08;
    eggGroup.rotation.x = 0.22;

    // Shower golden Magic Sarap granules onto the sizzling egg!
    for (let i = 0; i < granules.length; i++) {
      granules[i].visible = eggBurst > 0.05;
      if (granules[i].visible) {
        const ph = (t * 1.8 + i / granules.length) % 1;
        const a = i * 2.3;
        const r = 0.05 + (i % 4) * 0.075;
        granules[i].position.set(Math.cos(a) * r, 0.85 - ph * 0.72, Math.sin(a) * r);
      }
    }
    for (let i = 0; i < eggSteam.length; i++) {
      const ph = (t * 0.85 + i / eggSteam.length) % 1;
      eggSteam[i].position.set(Math.sin(t * 3 + i) * 0.14, 0.15 + ph * 0.55, Math.cos(t * 2 + i) * 0.12);
      eggSteam[i].scale.setScalar((0.4 + ph * 0.8) * (0.4 + eggBurst * 0.8));
    }
  }

  return { group, update };
}
