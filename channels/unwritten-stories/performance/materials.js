import * as T from "three";

// Pure-JS deterministic PRNG so DataTextures work identically in Node and Chromium.
function hash2(x, y, seed = 17) {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = ((h ^ (h >> 13)) * 1274126177) | 0;
  return ((h ^ (h >> 16)) >>> 0) / 4294967295;
}

function makePatternTexture(size, repeatX, repeatY, sampler) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const [r, g, b, a = 255] = sampler(x, y, size);
      const i = (y * size + x) * 4;
      data[i] = Math.max(0, Math.min(255, Math.round(r)));
      data[i + 1] = Math.max(0, Math.min(255, Math.round(g)));
      data[i + 2] = Math.max(0, Math.min(255, Math.round(b)));
      data[i + 3] = Math.max(0, Math.min(255, Math.round(a)));
    }
  }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.colorSpace = T.SRGBColorSpace;
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function makeBumpTexture(size, repeatX, repeatY, heightFn) {
  const data = new Uint8Array(size * size * 4);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      const v = Math.max(0, Math.min(255, Math.round(heightFn(x, y, size) * 255)));
      const i = (y * size + x) * 4;
      data[i] = v;
      data[i + 1] = v;
      data[i + 2] = v;
      data[i + 3] = 255;
    }
  }
  const tex = new T.DataTexture(data, size, size, T.RGBAFormat);
  tex.wrapS = T.RepeatWrapping;
  tex.wrapT = T.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.magFilter = T.LinearFilter;
  tex.minFilter = T.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.needsUpdate = true;
  return tex;
}

function hexToSrgb(hex) {
  return [(hex >> 16) & 255, (hex >> 8) & 255, hex & 255];
}

export function createCharacterMaterials(second = false) {
  const [cr, cg, cb] = hexToSrgb(second ? 0x3a5657 : 0x263250);
  const ribTex = makePatternTexture(64, 18, 18, (x, y) => {
    const wale = Math.sin((x / 64) * Math.PI * 2 * 8);
    const course = Math.sin((y / 64) * Math.PI * 2 * 16);
    const noise = (hash2(x, y, 1) - 0.5) * 0.04;
    const mod = 1 + 0.085 * wale + 0.025 * course + noise;
    return [cr * mod, cg * mod, cb * mod];
  });
  const ribBump = makeBumpTexture(64, 18, 18, (x, y) => {
    const wale = 0.5 + 0.35 * Math.sin((x / 64) * Math.PI * 2 * 8);
    const course = 0.1 * Math.sin((y / 64) * Math.PI * 2 * 16);
    return wale + course;
  });

  const [tr, tg, tb] = hexToSrgb(0x32333b);
  const twillTex = makePatternTexture(64, 16, 16, (x, y) => {
    const diag = Math.sin(((x + y) / 64) * Math.PI * 2 * 8);
    const noise = (hash2(x, y, 2) - 0.5) * 0.035;
    const mod = 1 + 0.055 * diag + noise;
    return [tr * mod, tg * mod, tb * mod];
  });

  const [lr, lg, lb] = hexToSrgb(0xd4c2a7);
  const linenTex = makePatternTexture(64, 14, 14, (x, y) => {
    const warp = Math.sin((x / 64) * Math.PI * 2 * 12);
    const weft = Math.sin((y / 64) * Math.PI * 2 * 12);
    const noise = (hash2(x, y, 3) - 0.5) * 0.03;
    const mod = 1 + 0.032 * (warp * weft) + noise;
    return [lr * mod, lg * mod, lb * mod];
  });

  const [sr, sg, sb] = hexToSrgb(0x633e32);
  const leatherTex = makePatternTexture(64, 6, 6, (x, y) => {
    const grain = (hash2(x >> 1, y >> 1, 4) - 0.5) * 0.08;
    const mod = 1 + grain;
    return [sr * mod, sg * mod, sb * mod];
  });

  return {
    skin: new T.MeshStandardMaterial({
      color: 0x9b5e39,
      vertexColors: true,
      flatShading: true,
      roughness: 0.60,
      metalness: 0.0,
    }),
    hair: new T.MeshStandardMaterial({
      color: 0x3b3e4b,
      vertexColors: true,
      flatShading: true,
      roughness: 0.68,
      metalness: 0.02,
    }),
    cardigan: new T.MeshStandardMaterial({
      color: 0xffffff,
      map: ribTex,
      bumpMap: ribBump,
      bumpScale: 0.0022,
      vertexColors: true,
      flatShading: true,
      roughness: 0.86,
      metalness: 0.0,
    }),
    cardiganTrim: new T.MeshStandardMaterial({
      color: 0xeef1f8,
      map: ribTex,
      bumpMap: ribBump,
      bumpScale: 0.0028,
      vertexColors: true,
      flatShading: true,
      roughness: 0.88,
      metalness: 0.0,
    }),
    shirt: new T.MeshStandardMaterial({
      color: 0xffffff,
      map: linenTex,
      vertexColors: true,
      flatShading: true,
      roughness: 0.78,
      metalness: 0.0,
    }),
    trousers: new T.MeshStandardMaterial({
      color: 0xffffff,
      map: twillTex,
      vertexColors: true,
      flatShading: true,
      roughness: 0.82,
      metalness: 0.0,
    }),
    leather: new T.MeshStandardMaterial({
      color: 0xffffff,
      map: leatherTex,
      vertexColors: true,
      flatShading: true,
      roughness: 0.52,
      metalness: 0.04,
    }),
    sole: new T.MeshStandardMaterial({
      color: 0x261d1d,
      flatShading: true,
      roughness: 0.75,
      metalness: 0.0,
    }),
    brass: new T.MeshStandardMaterial({
      color: 0xd49c45,
      flatShading: true,
      roughness: 0.32,
      metalness: 0.72,
    }),
    lanyard: new T.MeshStandardMaterial({
      color: 0xc98a38,
      vertexColors: true,
      flatShading: true,
      roughness: 0.72,
      metalness: 0.05,
    }),
    button: new T.MeshStandardMaterial({
      color: 0x5c4237,
      flatShading: true,
      roughness: 0.48,
      metalness: 0.08,
    }),
    watchDial: new T.MeshStandardMaterial({
      color: 0xe6d6bc,
      flatShading: true,
      roughness: 0.38,
      metalness: 0.05,
    }),
  };
}
