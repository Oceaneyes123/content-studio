import * as THREE from 'three';

export const breeds = {
  1: {name: 'Golden Retriever', species: 'dog', coat: 0xd8a354, accent: 0xf3dfb8, nose: 0x2b221e, earType: 'floppy', snout: 0.24, tail: 'plume', scale: [1.0, 1.0, 1.0]},
  2: {name: 'Pembroke Corgi', species: 'dog', coat: 0xd4823a, accent: 0xf8f3ea, nose: 0x2b221e, earType: 'upright-big', snout: 0.21, tail: 'nub', scale: [0.92, 0.78, 1.08]},
  3: {name: 'Beagle', species: 'dog', coat: 0xf2ece2, accent: 0x7c4d2b, nose: 0x2b221e, earType: 'floppy-long', snout: 0.22, tail: 'upright', scale: [0.9, 0.88, 0.96]},
  4: {name: 'Shiba Inu', species: 'dog', coat: 0xd27b3c, accent: 0xf7ebd8, nose: 0x26201d, earType: 'upright', snout: 0.20, tail: 'curled', scale: [0.92, 0.92, 0.96]},
  5: {name: 'Pug', species: 'dog', coat: 0xd9be98, accent: 0x3d322b, nose: 0x1e1917, earType: 'button', snout: 0.11, tail: 'curled', scale: [0.88, 0.82, 0.88]},
  6: {name: 'Siberian Husky', species: 'dog', coat: 0x6f7782, accent: 0xf4f6f8, nose: 0x242224, earType: 'upright', snout: 0.25, tail: 'plume', scale: [1.02, 1.04, 1.02]},
  7: {name: 'Orange Tabby', species: 'cat', coat: 0xdf8739, accent: 0xfae5c8, nose: 0xd9847c, earType: 'cat-pointed', snout: 0.10, tail: 'cat-long', scale: [0.76, 0.76, 0.82]},
  8: {name: 'Tuxedo Cat', species: 'cat', coat: 0x2c2e33, accent: 0xf5f6f8, nose: 0xd98a8a, earType: 'cat-pointed', snout: 0.10, tail: 'cat-long', scale: [0.76, 0.76, 0.82]},
  9: {name: 'Calico', species: 'cat', coat: 0xf5f0e6, accent: 0xd97c38, nose: 0xdc8c84, earType: 'cat-pointed', snout: 0.10, tail: 'cat-long', scale: [0.75, 0.75, 0.80]},
  10: {name: 'Siamese', species: 'cat', coat: 0xefe4d2, accent: 0x4e392d, nose: 0x3e2d24, earType: 'cat-tall', snout: 0.11, tail: 'cat-sleek', scale: [0.72, 0.78, 0.84]},
  11: {name: 'Russian Blue', species: 'cat', coat: 0x7a8796, accent: 0xa8b4c2, nose: 0x4a525c, earType: 'cat-pointed', snout: 0.10, tail: 'cat-long', scale: [0.75, 0.77, 0.82]},
  12: {name: 'Scottish Fold', species: 'cat', coat: 0xa59e96, accent: 0xe8e2d9, nose: 0xc9857d, earType: 'cat-folded', snout: 0.09, tail: 'cat-plush', scale: [0.78, 0.74, 0.80]},
};

export const catalog = Object.fromEntries(
  Object.entries(breeds).map(([id, spec]) => [id, spec.name]),
);

export const dogBreeds = Object.entries(breeds)
  .filter(([, spec]) => spec.species === 'dog')
  .map(([id]) => Number(id));

export const catBreeds = Object.entries(breeds)
  .filter(([, spec]) => spec.species === 'cat')
  .map(([id]) => Number(id));

function mat(color, roughness = 0.78) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness: 0.04});
}

function buildEar(spec, side) {
  const pivot = new THREE.Group();
  pivot.name = side < 0 ? 'EarLeft' : 'EarRight';
  const earMat = mat(spec.species === 'dog' && spec.name === 'Pug' ? spec.accent : spec.coat, 0.82);
  const innerMat = mat(spec.species === 'cat' ? 0xf2b5b5 : spec.accent, 0.85);

  if (spec.earType === 'floppy' || spec.earType === 'floppy-long') {
    const len = spec.earType === 'floppy-long' ? 0.42 : 0.34;
    pivot.position.set(side * 0.34, 0.14, -0.02);
    const flap = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, len * 0.55, 6, 12), earMat);
    flap.position.set(side * 0.04, -len * 0.42, 0.02);
    flap.rotation.z = side * 0.22;
    flap.scale.set(0.7, 1, 0.45);
    pivot.add(flap);
  } else if (spec.earType === 'button') {
    pivot.position.set(side * 0.31, 0.22, 0.02);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.22, 8), earMat);
    ear.position.set(side * 0.03, -0.06, 0.05);
    ear.rotation.set(0.95, 0, -side * 0.55);
    pivot.add(ear);
  } else if (spec.earType === 'cat-folded') {
    pivot.position.set(side * 0.26, 0.28, 0.04);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.20, 8), earMat);
    ear.position.set(side * 0.02, -0.03, 0.05);
    ear.rotation.set(1.15, 0, -side * 0.35);
    pivot.add(ear);
  } else {
    const height = spec.earType === 'upright-big' ? 0.36 : spec.earType === 'cat-tall' ? 0.32 : 0.26;
    const radius = spec.earType === 'upright-big' ? 0.14 : 0.12;
    pivot.position.set(side * 0.25, 0.28, -0.02);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 10), earMat);
    outer.position.set(0, height * 0.48, 0);
    outer.rotation.z = -side * 0.18;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.58, height * 0.72, 8), innerMat);
    inner.position.set(0, height * 0.44, 0.035);
    inner.rotation.z = -side * 0.18;
    pivot.add(outer, inner);
  }
  return pivot;
}

