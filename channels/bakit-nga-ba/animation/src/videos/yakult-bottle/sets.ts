import * as THREE from "three";
import { makeToonMaterial, type StageSetHandle } from "../../engine";
import { Batch } from "../../engine/materials/batch";
import { shotAt } from "./PLAN";

const paint = (color: string) => makeToonMaterial({ color, blotch: .027 });
const wall = paint("#d6e4db");
const cream = paint("#f6e6c7");
const white = paint("#fff3dd");
const teal = paint("#508b88");
const deep = paint("#284d58");
const blue = paint("#73aab5");
const wood = paint("#ad714b");
const oak = paint("#d4a377");
const pink = paint("#d9534f");
const red = paint("#b31f35");
const brass = paint("#c9a46b");
const silver = paint("#b7c9c4");
const indigo = paint("#3a617c");
const glass = new THREE.MeshBasicMaterial({ color: "#8ce1e1", transparent: true, opacity: .22,
  depthWrite: false, side: THREE.DoubleSide });
const microGreen = paint("#61dbaa");
const microGold = paint("#f7a353");
const boxGeometry = new THREE.BoxGeometry();
const ballGeometry = new THREE.SphereGeometry(1, 16, 10);
const rodGeometry = new THREE.CapsuleGeometry(.5, 1, 4, 10);
const ease = THREE.MathUtils.smootherstep;
const mix = THREE.MathUtils.lerp;
const pi = Math.PI;

type Vec = [number, number, number];
function group(parent: THREE.Group, x = 0, y = 0, z = 0) {
  const result = new THREE.Group();
  result.position.set(x, y, z);
  parent.add(result);
  return result;
}
function mesh(parent: THREE.Group, geometry: THREE.BufferGeometry, material: THREE.Material,
  size: Vec, pos: Vec) {
  const obj = new THREE.Mesh(geometry, material);
  obj.scale.set(...size);
  obj.position.set(...pos);
  obj.castShadow = obj.receiveShadow = !material.transparent;
  parent.add(obj);
  return obj;
}
function box(parent: THREE.Group, m: THREE.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
  return mesh(parent, boxGeometry, m, [w, h, d], [x, y, z]);
}
function ball(parent: THREE.Group, m: THREE.Material, size: Vec, pos: Vec) {
  return mesh(parent, ballGeometry, m, size, pos);
}
function cylinder(parent: THREE.Group, m: THREE.Material, top: number, bottom: number, h: number,
  x: number, y: number, z: number, open = false) {
  return mesh(parent, new THREE.CylinderGeometry(top, bottom, h, 32, 1, open), m, [1, 1, 1], [x, y, z]);
}
function hoop(parent: THREE.Group, m: THREE.Material, radius: number, tube: number, x: number, y: number, z: number) {
  const ring = mesh(parent, new THREE.TorusGeometry(radius, tube, 8, 40), m, [1, 1, 1], [x, y, z]);
  ring.rotation.x = pi / 2;
  return ring;
}
function socket(set: StageSetHandle, parent: THREE.Group, name: string, x = 0, y = 0, z = 0) {
  set.sockets[name] = group(parent, x, y, z);
}
function stage(id: string): StageSetHandle {
  return { id, group: new THREE.Group(), sockets: {}, practicals: [] };
}

const bottleGeometry = new THREE.LatheGeometry([
  [.001, 0], [.127, 0], [.143, .024], [.146, .081], [.143, .174],
  [.134, .234], [.109, .271], [.109, .310], [.130, .350], [.138, .390],
  [.122, .426], [.099, .447], [.098, .486], [.107, .492], [.107, .508], [.001, .508],
].map(([x, y]) => new THREE.Vector2(x, y)), 36);

function labelMaterial() {
  const canvas = document.createElement("canvas");
  canvas.width = 480;
  canvas.height = 290;
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("Unable to paint bottle label");
  ctx.fillStyle = "#f5e7c8";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#bf233a";
  ctx.beginPath();
  ctx.ellipse(240, 110, 218, 81, -.10, 0, Math.PI * 2);
  ctx.fill();
  ctx.font = "900 italic 90px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = "#fff4df";
  ctx.fillText("Yakult", 240, 114);
  ctx.font = "bold 32px Arial";
  ctx.fillStyle = "#a51f36";
  ctx.fillText("ORIGINAL", 240, 223);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 8;
  return new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide, toneMapped: false });
}

