import * as THREE from 'three';

const folder = '08-bakit-may-tsokolate-sa-cashier/packaging';

// Each rectangle samples the printed face of the product photograph.
const artwork = {
  cloud9: ['cloud9.jpg', [0.045, 0.35, 0.957, 0.611]],
  chocNut: ['choc-nut.jpg', [0.135, 0.367, 0.873, 0.627]],
  maxx: ['maxx.jpg', [0.254, 0.363, 0.756, 0.656]],
  dynamite: ['dynamite.jpg', [0.206, 0.221, 0.809, 0.521]],
  xo: ['xo.png', [0.24, 0.15, 0.78, 0.427]],
  duracell: ['duracell.png', [0.098, 0.019, 0.901, 0.984]],
  energizer: ['energizer.png', [0.062, 0, 0.932, 1]],
  oil: ['golden-fiesta.png', [0.039, 0.205, 0.961, 0.416]],
  rice: ['dona-maria.jpg', [0.296, 0.298, 0.728, 0.801]],
  mega: ['mega.jpg', [0.287, 0.235, 0.707, 0.887]],
  sardines555: ['555.jpg', [0.246, 0.175, 0.732, 0.868]],
};

export async function loadPackagingImages(resolveFile) {
  const loader = new THREE.ImageLoader();
  const images = await Promise.all(Object.entries(artwork).map(async ([id, [file, crop]]) => {
    try {
      return [id, {image: await loader.loadAsync(resolveFile(`${folder}/${file}`)), crop}];
    } catch {
      throw new Error(`Missing checkout packaging artwork: ${file}`);
    }
  }));
  return Object.fromEntries(images);
}

export function packageMaterials(images) {
  return Object.fromEntries(Object.entries(images).map(([id, {image, crop}]) => {
    const [left, top, right, bottom] = crop;
    const map = new THREE.Texture(image);
    map.colorSpace = THREE.SRGBColorSpace;
    map.offset.set(left, 1 - bottom);
    map.repeat.set(right - left, bottom - top);
    map.anisotropy = 4;
    map.needsUpdate = true;
    return [id, new THREE.MeshBasicMaterial({
      map, toneMapped: false, alphaTest: 0.45,
    })];
  }));
}

export function packageFace(parent, material, width, height, x, y, z) {
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  face.position.set(x, y, z);
  parent.add(face);
  return face;
}
