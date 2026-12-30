/**
 * Urban Clay Diorama — Reusable 3D Explainer Graphics & Miniature Vehicles.
 * Matches us1.mp4 & us2.mp4: glowing cyan ground rings, navy/gold rounded HUD cards,
 * detailed miniature Philippine jeepneys, commuter buses, and sedans.
 */

function makeRoundedRectPath(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function makeMiniShadow(THREE, w, d) {
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 30);
  g.addColorStop(0.0, 'rgba(10,12,18,0.48)');
  g.addColorStop(1.0, 'rgba(10,12,18,0.0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  const tex = new THREE.CanvasTexture(c);
  const m = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
  );
  m.rotation.x = -Math.PI / 2;
  m.position.y = 0.004;
  return m;
}

/**
 * Glowing cyan concentric ground ring (us1 frame_001).
 */
export function createHoloRing(THREE, { radius = 1.65, color = 0x4ce0ff } = {}) {
  const group = new THREE.Group();

  const outerRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.94, radius, 64),
    new THREE.MeshBasicMaterial({
      color,
      transparent: true,
      opacity: 0.92,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  outerRing.rotation.x = -Math.PI / 2;
  group.add(outerRing);

  const glowDisc = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.55, radius * 0.95, 64),
    new THREE.MeshBasicMaterial({
      color: 0x2ba4e8,
      transparent: true,
      opacity: 0.22,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  glowDisc.rotation.x = -Math.PI / 2;
  glowDisc.position.y = 0.002;
  group.add(glowDisc);

  const innerRing = new THREE.Mesh(
    new THREE.RingGeometry(radius * 0.52, radius * 0.56, 64),
    new THREE.MeshBasicMaterial({
      color: 0xbff4ff,
      transparent: true,
      opacity: 0.65,
      side: THREE.DoubleSide,
      depthWrite: false,
    })
  );
  innerRing.rotation.x = -Math.PI / 2;
  innerRing.position.y = 0.004;
  group.add(innerRing);

  group.userData.update = (t = 0) => {
    const pulse = 1 + Math.sin(t * 2.8) * 0.025;
    outerRing.scale.set(pulse, pulse, 1);
    glowDisc.material.opacity = 0.16 + 0.08 * Math.sin(t * 2.8);
  };
  return group;
}

/**
 * Dark-navy (#172536) rounded-pill 3D status card with yellow-gold (#F2C94C) accents/bars.
 */
export function createHudCard(
  THREE,
  {
    title = 'KONSEPTO: SPONGE CITY',
    subtitle = '',
    valueText = '',
    progress = null,
    accentHex = '#F2C94C',
    badge = 'icon',
    dashedBorder = false,
    width = 1.68,
    height = 0.44,
  } = {}
) {
  const cw = 640;
  const ch = Math.round(cw * (height / width));
  const canvas = document.createElement('canvas');
  canvas.width = cw;
  canvas.height = ch;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, cw, ch);

  const pad = 10;
  const radius = progress !== null || subtitle ? 26 : (ch - pad * 2) / 2;

  makeRoundedRectPath(ctx, pad, pad, cw - pad * 2, ch - pad * 2, radius);
  ctx.fillStyle = 'rgba(23, 37, 54, 0.94)';
  ctx.fill();

  ctx.lineWidth = dashedBorder ? 5 : 3;
  ctx.strokeStyle = dashedBorder ? accentHex : 'rgba(130, 175, 215, 0.35)';
  if (dashedBorder) ctx.setLineDash([12, 8]);
  ctx.stroke();
  ctx.setLineDash([]);

  let textX = pad + 34;
  if (badge === 'icon') {
    const cx = pad + 48;
    const cy = ch / 2;
    ctx.beginPath();
    ctx.arc(cx, cy, 18, 0, Math.PI * 2);
    ctx.strokeStyle = accentHex;
    ctx.lineWidth = 4;
    ctx.setLineDash([6, 5]);
    ctx.stroke();
    ctx.setLineDash([]);
    textX = pad + 84;
  }

  ctx.textBaseline = 'middle';
  if (subtitle || progress !== null) {
    ctx.fillStyle = accentHex;
    ctx.font = 'bold 26px "Segoe UI", Arial, sans-serif';
    ctx.fillText(title, textX, 46);

    if (valueText) {
      ctx.fillStyle = '#FFFFFF';
      ctx.font = 'bold 34px "Segoe UI", Arial, sans-serif';
      const tw = ctx.measureText(valueText).width;
      ctx.fillText(valueText, cw - pad - 30 - tw, 46);
    }

    if (progress !== null) {
      const bx = textX;
      const by = ch - 46;
      const bw = cw - textX - pad - 32;
      const bh = 18;
      makeRoundedRectPath(ctx, bx, by, bw, bh, 9);
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fill();
      makeRoundedRectPath(ctx, bx, by, Math.max(16, bw * Math.max(0, Math.min(1, progress))), bh, 9);
      ctx.fillStyle = accentHex;
      ctx.fill();
    } else if (subtitle) {
      ctx.fillStyle = '#DDE6EF';
      ctx.font = '500 22px "Segoe UI", Arial, sans-serif';
      ctx.fillText(subtitle, textX, ch - 42);
    }
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.font = 'bold 31px "Segoe UI", Arial, sans-serif';
    ctx.fillText(title, textX, ch / 2 + 2);
    if (valueText) {
      ctx.fillStyle = accentHex;
      ctx.font = 'bold 32px "Segoe UI", Arial, sans-serif';
      const tw = ctx.measureText(valueText).width;
      ctx.fillText(valueText, cw - pad - 34 - tw, ch / 2 + 2);
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 4;
  tex.needsUpdate = true;

  const mat = new THREE.MeshBasicMaterial({
    map: tex,
    transparent: true,
    side: THREE.DoubleSide,
    depthTest: true,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), mat);
  mesh.userData.canvasTexture = tex;
  return mesh;
}

/**
 * Authentic miniature Philippine Jeepney (us2 frame_004):
 * beveled hood, chrome grille + headlights + bumper, slanted windshield w/ frame,
 * colorful livery stripe, open passenger side windows w/ roof pillars, roof rack rails.
 */
export function createMiniJeepney(
  THREE,
  { bodyColor = 0xe8b923, stripeColor = 0x26549a, accentColor = 0xd44034, roofColor = 0xdde1e5, scale = 1 } = {}
) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.42, metalness: 0.14, envMapIntensity: 0.55 });
  const stripeMat = new THREE.MeshStandardMaterial({ color: stripeColor, roughness: 0.46, metalness: 0.1 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.44, metalness: 0.1 });
  const roofMat = new THREE.MeshStandardMaterial({ color: roofColor, roughness: 0.36, metalness: 0.32, envMapIntensity: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e2c3a,
    emissive: 0xffd27a,
    emissiveIntensity: 0.25,
    roughness: 0.12,
    metalness: 0.2,
    envMapIntensity: 0.95,
  });
  const interiorMat = new THREE.MeshStandardMaterial({
    color: 0x453b32,
    emissive: 0xffbe68,
    emissiveIntensity: 0.45,
    roughness: 0.85,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.92, envMapIntensity: 0.15 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xe2e6ec, roughness: 0.18, metalness: 0.88, envMapIntensity: 1.0 });
  const lampMat = new THREE.MeshBasicMaterial({ color: 0xfff4cf });
  const tailMat = new THREE.MeshBasicMaterial({ color: 0xe03d32 });

  g.add(makeMiniShadow(THREE, 0.23 * scale, 0.52 * scale));

  // Main lower passenger body
  const hull = new THREE.Mesh(new THREE.BoxGeometry(0.165 * scale, 0.082 * scale, 0.32 * scale), bodyMat);
  hull.position.set(0, 0.068 * scale, -0.055 * scale);
  hull.castShadow = true;
  hull.receiveShadow = true;
  g.add(hull);

  // Dual livery stripes on both sides
  const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.169 * scale, 0.02 * scale, 0.318 * scale), stripeMat);
  stripe1.position.set(0, 0.072 * scale, -0.055 * scale);
  g.add(stripe1);
  const stripe2 = new THREE.Mesh(new THREE.BoxGeometry(0.17 * scale, 0.011 * scale, 0.318 * scale), accentMat);
  stripe2.position.set(0, 0.05 * scale, -0.055 * scale);
  g.add(stripe2);

  // Rounded/tapered front hood
  const hoodBase = new THREE.Mesh(new THREE.BoxGeometry(0.152 * scale, 0.076 * scale, 0.135 * scale), bodyMat);
  hoodBase.position.set(0, 0.065 * scale, 0.145 * scale);
  hoodBase.castShadow = true;
  g.add(hoodBase);
  const hoodTop = new THREE.Mesh(new THREE.CylinderGeometry(0.072 * scale, 0.075 * scale, 0.132 * scale, 12), bodyMat);
  hoodTop.rotation.x = Math.PI / 2;
  hoodTop.scale.set(1.02, 1.0, 0.34);
  hoodTop.position.set(0, 0.104 * scale, 0.144 * scale);
  hoodTop.castShadow = true;
  g.add(hoodTop);
  const hoodStripe = new THREE.Mesh(new THREE.BoxGeometry(0.042 * scale, 0.008 * scale, 0.125 * scale), accentMat);
  hoodStripe.position.set(0, 0.128 * scale, 0.145 * scale);
  g.add(hoodStripe);

  // Chrome front grille slats + bumper + twin round headlights
  const grille = new THREE.Mesh(new THREE.BoxGeometry(0.122 * scale, 0.046 * scale, 0.014 * scale), chromeMat);
  grille.position.set(0, 0.074 * scale, 0.214 * scale);
  g.add(grille);
  const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(0.1 * scale, 0.036 * scale, 0.016 * scale), new THREE.MeshBasicMaterial({ color: 0x22262c }));
  grilleBack.position.set(0, 0.074 * scale, 0.215 * scale);
  g.add(grilleBack);
  for (let i = -2; i <= 2; i++) {
    const slat = new THREE.Mesh(new THREE.BoxGeometry(0.008 * scale, 0.038 * scale, 0.018 * scale), chromeMat);
    slat.position.set(i * 0.02 * scale, 0.074 * scale, 0.215 * scale);
    g.add(slat);
  }
  const bumper = new THREE.Mesh(new THREE.BoxGeometry(0.168 * scale, 0.016 * scale, 0.02 * scale), chromeMat);
  bumper.position.set(0, 0.04 * scale, 0.22 * scale);
  g.add(bumper);
  for (const dir of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.CylinderGeometry(0.013 * scale, 0.013 * scale, 0.012 * scale, 12), lampMat);
    hl.rotation.x = Math.PI / 2;
    hl.position.set(dir * 0.058 * scale, 0.076 * scale, 0.216 * scale);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.02 * scale, 0.016 * scale, 0.008 * scale), tailMat);
    tl.position.set(dir * 0.06 * scale, 0.062 * scale, -0.216 * scale);
    g.add(tl);
  }

  // Open passenger interior core glowing warmly
  const core = new THREE.Mesh(new THREE.BoxGeometry(0.132 * scale, 0.06 * scale, 0.26 * scale), interiorMat);
  core.position.set(0, 0.138 * scale, -0.06 * scale);
  g.add(core);

  // Slanted front windshield w/ frame
  const wsFrame = new THREE.Group();
  wsFrame.position.set(0, 0.138 * scale, 0.088 * scale);
  wsFrame.rotation.x = -0.26;
  const wsPane = new THREE.Mesh(new THREE.BoxGeometry(0.148 * scale, 0.062 * scale, 0.01 * scale), glassMat);
  wsFrame.add(wsPane);
  const wsTop = new THREE.Mesh(new THREE.BoxGeometry(0.162 * scale, 0.012 * scale, 0.014 * scale), chromeMat);
  wsTop.position.y = 0.032 * scale;
  wsFrame.add(wsTop);
  g.add(wsFrame);

  // Side roof pillars framing open jeepney windows
  for (const z of [0.06, -0.06, -0.195]) {
    for (const dir of [-1, 1]) {
      const pil = new THREE.Mesh(new THREE.BoxGeometry(0.012 * scale, 0.072 * scale, 0.014 * scale), roofMat);
      pil.position.set(dir * 0.075 * scale, 0.142 * scale, z * scale);
      g.add(pil);
    }
  }

  // Rounded-edge roof + chrome roof rack rails
  const roof = new THREE.Mesh(new THREE.BoxGeometry(0.168 * scale, 0.018 * scale, 0.305 * scale), roofMat);
  roof.position.set(0, 0.182 * scale, -0.062 * scale);
  roof.castShadow = true;
  g.add(roof);
  const roofCrown = new THREE.Mesh(new THREE.BoxGeometry(0.142 * scale, 0.012 * scale, 0.285 * scale), bodyMat);
  roofCrown.position.set(0, 0.194 * scale, -0.062 * scale);
  g.add(roofCrown);
  for (const dir of [-1, 1]) {
    const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.004 * scale, 0.004 * scale, 0.26 * scale, 6), chromeMat);
    rail.rotation.x = Math.PI / 2;
    rail.position.set(dir * 0.068 * scale, 0.205 * scale, -0.062 * scale);
    g.add(rail);
  }

  // Wheels w/ chrome hubcaps
  const wheelGeo = new THREE.CylinderGeometry(0.031 * scale, 0.031 * scale, 0.022 * scale, 14);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.015 * scale, 0.015 * scale, 0.024 * scale, 12);
  hubGeo.rotateZ(Math.PI / 2);
  for (const z of [-0.125, 0.135]) {
    for (const x of [-0.082, 0.082]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(x * scale, 0.031 * scale, z * scale);
      g.add(w);
      const h = new THREE.Mesh(hubGeo, chromeMat);
      h.position.set(x * scale, 0.031 * scale, z * scale);
      g.add(h);
    }
  }
  return g;
}

