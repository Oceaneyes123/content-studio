import * as THREE from 'three';
import {applyCoatMarkings} from './patterns.js';

export const breeds = {
  // Core 6 Dogs (IDs 1–6 preserved)
  1: {name: 'Golden Retriever', species: 'dog', coat: 0xd8a354, accent: 0xf3dfb8, nose: 0x2b221e, earType: 'floppy', snout: 0.24, tail: 'plume', scale: [1.0, 1.0, 1.0], legLen: 0.24, pattern: 'cream-chest'},
  2: {name: 'Pembroke Corgi', species: 'dog', coat: 0xd4823a, accent: 0xf8f3ea, nose: 0x2b221e, earType: 'upright-big', snout: 0.21, tail: 'nub', scale: [0.92, 0.78, 1.12], legLen: 0.14, pattern: 'mask'},
  3: {name: 'Beagle', species: 'dog', coat: 0xf2ece2, accent: 0xc78b4b, markColor: 0x6b4022, nose: 0x2b221e, earType: 'floppy-long', snout: 0.22, tail: 'upright', scale: [0.9, 0.88, 0.96], legLen: 0.22, pattern: 'saddle'},
  4: {name: 'Shiba Inu', species: 'dog', coat: 0xd27b3c, accent: 0xf7ebd8, nose: 0x26201d, earType: 'upright', snout: 0.20, tail: 'curled', scale: [0.92, 0.92, 0.96], legLen: 0.23, pattern: 'mask'},
  5: {name: 'Pug', species: 'dog', coat: 0xd9be98, accent: 0x3d322b, nose: 0x1e1917, earType: 'button', snout: 0.09, tail: 'curled', scale: [0.88, 0.82, 0.86], legLen: 0.18, pattern: 'wrinkles'},
  6: {name: 'Siberian Husky', species: 'dog', coat: 0x6f7782, accent: 0xf4f6f8, nose: 0x242224, eyeColor: 0x6eb8e8, earType: 'upright', snout: 0.25, tail: 'plume', scale: [1.02, 1.04, 1.02], legLen: 0.27, pattern: 'mask'},

  // Core 6 Cats (IDs 7–12 preserved)
  7: {name: 'Orange Tabby', species: 'cat', coat: 0xdf8739, accent: 0xfae5c8, nose: 0xd9847c, earType: 'cat-pointed', snout: 0.10, tail: 'cat-long', scale: [0.76, 0.76, 0.82], legLen: 0.20},
  8: {name: 'Tuxedo Cat', species: 'cat', coat: 0x2c2e33, accent: 0xf5f6f8, nose: 0xd98a8a, earType: 'cat-pointed', snout: 0.10, tail: 'cat-long', scale: [0.76, 0.76, 0.82], legLen: 0.20},
  9: {name: 'Calico', species: 'cat', coat: 0xf5f0e6, accent: 0xd97c38, nose: 0xdc8c84, earType: 'cat-pointed', snout: 0.10, tail: 'cat-long', scale: [0.75, 0.75, 0.80], legLen: 0.20},
  10: {name: 'Siamese', species: 'cat', coat: 0xefe4d2, accent: 0x4e392d, nose: 0x3e2d24, eyeColor: 0x5ba3d9, earType: 'cat-tall', snout: 0.11, tail: 'cat-sleek', scale: [0.72, 0.78, 0.84], legLen: 0.21},
  11: {name: 'Russian Blue', species: 'cat', coat: 0x7a8796, accent: 0xa8b4c2, nose: 0x4a525c, earType: 'cat-pointed', snout: 0.10, tail: 'cat-long', scale: [0.75, 0.77, 0.82], legLen: 0.20},
  12: {name: 'Scottish Fold', species: 'cat', coat: 0xa59e96, accent: 0xe8e2d9, nose: 0xc9857d, earType: 'cat-folded', snout: 0.09, tail: 'cat-plush', scale: [0.78, 0.74, 0.80], legLen: 0.19},

  // Expanded 6 Dogs (IDs 13–18)
  13: {name: 'Dachshund', species: 'dog', coat: 0x5c3322, accent: 0xc9874c, nose: 0x221916, earType: 'floppy-long', snout: 0.26, tail: 'upright', scale: [0.78, 0.74, 1.32], legLen: 0.12, pattern: 'tan-points'},
  14: {name: 'Chihuahua', species: 'dog', coat: 0xe2c397, accent: 0xf7ecd9, nose: 0x2b201c, earType: 'upright-flared', snout: 0.13, tail: 'upright', scale: [0.66, 0.68, 0.70], legLen: 0.18, headScale: 1.18, eyeScale: 1.24, pattern: 'cream-chest'},
  15: {name: 'Poodle', species: 'dog', coat: 0xe6b580, accent: 0xf4d7b2, nose: 0x2c201b, earType: 'poodle-puff', snout: 0.19, tail: 'pom-pom', scale: [0.86, 0.90, 0.88], legLen: 0.24, pattern: 'poodle-puffs'},
  16: {name: 'German Shepherd', species: 'dog', coat: 0xc89552, accent: 0x2c2826, markColor: 0x262220, nose: 0x1b1918, earType: 'upright-tall', snout: 0.28, tail: 'bushy-low', scale: [1.04, 1.06, 1.06], legLen: 0.28, pattern: 'saddle'},
  17: {name: 'Rottweiler', species: 'dog', coat: 0x252529, accent: 0xc67c3b, nose: 0x181718, earType: 'button', snout: 0.22, tail: 'nub', scale: [1.08, 1.02, 1.04], legLen: 0.24, pattern: 'tan-points'},
  18: {name: 'Scruffy Stray', species: 'dog', coat: 0xdcc7a4, accent: 0xf4ebdc, markColor: 0x8d5e38, nose: 0x2b221e, earType: 'asymmetric', snout: 0.21, tail: 'plume', scale: [0.88, 0.86, 0.94], legLen: 0.22, pattern: 'eye-patch'},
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

function mat(color, roughness = 0.80, metalness = 0.03) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness});
}