const labelGeometry = new THREE.CylinderGeometry(.144, .149, .145, 24, 1, true, -1.12, 2.24);
const lidGeometry = new THREE.CylinderGeometry(.110, .110, .017, 28);
function bottle(parent: THREE.Group, label: THREE.Material, x: number, y: number, z: number, scale = 1) {
  const obj = group(parent, x, y, z);
  obj.scale.setScalar(scale);
  mesh(obj, bottleGeometry, cream, [1, 1, 1], [0, 0, 0]);
  mesh(obj, labelGeometry, label, [1, 1, 1], [0, .139, 0]);
  cylinder(obj, white, .103, .103, .016, 0, .508, 0);
  const lid = group(obj, 0, .524, 0);
  mesh(lid, lidGeometry, red, [1, 1, 1], [0, 0, 0]);
  cylinder(lid, pink, .090, .090, .004, 0, .011, 0);
  box(lid, red, .054, .013, .073, .072, 0, .064).rotation.y = -.35;
  return { obj, lid };
}

function room(parent: THREE.Group, back: THREE.Material, floor = oak) {
  box(parent, back, 9, 4.8, .18, 0, 2.38, -1.88);
  box(parent, wall, .15, 4.8, 6, -4.03, 2.38, -.35);
  box(parent, floor, 10, .16, 9, 0, -.08, .30);
  box(parent, deep, 9, .13, .13, 0, .14, -1.73);
}
function counter(parent: THREE.Group, top: THREE.Material, face: THREE.Material, x = 0, z = .47) {
  box(parent, face, 2.76, .90, .75, x, .60, z);
  box(parent, top, 2.88, .115, .88, x, 1.1025, z);
  box(parent, wood, 2.77, .052, .022, x, .98, z + .386);
  for (const sx of [-.94, .94]) box(parent, top, .055, .72, .036, x + sx, .59, z + .39);
}
function window(parent: THREE.Group, x: number, y: number, z: number, width: number) {
  box(parent, wood, width + .10, 1.30, .10, x, y, z);
  box(parent, blue, width, 1.18, .04, x, y, z + .07);
  box(parent, cream, .044, 1.18, .05, x, y, z + .10);
  box(parent, cream, width, .044, .05, x, y, z + .10);
  box(parent, oak, width + .20, .08, .22, x, y - .65, z + .12);
}
function grocery(label: THREE.Material) {
  const set = stage("grocery");
  const world = set.group;
  room(world, wall);
  box(world, deep, 4.8, 2.83, .44, .20, 1.62, -1.55);
  box(world, teal, 4.62, 2.53, .16, .20, 1.63, -1.25);
  for (let row = 0; row < 4; row++) {
    const y = .63 + row * .60;
    box(world, cream, 4.55, .07, .56, .20, y, -1.14);
    box(world, blue, 4.56, .041, .042, .20, y + .046, -.855);
    for (let i = 0; i < 12; i++) {
      const x = -1.84 + i * .36;
      const m = [red, cream, blue, indigo, oak][(i + row * 3) % 5];
      const h = .19 + ((row + i) % 3) * .065;
      box(world, m, .22, h, .20, x, y + .036 + h / 2, -1.10);
      box(world, cream, .15, .023, .007, x, y + .09 + h / 2, -.997);
    }
  }
  for (let i = 0; i < 5; i++) bottle(world, label, -.27 + i * .165, 1.264, -.88, .55);
  for (const x of [-1.98, -.52, .95, 2.40]) box(world, deep, .062, 2.52, .075, x, 1.62, -.845);
  counter(world, oak, teal);
  const staticShelves = new Batch();
  for (const child of [...world.children]) {
    if (!(child instanceof THREE.Mesh) || Array.isArray(child.material)) continue;
    child.updateMatrix();
    staticShelves.add(child.geometry, child.material, (geometry) => geometry.applyMatrix4(child.matrix));
    world.remove(child);
  }
  staticShelves.flush(world);
  const hero = bottle(world, label, .055, 1.20, .56, .88);
  socket(set, hero.obj, "bottle", 0, .30, .12);
  socket(set, hero.obj, "grip", -.142, .22, .10);
  socket(set, hero.lid, "foil", .10, .02, .08);
  const tall = group(world, .52, 1.16, .28);
  for (let i = 0; i < 2; i++) {
    const x = i * .28;
    box(tall, i ? indigo : teal, .237, .63, .22, x, .315, 0);
    box(tall, cream, .175, .16, .008, x, .35, .114);
    box(tall, white, .08, .046, .08, x + .033, .653, 0);
  }
  const pack = group(world, .015, 1.16, .62);
  box(pack, red, 1.12, .104, .35, 0, .054, 0);
  const five = Array.from({ length: 5 }, (_, i) => bottle(pack, label, (i - 2) * .206, .08, 0, .77).obj);
  socket(set, pack, "pack", -.38, .39, .06);
  const coins = group(world, -.50, 1.169, .59);
  for (let i = 0; i < 3; i++) cylinder(coins, brass, .048, .048, .012, i * .065, .012 + .013 * (i % 2), .033 * i);
  socket(set, coins, "coins", .12, .06, .08);
  set.onTick = (t) => {
    const shot = shotAt(t);
    tall.visible = shot === 2 || shot === 3;
    pack.visible = shot === 11;
    coins.visible = shot === 10;
    hero.obj.visible = shot !== 11 && shot !== 3;
    hero.obj.position.set(.055, 1.20, .56);
    hero.obj.rotation.set(0, -.08, -.066);
    hero.lid.rotation.set(0, 0, 0);
    hero.lid.position.set(0, .524, 0);
    hero.lid.visible = true;
    if (shot === 1 || shot === 2 || shot === 6) {
      const lift = ease(t, 0, 1.18);
      hero.obj.position.y += .11 * lift;
      hero.obj.rotation.z -= .14 * Math.sin(lift * pi / 2);
      hero.obj.rotation.y += .34 * ease(t, 13.45, 15.35);
    }
    if (shot === 10) hero.obj.position.y = 1.16;
    if (shot === 24) {
      const peel = ease(t, 67.67, 68.38);
      const drink = ease(t, 68.73, 69.45) * (1 - ease(t, 70.05, 70.6));
      hero.lid.position.set(.11 * peel, .524 + .12 * peel, .018);
      hero.lid.rotation.z = -1.34 * peel;
      hero.lid.visible = peel < .99;
      hero.obj.position.set(.055 + .025 * drink, 1.20 + .23 * drink, .56 - .24 * drink);
      hero.obj.rotation.z = -.066 + 1.54 * drink;
    }
    if (shot === 25) {
      const slide = ease(t, 70.65, 72.18);
      hero.obj.position.x += .57 * (1 - slide);
      hero.obj.rotation.y += .38 * (1 - slide);
    }
    five.forEach((obj, i) => {
      const pop = ease(t, 29.70 + i * .17, 30.04 + i * .17);
      obj.position.y = .08 + .11 * Math.sin(pi * pop);
      obj.rotation.y = -.15 + i * .065;
    });
  };
  return set;
}

