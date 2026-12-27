import * as THREE from 'three';

function makeMat(color, roughness = 0.82, metalness = 0.03) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness});
}

/**
 * Adds breed-specific 3D coat markings (saddle, tan-points, eye-patch, poodle puffs,
 * senior frost) directly onto the torso and head groups so they render crisply
 * without relying on UV seams or external image assets.
 */
export function applyCoatMarkings(spec, {bodyGroup, head, muzzle, skull}, age = 'adult') {
  const accentMat = makeMat(spec.accent, 0.84);
  const darkMat = makeMat(spec.markColor ?? spec.accent, 0.84);

  if (spec.pattern === 'saddle') {
    const saddle = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.326, 0.44, 10, 16),
      darkMat,
    );
    saddle.name = 'CoatSaddle';
    saddle.rotation.x = Math.PI / 2;
    saddle.position.set(0, 0.415, -0.04);
    saddle.scale.set(0.96, 0.96, 0.82);
    bodyGroup.add(saddle);
  }

  if (spec.pattern === 'tan-points') {
    for (const side of [-1, 1]) {
      const pip = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 8), accentMat);
      pip.name = side < 0 ? 'TanPipLeft' : 'TanPipRight';
      pip.position.set(side * 0.13, 0.165, 0.305);
      pip.scale.set(1.1, 0.72, 0.6);
      head.add(pip);

      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 10), accentMat);
      cheek.position.set(side * 0.18, -0.07, 0.25);
      cheek.scale.set(0.9, 0.78, 0.75);
      head.add(cheek);
    }
  }

  if (spec.pattern === 'mask') {
    const mask = new THREE.Mesh(new THREE.SphereGeometry(0.355, 16, 14), accentMat);
    mask.name = 'FaceMask';
    mask.position.set(0, -0.03, 0.06);
    mask.scale.set(0.94, 0.88, 0.92);
    head.add(mask);
  }

  if (spec.pattern === 'eye-patch') {
    const patch = new THREE.Mesh(new THREE.SphereGeometry(0.145, 12, 12), darkMat);
    patch.name = 'EyePatch';
    patch.position.set(-0.15, 0.06, 0.255);
    patch.scale.set(1.05, 0.95, 0.62);
    head.add(patch);

    const scruff = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.14, 7), makeMat(spec.coat, 0.9));
    scruff.name = 'ChinTuft';
    scruff.position.set(0, -0.20, 0.28);
    scruff.rotation.x = Math.PI + 0.18;
    head.add(scruff);
  }

  if (spec.pattern === 'poodle-puffs') {
    const puffMat = makeMat(spec.coat, 0.92);
    const crownPositions = [
      [0, 0.36, 0.02, 0.17],
      [-0.13, 0.32, 0.04, 0.13],
      [0.13, 0.32, 0.04, 0.13],
      [0, 0.31, -0.10, 0.14],
    ];
    for (const [x, y, z, r] of crownPositions) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(r, 12, 10), puffMat);
      puff.position.set(x, y, z);
      head.add(puff);
    }
    const chestPuff = new THREE.Mesh(new THREE.SphereGeometry(0.24, 14, 12), puffMat);
    chestPuff.position.set(0, 0.42, 0.32);
    chestPuff.scale.set(1.08, 1.0, 0.86);
    bodyGroup.add(chestPuff);
  }

  if (spec.pattern === 'wrinkles') {
    const creaseMat = makeMat(spec.accent, 0.88);
    for (let i = 0; i < 2; i++) {
      const wrinkle = new THREE.Mesh(new THREE.CapsuleGeometry(0.015, 0.14, 4, 8), creaseMat);
      wrinkle.rotation.z = Math.PI / 2;
      wrinkle.position.set(0, 0.15 + i * 0.045, 0.335 - i * 0.01);
      head.add(wrinkle);
    }
  }

  if (age === 'senior') {
    const frostMat = makeMat(0xe5e3de, 0.88);
    const frost = new THREE.Mesh(new THREE.SphereGeometry(0.168, 14, 12), frostMat);
    frost.name = 'SeniorFrost';
    frost.position.copy(muzzle.position);
    frost.position.z += 0.012;
    frost.scale.copy(muzzle.scale).multiplyScalar(0.98);
    head.add(frost);

    if (skull) {
      for (const side of [-1, 1]) {
        const browFrost = new THREE.Mesh(new THREE.SphereGeometry(0.052, 8, 8), frostMat);
        browFrost.position.set(side * 0.14, 0.16, 0.30);
        browFrost.scale.set(1.2, 0.55, 0.5);
        head.add(browFrost);
      }
    }
  }
}