function buildSingleEar(spec, side, overrideType) {
  const type = overrideType ?? spec.earType;
  const pivot = new THREE.Group();
  pivot.name = side < 0 ? 'EarLeft' : 'EarRight';
  const darkEar = spec.name === 'Pug' || spec.name === 'German Shepherd' || spec.name === 'Siamese';
  const earMat = mat(darkEar ? spec.accent : spec.coat, 0.84);
  const innerMat = mat(spec.species === 'cat' ? 0xf2b5b5 : spec.accent, 0.86);

  if (type === 'floppy' || type === 'floppy-long') {
    const len = type === 'floppy-long' ? 0.44 : 0.34;
    pivot.position.set(side * 0.34, 0.14, -0.02);
    const flap = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, len * 0.55, 6, 12), earMat);
    flap.position.set(side * 0.04, -len * 0.42, 0.02);
    flap.rotation.z = side * 0.22;
    flap.scale.set(0.72, 1, 0.46);
    pivot.add(flap);
  } else if (type === 'poodle-puff') {
    pivot.position.set(side * 0.33, 0.16, -0.02);
    for (let i = 0; i < 3; i++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.115 - i * 0.01, 10, 10), earMat);
      puff.position.set(side * 0.04, -0.06 - i * 0.12, 0.01);
      pivot.add(puff);
    }
  } else if (type === 'button') {
    pivot.position.set(side * 0.31, 0.22, 0.02);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.135, 0.23, 8), earMat);
    ear.position.set(side * 0.03, -0.06, 0.05);
    ear.rotation.set(0.95, 0, -side * 0.55);
    pivot.add(ear);
  } else if (type === 'cat-folded') {
    pivot.position.set(side * 0.26, 0.28, 0.04);
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.20, 8), earMat);
    ear.position.set(side * 0.02, -0.03, 0.05);
    ear.rotation.set(1.15, 0, -side * 0.35);
    pivot.add(ear);
  } else {
    const height = type === 'upright-big' ? 0.38 : type === 'upright-tall' ? 0.36 : type === 'upright-flared' ? 0.34 : type === 'cat-tall' ? 0.32 : 0.26;
    const radius = type === 'upright-big' || type === 'upright-flared' ? 0.145 : 0.12;
    const flare = type === 'upright-flared' ? 0.48 : 0.18;
    pivot.position.set(side * 0.25, 0.27, -0.02);
    const outer = new THREE.Mesh(new THREE.ConeGeometry(radius, height, 10), earMat);
    outer.position.set(0, height * 0.48, 0);
    outer.rotation.z = -side * flare;
    const inner = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.58, height * 0.72, 8), innerMat);
    inner.position.set(0, height * 0.44, 0.035);
    inner.rotation.z = -side * flare;
    pivot.add(outer, inner);
  }
  return pivot;
}

