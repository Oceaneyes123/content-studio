import * as THREE from "three";
import { Batch, makeToonMaterial, type StageSetHandle } from "../../engine";
import { shotAt } from "./PLAN";

const toon = (color: string) => makeToonMaterial({ color, blotch: .025 });
const ink = toon("#2f313a");
const cream = toon("#f9e8c3");
const paper = toon("#fff4db");
const oak = toon("#bc845b");
const timber = toon("#765245");
const tile = toon("#c1d6cc");
const sea = toon("#538dae");
const green = toon("#368151");
const moss = toon("#76a875");
const maroon = toon("#9b3744");
const red = toon("#ce414f");
const gold = toon("#f1b74d");
const glaze = toon("#b85b35");
const char = toon("#59352e");
const bone = toon("#f4ddb0");
const asphalt = toon("#626d81");
const metal = toon("#798590");
const riceWhite = toon("#f7edcf");
const riceShade = toon("#e5d6ac");
const distant = toon("#a0b5bc");
const distantRoof = toon("#879eab");
const skin = toon("#bb8662");
const cube = new THREE.BoxGeometry();
const sphere = new THREE.SphereGeometry(1, 14, 9);
const cylinder = new THREE.CylinderGeometry(1, 1, 1, 24);
const ease = THREE.MathUtils.smootherstep;
const lerp = THREE.MathUtils.lerp;
type Vec = [number, number, number];
export type StoreLogos = { bee: HTMLImageElement; jollibee: HTMLImageElement; inasal: HTMLImageElement };
type Signs = { jollibee: THREE.MeshBasicMaterial; inasal: THREE.MeshBasicMaterial };

function fasciaMaterial(images: HTMLImageElement[], color: string) {
  const canvas = document.createElement("canvas");
  canvas.width = 768;
  canvas.height = 224;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to draw a storefront sign");
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const ratios = images.map((image) => image.naturalWidth / image.naturalHeight);
  const gap = 18;
  const aspect = ratios.reduce((a, b) => a + b);
  const gaps = gap * (images.length - 1);
  const height = Math.min(208, (canvas.width - 145 - gaps) / aspect);
  let x = (canvas.width - aspect * height - gaps) / 2;
  for (const [i, image] of images.entries()) {
    const width = ratios[i] * height;
    ctx.drawImage(image, x, (canvas.height - height) / 2, width, height);
    x += width + gap;
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map, toneMapped: false });
}

function fascia(parent: THREE.Group, material: THREE.MeshBasicMaterial, width: number, height: number, pos: Vec) {
  const sign = new THREE.Mesh(new THREE.PlaneGeometry(width, height), material);
  sign.position.set(...pos);
  parent.add(sign);
}

function group(parent?: THREE.Group, pos: Vec = [0, 0, 0]) {
  const result = new THREE.Group();
  result.position.set(...pos);
  parent?.add(result);
  return result;
}

function stage(id: string): StageSetHandle {
  return { id, group: group(), sockets: {}, practicals: [] };
}

function mesh(parent: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, size: Vec, pos: Vec) {
  const result = new THREE.Mesh(geo, mat);
  result.position.set(...pos);
  result.scale.set(...size);
  result.castShadow = result.receiveShadow = true;
  parent.add(result);
  return result;
}

const box = (g: THREE.Group, m: THREE.Material, size: Vec, pos: Vec) => mesh(g, cube, m, size, pos);
const ball = (g: THREE.Group, m: THREE.Material, size: Vec, pos: Vec) => mesh(g, sphere, m, size, pos);
const disc = (g: THREE.Group, m: THREE.Material, r: number, h: number, pos: Vec) =>
  mesh(g, cylinder, m, [r, h, r], pos);

function batchStatic(parent: THREE.Group) {
  const batch = new Batch();
  for (const child of [...parent.children]) {
    if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) continue;
    child.updateMatrix();
    batch.add(child.geometry, child.material, (geo) => geo.applyMatrix4(child.matrix));
    parent.remove(child);
  }
  batch.flush(parent);
}

