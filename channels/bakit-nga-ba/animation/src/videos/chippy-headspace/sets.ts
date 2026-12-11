import * as THREE from "three";
import { makeToonMaterial, type StageSetHandle } from "../../engine";
import { Batch } from "../../engine/materials/batch";
import { isShot } from "./PLAN";

const toon = (color: string) => makeToonMaterial({ color, blotch: .033 });
const cream = toon("#f2dfb7");
const teal = toon("#4a8b89");
const mint = toon("#94c6ad");
const navy = toon("#273f59");
const wood = toon("#aa6947");
const ochre = toon("#c99c65");
const steel = toon("#8fa7ab");
const darkSteel = toon("#526974");
const red = toon("#c5273b");
const deepRed = toon("#921b35");
const white = toon("#fcf0d6");
const corn = toon("#eeac42");
const toasted = toon("#d17929");
const skin = toon("#b97855");
const asphalt = toon("#6f7a8c");
const fillBlue = new THREE.MeshBasicMaterial({ color: "#63c8d9", transparent: true, opacity: .16, depthWrite: false });
const clearBlue = new THREE.MeshBasicMaterial({ color: "#93d7e1", transparent: true, opacity: .29, depthWrite: false });
const blueDot = new THREE.MeshBasicMaterial({ color: "#68ddec", toneMapped: false });
const warmDot = new THREE.MeshBasicMaterial({ color: "#f4a05b", toneMapped: false });
const blueLine = new THREE.MeshBasicMaterial({ color: "#9ee6e8", toneMapped: false });
const boxGeometry = new THREE.BoxGeometry();
const sphereGeometry = new THREE.SphereGeometry(1, 16, 10);
const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 24);
const chipOutline = new THREE.Shape();
chipOutline.moveTo(-.54, -.30);
chipOutline.quadraticCurveTo(-.60, -.04, -.35, .36);
chipOutline.quadraticCurveTo(-.28, .54, .52, .23);
chipOutline.quadraticCurveTo(.63, .18, .47, -.32);
chipOutline.quadraticCurveTo(.22, -.58, -.54, -.30);
const chipGeometry = new THREE.ExtrudeGeometry(chipOutline, {
  depth: .08, bevelEnabled: true, bevelSegments: 1, bevelSize: .045, bevelThickness: .035,
});
const ease = (t: number, from: number, to: number) => THREE.MathUtils.smootherstep(t, from, to);
const lerp = THREE.MathUtils.lerp;

type V3 = [number, number, number];

function stage(id: string): StageSetHandle {
  return { id, group: new THREE.Group(), sockets: {}, practicals: [] };
}

function group(parent: THREE.Group, x = 0, y = 0, z = 0) {
  const result = new THREE.Group();
  result.position.set(x, y, z);
  parent.add(result);
  return result;
}

function mesh(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material,
  scale: V3, position: V3) {
  const obj = new THREE.Mesh(geometry, material);
  obj.scale.set(...scale);
  obj.position.set(...position);
  obj.castShadow = obj.receiveShadow = !material.transparent;
  parent.add(obj);
  return obj;
}

function box(parent: THREE.Group, material: THREE.Material, w: number, h: number, d: number,
  x = 0, y = 0, z = 0) {
  return mesh(parent, boxGeometry, material, [w, h, d], [x, y, z]);
}

function ball(parent: THREE.Group, material: THREE.Material, w: number, h: number, d: number,
  x = 0, y = 0, z = 0) {
  return mesh(parent, sphereGeometry, material, [w, h, d], [x, y, z]);
}

function cylinder(parent: THREE.Group, material: THREE.Material, r: number, h: number,
  x = 0, y = 0, z = 0) {
  return mesh(parent, cylinderGeometry, material, [r, h, r], [x, y, z]);
}

function socket(set: StageSetHandle, parent: THREE.Group, name: string,
  x = 0, y = 0, z = 0) {
  set.sockets[name] = group(parent, x, y, z);
}

function batchStatic(parent: THREE.Group) {
  const batch = new Batch();
  for (const child of [...parent.children]) {
    if (!(child instanceof THREE.Mesh) || Array.isArray(child.material) || child.material.transparent) continue;
    child.updateMatrix();
    batch.add(child.geometry, child.material, (geometry) => geometry.applyMatrix4(child.matrix));
    parent.remove(child);
  }
  batch.flush(parent);
}

function chip(parent: THREE.Group, size: number, x: number, y: number, z: number, turn = 0) {
  const piece = mesh(parent, chipGeometry, turn > 0 ? toasted : corn, [size, size, size], [x, y, z]);
  piece.rotation.z = turn;
  return piece;
}