/**
 * Detailed miniature commuter bus / modern PUV with recessed windows, windshields, lamps & shadow.
 */
export function createMiniBus(
  THREE,
  { bodyColor = 0xe6e7e2, accentColor = 0x2d6aa3, scale = 1 } = {}
) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.48, metalness: 0.08, envMapIntensity: 0.4 });
  const accentMat = new THREE.MeshStandardMaterial({ color: accentColor, roughness: 0.45 });
  const glassMat = new THREE.MeshStandardMaterial({
    color: 0x1e2c3a,
    emissive: 0xffd584,
    emissiveIntensity: 0.28,
    roughness: 0.12,
    envMapIntensity: 0.95,
  });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.92, envMapIntensity: 0.15 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdce0e6, roughness: 0.22, metalness: 0.8 });

  g.add(makeMiniShadow(THREE, 0.26 * scale, 0.64 * scale));

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.192 * scale, 0.175 * scale, 0.56 * scale), bodyMat);
  body.position.set(0, 0.118 * scale, 0);
  body.castShadow = true;
  g.add(body);

  // Side recessed window panes separated by mullions
  for (let i = -2; i <= 2; i++) {
    const win = new THREE.Mesh(new THREE.BoxGeometry(0.196 * scale, 0.056 * scale, 0.085 * scale), glassMat);
    win.position.set(0, 0.146 * scale, i * 0.102 * scale);
    g.add(win);
  }
  // Front & rear windshields
  const fws = new THREE.Mesh(new THREE.BoxGeometry(0.168 * scale, 0.068 * scale, 0.01 * scale), glassMat);
  fws.position.set(0, 0.14 * scale, 0.282 * scale);
  g.add(fws);
  const rws = new THREE.Mesh(new THREE.BoxGeometry(0.156 * scale, 0.052 * scale, 0.01 * scale), glassMat);
  rws.position.set(0, 0.148 * scale, -0.282 * scale);
  g.add(rws);

  const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.196 * scale, 0.024 * scale, 0.562 * scale), accentMat);
  stripe.position.set(0, 0.074 * scale, 0);
  g.add(stripe);

  // Headlights & taillights
  for (const dir of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.028 * scale, 0.016 * scale, 0.01 * scale), new THREE.MeshBasicMaterial({ color: 0xfff3cb }));
    hl.position.set(dir * 0.068 * scale, 0.064 * scale, 0.282 * scale);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.028 * scale, 0.018 * scale, 0.01 * scale), new THREE.MeshBasicMaterial({ color: 0xe03d32 }));
    tl.position.set(dir * 0.068 * scale, 0.064 * scale, -0.282 * scale);
    g.add(tl);
  }

  for (const z of [-0.14, 0.08]) {
    const pod = new THREE.Mesh(new THREE.BoxGeometry(0.115 * scale, 0.02 * scale, 0.125 * scale), bodyMat);
    pod.position.set(0, 0.214 * scale, z * scale);
    g.add(pod);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.032 * scale, 0.032 * scale, 0.024 * scale, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.016 * scale, 0.016 * scale, 0.026 * scale, 10);
  hubGeo.rotateZ(Math.PI / 2);
  for (const z of [-0.18, 0.16]) {
    for (const x of [-0.096, 0.096]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(x * scale, 0.032 * scale, z * scale);
      g.add(w);
      const h = new THREE.Mesh(hubGeo, chromeMat);
      h.position.set(x * scale, 0.032 * scale, z * scale);
      g.add(h);
    }
  }
  return g;
}