function jug(parent: THREE.Group, x: number, y: number, z: number, scale = 1) {
  const obj = group(parent, x, y, z);
  obj.scale.setScalar(scale);
  cylinder(obj, glass, .269, .210, .72, 0, .36, 0, true);
  cylinder(obj, cream, .238, .197, .52, 0, .27, 0);
  cylinder(obj, blue, .216, .216, .032, 0, .017, 0);
  hoop(obj, blue, .265, .018, 0, .717, 0);
  const handle = mesh(obj, new THREE.TorusGeometry(.178, .027, 8, 24), blue, [.82, 1.1, .95], [.27, .400, 0]);
  handle.rotation.y = .02;
  const lid = group(obj, 0, .752, 0);
  cylinder(lid, teal, .274, .275, .043, 0, 0, 0);
  ball(lid, blue, [.072, .044, .054], [0, .044, 0]);
  return { obj, lid };
}
function kitchen() {
  const set = stage("kitchen");
  const world = set.group;
  room(world, cream);
  window(world, -1.24, 2.36, -1.72, 1.52);
  for (let i = 0; i < 6; i++) box(world, wall, .27, .36, .055, -1.62 + i * .29, 1.45, -1.73);
  const kitchenCounter = group(world);
  counter(kitchenCounter, oak, indigo, -.33, .60);
  const pitcher = jug(world, .34, 1.16, .50, 1.05);
  socket(set, pitcher.obj, "pitcher", 0, .43, .22);
  socket(set, pitcher.obj, "reach", -.22, .72, .10);
  const cup = group(world, -.33, 1.16, .64);
  cylinder(cup, glass, .155, .125, .36, 0, .18, 0, true);
  hoop(cup, blue, .151, .012, 0, .36, 0);
  hoop(cup, blue, .125, .013, 0, .015, 0);
  const fill = cylinder(cup, cream, .139, .124, 1, 0, .15, 0);
  const pour = cylinder(world, cream, .024, .016, 1, -.33, 1.65, .64);
  socket(set, cup, "glass", -.128, .22, .08);
  socket(set, world, "pourGrip", -.03, 1.85, .53);

  const fridge = group(world, .98, .23, -.95);
  box(fridge, indigo, 1.33, 2.24, .80, 0, 1.12, -.03);
  box(fridge, deep, 1.14, 1.88, .045, 0, 1.22, .39);
  for (const y of [.46, .99, 1.72, 2.11]) box(fridge, silver, 1.12, .059, .45, 0, y, .54);
  for (const x of [-.59, .59]) box(fridge, silver, .07, 1.8, .43, x, 1.23, .53);
  const coldJug = jug(fridge, -.17, 1.025, .51, .68);
  const hinge = group(fridge, -.624, 1.12, .77);
  box(hinge, silver, 1.25, 2.21, .10, .624, 0, 0);
  box(hinge, cream, 1.20, .72, .04, .624, .722, .068);
  box(hinge, deep, .062, .42, .082, 1.098, .27, .097);
  socket(set, fridge, "fridge", -.22, 1.44, .7);
  const sugar = group(world, -.10, 1.16, .69);
  box(sugar, indigo, .91, .035, .49, 0, .019, 0);
  const cubes = Array.from({ length: 18 }, (_, i) => {
    const cube = box(sugar, white, .103, .103, .103, ((i % 6) - 2.5) * .128 + .027 * Math.sin(i * 3), .097, (.5 - Math.floor(i / 6)) * .12 + .025 * Math.cos(i * 4));
    cube.rotation.y = Math.sin(i * 2) * .42;
    return cube;
  });
  socket(set, sugar, "sugar", 0, .15, 0);
  set.onTick = (t) => {
    const shot = shotAt(t);
    pitcher.obj.visible = shot === 4 || shot === 5 || shot === 8 || shot === 23;
    cup.visible = shot >= 7 && shot <= 9;
    sugar.visible = shot === 23;
    pitcher.obj.position.set(.34, 1.16, .50);
    pitcher.obj.rotation.set(0, -.22, 0);
    pitcher.lid.position.y = .752;
    pitcher.lid.visible = shot !== 8;
    if (shot === 4 || shot === 5) {
      pitcher.lid.position.y += .20 * ease(t, 7.32, 8.55);
      pitcher.lid.rotation.z = -.33 * ease(t, 7.32, 8.55);
    } else pitcher.lid.rotation.z = 0;
    if (shot === 8) {
      const angle = .84 + .40 * ease(t, 20.08, 20.75);
      const lipX = 1.05 * (-.266 * Math.cos(angle) - .717 * Math.sin(angle));
      const lipY = 1.05 * (-.266 * Math.sin(angle) + .717 * Math.cos(angle));
      pitcher.obj.position.set(-.33 - lipX, 2.035 - lipY, .59);
      pitcher.obj.rotation.z = angle;
    }
    if (shot === 23) pitcher.obj.position.set(.56, 1.16, .48);
    const fillPct = ease(t, 20.24, 22.92);
    const fillHeight = .033 + .28 * fillPct;
    fill.visible = t >= 20.24;
    fill.scale.y = fillHeight;
    fill.position.y = fillHeight * .5 + .022;
    cup.position.x = -.33 + .38 * (1 - ease(t, 17.04, 18.34)) - .24 * ease(t, 23.36, 24.16);
    cup.position.y = 1.16 + .11 * ease(t, 23.36, 24.16);
    pour.visible = shot === 8 && t >= 20.24 && t <= 22.92;
    pour.scale.y = .855 - fillHeight;
    pour.position.y = 1.18 + fillHeight + pour.scale.y * .5;
    const fridgeShot = shot === 17 || shot === 18;
    kitchenCounter.visible = !fridgeShot;
    fridge.position.set(fridgeShot ? .68 : 1.30, fridgeShot ? .29 : .23, fridgeShot ? -.15 : -.95);
    const open = ease(t, 46.32, 47.15) * (1 - ease(t, 48.04, 48.78)) +
      ease(t, 49.19, 49.85) * (1 - ease(t, 50.29, 50.79));
    hinge.rotation.y = fridgeShot ? -1.47 * open : 0;
    coldJug.obj.position.z = .51 + .35 * (1 - ease(t, 47.22, 47.91));
    coldJug.lid.position.y = .752 + .18 * ease(t, 49.65, 49.94) * (1 - ease(t, 50.10, 50.45));
    cubes.forEach((cube, i) => {
      const start = 64.35 + i * .102;
      cube.visible = t >= start;
      cube.position.y = .092 + .62 * (1 - ease(t, start, start + .35));
    });
  };
  return set;
}

