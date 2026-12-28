/**
 * Engine-agnostic Three.js 3D Stickman reference module.
 * Contract: export createScene({ THREE, width, height }) -> { scene, camera, renderAt, meta }
 * All motion is a pure, deterministic function of time `t` (seconds).
 */

function makeCapsuleSegment(THREE, length, radius, material) {
  const geom = new THREE.CapsuleGeometry(radius, Math.max(0.01, length - radius * 2), 8, 16);
  const mesh = new THREE.Mesh(geom, material);
  mesh.position.y = -length / 2;
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

export function createStickmanRig(THREE, opts = {}) {
  const bodyColor = opts.bodyColor ?? 0xf4f4f6;
  const accentColor = opts.accentColor ?? 0x2563eb;
  const limbR = opts.limbRadius ?? 0.055;

  const bodyMat = new THREE.MeshStandardMaterial({
    color: bodyColor,
    roughness: 0.62,
    metalness: 0.05,
  });
  const accentMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    roughness: 0.45,
    metalness: 0.1,
  });

  const root = new THREE.Group();

  // Proportions (total height ~1.78 units, floor at y = 0)
  const legUpperLen = 0.44;
  const legLowerLen = 0.44;
  const footRadius = 0.06;
  const hipHeight = legUpperLen + legLowerLen + footRadius; // 0.94

  const hips = new THREE.Group();
  hips.position.y = hipHeight;
  root.add(hips);

  const pelvisMesh = new THREE.Mesh(new THREE.SphereGeometry(limbR * 1.45, 16, 12), bodyMat);
  pelvisMesh.castShadow = true;
  hips.add(pelvisMesh);

  // Spine -> Chest -> Neck -> Head
  const spine = new THREE.Group();
  hips.add(spine);
  const torsoLen = 0.48;
  const torsoMesh = new THREE.Mesh(new THREE.CapsuleGeometry(limbR * 1.35, torsoLen - limbR * 2, 8, 16), bodyMat);
  torsoMesh.position.y = torsoLen / 2;
  torsoMesh.castShadow = true;
  spine.add(torsoMesh);

  // Accent chest band / tie marker
  const tieMesh = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.24, 0.03), accentMat);
  tieMesh.position.set(0, torsoLen * 0.56, limbR * 1.3);
  tieMesh.castShadow = true;
  spine.add(tieMesh);

  const chest = new THREE.Group();
  chest.position.y = torsoLen;
  spine.add(chest);

  const neck = new THREE.Group();
  neck.position.y = 0.06;
  chest.add(neck);

  const headRadius = 0.175;
  const headMesh = new THREE.Mesh(new THREE.SphereGeometry(headRadius, 24, 20), bodyMat);
  headMesh.position.y = headRadius + 0.02;
  headMesh.castShadow = true;
  neck.add(headMesh);

  // Minimalist expressive eyes
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x111318, roughness: 0.3 });
  const leftEye = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), eyeMat);
  leftEye.position.set(-0.055, headRadius + 0.04, headRadius * 0.9);
  const rightEye = leftEye.clone();
  rightEye.position.x = 0.055;
  neck.add(leftEye, rightEye);

  // Arms (FK: shoulder -> elbow -> hand)
  function buildArm(side) {
    const shoulder = new THREE.Group();
    shoulder.position.set(side * 0.16, -0.02, 0);
    chest.add(shoulder);

    const upperLen = 0.30;
    shoulder.add(makeCapsuleSegment(THREE, upperLen, limbR * 0.9, bodyMat));

    const elbow = new THREE.Group();
    elbow.position.y = -upperLen;
    shoulder.add(elbow);

    const lowerLen = 0.28;
    elbow.add(makeCapsuleSegment(THREE, lowerLen, limbR * 0.85, bodyMat));

    const hand = new THREE.Mesh(new THREE.SphereGeometry(limbR * 1.05, 12, 10), bodyMat);
    hand.position.y = -lowerLen;
    hand.castShadow = true;
    elbow.add(hand);

    return { shoulder, elbow, hand };
  }

  // Legs (FK: hip -> knee -> foot)
  function buildLeg(side) {
    const hip = new THREE.Group();
    hip.position.set(side * 0.11, 0, 0);
    hips.add(hip);

    hip.add(makeCapsuleSegment(THREE, legUpperLen, limbR, bodyMat));

    const knee = new THREE.Group();
    knee.position.y = -legUpperLen;
    hip.add(knee);

    knee.add(makeCapsuleSegment(THREE, legLowerLen, limbR * 0.92, bodyMat));

    const foot = new THREE.Mesh(new THREE.CapsuleGeometry(footRadius * 0.78, 0.09, 6, 12), accentMat);
    foot.rotation.x = Math.PI / 2;
    foot.position.set(0, -legLowerLen - footRadius * 0.35, 0.05);
    foot.castShadow = true;
    knee.add(foot);

    return { hip, knee, foot };
  }

  const leftArm = buildArm(-1);
  const rightArm = buildArm(1);
  const leftLeg = buildLeg(-1);
  const rightLeg = buildLeg(1);

  return {
    root,
    joints: { hips, spine, chest, neck, leftArm, rightArm, leftLeg, rightLeg },
    hipHeight,
  };
}

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x131722);
  scene.fog = new THREE.Fog(0x131722, 6, 16);

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 50);

  // Studio 3-point lighting
  const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e293b, 0.85);
  scene.add(hemi);

  const key = new THREE.DirectionalLight(0xfff7ed, 2.2);
  key.position.set(2.6, 4.5, 3.2);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.near = 0.5;
  key.shadow.camera.far = 15;
  key.shadow.camera.left = -2.5;
  key.shadow.camera.right = 2.5;
  key.shadow.camera.top = 2.5;
  key.shadow.camera.bottom = -2.5;
  key.shadow.bias = -0.0005;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x60a5fa, 1.3);
  rim.position.set(-2.8, 2.6, -2.5);
  scene.add(rim);

  // Ground plane at y = 0
  const floor = new THREE.Mesh(
    new THREE.CircleGeometry(8, 48),
    new THREE.MeshStandardMaterial({ color: 0x1e2433, roughness: 0.88, metalness: 0.05 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  const grid = new THREE.GridHelper(8, 16, 0x334155, 0x1f2937);
  grid.position.y = 0.002;
  scene.add(grid);

  const stickman = createStickmanRig(THREE);
  scene.add(stickman.root);

  const presets = {
    front: { pos: [0, 1.1, 3.6], target: [0, 0.95, 0] },
    'three-quarter': { pos: [2.1, 1.35, 3.0], target: [0, 0.95, 0] },
    side: { pos: [3.5, 1.1, 0], target: [0, 0.95, 0] },
    top: { pos: [0, 4.0, 1.2], target: [0, 0.8, 0] },
  };

  function renderAt(t = 0, opts = {}) {
    const preset = opts.cameraPreset || 'shot';
    const { hips, spine, neck, leftArm, rightArm, leftLeg, rightLeg } = stickman.joints;

    // Deterministic friendly wave + weight shift
    const phase = t * Math.PI * 1.4;
    hips.position.y = stickman.hipHeight + Math.abs(Math.sin(phase)) * 0.025;
    hips.rotation.y = Math.sin(t * 1.1) * 0.14;
    spine.rotation.z = Math.sin(t * 1.5) * 0.05;
    neck.rotation.y = Math.sin(t * 1.3) * 0.18;
    neck.rotation.x = Math.sin(t * 2.2) * 0.06;

    // Right arm raised wave
    rightArm.shoulder.rotation.z = 2.35 + Math.sin(t * 5.0) * 0.25;
    rightArm.shoulder.rotation.x = -0.25;
    rightArm.elbow.rotation.z = -0.55 + Math.cos(t * 5.0) * 0.2;

    // Left arm relaxed counterbalance
    leftArm.shoulder.rotation.z = -0.18;
    leftArm.shoulder.rotation.x = Math.sin(phase) * 0.15;
    leftArm.elbow.rotation.x = -0.22;

    // Grounded subtle stance
    leftLeg.hip.rotation.z = -0.06;
    rightLeg.hip.rotation.z = 0.06;
    leftLeg.hip.rotation.x = 0;
    rightLeg.hip.rotation.x = 0;
    leftLeg.knee.rotation.x = 0.04;
    rightLeg.knee.rotation.x = 0.04;

    if (preset === 'shot') {
      const orbit = 0.35 + t * 0.22;
      camera.position.set(Math.sin(orbit) * 3.5, 1.28 + Math.sin(t * 0.8) * 0.08, Math.cos(orbit) * 3.5);
      camera.lookAt(0, 0.96, 0);
    } else {
      const p = presets[preset] || presets['three-quarter'];
      camera.position.set(...p.pos);
      camera.lookAt(...p.target);
    }
  }

  return {
    scene,
    camera,
    renderAt,
    meta: { duration: 3.0, width, height },
  };
}
