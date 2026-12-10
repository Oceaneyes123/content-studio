import * as T from "three";
import { addHeritageHouse, addStylizedTree, Batch, buildInteriorRoom, makeToonMaterial, NOINK, registerProp2D, texPlaster, texWoodPlanks, type StageSetHandle } from "../../engine";
import { CUE, EVENTS } from "./PLAN";

registerProp2D("hugas-towel", ({ g, ink }) => {
  g.fillStyle = "#6d9da4"; g.strokeStyle = ink.color; g.lineWidth = 5;
  g.beginPath(); g.moveTo(-14, -12); g.quadraticCurveTo(7, -18, 23, -8);
  g.bezierCurveTo(23, 10, 18, 32, 26, 54); g.quadraticCurveTo(5, 47, -18, 55);
  g.bezierCurveTo(-23, 36, -17, 11, -14, -12); g.closePath(); g.fill(); g.stroke();
  g.strokeStyle = "#ead8b6"; g.lineWidth = 3;
  for (const y of [42, 47]) { g.beginPath(); g.moveTo(-16, y); g.quadraticCurveTo(2, y - 5, 22, y - 1); g.stroke(); }
});

type XYZ = [number, number, number];
const box = new T.BoxGeometry(1, 1, 1), sphere = new T.SphereGeometry(1, 18, 12);
const V = (x: number, y: number, z: number) => new T.Vector3(x, y, z);
const mat = (color: string, blotch = .035) => makeToonMaterial({ color, blotch });
const ease = T.MathUtils.smootherstep;
const mix = T.MathUtils.lerp;
const within = (t: number, a: number, b: number) => t >= a && t < b;
const stage = (id: string): StageSetHandle => ({ id, group: new T.Group(), practicals: [], sockets: {} });
function group(parent: T.Group, name: string, x = 0, y = 0, z = 0) {
  const g = new T.Group(); g.name = name; g.position.set(x, y, z); parent.add(g); return g;
}
function socket(set: StageSetHandle, name: string, parent: T.Group, x: number, y: number, z: number) {
  const s = new T.Object3D(); s.name = name; s.position.set(x, y, z); parent.add(s); set.sockets[name] = s; return s;
}
function mesh(parent: T.Group, geo: T.BufferGeometry, m: T.Material, x: number, y: number, z: number) {
  const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; parent.add(o); return o;
}
function block(p: T.Group, m: T.Material, w: number, h: number, d: number, x: number, y: number, z: number) {
  const o = mesh(p, box, m, x, y, z); o.scale.set(w, h, d); return o;
}
function oval(p: T.Group, m: T.Material, x: number, y: number, z: number, w: number, h = w, d = w) {
  const o = mesh(p, sphere, m, x, y, z); o.scale.set(w, h, d); return o;
}
function tube(p: T.Group, m: T.Material, r: number, points: XYZ[]) {
  const curve = new T.CatmullRomCurve3(points.map(([x, y, z]) => V(x, y, z)));
  return mesh(p, new T.TubeGeometry(curve, 20, r, 10, false), m, 0, 0, 0);
}
function pottery(p: T.Group, m: T.Material, profile: [number, number][], x: number, y: number, z: number) {
  return mesh(p, new T.LatheGeometry(profile.map(([r, h]) => new T.Vector2(r, h)), 32), m, x, y, z);
}
function softFx(o: T.Mesh) {
  o.castShadow = o.receiveShadow = false; o.layers.set(NOINK); o.visible = false; return o;
}
const eventTimes = (type: string) => EVENTS.filter(e => e.type === type).map(e => e.sec);
const hit = (times: number[], t: number, len: number) => times.reduce((a, s) => within(t, s, s + len) ? Math.max(a, 1 - (t - s) / len) : a, 0);