function chips(parent: THREE.Group, count: number, tall = false) {
  const pile = group(parent);
  for (let i = 0; i < count; i++) {
    chip(pile, .158 + .018 * (i % 3), (i % 3 - 1) * .154 + .021 * Math.sin(i * 5),
      -.305 + Math.floor(i / 3) * (tall ? .106 : .075), .083 + (i % 2) * .046, (i % 5 - 2) * .38);
  }
  batchStatic(pile);
  return pile;
}

function wrapperMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 720;
  canvas.height = 1000;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Cannot draw the Chippy wrapper");
  const base = ctx.createLinearGradient(0, 0, 720, 0);
  base.addColorStop(0, "#941933");
  base.addColorStop(.26, "#e33142");
  base.addColorStop(.70, "#cf263c");
  base.addColorStop(1, "#a11633");
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, 720, 1000);
  ctx.fillStyle = "#faf2d7";
  ctx.beginPath();
  ctx.moveTo(0, 356);
  ctx.bezierCurveTo(205, 230, 485, 292, 720, 190);
  ctx.lineTo(720, 610);
  ctx.bezierCurveTo(470, 632, 300, 590, 0, 729);
  ctx.closePath();
  ctx.fill();
  const polygon = (cx: number, cy: number, r: number, turn: number, fill: string) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(turn);
    ctx.beginPath();
    ctx.moveTo(-r, r * .55);
    ctx.quadraticCurveTo(-r * .8, -r * .93, -r * .08, -r * .86);
    ctx.quadraticCurveTo(r * .80, -r * .73, r, r * .22);
    ctx.quadraticCurveTo(r * .68, r * .87, -r, r * .55);
    ctx.fillStyle = fill;
    ctx.fill();
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#af642d";
    ctx.stroke();
    ctx.restore();
  };
  polygon(343, 713, 118, -.36, "#f1ae49");
  polygon(465, 730, 105, .38, "#e69239");
  polygon(279, 786, 107, -.12, "#ffc05a");
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff3d2";
  ctx.font = "bold 40px Trebuchet MS";
  ctx.fillText("JACK ’N JILL", 360, 155);
  ctx.save();
  ctx.translate(353, 465);
  ctx.rotate(-.095);
  ctx.font = "italic 900 156px Arial";
  ctx.lineJoin = "round";
  ctx.lineWidth = 12;
  ctx.strokeStyle = "#fff4d7";
  ctx.strokeText("Chippy", 0, 0);
  ctx.fillStyle = "#143b77";
  ctx.fillText("Chippy", 0, 0);
  ctx.restore();
  ctx.fillStyle = "#fff1ce";
  ctx.font = "bold 36px Trebuchet MS";
  ctx.fillText("BARBECUE CORN CHIPS", 360, 867);
  ctx.font = "bold 31px Trebuchet MS";
  ctx.fillText("NET WT 110 g", 360, 926);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map: texture, toneMapped: false });
}

function wrapperGeometry() {
  const face = new THREE.PlaneGeometry(.59, .82, 18, 20);
  const positions = face.getAttribute("position");
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const horizontal = x / .295;
    const vertical = y / .410;
    const swell = Math.max(0, 1 - horizontal ** 2) * Math.max(0, 1 - vertical ** 2);
    positions.setXYZ(i, x * (1 - .055 * Math.cos(vertical * Math.PI)),
      y + .013 * horizontal * vertical, .022 + .139 * swell + .007 * Math.sin(y * 36 + x * 16) * horizontal ** 2);
  }
  face.computeVertexNormals();
  return face;
}

function packet(parent: THREE.Group, art: THREE.Material, geometry: THREE.BufferGeometry,
  x = 0, y = 1.41, z = .44, tall = false) {
  const body = group(parent, x, y, z);
  const skin = group(body);
  const front = mesh(skin, geometry, art, [1, 1, 1], [0, 0, 0]);
  mesh(skin, geometry, red, [1, 1, 1], [0, 0, 0]).rotation.y = Math.PI;
  const lip = group(body, 0, .399);
  box(lip, deepRed, .59, .049, .066);
  for (let i = 0; i < 20; i++) {
    box(lip, red, .013, .04, .025, (i - 9.5) * .027, 0, .024);
  }
  batchStatic(lip);
  box(body, deepRed, .57, .048, .064, 0, -.397);
  const cutaway = group(body);
  box(cutaway, navy, .56, .76, .018, 0, 0, .035);
  box(cutaway, fillBlue, .54, .72, .012, 0, .014, .173);
  const left = box(cutaway, red, .029, .75, .08, -.276, 0, .075);
  const right = box(cutaway, red, .029, .75, .08, .276, 0, .075);
  left.rotation.z = -.023;
  right.rotation.z = .023;
  const pile = chips(cutaway, tall ? 18 : 9, tall);
  const highlight = group(cutaway, 0, tall ? .30 : .015, .193);
  for (let n = 0; n < 7; n++) box(highlight, blueLine, .042, .009, .007, (n - 3) * .069);
  for (const x of [-.234, .234]) {
    box(highlight, blueLine, .008, .29, .007, x, .155);
    box(highlight, blueLine, .041, .008, .007, x, .302);
  }
  return { body, skin, front, lip, cutaway, pile, highlight };
}