function room(parent: THREE.Group, color: THREE.Material, band: THREE.Material) {
  box(parent, oak, [9, .14, 8], [0, -.09, 0]);
  box(parent, color, [9, 4.2, .16], [0, 2, -1.67]);
  box(parent, band, [9, .76, .08], [0, .39, -1.55]);
  for (const x of [-2.18, -.27, 1.63]) {
    box(parent, timber, [1.51, 1.22, .10], [x, 1.91, -1.53]);
    box(parent, sea, [1.40, 1.11, .08], [x, 1.91, -1.46]);
    box(parent, tile, [1.35, .28, .02], [x, 1.48, -1.407]);
    box(parent, cream, [.051, 1.10, .06], [x, 1.91, -1.405]);
    box(parent, cream, [1.42, .05, .06], [x, 1.79, -1.405]);
  }
  for (const x of [-1.55, 1.35]) {
    box(parent, timber, [.64, .49, .20], [x, .86, -.83]);
    box(parent, band, [.62, .42, .10], [x, .87, -.71]);
    box(parent, timber, [.69, .065, .44], [x, .56, -.63]);
  }
}

function table(parent: THREE.Group, surface = oak) {
  box(parent, surface, [2.53, .085, .88], [0, .965, .54]);
  box(parent, timber, [2.47, .084, .07], [0, .906, .966]);
  for (const x of [-1.04, 1.04]) box(parent, timber, [.09, .91, .10], [x, .45, .81]);
}

function rice(parent: THREE.Group, pos: Vec, scale = 1) {
  const mound = group(parent, pos);
  mound.scale.setScalar(scale);
  ball(mound, riceWhite, [.151, .081, .142], [0, .054, 0]);
  const batch = new Batch();
  for (let i = 0; i < 42; i++) {
    const a = i * 2.399963;
    const r = .14 * Math.sqrt((i + .5) / 42);
    const y = .057 + .077 * Math.sqrt(1 - (r / .153) ** 2);
    const matrix = new THREE.Matrix4().compose(
      new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r),
      new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), a),
      new THREE.Vector3(.023, .009, .010),
    );
    batch.add(sphere, i % 8 === 0 ? riceShade : riceWhite, (geo) => geo.applyMatrix4(matrix));
  }
  batch.flush(mound);
  return mound;
}

function chicken(parent: THREE.Group, pos: Vec, scale = 1) {
  const piece = group(parent, pos);
  piece.scale.setScalar(scale);
  ball(piece, glaze, [.176, .075, .102], [.023, .045, -.011]).rotation.y = -.39;
  ball(piece, glaze, [.125, .055, .068], [-.119, .040, .028]).rotation.y = -.44;
  ball(piece, bone, [.038, .023, .023], [-.221, .032, .061]);
  for (let i = 0; i < 4; i++) {
    ball(piece, char, [.011, .010, .063 - Math.abs(i - 1.5) * .010],
      [-.049 + i * .055, .107 - Math.abs(i - 1.5) * .011, -.011]).rotation.y = .46;
  }
  batchStatic(piece);
  return piece;
}

function meal(parent: THREE.Group, pos: Vec) {
  const tray = group(parent, pos);
  disc(tray, cream, .248, .032, [0, .02, 0]);
  ball(tray, green, [.222, .011, .185], [0, .04, 0]).rotation.y = .35;
  rice(tray, [.081, .049, -.058], .84);
  chicken(tray, [-.028, .046, .09], .77);
  return tray;
}

function paddle(parent: THREE.Group) {
  const utensil = group(parent);
  ball(utensil, cream, [.138, .029, .103], [0, 0, 0]);
  box(utensil, oak, [.32, .039, .055], [.25, .002, 0]).rotation.z = .19;
  rice(utensil, [0, .022, -.003], .78);
  return utensil;
}

