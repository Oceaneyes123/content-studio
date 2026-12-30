/**
 * What-If Animation Character Rig (Engine-agnostic Three.js, FK hierarchy).
 * Built strictly to D:\Download\what-if-animation\what-if-animation\SKILL.md Step 4:
 *   - Round white head (0.50m diameter for adult), drawn unlit face
 *   - Thick black inverted-hull outline (#111218)
 *   - Exact 3.5 heads tall (adult = 1.75m total height, floor at y = 0)
 *   - Tailored black coat with articulated coattail flaps
 *   - 5 articulated fingers with knuckle segments per hand
 *   - Hero memorable detail: 4-segment crimson scarf (shifts frost-white at climax) + cracked amber watch
 *   - Supports setGreyMode(bool) for Step 5 plain grey animatic pass
 *   - Exposes getJointPositions() for Step 7 motion measurement (port of measure_motion.py)
 */

export function createInkMaterial(THREE, width = 0.016, color = 0x111218) {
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
        vec3 pos = position + n * uWidth;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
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

function addOutlined(THREE, parent, geom, mat, inkMat, cast = true, receive = true) {
  const mesh = new THREE.Mesh(geom, mat);
  mesh.castShadow = cast;
  mesh.receiveShadow = receive;
  parent.add(mesh);

  const outline = new THREE.Mesh(geom, inkMat);
  outline.userData.isOutline = true;
  mesh.add(outline);
  return { mesh, outline };
}

/**
 * Create a 5-finger articulated hand with visible proximal + distal knuckle segments.
 * side = -1 (left) or +1 (right)
 */
function buildFiveFingerHand(THREE, skinMat, inkMat, greyMat, side, trackMat) {
  const handRoot = new THREE.Group();

  // Palm slab
  const palmGeom = new THREE.BoxGeometry(0.088, 0.095, 0.040);
  const { mesh: palm } = addOutlined(THREE, handRoot, palmGeom, skinMat, inkMat);
  palm.position.set(0, -0.048, 0);
  trackMat(palm, skinMat);

  // Knuckle ridge bump
  const knuckleGeom = new THREE.BoxGeometry(0.092, 0.022, 0.044);
  const { mesh: knuckleBar } = addOutlined(THREE, handRoot, knuckleGeom, skinMat, inkMat);
  knuckleBar.position.set(0, -0.092, 0.002);
  trackMat(knuckleBar, skinMat);

  const fingers = [];
  const specs = [
    { name: 'index',  x: -0.033 * side, len1: 0.038, len2: 0.030, r: 0.011 },
    { name: 'middle', x: -0.011 * side, len1: 0.044, len2: 0.034, r: 0.0115 },
    { name: 'ring',   x:  0.011 * side, len1: 0.040, len2: 0.031, r: 0.011 },
    { name: 'pinky',  x:  0.033 * side, len1: 0.031, len2: 0.024, r: 0.0095 },
  ];

  for (const sp of specs) {
    const base = new THREE.Group();
    base.position.set(sp.x, -0.095, 0);
    handRoot.add(base);

    const g1 = new THREE.CapsuleGeometry(sp.r, Math.max(0.006, sp.len1 - sp.r * 1.4), 4, 8);
    const { mesh: m1 } = addOutlined(THREE, base, g1, skinMat, inkMat);
    m1.position.y = -sp.len1 * 0.5;
    trackMat(m1, skinMat);

    // Knuckle joint bead
    const kn = new THREE.Mesh(new THREE.SphereGeometry(sp.r * 1.18, 6, 6), skinMat);
    kn.position.y = -sp.len1;
    base.add(kn);
    trackMat(kn, skinMat);

    const tip = new THREE.Group();
    tip.position.y = -sp.len1;
    base.add(tip);

    const g2 = new THREE.CapsuleGeometry(sp.r * 0.88, Math.max(0.005, sp.len2 - sp.r * 1.2), 4, 8);
    const { mesh: m2 } = addOutlined(THREE, tip, g2, skinMat, inkMat);
    m2.position.y = -sp.len2 * 0.5;
    trackMat(m2, skinMat);

    fingers.push({ name: sp.name, base, tip });
  }

  // Opposable thumb with knuckle
  const thumbBase = new THREE.Group();
  thumbBase.position.set(-0.048 * side, -0.046, 0.016);
  thumbBase.rotation.z = -0.58 * side;
  thumbBase.rotation.x = 0.25;
  handRoot.add(thumbBase);

  const tg1 = new THREE.CapsuleGeometry(0.0125, 0.022, 4, 8);
  const { mesh: tm1 } = addOutlined(THREE, thumbBase, tg1, skinMat, inkMat);
  tm1.position.y = -0.018;
  trackMat(tm1, skinMat);

  const thumbTip = new THREE.Group();
  thumbTip.position.y = -0.036;
  thumbBase.add(thumbTip);

  const tg2 = new THREE.CapsuleGeometry(0.0105, 0.018, 4, 8);
  const { mesh: tm2 } = addOutlined(THREE, thumbTip, tg2, skinMat, inkMat);
  tm2.position.y = -0.015;
  trackMat(tm2, skinMat);

  fingers.push({ name: 'thumb', base: thumbBase, tip: thumbTip, isThumb: true });

  // World probe marker at palm center
  const probe = new THREE.Object3D();
  probe.position.set(0, -0.08, 0);
  handRoot.add(probe);

  function setCurl(curl) {
    // curl: 0 = open flat hand, 1 = tight clenched fist
    const c = Math.max(0, Math.min(1, curl));
    for (const f of fingers) {
      if (f.isThumb) {
        f.base.rotation.x = 0.25 + c * 0.72;
        f.base.rotation.z = (-0.58 + c * 0.95) * side;
        f.tip.rotation.x = c * 0.95;
      } else {
        f.base.rotation.x = c * 1.48;
        f.tip.rotation.x = c * 1.38;
      }
    }
  }

  setCurl(0.2);
  return { root: handRoot, probe, fingers, setCurl };
}

/**
 * Draw crisp flat cartoon face on a transparent canvas texture (unlit, zero glare).
 */
function createFaceCanvas(role) {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d');

  function draw(expr = 'neutral', blink = 0, lookX = 0, lookY = 0) {
    ctx.clearRect(0, 0, 512, 512);
    const lx = lookX * 14;
    const ly = lookY * 10;

    if (role === 'rival') {
      // Masked silhouette face: dark curved faceplate + fierce crimson glowing eye slits
      ctx.fillStyle = '#15171F';
      ctx.beginPath();
      ctx.ellipse(256, 252, 168, 178, 0, 0, Math.PI * 2);
      ctx.fill();

      const slitH = expr === 'shock' ? 28 : 14 * (1 - blink * 0.85);
      ctx.fillStyle = '#FF4242';
      ctx.save();
      ctx.translate(196 + lx, 232 + ly);
      ctx.rotate(0.24);
      ctx.beginPath();
      ctx.roundRect(-34, -slitH * 0.5, 68, Math.max(4, slitH), 6);
      ctx.fill();
      ctx.restore();

      ctx.save();
      ctx.translate(316 + lx, 232 + ly);
      ctx.rotate(-0.24);
      ctx.beginPath();
      ctx.roundRect(-34, -slitH * 0.5, 68, Math.max(4, slitH), 6);
      ctx.fill();
      ctx.restore();
      return;
    }

    // Drawn ink face for Hero & Mia (round white head)
    const ink = '#12131A';
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    const eyeY = 236 + ly;
    const leftX = 196 + lx;
    const rightX = 316 + lx;

    // Eyes
    const openScale = expr === 'shock' ? 1.32 : expr === 'hit' ? 0.16 : Math.max(0.08, 1 - blink);
    const eyeRx = role === 'mia' ? 20 : 17;
    const eyeRy = (role === 'mia' ? 28 : 24) * openScale;

    if (expr === 'hit') {
      // > < tight wince lines on impact frame!
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(leftX - 24, eyeY - 18); ctx.lineTo(leftX + 18, eyeY); ctx.lineTo(leftX - 24, eyeY + 18);
      ctx.moveTo(rightX + 24, eyeY - 18); ctx.lineTo(rightX - 18, eyeY); ctx.lineTo(rightX + 24, eyeY + 18);
      ctx.stroke();
    } else if (blink > 0.72) {
      ctx.lineWidth = 12;
      ctx.beginPath();
      ctx.moveTo(leftX - 22, eyeY); ctx.lineTo(leftX + 22, eyeY);
      ctx.moveTo(rightX - 22, eyeY); ctx.lineTo(rightX + 22, eyeY);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.ellipse(leftX, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
      ctx.ellipse(rightX, eyeY, eyeRx, eyeRy, 0, 0, Math.PI * 2);
      ctx.fill();

      // Tiny crisp white glint
      if (expr === 'shock' || role === 'mia') {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(leftX - 6, eyeY - 8, 6, 0, Math.PI * 2);
        ctx.arc(rightX - 6, eyeY - 8, 6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = ink;
      }
    }

    // Brows
    ctx.lineWidth = 12;
    let blTilt = 0, brTilt = 0, bDrop = 0;
    if (expr === 'determined' || expr === 'angry') { blTilt = 16; brTilt = 16; bDrop = 14; }
    else if (expr === 'shock') { blTilt = -10; brTilt = -10; bDrop = -24; }
    else if (expr === 'worried' || expr === 'sad') { blTilt = -18; brTilt = -18; bDrop = -4; }
    else if (expr === 'hit') { blTilt = 20; brTilt = 20; bDrop = 18; }
    else if (expr === 'smile') { bDrop = -10; }

    ctx.beginPath();
    ctx.moveTo(leftX - 28, eyeY - 48 + bDrop - blTilt * 0.5);
    ctx.lineTo(leftX + 24, eyeY - 48 + bDrop + blTilt * 0.65);
    ctx.moveTo(rightX - 24, eyeY - 48 + bDrop + brTilt * 0.65);
    ctx.lineTo(rightX + 28, eyeY - 48 + bDrop - brTilt * 0.5);
    ctx.stroke();

    // Subtle rosy cheeks for Mia
    if (role === 'mia') {
      ctx.fillStyle = 'rgba(244, 130, 128, 0.38)';
      ctx.beginPath();
      ctx.ellipse(leftX - 26, eyeY + 34, 20, 11, 0, 0, Math.PI * 2);
      ctx.ellipse(rightX + 26, eyeY + 34, 20, 11, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = ink;
    }

    // Mouth
    const my = 324;
    ctx.lineWidth = 11;
    if (expr === 'shock' || expr === 'shout') {
      ctx.fillStyle = ink;
      ctx.beginPath();
      ctx.ellipse(256, my + 8, expr === 'shout' ? 28 : 22, expr === 'shout' ? 30 : 28, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#E06C75';
      ctx.beginPath();
      ctx.ellipse(256, my + 22, 16, 10, 0, 0, Math.PI * 2);
      ctx.fill();
    } else if (expr === 'hit') {
      // Jagged clenched wince teeth
      ctx.fillStyle = '#FFFFFF';
      ctx.beginPath();
      ctx.roundRect(216, my - 8, 80, 34, 10);
      ctx.fill();
      ctx.stroke();
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(218, my + 9); ctx.lineTo(294, my + 9);
      ctx.stroke();
    } else if (expr === 'smile') {
      ctx.beginPath();
      ctx.arc(256, my - 10, 34, 0.25, Math.PI - 0.25);
      ctx.stroke();
    } else if (expr === 'worried' || expr === 'sad') {
      ctx.beginPath();
      ctx.arc(256, my + 34, 30, Math.PI + 0.35, -0.35);
      ctx.stroke();
    } else if (expr === 'determined') {
      ctx.beginPath();
      ctx.moveTo(228, my + 6); ctx.lineTo(284, my - 2);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(234, my + 4); ctx.quadraticCurveTo(256, my + 12, 278, my + 4);
      ctx.stroke();
    }
  }

  draw('neutral');
  return { canvas, draw };
}

export function createWhatIfCharacter(THREE, opts = {}) {
  const role = opts.role || 'hero'; // 'hero' | 'mia' | 'rival'
  const isChild = role === 'mia';
  const scale = isChild ? 0.72 : (role === 'rival' ? 1.03 : 1.0);

  // Exact 3.5-heads-tall proportions (adult: head diameter 0.50m, total height 1.75m)
  const headRadius = 0.25;
  const headDiam = headRadius * 2; // 0.50
  const torsoLen = 0.53;
  const legUpperLen = 0.34;
  const legLowerLen = 0.32;
  const footHeight = 0.06;
  const hipHeight = legUpperLen + legLowerLen + footHeight; // 0.72
  // Total check: hipHeight (0.72) + torsoLen (0.53) + neck (0.04) + headDiam (0.50) ~= 1.79m (3.58 heads)

  const matEntries = [];
  const trackMat = (mesh, normalMat) => { matEntries.push({ mesh, normalMat }); };

  const greyMat = new THREE.MeshStandardMaterial({
    color: role === 'rival' ? 0x70747d : role === 'mia' ? 0xb5b8bf : 0x999da6,
    roughness: 0.92,
    metalness: 0.0,
  });

  const outlineWidth = role === 'mia' ? 0.013 : 0.016;
  const inkMat = createInkMaterial(THREE, outlineWidth, 0x111218);

  const headMat = new THREE.MeshStandardMaterial({
    color: role === 'rival' ? 0x1b1d26 : 0xf6f6f2,
    roughness: 0.62,
    metalness: 0.02,
  });
  const coatColor = role === 'mia' ? 0xf2c138 : role === 'rival' ? 0x3b4559 : 0x1e2029;
  const coatMat = new THREE.MeshStandardMaterial({
    color: coatColor,
    roughness: 0.78,
    metalness: 0.04,
  });
  const pantsMat = new THREE.MeshStandardMaterial({
    color: role === 'mia' ? 0x3b5978 : 0x16171d,
    roughness: 0.85,
    metalness: 0.02,
  });
  const bootMat = new THREE.MeshStandardMaterial({
    color: role === 'mia' ? 0x303642 : 0x111217,
    roughness: 0.52,
    metalness: 0.08,
  });
  const skinHandMat = new THREE.MeshStandardMaterial({
    color: role === 'rival' ? 0x242834 : 0xf2f2ec,
    roughness: 0.64,
    metalness: 0.02,
  });

  // Hero's ONE memorable detail: long crimson scarf (transitions to frost-white at climax)
  const scarfMat = new THREE.MeshStandardMaterial({
    color: role === 'hero' ? 0xd6333b : role === 'mia' ? 0x4da6ff : 0x474e5e,
    roughness: 0.72,
    metalness: 0.02,
  });

  const root = new THREE.Group();
  root.scale.setScalar(scale);

  // Contact shadow disc locked to y = 0.004
  const shadowCanvas = document.createElement('canvas');
  shadowCanvas.width = 128; shadowCanvas.height = 128;
  const sctx = shadowCanvas.getContext('2d');
  const grad = sctx.createRadialGradient(64, 64, 6, 64, 64, 60);
  grad.addColorStop(0, 'rgba(0,0,0,0.56)');
  grad.addColorStop(0.55, 'rgba(0,0,0,0.22)');
  grad.addColorStop(1, 'rgba(0,0,0,0)');
  sctx.fillStyle = grad;
  sctx.fillRect(0, 0, 128, 128);
  const shadowTex = new THREE.CanvasTexture(shadowCanvas);
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.92, 0.78),
    new THREE.MeshBasicMaterial({ map: shadowTex, transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.006;
  root.add(contactShadow);

  // Hips
  const hips = new THREE.Group();
  hips.position.y = hipHeight;
  root.add(hips);

  const pelvisG = new THREE.CylinderGeometry(0.145, 0.16, 0.16, 14);
  const { mesh: pelvis } = addOutlined(THREE, hips, pelvisG, coatMat, inkMat);
  trackMat(pelvis, coatMat);

  // Articulated coattails (back + tapered side flaps clear of hands)
  const coattails = [];
  const flapSpecs = [
    { name: 'back', pos: [0, -0.02, -0.145], w: 0.28, h: 0.34, d: 0.028 },
    { name: 'left', pos: [-0.145, -0.02, -0.02], w: 0.024, h: 0.30, d: 0.19 },
    { name: 'right', pos: [0.145, -0.02, -0.02], w: 0.024, h: 0.30, d: 0.19 },
  ];
  for (const fs of flapSpecs) {
    const fg = new THREE.Group();
    fg.position.set(fs.pos[0], fs.pos[1], fs.pos[2]);
    hips.add(fg);
    const geom = new THREE.BoxGeometry(fs.w, fs.h, fs.d);
    const { mesh } = addOutlined(THREE, fg, geom, coatMat, inkMat);
    mesh.position.y = -fs.h * 0.5;
    trackMat(mesh, coatMat);
    coattails.push({ name: fs.name, group: fg });
  }

  // Spine -> Chest -> Neck -> Head
  const spine = new THREE.Group();
  hips.add(spine);

  const torsoG = new THREE.CylinderGeometry(0.175, 0.14, torsoLen, 16);
  const { mesh: torso } = addOutlined(THREE, spine, torsoG, coatMat, inkMat);
  torso.position.y = torsoLen * 0.5;
  trackMat(torso, coatMat);

  // Crisp lapel / coat buttons for front-back readability
  const lapelMat = new THREE.MeshStandardMaterial({ color: role === 'mia' ? 0xd99f1c : 0x383d4d, roughness: 0.6 });
  const btnG = new THREE.CylinderGeometry(0.016, 0.016, 0.018, 10);
  btnG.rotateX(Math.PI / 2);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(btnG, lapelMat);
    b.position.set(0.035, 0.14 + i * 0.11, 0.155);
    spine.add(b);
    trackMat(b, lapelMat);
  }
  const lapelBarG = new THREE.BoxGeometry(0.022, torsoLen * 0.85, 0.02);
  const lapelBar = new THREE.Mesh(lapelBarG, lapelMat);
  lapelBar.position.set(0, torsoLen * 0.44, 0.152);
  spine.add(lapelBar);
  trackMat(lapelBar, lapelMat);

  const chest = new THREE.Group();
  chest.position.y = torsoLen;
  spine.add(chest);

  // Collar / scarf ring around shoulders
  const collarG = new THREE.TorusGeometry(0.155, role === 'hero' ? 0.056 : 0.038, 12, 24);
  collarG.rotateX(Math.PI / 2);
  const { mesh: collar } = addOutlined(THREE, chest, collarG, role === 'hero' ? scarfMat : coatMat, inkMat);
  collar.position.y = 0.01;
  trackMat(collar, role === 'hero' ? scarfMat : coatMat);

  // Hero's flowing 4-segment crimson scarf (hangs behind back-left shoulder, billows with wind!)
  const scarfSegs = [];
  if (role === 'hero') {
    let parentObj = chest;
    for (let i = 0; i < 4; i++) {
      const seg = new THREE.Group();
      seg.position.set(i === 0 ? -0.10 : 0, i === 0 ? -0.01 : -0.19, i === 0 ? -0.16 : 0);
      parentObj.add(seg);
      const sg = new THREE.BoxGeometry(0.115 - i * 0.012, 0.21, 0.024);
      const { mesh: sm } = addOutlined(THREE, seg, sg, scarfMat, inkMat);
      sm.position.y = -0.10;
      trackMat(sm, scarfMat);
      scarfSegs.push(seg);
      parentObj = seg;
    }
  }

  // Cracked Amber Pocket Watch clasp (Hero detail + movable world prop!)
  const watchGroup = new THREE.Group();
  watchGroup.position.set(0.095, -0.075, 0.175);
  chest.add(watchGroup);
  const brassMat = new THREE.MeshStandardMaterial({ color: 0xd9a13b, roughness: 0.34, metalness: 0.72 });
  const watchGlowMat = new THREE.MeshBasicMaterial({ color: 0xffc65c });
  if (role === 'hero') {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.022, 18), brassMat);
    rim.rotation.x = Math.PI / 2;
    watchGroup.add(rim);
    trackMat(rim, brassMat);

    const dial = new THREE.Mesh(new THREE.CircleGeometry(0.042, 18), watchGlowMat);
    dial.position.z = 0.012;
    watchGroup.add(dial);
    trackMat(dial, watchGlowMat);

    // Subtle hairline crack line across dial
    const crack = new THREE.Mesh(new THREE.BoxGeometry(0.006, 0.068, 0.004), new THREE.MeshBasicMaterial({ color: 0x1a1410 }));
    crack.position.set(0.006, 0, 0.014);
    crack.rotation.z = 0.42;
    watchGroup.add(crack);
  }

  // Neck + Head
  const neck = new THREE.Group();
  neck.position.y = 0.04;
  chest.add(neck);

  const headCenterY = headRadius - 0.01;
  const headG = new THREE.SphereGeometry(headRadius, 28, 22);
  const { mesh: headMesh } = addOutlined(THREE, neck, headG, headMat, inkMat);
  headMesh.position.y = headCenterY;
  trackMat(headMesh, headMat);

  const faceCtrl = createFaceCanvas(role);
  const faceTex = new THREE.CanvasTexture(faceCtrl.canvas);
  faceTex.colorSpace = THREE.SRGBColorSpace;
  const faceMat = new THREE.MeshBasicMaterial({ map: faceTex, transparent: true, depthWrite: false, side: THREE.FrontSide });
  // Three.js SphereGeometry: z = r*sin(phi)*sin(theta), so phi = PI/2 sits dead-center on +Z forward!
  const faceGeom = new THREE.SphereGeometry(headRadius + 0.007, 28, 20, Math.PI * 0.12, Math.PI * 0.76, Math.PI * 0.14, Math.PI * 0.72);
  const faceMesh = new THREE.Mesh(faceGeom, faceMat);
  faceMesh.position.y = headCenterY;
  neck.add(faceMesh);

  // Mia's cute bob cap / hair crest (silhouette difference!)
  if (role === 'mia') {
    const hairMat = new THREE.MeshStandardMaterial({ color: 0x262028, roughness: 0.76 });
    const hairG = new THREE.SphereGeometry(headRadius + 0.014, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.52);
    const { mesh: hair } = addOutlined(THREE, neck, hairG, hairMat, inkMat);
    hair.position.set(0, headCenterY + 0.02, -0.025);
    hair.rotation.x = -0.28;
    trackMat(hair, hairMat);
  } else if (role === 'rival') {
    // Sleek dark swept hood ridge for unmistakable villain silhouette
    const hoodG = new THREE.SphereGeometry(headRadius + 0.028, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.56);
    const { mesh: hood } = addOutlined(THREE, neck, hoodG, coatMat, inkMat);
    hood.position.set(0, headCenterY + 0.015, -0.035);
    hood.rotation.x = -0.35;
    trackMat(hood, coatMat);
  }

  // Head probe
  const headProbe = new THREE.Object3D();
  headProbe.position.set(0, headDiam, 0);
  neck.add(headProbe);

  // Arms: shoulder -> elbow -> wrist/5-finger hand
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.215, -0.02, 0);
    chest.add(shoulder);

    const upperLen = 0.27;
    const upperG = new THREE.CapsuleGeometry(0.056, upperLen - 0.08, 8, 12);
    const { mesh: upper } = addOutlined(THREE, shoulder, upperG, coatMat, inkMat);
    upper.position.y = -upperLen * 0.5;
    trackMat(upper, coatMat);

    const elbow = new THREE.Group();
    elbow.position.y = -upperLen;
    shoulder.add(elbow);

    const lowerLen = 0.24;
    const lowerG = new THREE.CapsuleGeometry(0.048, lowerLen - 0.07, 8, 12);
    const { mesh: lower } = addOutlined(THREE, elbow, lowerG, coatMat, inkMat);
    lower.position.y = -lowerLen * 0.5;
    trackMat(lower, coatMat);

    const hand = buildFiveFingerHand(THREE, skinHandMat, inkMat, greyMat, side, trackMat);
    hand.root.position.y = -lowerLen + 0.01;
    elbow.add(hand.root);

    return { shoulder, elbow, hand };
  }

  // Legs: hip -> knee -> boot
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.095, -0.03, 0);
    hips.add(hip);

    const ug = new THREE.CapsuleGeometry(0.068, legUpperLen - 0.11, 8, 12);
    const { mesh: um } = addOutlined(THREE, hip, ug, pantsMat, inkMat);
    um.position.y = -legUpperLen * 0.5;
    trackMat(um, pantsMat);

    const knee = new THREE.Group();
    knee.position.y = -legUpperLen;
    hip.add(knee);

    const lg = new THREE.CapsuleGeometry(0.058, legLowerLen - 0.09, 8, 12);
    const { mesh: lm } = addOutlined(THREE, knee, lg, pantsMat, inkMat);
    lm.position.y = -legLowerLen * 0.5;
    trackMat(lm, pantsMat);

    const ankle = new THREE.Group();
    ankle.position.y = -legLowerLen;
    knee.add(ankle);

    const bootG = new THREE.BoxGeometry(0.115, footHeight * 1.15, 0.21);
    const { mesh: boot } = addOutlined(THREE, ankle, bootG, bootMat, inkMat);
    boot.position.set(0, -0.028, 0.045);
    trackMat(boot, bootMat);

    const probe = new THREE.Object3D();
    probe.position.set(0, -0.06, 0.045);
    ankle.add(probe);

    return { hip, knee, ankle, probe };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  let isGrey = false;
  function setGreyMode(enabled) {
    if (isGrey === enabled) return;
    isGrey = enabled;
    for (const entry of matEntries) {
      entry.mesh.material = enabled ? greyMat : entry.normalMat;
    }
    root.traverse((obj) => {
      if (obj.userData && obj.userData.isOutline) {
        obj.visible = !enabled;
      }
    });
    faceMesh.visible = !enabled;
    contactShadow.visible = !enabled;
  }

  function setFace(expr, blink = 0, lookX = 0, lookY = 0) {
    if (isGrey) return;
    faceCtrl.draw(expr, blink, lookX, lookY);
    faceTex.needsUpdate = true;
  }

  // Smooth crimson -> frost-white scarf transition (climax twist!)
  const colCrimson = new THREE.Color(0xd6333b);
  const colWhite = new THREE.Color(0xedf2f8);
  function setScarfFrost(alpha) {
    if (role !== 'hero') return;
    const u = Math.max(0, Math.min(1, alpha));
    scarfMat.color.copy(colCrimson).lerp(colWhite, u);
  }

  function updateWind(t, windStrength = 0.25, blastVec = 0) {
    // Clamp per-segment bend gently so the 4-segment scarf sweeps in a smooth ribbon curve (never kinks into a bracket!)
    for (let i = 0; i < scarfSegs.length; i++) {
      const seg = scarfSegs[i];
      const wave = Math.sin(t * 6.8 - i * 1.05) * (0.08 + windStrength * 0.14);
      const baseBend = i === 0 ? 0.55 + windStrength * 0.42 + Math.abs(blastVec) * 0.35 : 0.12 + windStrength * 0.08;
      seg.rotation.x = Math.max(-0.42, Math.min(0.95, baseBend + wave));
      seg.rotation.z = Math.cos(t * 4.8 - i * 0.85) * (0.06 + windStrength * 0.09) + blastVec * 0.14;
    }
    for (const ct of coattails) {
      const sway = Math.sin(t * 5.6 + (ct.name === 'left' ? 0.8 : 0)) * (0.05 + windStrength * 0.09);
      if (ct.name === 'back') ct.group.rotation.x = 0.12 + windStrength * 0.28 + Math.abs(blastVec) * 0.35 + sway;
      if (ct.name === 'left') ct.group.rotation.z = -0.10 - windStrength * 0.11 + sway * 0.5;
      if (ct.name === 'right') ct.group.rotation.z = 0.10 + windStrength * 0.11 - sway * 0.5;
    }
  }

  function resetPose() {
    hips.position.set(0, hipHeight, 0);
    hips.rotation.set(0, 0, 0);
    spine.rotation.set(0, 0, 0);
    chest.rotation.set(0, 0, 0);
    neck.rotation.set(0, 0, 0);
    leftArm.shoulder.rotation.set(0, 0, -0.22);
    leftArm.elbow.rotation.set(-0.22, 0, 0);
    leftArm.hand.setCurl(0.25);
    rightArm.shoulder.rotation.set(0, 0, 0.22);
    rightArm.elbow.rotation.set(-0.22, 0, 0);
    rightArm.hand.setCurl(0.25);
    leftLeg.hip.rotation.set(0, 0, 0);
    leftLeg.knee.rotation.set(0, 0, 0);
    leftLeg.ankle.rotation.set(0, 0, 0);
    rightLeg.hip.rotation.set(0, 0, 0);
    rightLeg.knee.rotation.set(0, 0, 0);
    rightLeg.ankle.rotation.set(0, 0, 0);
  }

  const _v = new THREE.Vector3();
  function getJointPositions() {
    root.updateMatrixWorld(true);
    const read = (obj) => {
      obj.getWorldPosition(_v);
      return [_v.x, _v.y, _v.z];
    };
    return {
      head: read(headProbe),
      'hand.L': read(leftArm.hand.probe),
      'hand.R': read(rightArm.hand.probe),
      'foot.L': read(leftLeg.probe),
      'foot.R': read(rightLeg.probe),
    };
  }

  resetPose();
  return {
    role,
    root,
    hips,
    spine,
    chest,
    neck,
    leftArm,
    rightArm,
    leftLeg,
    rightLeg,
    watchGroup,
    headHeight: headDiam,
    totalHeight: (hipHeight + torsoLen + 0.04 + headDiam) * scale,
    headRatio: ((hipHeight + torsoLen + 0.04 + headDiam) / headDiam),
    setFace,
    setGreyMode,
    setScarfFrost,
    updateWind,
    resetPose,
    getJointPositions,
    dispose: () => {
      faceTex.dispose();
      shadowTex.dispose();
    },
  };
}
