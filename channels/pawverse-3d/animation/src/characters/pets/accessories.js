import * as THREE from 'three';
import {breeds, catBreeds, dogBreeds, makePet} from './catalog.js';

const allBreeds = [...dogBreeds, ...catBreeds];

export const fits = {
  'Collar & tag': allBreeds,
  'Red bandana': allBreeds.filter(id => id !== 12),
  'Blue bandana': allBreeds.filter(id => id !== 12),
  'Bow tie': allBreeds,
  'Bell collar': [2, 3, 4, 5, 13, 14, 15, ...catBreeds],
  'Wool scarf': allBreeds,
  'Raincoat': dogBreeds,
  'Knit sweater': dogBreeds,
  'Vet cone': allBreeds,
  'Tiny backpack': dogBreeds.filter(id => id !== 14),
};

function mat(color, roughness = 0.65, metalness = 0.05) {
  return new THREE.MeshStandardMaterial({color, roughness, metalness});
}

export function makeAccessory(name, breedId) {
  if (!Object.hasOwn(fits, name) || !fits[name].includes(breedId)) {
    throw new Error('Incompatible accessory: ' + name + ' for breed ' + breedId);
  }
  const group = new THREE.Group();
  group.name = 'Accessory';
  group.userData = {accessory: name};

  if (name === 'Collar & tag' || name === 'Bell collar') {
    const strapColor = name === 'Bell collar' ? 0xd94b5a : 0x3b6ea5;
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 10, 24), mat(strapColor, 0.55));
    strap.rotation.x = Math.PI / 2 + 0.35;
    group.add(strap);

    const charm = name === 'Bell collar'
      ? new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 12), mat(0xf0c14b, 0.25, 0.6))
      : new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.018, 14), mat(0xe8bd52, 0.25, 0.6));
    charm.position.set(0, -0.07, 0.24);
    if (name === 'Collar & tag') charm.rotation.x = Math.PI / 2;
    group.add(charm);
  } else if (name === 'Red bandana' || name === 'Blue bandana') {
    const color = name === 'Red bandana' ? 0xc93b3b : 0x3569a8;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.04, 10, 22), mat(color, 0.8));
    band.rotation.x = Math.PI / 2 + 0.35;
    const triangle = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.24, 4), mat(color, 0.82));
    triangle.position.set(0, -0.15, 0.21);
    triangle.rotation.set(Math.PI + 0.25, Math.PI / 4, 0);
    triangle.scale.set(1.1, 1, 0.35);
    group.add(band, triangle);
  } else if (name === 'Bow tie') {
    const bowMat = mat(0xb8334a, 0.6);
    const knot = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), bowMat);
    knot.position.set(0, -0.05, 0.24);
    for (const side of [-1, 1]) {
      const wing = new THREE.Mesh(new THREE.ConeGeometry(0.065, 0.11, 6), bowMat);
      wing.position.set(side * 0.075, -0.05, 0.24);
      wing.rotation.z = side * Math.PI / 2;
      wing.scale.set(1, 1, 0.45);
      group.add(wing);
    }
    group.add(knot);
  } else if (name === 'Wool scarf') {
    const scarfMat = mat(0x2e7d62, 0.9);
    const wrap = new THREE.Mesh(new THREE.TorusGeometry(0.25, 0.06, 10, 24), scarfMat);
    wrap.rotation.x = Math.PI / 2 + 0.35;
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.26, 0.045), scarfMat);
    tail.position.set(0.12, -0.16, 0.20);
    tail.rotation.z = -0.18;
    group.add(wrap, tail);
  } else if (name === 'Raincoat') {
    const coatMat = mat(0xe6b832, 0.45);
    const cape = new THREE.Mesh(new THREE.CylinderGeometry(0.29, 0.35, 0.56, 16, 1, true, -Math.PI * 0.72, Math.PI * 1.44), coatMat);
    cape.rotation.x = Math.PI / 2;
    cape.position.set(0, -0.14, -0.34);
    cape.material.side = THREE.DoubleSide;
    group.add(cape);
  } else if (name === 'Knit sweater') {
    const sweaterMat = mat(0x8a3f52, 0.94);
    const cuffMat = mat(0xe8d9c5, 0.92);
    const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.335, 0.335, 0.48, 18), sweaterMat);
    tube.rotation.x = Math.PI / 2;
    tube.position.set(0, -0.16, -0.32);
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.05, 10, 22), cuffMat);
    collar.rotation.x = Math.PI / 2 + 0.32;
    group.add(tube, collar);
  } else if (name === 'Vet cone') {
    const coneMat = new THREE.MeshStandardMaterial({
      color: 0xe6f2fa,
      roughness: 0.25,
      transparent: true,
      opacity: 0.58,
      side: THREE.DoubleSide,
    });
    const cone = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.24, 0.42, 22, 1, true), coneMat);
    cone.rotation.x = Math.PI / 2 - 0.28;
    cone.position.set(0, 0.14, 0.14);
    group.add(cone);
  } else if (name === 'Tiny backpack') {
    const packMat = mat(0x3a6b5c, 0.75);
    const strapMat = mat(0x283631, 0.7);
    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.24, 0.28), packMat);
    pack.position.set(0, 0.12, -0.34);
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.33, 0.06, 0.29), mat(0xd49a4a, 0.7));
    flap.position.set(0, 0.22, -0.34);
    const strap = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.028, 8, 20), strapMat);
    strap.rotation.x = Math.PI / 2 + 0.35;
    group.add(pack, flap, strap);
  }

  return group;
}

export function makeLook(accessory, breedId, options = {}) {
  const pet = makePet(breedId, options);
  if (accessory !== null) {
    const anchor = pet.getObjectByName('NeckAnchor');
    anchor.add(makeAccessory(accessory, breedId));
  }
  pet.userData.accessory = accessory;
  return pet;
}

export function getBreedSpecies(breedId) {
  return breeds[breedId]?.species;
}
