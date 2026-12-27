import * as THREE from 'three';
import sheet from './appearance.json';
import {applyPetAppearance} from '../../characters/appearance.js';

function smoothstep(edge0, edge1, x) {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

export function createFilm(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, preserveDrawingBuffer: true});
  renderer.setPixelRatio(1);
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x2d3b4e);
  scene.fog = new THREE.Fog(0x2d3b4e, 8, 18);

  const camera = new THREE.PerspectiveCamera(38, canvas.width / canvas.height, 0.1, 40);

  const hemi = new THREE.HemisphereLight(0xd9e8ff, 0x6e4e37, 0.85);
  scene.add(hemi);

  const porchLamp = new THREE.DirectionalLight(0xffdfb0, 1.5);
  porchLamp.position.set(2.8, 5.2, 3.6);
  porchLamp.castShadow = true;
  porchLamp.shadow.mapSize.set(1024, 1024);
  porchLamp.shadow.camera.near = 1;
  porchLamp.shadow.camera.far = 14;
  porchLamp.shadow.camera.left = -3.5;
  porchLamp.shadow.camera.right = 3.5;
  porchLamp.shadow.camera.top = 3.5;
  porchLamp.shadow.camera.bottom = -3.5;
  scene.add(porchLamp);

  const rim = new THREE.DirectionalLight(0x8bb8ff, 0.55);
  rim.position.set(-3.2, 2.6, -2.8);
  scene.add(rim);

  // Cozy wooden porch deck and warm blanket
  const deck = new THREE.Mesh(
    new THREE.BoxGeometry(7, 0.2, 5.5),
    new THREE.MeshStandardMaterial({color: 0x7a5438, roughness: 0.85}),
  );
  deck.position.set(0, -0.1, 0);
  deck.receiveShadow = true;
  scene.add(deck);

  const wall = new THREE.Mesh(
    new THREE.BoxGeometry(7, 4.5, 0.25),
    new THREE.MeshStandardMaterial({color: 0xd9cbb8, roughness: 0.9}),
  );
  wall.position.set(0, 2.15, -2.2);
  wall.receiveShadow = true;
  scene.add(wall);

  const blanket = new THREE.Mesh(
    new THREE.CylinderGeometry(1.15, 1.25, 0.08, 28),
    new THREE.MeshStandardMaterial({color: 0xc95b48, roughness: 0.92}),
  );
  blanket.position.set(0, 0.04, 0.1);
  blanket.scale.set(1.25, 1, 0.85);
  blanket.receiveShadow = true;
  scene.add(blanket);

  // Recurring prop: warm ceramic bowl shared between them
  const bowl = new THREE.Mesh(
    new THREE.CylinderGeometry(0.24, 0.29, 0.14, 20),
    new THREE.MeshStandardMaterial({color: 0x4c8599, roughness: 0.35}),
  );
  bowl.position.set(0, 0.07, 0.92);
  bowl.castShadow = true;
  bowl.receiveShadow = true;
  scene.add(bowl);

  const dogPivot = new THREE.Group();
  dogPivot.position.set(-0.62, 0.08, 0.05);
  dogPivot.rotation.y = 0.42;
  const dog = applyPetAppearance(dogPivot, sheet, 'barnaby');
  scene.add(dogPivot);

  const catPivot = new THREE.Group();
  catPivot.position.set(0.68, 0.08, 0.15);
  catPivot.rotation.y = -0.52;
  const cat = applyPetAppearance(catPivot, sheet, 'mochi');
  scene.add(catPivot);

  const dogHead = dog.getObjectByName('Head');
  const catHead = cat.getObjectByName('Head');

  const dogPose = t => {
    const lookAtCat = smoothstep(1.2, 2.4, t) - smoothstep(6.2, 7.6, t) * 0.45;
    const nod = Math.sin(smoothstep(3.0, 4.2, t) * Math.PI) * 0.18;
    const wag = 0.25 + 0.75 * smoothstep(3.4, 5.2, t);
    return {yaw: -0.45 * lookAtCat, pitch: 0.08 + nod, wag};
  };

  const catPose = t => {
    const turn = smoothstep(2.0, 3.4, t) - smoothstep(7.0, 8.6, t) * 0.35;
    const soften = smoothstep(4.5, 6.2, t) * 0.14;
    return {yaw: 0.48 * turn, pitch: 0.04 + soften, wag: 0.55};
  };

  return {
    draw(seconds) {
      const t = Math.max(0, seconds);
      const slide = smoothstep(3.5, 6.0, t);
      catPivot.position.x = 0.68 - slide * 0.32;
      dogPivot.position.x = -0.62 + slide * 0.14;

      const dp = dogPose(t);
      dogHead.rotation.set(dp.pitch, dp.yaw, 0, 'YXZ');
      dog.updateMotion(t, dogPose);

      const cp = catPose(t);
      catHead.rotation.set(cp.pitch, cp.yaw, 0, 'YXZ');
      cat.updateMotion(t, catPose);

      const camZoom = smoothstep(0, 8.5, t);
      camera.position.set(0.15 - camZoom * 0.25, 1.55 - camZoom * 0.18, 4.35 - camZoom * 0.55);
      camera.lookAt(0, 0.62, 0.15);
      renderer.render(scene, camera);
    },
    dispose() {
      renderer.dispose();
    },
  };
}

export const porchRain = createFilm;
