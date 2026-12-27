import * as THREE from 'three';
import sheet from './appearance.json';
import {applyPetAppearance} from '../../characters/appearance.js';
import {applyDogPose} from '../../characters/pets/acting.js';

export const SHOWCASE = [
  {id: 'golden', label: 'Golden Retriever (Senior)', pose: 'sit', emotion: 'hopeful'},
  {id: 'corgi', label: 'Pembroke Corgi', pose: 'play-bow', emotion: 'happy'},
  {id: 'beagle', label: 'Beagle', pose: 'stand', emotion: 'curious'},
  {id: 'shiba', label: 'Shiba Inu', pose: 'sit', emotion: 'neutral'},
  {id: 'pug', label: 'Pug', pose: 'paw-lift', emotion: 'guilty'},
  {id: 'husky', label: 'Siberian Husky', pose: 'stand', emotion: 'happy'},
  {id: 'dachshund', label: 'Dachshund', pose: 'stand', emotion: 'curious'},
  {id: 'chihuahua', label: 'Chihuahua (Puppy)', pose: 'sit', emotion: 'hopeful'},
  {id: 'poodle', label: 'Poodle', pose: 'paw-lift', emotion: 'happy'},
  {id: 'shepherd', label: 'German Shepherd', pose: 'stand', emotion: 'neutral'},
  {id: 'rottweiler', label: 'Rottweiler', pose: 'sit', emotion: 'sad'},
  {id: 'stray', label: 'Scruffy Stray', pose: 'lie', emotion: 'hopeful'},
];

export const SECONDS_PER_DOG = 2.0;

export function createFilm(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  renderer.setPixelRatio(1);
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.06;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf4eee4);

  const camera = new THREE.PerspectiveCamera(36, canvas.width / canvas.height, 0.1, 30);
  camera.position.set(0, 1.05, 3.25);
  camera.lookAt(0, 0.45, 0);

  scene.add(new THREE.HemisphereLight(0xffffff, 0xc7b8a3, 0.95));

  const key = new THREE.DirectionalLight(0xfff4e0, 1.45);
  key.position.set(2.6, 4.5, 3.4);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  key.shadow.camera.left = -2.2;
  key.shadow.camera.right = 2.2;
  key.shadow.camera.top = 2.2;
  key.shadow.camera.bottom = -2.2;
  scene.add(key);

  const rim = new THREE.DirectionalLight(0xc2dcff, 0.6);
  rim.position.set(-2.8, 2.2, -2.5);
  scene.add(rim);

  // Studio turntable plinth
  const plinth = new THREE.Mesh(
    new THREE.CylinderGeometry(1.05, 1.12, 0.16, 36),
    new THREE.MeshStandardMaterial({color: 0xe3d6c3, roughness: 0.72}),
  );
  plinth.position.set(0, -0.08, 0);
  plinth.receiveShadow = true;
  scene.add(plinth);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(16, 16),
    new THREE.MeshStandardMaterial({color: 0xefe7da, roughness: 0.9}),
  );
  floor.rotation.x = -Math.PI / 2;
  floor.position.y = -0.16;
  floor.receiveShadow = true;
  scene.add(floor);

  const turntable = new THREE.Group();
  scene.add(turntable);

  const dogs = SHOWCASE.map(entry => {
    const holder = new THREE.Group();
    const dog = applyPetAppearance(holder, sheet, entry.id);
    holder.visible = false;
    turntable.add(holder);
    return {entry, holder, dog};
  });

  return {
    draw(seconds) {
      const t = Math.max(0, seconds);
      const idx = Math.min(dogs.length - 1, Math.floor(t / SECONDS_PER_DOG));
      const localT = t - idx * SECONDS_PER_DOG;

      for (let i = 0; i < dogs.length; i++) {
        const active = i === idx;
        dogs[i].holder.visible = active;
        if (active) {
          const {entry, dog} = dogs[i];
          const blinkCycle = Math.abs((localT % 1.4) - 1.25);
          const blink = blinkCycle < 0.08 ? 1 - blinkCycle / 0.08 : 0;
          applyDogPose(dog, {
            pose: entry.pose,
            emotion: entry.emotion,
            head: {yaw: Math.sin(localT * 2.2) * 0.18, pitch: 0.04},
            blink,
          }, t);
        }
      }

      // Smooth 360° turntable starting at front-3/4 view
      turntable.rotation.y = -0.35 + (localT / SECONDS_PER_DOG) * Math.PI * 1.45;
      renderer.render(scene, camera);
    },
    dispose() {
      renderer.dispose();
    },
  };
}
