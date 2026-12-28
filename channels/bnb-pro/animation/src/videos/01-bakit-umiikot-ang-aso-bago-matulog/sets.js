import { addWithFx, mulberry32 } from '../../../../skills/storybook-toon-stickman/lib/index.js';

/**
 * Cozy storybook Filipino living room / bedroom set for Setting 1 & Setting 3.
 * Uses storybook-toon-stickman PBR materials & ink-outlined hero props.
 */
export function createHomeSet(THREE, matLib) {
  const group = new THREE.Group();

  // Floor: cool ceramic tiles (matching "malamig na tiles sa sala")
  const tileCanvas = document.createElement('canvas');
  tileCanvas.width = 512;
  tileCanvas.height = 512;
  const ctx = tileCanvas.getContext('2d');
  const n = 4;
  const sz = 512 / n;
  for (let y = 0; y < n; y++) {
    for (let x = 0; x < n; x++) {
      ctx.fillStyle = (x + y) % 2 === 0 ? '#E8E3D8' : '#D9D4C8';
      ctx.fillRect(x * sz, y * sz, sz, sz);
      ctx.strokeStyle = '#B8B0A0';
      ctx.lineWidth = 4;
      ctx.strokeRect(x * sz, y * sz, sz, sz);
    }
  }
  const tileTex = new THREE.CanvasTexture(tileCanvas);
  tileTex.colorSpace = THREE.SRGBColorSpace;
  tileTex.wrapS = THREE.RepeatWrapping;
  tileTex.wrapT = THREE.RepeatWrapping;
  tileTex.repeat.set(6, 6);

  const floorMat = new THREE.MeshStandardMaterial({
    map: tileTex,
    roughness: 0.36,
    metalness: 0.04,
  });
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  // Soft woven living-room rug under the dog cushion
  const rugMat = new THREE.MeshStandardMaterial({ color: 0xc26d4a, roughness: 0.92 });
  const rug = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.58, 0.018, 32), rugMat);
  rug.position.set(0.05, 0.009, 0.15);
  rug.receiveShadow = true;
  group.add(rug);

  const rugBorder = new THREE.Mesh(
    new THREE.TorusGeometry(1.42, 0.014, 8, 36),
    new THREE.MeshStandardMaterial({ color: 0xf0d6a8, roughness: 0.9 }),
  );
  rugBorder.rotation.x = Math.PI / 2;
  rugBorder.position.set(0.05, 0.019, 0.15);
  group.add(rugBorder);

  // Walls (back wall + left & right walls so continuous drone orbits never see void!)
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4ead6, roughness: 0.9 });
  const wainscotMat = new THREE.MeshStandardMaterial({ color: 0x8b6240, roughness: 0.78 });

  function addWall(w, h, x, z, rotY) {
    const wg = new THREE.Group();
    wg.position.set(x, 0, z);
    wg.rotation.y = rotY;
    const upper = new THREE.Mesh(new THREE.PlaneGeometry(w, h), wallMat);
    upper.position.y = h / 2;
    upper.receiveShadow = true;
    wg.add(upper);

    const lower = new THREE.Mesh(new THREE.BoxGeometry(w, 1.05, 0.08), wainscotMat);
    lower.position.set(0, 0.525, 0.03);
    lower.receiveShadow = true;
    wg.add(lower);

    const trim = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.07, 0.11),
      new THREE.MeshStandardMaterial({ color: 0x614128, roughness: 0.7 }),
    );
    trim.position.set(0, 1.06, 0.04);
    wg.add(trim);
    group.add(wg);
  }
  addWall(12, 6, 0, -3.2, 0);
  addWall(12, 6, -4.6, 0, Math.PI / 2);
  addWall(12, 6, 4.6, 0, -Math.PI / 2);
  addWall(12, 6, 0, 5.2, Math.PI);

  // Sunlit window on back wall
  const winGroup = new THREE.Group();
  winGroup.position.set(0.4, 2.15, -3.14);
  const skyPane = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 1.45),
    new THREE.MeshBasicMaterial({ color: 0x9cd3ff }),
  );
  winGroup.add(skyPane);
  const frameMat = new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.65 });
  const bars = [
    [1.88, 0.09, 0.1, 0, 0.75, 0.04],
    [1.88, 0.09, 0.1, 0, -0.75, 0.04],
    [0.09, 1.58, 0.1, -0.9, 0, 0.04],
    [0.09, 1.58, 0.1, 0.9, 0, 0.04],
    [0.05, 1.48, 0.07, 0, 0, 0.04],
    [1.78, 0.05, 0.07, 0, 0, 0.04],
  ];
  for (const [bw, bh, bd, bx, by, bz] of bars) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, bd), frameMat);
    m.position.set(bx, by, bz);
    winGroup.add(m);
  }
  group.add(winGroup);

  // Cozy human bed ("malambot mong kama") on the left side
  const bedGroup = new THREE.Group();
  bedGroup.position.set(-2.25, 0, -1.65);
  const bedFrame = addWithFx(
    THREE,
    bedGroup,
    new THREE.BoxGeometry(1.75, 0.42, 2.2),
    new THREE.MeshStandardMaterial({ color: 0x6e472b, roughness: 0.75 }),
    { outlineWidth: 0.012 },
  );
  bedFrame.position.y = 0.21;
  const headboard = addWithFx(
    THREE,
    bedGroup,
    new THREE.BoxGeometry(1.8, 1.15, 0.14),
    new THREE.MeshStandardMaterial({ color: 0x5c3a21, roughness: 0.75 }),
    { outlineWidth: 0.012 },
  );
  headboard.position.set(0, 0.68, -1.06);

  const duvet = addWithFx(
    THREE,
    bedGroup,
    new THREE.BoxGeometry(1.68, 0.24, 2.08),
    new THREE.MeshStandardMaterial({ color: 0x4b7bb8, roughness: 0.88 }),
    { outlineWidth: 0.012 },
  );
  duvet.position.set(0, 0.52, 0.02);

  const pillow = addWithFx(
    THREE,
    bedGroup,
    new THREE.CapsuleGeometry(0.16, 0.72, 8, 14),
    new THREE.MeshStandardMaterial({ color: 0xfaf5eb, roughness: 0.9 }),
    { outlineWidth: 0.009 },
  );
  pillow.rotation.z = Math.PI / 2;
  pillow.position.set(0, 0.72, -0.72);
  group.add(bedGroup);

  // Side table + warm lamp on right
  const tableGroup = new THREE.Group();
  tableGroup.position.set(2.15, 0, -2.25);
  const tableTop = addWithFx(
    THREE,
    tableGroup,
    new THREE.BoxGeometry(0.85, 0.72, 0.72),
    new THREE.MeshStandardMaterial({ color: 0x7a5032, roughness: 0.72 }),
    { outlineWidth: 0.01 },
  );
  tableTop.position.y = 0.36;
  const lampBase = addWithFx(
    THREE,
    tableGroup,
    new THREE.CylinderGeometry(0.08, 0.12, 0.28, 14),
    new THREE.MeshStandardMaterial({ color: 0xd9a84e, roughness: 0.28, metalness: 0.85 }),
    { outlineWidth: 0.007 },
  );
  lampBase.position.y = 0.86;
  const lampShade = addWithFx(
    THREE,
    tableGroup,
    new THREE.CylinderGeometry(0.16, 0.26, 0.28, 16),
    new THREE.MeshStandardMaterial({
      color: 0xffe8b6,
      emissive: 0xffb84d,
      emissiveIntensity: 0.55,
      roughness: 0.7,
    }),
    { outlineWidth: 0.008 },
  );
  lampShade.position.y = 1.08;
  group.add(tableGroup);

  // Hero Prop: Flat low-profile quilted dog mat ("malambot nang unan") at (0.15, 0, 0.25)
  const cushionGroup = new THREE.Group();
  cushionGroup.position.set(0.15, 0, 0.25);
  const bolsterMat = new THREE.MeshStandardMaterial({ color: 0x2c6e7a, roughness: 0.88 });
  const padMat = new THREE.MeshStandardMaterial({ color: 0xf2dfc2, roughness: 0.92 });

  const innerPad = addWithFx(
    THREE,
    cushionGroup,
    new THREE.CylinderGeometry(0.58, 0.62, 0.045, 28),
    padMat,
    { outlineWidth: 0.008 },
  );
  innerPad.position.y = 0.0225;

  const bolster = addWithFx(
    THREE,
    cushionGroup,
    new THREE.TorusGeometry(0.58, 0.032, 10, 32),
    bolsterMat,
    { outlineWidth: 0.007 },
  );
  bolster.rotation.x = Math.PI / 2;
  bolster.position.y = 0.035;
  group.add(cushionGroup);

  // Indoor Lighting rig
  const lights = new THREE.Group();
  const hemi = new THREE.HemisphereLight(0xfff4e0, 0x8f7a62, 1.05);
  lights.add(hemi);

  const sunKey = new THREE.DirectionalLight(0xfff2d6, 2.15);
  sunKey.position.set(2.4, 5.2, 3.6);
  sunKey.castShadow = true;
  sunKey.shadow.mapSize.set(1024, 1024);
  sunKey.shadow.camera.near = 0.5;
  sunKey.shadow.camera.far = 18;
  sunKey.shadow.camera.left = -5;
  sunKey.shadow.camera.right = 5;
  sunKey.shadow.camera.top = 5;
  sunKey.shadow.camera.bottom = -5;
  sunKey.shadow.bias = -0.0005;
  lights.add(sunKey);

  const lampLight = new THREE.PointLight(0xffbe66, 2.2, 7.5);
  lampLight.position.set(2.15, 1.35, -2.0);
  lights.add(lampLight);

  const rimLight = new THREE.DirectionalLight(0xffd480, 1.65);
  rimLight.position.set(-2.5, 3.2, -3.5);
  lights.add(rimLight);
  group.add(lights);

  // -------------------------------------------------------------------------
  // Interactive Storytelling Props for Scene 1 Variety
  // -------------------------------------------------------------------------
  // 1. Red bouncy squeaky rubber ball
  const ballMat = new THREE.MeshStandardMaterial({ color: 0xe53935, roughness: 0.28, metalness: 0.08 });
  const ball = addWithFx(THREE, group, new THREE.SphereGeometry(0.11, 16, 14), ballMat, {
    outlineWidth: 0.008,
  });
  const ballStripe = new THREE.Mesh(
    new THREE.TorusGeometry(0.108, 0.014, 8, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe066 }),
  );
  ball.add(ballStripe);
  ball.position.set(0.68, 0.11, 0.65);

  // 2. Floating sleepy "Zzz" sprites above human bed
  const zzzGroup = new THREE.Group();
  zzzGroup.position.set(-1.95, 1.25, -1.25);
  const zMeshes = [];
  for (let i = 0; i < 3; i++) {
    const zc = document.createElement('canvas');
    zc.width = 128;
    zc.height = 128;
    const zctx = zc.getContext('2d');
    zctx.font = '900 84px Arial Black, sans-serif';
    zctx.textAlign = 'center';
    zctx.textBaseline = 'middle';
    zctx.lineWidth = 14;
    zctx.strokeStyle = '#12131A';
    zctx.strokeText('Z', 64, 64);
    zctx.fillStyle = '#9BD6FF';
    zctx.fillText('Z', 64, 64);
    const zTex = new THREE.CanvasTexture(zc);
    zTex.colorSpace = THREE.SRGBColorSpace;
    const sp = new THREE.Sprite(new THREE.SpriteMaterial({ map: zTex, transparent: true }));
    sp.scale.setScalar(0.24 + i * 0.06);
    zzzGroup.add(sp);
    zMeshes.push(sp);
  }
  zzzGroup.visible = false;
  group.add(zzzGroup);

  // 3. Floating golden "?" host badge ("Alamin natin...")
  const qc = document.createElement('canvas');
  qc.width = 192;
  qc.height = 192;
  const qctx = qc.getContext('2d');
  qctx.font = '900 132px Arial Black, sans-serif';
  qctx.textAlign = 'center';
  qctx.textBaseline = 'middle';
  qctx.lineWidth = 18;
  qctx.strokeStyle = '#12131A';
  qctx.strokeText('?', 96, 100);
  qctx.fillStyle = '#FFD84D';
  qctx.fillText('?', 96, 100);
  const qTex = new THREE.CanvasTexture(qc);
  qTex.colorSpace = THREE.SRGBColorSpace;
  const questionBadge = new THREE.Sprite(new THREE.SpriteMaterial({ map: qTex, transparent: true }));
  questionBadge.scale.setScalar(0.46);
  questionBadge.visible = false;
  group.add(questionBadge);

  // 4. Cool ceramic tile shimmer ring ("malamig na tiles sa sala")
  const coolTileGroup = new THREE.Group();
  coolTileGroup.position.set(1.15, 0.015, 0.65);
  const coolMat = new THREE.MeshBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.72,
  });
  const coolRing = new THREE.Mesh(new THREE.RingGeometry(0.32, 0.42, 28), coolMat);
  coolRing.rotation.x = -Math.PI / 2;
  coolTileGroup.add(coolRing);
  const coolRingInner = new THREE.Mesh(new THREE.RingGeometry(0.14, 0.21, 24), coolMat);
  coolRingInner.rotation.x = -Math.PI / 2;
  coolTileGroup.add(coolRingInner);
  coolTileGroup.visible = false;
  group.add(coolTileGroup);

  // 5. Circular spin-trail arcs ("iikot muna nang dalawa o tatlong beses")
  const spinArcGroup = new THREE.Group();
  spinArcGroup.position.set(1.05, 0.16, 0.58);
  const arcMat = new THREE.MeshBasicMaterial({
    color: 0xffe066,
    transparent: true,
    opacity: 0.82,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 3; i++) {
    const arc = new THREE.Mesh(new THREE.TorusGeometry(0.48 + i * 0.08, 0.018, 6, 20, Math.PI * 0.85), arcMat);
    arc.rotation.x = Math.PI / 2;
    arc.rotation.z = (i * Math.PI * 2) / 3;
    arc.position.y = i * 0.07;
    spinArcGroup.add(arc);
  }
  spinArcGroup.visible = false;
  group.add(spinArcGroup);

  // 6. Comic scratching dust puffs ("kinakalmot pa ang sahig")
  const dustGroup = new THREE.Group();
  const dustMat = new THREE.MeshStandardMaterial({
    color: 0xf7f1e3,
    roughness: 0.95,
    transparent: true,
    opacity: 0.85,
  });
  const dustPuffs = [];
  for (let i = 0; i < 6; i++) {
    const p = new THREE.Mesh(new THREE.SphereGeometry(0.065, 10, 8), dustMat);
    dustGroup.add(p);
    dustPuffs.push(p);
  }
  dustGroup.visible = false;
  group.add(dustGroup);

  function updateProps(
    t,
    {
      ballPos = [0.68, 0.11, 0.65],
      showZzz = 0,
      showQuestion = 0,
      questionPos = [0.15, 1.82, -0.3],
      showCoolTile = 0,
      showSpinArcs = 0,
      spinCenter = [1.05, 0.16, 0.58],
      showDust = 0,
      dustCenter = [0.15, 0.14, 0.25],
      cushionSquash = 0,
    } = {},
  ) {
    ball.position.set(ballPos[0], ballPos[1], ballPos[2]);
    ball.rotation.z = -ballPos[0] * 4.5;
    ball.rotation.x = ballPos[2] * 4.5;

    cushionGroup.scale.set(1 + cushionSquash * 0.08, 1 - cushionSquash * 0.18, 1 + cushionSquash * 0.08);

    zzzGroup.visible = showZzz > 0.05;
    if (zzzGroup.visible) {
      for (let i = 0; i < zMeshes.length; i++) {
        const u = (t * 0.55 + i * 0.33) % 1;
        zMeshes[i].position.set(Math.sin(u * Math.PI * 2 + i) * 0.12 + i * 0.1, u * 0.62, 0);
        zMeshes[i].scale.setScalar((0.18 + u * 0.16) * showZzz);
      }
    }

    questionBadge.visible = showQuestion > 0.05;
    if (questionBadge.visible) {
      questionBadge.position.set(
        questionPos[0],
        questionPos[1] + Math.sin(t * 5.2) * 0.055,
        questionPos[2],
      );
      questionBadge.scale.setScalar(0.46 * showQuestion * (1 + Math.sin(t * 8) * 0.06));
    }

    coolTileGroup.visible = showCoolTile > 0.05;
    if (coolTileGroup.visible) {
      const pulse = 0.85 + Math.sin(t * 6.0) * 0.18;
      coolRing.scale.setScalar(showCoolTile * pulse);
      coolRingInner.scale.setScalar(showCoolTile * (1.2 - pulse * 0.25));
    }

    spinArcGroup.visible = showSpinArcs > 0.05;
    if (spinArcGroup.visible) {
      spinArcGroup.position.set(spinCenter[0], spinCenter[1], spinCenter[2]);
      spinArcGroup.rotation.y = -t * 7.5;
      spinArcGroup.scale.setScalar(showSpinArcs);
    }

    dustGroup.visible = showDust > 0.05;
    if (dustGroup.visible) {
      dustGroup.position.set(dustCenter[0], dustCenter[1], dustCenter[2]);
      for (let i = 0; i < dustPuffs.length; i++) {
        const u = (t * 2.6 + i * 0.17) % 1;
        const ang = (i / dustPuffs.length) * Math.PI * 2;
        dustPuffs[i].position.set(
          Math.cos(ang) * (0.14 + u * 0.36),
          0.04 + Math.sin(u * Math.PI) * 0.24,
          Math.sin(ang) * (0.14 + u * 0.36),
        );
        dustPuffs[i].scale.setScalar(Math.sin(u * Math.PI) * 1.15 * showDust);
      }
    }
  }

  return {
    group,
    cushionCenter: [0.15, 0.045, 0.25],
    bedCenter: [-1.95, 0.64, -1.25],
    tileSpot: [1.15, 0.0, 0.65],
    cushionGroup,
    updateProps,
  };
}

