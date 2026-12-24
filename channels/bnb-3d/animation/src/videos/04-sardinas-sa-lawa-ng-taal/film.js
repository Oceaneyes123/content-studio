import * as THREE from 'three';

const width = 1080;
const height = 1920;
const waterBlue = new THREE.Color('#286d9a');
const freshBlue = new THREE.Color('#268c96');
const ease = (start, end, value) => THREE.MathUtils.smoothstep(value, start, end);

function polygon(points) {
  const shape = new THREE.Shape();
  points.forEach(([x, z], index) => {
    if (index === 0) shape.moveTo(x, -z);
    else shape.lineTo(x, -z);
  });
  shape.closePath();
  return shape;
}

function surface(points, material, elevation) {
  const mesh = new THREE.Mesh(new THREE.ShapeGeometry(polygon(points)), material);
  mesh.rotation.x = -Math.PI / 2;
  mesh.position.y = elevation;
  return mesh;
}

function lit(color, extra = {}) {
  return new THREE.MeshStandardMaterial({color, roughness: 0.75, ...extra});
}

function lights(scene, sky, ground, key) {
  scene.add(new THREE.HemisphereLight(sky, ground, 2.2));
  const sun = new THREE.DirectionalLight(key, 2.8);
  sun.position.set(-6, 9, 4);
  scene.add(sun);
}

function fishMesh() {
  const fish = new THREE.Group();
  const silver = lit('#9fbccc', {metalness: 0.26, roughness: 0.33});
  const blue = lit('#356679', {roughness: 0.47});
  const white = lit('#e4eee6');
  const pupil = lit('#132434');
  const sphere = new THREE.SphereGeometry(1, 28, 16);
  function oval(material, size, center) {
    const mesh = new THREE.Mesh(sphere, material);
    mesh.scale.set(...size);
    mesh.position.set(...center);
    fish.add(mesh);
  }
  oval(silver, [0.97, 0.22, 0.14], [0, 0, 0]);
  oval(blue, [0.83, 0.12, 0.115], [-0.06, 0.115, 0]);
  for (const side of [-1, 1]) {
    oval(white, [0.074, 0.072, 0.037], [0.68, 0.047, side * 0.103]);
    oval(pupil, [0.039, 0.045, 0.024], [0.696, 0.05, side * 0.13]);
  }
  const fin = lit('#527e8f', {side: THREE.DoubleSide});
  function finMesh(points, index) {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(points.flat(), 3));
    geometry.setIndex(index);
    geometry.computeVertexNormals();
    return new THREE.Mesh(geometry, fin);
  }
  const tail = finMesh([[0.05, 0, 0], [-0.53, 0.29, 0], [-0.34, 0, 0], [-0.53, -0.26, 0]], [0, 1, 2, 0, 2, 3]);
  tail.position.x = -0.85;
  fish.add(tail);
  fish.add(finMesh([[-0.25, 0.13, 0], [0.17, 0.18, 0], [-0.17, 0.42, 0]], [0, 1, 2]));
  return {fish, tail};
}