type Packet = ReturnType<typeof packet>;

function grip(parent: THREE.Group, x: number, y: number, mirrored = false) {
  const hand = group(parent, x, y, .113);
  hand.rotation.z = mirrored ? -.20 : .20;
  const side = mirrored ? -1 : 1;
  ball(hand, skin, .060, .076, .043);
  for (let i = 0; i < 3; i++) {
    ball(hand, skin, .047, .018, .022, side * (.037 + i * .005), .027 - i * .031, .049);
  }
  batchStatic(hand);
  return hand;
}

function packView(pack: Packet, cutaway: boolean, open = false) {
  pack.front.visible = !cutaway;
  pack.cutaway.visible = cutaway;
  pack.lip.visible = !open;
}

function counter(parent: THREE.Group, woodTop: THREE.Material, face: THREE.Material) {
  box(parent, woodTop, 2.85, .095, 1.04, 0, .99, .28);
  box(parent, face, 2.67, .94, .87, 0, .49, .28);
  box(parent, woodTop, 2.7, .08, .89, 0, .13, .28);
  for (let col = -5; col <= 5; col++) {
    box(parent, mint, .026, .65, .02, col * .229, .53, .725);
  }
}

function shelves(parent: THREE.Group, y0: number, z: number, shades: THREE.Material[]) {
  box(parent, navy, 3.58, 2.43, .16, 0, y0 + .93, z - .21);
  for (const x of [-1.77, 1.77]) box(parent, wood, .085, 2.45, .41, x, y0 + .92, z);
  for (let row = 0; row < 4; row++) {
    const y = y0 + row * .53;
    box(parent, wood, 3.64, .077, .46, 0, y, z);
    box(parent, cream, 3.58, .034, .022, 0, y + .026, z + .24);
    for (let col = 0; col < 12; col++) {
      if ((row + col * 3) % 7 === 0) continue;
      const x = (col - 5.5) * .278;
      const h = .25 + ((col * 3 + row * 7) % 5) * .029;
      const style = shades[(col + row * 2) % shades.length];
      if (col % 4 === 1) {
        cylinder(parent, style, .086, h, x, y + h / 2 + .04, z + .035);
        cylinder(parent, white, .085, .03, x, y + h + .049, z + .035);
      } else {
        box(parent, style, .19, h, .18, x, y + h / 2 + .04, z + .025);
        box(parent, cream, .116, .057, .012, x, y + h * .55, z + .119);
      }
    }
  }
}