/**
 * Wilderness Nest, Flattenable Grass, Cool Soil Dig Patch, Wind Wisps & Glowing Scent Pawprints.
 * Placed at (0, 0, 0.5) inside the `sunset-fiesta` storybook environment.
 */
export function createWildernessExtras(THREE) {
  const group = new THREE.Group();
  group.position.set(0, 0, 0.5);

  const rand = mulberry32(4217);

  // Cool dark soil dig patch (reveals when wolf scratches)
  const soilMat = new THREE.MeshStandardMaterial({ color: 0x3b2a1e, roughness: 0.96 });
  const soilPatch = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.62, 0.022, 22), soilMat);
  soilPatch.position.y = 0.011;
  soilPatch.receiveShadow = true;
  group.add(soilPatch);

  // 48 tall grass blades arranged in a circle that flatten radially outward!
  const grassMat = new THREE.MeshStandardMaterial({
    color: 0x568d34,
    roughness: 0.82,
    side: THREE.DoubleSide,
  });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0xc87d2e, roughness: 0.85 });
  const blades = [];
  for (let i = 0; i < 48; i++) {
    const ang = (i / 48) * Math.PI * 2 + (rand() - 0.5) * 0.18;
    const rad = 0.24 + rand() * 0.52;
    const h = 0.34 + rand() * 0.24;

    const pivot = new THREE.Group();
    pivot.position.set(Math.cos(ang) * rad, 0.01, Math.sin(ang) * rad);
    pivot.rotation.y = -ang + Math.PI / 2;

    const bladeGeo = new THREE.ConeGeometry(0.042, h, 4);
    bladeGeo.translate(0, h / 2, 0);
    const blade = new THREE.Mesh(bladeGeo, i % 5 === 0 ? leafMat : grassMat);
    blade.castShadow = true;
    pivot.add(blade);
    group.add(pivot);

    blades.push({ pivot, baseTilt: 0.12 + rand() * 0.15, phase: rand() * Math.PI * 2 });
  }

  // Wind ribbon wisps for the "itapat ang ilong sa hangin" sniffing beat
  const windGroup = new THREE.Group();
  const windMat = new THREE.MeshBasicMaterial({
    color: 0xe6f7ff,
    transparent: true,
    opacity: 0.55,
  });
  const wisps = [];
  for (let i = 0; i < 4; i++) {
    const wisp = new THREE.Mesh(new THREE.CapsuleGeometry(0.012, 0.45, 4, 8), windMat);
    wisp.rotation.z = Math.PI / 2;
    wisp.position.set(0, 0.58 + i * 0.13, 0.25 + (i - 1.5) * 0.16);
    windGroup.add(wisp);
    wisps.push(wisp);
  }
  windGroup.visible = false;
  group.add(windGroup);

  // Glowing golden scent-gland pawprints ("scent glands din sa mga paa nila")
  const scentGroup = new THREE.Group();
  const glowMat = new THREE.MeshBasicMaterial({
    color: 0xffcf4d,
    transparent: true,
    opacity: 0.85,
  });
  const pawPositions = [
    [-0.22, 0.26],
    [0.24, 0.22],
    [-0.26, -0.20],
    [0.20, -0.24],
  ];
  const paws = [];
  for (const [px, pz] of pawPositions) {
    const p = new THREE.Group();
    p.position.set(px, 0.028, pz);
    const pad = new THREE.Mesh(new THREE.CircleGeometry(0.055, 14), glowMat);
    pad.rotation.x = -Math.PI / 2;
    p.add(pad);
    for (let j = -1; j <= 1; j++) {
      const toe = new THREE.Mesh(new THREE.CircleGeometry(0.022, 10), glowMat);
      toe.rotation.x = -Math.PI / 2;
      toe.position.set(j * 0.042, 0.002, 0.068);
      p.add(toe);
    }
    // Soft scent halo ring
    const ring = new THREE.Mesh(new THREE.RingGeometry(0.08, 0.11, 18), glowMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.003;
    p.add(ring);
    scentGroup.add(p);
    paws.push({ group: p, ring });
  }
  scentGroup.visible = false;
  group.add(scentGroup);

  function update(t, { flatten = 0, showSoil = 0, showWind = 0, showScent = 0 }) {
    const f = Math.max(0, Math.min(1, flatten));
    for (const b of blades) {
      const breeze = Math.sin(t * 2.6 + b.phase) * 0.06;
      b.pivot.rotation.x = b.baseTilt + f * 1.18 + breeze;
    }

    soilPatch.scale.setScalar(0.35 + Math.max(0, Math.min(1, showSoil)) * 0.65);

    windGroup.visible = showWind > 0.05;
    if (windGroup.visible) {
      for (let i = 0; i < wisps.length; i++) {
        const u = ((t * 1.35 + i * 0.27) % 1);
        wisps[i].position.x = 1.4 - u * 2.8;
        wisps[i].position.y = 0.56 + i * 0.11 + Math.sin(u * Math.PI * 2) * 0.06;
        wisps[i].scale.setScalar(Math.sin(u * Math.PI) * showWind);
      }
    }

    scentGroup.visible = showScent > 0.05;
    if (scentGroup.visible) {
      const pulse = 1 + Math.sin(t * 6.0) * 0.18;
      for (let i = 0; i < paws.length; i++) {
        paws[i].group.scale.setScalar(showScent * (0.9 + 0.1 * Math.sin(t * 5 + i)));
        paws[i].ring.scale.setScalar(pulse);
      }
    }
  }

  return { group, update };
}