function buildTail(spec) {
  const pivot = new THREE.Group();
  pivot.name = 'Tail';
  pivot.position.set(0, 0.42, -0.52);
  const tailMat = mat(spec.name === 'Siamese' ? spec.accent : spec.coat, 0.82);

  if (spec.tail === 'nub') {
    const nub = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), tailMat);
    nub.position.set(0, 0.04, -0.06);
    pivot.add(nub);
  } else if (spec.tail === 'curled') {
    const curve = new THREE.Mesh(new THREE.TorusGeometry(0.16, 0.065, 8, 16, Math.PI * 1.35), tailMat);
    curve.position.set(0, 0.14, -0.04);
    curve.rotation.y = Math.PI / 2;
    pivot.add(curve);
  } else if (spec.tail === 'pom-pom') {
    const stem = new THREE.Mesh(new THREE.CapsuleGeometry(0.04, 0.20, 6, 8), tailMat);
    stem.position.set(0, 0.12, -0.08);
    stem.rotation.x = -0.55;
    const pom = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 12), tailMat);
    pom.position.set(0, 0.26, -0.16);
    pivot.add(stem, pom);
  } else if (spec.tail === 'bushy-low') {
    const mesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085, 0.48, 6, 12), tailMat);
    mesh.position.set(0, -0.08, -0.22);
    mesh.rotation.x = -1.25;
    pivot.add(mesh);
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

function buildLeg(name, x, z, legLen, coatMat, pawMat, pawScale = 1) {
  const hip = new THREE.Group();
  hip.name = name;
  const hipY = legLen + 0.08;
  hip.position.set(x, hipY, z);

  const upper = new THREE.Mesh(new THREE.CapsuleGeometry(0.082, legLen * 0.72, 6, 10), coatMat);
  upper.position.set(0, -legLen * 0.48, 0);
  upper.castShadow = true;

  const paw = new THREE.Mesh(new THREE.SphereGeometry(0.088 * pawScale, 10, 8), pawMat);
  paw.name = name + 'Paw';
  paw.position.set(0, -legLen - 0.03, 0.03);
  paw.scale.set(1, 0.65, 1.18);
  paw.castShadow = true;

  hip.add(upper, paw);
  return hip;
}

