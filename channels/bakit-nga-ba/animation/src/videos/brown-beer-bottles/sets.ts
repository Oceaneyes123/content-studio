import * as T from "three";
import { makeToonMaterial, type StageSetHandle } from "../../engine";
import { Batch } from "../../engine/materials/batch";
import { cue } from "./PLAN";

const toon = (color: string) => makeToonMaterial({ color, blotch: 0.035 });
const cube = new T.BoxGeometry();
const ball = new T.SphereGeometry(1, 18, 12);
const cylinder = new T.CylinderGeometry(1, 1, 1, 24);
const lathe = new T.LatheGeometry([
  [0, 0.012], [.135, .012], [.153, .033], [.158, .10], [.158, .55],
  [.15, .62], [.12, .69], [.074, .747], [.059, .80], [.057, .932], [.065, .952], [.064, .98],
].map(([r, y]) => new T.Vector2(r, y)), 36);

const cream = toon("#f1debc");
const timber = toon("#a96942");
const shadowWood = toon("#594040");
const teal = toon("#326b6f");
const celadon = toon("#72b6a6");
const slate = toon("#36475f");
const silver = toon("#aac9ca");
const gold = toon("#edac45");
const red = toon("#ad3841");
const amber = toon("#854019");
const green = toon("#488354");
const paleGlass = toon("#a5d8d8");
const glassEdge = toon("#6caebd");
const foam = toon("#fff3ce");
const hopLeaf = toon("#749342");
const hopDark = toon("#4d783b");
const ink = toon("#30263d");
const asphalt = toon("#67778c");
const foliage = toon("#648956");
const violet = new T.MeshBasicMaterial({ color: "#8437ec", toneMapped: false });
const brightRay = new T.MeshBasicMaterial({ color: "#89a5ff", toneMapped: false });
const dimRay = new T.MeshBasicMaterial({ color: "#7787b7", toneMapped: false });
const lime = new T.MeshBasicMaterial({ color: "#a0c653", toneMapped: false });
const sunMat = new T.MeshBasicMaterial({ color: "#ffd65a", toneMapped: false });

const ease = (t: number, a: number, b: number) => T.MathUtils.smootherstep(t, a, b);
const mix = T.MathUtils.lerp;
const matte = (color: string, opacity: number) => new T.MeshBasicMaterial({
  color, transparent: true, opacity, depthWrite: false, toneMapped: false, side: T.DoubleSide,
});

function stage(id: string): StageSetHandle {
  return { id, group: new T.Group(), sockets: {}, practicals: [] };
}

function group(parent: T.Group, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  parent.add(g);
  g.position.set(x, y, z);
  return g;
}

