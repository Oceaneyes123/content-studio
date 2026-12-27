import * as THREE from 'three';
import {breeds, catBreeds, dogBreeds, makePet} from './catalog.js';

const allBreeds = [...dogBreeds, ...catBreeds];

export const fits = {
  'Collar & tag': allBreeds,
  'Red bandana': allBreeds.filter(id => id !== 12),
  'Blue bandana': allBreeds.filter(id => id !== 12),
  'Bow tie': allBreeds,
  'Bell collar': [2, 3, 4, 5, ...catBreeds],
  'Wool scarf': allBreeds,
  'Raincoat': dogBreeds,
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
  }

  return group;
}

export function makeLook(accessory, breedId) {
  const pet = makePet(breedId);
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