function underwater() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#0b4b67');
  scene.fog = new THREE.FogExp2('#0b4b67', 0.075);
  lights(scene, '#c8f5ff', '#246882', '#c5f7ff');
  const camera = new THREE.PerspectiveCamera(36, width / height, 0.1, 80);
  const school = Array.from({length: 23}, (_, index) => {
    const model = fishMesh();
    const lead = index === 0;
    const scale = lead ? 1.25 : 0.37 + (index % 5) * 0.075;
    model.fish.scale.setScalar(scale);
    scene.add(model.fish);
    return model;
  });
  const dust = new Float32Array(195 * 3);
  for (let index = 0; index < dust.length; index += 3) {
    dust[index] = 11 * Math.sin(index * 71.22);
    dust[index + 1] = 10 * Math.cos(index * 53.4);
    dust[index + 2] = -4 + 8 * Math.sin(index * 13.5);
  }
  const particles = new THREE.BufferGeometry();
  particles.setAttribute('position', new THREE.BufferAttribute(dust, 3));
  scene.add(new THREE.Points(particles, new THREE.PointsMaterial({color: '#add5da', size: 0.035, transparent: true, opacity: 0.62})));
  return {scene, camera, draw(seconds) {
    school.forEach(({fish, tail}, index) => {
      const lead = index === 0;
      const x = lead ? -0.12 + seconds * 0.46 : Math.sin(index * 2.34) * 5 + seconds * 0.48;
      const y = lead ? 0.25 + seconds * 0.08 : Math.cos(index * 5.37) * 4.1;
      const z = lead ? 0.1 : -2 - (index % 6) * 0.85;
      const swim = seconds * (lead ? 7.4 : 9) + index * 2;
      fish.position.set(x, y + Math.sin(swim * 0.35) * 0.13, z);
      fish.rotation.set(0, 0.19 + Math.sin(swim) * 0.065, 0.04);
      tail.rotation.y = Math.sin(swim) * 0.46;
    });
    const pull = ease(2.0, 4.1, seconds);
    camera.position.set(seconds * 0.44, 0.5 + pull * 2.7, 9.7 + pull * 5.6);
    camera.lookAt(seconds * 0.44, 0.3, -0.6);
  }};
}

// Diagram: north is up. The southwestern outlet connects the lake to the bay.
const lake = [[-2.45,-2.7],[-2.4,-3.6],[-1.65,-4.42],[-0.43,-4.7],[0.48,-4.53],[1.18,-4.8],[2.3,-4.27],[2.78,-3.65],[2.7,-2.85],[2.23,-2.24],[2.76,-1.57],[2.98,-0.62],[2.52,0.18],[1.52,0.52],[0.62,0.28],[-0.11,0.67],[-1.28,0.53],[-2.12,0.12],[-2.33,-0.62],[-1.96,-1.28],[-2.38,-1.9]];
const bay = [[-4.6,2.32],[-3.88,2.4],[-3.42,2.65],[-2.92,2.79],[-2.68,3.12],[-1.95,3.25],[-1.57,3.78],[-0.89,4.22],[-0.56,5.62],[-4.6,5.62]];
const island = [[-0.83,-2.53],[-0.44,-2.97],[0.19,-2.92],[0.44,-2.58],[0.8,-2.45],[0.81,-1.94],[0.43,-1.69],[0.22,-1.23],[-0.45,-1.19],[-0.92,-1.55],[-1.0,-2.08]];

