// Local axes: +Y up, +Z towards the front of the set. All lengths are world units.
export const ink = '#30242b';
export const paper = '#fff0d4';
export const teal = '#126b68';
export const mango = '#f7b733';
export const tomato = '#d9553d';
export const indigo = '#35496c';
export const leaf = '#69975c';
export const wood = '#b97848';

export const mix = (a, b, t) => a + (b - a) * t;
export const clamp = (t) => Math.min(1, Math.max(0, t));
export function ease(t, start, end) {
  const x = clamp((t - start) / (end - start));
  return x * x * (3 - 2 * x);
}

export function randomSequence(seed) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function studio({ THREE, width, height }, { title, duration, target, eye, mood = 'day' }, build) {
  const scene = new THREE.Scene();
  const evening = mood === 'evening';
  scene.background = new THREE.Color(evening ? '#575169' : '#c9a07d');
  const camera = new THREE.PerspectiveCamera(37, width / height, 0.1, 60);
  const key = new THREE.DirectionalLight(evening ? '#ffcb8d' : '#ffe1b6', 2.05);
  key.position.set(-3, 6, 4);
  scene.add(key, new THREE.HemisphereLight('#fff6e5', '#a2a9c9', 1.28));

  const gradient = new THREE.DataTexture(new Uint8Array([70, 147, 239]), 3, 1, THREE.RedFormat);
  gradient.needsUpdate = true;
  const materials = new Map();
  const disposable = new Set([gradient]);
  const ballGeo = new THREE.SphereGeometry(1, 24, 16);
  const boxGeo = new THREE.BoxGeometry(1, 1, 1);
  const rodGeo = new THREE.CylinderGeometry(1, 1, 1, 14);
  for (const geometry of [ballGeo, boxGeo, rodGeo]) disposable.add(geometry);

  function material(color, flat = false) {
    const id = String(color) + flat;
    if (!materials.has(id)) {
      const mat = flat
        ? new THREE.MeshBasicMaterial({ color })
        : new THREE.MeshToonMaterial({ color, gradientMap: gradient, side: THREE.DoubleSide });
      if (!flat) {
        // Object-space grain follows the prop through camera moves and animation.
        mat.onBeforeCompile = (shader) => {
          shader.vertexShader = 'varying vec3 vPaper;\n' + shader.vertexShader
            .replace('#include <begin_vertex>', '#include <begin_vertex>\nvPaper = position;');
          shader.fragmentShader = 'varying vec3 vPaper;\n' + shader.fragmentShader.replace(
            '#include <color_fragment>',
            '#include <color_fragment>\nfloat fibre = sin(dot(vPaper, vec3(91.4, 193.7, 67.3))) * sin(dot(vPaper, vec3(127.3, 47.1, 219.2)));\ndiffuseColor.rgb *= 0.98 + 0.035 * fibre;'
          );
        };
      }
      materials.set(id, mat);
      disposable.add(mat);
    }
    return materials.get(id);
  }

  const outline = new THREE.MeshBasicMaterial({ color: ink, side: THREE.BackSide });
  outline.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader.replace(
      '#include <project_vertex>',
      '#include <project_vertex>\nvec3 contour = normalize(normalMatrix * normal);\ngl_Position.xy += contour.xy * vec2(0.0095, 0.00535) * gl_Position.w;'
    );
  };
  disposable.add(outline);

  function mesh(parent, name, geometry, color, position = [0, 0, 0], scale = [1, 1, 1], edge = false) {
    disposable.add(geometry);
    if (typeof color === 'object') disposable.add(color);
    const object = new THREE.Mesh(geometry, typeof color === 'object' ? color : material(color));
    object.name = name;
    object.position.set(...position);
    object.scale.set(...scale);
    parent.add(object);
    if (edge) {
      const shell = new THREE.Mesh(geometry, outline);
      shell.name = name + '-ink';
      object.add(shell);
    }
    return object;
  }

  function group(parent, name, position = [0, 0, 0]) {
    const node = new THREE.Group();
    node.name = name;
    node.position.set(...position);
    parent.add(node);
    return node;
  }

  const ball = (p, n, c, at, size, edge = true) => mesh(p, n, ballGeo, c, at, size, edge);
  const box = (p, n, c, at, size, edge = false) => mesh(p, n, boxGeo, c, at, size, edge);
  const ring = (p, n, c, at, radius, tube) =>
    mesh(p, n, new THREE.TorusGeometry(radius, tube, 8, 48), c, at);
  const vector = (v) => new THREE.Vector3(...v);
  const world = (obj) => obj.getWorldPosition(new THREE.Vector3());
  const track = (object, a, b, radius) => {
    object.position.copy(a).lerp(b, 0.5);
    const delta = b.clone().sub(a);
    object.scale.set(radius, delta.length(), radius);
    object.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), delta.normalize());
  };
  function rod(p, n, c, a, b, radius, edge = false) {
    const object = mesh(p, n, rodGeo, c, undefined, undefined, edge);
    track(object, vector(a), vector(b), radius);
    return object;
  }

  function rounded(p, n, c, at, [w, h, d], r = 0.06, edge = true) {
    const x = w / 2, y = h / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-x + r, -y);
    shape.lineTo(x - r, -y);
    shape.quadraticCurveTo(x, -y, x, -y + r);
    shape.lineTo(x, y - r);
    shape.quadraticCurveTo(x, y, x - r, y);
    shape.lineTo(-x + r, y);
    shape.quadraticCurveTo(-x, y, -x, y - r);
    shape.lineTo(-x, -y + r);
    shape.quadraticCurveTo(-x, -y, -x + r, -y);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth: d, bevelEnabled: true, bevelSegments: 2, bevelSize: 0.014, bevelThickness: 0.014, curveSegments: 5,
    });
    geometry.translate(0, 0, -d / 2);
    return mesh(p, n, geometry, c, at, undefined, edge);
  }

  function shadow(p, x, z, w, d, y = 0.012) {
    return ball(p, 'contact-shadow', material('#846655', true), [x, y, z], [w, 0.006, d], false);
  }

  const api = { THREE, scene, group, mesh, material, box, ball, rounded, ring, rod, track, vector, world, shadow };
  const animate = build(api);
  const look = vector(target);
  const defaultEye = vector(eye);
  const cameraPresets = {
    front: [0, 0.5, 1],
    'three-quarter': [0.32, 0.47, 0.92],
    side: [0.96, 0.46, 0.38],
  };
  const meta = { title, duration, silent: true, state: {} };
  let disposed = false;
  function renderAt(t, { cameraPreset = 'shot' } = {}) {
    if (disposed) throw new Error('Clay Video Animation scene has been disposed');
    if (!Number.isFinite(t)) throw new TypeError('Clay Video Animation time must be finite');
    if (cameraPreset !== 'shot' && !Object.hasOwn(cameraPresets, cameraPreset)) {
      throw new RangeError('Unknown Clay Video Animation camera preset: ' + cameraPreset);
    }
    const state = animate(Math.min(duration, Math.max(0, t)));
    const focus = state.focus ? vector(state.focus) : look;
    if (cameraPreset === 'shot') {
      camera.position.copy(state.eye ? vector(state.eye) : defaultEye);
    } else {
      const distance = defaultEye.clone().sub(look).length();
      camera.position.copy(look).add(vector(cameraPresets[cameraPreset]).normalize().multiplyScalar(distance));
    }
    const cameraTarget = cameraPreset === 'shot' ? focus : look;
    camera.lookAt(cameraTarget);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld(true);
    meta.state = { ...state, cameraTarget: cameraTarget.toArray() };
  }
  renderAt(0);
  return {
    scene, camera, meta, renderAt,
    dispose() {
      if (disposed) return;
      disposed = true;
      for (const item of disposable) item.dispose();
      scene.clear();
    },
  };
}