function mesh(g: T.Group, geometry: T.BufferGeometry, material: T.Material,
  w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geometry, material);
  o.position.set(x, y, z);
  o.scale.set(w, h, d);
  o.castShadow = o.receiveShadow = !material.transparent;
  g.add(o);
  return o;
}
const box = (g: T.Group, m: T.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  mesh(g, cube, m, w, h, d, x, y, z);
const sphere = (g: T.Group, m: T.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  mesh(g, ball, m, w, h, d, x, y, z);
const cyl = (g: T.Group, m: T.Material, r: number, h: number, x = 0, y = 0, z = 0) =>
  mesh(g, cylinder, m, r, h, r, x, y, z);

function batchOpaqueChildren(g: T.Group) {
  const batch = new Batch();
  for (const child of [...g.children]) {
    if (!(child instanceof T.Mesh) || Array.isArray(child.material) || child.material.transparent) continue;
    child.updateMatrix();
    batch.add(child.geometry, child.material, (geo) => geo.applyMatrix4(child.matrix));
    g.remove(child);
  }
  batch.flush(g);
}

function socket(set: StageSetHandle, name: string, parent: T.Group, x: number, y: number, z: number) {
  set.sockets[name] = group(parent, x, y, z);
}

export type BrandImages = {
  palePilsen: HTMLImageElement;
  redHorse: HTMLImageElement;
};

type Label = {
  material: T.Material;
  height: number;
  wrap: number;
  cap: T.Material;
};

function labelFromImage(
  image: HTMLImageElement, crop: [number, number, number, number], height: number, wrap: number, cap: T.Material,
): Label {
  const [left, top, right, bottom] = crop;
  const w = image.naturalWidth;
  const h = image.naturalHeight;
  const texture = new T.Texture(image);
  texture.offset.set(left / w, (h - bottom) / h);
  texture.repeat.set((right - left) / w, (bottom - top) / h);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  const material = new T.MeshBasicMaterial({ map: texture, alphaTest: 0.25, toneMapped: false });
  return { material, height, wrap, cap };
}

function bottle(parent: T.Group, x: number, y: number, z: number,
  glass: "amber" | "clear" | "green", label?: Label) {
  const g = group(parent, x, y, z);
  const glassTone = glass === "amber" ? amber : glass === "green" ? green : paleGlass;
  if (glass === "clear") {
    cyl(g, gold, .137, .58, 0, .319);
    cyl(g, foam, .139, .035, 0, .61);
    cyl(g, paleGlass, .154, .037, 0, .043);
    mesh(g, lathe, matte("#79becf", .31), 1, 1, 1);
    cyl(g, paleGlass, .067, .047, 0, .923);
    for (const sign of [-1, 1]) {
      const outline = new T.CatmullRomCurve3([
        new T.Vector3(sign * .149, .10, .045), new T.Vector3(sign * .149, .53, .045),
        new T.Vector3(sign * .131, .657, .049), new T.Vector3(sign * .069, .757, .036),
        new T.Vector3(sign * .050, .83, .033), new T.Vector3(sign * .050, .92, .033),
      ]);
      mesh(g, new T.TubeGeometry(outline, 16, .006, 5, false), glassEdge, 1, 1, 1);
    }
  } else {
    mesh(g, lathe, glassTone, 1, 1, 1);
  }
  const gleam = matte(glass === "amber" ? "#ffc173" : "#e9fffc", glass === "amber" ? .43 : .65);
  const shine = box(g, gleam, .019, .37, .004, -.103, .413, .12);
  shine.rotation.y = -.44;
  const cap = label?.cap ?? gold;
  const closure = group(g, 0, .983);
  cyl(closure, cap, .081, .051);
  for (let i = 0; i < 10; i++) {
    const a = i * Math.PI / 5;
    box(closure, cap, .022, .028, .018, Math.sin(a) * .078, -.015, Math.cos(a) * .078)
      .rotation.y = a;
  }
  if (label) {
    const band = new T.CylinderGeometry(.167, .167, label.height, 32, 1, true, -label.wrap / 2, label.wrap);
    mesh(g, band, label.material, 1, 1, 1, 0, .36, 0);
  }
  batchOpaqueChildren(closure);
  batchOpaqueChildren(g);
  return Object.assign(g, { closure });
}

function popCap(closure: T.Group, t: number, at: number) {
  const p = ease(t, at, at + .32);
  closure.visible = p < 1;
  closure.position.set(.33 * p, .983 + .20 * Math.sin(Math.PI * p) + .07 * p, .08 * p);
  closure.rotation.z = -1.45 * p;
}

function crate(g: T.Group, x: number, y: number, z: number, w: number, d: number) {
  const c = group(g, x, y, z);
  box(c, shadowWood, w, .08, d, 0, .04);
  for (const side of [-1, 1]) {
    for (const h of [.112, .234]) {
      box(c, timber, w, .083, .051, 0, h, side * d / 2);
      box(c, timber, .051, .083, d, side * w / 2, h);
    }
    for (const edge of [-1, 1]) box(c, shadowWood, .058, .30, .059, side * w / 2, .15, edge * d / 2);
  }
  batchOpaqueChildren(c);
  return c;
}

function bench(g: T.Group, width: number, depth: number, top: T.Material, body: T.Material, z: number) {
  box(g, top, width, .092, depth, 0, .965, z);
  box(g, body, width * .91, .085, depth * .9, 0, .86, z);
  for (const x of [-width * .40, width * .40]) {
    for (const dz of [-depth * .32, depth * .32]) {
      box(g, body, .11, .87, .11, x, .435, z + dz);
    }
  }
}

function odor(parent: T.Group, x: number, y: number, z: number) {
  const g = group(parent, x, y, z);
  const curls = Array.from({ length: 3 }, (_, index) => {
    const ribbon = new T.CatmullRomCurve3([
      new T.Vector3(0, 0, 0), new T.Vector3(-.08, .10, 0), new T.Vector3(.065, .21, .02),
      new T.Vector3(.092, .32, 0), new T.Vector3(0, .405, -.02),
    ]);
    const material = matte(index === 1 ? "#c1d565" : "#86a74a", .9);
    const wisp = mesh(g, new T.TubeGeometry(ribbon, 16, .02, 7, false), material, 1, 1, 1);
    return { wisp, material };
  });
  return (t: number, start: number, end: number) => {
    g.visible = t >= start && t < end;
    for (const [i, { wisp, material }] of curls.entries()) {
      const phase = ((Math.max(0, t - start) / 1.25) + (2 - i) / 3) % 1;
      wisp.position.set((i - 1) * .126 + .041 * Math.sin(phase * Math.PI * 2), phase * .44, .09 * i);
      wisp.scale.setScalar(.71 + phase * .75);
      material.opacity = Math.sin(phase * Math.PI) * ease(t, start, start + .35)
        * (1 - ease(t, end - .3, end));
    }
  };
}

function shop(logos: BrandImages) {
  const set = stage("shop");
  const g = set.group;
  box(g, cream, 14, .14, 16, 0, -.075, -1.2);
  box(g, celadon, 8, 3.7, .22, 0, 1.82, -2.13);
  box(g, teal, 8, .73, .19, 0, .35, -1.99);
  box(g, timber, 7.2, .085, .24, 0, .75, -1.94);
  box(g, shadowWood, 2.55, 1.79, .15, 0, 1.90, -1.99);
  box(g, slate, 2.33, 1.61, .06, 0, 1.90, -1.89);
  for (const y of [1.25, 1.76, 2.26, 2.74]) box(g, timber, 2.45, .06, .31, 0, y, -1.79);
  for (const y of [1.28, 1.80, 2.30]) {
    for (let i = 0; i < 9; i++) {
      const x = (i - 4) * .253;
      if (y === 1.80 && i % 4 === 0) continue;
      if (i % 3 === 1) {
        cyl(g, i % 2 ? gold : celadon, .074, .22, x, y + .11, -1.72);
        cyl(g, cream, .078, .025, x, y + .226, -1.72);
      } else {
        box(g, i % 2 ? cream : red, .157, .31, .128, x, y + .156, -1.72);
        box(g, i % 2 ? teal : gold, .134, .061, .008, x, y + .14, -1.649);
      }
    }
  }
  for (const x of [-2.1, 2.1]) {
    box(g, shadowWood, .125, 3.35, .26, x, 1.62, -.72);
    box(g, cream, .043, 3.27, .03, x + .038, 1.62, -.57);
  }
  for (let i = -5; i <= 5; i++) {
    const overhang = box(g, i % 2 ? cream : teal, .402, .077, 1.12, i * .4, 3.04, -.81);
    overhang.rotation.x = .21;
    box(g, i % 2 ? cream : teal, .395, .18, .068, i * .4, 2.88, -.272);
  }
  // Low riser behind the street-facing counter.
  box(g, timber, 2.62, .25, .74, 0, .125, -.41);

  bench(g, 2.42, .88, timber, shadowWood, .32);
  box(g, teal, 2.17, .66, .07, 0, .51, .74);
  for (let i = -4; i <= 4; i++) box(g, celadon, .021, .615, .014, i * .234, .52, .782);
  const palePilsen = labelFromImage(logos.palePilsen, [44, 20, 197, 126], .25, 2.16, gold);
  const redHorse = labelFromImage(logos.redHorse, [67, 17, 172, 130], .35, 2.05, red);
  const left = bottle(g, -.32, 1.014, .31, "amber", palePilsen);
  const right = bottle(g, .29, 1.014, .30, "amber", redHorse);
  left.scale.setScalar(.82);
  right.scale.set(.90, .85, .90);
  socket(set, "leftBottle", left, -.123, .53, -.035);
  socket(set, "rightBottle", right, .13, .59, .01);
  const sample = bottle(g, -.05, 1.015, .30, "clear");
  sample.scale.setScalar(.72);
  sample.closure.visible = false;
  socket(set, "clearSample", sample, 0, .65, .12);
  const glass = group(g, .02, 1.015, .54);
  cyl(glass, gold, .086, .20, 0, .12);
  cyl(glass, foam, .087, .036, 0, .231);
  cyl(glass, matte("#effbff", .27), .10, .285, 0, .147);
  socket(set, "freshGlass", glass, 0, .22, 0);
  const smell = odor(g, -.045, 1.67, .30);
  set.onTick = (t) => {
    const isSample = t >= cue.recoil && t < cue.amber;
    const returned = t >= cue.store && t < cue.loop;
    sample.visible = isSample;
    left.visible = !isSample;
    right.visible = !isSample;
    glass.visible = returned;
    const arrival = ease(t, cue.store, cue.store + .65);
    right.position.x = returned ? mix(.64, .29, arrival) : .29;
    right.position.y = 1.014 + .075 * Math.sin(Math.PI * ease(t, .34, .79));
    glass.position.x = mix(.42, .02, arrival);
    const inspect = ease(t, 5.82, 6.40) * (1 - ease(t, 7.48, 8.08));
    left.position.set(-.32 - .075 * inspect, 1.014 + .135 * inspect, .31);
    left.rotation.set(-.11 * inspect, .10 - .27 * inspect, .19 * inspect);
    right.rotation.y = -.06;
    smell(t, cue.recoil, cue.amber);
  };
  batchOpaqueChildren(g);
  return set;
}

function brewery() {
  const set = stage("brewery");
  const g = set.group;
  box(g, cream, 13, .12, 13, 0, -.065, -1);
  box(g, toon("#65858d"), 6.6, 3.6, .16, -1.9, 1.77, -2.43);
  for (let i = 0; i < 8; i++) box(g, teal, 5.8, .018, .03, -1.48, .34 + i * .38, -2.33);
  box(g, teal, 3.2, .084, .24, -.71, 2.63, -2.32);
  for (const x of [-1.55, -.86]) {
    cyl(g, teal, .34, 1.65, x, 1.11, -1.84);
    sphere(g, silver, .34, .16, .34, x, 1.935, -1.84);
    cyl(g, silver, .092, .32, x, 2.17, -1.84);
    cyl(g, cream, .349, .045, x, .82, -1.84);
    cyl(g, cream, .349, .05, x, 1.49, -1.84);
    const gauge = cyl(g, cream, .105, .034, x + .05, 1.47, -1.493);
    gauge.rotation.x = Math.PI / 2;
    box(g, red, .021, .107, .012, x + .05, 1.47, -1.47).rotation.z = -.43;
  }
  box(g, timber, .16, 2.97, .17, 1.45, 1.49, -2.32);
  box(g, timber, 1.6, .16, .17, 2.2, 2.93, -2.32);
  box(g, teal, 1.54, .10, .32, 2.22, .94, -2.26);
  box(g, timber, .078, 1.96, .11, 2.17, 1.96, -2.31);
  box(g, timber, 1.43, .072, .11, 2.18, 2.00, -2.30);
  box(g, timber, 1.06, .24, .70, .64, .12, -.57);

  bench(g, 2.8, .86, timber, shadowWood, .13);
  const old = crate(g, -.48, 1.01, .24, 1.22, .56);
  const archiveLabel = { material: cream, height: .21, wrap: 2.81, cap: gold };
  for (const x of [-.40, .0, .40]) {
    const archived = bottle(old, x, .065, 0, "amber", archiveLabel);
    sphere(archived, red, .040, .042, .009, 0, .38, .167);
    archived.scale.setScalar(.79);
  }

  const conveyor = group(g, 0, 1.014, .18);
  box(conveyor, slate, 2.64, .095, .61, 0, .05);
  for (let i = 0; i < 15; i++) {
    const roller = cyl(conveyor, silver, .035, .54, (i - 7) * .174, .108);
    roller.rotation.x = Math.PI / 2;
  }
  const line = [-.92, -.26, .45].map((x) => {
    const o = bottle(conveyor, x, .128, .036, "clear");
    o.scale.setScalar(.66);
    return o;
  });
  const crank = group(conveyor, .57, .06, .325);
  cyl(crank, ink, .125, .05).rotation.x = Math.PI / 2;
  box(crank, gold, .032, .166, .04, 0, .08, .032);
  cyl(crank, timber, .045, .16, 0, .158, .106).rotation.x = Math.PI / 2;
  socket(set, "crank", crank, 0, .158, .164);
  socket(set, "sunBottle", line[2], 0, .62, .10);

  const beamMat = matte("#ffe18a", .13);
  const beam = box(g, beamMat, 1.58, .105, .10, .97, 1.64, .24);
  beam.rotation.z = .27;
  const fumes = odor(g, .45, 1.80, .19);
  set.onTick = (t) => {
    old.visible = t < cue.brewing;
    conveyor.visible = t >= cue.brewing;
    const move = ease(t, 27.26, 29.35) * .29 + ease(t, cue.glass, 32.31) * .26;
    for (const [i, b] of line.entries()) {
      b.position.x = [-.92, -.26, .45][i] + move - .55;
    }
    crank.rotation.z = -Math.PI * 2 * ease(t, 27.24, 29.25);
    beam.visible = t >= cue.sunlight && t < cue.odor;
    beamMat.opacity = .14 * ease(t, cue.sunlight, cue.sunlight + .6) * (1 - ease(t, cue.odor - .45, cue.odor));
    popCap(line[2].closure, t, cue.odor - .19);
    fumes(t, cue.odor, cue.uv);
  };
  batchOpaqueChildren(conveyor);
  batchOpaqueChildren(g);
  return set;
}

function hopCone(g: T.Group, x: number, y: number, z: number) {
  const cone = group(g, x, y, z);
  for (let row = 0; row < 5; row++) {
    for (let j = 0; j < 6; j++) {
      const a = j * Math.PI / 3 + (row % 2) * Math.PI / 6;
      const r = [.08, .13, .145, .115, .068][row];
      const leaf = sphere(cone, (row + j) % 3 ? hopLeaf : hopDark, .060, .095, .026,
        Math.sin(a) * r, row * .067, Math.cos(a) * r);
      leaf.rotation.y = a;
      leaf.rotation.x = -.40;
    }
  }
  cyl(cone, hopDark, .017, .16, 0, .36, 0).rotation.z = .18;
  batchOpaqueChildren(cone);
  return cone;
}

function pulse(g: T.Group, x: number, y: number, z: number, dx: number, dz: number) {
  const holder = group(g, x, y, z);
  holder.rotation.y = -Math.atan2(dz, dx);
  const dots = Array.from({ length: 5 }, (_, i) =>
    box(holder, i % 2 ? brightRay : violet, .11, .022, .025, 0, 0, 0));
  return (t: number, start: number, stop: number) => {
    holder.visible = t >= start && t < stop;
    for (const [i, dash] of dots.entries()) {
      const progress = ((Math.max(0, t - start) * 1.52) + i / dots.length) % 1;
      dash.position.x = Math.hypot(dx, dz) * progress;
      dash.scale.x = .12 * Math.min(1, progress * 13, (1 - progress) * 13);
    }
  };
}

function lab() {
  const set = stage("lab");
  const g = set.group;
  box(g, slate, 12, .14, 12, 0, -.08, -1);
  box(g, teal, 9, 4.2, .2, 0, 2.07, -1.96);
  for (let i = -6; i <= 6; i++) box(g, silver, .014, 3.60, .014, i * .41, 1.79, -1.84);
  for (const y of [.4, .78, 1.16, 1.54, 1.92, 2.30, 2.68, 3.06]) {
    box(g, silver, 6, .014, .014, 0, y, -1.83);
  }
  box(g, slate, 6.4, .18, .31, 0, 3.2, -1.72);
  box(g, slate, 6.4, .16, .31, 0, .34, -1.72);
  bench(g, 3.60, 1.32, silver, slate, 0);
  box(g, teal, 3.34, .28, .037, 0, .774, .684);
  for (const x of [-1.48, 1.48]) box(g, cream, .11, .045, .022, x, .781, .707);

  const main = group(g);
  const clear = bottle(main, .055, 1.026, .06, "clear");
  const amberHero = bottle(main, .055, 1.026, .06, "amber");
  const plinth = cyl(main, slate, .29, .045, .055, 1.020, .06);
  plinth.scale.z *= 1.08;
  const emitter = group(main, -.69, 1.53, .135);
  box(emitter, slate, .25, .29, .31, -.06, 0, 0);
  cyl(emitter, silver, .095, .10, .086, 0, 0).rotation.z = Math.PI / 2;
  cyl(emitter, violet, .084, .013, .142, 0, 0).rotation.z = Math.PI / 2;
  box(emitter, slate, .087, .43, .09, -.059, -.275, 0);
  const sun = group(main, -.60, 2.13, .04);
  sphere(sun, sunMat, .132, .132, .067);
  for (let i = 0; i < 8; i++) {
    const a = i * Math.PI / 4;
    box(sun, sunMat, .026, .092, .024, Math.sin(a) * .19, Math.cos(a) * .19, .01).rotation.z = -a;
  }

  const through = pulse(main, -.54, 1.53, .175, .64, .001);
  const stopped = pulse(main, -.54, 1.53, .175, .44, .001);
  const absorber = sphere(main, violet, .032, .032, .032, -.094, 1.53, .16);
  const reaction = group(clear, .03, .48, .154);
  const particles = Array.from({ length: 10 }, (_, i) =>
    sphere(reaction, i % 4 ? lime : violet, .026, .026, .026));
  const fumes = odor(main, .10, 1.94, .13);

  const shades = group(amberHero, 0, .64, .143);
  for (const x of [-.082, .082]) {
    const outline = box(shades, ink, .146, .089, .027, x, 0, 0);
    outline.rotation.z = x * .6;
    box(shades, slate, .113, .058, .012, x, .003, .016);
    box(shades, silver, .029, .009, .004, x - .024, .017, .023).rotation.z = -.25;
  }
  box(shades, ink, .058, .020, .020, 0, .019, .008);

  const hopTray = group(g, .52, 1.032, .55);
  cyl(hopTray, cream, .245, .045);
  const cone = hopCone(hopTray, .025, .085, 0);
  const small = hopCone(hopTray, -.091, .065, .076);
  small.scale.setScalar(.62);
  small.rotation.z = -.49;

  const comparison = group(g);
  const slots = [
    { x: -.70, glass: "clear", travel: .64 },
    { x: 0, glass: "green", travel: .39 },
    { x: .70, glass: "amber", travel: .16 },
  ] as const;
  const rows = slots.map(({ x, glass, travel }) => {
    const item = bottle(comparison, x, 1.03, .10, glass);
    item.scale.setScalar(.91);
    cyl(comparison, glass === "clear" ? silver : glass === "green" ? green : amber, .254, .051, x, 1.015, .10);
    box(comparison, slate, .29, .095, .22, x, 2.19, .08);
    cyl(comparison, brightRay, .075, .038, x, 2.134, .08);
    const beads = group(comparison, x, 2.105, .204);
    const track = Array.from({ length: glass === "clear" ? 4 : 3 }, (_, i) => sphere(beads,
      glass === "green" && i > 1 ? dimRay : i === 0 ? brightRay : violet, .024, .039, .022));
    return { travel, track };
  });
  batchOpaqueChildren(comparison);
  const stopRing = mesh(comparison, new T.TorusGeometry(.09, .01, 8, 22), violet, 1, 1, 1, .70, 1.948, .136);
  stopRing.rotation.x = Math.PI / 2;

  set.onTick = (t) => {
    const hook = t >= cue.clear && t < cue.question;
    const hops = t >= cue.hops && t < cue.strike;
    const compared = t >= cue.comparison;
    const amberShot = t >= cue.amber;
    main.visible = !compared;
    comparison.visible = compared;
    clear.visible = !amberShot;
    popCap(clear.closure, t, hook ? 12.64 : cue.smell - .20);
    amberHero.visible = amberShot;
    hopTray.visible = hops;
    emitter.visible = !hops && !compared;
    sun.visible = !hook && !compared && ((t >= cue.uv && t < cue.hops) || t >= cue.block);
    sun.rotation.z = -.14 * t;
    cone.rotation.y = (t - cue.hops) * .78;
    amberHero.rotation.y = mix(-.40, .035, ease(t, cue.amber, cue.amber + 1.6));
    const drop = ease(t, cue.sunglasses, cue.sunglasses + .28);
    shades.visible = t >= cue.sunglasses && t < cue.block;
    shades.position.y = mix(1.08, .64, drop);
    through(t, hook ? 11.65 : cue.strike, hook ? cue.question : cue.smell);
    stopped(t, t < cue.hops ? cue.uv + .8 : cue.block, t < cue.hops ? cue.hops : cue.comparison);
    const absorption = t >= cue.block && t < cue.comparison;
    absorber.visible = absorption;
    absorber.scale.setScalar(.013 + .022 * Math.pow(.5 + .5 * Math.sin((t - cue.block) * 13), 4));
    const reactionStart = hook ? 12.14 : cue.reaction;
    reaction.visible = (hook && t >= reactionStart) || (t >= reactionStart && t < cue.recoil);
    for (const [i, p] of particles.entries()) {
      const elapsed = Math.max(0, t - reactionStart);
      const j = i / particles.length;
      const a = elapsed * (1.6 + j) + j * Math.PI * 2;
      p.position.set(.096 * Math.sin(a), ((j + elapsed * .6) % 1) * .29 - .14 + .02 * Math.cos(a), .006 * i);
      p.scale.setScalar(.013 + .022 * (1 - ((j + elapsed * .6) % 1)));
    }
    fumes(t, hook ? 12.8 : cue.smell, hook ? cue.question : cue.recoil);
    for (const { travel, track } of rows) {
      for (const [i, bead] of track.entries()) {
        const phase = ((Math.max(0, t - cue.comparison) * 1.62) + i / track.length) % 1;
        bead.position.y = -travel * phase;
        bead.scale.set(.024, .05 * Math.min(1, phase * 8, (1 - phase) * 8), .022);
        bead.visible = t > cue.comparison + .08;
      }
    }
    const ringPhase = (Math.max(0, t - cue.comparison - .20) * 1.62) % 1;
    stopRing.visible = compared && t > cue.comparison + .20 && ringPhase < .23;
    stopRing.scale.setScalar(.73 + ringPhase * 1.6);
  };
  for (const rigid of [g, sun, emitter, shades]) batchOpaqueChildren(rigid);
  return set;
}

function road() {
  const set = stage("road");
  const g = set.group;
  box(g, asphalt, 25, .14, 7, 0, -.07, 0);
  box(g, cream, 25, .12, 1.6, 0, .02, -2.06);
  box(g, foliage, 25, .15, 10, 0, -.063, -6.65);
  for (let i = -8; i <= 8; i++) box(g, cream, .77, .005, .062, i * 1.38, .005, 1.00);
  for (const [i, x] of [-5.8, -3.4, -1.15, 1.85, 4.55].entries()) {
    box(g, i % 2 ? celadon : cream, 1.85, 1.98, 1.60, x, .99, -3.8);
    const roof = box(g, i % 2 ? teal : red, 2.07, .13, 2.02, x, 2.005, -3.8);
    roof.rotation.x = .12;
    for (const dx of [-.47, .48]) {
      box(g, slate, .51, .64, .027, x + dx, 1.17, -2.98);
      box(g, cream, .038, .67, .03, x + dx, 1.17, -2.958);
    }
    const treeX = x + 1.09;
    cyl(g, timber, .07, 1.69, treeX, .84, -2.77);
    sphere(g, foliage, .54, .60, .47, treeX, 1.82, -2.78);
    sphere(g, hopLeaf, .33, .40, .37, treeX + .26, 1.77, -2.75);
  }
  const truck = group(g, 0, 0, .18);
  box(truck, slate, 2.15, .225, .89, -.06, .36);
  box(truck, teal, .75, .54, .92, .63, .69);
  box(truck, teal, .62, .52, .915, .54, 1.13);
  box(truck, silver, .48, .305, .014, .58, 1.18, .469);
  box(truck, slate, .015, .31, .81, .858, 1.18, 0);
  box(truck, cream, .035, .15, .90, 1.02, .49);
  box(truck, gold, .047, .131, .14, 1.041, .65, .328);
  box(truck, timber, 1.25, .105, .97, -.56, .545);
  for (const side of [-1, 1]) box(truck, teal, 1.27, .24, .068, -.56, .69, side * .47);
  for (const x of [-.89, -.30]) {
    const c = crate(truck, x, .606, 0, .49, .69);
    for (const z of [-.18, .17]) bottle(c, 0, .07, z, "amber").scale.setScalar(.55);
  }
  const wheels: T.Group[] = [];
  for (const x of [-.78, .68]) {
    for (const z of [-.46, .46]) {
      const w = group(truck, x, .254, z);
      cyl(w, ink, .252, .122).rotation.x = Math.PI / 2;
      cyl(w, silver, .127, .131).rotation.x = Math.PI / 2;
      box(w, slate, .026, .17, .138);
      wheels.push(w);
    }
  }
  const blaze = group(g, -.63, 3.06, -2.44);
  sphere(blaze, sunMat, .37, .37, .09);
  for (let i = 0; i < 9; i++) {
    const a = i * 2 * Math.PI / 9;
    box(blaze, sunMat, .047, .115, .017, .49 * Math.sin(a), .49 * Math.cos(a), 0).rotation.z = -a;
  }
  set.onTick = (t) => {
    const travel = T.MathUtils.clamp((t - cue.delivery) / (cue.store - cue.delivery), 0, 1);
    truck.position.x = mix(-1.65, 1.67, travel);
    truck.position.y = .021 * Math.sin(travel * 38);
    for (const wheel of wheels) wheel.rotation.z = -travel * 13.2;
    blaze.rotation.z = travel * .31;
  };
  for (const rigid of [g, truck, blaze, ...wheels]) batchOpaqueChildren(rigid);
  return set;
}

export function buildSets(logos: BrandImages): StageSetHandle[] {
  return [shop(logos), brewery(), lab(), road()];
}
