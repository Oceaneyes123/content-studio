/**
 * Step 4 Turnaround QA Scene: Renders Hero (front, side, back), Mia, and Rival
 * so we visually verify 3.5-heads-tall proportions, thick outlines, 5-fingered hands,
 * drawn faces, and the flowing crimson scarf + cracked amber watch detail.
 */
import { createWhatIfCharacter } from './character.js';

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x282d38);

  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 60);

  const hemi = new THREE.HemisphereLight(0xeef3ff, 0x3b3d4a, 0.95);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xffeed4, 1.9);
  key.position.set(3.5, 5.2, 4.0);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  scene.add(key);

  const rim = new THREE.DirectionalLight(0x88b8ff, 0.9);
  rim.position.set(-4, 3, -3);
  scene.add(rim);

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    new THREE.MeshStandardMaterial({ color: 0x353b47, roughness: 0.9 })
  );
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  scene.add(floor);

  // Subtle head-grid ruler behind hero (marks 0.50m = 1 head up to 3.5 heads = 1.75m!)
  const gridMat = new THREE.MeshBasicMaterial({ color: 0x5c6678, transparent: true, opacity: 0.45 });
  for (let h = 0; h <= 4; h++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(5.8, 0.012, 0.012), gridMat);
    bar.position.set(0, h * 0.5, -1.2);
    scene.add(bar);
  }

  const hero = createWhatIfCharacter(THREE, { role: 'hero' });
  hero.setFace('determined', 0, 0, 0);
  hero.rightArm.hand.setCurl(0.0); // Open palm to inspect all 5 fingers & knuckles!
  hero.leftArm.hand.setCurl(0.95); // Tight fist to verify knuckle curl!
  hero.root.position.set(0, 0, 0);
  scene.add(hero.root);

  const mia = createWhatIfCharacter(THREE, { role: 'mia' });
  mia.setFace('smile', 0, 0, 0);
  mia.root.position.set(-1.35, 0, -0.2);
  scene.add(mia.root);

  const rival = createWhatIfCharacter(THREE, { role: 'rival' });
  rival.setFace('angry', 0, 0, 0);
  rival.root.position.set(1.38, 0, -0.2);
  scene.add(rival.root);

  function renderAt(t, opts = {}) {
    const preset = opts.cameraPreset || 'front';
    hero.updateWind(t, 0.15, 0);
    // Keep hero centered for front / side / back / hand-closeup checks!
    if (preset === 'front') {
      mia.root.visible = true;
      rival.root.visible = true;
      camera.position.set(0, 1.05, 4.55);
      camera.lookAt(0, 0.92, 0);
    } else if (preset === 'side') {
      // Unobstructed Hero side turnaround!
      mia.root.visible = false;
      rival.root.visible = false;
      camera.position.set(3.25, 1.02, 0.08);
      camera.lookAt(0, 0.92, 0);
    } else if (preset === 'three-quarter') {
      // Back angle specifically requested by what-if-animation Step 4!
      mia.root.visible = true;
      rival.root.visible = true;
      camera.position.set(-0.2, 1.08, -4.15);
      camera.lookAt(0, 0.92, 0);
    } else if (preset === 'shot') {
      // Tight close-up on Hero's 5-finger open hand + amber watch + face!
      mia.root.visible = false;
      rival.root.visible = false;
      camera.position.set(0.18, 1.16, 2.05);
      camera.lookAt(0.02, 1.06, 0.05);
    } else {
      mia.root.visible = true;
      rival.root.visible = true;
      camera.position.set(0, 1.05, 4.55);
      camera.lookAt(0, 0.92, 0);
    }
  }

  return { scene, camera, renderAt, meta: { duration: 1.0, width, height, headRatio: hero.headRatio } };
}