function dining() {
  const set = stage("dining");
  const g = set.group;
  room(g, tile, green);
  table(g);
  disc(g, red, .045, .14, [-.45, 1.08, .51]);
  disc(g, gold, .039, .125, [-.56, 1.07, .55]);
  const glass = disc(g, sea, .044, .151, [.51, 1.086, .35]);
  glass.rotation.z = -.025;
  batchStatic(g);

  const plate = meal(g, [.13, 1.01, .60]);
  const scoop = paddle(g);
  const second = rice(plate, [.077, .145, -.056], .78);
  const steam = Array.from({ length: 4 }, () => ball(g, cream, [.025, .052, .022], [0, 0, 0]));
  set.sockets.meal = group(plate, [0, .17, 0]);
  set.sockets.plateRim = group(plate, [-.20, .039, .08]);
  set.onTick = (t) => {
    const shot = shotAt(t);
    const serving = shot === 23 ? ease(t, 74.96, 76.62) : shot === 2 ? 1 : 0;
    const retract = shot === 23 ? ease(t, 77.0, 78.5) : 0;
    const wobble = shot === 2 ? Math.sin((t - 2.75) * 15) * .085 * (1 - ease(t, 3.12, 4.35)) : 0;
    plate.position.z = shot === 22 ? lerp(.74, .60, ease(t, 71.52, 73.78)) : .60;
    scoop.position.set(lerp(.35, .19, serving) + .17 * retract, lerp(1.46, 1.23, serving) + .25 * retract, .60);
    scoop.rotation.set(.03, .06, -.23 - .52 * serving + .33 * retract);
    scoop.visible = shot !== 22;
    second.visible = shot === 2 || (shot === 23 && serving > .83);
    second.rotation.z = wobble;
    for (const [i, puff] of steam.entries()) {
      const phase = (t * .79 + i * .22) % 1;
      puff.position.set(.07 + Math.sin(phase * 6 + i) * .049, 1.15 + phase * .29, .65);
      puff.scale.setScalar(.018 * Math.sin(Math.PI * phase));
      puff.visible = shot === 2 || shot === 23;
    }
  };
  return set;
}

function rumor() {
  const set = stage("rumor");
  const g = set.group;
  room(g, cream, moss);
  table(g, tile);
  box(g, metal, [.54, .187, .40], [.22, 1.12, .44]);
  box(g, ink, [.34, .135, .20], [.22, 1.25, .43]).rotation.x = -.19;
  box(g, moss, [.22, .072, .018], [.22, 1.26, .54]);
  const drawer = group(g, [.22, 1.04, .64]);
  box(drawer, ink, [.47, .042, .31], [0, 0, 0]);
  box(drawer, metal, [.48, .085, .035], [0, .027, .168]);
  for (const x of [-.21, -.07, .07, .21]) box(drawer, metal, [.018, .049, .28], [x, .039, -.003]);
  disc(g, cream, .204, .027, [-.28, 1.021, .63]);
  const pile = group(g, [-.29, 1.045, .64]);
  for (let i = 0; i < 4; i++) rice(pile, [Math.sin(i * 1.8) * .036, i * .105, 0], 1.07 - i * .09);
  set.sockets.till = group(drawer, [.03, .08, .14]);
  batchStatic(g);
  set.onTick = (t) => {
    const id = shotAt(t);
    const start = id === 3 ? 4.36 : id === 6 ? 16.02 : 32.34;
    drawer.position.z = .53 + ease(t, start + .12, start + 1.08) * .27;
    pile.rotation.z = Math.sin((t - start) * 7) * .064;
  };
  return set;
}