function makeShop(art: THREE.Material, geometry: THREE.BufferGeometry) {
  const set = stage("shop");
  const g = set.group;
  const scenery = group(g);
  box(scenery, cream, 12, .12, 10, 0, -.06, -1.1);
  box(scenery, mint, 9, 4.6, .20, 0, 2.15, -2.26);
  shelves(scenery, .78, -1.87, [red, ochre, teal, cream, steel]);
  counter(scenery, wood, teal);
  for (const side of [-1, 1]) {
    box(scenery, teal, .19, 3.6, .21, side * 2.18, 1.75, -.58);
    for (let i = 0; i < 3; i++) {
      const x = side * (1.03 + i * .18);
      cylinder(scenery, i % 2 ? teal : ochre, .074, .22, x, 1.16, .20);
      cylinder(scenery, cream, .078, .025, x, 1.28, .20);
    }
  }
  for (let i = 0; i < 11; i++) {
    const x = (i - 5) * .38;
    box(scenery, i % 2 ? mint : white, .382, .16, .11, x, 2.98, -.17);
  }
  batchStatic(scenery);

  const pack = packet(g, art, geometry);
  const counterHand = grip(pack.body, -.276, -.103);
  socket(set, pack.body, "counterPack", 0, .11, .08);
  socket(set, pack.body, "counterGrip", -.24, -.08, .125);
  socket(set, pack.body, "shopkeeperGrip", .25, -.10, -.035);
  const openPack = packet(g, art, geometry, -.02, 1.28, .40);
  const chipHand = group(g, -.36, 1.63, .60);
  const whole = chip(chipHand, .24, .02, .06, .01, -.2);
  const pieceA = chip(chipHand, .147, -.045, .07, .02, -.35);
  const pieceB = chip(chipHand, .105, .085, .07, .02, .45);
  socket(set, chipHand, "freshChip", -.065, .025, .04);

  set.onTick = (t) => {
    const payoff = isShot(t, 23);
    const rejoin = isShot(t, 24);
    const loop = isShot(t, 25);
    const slide = ease(t, 78.76, 80.55);
    const settle = 1 - ease(t, 80.9, 81.62);
    const tilt = isShot(t, 2) ? .18 * Math.sin(Math.PI * ease(t, 3.71, 7.10)) : 0;
    pack.body.visible = !payoff;
    counterHand.visible = isShot(t, 1, 2) || isShot(t, 5) || isShot(t, 24, 25);
    pack.body.position.set(rejoin ? .58 * (1 - slide) : 0, 1.42 + (loop ? .016 * settle : 0), .44);
    pack.body.rotation.set(0, rejoin ? .62 * (1 - slide) : 0, -.08 + tilt);
    packView(pack, (isShot(t, 2) && t >= 4.20 && t < 6.45) || (isShot(t, 5) && t >= 15.50));
    pack.pile.rotation.z = -.56 * tilt;
    pack.highlight.visible = t >= 15.50 && isShot(t, 5);
    openPack.body.visible = payoff || (rejoin && t < 79.24);
    openPack.body.rotation.set(-.20, -.16, .12);
    packView(openPack, false, t >= 74.98);
    chipHand.visible = payoff && t >= 75.64;
    chipHand.position.y = 1.49 + .19 * ease(t, 75.61, 76.60);
    whole.visible = t < 76.70 || t >= 77.08;
    pieceA.visible = pieceB.visible = !whole.visible;
    pieceB.position.set(.085 + .09 * ease(t, 76.70, 77.04), .07, .02);
  };
  return set;
}