export function makePet(breedId, options = {}) {
  const spec = breeds[breedId];
  if (!spec) throw new Error('Unknown breed id: ' + breedId);
  const age = options.age ?? 'adult';

  const root = new THREE.Group();
  root.name = spec.name;
  root.userData = {breedId, species: spec.species, spec, age};

  const coatMat = mat(spec.coat, 0.82);
  const accentMat = mat(spec.accent, 0.84);
  const noseMat = mat(spec.nose, 0.26, 0.08);
  const eyeWhiteMat = mat(0xffffff, 0.22);
  const irisMat = mat(spec.eyeColor ?? 0x2b1e16, 0.16);
  const pupilMat = mat(0x141212, 0.10);
  const catchlightMat = new THREE.MeshBasicMaterial({color: 0xffffff});
  const lidMat = mat(spec.coat, 0.84);

  const ageBodyScale = age === 'puppy' ? 0.76 : 1.0;
  const ageHeadScale = age === 'puppy' ? 1.24 : 1.0;
  const pawScale = age === 'puppy' ? 1.18 : 1.0;

  const bodyGroup = new THREE.Group();
  bodyGroup.name = 'Body';
  bodyGroup.scale.set(
    spec.scale[0] * ageBodyScale,
    spec.scale[1] * ageBodyScale,
    spec.scale[2] * ageBodyScale,
  );

  const legLen = spec.legLen ?? 0.22;
  const torsoY = legLen + 0.16;

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.32, 0.56, 10, 16), coatMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, torsoY, 0);
  torso.castShadow = true;
  bodyGroup.add(torso);

  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 12), accentMat);
  chest.position.set(0, torsoY, 0.30);
  chest.scale.set(0.88, 0.92, 0.78);
  bodyGroup.add(chest);

  const legSpecs = [
    ['LegFL', -0.18, 0.28],
    ['LegFR', 0.18, 0.28],
    ['LegBL', -0.18, -0.26],
    ['LegBR', 0.18, -0.26],
  ];
  for (const [legName, x, z] of legSpecs) {
    bodyGroup.add(buildLeg(legName, x, z, legLen, coatMat, accentMat, pawScale));
  }

  const tail = buildTail(spec);
  tail.position.y = torsoY + 0.04;
  bodyGroup.add(tail);

  const head = new THREE.Group();
  head.name = 'Head';
  head.position.set(0, torsoY + 0.38, 0.42);
  const hs = (spec.headScale ?? 1) * ageHeadScale;
  head.scale.setScalar(hs);

  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 18, 16), coatMat);
  skull.scale.set(1.02, 0.95, 0.96);
  skull.castShadow = true;
  head.add(skull);

  const muzzleMat = spec.name === 'Pug' || spec.name === 'Siamese' || spec.name === 'German Shepherd'
    ? accentMat
    : spec.pattern === 'tan-points'
      ? accentMat
      : accentMat;
  const muzzle = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), muzzleMat);
  muzzle.position.set(0, -0.07, 0.25 + spec.snout * 0.45);
  muzzle.scale.set(1.05, 0.78, 0.85 + spec.snout * 1.4);
  head.add(muzzle);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 10, 10), noseMat);
  nose.position.set(0, -0.02, 0.37 + spec.snout * 0.72);
  nose.scale.set(1.15, 0.78, 0.8);
  head.add(nose);

  // Mouth + tongue + carry anchor for props (socks, toys, blanket corners)
  const mouth = new THREE.Group();
  mouth.name = 'Mouth';
  mouth.position.set(0, -0.15, 0.31 + spec.snout * 0.55);
  const tongue = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.06, 4, 8), mat(0xe67b87, 0.42));
  tongue.name = 'Tongue';
  tongue.position.set(0, -0.03, 0.02);
  tongue.rotation.x = 0.35;
  tongue.scale.set(1.1, 1, 0.45);
  tongue.visible = false;
  mouth.add(tongue);
  head.add(mouth);

  const mouthAnchor = new THREE.Group();
  mouthAnchor.name = 'MouthAnchor';
  mouthAnchor.position.set(0, -0.12, 0.39 + spec.snout * 0.75);
  head.add(mouthAnchor);

  const es = spec.eyeScale ?? 1;
  for (const side of [-1, 1]) {
    const eyeGroup = new THREE.Group();
    eyeGroup.name = side < 0 ? 'EyeLeft' : 'EyeRight';
    eyeGroup.position.set(side * 0.14, 0.06, 0.29);
    eyeGroup.scale.setScalar(es);

    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.072, 12, 12), eyeWhiteMat);
    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.052, 10, 10), irisMat);
    iris.position.set(0, 0, 0.032);
    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.034, 10, 10), pupilMat);
    pupil.position.set(0, 0, 0.054);
    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.015, 6, 6), catchlightMat);
    catchlight.position.set(0.018, 0.022, 0.074);

    const lid = new THREE.Mesh(
      new THREE.SphereGeometry(0.078, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.52),
      lidMat,
    );
    lid.name = side < 0 ? 'EyelidLeft' : 'EyelidRight';
    lid.rotation.x = -0.95;

    eyeGroup.add(eye, iris, pupil, catchlight, lid);

    const brow = new THREE.Mesh(new THREE.CapsuleGeometry(0.02, 0.08, 4, 8), mat(spec.nose, 0.72));
    brow.name = side < 0 ? 'BrowLeft' : 'BrowRight';
    brow.position.set(side * 0.14, 0.165, 0.305);
    brow.rotation.z = Math.PI / 2 - side * 0.15;

    head.add(eyeGroup, brow);
  }

  if (spec.earType === 'asymmetric') {
    head.add(buildSingleEar(spec, -1, 'upright'), buildSingleEar(spec, 1, 'floppy'));
  } else {
    head.add(buildSingleEar(spec, -1), buildSingleEar(spec, 1));
  }

  applyCoatMarkings(spec, {bodyGroup, head, muzzle, skull}, age);

  const neckAnchor = new THREE.Group();
  neckAnchor.name = 'NeckAnchor';
  neckAnchor.position.set(0, torsoY + 0.18, 0.35);
  bodyGroup.add(neckAnchor);
  bodyGroup.add(head);

  root.add(bodyGroup);
  return root;
}