function lab(label: THREE.Material) {
  const set = stage("lab");
  const world = set.group;
  room(world, cream, oak);
  window(world, -.63, 2.45, -1.73, 1.70);
  box(world, wood, 1.45, .10, .37, 1.23, 1.75, -1.54);
  box(world, wood, 1.45, .10, .37, 1.23, 2.34, -1.54);
  for (let i = 0; i < 7; i++) {
    const x = .68 + i * .19;
    const base = i < 4 ? 1.80 : 2.39;
    cylinder(world, i % 2 ? blue : brass, .063, .088, .26, x, base + .13, -1.48);
    cylinder(world, deep, .053, .052, .046, x, base + .28, -1.48);
  }
  counter(world, oak, deep, 0, .46);
  const scope = group(world, -.21, 1.16, .39);
  box(scope, deep, .52, .065, .36, 0, .036, 0);
  const stem = box(scope, brass, .116, .485, .13, .16, .344, -.09);
  stem.rotation.z = -.16;
  box(scope, deep, .43, .038, .30, .011, .240, .02);
  box(scope, blue, .19, .013, .116, -.02, .265, .04);
  const barrel = cylinder(scope, indigo, .082, .062, .29, .02, .51, .027);
  barrel.rotation.z = .30;
  const lens = cylinder(scope, deep, .086, .082, .062, -.034, .661, .027);
  lens.rotation.z = .30;
  cylinder(scope, brass, .045, .045, .11, .063, .345, .026);
  const knob = cylinder(scope, deep, .063, .063, .075, .18, .351, .019);
  knob.rotation.x = pi / 2;
  socket(set, scope, "scope", -.055, .63, .04);
  socket(set, scope, "focus", .18, .35, .072);
  const serving = bottle(world, label, .32, 1.164, .57, 1.03);
  socket(set, serving.obj, "serving", 0, .38, .09);
  const dish = group(world, .13, 1.177, .74);
  cylinder(dish, glass, .104, .104, .031, 0, .025, 0);
  hoop(dish, blue, .103, .010, 0, .039, 0);
  cylinder(dish, cream, .085, .085, .018, 0, .021, 0);
  socket(set, dish, "sample", 0, .055, 0);
  const pipette = group(world, .127, 1.62, .72);
  cylinder(pipette, silver, .024, .010, .237, 0, 0, 0);
  ball(pipette, red, [.054, .073, .051], [0, .133, 0]);
  socket(set, pipette, "pipette", 0, .072, .026);
  const droplet = ball(world, blue, [.020, .026, .020], [.13, 1.44, .72]);
  set.onTick = (t) => {
    const shot = shotAt(t);
    const down = ease(t, 38.64, 39.23) * (1 - ease(t, 40.1, 40.54));
    pipette.visible = shot === 14;
    pipette.position.y = 1.70 - down * .15;
    pipette.rotation.z = -.15 * (1 - down);
    droplet.visible = shot === 14 && t >= 39.48 && t <= 39.81;
    droplet.position.y = mix(1.43, 1.215, ease(t, 39.48, 39.81));
    dish.visible = shot === 14;
    serving.obj.position.x = shot === 22 ? -.09 : .20;
    serving.obj.position.z = shot === 22 ? .65 : .57;
    serving.obj.rotation.y = mix(-.33, .27, shot === 22 ? ease(t, 59.2, 62.9) : ease(t, 41.02, 43.58));
  };
  return set;
}