function stall(signs: Signs) {
  const set = stage("iloilo");
  const g = set.group;
  box(g, tile, [11, .12, 8], [0, -.07, 0]);
  box(g, cream, [2.68, 2.5, .16], [0, 1.23, -.97]);
  box(g, timber, [2.03, 1.09, .056], [0, 1.45, -.859]);
  box(g, ink, [1.88, .95, .055], [0, 1.47, -.823]);
  for (const x of [-1.26, 1.26]) box(g, timber, [.076, 2.38, .08], [x, 1.18, .28]);
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * .241;
    box(g, i % 2 ? cream : green, [.239, .065, 1.64], [x, 2.36, -.21]).rotation.x = .12;
    box(g, i % 2 ? cream : green, [.239, .15, .051], [x, 2.20, .62]);
  }
  box(g, green, [1.38, .337, .083], [0, 2.43, .592]);
  fascia(g, signs.inasal, 1.37, .33, [0, 2.43, .635]);
  for (const [x, color] of [[-2.1, gold], [2.4, sea]] as const) {
    box(g, color, [1.23, 1.74, .52], [x, .86, -1.17]);
    box(g, timber, [1.33, .13, .65], [x, 1.77, -1.13]);
    box(g, sea, [.59, .70, .09], [x, 1.06, -.86]);
  }
  box(g, timber, [2.05, .72, .69], [0, .48, .49]);
  box(g, oak, [2.15, .07, .78], [0, .866, .49]);
  box(g, ink, [.89, .15, .52], [.23, .958, .49]);
  box(g, char, [.73, .05, .41], [.23, 1.045, .49]);
  for (let i = 0; i < 11; i++) {
    box(g, metal, [.015, .020, .47], [-.138 + i * .073, 1.075, .49]);
    ball(g, i % 3 ? glaze : gold, [.033, .015, .032], [-.138 + i * .073, 1.069, .42 + .12 * (i % 2)]);
  }
  const skewers = [-.035, .21, .45].map((x, i) => {
    const skewer = group(g, [x, 1.10, .54]);
    box(skewer, bone, [.017, .016, .62], [0, 0, .038]);
    chicken(skewer, [0, .006, -.043], .48).rotation.y = i % 2 ? -.75 : .72;
    return skewer;
  });
  meal(g, [-.61, .901, .59]).scale.setScalar(.81);
  const vapors = Array.from({ length: 5 }, () => ball(g, riceWhite, [.04, .06, .04], [0, 1.2, 0]));
  set.sockets.grill = group(g, [.22, 1.18, .48]);
  batchStatic(g);
  set.onTick = (t) => {
    for (const [i, skewer] of skewers.entries()) skewer.rotation.z = Math.PI * ease(t, 23.65 + i * .23, 24.42 + i * .23);
    for (const [i, puff] of vapors.entries()) {
      const a = (t * .80 + i * .195) % 1;
      puff.position.set(.03 + i * .089 + .10 * a, 1.20 + a * .45, .44);
      puff.scale.setScalar(.036 * Math.sin(Math.PI * a));
    }
  };
  return set;
}

function storefront(g: THREE.Group, signs: Signs, pos: Vec, isGreen: boolean, size = 1) {
  const shop = group(g, pos);
  shop.scale.setScalar(size);
  const brand = isGreen ? green : red;
  box(shop, cream, [.84, .62, .63], [0, .322, 0]);
  box(shop, brand, [.92, .14, .71], [0, .659, 0]);
  box(shop, isGreen ? gold : maroon, [.88, .048, .11], [0, .555, .322]);
  box(shop, ink, [.25, .40, .029], [.088, .25, .331]);
  box(shop, sea, [.20, .347, .04], [.088, .255, .35]);
  box(shop, sea, [.19, .208, .035], [-.22, .33, .339]);
  box(shop, cream, [.021, .208, .036], [-.22, .33, .363]);
  for (let i = 0; i < 6; i++) box(shop, i % 2 ? cream : brand, [.135, .036, .173],
    [(i - 2.5) * .135, .495, .391]).rotation.x = -.23;
  box(shop, timber, [.37, .037, .13], [0, .062, .383]);
  batchStatic(shop);
  fascia(shop, isGreen ? signs.inasal : signs.jollibee, .887, .197, [0, .635, .37]);
  return shop;
}

