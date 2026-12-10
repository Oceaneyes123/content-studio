import * as T from "three";
import { buildInteriorRoom, makeToonMaterial, NOINK, type StageSetHandle } from "../../engine";
import { cue } from "./PLAN";

const toon = (color: string) => makeToonMaterial({color, blotch: .035});
const dark = toon("#392e46"), steel = toon("#9aafbc"), mint = toon("#399389");
const cream = toon("#fff0cc"), coral = toon("#e77b67"), wood = toon("#a96849");
const yellow = toon("#e4ac51"), raw = toon("#f4d19a"), crust = toon("#b65d32");
const toasted = toon("#9f6033"), ink = toon("#613832"), pink = toon("#da648d");
const cyan = toon("#57bcc7"), glaze = toon("#ffd4be"), blue = toon("#5185ad");
const panOil = toon("#d99539"), flake = toon("#f1bd68");
const sailorSkin = toon("#dba580"), sailorSleeve = toon("#5d547f");
const box = new T.BoxGeometry();
const sphere = new T.SphereGeometry(1, 24, 16);
const eased = (t: number, a: number, b: number) => T.MathUtils.smootherstep(t, a, b);
const elapsed = (t: number, start: number, span: number) => T.MathUtils.clamp((t - start) / span, 0, 1);