function closeup() {
  const set = stage("closeup");
  const world = set.group;
  box(world, indigo, 7, 6, .18, 0, 2.22, -1.3);
  box(world, deep, 8, .15, 7, 0, .60, .1);
  const dish = group(world, 0, 1.52, -.10);
  const lens = cylinder(dish, blue, .70, .70, .047, 0, 0, 0);
  lens.rotation.x = pi / 2;
  hoop(dish, deep, .73, .042, 0, 0, .034).rotation.x = 0;
  hoop(dish, silver, .68, .014, 0, 0, .067).rotation.x = 0;
  const cup = group(world, .025, .85, .06);
  cylinder(cup, glass, .55, .45, 1.04, 0, .52, 0, true);
  cylinder(cup, teal, .502, .435, .57, 0, .287, -.08);
  hoop(cup, blue, .55, .025, 0, 1.045, 0);
  hoop(cup, indigo, .45, .026, 0, .021, 0);
  const mouth = group(world, -.78, 1.68, .12);
  cylinder(mouth, glass, .14, .121, .32, 0, .15, 0, true);
  hoop(mouth, silver, .136, .017, 0, .31, 0);
  const good = Array.from({ length: 21 }, (_, i) =>
    mesh(world, rodGeometry, microGreen, [.064, .068, .064], [0, 0, 0]));
  const stray = Array.from({ length: 10 }, () => ball(world, microGold, [.039, .036, .039], [0, 0, 0]));
  set.onTick = (t) => {
    const shot = shotAt(t);
    const underLens = shot === 16;
    dish.visible = underLens;
    cup.visible = !underLens;
    mouth.visible = shot === 20;
    mouth.rotation.z = -.48 - .27 * ease(t, 53.29, 54.62);
    good.forEach((rod, i) => {
      const phase = i * 2.39996 + t * (.36 + .07 * (i % 4));
      const r = .127 + .099 * (i % 5);
      rod.castShadow = false;
      rod.position.set(Math.cos(phase) * r * (underLens ? 1.05 : .85),
        (underLens ? 1.515 : 1.27) + Math.sin(phase) * r * (underLens ? 1.05 : .46),
        (underLens ? .015 : .32) + .035 * Math.cos(i + t * .7));
      rod.rotation.set(i * .89, .25 * Math.sin(phase), phase + .8);
    });
    stray.forEach((dot, i) => {
      const at = i < 6 ? 50.92 + i * .265 : 53.45 + (i - 6) * .29;
      dot.visible = !underLens && t >= at;
      const p = ease(t, at, at + 1.6);
      dot.position.set(mix(i < 6 ? .38 * Math.sin(i * 3) : -.73, (i % 6 - 2.5) * .10, p),
        mix(i < 6 ? 2.20 + .08 * (i % 3) : 1.94, 1.28 + .14 * Math.cos(i * 2), p),
        .41 + .038 * Math.sin(t * 2 + i));
      if (p === 1) {
        dot.position.y += .05 * Math.sin(t * 1.4 + i);
        dot.position.x += .053 * Math.cos(t + i);
      }
    });
  };
  return set;
}

export function buildSets() {
  const label = labelMaterial();
  return [grocery(label), kitchen(), lab(label), closeup()];
}