function patron(g: THREE.Group, top: THREE.Material) {
  const person = group(g);
  ball(person, skin, [.064, .063, .060], [0, .244, .002]);
  ball(person, ink, [.060, .025, .057], [0, .283, -.009]);
  ball(person, top, [.064, .064, .046], [0, .141, 0]);
  for (const x of [-.027, .027]) {
    box(person, ink, [.026, .078, .024], [x, .065, 0]);
    ball(person, timber, [.023, .014, .036], [x, .022, .016]);
  }
  batchStatic(person);
  return person;
}

function market(signs: Signs) {
  const set = stage("market");
  const g = set.group;
  box(g, moss, [8, .16, 8], [0, -.105, 0]);
  box(g, asphalt, [5, .03, 1.02], [0, .001, .78]);
  box(g, cream, [5, .04, .32], [0, .027, .267]);
  for (let i = 0; i < 11; i++) box(g, gold, [.144, .005, .018], [(i - 5) * .365, .020, 1.13]);
  for (let i = 0; i < 9; i++) {
    const x = (i - 4) * .72;
    const height = .60 + ((i * 7) % 5) * .15;
    const z = -2.7 - (i % 3) * .23;
    box(g, distant, [.65, height, .48], [x, height / 2, z]);
    box(g, distantRoof, [.69, .08, .53], [x, height, z]);
    box(g, sea, [.29, .14, .028], [x, height - .22, z + .25]);
  }
  for (const x of [-1.43, 1.43]) {
    disc(g, timber, .042, .62, [x, .27, -.39]);
    ball(g, moss, [.28, .27, .29], [x, .72, -.39]);
    ball(g, green, [.21, .22, .22], [x - .12, .69, -.37]);
  }
  storefront(g, signs, [-.55, .054, -.24], false);
  storefront(g, signs, [.55, .054, -.24], true);
  const people = Array.from({ length: 7 }, (_, i) => patron(g, [sea, gold, red, cream, moss][i % 5]));
  const route = group(g);
  box(route, maroon, [.48, .057, .27], [-.63, .059, .87]);
  box(route, red, [.47, .027, .028], [-.63, .091, 1.012]);
  box(route, red, [.47, .027, .028], [-.63, .091, .729]);
  batchStatic(route);
  const coins = Array.from({ length: 5 }, () => disc(route, gold, .049, .018, [0, .08, 0]));
  batchStatic(g);
  set.onTick = (t) => {
    const id = shotAt(t);
    for (const [i, person] of people.entries()) {
      const a = id >= 12 ? ease(t, 40.45 + i * .68, 42.30 + i * .68) : 0;
      const overflow = i >= 4;
      const x0 = -.66 + i * .073;
      const x1 = .68 - i * .068;
      const z0 = .28 + i * .108;
      const z1 = .245 + i * .108;
      const detour = Math.sin(a * Math.PI) * .34;
      person.position.set(lerp(x0, x1, a), .051 + .018 * Math.abs(Math.sin(t * 14 + i)) * Math.sin(a * Math.PI),
        lerp(z0, z1, a) + detour);
      person.rotation.y = Math.PI + Math.sin(a * Math.PI) * 1.32;
      person.visible = id >= 12 && (!overflow || t >= 43.8) && id <= 21;
    }
    route.visible = id === 20 || id === 21;
    for (const [i, coin] of coins.entries()) {
      const u = (Math.max(0, t - 64.15) * .45 + i * .16) % 1;
      coin.visible = t >= 64.35 + i * .31;
      coin.position.set(lerp(.62, -.63, u), .082 + Math.sin(u * Math.PI) * .23, lerp(.18, .87, u));
      coin.rotation.set(u * Math.PI * 3, 0, .12);
    }
  };
  return set;
}