function group(parent: T.Group, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function mesh(parent: T.Group, geo: T.BufferGeometry, material: T.Material, x = 0, y = 0, z = 0) {
  const m = new T.Mesh(geo, material);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  parent.add(m);
  return m;
}
function block(parent: T.Group, material: T.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const m = mesh(parent, box, material, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
function oval(parent: T.Group, material: T.Material, x: number, y: number, z: number, w: number, h: number, d: number) {
  const m = mesh(parent, sphere, material, x, y, z);
  m.scale.set(w, h, d);
  return m;
}
function cylinder(parent: T.Group, material: T.Material, r: number, h: number, x = 0, y = 0, z = 0) {
  return mesh(parent, new T.CylinderGeometry(r, r, h, 40), material, x, y, z);
}
function torus(parent: T.Group, material: T.Material, radius: number, tube: number, x = 0, y = 0, z = 0) {
  const m = mesh(parent, new T.TorusGeometry(radius, tube, 18, 52), material, x, y, z);
  m.rotation.x = -Math.PI / 2;
  return m;
}
function stage(id: string): StageSetHandle {
  return {id, group: new T.Group(), sockets: {}, practicals: []};
}

function workbench(g: T.Group, color: T.Material, width: number, z = -.18) {
  for (const x of [-width * .40, width * .40]) {
    for (const dz of [-.29, .29]) block(g, dark, .115, .94, .115, x, .47, z + dz);
  }
  block(g, color, width, .12, .86, 0, .95, z);
  block(g, dark, width - .06, .06, .045, 0, .87, z + .42);
}
function rings(g: T.Group, baked: boolean) {
  const donut = torus(g, baked ? crust : raw, baked ? .158 : .173, baked ? .093 : .075);
  donut.scale.z = .73;
  if (baked) {
    const top = torus(g, pink, .158, .09, 0, .032);
    top.scale.z = .53;
    for (let i = 0; i < 28; i++) {
      const a = i * 2.399963, r = .11 + i % 6 * .017;
      const y = .034 + .049 * Math.sqrt(1 - ((r - .158) / .091) ** 2);
      const s = block(g, [cream, cyan, glaze, yellow][i % 4], .026, .008, .009, Math.cos(a) * r, y, Math.sin(a) * r);
      s.rotation.y = a + i * .73;
    }
  }
}
function tile(g: T.Group, width: number, height: number, material: T.Material, docked: boolean, depth = .025) {
  const shape = new T.Shape();
  const radius = .028;
  shape.moveTo(-width / 2 + radius, -height / 2);
  shape.lineTo(width / 2 - radius, -height / 2);
  shape.quadraticCurveTo(width / 2, -height / 2, width / 2, -height / 2 + radius);
  shape.lineTo(width / 2, height / 2 - radius);
  shape.quadraticCurveTo(width / 2, height / 2, width / 2 - radius, height / 2);
  shape.lineTo(-width / 2 + radius, height / 2);
  shape.quadraticCurveTo(-width / 2, height / 2, -width / 2, height / 2 - radius);
  shape.lineTo(-width / 2, -height / 2 + radius);
  shape.quadraticCurveTo(-width / 2, -height / 2, -width / 2 + radius, -height / 2);
  if (docked) {
    for (let row = 0; row < 3; row++) {
      for (let col = 0; col < 4; col++) {
        const hole = new T.Path();
        hole.absarc((col - 1.5) * width * .22, (row - 1) * height * .27, .013, 0, 2 * Math.PI, true);
        shape.holes.push(hole);
      }
    }
  }
  const geom = new T.ExtrudeGeometry(shape, {depth, bevelEnabled: true, bevelSize: .004, bevelThickness: .004, bevelSegments: 2, curveSegments: 10});
  mesh(g, geom, material).rotation.x = -Math.PI / 2;
  for (let i = 0; i < 23; i++) {
    const x = Math.sin(i * 17.2) * width * .42;
    const z = Math.cos(i * 2.83) * height * .40;
    if (docked && [-1.5, -.5, .5, 1.5].some(col => [-1, 0, 1].some(row =>
      Math.hypot(x - col * width * .22, z - row * height * .27) < .031))) continue;
    const r = .0035 + i % 4 * .001;
    oval(g, i % 4 ? yellow : toasted, x, depth + .004, z, r, .0025, r * .85);
  }
}

function snackCounter() {
  const set = stage("counter"), g = set.group;
  const {batch} = buildInteriorRoom(g, set.practicals, {
    width: 5.2, depth: 4.5, height: 3.2, floorStyle: "checker",
    wallColor: "#e8bd9a", dadoColor: "#529589", hasBackWindow: true,
    pendantLampPos: [-.96, 2.86, -.72], pendantIntensity: 1.1,
  });
  workbench(g, wood, 1.65);
  batch.box(mint, 1.4, .07, .34, -.84, 1.77, -1.98);
  for (let i = 0; i < 5; i++) {
    const x = -1.4 + .27 * i;
    batch.cyl(i % 2 ? coral : cream, .079, .064, .13 + i % 3 * .035, x, 1.87, -1.96, 18);
    batch.cyl(dark, .082, .082, .025, x, 1.95 + i % 3 * .018, -1.96, 18);
  }
  batch.box(blue, .78, .08, .36, .86, 1.43, -1.87);
  for (let i = 0; i < 4; i++) batch.box(i % 2 ? cream : cyan, .105, .23, .14, .61 + .17 * i, 1.56, -1.8);
  batch.flush(g);
  cylinder(g, cream, .32, .028, -.29, 1.025, .023);
  torus(g, coral, .286, .012, -.29, 1.041, .023);
  rings(group(g, -.29, 1.121, .023), true);
  const board = group(g, .31, 1.022, .07);
  board.rotation.y = -.14;
  block(board, mint, .49, .025, .454);
  const whole = group(board, 0, .018, 0);
  tile(whole, .405, .373, flake, true);
  const left = group(board), right = group(board);
  tile(left, .19, .373, flake, true);
  tile(right, .19, .373, flake, true);
  const crumbs = Array.from({length: 7}, (_, i) =>
    oval(board, yellow, i * .029 - .08, .035, .05 * Math.cos(i * 2), .012, .009, .011));
  set.onTick = t => {
    const snapping = t >= cue.snap + .68 && t < cue.loop;
    whole.visible = !snapping;
    left.visible = right.visible = snapping;
    const move = eased(t, cue.snap + .68, cue.snap + 1.32);
    left.position.set(-.099 - .075 * move, .018 + .014 * move, 0);
    right.position.set(.099 + .075 * move, .018 + .04 * move, -.035 * move);
    right.rotation.z = .21 * move;
    crumbs.forEach((crumb, i) => {
      crumb.visible = snapping;
      crumb.position.x = (i - 3) * (.009 + .020 * move);
      crumb.position.y = .038 + .073 * Math.sin(Math.PI * move) * (i % 3 + 1) / 3;
    });
  };
  return set;
}

function galley() {
  const set = stage("galley"), g = set.group;
  const {batch} = buildInteriorRoom(g, set.practicals, {
    width: 5.6, depth: 4.65, height: 3.25, wallColor: "#d7ac7c", dadoColor: "#845d51",
    pendantLampPos: [-.89, 2.7, -.41], pendantIntensity: .84,
  });
  const port = group(g, -.36, 1.99, -2.15);
  cylinder(port, cyan, .55, .055).rotation.x = Math.PI / 2;
  const border = torus(port, wood, .55, .055, 0, 0, .04);
  border.rotation.x = 0;
  for (let i = 0; i < 12; i++) {
    const angle = i * Math.PI / 6;
    oval(port, steel, .55 * Math.cos(angle), .55 * Math.sin(angle), .087, .018, .018, .014);
  }
  const waves = [-.15, -.24, -.34].map((y, i) => block(port, i % 2 ? blue : mint, .86 - i * .10, .047, .016, 0, y, .039));
  batch.box(wood, 1.13, .08, .33, 1.31, 1.64, -1.98);
  for (let i = 0; i < 4; i++) batch.cyl(i % 2 ? cream : yellow, .093, .078, .18 + .03 * i, .93 + .24 * i, 1.78 + .015 * i, -1.97, 18);
  batch.box(steel, .019, 1.52, .08, -1.31, 2.02, -1.52);
  batch.box(cream, .55, .25, .045, -1.55, 2.27, -1.52, 0, .12);
  batch.flush(g);
  workbench(g, wood, 1.8);
  block(g, cream, .56, .026, .53, -.36, 1.025, .01);
  for (const [x,z] of [[-.51,-.12],[-.25,-.11],[-.52,.08]]) oval(g, raw, x, 1.079, z, .083, .05, .078);
  const cutting = group(g, -.30, 1.10, .125);
  const disc = oval(cutting, raw, 0, 0, 0, .153, .06, .142);
  const perforated = group(cutting);
  rings(perforated, false);
  perforated.scale.set(.618, .65, .618);
  const slug = cylinder(cutting, raw, .055, .068, 0, .01, 0);
  const lid = group(g, -.30, 1.39, .125);
  cylinder(lid, steel, .055, .017, 0, .028, 0);
  torus(lid, steel, .049, .006, 0, 0, 0);
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9;
    block(lid, steel, .012, .029, .012, .051 * Math.cos(a), .01, .051 * Math.sin(a));
  }
  const hand = group(lid, .042, .048, .003);
  const sleeve = oval(hand, sailorSleeve, .34, .10, -.035, .26, .065, .08);
  sleeve.rotation.z = .25;
  const wrist = oval(hand, sailorSkin, .115, .037, 0, .136, .045, .05);
  wrist.rotation.z = .26;
  oval(hand, sailorSkin, .025, .003, 0, .068, .042, .054);
  for (let i = 0; i < 3; i++) oval(hand, sailorSkin, -.013 - .011 * i, -.026, -.027 + .023 * i, .028, .026, .014);
  const grip = new T.Object3D();
  grip.position.set(.045, .03, 0);
  lid.add(grip);
  set.sockets["pepper-lid"] = grip;
  const pan = group(g, .35, 1.027, -.1);
  cylinder(pan, dark, .306, .072);
  torus(pan, dark, .281, .031, 0, .049);
  block(pan, dark, .37, .06, .096, .436, .04, 0);
  cylinder(pan, panOil, .255, .023, 0, .048);
  const plain = oval(pan, crust, 0, .105, 0, .147, .067, .146);
  const cookedRing = torus(pan, crust, .128, .050, 0, .104);
  cookedRing.scale.z = .78;
  const bubbles = Array.from({length: 25}, (_, i) => torus(pan, i % 3 ? raw : yellow, .018 + i % 3 * .004, .0038));
  set.onTick = t => {
    waves.forEach((w, i) => {w.position.x = .036 * Math.sin(1.2 * t + i);});
    plain.visible = t < cue.ringFry;
    cookedRing.visible = !plain.visible;
    plain.position.y = t < cue.oil ? .103 : .105 + .34 * (1 - eased(t, cue.oil + .02, cue.oil + .57));
    cookedRing.position.y = .107 + .055 * (1 - eased(t, cue.ringFry, cue.ringFry + .42)) + .009 * Math.sin(t * 6);
    const cut = t >= cue.contact;
    lid.visible = t >= cue.captain && t < cue.ringFry;
    hand.visible = t >= cue.punch;
    const down = eased(t, cue.punch + .58, cue.contact);
    const up = eased(t, cue.contact + .11, cue.contact + 1.02);
    lid.position.set(-.30 + .17 * up, 1.47 - .325 * down + .35 * up, .125);
    disc.visible = !cut;
    perforated.visible = cut;
    slug.visible = cut && lid.visible;
    slug.position.set(lid.position.x + .30, lid.position.y - 1.12, 0);
    bubbles.forEach((b, i) => {
      const phase = (t * (1.33 + i % 4 * .18) + i * .157) % 1;
      const angle = i * 2.399963;
      const r = !plain.visible && i % 4 === 0 ? .037 : .151 + .097 * ((i * 13) % 23) / 23;
      b.visible = t >= cue.oil && phase < .77;
      b.position.set(Math.cos(angle) * r, .064 + .014 * Math.sin(Math.PI * phase), Math.sin(angle) * r);
      b.scale.setScalar(.31 + phase * .87);
    });
  };
  return set;
}

function proof() {
  const set = stage("proof"), g = set.group;
  const {batch} = buildInteriorRoom(g, set.practicals, {
    width: 4.4, depth: 4.4, height: 3.1, wallColor: "#a5c8c3", dadoColor: "#667396",
    floorStyle: "checker", pendantIntensity: .75,
  });
  batch.flush(g);
  workbench(g, mint, 1.65);
  const under = group(g, -.34, 1.035, .16);
  cylinder(under, cream, .292, .025);
  oval(under, crust, 0, .18, -.073, .246, .16, .144);
  oval(under, raw, 0, .18, .043, .226, .138, .070);
  const sticky = oval(under, glaze, 0, .175, .104, .085, .085, .041);
  const spots = Array.from({length: 12}, (_, i) =>
    oval(under, cream, Math.sin(i * 17) * .044, .177 + Math.cos(i * 12) * .047, .136, .011, .007, .006));
  const good = group(g, .35, 1.035, .16);
  cylinder(good, cream, .294, .025);
  const halves = [-1, 1].map(side => {
    const half = group(good, side * .132, .145, 0);
    oval(half, crust, 0, 0, -.027, .108, .102, .131);
    oval(half, cream, 0, 0, .066, .096, .089, .043);
    for (let i = 0; i < 15; i++) {
      const a = i * 2.399963, rad = Math.sqrt(i / 15) * .074;
      const x = Math.cos(a) * rad, y = Math.sin(a) * rad;
      const faceZ = .066 + .043 * Math.sqrt(1 - (x / .096) ** 2 - (y / .089) ** 2);
      oval(half, flake, x, y, faceZ - .001, .007, .005, .004);
    }
    return half;
  });
  set.onTick = t => {
    const rawReveal = t < cue.cutaway ? cue.rawCenter : cue.cutaway;
    const reveal = eased(t, rawReveal + .12, rawReveal + .83);
    sticky.scale.set(.079 * reveal, .070 * reveal, .04 * reveal);
    spots.forEach(s => {s.visible = reveal > .70;});
    const pull = eased(t, cue.crispCut + .18, cue.crispCut + .85);
    halves.forEach((half, i) => {
      const sign = i * 2 - 1;
      half.position.x = sign * (.098 + .058 * pull);
      half.rotation.y = sign * .22 * pull;
    });
  };
  return set;
}

function factory() {
  const set = stage("factory"), g = set.group;
  const {batch} = buildInteriorRoom(g, set.practicals, {
    width: 5.45, depth: 4.6, height: 3.25, floorStyle: "checker",
    wallColor: "#c4ced3", dadoColor: "#829cb1", hasBackWindow: true, pendantIntensity: .9,
  });
  batch.box(mint, .85, 1.22, .44, -1.07, .64, -1.73);
  for (let i = 0; i < 4; i++) {
    batch.box(cream, .67, .044, .383, -1.07, .39 + i * .23, -1.49);
    for (let j = 0; j < 2; j++) batch.box(i % 2 ? steel : coral, .22, .12, .26, -1.22 + j * .29, .47 + i * .23, -1.49);
  }
  batch.box(dark, .46, .84, .25, 1.13, 1.04, -1.42);
  batch.box(blue, .40, .75, .046, 1.13, 1.05, -1.27);
  for (let i = 0; i < 3; i++) cylinder(g, [coral, yellow, cyan][i], .04, .017, 1.00 + i * .12, 1.27, -1.24).rotation.x = Math.PI / 2;
  batch.flush(g);
  workbench(g, steel, 1.59);
  block(g, mint, .47, .22, .41, .45, .11, -.67);
  block(g, dark, .70, .076, .94, 0, 1.013, -.16);
  const slats = Array.from({length: 12}, (_, i) => block(g, i % 2 ? blue : steel, .64, .01, .032, 0, 1.056, -.61 + i * .076));
  for (const side of [-1, 1]) {
    block(g, mint, .09, .28, .17, side * .351, 1.17, -.12);
    block(g, cream, .045, .055, .95, side * .354, 1.07, -.16);
  }
  const axle = group(g, 0, 1.275, -.12);
  const roll = group(axle);
  cylinder(roll, steel, .141, .61).rotation.z = Math.PI / 2;
  cylinder(roll, dark, .075, .69).rotation.z = Math.PI / 2;
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    for (let j = 0; j < 6; j++) {
      const spike = mesh(roll, new T.ConeGeometry(.013, .043, 8), dark, (j - 2.5) * .085, Math.cos(a) * .145, Math.sin(a) * .145);
      spike.rotation.x = a;
    }
  }
  const sheet = group(g, 0, 1.073, -.37);
  const plain = group(sheet), perforated = group(sheet);
  tile(plain, .50, .32, raw, false);
  tile(perforated, .50, .32, raw, true);
  const waiting = group(g, 0, 1.074, -.5);
  tile(waiting, .50, .30, raw, false);
  const stack = group(g, .54, 1.06, .016);
  for (let i = 0; i < 3; i++) tile(group(stack, 0, i * .027, 0), .22, .235, yellow, true);
  set.onTick = t => {
    const travel = eased(t, cue.roll, cue.vent - .12);
    sheet.position.z = -.39 + .73 * travel;
    waiting.visible = travel > .48;
    waiting.position.z = -.69 + .28 * travel;
    plain.visible = travel < .43;
    perforated.visible = !plain.visible;
    axle.rotation.x = -(travel * 5.4 + .19 * eased(t, cue.closeDock, cue.roll));
    slats.forEach((slat, i) => {slat.position.z = -.61 + ((i * .076 + travel * .52) % .91);});
  };
  return set;
}

function oven() {
  const set = stage("oven"), g = set.group;
  const {batch} = buildInteriorRoom(g, set.practicals, {
    width: 4.55, depth: 4.5, height: 3.1, wallColor: "#a99ab0", dadoColor: "#625877", pendantIntensity: .8,
  });
  batch.box(dark, 2.65, 2.10, .26, 0, 1.25, -.92);
  for (let i = 0; i < 18; i++) {
    batch.box(i % 3 ? wood : crust, .388, .153, .12, (i % 6 - 2.5) * .407, 1.16 + Math.floor(i / 6) * .176, -.74);
  }
  batch.box(steel, 2.72, .11, .31, 0, 1.85, -.81);
  for (const side of [-1, 1]) batch.box(steel, .12, 1.35, .27, side * 1.26, 1.14, -.79);
  batch.flush(g);
  workbench(g, steel, 1.82, -.06);
  block(g, dark, 1.41, .034, .64, 0, 1.029, .12);
  for (let i = 0; i < 8; i++) block(g, steel, .013, .009, .57, -.61 + .174 * i, 1.049, .12);
  const flat = group(g, -.37, 1.051, .12);
  tile(flat, .49, .42, flake, true);
  const swollen = group(g, .37, 1.05, .12);
  tile(swollen, .49, .42, flake, false);
  const balloon = oval(swollen, yellow, 0, .032, 0, .218, .255, .179);
  const brown = oval(swollen, toasted, .03, .192, -.015, .116, .027, .103);
  const shards = Array.from({length: 8}, (_, i) =>
    block(swollen, i % 2 ? yellow : crust, .036 + .01 * (i % 3), .023, .054));
  const vaporMaterial = new T.MeshBasicMaterial({color: "#d7fcff", transparent: true, opacity: .63, depthWrite: false});
  const vapor = Array.from({length: 25}, (_, i) => {
    const wisp = mesh(g, sphere, vaporMaterial.clone(), 0, 0, 0);
    wisp.layers.set(NOINK);
    wisp.castShadow = wisp.receiveShadow = false;
    return wisp;
  });
  set.onTick = t => {
    const hook = t < cue.vent;
    const swell = eased(t, hook ? cue.puffHook : cue.swell, hook ? cue.puffHook + 1.3 : cue.swell + 2.44);
    const broken = !hook && t >= cue.scorch + 1.1;
    balloon.visible = !broken;
    balloon.scale.y = .012 + .251 * swell;
    brown.visible = !hook && t >= cue.scorch && !broken;
    shards.forEach((shard, i) => {
      const spread = eased(t, cue.scorch + 1.1, cue.scorch + 1.85);
      const a = i * 2.399963;
      const r = .075 + .13 * spread;
      shard.visible = broken;
      shard.position.set(Math.cos(a) * r, .047 + .17 * Math.sin(Math.PI * spread), Math.sin(a) * r);
      shard.rotation.set(spread * i, a, spread * .7);
    });
    vapor.forEach((wisp, i) => {
      const phase = elapsed(t, cue.vent, .65) * ((t * 1.24 + i * .173) % 1);
      const row = Math.floor(i % 12 / 4), col = i % 4;
      wisp.visible = !hook && (t < cue.swell - .13 || t >= cue.flat);
      wisp.position.set(-.37 + (col - 1.5) * .108 + .026 * Math.sin(phase * 8 + i),
        1.086 + phase * .45, .12 + (row - 1) * .114 + .027 * phase);
      wisp.scale.set(.007 + phase * .016, .014 + phase * .030, .009 + phase * .012);
      wisp.material.opacity = .66 * (1 - phase);
    });
  };
  return set;
}

export const buildSets = (): StageSetHandle[] => [snackCounter(), galley(), proof(), factory(), oven()];