function makeMarket(art: THREE.Material, geometry: THREE.BufferGeometry) {
  const set = stage("market");
  const g = set.group;
  const walls = group(g);
  box(walls, steel, 12, .1, 10, 0, -.05, -1);
  box(walls, cream, 10, 4.4, .2, 0, 2.05, -2.14);
  shelves(walls, .63, -1.78, [teal, ochre, red, steel, white]);
  for (const x of [-1.45, 1.45]) box(walls, mint, .053, .02, 5.6, x, .012, -.6);
  batchStatic(walls);
  const desk = group(g);
  counter(desk, steel, navy);
  batchStatic(desk);

  const pack = packet(g, art, geometry);
  const pinchHand = grip(pack.body, -.287, .091);
  const supportHand = grip(pack.body, .270, -.221, true);
  const overfill = packet(g, art, geometry, 0, 1.45, .46, true);
  const crack = group(overfill.body, .02, .242, .192);
  box(crack, white, .016, .088, .008).rotation.z = -.38;
  box(crack, white, .015, .052, .008, .028, -.051).rotation.z = .51;
  socket(set, pack.body, "marketPack", 0, .09, .08);
  socket(set, pack.body, "marketGrip", -.26, .15, .11);
  socket(set, pack.body, "marketSupport", .17, -.24, .11);
  socket(set, pack.body, "weightLine", -.12, -.30, .16);
  const dust = Array.from({ length: 28 }, (_, i) =>
    ball(g, i % 2 ? corn : toasted, .013 + (i % 4) * .004, .012, .014));
  const coins = Array.from({ length: 3 }, (_, i) =>
    cylinder(g, corn, .052, .018, -.24 + i * .09, 1.065, .63 + (i % 2) * .05));
  const scale = group(g, -.05, 1.04, .40);
  box(scale, teal, .55, .29, .34, 0, .15);
  box(scale, cream, .46, .151, .021, 0, .17, .181);
  for (let i = 0; i < 7; i++) box(scale, darkSteel, .009, .034, .012, (i - 3) * .055, .207, .196);
  const scaleNeedle = group(scale, 0, .117, .209);
  box(scaleNeedle, deepRed, .014, .113, .014, 0, .057);
  box(scale, steel, .62, .042, .44, 0, .31);
  const weighed = chips(scale, 9);
  weighed.position.set(0, .696, .035);
  const emptyFilm = packet(g, art, geometry, .10, 1.53, -.08);
  packView(emptyFilm, true, true);
  emptyFilm.pile.visible = false;
  emptyFilm.highlight.visible = false;
  emptyFilm.body.scale.set(1.22, 1.10, .75);

  set.onTick = (t) => {
    const imagined = isShot(t, 3, 4);
    const aisle = isShot(t, 6);
    const checkout = isShot(t, 10);
    const demonstrate = isShot(t, 11);
    const pinch = ease(t, 20.63, 20.91) * (1 - ease(t, 21.25, 21.60));
    desk.visible = !aisle;
    overfill.body.visible = imagined;
    overfill.body.rotation.set(0, 0, isShot(t, 4) ? .73 * ease(t, 9.94, 10.88) : -.05);
    packView(overfill, true, isShot(t, 4) && t >= 10.02);
    overfill.pile.visible = t < 11.62;
    overfill.highlight.visible = false;
    crack.visible = isShot(t, 3) && t >= 8.38;
    const reach = ease(t, 18.30, 20.23);
    const recoil = isShot(t, 9) ? ease(t, 27.89, 28.24) : 0;
    pack.body.position.set(aisle ? .39 * (1 - reach) : (checkout ? .14 : -.09 * recoil),
      checkout ? 1.115 : (aisle ? lerp(1.51, 1.42, reach) : 1.42), aisle ? lerp(-1.50, .44, reach) : .44);
    pack.body.visible = !imagined && !demonstrate;
    pack.body.rotation.set(checkout ? -Math.PI / 2 : 0, checkout ? .12 : 0, -.07 + .29 * pinch);
    pack.skin.scale.set(1 - .20 * pinch, 1 - .04 * pinch, 1 - .48 * pinch);
    pinchHand.visible = isShot(t, 7);
    supportHand.visible = isShot(t, 7);
    pinchHand.position.x = -.287 + .053 * pinch;
    packView(pack, isShot(t, 8));
    pack.highlight.visible = isShot(t, 8) && t >= 24.29;
    for (let i = 0; i < dust.length; i++) {
      const p = Math.max(0, t - 11.58 - i * .026);
      const o = dust[i];
      o.visible = isShot(t, 4) && p > 0;
      o.position.set(-.29 + .29 * Math.sin(i * 5.11) * Math.min(p, 1), Math.max(1.045, 1.65 - p * p * 1.85), .50 + (i % 6) * .045);
    }
    coins.forEach((coin, i) => {
      coin.visible = (checkout && t >= 30.75) || isShot(t, 9);
      coin.position.y = isShot(t, 9) ? 1.16 + i * .014 : 1.055 + .28 * (1 - ease(t, 30.75 + i * .05, 31.06 + i * .05));
    });
    scale.visible = demonstrate;
    const loaded = ease(t, 32.57, 32.93);
    weighed.position.y = .695 + .33 * (1 - loaded);
    scaleNeedle.rotation.z = -.62 * loaded;
    emptyFilm.body.visible = demonstrate && t >= 35.19;
    emptyFilm.body.position.x = lerp(-.39, .40, ease(t, 35.19, 36.53));
  };
  return set;
}