function coinStack(g: THREE.Group, pos: Vec, count: number, radius = .105) {
  const stack = group(g, pos);
  for (let i = 0; i < count; i++) disc(stack, i % 3 === 1 ? cream : gold, radius, .027, [0, .016 + i * .031, 0]);
  batchStatic(stack);
  return stack;
}

function boardroom(signs: Signs) {
  const set = stage("deal");
  const g = set.group;
  room(g, tile, sea);
  table(g, oak);
  const contract = group(g, [0, 1.014, .58]);
  box(contract, timber, [1.10, .028, .584], [0, -.008, 0]);
  box(contract, paper, [1.04, .018, .53], [0, .012, 0]);
  for (const x of [-.33, -.14, .115]) box(contract, oak, [.134, .006, .014], [x, .025, -.18]);
  const chips = Array.from({ length: 10 }, (_, i) => {
    const tileGroup = group(contract, [(i % 5 - 2) * .159, .046, i < 5 ? -.073 : .112]);
    box(tileGroup, green, [.124, .031, .137], [0, .013, 0]);
    box(tileGroup, red, [.124, .031, .137], [0, -.018, 0]);
    return tileGroup;
  });
  const miniLeft = storefront(g, signs, [-.67, 1.014, .46], false, .49);
  const miniRight = storefront(g, signs, [.68, 1.014, .46], true, .49);
  const stacks = [-.27, 0, .27].map((x, index) => coinStack(g, [x, 1.015, .59], 7 + index * 2));
  const price = [-.40, .40].map((x, i) => {
    const marker = group(g, [x, 1.224, .34]);
    box(marker, i ? green : red, [.26, .24, .074], [0, 0, 0]);
    box(marker, paper, [.16, .027, .012], [0, -.025, .042]);
    box(marker, paper, [.112, .023, .012], [0, .035, .042]);
    return marker;
  });
  const savings = [-.38, .38].map((x) => coinStack(g, [x, 1.015, .70], 9, .128));
  set.sockets.contract = group(contract, [0, .078, .20]);
  set.sockets.cash = group(g, [-.07, 1.28, .57]);
  batchStatic(g);
  set.onTick = (t) => {
    const id = shotAt(t);
    contract.visible = id === 10 || id === 18;
    miniLeft.visible = miniRight.visible = id === 10 || id === 16;
    for (const [i, chip] of chips.entries()) {
      chip.visible = id === 18;
      const flip = i < 7 ? ease(t, 60.14 + .13 * i, 60.44 + .13 * i) : 0;
      chip.rotation.x = Math.PI * flip;
      chip.position.y = .051 + Math.sin(Math.PI * flip) * .06;
    }
    for (const [i, stack] of stacks.entries()) {
      stack.visible = id === 4 || id === 17 || id === 19;
      const drop = id === 4 ? 1 - ease(t, 8.45 + i * .18, 9.07 + i * .18) : 0;
      const pass = id === 17 ? ease(t, 56.64, 58.78) : id === 19 ? ease(t, 62.35, 62.98) : .5;
      stack.position.set((i - 1) * .278 + lerp(-.42, .32, pass), 1.015 + .24 * drop, .62);
    }
    for (const [i, marker] of price.entries()) {
      marker.visible = savings[i].visible = id === 16;
      const cut = ease(t, 53.42 + i * .19, 54.87 + i * .17);
      marker.position.y = 1.37 - .148 * cut;
      marker.rotation.z = (i ? 1 : -1) * .39 * cut;
      savings[i].scale.y = 1 - cut * .77;
    }
  };
  return set;
}

export function buildSets(logos: StoreLogos) {
  const signs = {
    jollibee: fasciaMaterial([logos.bee, logos.jollibee], "#fff7e2"),
    inasal: fasciaMaterial([logos.inasal], "#056737"),
  };
  return [dining(), rumor(), stall(signs), market(signs), boardroom(signs)];
}