function buildTail(spec) {
  const pivot = new THREE.Group();
  pivot.name = 'Tail';
  pivot.position.set(0, 0.42, -0.52);
  const tailMat = mat(spec.name === 'Siamese' ? spec.accent : spec.coat, 0.8);

  if (spec.tail === 'nub') {
    const nub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), tailMat);
    nub.position.set(0, 0.04, -0.06);
    pivot.add(nub);
  } else if (spec.tail === 'curled') {
    const curve = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.065, 8, 16, Math.PI * 1.35), tailMat);
    curve.position.set(0, 0.14, -0.04);
    curve.rotation.y = Math.PI / 2;
    pivot.add(curve);
  } else {
    const isCat = spec.species === 'cat';
    const len = isCat ? 0.62 : 0.44;
    const rad = spec.tail === 'cat-sleek' ? 0.045 : spec.tail === 'plume' || spec.tail === 'cat-plush' ? 0.085 : 0.062;
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(rad, len, 6, 12), tailMat);
    mesh.position.set(0, len * 0.45, -len * 0.25);
    mesh.rotation.x = isCat ? -0.45 : -0.65;
    pivot.add(mesh);
  }
  return pivot;
}

export function makePet(breedId) {
  const spec = breeds[breedId];
  if (!spec) throw new Error('Unknown breed id: ' + breedId);

  const root = new THREE.Group();
  root.name = spec.name;
  root.userData = {breedId, species: spec.species, spec};

  const coatMat = mat(spec.coat, 0.78);
  const accentMat = mat(spec.accent, 0.82);
  const noseMat = mat(spec.nose, 0.35);
  const eyeWhiteMat = mat(0xffffff, 0.25);
  const pupilMat = mat(0x1b1918, 0.15);

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'Body';
  bodyGroup.scale.set(...spec.scale);

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.56, 10, 16), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, 0.38, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), accentMat);
  chest.position.set(0, 0.38, 0.30);
  chest.scale.set(0.88, 0.92, 0.78);
  bodyGroup.add(chest);

  const legPos = [
    [-0.18, 0.16, 0.28],
    [0.18, 0.16, 0.28],
    [-0.18, 0.16, -0.26],
    [0.18, 0.16, -0.26],
  ];
  for (const [x, y, z] of legPos) {
    const leg = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.22, 6, 10), coatMat);
    leg.position.set(x, y, z);
    leg.castShadow = true;
    const paw = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), accentMat);
    paw.position.set(x, 0.04, z + 0.03);
    paw.scale.set(1, 0.65, 1.15);
    bodyGroup.add(leg, paw);
  }

  const tail = buildTail(spec);
  bodyGroup.add(tail);

  const head = new THREE.Group();
  head.name = 'Head';
  head.position.set(0, 0.76, 0.42);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), coatMat);
  skull.scale.set(1.02, 0.95, 0.96);
  skull.castShadow = true;
  head.add(skull);

  const muzzleMat = spec.name === 'Pug' || spec.name === 'Siamese' ? accentMat : accentMat;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), muzzleMat);
  muzzle.position.set(0, -0.07, 0.26 + spec.snout * 0.45);
  muzzle.scale.set(1.05, 0.78, 0.85 + spec.snout * 1.4);
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), noseMat);
  nose.position.set(0, -0.02, 0.38 + spec.snout * 0.7);
  nose.scale.set(1.15, 0.78, 0.8);
  head.add(nose);

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), eyeWhiteMat);
    eye.position.set(side * 0.14, 0.06, 0.29);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.046, 10, 10), pupilMat);
    pupil.position.set(side * 0.14, 0.06, 0.34);
    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.08, 4, 8), mat(spec.nose, 0.7));
    brow.name = side < 0 ? 'BrowLeft' : 'BrowRight';
    brow.position.set(side * 0.14, 0.16, 0.30);
    brow.rotation.z = Math.PI / 2 - side * 0.15;
    head.add(eye, pupil, brow);
  }

  head.add(buildEar(spec, -1), buildEar(spec, 1));

  const neckAnchor = new THREE.Group();
  neckAnchor.name = 'NeckAnchor';
  neckAnchor.position.set(0, 0.56, 0.35);
  bodyGroup.add(neckAnchor);
  bodyGroup.add(head);

  root.add(bodyGroup);
  return root;
}