/**
 * Detailed miniature commuter sedan with cabin, windshields, lamps & ground contact shadow.
 */
export function createMiniCar(THREE, { bodyColor = 0xc9423a, scale = 1 } = {}) {
  const g = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: bodyColor, roughness: 0.36, metalness: 0.22, envMapIntensity: 0.65 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e2c3a, roughness: 0.12, metalness: 0.25, envMapIntensity: 1.0 });
  const tireMat = new THREE.MeshStandardMaterial({ color: 0x1a1c20, roughness: 0.92, envMapIntensity: 0.15 });
  const chromeMat = new THREE.MeshStandardMaterial({ color: 0xdce0e6, roughness: 0.24, metalness: 0.8 });

  g.add(makeMiniShadow(THREE, 0.19 * scale, 0.34 * scale));

  const base = new THREE.Mesh(new THREE.BoxGeometry(0.144 * scale, 0.052 * scale, 0.295 * scale), bodyMat);
  base.position.set(0, 0.044 * scale, 0);
  base.castShadow = true;
  g.add(base);

  const cabin = new THREE.Mesh(new THREE.BoxGeometry(0.126 * scale, 0.044 * scale, 0.15 * scale), bodyMat);
  cabin.position.set(0, 0.088 * scale, -0.015 * scale);
  cabin.castShadow = true;
  g.add(cabin);

  // Dark window band around cabin
  const glassBand = new THREE.Mesh(new THREE.BoxGeometry(0.13 * scale, 0.028 * scale, 0.128 * scale), glassMat);
  glassBand.position.set(0, 0.086 * scale, -0.015 * scale);
  g.add(glassBand);
  const fws = new THREE.Mesh(new THREE.BoxGeometry(0.112 * scale, 0.03 * scale, 0.012 * scale), glassMat);
  fws.position.set(0, 0.086 * scale, 0.06 * scale);
  fws.rotation.x = -0.35;
  g.add(fws);
  const rws = new THREE.Mesh(new THREE.BoxGeometry(0.112 * scale, 0.028 * scale, 0.012 * scale), glassMat);
  rws.position.set(0, 0.086 * scale, -0.09 * scale);
  rws.rotation.x = 0.35;
  g.add(rws);

  // Headlights & taillights
  for (const dir of [-1, 1]) {
    const hl = new THREE.Mesh(new THREE.BoxGeometry(0.026 * scale, 0.014 * scale, 0.008 * scale), new THREE.MeshBasicMaterial({ color: 0xfff3cb }));
    hl.position.set(dir * 0.048 * scale, 0.048 * scale, 0.148 * scale);
    g.add(hl);
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.026 * scale, 0.014 * scale, 0.008 * scale), new THREE.MeshBasicMaterial({ color: 0xe03d32 }));
    tl.position.set(dir * 0.048 * scale, 0.048 * scale, -0.148 * scale);
    g.add(tl);
  }

  const wheelGeo = new THREE.CylinderGeometry(0.023 * scale, 0.023 * scale, 0.02 * scale, 12);
  wheelGeo.rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.011 * scale, 0.011 * scale, 0.022 * scale, 10);
  hubGeo.rotateZ(Math.PI / 2);
  for (const z of [-0.085, 0.085]) {
    for (const x of [-0.072, 0.072]) {
      const w = new THREE.Mesh(wheelGeo, tireMat);
      w.position.set(x * scale, 0.023 * scale, z * scale);
      g.add(w);
      const h = new THREE.Mesh(hubGeo, chromeMat);
      h.position.set(x * scale, 0.023 * scale, z * scale);
      g.add(h);
    }
  }
  return g;
}