function makePlant(art: THREE.Material, geometry: THREE.BufferGeometry) {
  const set = stage("plant");
  const g = set.group;
  const room = group(g);
  box(room, steel, 12, .12, 13, 0, -.06, -1.3);
  box(room, mint, 10, 4.6, .2, 0, 2.25, -2.6);
  for (let i = 0; i < 6; i++) {
    const x = (i - 2.5) * 1.19;
    box(room, cream, 1.16, 2.25, .045, x, 1.48, -2.48);
    box(room, steel, .019, 2.25, .055, x + .594, 1.48, -2.441);
  }
  box(room, navy, 4.4, .16, .06, 0, 2.92, -2.40);
  for (const x of [-1.57, 1.57]) {
    box(room, darkSteel, 1.04, .81, .44, x, 1.97, -1.89);
    for (let i = 0; i < 5; i++) box(room, steel, .88, .030, .014, x, 1.68 + .132 * i, -1.657);
  }
  batchStatic(room);

  const conveyor = group(g);
  box(conveyor, navy, 2.35, .15, .79, 0, .98, .10);
  for (let i = 0; i < 17; i++) {
    const roller = cylinder(conveyor, i % 2 ? steel : darkSteel, .061, .72, (i - 8) * .132, 1.06, .13);
    roller.rotation.x = Math.PI / 2;
  }
  for (const x of [-.98, .98]) box(conveyor, steel, .12, 1.04, .36, x, .52, .06);
  for (const x of [-.52, .52]) box(conveyor, darkSteel, .09, 1.28, .13, x, 1.71, -.21);
  box(conveyor, steel, 1.08, .18, .26, 0, 2.35, -.16);
  box(conveyor, darkSteel, .25, .24, .24, .52, 1.47, .13);
  cylinder(conveyor, corn, .042, .022, .52, 1.60, .13);
  socket(set, conveyor, "startButton", .52, 1.64, .19);
  batchStatic(conveyor);
  const nozzle = group(conveyor, 0, 2.04, .25);
  cylinder(nozzle, steel, .092, .43, 0, .11);
  cylinder(nozzle, darkSteel, .056, .098, 0, -.135);
  cylinder(nozzle, teal, .064, .025, 0, -.185);
  const jaws = [-1, 1].map((side) => box(conveyor, steel, .213, .073, .24, side * .41, 1.790, .24));
  const pack = packet(conveyor, art, geometry, 0, 1.40, .25);
  socket(set, pack.body, "plantPack", 0, .12, .14);
  const feed = group(conveyor, 0, 1.62, .27);
  const feeding = Array.from({ length: 7 }, (_, i) => chip(feed, .131, (i % 3 - 1) * .14, 0, .03, i * .37));
  const plantAir = Array.from({ length: 15 }, (_, i) =>
    ball(conveyor, i % 3 ? blueDot : warmDot, .019, .019, .019));

  const bench = group(g);
  box(bench, steel, 2.12, .088, .7, 0, .77, .3);
  box(bench, navy, 1.96, .70, .45, 0, .39, .15);
  box(bench, steel, 1.31, .061, .54, 0, 1.57, .28);
  for (const x of [-.57, .57]) box(bench, darkSteel, .052, .8, .16, x, 1.16, .03);
  batchStatic(bench);

  const opened = packet(bench, art, geometry, -.18, 1.88, .41);
  opened.body.scale.setScalar(.69);
  packView(opened, true, true);
  opened.highlight.visible = false;
  const sealed = packet(bench, art, geometry, .075, 1.10, .41);
  sealed.body.scale.setScalar(.70);
  packView(sealed, true);
  const test = group(bench, -.13, 1.93, .53);
  const softGeometry = chipGeometry.clone();
  const softPosition = softGeometry.getAttribute("position");
  const neutral = [...softPosition.array];
  const pliable = mesh(test, softGeometry, corn, [.37, .21, .18], [0, 0, .027]);
  const testLeft = chip(test, .194, -.089, 0, 0, -.08);
  const testRight = chip(test, .186, .085, 0, 0, .12);
  grip(test, -.150, .005).scale.setScalar(.63);
  socket(set, test, "softChip", -.147, .02, .03);
  socket(set, test, "testChip", -.147, .02, .03);
  const outside = Array.from({ length: 10 }, (_, i) =>
    ball(bench, i % 2 ? warmDot : blueDot, .019, .034, .019));
  const stale = group(bench, -.18, 1.94, .37);
  for (let i = 0; i < 3; i++) ball(stale, clearBlue, .04, .09, .027, (i - 1) * .066, i * .045, 0);

  const shelfPacks = group(g);
  box(shelfPacks, steel, 2.20, .075, .66, 0, 1.035, .18);
  box(shelfPacks, darkSteel, 2.20, .055, .63, 0, .70, .18);
  for (let i = 0; i < 3; i++) {
    const stocked = packet(shelfPacks, art, geometry, (i - 1) * .53, 1.43, .23);
    stocked.body.rotation.z = (i - 1) * -.082;
    stocked.body.scale.setScalar(i === 1 ? .91 : .79);
  }
  const timeLight = box(shelfPacks, clearBlue, .42, .92, .015, 0, 1.62, .37);
  timeLight.rotation.z = -.32;

  set.onTick = (t) => {
    const onLine = isShot(t, 12, 14);
    const onBench = isShot(t, 15, 17) || (isShot(t, 18) && t < 57.42);
    conveyor.visible = onLine;
    bench.visible = onBench;
    shelfPacks.visible = isShot(t, 18) && t >= 57.42;
    const flush = ease(t, 42.20, 42.52) * (1 - ease(t, 45.02, 45.58));
    const seal = ease(t, 45.02, 45.28);
    pack.body.position.x = isShot(t, 12) ? lerp(-.41, 0, ease(t, 36.85, 39.69)) : .21 * ease(t, 45.32, 45.80);
    pack.body.scale.z = lerp(.71, 1, ease(t, 44.52, 45.15));
    packView(pack, t < 45.32, t < 45.20);
    pack.highlight.visible = isShot(t, 13);
    pack.pile.visible = t >= 37.82;
    nozzle.position.y = 2.08 - .14 * flush + .16 * seal;
    for (const [i, jaw] of jaws.entries()) jaw.position.x = (i ? 1 : -1) * lerp(.46, .117, seal);
    feed.visible = isShot(t, 12);
    feeding.forEach((piece, i) => {
      const phase = ease(t, 37.53 + i * .052, 38.42 + i * .064);
      piece.visible = phase > 0 && phase < 1;
      piece.position.y = .63 - .91 * phase;
      piece.rotation.z = i * .37 + 4.8 * phase;
    });
    plantAir.forEach((dot, i) => {
      const nitrogen = i % 3 !== 0;
      const q = (Math.max(0, t - 42.22) * .86 + i * .193) % 1;
      dot.visible = onLine && flush > .09 && (nitrogen ? t >= 44.48 : t < 44.97);
      dot.position.set((i % 5 - 2) * .083 * q, 1.78 + (nitrogen ? -.62 : .49) * q, .43);
      dot.scale.setScalar(.012 + .011 * Math.sin(q * Math.PI));
    });
    opened.body.visible = isShot(t, 15, 16);
    sealed.body.visible = isShot(t, 15, 17);
    outside.forEach((dot, i) => {
      const moisture = i % 2 === 1;
      const q = (t * .51 + i * .117) % 1;
      const lower = isShot(t, 17);
      dot.visible = lower || (isShot(t, 16) && t >= (moisture ? 49.58 : 48.92));
      dot.position.set(lower ? .34 + .14 * q : -.20 + (i % 5 - 2) * .084,
        (lower ? 1.14 : 2.38) - .43 * q, .59 + .022 * (i % 2));
    });
    const bend = ease(t, 50.57, 51.08);
    stale.visible = isShot(t, 16) && t >= 51.36;
    stale.position.y = 1.95 + .35 * ease(t, 51.36, 52.56);
    test.visible = (isShot(t, 16) && t >= 50.49) || (isShot(t, 18) && t < 57.42);
    test.position.set(-.11, isShot(t, 16) ? 1.95 : 1.54, .64);
    const soft = isShot(t, 16);
    pliable.visible = soft;
    testLeft.visible = testRight.visible = !soft;
    if (soft && test.visible) {
      for (let i = 0; i < softPosition.count; i++) {
        const [x, y, z] = neutral.slice(i * 3, i * 3 + 3);
        softPosition.setXYZ(i, x, y - Math.max(0, x + .12) ** 2 * 1.76 * bend,
          z + Math.max(0, x) * .22 * bend);
      }
      softPosition.needsUpdate = true;
      softGeometry.computeVertexNormals();
    }
    const snap = ease(t, 55.66, 56.07);
    testRight.rotation.z = .10 + .69 * snap;
    testRight.position.x = .083 + .17 * snap;
    testRight.position.y = -.065 * snap;
    timeLight.position.x = lerp(-.85, .86, ease(t, 57.45, 60.4));
  };
  return set;
}