export function buildSets(): StageSetHandle[] {
  const street = stage("street"), kitchen = stage("kitchen"), macro = stage("macro");
  const road = new Batch();
  const cream = mat("#ead8b6"), teal = mat("#548b81"), trim = mat("#774e3d"), terra = mat("#b27155");
  const dark = mat("#3e3d44"), grit = mat("#8e735f", .07), green = mat("#76945f");
  const steel = mat("#889fa4", .012), gleam = mat("#c8ddd7", .012), white = mat("#f5e8cf", .014);
  const skin = mat("#c98b65", .018), nail = mat("#eab08d", .012), clothMat = mat("#6d9da4");
  const crust = mat("#bd7743", .07), crumb = mat("#e5b171", .055), flake = mat("#f1c38d");
  const ballMat = mat("#c77448", .06), rubber = mat("#59392e"), wood = makeToonMaterial({ map: texWoodPlanks("#a36f47", 2, 2, 36), blotch: .04 });
  const dust = new T.MeshBasicMaterial({ color: "#bf9f82", transparent: true, opacity: .40, depthWrite: false });
  const water = new T.MeshBasicMaterial({ color: "#84cfda", transparent: true, opacity: .68, depthWrite: false });
  const shine = new T.MeshBasicMaterial({ color: "#e9f7ef", transparent: true, opacity: .71, depthWrite: false });
  const ringGeo = new T.RingGeometry(.86, 1, 28).rotateX(-Math.PI / 2);
  const ballRadius = .132;

  function basketball(parent: T.Group) {
    const g = group(parent, "basketball");
    oval(g, ballMat, 0, 0, 0, ballRadius);
    const seam = new T.TorusGeometry(ballRadius, .0031, 6, 48);
    mesh(g, seam, rubber, 0, 0, 0).rotation.y = Math.PI / 2;
    mesh(g, seam, rubber, 0, 0, 0).rotation.x = Math.PI / 2;
    for (const side of [-1, 1]) {
      const points: XYZ[] = Array.from({ length: 17 }, (_, i) => {
        const a = i * Math.PI / 8, y = .055 * side + .023 * Math.cos(a * 2), r = Math.sqrt(ballRadius ** 2 - y ** 2);
        return [r * Math.cos(a), y, r * Math.sin(a)];
      });
      tube(g, rubber, .0028, points);
    }
    const dirt = group(g, "alley-grit-on-ball");
    for (let i = 0; i < 25; i++) {
      const d = V(Math.cos(i * 2.4) * .70, .16 + .038 * i, .53 + .26 * Math.sin(i * 2.4)).normalize();
      const m = oval(dirt, i % 3 ? grit : dark, d.x * ballRadius, d.y * ballRadius, d.z * ballRadius, .004 + (i % 4) * .0016, .004, .0018);
      m.quaternion.setFromUnitVectors(V(0, 0, 1), d);
    }
    return { g, dirt };
  }

  function bun(p: T.Group, x: number, y: number, z: number, yaw: number) {
    const g = group(p, "pandesal", x, y, z); g.rotation.y = yaw;
    oval(g, crust, 0, .027, 0, .097, .046, .061);
    oval(g, crumb, .001, .048, .001, .092, .034, .057);
    for (let i = 0; i < 26; i++) {
      const a = 2.39996 * i, r = .88 * Math.sqrt((i + .5) / 26);
      oval(g, i % 4 ? flake : crust, Math.cos(a) * .083 * r, .049 + .033 * Math.sqrt(1 - r * r), Math.sin(a) * .053 * r, .003 + .001 * (i % 3), .0018, .0025);
    }
    return g;
  }

  // Open play lane, with the recessed drain on the right rather than across the actor path.
  const asphalt = makeToonMaterial({ map: texPlaster("#969091", 5, 5, 36), blotch: .065 });
  const concrete = mat("#b3a393", .055), channel = mat("#526563");
  road.box(asphalt, 9.02, .20, 16, -3.49, -.10, -3);
  road.box(asphalt, 8, .20, 16, 5.34, -.10, -3);
  road.box(concrete, .035, .11, 16, 1.02, -.027, -3);
  road.box(concrete, .045, .11, 16, 1.34, -.018, -3);
  road.box(dark, .31, .076, 16, 1.18, -.087, -3);
  road.box(channel, .244, .012, 16, 1.18, -.046, -3);
  road.box(concrete, 24, .13, .76, 0, .014, -3.58);
  road.box(cream, 24, .045, .11, 0, .070, -3.18);
  for (const z of [-3.01, 1.07, 3.37]) {
    road.box(dark, .32, .03, .24, 1.18, -.008, z);
    for (let i = 0; i < 6; i++) road.box(steel, .28, .012, .017, 1.18, .01, z - .09 + i * .036);
  }
  for (let i = 0; i < 38; i++) {
    const x = -.76 + (i * 47 % 97) * .019, z = -.56 + (i * 21 % 43) * .041;
    road.sph(i % 4 === 0 ? concrete : grit, .009 + (i % 5) * .003, x, .003, z, 1.55, .32, .84, 6);
  }
  for (let i = 0; i < 14; i++) {
    const z = -.88 + i * .107, x = 1.17 + .067 * Math.sin(i * 4);
    road.sph(i % 2 ? grit : green, .015, x, -.036, z, 1, .22, 1.85, 7);
  }
  for (let i = 0; i < 5; i++) {
    const x = (i - 2) * 3.35, z = -5.36 - (i % 2) * .28;
    addHeritageHouse(road, street.group, { x, z, width: 3.05, depth: 3.05, groundH: 1.82, upperH: 1.18, wallColor: ["#d09a85", "#8dad9c", "#dcbe82", "#b6a5a7", "#9eafc0"][i], roofColor: i % 2 ? "#846367" : "#a4715a" });
    for (const dx of [-1.13, 1.16]) {
      road.box(teal, .065, .68, .10, x + dx, .41, z + 1.93);
      for (const y of [.33, .59]) road.box(teal, .76, .045, .055, x + dx * .72, y, z + 1.93);
    }
  }
  addStylizedTree(road, street.group, -3.8, -3.85, .84);
  addStylizedTree(road, street.group, 3.92, -3.81, .91);
  for (const x of [-2.19, 2.58, 5.47]) {
    road.cyl(terra, .22, .145, .29, x, .224, -3.36, 16);
    for (let i = 0; i < 7; i++) road.sph(i % 2 ? green : teal, .124, x + Math.sin(i * 2.4) * .15, .42 + (i % 3) * .093, -3.36 + Math.cos(i * 2.4) * .12, .57, 1.29, .55, 10);
  }
  road.flush(street.group);
  const ball = basketball(street.group);
  socket(street, "ball", ball.g, 0, 0, 0);
  socket(street, "gutter", street.group, 1.18, .03, -.35);
  const dustPuffs = Array.from({ length: 9 }, () => softFx(oval(street.group, dust, 0, 0, 0, .04)));
  const gutterRipple = softFx(mesh(street.group, ringGeo, water, 1.18, -.034, -.35));
  const bounceEvents = eventTimes("bounce"), splashEvents = eventTimes("splash");
  street.onTick = t => {
    const pickup = ease(t, CUE.scoop + .20, CUE.scoop + 1.08);
    const approach = ease(t, CUE.ball, CUE.gutter + .57);
    const gutterDrop = ease(t, CUE.gutter + .08, CUE.gutter + .57);
    const x = mix(-.91, 1.18, approach), z = mix(.67, -.35, approach);
    const b = bounceEvents.reduce((h, s) => t < CUE.gutter && within(t, s - .27, s + .31) ? Math.max(h, .26 * Math.sin(Math.PI * (t < s ? (s - t) / .27 : (t - s) / .31))) : h, 0);
    ball.g.position.set(x - .32 * pickup, ballRadius - .041 * gutterDrop + b + .67 * pickup, z + .53 * pickup);
    ball.g.rotation.set((z - .67) / ballRadius, .17 + pickup * .8, -(x + .91) / ballRadius - pickup * .57);
    ball.dirt.scale.setScalar(ease(t, CUE.ball + .15, CUE.ball + .75));
    ball.g.visible = t < CUE.save;
    for (const [i, puff] of dustPuffs.entries()) {
      const u = (t - CUE.ball - i * .046) / .63;
      puff.visible = within(u, 0, 1);
      if (puff.visible) {
        puff.position.set(x - .09 - u * (.24 + i * .009), .036 + u * .105, z + Math.sin(i * 3) * (.05 + u * .10));
        puff.scale.setScalar(.036 * Math.sin(u * Math.PI));
      }
    }
    const contact = Math.max(hit(splashEvents, t, .46), hit([CUE.gutter + .45, CUE.scoop + .24], t, .52));
    gutterRipple.visible = contact > 0; gutterRipple.scale.set(.039 + .092 * (1 - contact), 1, .071 + .21 * (1 - contact));
  };

  const { batch: k } = buildInteriorRoom(kitchen.group, kitchen.practicals, {
    width: 8.8, depth: 7.4, height: 3.6, wallColor: "#e4cba6", dadoColor: "#8daa91", pendantLampPos: [-1.32, 3.16, -1.91], pendantIntensity: 1.35,
  });
  const tile = mat("#8bab9d"), cabinet = mat("#6c8d78"), grout = mat("#d5d8b4"), stone = mat("#ccb692", .068);
  const tableX = -1.05, tableZ = -1.35, sinkX = .95, drainZ = -1.48, outletZ = -1.38;
  k.box(wood, 1.33, .077, .79, tableX, .6815, tableZ);
  for (const x of [-1.60, -.50]) {
    for (const z of [-1.67, -1.03]) k.box(trim, .076, .653, .076, x, .3265, z);
    k.box(trim, .06, .116, .67, x, .592, tableZ);
  }
  for (const z of [-1.67, -1.03]) k.box(trim, 1.13, .112, .051, tableX, .59, z);
  k.box(cabinet, 1.51, .75, .79, 1.00, .375, -1.59);
  const front = -1.146;
  for (const x of [.64, 1.34]) {
    k.box(teal, .625, .57, .047, x, .38, front);
    k.box(cabinet, .49, .43, .022, x, .36, front + .031);
    k.box(steel, .102, .024, .043, x, .58, front + .039);
  }
  // Countertop is four pieces around a real hole. Basin floor is below, not a decal.
  for (const [x, w] of [[.40, .35], [1.48, .40]]) k.box(stone, w, .072, .94, x, .882, -1.62);
  k.box(stone, .74, .072, .23, sinkX, .882, -1.971);
  k.box(stone, .74, .072, .16, sinkX, .882, -1.23);
  for (const x of [.589, 1.311]) k.box(gleam, .032, .024, .645, x, .925, -1.542);
  for (const z of [-1.862, -1.224]) k.box(gleam, .74, .024, .032, sinkX, .925, z);
  k.box(steel, .71, .022, .61, sinkX, .743, -1.544);
  for (const x of [.615, 1.285]) k.box(steel, .033, .174, .62, x, .831, -1.543);
  for (const z of [-1.836, -1.247]) k.box(steel, .70, .174, .035, sinkX, .831, z);
  k.cyl(dark, .053, .053, .009, sinkX, .758, drainZ, 22);
  for (let i = 0; i < 5; i++) k.box(gleam, .057, .005, .004, sinkX, .764, drainZ + (i - 2) * .014);
  k.cyl(steel, .066, .071, .038, sinkX, .931, -1.94, 20);
  k.box(grout, 1.53, .56, .048, 1.00, 1.179, -2.058);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 11; i++)
    k.box((i * 3 + row) % 7 === 0 ? cream : tile, .133, .132, .026, .305 + i * .139, .972 + row * .139, -2.026);
  k.box(wood, 1.34, .064, .28, 1.00, 1.61, -1.96);
  for (const x of [.48, 1.5]) k.box(trim, .042, .15, .21, x, 1.52, -1.976);
  for (let i = 0; i < 4; i++) k.cyl(i % 3 === 0 ? teal : cream, .148 - i * .009, .133 - i * .008, .025, .62, 1.653 + i * .022, -1.932, 24);
  for (const x of [1.12, 1.42]) { k.cyl(terra, .091, .077, .20, x, 1.735, -1.952, 18); k.cyl(cream, .097, .097, .027, x, 1.84, -1.952, 18); }
  // Daylight window and a clear aisle in front of both work surfaces.
  k.box(trim, 1.31, .94, .105, -1.18, 1.91, -2.68);
  k.box(new T.MeshBasicMaterial({ color: "#a9cad1" }), 1.19, .82, .032, -1.18, 1.91, -2.612);
  for (const x of [-1.57, -1.18, -.79]) k.box(wood, .040, .84, .046, x, 1.91, -2.586);
  k.box(wood, 1.23, .042, .046, -1.18, 1.91, -2.586);
  k.box(wood, 1.38, .06, .22, -1.18, 1.46, -2.59);
  k.box(terra, 1.24, .015, .52, .95, .013, -.73);
  for (let i = 0; i < 10; i++) k.box(cream, 1.15, .003, .010, .95, .022, -.946 + i * .047);
  k.flush(kitchen.group);

  tube(kitchen.group, steel, .024, [[sinkX, .93, -1.94], [sinkX, 1.21, -1.94], [sinkX, 1.33, -1.83], [sinkX, 1.33, -1.53], [sinkX, 1.28, outletZ], [sinkX, 1.213, outletZ]]);
  mesh(kitchen.group, new T.CylinderGeometry(.03, .031, .031, 20), gleam, sinkX, 1.2155, outletZ);
  mesh(kitchen.group, new T.CylinderGeometry(.022, .022, .005, 16), dark, sinkX, 1.2, outletZ);
  const lever = group(kitchen.group, "faucet-lever", 1.102, .961, -1.919);
  mesh(lever, new T.CylinderGeometry(.037, .039, .07, 16), steel, 0, 0, 0);
  block(lever, gleam, .137, .021, .034, .052, .035, 0);
  socket(kitchen, "faucet", lever, .102, .049, 0);
  socket(kitchen, "drain", kitchen.group, sinkX, .76, drainZ);
  socket(kitchen, "spout", kitchen.group, sinkX, 1.20, outletZ);
  socket(kitchen, "sink", kitchen.group, sinkX, .98, -1.30);
  socket(kitchen, "table", kitchen.group, tableX, .72, tableZ);
  const plate = pottery(kitchen.group, white, [[0, 0], [.15, 0], [.208, .014], [.232, .039], [.227, .050], [.197, .030], [.145, .019], [0, .019]], tableX, .72, tableZ);
  const buns = [[-.096, -.055, .23], [.087, -.027, -.42], [-.017, .084, .18], [.019, -.132, -.08]];
  for (const [x, z, yaw] of buns) bun(kitchen.group, tableX + x, .751, tableZ + z, yaw);
  socket(kitchen, "bread", kitchen.group, tableX - .017, .83, tableZ + .084);
  const saucer = group(kitchen.group, "glazed-bowl", -1.48, .722, -1.49);
  pottery(saucer, teal, [[0, 0], [.066, 0], [.12, .018], [.146, .050], [.151, .083], [.145, .092], [.132, .079], [.123, .048], [.087, .023], [0, .023]], 0, 0, 0);
  pottery(saucer, cream, [[.145, .087], [.152, .087], [.148, .094], [.141, .093]], 0, 0, 0);
  socket(kitchen, "bowl", saucer, 0, .082, .071);

  const soap = group(kitchen.group, "soap-dispenser", 1.46, .919, -1.64);
  oval(soap, teal, 0, .078, 0, .069, .082, .056);
  block(soap, cream, .100, .065, .009, 0, .075, .043);
  mesh(soap, new T.CylinderGeometry(.035, .036, .029, 16), gleam, 0, .154, 0);
  const pump = group(soap, "soap-pump", 0, .178, 0);
  mesh(pump, new T.CylinderGeometry(.014, .014, .04, 12), white, 0, .012, 0);
  block(pump, white, .087, .021, .037, -.027, .032, 0);
  socket(kitchen, "soap", pump, -.024, .044, 0);
  const towel = group(kitchen.group, "towel", 1.72, .72, -1.17);
  block(kitchen.group, gleam, .36, .022, .026, 1.66, .728, -1.194);
  // The same hanging cloth becomes the dry insert. Folds are geometry, not overlaid lines.
  const folds = new T.PlaneGeometry(.247, .30, 24, 12);
  const pos = folds.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i);
    pos.setXYZ(i, x * (1 - .13 * y), y - .136, .014 * Math.cos(x * 94) * (.7 - y) + .028 * (y + .08) ** 2);
  }
  folds.computeVertexNormals(); clothMat.side = T.DoubleSide;
  mesh(towel, folds, clothMat, 0, 0, 0);
  for (const y of [-.237, -.249]) tube(towel, cream, .0031, Array.from({ length: 21 }, (_, i) => {
    const x = -.122 + i * .0122, py = y + .136;
    return [x * (1 - .13 * py), y, .004 + .014 * Math.cos(x * 94) * (.7 - py) + .028 * (py + .08) ** 2];
  }));
  socket(kitchen, "towel", towel, 0, -.05, .02);

  // Cutaway timer cue. The needle sweeps four five-second ticks during the compressed scrub.
  const timer = group(kitchen.group, "scrub-timer", .65, 1.247, -1.54);
  const timerCase = new T.CylinderGeometry(.078, .078, .025, 24).rotateX(Math.PI / 2);
  const timerFace = new T.CylinderGeometry(.061, .061, .011, 24).rotateX(Math.PI / 2);
  mesh(timer, timerCase, teal, 0, 0, 0); mesh(timer, timerFace, cream, 0, 0, .013);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    block(timer, dark, .0035, i % 3 === 0 ? .012 : .007, .003, Math.sin(a) * .051, Math.cos(a) * .051, .020).rotation.z = -a;
  }
  const timerNeedle = group(timer, "timer-hand", 0, 0, .023);
  block(timerNeedle, terra, .007, .049, .003, 0, .021, 0);
  oval(timerNeedle, dark, 0, 0, 0, .006, .006, .003);
  timer.visible = false;

  // Palm, four independently articulated fingers and one opposed thumb per hand.
  // Local +Y is the back of the hand; the fingers point toward -Z.
  const wash = group(kitchen.group, "wash-technique-insert", sinkX, 1.005, -1.288);
  const foamMat = mat("#f8edda", .009);
  function hand(parent: T.Group, side: number) {
    const g = group(parent, side < 0 ? "left-hand" : "right-hand");
    g.scale.x = side;
    oval(g, skin, 0, 0, 0, .058, .027, .065);
    oval(g, skin, -.007, -.002, .058, .044, .023, .044);
    oval(g, skin, -.009, -.015, .134, .043, .028, .095);
    oval(g, teal, -.009, -.020, .220, .050, .036, .050);
    const digits = [
      [-.044, -.026, .058, .014, -.19], [-.024, -.054, .090, .015, -.05],
      [.003, -.059, .106, .016, .015], [.031, -.048, .093, .015, .11], [.045, .018, .063, .019, .78],
    ].map(([x, z, len, r, splay], i) => {
      const base = group(g, i === 4 ? "thumb" : `finger-${i + 1}`, x, -.002, z);
      const mid = group(base, "bending-joint", 0, 0, -len * .43);
      const tip = group(mid, "fingertip", 0, 0, -len * .28);
      oval(base, skin, 0, 0, -len * .19, r, r * .85, len * .34);
      oval(mid, skin, 0, 0, -len * .126, r * .91, r * .79, len * .24);
      oval(tip, skin, 0, 0, -len * .09, r * .83, r * .73, len * .22);
      oval(tip, nail, 0, r * .65, -len * .129, r * .59, .0026, len * .117);
      return { base, mid, tip, splay };
    });
    const suds = group(g, "suds");
    for (let i = 0; i < 18; i++) {
      const x = .041 * Math.sin(i * 2.4), z = .046 * Math.cos(i * 3.2) - .007;
      const sideY = i < 11 ? 1 : -1;
      oval(suds, foamMat, x, sideY * (.014 + .010 * (1 - Math.abs(x) / .041)), z, .011 + .002 * (i % 4), .007, .014);
    }
    for (const { mid } of digits) oval(suds, foamMat, mid.parent!.position.x, .014, mid.parent!.position.z - .029, .010, .006, .013);
    return { g, digits, suds };
  }
  const hands = [-1, 1].map(side => hand(wash, side));
  const sharing = group(kitchen.group, "hands-around-the-shared-plate", tableX, .845, tableZ);
  const reaching = [-1, 1].map(side => hand(sharing, side));
  const stream = group(kitchen.group, "running-water", sinkX, 1.20, outletZ);
  const jet = softFx(mesh(stream, new T.CylinderGeometry(.011, .016, 1, 12), water, 0, 0, 0));
  const threads = Array.from({ length: 5 }, () => softFx(oval(stream, shine, 0, 0, 0, .01)));
  const beads = Array.from({ length: 18 }, () => softFx(oval(stream, water, 0, 0, 0, .01)));
  const sinkRipple = softFx(mesh(kitchen.group, ringGeo, water, sinkX, .770, outletZ - .026));
  const tapSounds = eventTimes("faucet"), clothSounds = eventTimes("cloth"), dropSounds = eventTimes("drop");
  const flows = EVENTS.filter(e => e.type === "water" && e.dur !== undefined);
  const soapSlide = eventTimes("slide").find(s => within(s, CUE.soap, CUE.scrub)) ?? CUE.soap;
  const dishSounds = eventTimes("dish"), scrubSounds = eventTimes("scrub");
  kitchen.onTick = t => {
    const demo = within(t, CUE.wet, CUE.comfort);
    const washing = within(t, CUE.wet, CUE.dry);
    const drying = demo && !washing;
    const wet = within(t, CUE.wet, CUE.soap), rinse = within(t, CUE.rinse, CUE.dry);
    const lather = within(t, CUE.soap, CUE.rinse);
    const backs = within(t, CUE.backs, CUE.fingers), fingers = within(t, CUE.fingers, CUE.nails), nails = within(t, CUE.nails, CUE.rinse);
    const cold = within(t, CUE.cold, CUE.shake);
    // The first cold-water insert uses one hand; the technique uses two. No flow during dry lather.
    const flow = flows.find(e => within(t, e.sec, e.sec + e.dur!));
    const running = !!flow || within(t, CUE.comfort + .16, Math.min(CUE.consult, CUE.comfort + 1.10));
    const at = hit(tapSounds, t, .35), waterBeat = flow ? 1 - ease(t, flow.sec, flow.sec + .55) : 0;
    lever.rotation.y = (running ? .74 : 0) + at * .19;
    const contactY = wet || rinse || cold ? 1.008 : .775, len = 1.20 - contactY;
    jet.visible = running; jet.position.y = -len * .5; jet.scale.y = len;
    for (const [i, streak] of threads.entries()) {
      const u = (t * 5.6 + i / threads.length) % 1;
      streak.visible = running; streak.position.set(.005 * Math.sin(i * 2.4), -len * u, .008 * Math.cos(i * 2.4));
      streak.scale.set(.0028, .014 + .018 * waterBeat, .0028);
    }
    const spl = hit(splashEvents, t, .41), shakeDrop = within(t, CUE.shake, CUE.myth) ? hit(dropSounds, t, .31) : 0;
    for (const [i, bead] of beads.entries()) {
      const u = (t * (2.72 + i % 3 * .18) + i / beads.length) % 1, a = i * 2.39996;
      const r = (.026 + u * (.088 + .044 * spl)) * (i % 2 ? 1 : .68);
      bead.visible = running || (shakeDrop > 0 && i < 5);
      if (shakeDrop > 0) {
        const d = 1 - shakeDrop;
        bead.position.set(.04 + d * .18 * Math.cos(a), -.12 + d * .085 * Math.sin(a) - .27 * d * d, .63 + d * .16);
      } else {
        const runoff = (wet || rinse || cold) && i % 3 === 0;
        bead.position.set(Math.cos(a) * r, -len + Math.sin(Math.PI * u) * (.026 + .041 * spl) - (runoff ? .239 : .052) * u ** 2,
          Math.sin(a) * r + (runoff ? -.10 : .029) * u);
      }
      bead.scale.set(.005, .006 + .006 * (1 - u), .005);
    }
    const r = (t * 2.3) % 1;
    sinkRipple.visible = running; sinkRipple.scale.set(.024 + .086 * r, 1, .024 + .102 * r);
    const reachSoap = ease(t, CUE.soap, soapSlide) - ease(t, soapSlide + .35, CUE.scrub);
    const press = ease(t, soapSlide - .07, soapSlide + .09) - ease(t, soapSlide + .12, soapSlide + .34);
    pump.position.y = .178 - press * .024;
    timer.visible = within(t, CUE.scrub, CUE.rinse);
    timer.scale.setScalar(.78 + .22 * ease(t, CUE.scrub, CUE.scrub + .25));
    timerNeedle.rotation.z = -Math.PI * 2 / 3 * ease(t, CUE.scrub, CUE.rinse);
    const dish = hit(dishSounds, t, .44);
    plate.rotation.y = dish * .043;
    saucer.position.x = -1.48 - .025 * dish;
    saucer.rotation.z = .034 * dish * Math.sin(t * 43);
    sharing.visible = within(t, CUE.share, CUE.wet);
    if (sharing.visible) for (const [i, h] of reaching.entries()) {
      const side = 2 * i - 1, start = CUE.share + (i ? 2.26 : .33);
      const reach = ease(t, start, start + .52) - ease(t, start + .72, start + 1.29);
      h.g.visible = within(t, start, start + 1.29);
      h.g.position.set(side * (.53 - .27 * reach), .07 - .015 * reach, .23 - .10 * reach);
      h.g.rotation.set(-.11, side * .64, side * .13);
      h.suds.visible = false;
      for (const d of h.digits) d.base.rotation.y = d.splay;
    }
    const cloth = hit(clothSounds, t, .49), wipe = drying ? Math.sin((t - CUE.dry) * 7.5) : 0;
    towel.visible = !within(t, 24.03, CUE.belief);
    towel.position.set(drying ? .95 + .038 * wipe : 1.72, drying ? 1.013 : .72, drying ? -1.19 : -1.17);
    towel.rotation.set(drying ? -.99 + .13 * wipe : .08 * cloth, drying ? -.26 : .08, drying ? .14 * wipe : .08 * cloth);
    wash.visible = demo || cold;
    const palms = within(t, CUE.scrub, CUE.backs);
    const rub = Math.sin((t - (backs ? CUE.backs : fingers ? CUE.fingers : nails ? CUE.nails : CUE.scrub)) * (nails ? 9.8 : 7.7));
    const scrub = hit(scrubSounds, t, .37);
    const pumpReach = reachSoap * .37;
    const bubbles = lather ? ease(t, CUE.soap + .18, CUE.soap + .78) : rinse ? 1 - ease(t, CUE.rinse, CUE.rinse + Math.min(.91, (CUE.dry - CUE.rinse) * .70)) : 0;
    for (const [i, h] of hands.entries()) {
      const s = i * 2 - 1;
      h.g.visible = !cold || i === 1;
      h.g.position.set(s * (wet || rinse ? .052 : fingers ? .048 : nails ? .044 : drying ? .092 : cold ? .018 : .044) + pumpReach,
        (wet || rinse ? s * .015 : backs ? s * .051 : fingers ? s * .029 : nails ? s * .038 : palms ? s * .028 : -.016) + (i ? .126 : .029) * reachSoap,
        (backs ? s * .046 : fingers ? s * .023 : nails ? s * .053 : s * .016) - (i ? .177 : .125) * reachSoap + (lather ? .030 * rub * s * (1 + .23 * scrub) : .015 * (drying ? wipe : Math.sin(t * 5 + i))));
      h.g.rotation.set(nails ? (i ? -.37 : .24) : drying ? -.31 : -.10 + .12 * Math.sin(t * 5 + i),
        nails ? s * .91 : fingers ? s * (1.03 + .09 * rub) : backs ? s * .34 : palms ? s * .26 : s * .39,
        backs ? (i ? Math.PI * .91 : -.16) : fingers ? (i ? 2.60 : -.28) : nails ? (i ? .43 : 2.43) : palms ? (i ? 2.71 : -.22) : s * .29);
      for (const [j, d] of h.digits.entries()) {
        d.base.rotation.y = d.splay * (fingers ? 1.95 : drying ? .68 : 1.12);
        d.base.rotation.x = -.10 - (nails && i === 1 ? .57 + .08 * rub : palms ? .13 : .045 * Math.sin(t * 6 + j));
        d.mid.rotation.x = nails && i === 1 ? -.94 : fingers ? -.13 : -.19;
        d.tip.rotation.x = nails && i === 1 ? -.49 : -.09;
      }
      h.suds.visible = bubbles > .02; h.suds.scale.setScalar(.70 + .30 * bubbles);
      for (let j = 0; j < h.suds.children.length; j++) h.suds.children[j].visible = j / h.suds.children.length < bubbles;
    }
  };

  // Standalone illustration on a neutral tabletop; dots mark contact and never swarm.
  const m = new Batch(), muted = mat("#c6d2c7", .027), backdrop = mat("#9dbac0", .018);
  m.box(muted, 6.5, .15, 4.8, 0, .667, -.85);
  m.box(backdrop, 8, 5, .13, 0, 2.1, -2.70);
  m.flush(macro.group);
  const modelBall = basketball(macro.group);
  modelBall.g.position.set(-.29, .897, -.28); modelBall.g.scale.setScalar(1.17); modelBall.g.rotation.set(.51, -.37, -.49);
  const modelPlate = pottery(macro.group, white, [[0, 0], [.112, 0], [.162, .019], [.177, .035], [.17, .042], [.145, .026], [.11, .018], [0, .018]], .245, .744, -.26);
  const modelBun = bun(macro.group, .225, .773, -.21, .32); modelBun.scale.setScalar(1.19);
  const shareBun = bun(macro.group, .31, .767, -.335, -.26);
  // A cropped fingertip is enough for this contact diagram; the full hands belong at the sink.
  const pointer = group(macro.group, "contact-diagram-fingertip");
  oval(pointer, skin, 0, 0, .075, .042, .031, .132);
  oval(pointer, nail, 0, .027, -.021, .028, .007, .039);
  const neutral = [mat("#425769", .01), mat("#785786", .01), mat("#5f7571", .01)];
  const specks = Array.from({ length: 15 }, (_, i) => oval(macro.group, neutral[i % 3], 0, 0, 0, .010, .0055, .007));
  socket(macro, "transfer", macro.group, .0, .88, -.20);
  const slideEvents = eventTimes("slide"), popEvents = eventTimes("popBadge");
  macro.onTick = t => {
    const p = ease(t, CUE.transfer + .45, Math.min(CUE.share, CUE.transfer + 2.72));
    const touch = ease(t, CUE.germs, CUE.germs + .73);
    const release = ease(t, CUE.share + .10, CUE.share + .65);
    const landed = ease(p, .72, .99);
    pointer.position.set(mix(-.197, .218, p), .907 + .064 * Math.sin(p * Math.PI) + .10 * (1 - touch) + .09 * release - .009 * landed, -.14 + .054 * release);
    pointer.rotation.set(-.12 + .30 * p, -.12, -.13 + .20 * p);
    const slide = .033 * ease(t, CUE.share, CUE.share + .65) + .006 * hit(slideEvents, t, .4);
    modelPlate.position.x = .245 + slide; modelBun.position.x = .225 + slide; shareBun.position.x = .31 + slide;
    for (const [i, speck] of specks.entries()) {
      const a = i * 2.39996, r = .012 + (i % 4) * .008;
      const ox = Math.cos(a) * r, oz = Math.sin(a) * r;
      const carry = i < 8 ? ease(p, .03 + i * .025, .19 + i * .028) : 0;
      const deposit = i < 6 ? ease(p, .76 + i * .02, .93 + i * .011) : 0;
      speck.visible = t >= CUE.germs + i * .025;
      const ballContact = V(.094 + ox, .069 + oz * .62, .112 + oz).setLength(.157);
      speck.position.set(mix(mix(-.29 + ballContact.x, pointer.position.x + ox, carry), .218 + slide + ox * 1.06, deposit),
        mix(mix(.897 + ballContact.y, pointer.position.y + .030, carry), .865 - Math.abs(ox) * .20, deposit),
        mix(mix(-.28 + ballContact.z, pointer.position.z - .025 + oz, carry), -.21 + oz * 1.14, deposit));
      const emphasis = 1 + .24 * hit(popEvents, t, .22);
      speck.scale.set(.014 * emphasis, .0075 * emphasis, .009 * emphasis);
      speck.rotation.y = a;
    }
  };
  return [street, kitchen, macro];
}