function relief() {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#132633');
  lights(scene, '#e0f4ed', '#7c977f', '#fff1cf');
  const camera = new THREE.OrthographicCamera(-4.95, 4.95, 8.8, -8.8, 0.1, 80);
  camera.position.set(0, 15.8, 6.2);
  camera.lookAt(0, 0, 0.25);

  const land = new THREE.Mesh(new THREE.BoxGeometry(9.2, 0.65, 12.0), lit('#80996d'));
  land.position.set(0, -0.325, -0.36);
  scene.add(land);
  const lakeMaterial = new THREE.MeshBasicMaterial({color: waterBlue});
  const seaMaterial = new THREE.MeshBasicMaterial({color: waterBlue});
  scene.add(surface(lake, lakeMaterial, 0.041));
  scene.add(surface(bay, seaMaterial, 0.041));
  const volcano = surface(island, lit('#728c59'), 0.085);
  scene.add(volcano);
  const highland = new THREE.SphereGeometry(1, 18, 12);
  const green = lit('#688b5c');
  const ridges = [
    [-3.5,-4.75,1.0,0.66,0.88],[-2.88,-5.1,0.85,0.53,0.63],[-1.95,-5.45,1.05,0.52,0.5],
    [0.65,-5.25,0.95,0.30,0.53],[2.08,-5.15,0.9,0.59,0.74],[3.36,-4.65,0.69,0.79,0.81],
    [3.52,-2.69,0.64,0.5,1.14],[3.65,0.05,0.63,0.4,0.89],[-3.65,-1.65,0.49,0.36,0.97],
    [2.98,2.14,1.1,0.47,1.1],[1.38,3.75,1.04,0.60,0.94],[2.85,4.6,1.2,0.48,0.8],
    [-0.14,-2.16,0.56,0.3,0.59],
  ];
  ridges.forEach(([x, z, sx, sy, sz]) => {
    const hill = new THREE.Mesh(highland, green);
    hill.position.set(x, 0.01, z);
    hill.scale.set(sx, sy, sz);
    scene.add(hill);
  });

  const path = new THREE.CatmullRomCurve3([
    [-1.66, 0.32], [-2.04, 0.8], [-2.37, 1.14], [-2.65, 1.59], [-2.65, 2.04], [-2.92, 2.45], [-2.99, 2.99],
  ].map(([x, z]) => new THREE.Vector3(x, 0.057, z)));
  const channelVertices = [];
  const samples = 40;
  const indices = [];
  const normals = [];
  for (let index = 0; index <= samples; index++) {
    const t = index / samples;
    const point = path.getPoint(t);
    const tangent = path.getTangent(t);
    normals.push({point, dx: tangent.z, dz: -tangent.x});
    channelVertices.push(point.x, point.y, point.z, point.x, point.y, point.z);
    if (index < samples) {
      const base = 2 * index;
      indices.push(base, base + 2, base + 1, base + 1, base + 2, base + 3);
    }
  }
  const channelGeometry = new THREE.BufferGeometry();
  const positions = new THREE.Float32BufferAttribute(channelVertices, 3);
  channelGeometry.setAttribute('position', positions);
  channelGeometry.setIndex(indices);
  const channelColor = new THREE.MeshBasicMaterial({color: waterBlue, side: THREE.DoubleSide});
  const channel = new THREE.Mesh(channelGeometry, channelColor);
  channel.frustumCulled = false;
  scene.add(channel);

  const flow = Array.from({length: 3}, () => {
    const marker = surface([[0,0.15],[-0.07,-0.055],[0,-0.013],[0.07,-0.055]], new THREE.MeshBasicMaterial({color: '#f3edd6', transparent: true}), 0);
    scene.add(marker);
    return marker;
  });

  return {scene, camera, draw(seconds) {
    const narrowing = ease(7.5, 9.3, seconds);
    const freshening = ease(9.15, 11.75, seconds);
    normals.forEach(({point, dx, dz}, index) => {
      const half = THREE.MathUtils.lerp(0.4, 0.085, narrowing);
      positions.setXYZ(index * 2, point.x + dx * half, point.y, point.z + dz * half);
      positions.setXYZ(index * 2 + 1, point.x - dx * half, point.y, point.z - dz * half);
    });
    positions.needsUpdate = true;
    lakeMaterial.color.copy(waterBlue).lerp(freshBlue, freshening);
    channelColor.color.copy(waterBlue).lerp(freshBlue, freshening * 0.62);
    flow.forEach((marker, index) => {
      const progress = ((seconds - 9.4) * 0.27 + index * 0.31 + 3) % 1;
      const t = 0.1 + progress * 0.8;
      const point = path.getPoint(t);
      const tangent = path.getTangent(t);
      marker.position.set(point.x, 0.075, point.z);
      marker.rotation.set(-Math.PI / 2, 0, Math.atan2(tangent.x, tangent.z), 'YXZ');
      marker.material.opacity = ease(9.35, 10.0, seconds) * ease(0, 0.15, progress) * (1 - ease(0.83, 1.0, progress));
    });
  }};
}

export function createPreview(canvas) {
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true, powerPreference: 'high-performance'});
  renderer.setSize(canvas.width, canvas.height, false);
  renderer.setClearColor('#132633');
  const submerged = underwater();
  const diagram = relief();
  return {
    draw(seconds) {
      const shot = seconds < 4.2 ? submerged : diagram;
      shot.draw(seconds);
      renderer.render(shot.scene, shot.camera);
    },
    dispose() {
      for (const {scene} of [submerged, diagram]) {
        const resources = new Set();
        scene.traverse(({geometry, material}) => {
          if (geometry) resources.add(geometry);
          if (material) resources.add(material);
        });
        resources.forEach((resource) => resource.dispose());
      }
      renderer.dispose();
    },
  };
}