function carton(parent: THREE.Group, x: number, y: number, z: number, w: number, h: number, d: number) {
  const c = group(parent, x, y, z);
  box(c, ochre, w, h, d);
  box(c, cream, w * .15, .015, d + .015, 0, h / 2 + .012);
  box(c, navy, w * .22, .031, .013, 0, .055, d / 2 + .012);
  box(c, wood, .035, h - .012, .015, -w * .40, 0, d / 2 + .014);
  box(c, wood, .035, h - .012, .015, w * .40, 0, d / 2 + .014);
  batchStatic(c);
  return c;
}

function makeTruck(art: THREE.Material, geometry: THREE.BufferGeometry) {
  const set = stage("truck");
  const g = set.group;
  const road = group(g);
  box(road, asphalt, 18, .12, 12, 0, -.065, -1.7);
  for (let i = -5; i <= 5; i++) box(road, cream, .43, .01, .07, i * 1.22, .012, 1.37);
  for (let i = -3; i <= 4; i++) {
    const x = i * 1.55;
    box(road, i % 2 ? mint : cream, 1.44, 1.90 + (i % 3) * .16, .21, x, 1.14, -2.3);
    box(road, navy, .77, .67, .02, x, 1.10, -2.18);
    box(road, i % 2 ? red : teal, 1.47, .095, .29, x, 2.04 + (i % 3) * .16, -2.27);
  }
  batchStatic(road);
  const van = group(g, 0, .08, .0);
  const truckBody = group(van);
  box(truckBody, navy, 2.67, .27, .91, 0, .46);
  box(truckBody, teal, 1.65, 1.13, .98, -.42, 1.12);
  box(truckBody, mint, 1.62, .113, 1.02, -.42, 1.68);
  box(truckBody, cream, 1.60, .103, .017, -.42, 1.25, .499);
  box(truckBody, cream, .80, .90, .85, .82, .99);
  box(truckBody, steel, .49, .28, .013, .82, 1.23, .435);
  box(truckBody, ochre, .24, .41, .83, 1.22, .75);
  for (const x of [-.89, .86]) {
    cylinder(truckBody, navy, .241, .107, x, .27, .42).rotation.x = Math.PI / 2;
    cylinder(truckBody, steel, .102, .12, x, .27, .43).rotation.x = Math.PI / 2;
  }
  batchStatic(truckBody);

  const trailer = group(g);
  box(trailer, navy, 2.24, .15, 1.06, 0, .55, .04);
  box(trailer, steel, 2.37, 2.74, .10, 0, 1.48, -.54);
  box(trailer, darkSteel, 2.37, .15, 1.01, 0, 2.78, -.02);
  for (const x of [-1.16, 1.16]) box(trailer, darkSteel, .12, 2.2, 1.0, x, 1.68, -.02);
  for (const x of [-.57, .05, .66]) carton(trailer, x, .89, .17, .60, .45, .55);
  carton(trailer, -.56, 1.34, .17, .59, .43, .56);
  const topCarton = carton(trailer, .12, 1.50, .17, .61, .43, .58);
  socket(set, topCarton, "cartonHandle", .14, .02, .32);
  const door = group(trailer, -1.11, 1.70, .49);
  box(door, teal, 1.10, 2.11, .10, .55, 0, 0);
  box(door, cream, .05, .44, .055, .99, 0, .067);

  const safety = group(g);
  box(safety, navy, 1.64, 1.09, .066, 0, 1.40, .05);
  box(safety, teal, 1.43, .90, .069, 0, 1.40, .093);
  box(safety, steel, 1.14, .115, .15, 0, 1.10, .21);
  mesh(safety, new THREE.TorusGeometry(.194, .028, 8, 32), navy, [1, 1, 1], [.30, 1.52, .206]);
  box(safety, navy, .315, .027, .025, .30, 1.53, .213);
  box(safety, navy, .082, .22, .043, .30, 1.37, .210);
  const pad = ball(safety, cream, .27, .24, .104, .21, 1.41, .235);
  const block = box(safety, ochre, .34, .34, .14, -.42, 1.41, .24);

  const sectional = group(g);
  box(sectional, wood, 1.53, .10, .72, 0, .90, .36);
  box(sectional, ochre, 1.54, .84, .10, 0, 1.35, .08);
  for (const x of [-.72, .72]) {
    box(sectional, ochre, .12, .92, .64, x, 1.38, .34);
    box(sectional, wood, .12, .10, .65, x, 1.85, .34);
  }
  const cushion = packet(sectional, art, geometry, -.075, 1.44, .39);
  const neighbor = packet(sectional, art, geometry, .46, 1.43, .36);
  neighbor.body.scale.setScalar(.69);
  neighbor.body.rotation.z = .21;

  set.onTick = (t) => {
    safety.visible = isShot(t, 19);
    trailer.visible = isShot(t, 20);
    road.visible = van.visible = isShot(t, 21);
    sectional.visible = isShot(t, 22);
    const press = ease(t, 62.73, 63.01) * (1 - ease(t, 63.16, 63.60));
    block.position.x = -.43 + .40 * press;
    pad.scale.set(.27 - .10 * press, .24 + .044 * press, .104);
    topCarton.position.y = lerp(1.76, 1.32, ease(t, 64.67, 65.46));
    door.rotation.y = lerp(-2.20, -.32, ease(t, 66.8, 67.60));
    van.position.set(lerp(-.87, .95, ease(t, 67.60, 69.98)),
      .08 - .061 * Math.sin(Math.PI * ease(t, 69.12, 69.64)), .06);
    van.rotation.z = -.03 * Math.sin(Math.PI * ease(t, 69.16, 69.75));
    const bump = ease(t, 70.87, 71.18) * (1 - ease(t, 71.24, 71.68));
    packView(cushion, true);
    cushion.highlight.visible = t >= 70.87 && t < 72.40;
    cushion.body.scale.set(1 - .095 * bump, 1 - .059 * bump, 1);
    cushion.pile.scale.set(1 + .104 * bump, 1 + .064 * bump, 1);
    neighbor.body.position.x = .52 - .23 * bump;
    neighbor.body.rotation.z = .24 + .19 * bump;
  };
  return set;
}

export function buildSets(): StageSetHandle[] {
  const art = wrapperMaterial();
  const geometry = wrapperGeometry();
  return [makeShop(art, geometry), makeMarket(art, geometry), makePlant(art, geometry), makeTruck(art, geometry)];
}
