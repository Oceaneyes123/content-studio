import * as T from 'three';
import { Batch, buildInteriorRoom, makeToonMaterial, NOINK, registerProp2D, type StageSetHandle } from '../../engine';
import { CUE, SHOTS } from './PLAN';

registerProp2D('paso-phone', ({ g, ink }) => {
  g.rotate(-.24);
  g.fillStyle = '#655381'; g.strokeStyle = ink.color; g.lineWidth = 4;
  g.beginPath(); g.roundRect(-13, -43, 27, 51, 5); g.fill(); g.stroke();
  g.fillStyle = '#a7ebde'; g.beginPath(); g.roundRect(-9, -37, 19, 35, 2); g.fill();
  g.fillStyle = '#f1d4a5'; g.fillRect(-4, 1, 8, 2);
});

type XYZ = [number, number, number];
const box = new T.BoxGeometry(), ball = new T.SphereGeometry(1, 20, 14);
const v = (...xyz: XYZ) => new T.Vector3(...xyz);
const mat = (color: string) => makeToonMaterial({ color, blotch: .025 });
const ease = T.MathUtils.smootherstep, mix = T.MathUtils.lerp;
const during = (t: number, a: number, b: number) => t >= a && t < b;
const pulse = (t: number, a: number, b: number, c: number, d: number) => ease(t, a, b) - ease(t, c, d);
const stage = (id: string): StageSetHandle => ({ id, group: new T.Group(), practicals: [], sockets: {} });
const shotStart = (name: string) => SHOTS.find(s => s.name === name)!.startSec;

function put(p: T.Group, name: string, x = 0, y = 0, z = 0) {
  const g = new T.Group(); g.name = name; g.position.set(x, y, z); p.add(g); return g;
}
function mesh(p: T.Group, geo: T.BufferGeometry, m: T.Material, x = 0, y = 0, z = 0) {
  const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.castShadow = o.receiveShadow = true; p.add(o); return o;
}
function block(p: T.Group, m: T.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const o = mesh(p, box, m, x, y, z); o.scale.set(w, h, d); return o;
}
function oval(p: T.Group, m: T.Material, x: number, y: number, z: number, w: number, h = w, d = w) {
  const o = mesh(p, ball, m, x, y, z); o.scale.set(w, h, d); return o;
}
function cyl(p: T.Group, m: T.Material, top: number, bottom: number, h: number, x = 0, y = 0, z = 0) {
  return mesh(p, new T.CylinderGeometry(top, bottom, h, 32), m, x, y, z);
}
function profile(p: T.Group, m: T.Material, points: [number, number][], x: number, y: number, z: number) {
  return mesh(p, new T.LatheGeometry(points.map(([r, h]) => new T.Vector2(r, h)), 40), m, x, y, z);
}
function pipe(p: T.Group, m: T.Material, r: number, ...points: XYZ[]) {
  return mesh(p, new T.TubeGeometry(new T.CatmullRomCurve3(points.map(a => v(...a))), 28, r, 8), m);
}
function fx(o: T.Mesh) {
  o.castShadow = o.receiveShadow = false; o.layers.set(NOINK); return o;
}

const ivory = mat('#fff0d4'), white = mat('#fffaf0'), ink = mat('#393045'), steel = mat('#819da8');
const silver = mat('#d8eaeb'), teal = mat('#39847f'), mint = mat('#6bd6ab'), aqua = mat('#65cde8');
const blue = mat('#3088bc'), plum = mat('#79508d'), coral = mat('#e47054'), gold = mat('#efb744');
const cookSkin = mat('#d89771'), aideSkin = mat('#a96950'), wood = mat('#ad6a46');

function cabinet(b: Batch, x: number, w: number, z: number, color: T.Material, top = .821) {
  b.box(color, w, top - .031, .58, x, (top + .031) / 2, z);
  b.box(ink, w - .06, .08, .49, x, .04, z);
  for (const s of [-1, 1]) {
    const dx = x + s * w * .25;
    b.box(color, w * .46, .65, .045, dx, .44, z + .301);
    b.box(ivory, .105, .018, .025, dx, .65, z + .335);
  }
}

// Practical hands are cropped inserts, not an independent full actor rig. Wrist at the origin.
function arm(p: T.Group, skin: T.Material, sleeve: T.Material, grip = false) {
  const g = put(p, 'insert-arm');
  oval(g, skin, 0, 0, .139, .049, .036, .188);
  oval(g, sleeve, 0, -.004, .365, .063, .054, .105);
  oval(g, ivory, 0, -.003, .300, .061, .052, .016);
  oval(g, skin, 0, 0, -.046, .050, .030, .069);
  for (let i = 0; i < 4; i++) {
    const x = -.033 + i * .021, z = -.096 - .009 * (i % 3);
    oval(g, skin, x, grip ? -.016 : -.003, z, .012, .015, grip ? .026 : .047).rotation.x = grip ? -.5 : 0;
  }
  oval(g, skin, .048, -.011, -.036, .018, .017, .046).rotation.y = -.49;
  return g;
}

function toothpaste(p: T.Group) {
  const g = put(p, 'capped-toothpaste');
  const body = profile(g, mint, [[.025,.047],[.043,.07],[.046,.126],[.044,.212],[.038,.243]], 0, 0, 0);
  body.scale.z = .64;
  block(g, teal, .084, .015, .039, 0, .246);
  oval(g, ivory, 0, .161, .026, .034, .052, .009).rotation.z = -.26;
  oval(g, teal, 0, .162, .035, .015, .029, .002).rotation.z = -.54;
  cyl(g, white, .032, .033, .05, 0, .026, 0);
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    block(g, silver, .003, .042, .004, .032 * Math.cos(a), .026, .032 * Math.sin(a)).rotation.y = -a;
  }
  return g;
}

function clock(p: T.Group, x: number, y: number, z: number) {
  const g = put(p, 'clock', x, y, z);
  cyl(g, teal, .12, .12, .044).rotation.x = Math.PI / 2;
  cyl(g, ivory, .101, .101, .008, 0, 0, .024).rotation.x = Math.PI / 2;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    block(g, ink, .005, i % 3 === 0 ? .016 : .01, .004, Math.sin(a) * .087, Math.cos(a) * .087, .030).rotation.z = -a;
  }
  const hand = put(g, 'minute-hand', 0, 0, .033);
  block(hand, coral, .008, .077, .005, 0, .032);
  oval(g, ink, 0, 0, .038, .009, .009, .005);
  return { g, hand };
}

function pan(p: T.Group, x: number, y: number, z: number, r: number) {
  const g = put(p, 'frying-pan', x, y, z);
  profile(g, ink, [[0,0],[.72,0],[.91,.075],[1,.29],[.987,.34],[.92,.34],[.86,.21],[.71,.11],[0,.11]], 0, 0, 0);
  cyl(g, gold, .79, .79, .018, 0, .126, 0);
  block(g, steel, .22, .09, .15, 1, .18);
  block(g, wood, .78, .11, .17, 1.47, .21);
  g.scale.setScalar(r); return g;
}

function kitchenSet() {
  const set = stage('kitchen'), g = set.group;
  const { batch: b } = buildInteriorRoom(g, set.practicals, {
    width: 5.8, depth: 5.0, height: 3.35, wallColor: '#f6cc97', dadoColor: '#94ab80',
    pendantLampPos: [-.8, 2.95, -1.62], pendantIntensity: 1.35,
  });
  cabinet(b, -.47, 1.75, -1.03, teal);
  b.box(ivory, 1.84, .077, .69, -.47, .857, -1.04);
  b.box(coral, .63, .052, .52, 0, .916, -.84);
  b.cyl(ink, .23, .23, .038, 0, .956, -.78, 28);
  for (const x of [-.21, .21]) b.cyl(silver, .027, .027, .022, x, .951, -.626, 16);
  for (let row = 0; row < 4; row++) for (let i = 0; i < 9; i++)
    b.box((i + 2 * row) % 5 === 0 ? gold : ivory, .165, .135, .035, -1.39 + i * .172, .96 + row * .143, -1.385);
  b.box(wood, 1.3, .055, .27, -.97, 1.63, -1.57);
  for (let i = 0; i < 4; i++) {
    const x = -1.48 + .22 * i, h = .12 + .033 * (i % 3);
    b.cyl([coral, mint, gold, ivory][i], .075, .067, h, x, 1.66 + h / 2, -1.54, 20);
    b.cyl(wood, .079, .078, .027, x, 1.667 + h, -1.54, 20);
  }
  b.box(ink, 1.03, 2.24, .08, 1.18, 1.12, -2.15);
  b.box(teal, .63, 2.11, .09, 1.57, 1.055, -1.97, -.22);
  for (const x of [.64, 1.73]) b.box(wood, .082, 2.29, .18, x, 1.145, -2.04);
  b.box(wood, 1.18, .095, .18, 1.185, 2.28, -2.04);
  b.box(mint, .55, .007, .68, 1.16, .006, -1.27);
  b.flush(g);

  const skillet = pan(g, 0, .975, -.78, .245);
  skillet.rotation.y = .26;
  for (let i = 0; i < 8; i++) {
    const a = i * 2.39996, r = .063 + (i % 3) * .033;
    oval(g, i % 3 ? ivory : coral, Math.cos(a) * r, 1.011, -.78 + Math.sin(a) * r, .032, .012, .018).rotation.y = a;
  }
  const ladle = put(g, 'ladle');
  oval(ladle, steel, 0, .006, 0, .068, .025, .092);
  oval(ladle, silver, 0, .023, -.004, .058, .009, .082);
  pipe(ladle, steel, .012, [0,.014,.066], [0,.03,.14], [0,.042,.25], [0,.050,.36]);
  block(ladle, wood, .034, .034, .136, 0, .047, .352);
  const holding = arm(ladle, cookSkin, coral, true);
  holding.position.set(0, .059, .432);
  const flecks = Array.from({ length: 8 }, () => fx(oval(g, gold, 0, 0, 0, .01)));
  const bubbles = Array.from({ length: 9 }, (_, i) => oval(g, gold, Math.cos(i * 2.4) * .16, 1.01, -.78 + Math.sin(i * 2.4) * .16, .011));
  const recoil = arm(g, cookSkin, coral); recoil.name = 'oil-reaction-insert';
  set.onTick = t => {
    const loop = shotStart('match-the-opening-pan');
    if (t >= loop) t = Math.max(0, SHOTS.at(-1)!.endSec - 1/30 - t);
    const replay = t >= shotStart('same-ladle-different-response');
    const jump = replay ? CUE.repeat : CUE.oil;
    const u = (t - jump) / .49;
    const land = !replay ? ease(t, 10.57, 10.80) : 0;
    const stir = (replay ? ease(t, 106.33, 106.75) : ease(t, .12, 1.05)) * (1 - ease(t, jump - .11, jump + .32));
    const lift = pulse(t, jump - .65, jump - .05, jump + .07, jump + .53);
    ladle.position.set(mix(-.08 + .066 * Math.sin(t * 3.8) * stir, -.26, land), 1.032 + lift * .083 - land * .09,
      mix(-.80 + .044 * Math.cos(t * 3.8) * stir, -.97, land));
    ladle.rotation.set(-.31 * lift, mix(.96 + .3 * stir * Math.sin(t * 3.8), -1.7, land), -.13 * lift);
    holding.visible = t < jump + .41 && (replay || t < 10.80);
    recoil.visible = during(u, 0, 1.35);
    recoil.position.set(.245 + .36 * ease(u, .36, 1.35), 1.123 + .13 * ease(u, .35, 1.35), -.59 + .29 * ease(u, .35, 1.35));
    recoil.rotation.y = 1.07;
    for (const [i, bead] of flecks.entries()) {
      const s = u - i * .039;
      bead.visible = during(s, 0, 1);
      const f = T.MathUtils.clamp(s, 0, 1), spread = i === 0 ? 0 : Math.sin(i * 2.4) * .085;
      bead.position.set(mix(-.035, .20 + spread, f), 1.043 + .31 * f - .27 * f ** 2, mix(-.76, -.62 + spread, f));
      bead.scale.set(.008 + .003 * (i % 3), .010 + .002 * (i % 3), .007);
    }
    for (const [i, bu] of bubbles.entries()) bu.scale.setScalar(.003 + .009 * ((t * (1.6 + i * .09) + i * .17) % 1));
  };
  return set;
}

function bathSet() {
  const set = stage('bath'), g = set.group;
  const { batch: b } = buildInteriorRoom(g, set.practicals, {
    width: 5.8, depth: 4.7, height: 3.2, wallColor: '#b6d8cf', dadoColor: '#66a3a5', floorStyle: 'checker',
    pendantLampPos: [-.8, 2.88, -1.61], pendantColor: '#dff7fa', pendantIntensity: 1.1,
  });
  const pale = mat('#cce8de'), tile = mat('#7ab7bb');
  for (let y = 0; y < 10; y++) for (let x = 0; x < 18; x++)
    b.box((x * 3 + y * 2) % 13 === 0 ? tile : pale, .171, .161, .033, -1.54 + .18 * x, .86 + y * .17, -1.535);
  cabinet(b, .18, 1.55, -1, plum, .758);
  // Four counter rails leave a real opening; the porcelain well is an inset lathe.
  b.box(ivory, .62, .055, .77, -.32, .884, -.95);
  b.box(ivory, .39, .055, .77, .75, .884, -.95);
  b.box(ivory, .57, .055, .32, .27, .884, -1.176);
  b.box(ivory, .57, .055, .047, .27, .884, -.557);
  b.box(teal, .48, .045, .26, -.58, 1.003, -.99);
  b.box(teal, .78, .81, .052, .21, 1.77, -1.472);
  b.box(mat('#aad0d6'), .719, .754, .022, .21, 1.77, -1.431);
  b.box(white, .029, .52, .006, -.045, 1.82, -1.417, 0, .32);
  b.box(silver, .39, .03, .042, .97, 1.32, -1.43);
  b.box(coral, .28, .316, .049, .97, 1.15, -1.40);
  for (const y of [1.04, 1.07]) b.box(ivory, .28, .011, .014, .97, y, -1.369);
  b.flush(g);

  const basin = profile(g, white, [[0,0],[.105,.006],[.199,.038],[.255,.107],[.278,.151],[.272,.169],[.255,.168],[.242,.145],[.222,.087],[.171,.049],[.088,.031],[0,.031]], .27, .758, -.785);
  basin.scale.z = .84;
  cyl(g, steel, .038, .038, .011, .27, .794, -.785);
  for (const dx of [-.019, 0, .019]) block(g, ink, .006, .003, .040, .27 + dx, .801, -.785);
  cyl(g, silver, .063, .069, .031, .27, .933, -1.052);
  pipe(g, steel, .025, [.27,.938,-1.052], [.27,1.204,-1.052], [.27,1.308,-.989], [.27,1.316,-.835], [.27,1.282,-.72], [.27,1.237,-.72]);
  cyl(g, silver, .032, .030, .032, .27, 1.24, -.72);
  cyl(g, ink, .022, .021, .005, .27, 1.222, -.72);
  const lever = put(g, 'faucet-lever', .40, .94, -1.047);
  cyl(lever, steel, .034, .039, .058, 0, .026);
  oval(lever, silver, .045, .054, 0, .084, .015, .026);
  oval(lever, blue, .089, .067, 0, .016, .003, .012);

  profile(g, coral, [[0,0],[.066,0],[.073,.016],[.084,.125],[.082,.138],[.073,.138],[.069,.126],[.058,.019],[0,.019]], -.51, 1.027, -.93);
  profile(g, ivory, [[.082,.127],[.084,.139],[.077,.140]], -.51, 1.027, -.93);
  for (const [dx, color, a] of [[-.041, blue, .25], [.044, gold, -.24]] as const) {
    const brush = put(g, 'toothbrush', -.51 + dx, 1.066, -.958);
    brush.rotation.z = a;
    oval(brush, color, 0, .097, 0, .012, .105, .010);
    oval(brush, color, 0, .210, 0, .017, .035, .011);
    for (let i = 0; i < 5; i++) block(brush, i % 2 ? mint : white, .022, .007, .015, 0, .190 + i * .008, .013);
  }
  const paste = toothpaste(g);
  const tubeHand = arm(g, aideSkin, teal, true);
  const forearm = arm(g, cookSkin, coral); forearm.name = 'cooling-forearm';
  const otherHand = arm(g, aideSkin, teal, true); otherHand.name = 'watch-removal-hand';
  const tapHand = arm(g, cookSkin, coral, true); tapHand.name = 'turning-the-faucet';
  const watch = put(g, 'loose-watch');
  mesh(watch, new T.TorusGeometry(.046, .008, 8, 24), plum).scale.set(1.12, .84, 1);
  block(watch, gold, .064, .017, .057, 0, .036, 0);
  block(watch, ink, .049, .005, .041, 0, .047, 0);
  block(watch, mint, .017, .002, .008, 0, .051, 0);
  const timer = clock(g, .53, 1.195, -.973);
  timer.g.rotation.y = .25;

  const stream = put(g, 'running-water', .27, 1.22, -.72);
  const water = new T.MeshBasicMaterial({ color: '#63d9f3', transparent: true, opacity: .72, depthWrite: false });
  const glint = new T.MeshBasicMaterial({ color: '#e9fcff', transparent: true, opacity: .88, depthWrite: false });
  const jet = fx(cyl(stream, water, .014, .022, 1));
  const streaks = Array.from({ length: 6 }, () => fx(oval(stream, glint, 0, 0, 0, .01)));
  const spray = Array.from({ length: 22 }, (_, i) => fx(oval(stream, i % 3 ? water : glint, 0, 0, 0, .01)));
  const ripples = [0, 1, 2].map(() => fx(mesh(stream, new T.RingGeometry(.89, 1, 32).rotateX(-Math.PI / 2), water, 0, -.413, -.035)));
  const scent = put(g, 'mint-sensation', -.58, 1.33, -.88);
  for (let i = 0; i < 3; i++) leaf(scent, -.048 + .046 * i, .035 + .043 * (i % 2), 0, .49, i % 2 ? -.64 : .49);

  set.onTick = t => {
    // The cup always keeps both brushes. Only the closed tube travels, then parks on the counter.
    const grab = ease(t, CUE.grab, CUE.grab + .53);
    const offer = ease(t, 21.90, 25.72);
    const park = ease(t, CUE.stop, CUE.stop + .70);
    const retrieve = pulse(t, 112.37, 112.82, CUE.replace, CUE.replace + .48);
    const reset = ease(t, 112.37, CUE.replace);
    paste.position.set(mix(mix(-.514 - .07 * grab, -.105, offer), -.405, park) - .109 * reset,
      mix(1.048 + .172 * grab - .157 * offer, .913, park) + .135 * reset + .18 * retrieve,
      mix(-.902 + .17 * grab + .101 * offer, -.82, park) - .082 * reset + .128 * retrieve);
    paste.rotation.set(.13 - .41 * offer * (1 - park), 0, -.11 + 1.32 * offer * (1 - park) + 1.52 * park * (1 - reset));
    tubeHand.visible = during(t, CUE.grab - .62, CUE.grab + 1.54) || during(t, 25.03, CUE.stop + .71) || during(t, 112.37, CUE.replace + .71);
    const handOffset = v(0, .132, .036).applyEuler(paste.rotation);
    const reach = pulse(t, CUE.grab - .62, CUE.grab, CUE.grab + 1.2, CUE.grab + 1.54);
    const retreat = Math.max(ease(t, CUE.stop + .61, CUE.stop + .72), ease(t, CUE.replace + .15, CUE.replace + .71));
    tubeHand.position.copy(paste.position).add(handOffset).add(v(-.07, .018, .02 + .29 * (t < 21 ? 1 - reach : retreat)));
    tubeHand.rotation.set(-.12, -.93, .28);

    const flowing = during(t, CUE.tap, 49.87) || during(t, 89.27, 96.83) || during(t, CUE.tapAgain, 112.35);
    const firstReach = ease(t, 32.98, CUE.tap + .28);
    const secondReach = ease(t, 89.27, 89.62);
    const lastReach = ease(t, CUE.tapAgain, CUE.tapAgain + .28);
    const slide = t >= 109.27 ? lastReach : t >= 89.27 ? secondReach : firstReach;
    const wristY = 1.001 - .012 * ease(t, CUE.relax, CUE.relax + .62) * Number(t < 49.87);
    forearm.visible = flowing || during(t, 25.03, CUE.stop) || during(t, 32.98, CUE.tap);
    forearm.position.set(.183 + .20 * (1 - slide), wristY, -.757 + .22 * (1 - slide));
    if (t < CUE.stop) forearm.position.set(.10, .995, -.69);
    forearm.rotation.y = 1.17;

    const tapStart = t >= 109.27 ? CUE.tapAgain : CUE.tap;
    const tap = pulse(t, tapStart - .72, tapStart, tapStart + .12, tapStart + .43);
    tapHand.visible = tap > 0;
    tapHand.position.set(.485 + .22 * (1 - tap), 1.016 + .074 * (1 - tap), -.985 + .38 * (1 - tap));
    tapHand.rotation.set(.12, .22, -.06);
    lever.rotation.y = -.86 * ease(t, tapStart - .08, tapStart + .14) * Number(flowing || tap > 0);

    const watchShot = shotStart('loose-watch-slips-off');
    const remove = ease(t, CUE.watch, CUE.watch + .68);
    watch.visible = during(t, watchShot, 49.87);
    watch.position.set(.238 - .35 * remove, wristY + .073 * remove, -.734 + .15 * remove);
    watch.rotation.set(.24 * remove, 1.17 - .47 * remove, .50 * remove);
    otherHand.visible = during(t, watchShot + .54, 49.87);
    otherHand.position.copy(watch.position).add(v(-.061 - .17 * (1 - ease(t, watchShot + .54, CUE.watch)), .058, .076));
    otherHand.rotation.set(.36, -.55, .15);

    timer.g.visible = during(t, CUE.clock, 45.89);
    timer.g.scale.setScalar(.67 + .33 * ease(t, CUE.clock, CUE.clock + .34));
    timer.hand.rotation.z = -1.03 * ease(t, CUE.clock, 49.87);
    scent.visible = during(t, CUE.mint, 58.49);
    scent.position.y = 1.26 + .025 * Math.sin((t - CUE.mint) * 3);
    scent.scale.setScalar(ease(t, CUE.mint, CUE.mint + .32));

    stream.visible = flowing;
    // With the wrist settled, the jet terminates at the top of the forearm; spray and runoff start there.
    const contactY = mix(.802, wristY + .032, ease(slide, .72, 1));
    const len = 1.22 - contactY;
    jet.scale.y = len; jet.position.y = -len / 2;
    for (const [i, o] of streaks.entries()) {
      const u = (t * 4.8 + i / streaks.length) % 1;
      o.position.set(.008 * Math.sin(i * 2.4), -len * u, .012 * Math.cos(i * 2.4)); o.scale.set(.003, .016, .003);
    }
    for (const [i, o] of spray.entries()) {
      const u = (t * (2.4 + .11 * (i % 5)) + i / spray.length) % 1, a = i * 2.39996;
      const r = .014 + u * (.078 + .023 * (i % 3));
      o.position.set(Math.cos(a) * r, Math.max(-.416, -len + .054 * Math.sin(Math.PI * u) - (i % 3 ? .16 : .26) * u ** 2), Math.sin(a) * r);
      o.scale.set(.004, .006 + .006 * u, .004);
    }
    for (const [i, o] of ripples.entries()) {
      const u = (t * 1.9 + i / ripples.length) % 1;
      o.scale.set(.026 + .072 * u, 1, .025 + .070 * u);
    }
  };
  return set;
}

function leaf(p: T.Group, x: number, y: number, z: number, scale: number, angle: number) {
  const g = put(p, 'mint-leaf', x, y, z);
  g.scale.setScalar(scale); g.rotation.z = angle;
  oval(g, teal, 0, 0, 0, .067, .119, .018);
  oval(g, mint, -.012, .016, .012, .046, .091, .009);
  pipe(g, ivory, .004, [0,-.088,.015], [.002,-.004,.023], [.014,.068,.018]);
  return g;
}

function diagramSet() {
  const set = stage('diagram'), g = set.group;
  const b = new Batch();
  const deep = mat('#34466a'), periwinkle = mat('#a9accf'), cream = mat('#ffe9c3'), peach = mat('#edab83'), pink = mat('#e67f77');
  b.box(deep, 8, 5, .13, 0, 2, -1.64);
  b.box(mat('#746c9e'), 8, .12, 5, 0, .48, -1.3);
  b.flush(g);
  const card = put(g, 'illustration-stage', 0, 1.39, -.45);
  block(card, ink, 1.15, .95, .072, 0, 0, -.085);
  block(card, periwinkle, 1.096, .896, .035, 0, 0, -.057);
  block(card, cream, 1.012, .791, .024, 0, 0, -.036);
  for (const x of [-.518, .518]) for (const y of [-.409, .409]) oval(card, gold, x, y, -.034, .014, .014, .008);

  const cloth = put(card, 'stuck-cloth-panel');
  const compare = put(card, 'mint-versus-water-panel');
  const coverage = put(card, 'obscured-detail-panel');
  const reject = put(card, 'rejected-remedies-panel');
  const blister = put(card, 'intact-blister-panel');
  const serious = put(card, 'sensitive-area-panel');
  const hazards = put(card, 'electrical-and-chemical-panel');
  const cause = put(card, 'cause-and-time-panel');
  // Deliberately separate relief/symptom icons from the physical demonstration and use no in-world labels.
  function skinCard(p: T.Group, x = 0, y = -.037, scale = 1) {
    const s = put(p, 'illustrated-skin-layers', x, y, .01); s.scale.setScalar(scale);
    block(s, coral, .59, .11, .075, 0, -.089);
    block(s, peach, .59, .07, .078, 0, 0);
    block(s, ivory, .59, .028, .081, 0, .046);
    return s;
  }
  skinCard(cloth);
  const fabric = put(cloth, 'attached-fabric', -.025, .066, .045);
  pipe(fabric, teal, .042, [-.239,.087,0], [-.157,.053,.006], [-.079,-.016,.008], [.021,-.027,.006], [.14,.012,0]);
  pipe(fabric, mint, .006, [-.226,.105,.038], [-.14,.067,.045], [-.061,.007,.046], [.031,.002,.043], [.13,.04,.038]);
  const pointing = arm(cloth, aideSkin, teal); pointing.scale.setScalar(.7); pointing.rotation.y = .42; pointing.rotation.x = .85;

  block(compare, periwinkle, .014, .51, .025, 0, 0, .004);
  leaf(compare, -.235, .034, .045, 1.30, -.55);
  leaf(compare, -.177, -.037, .052, .86, .91);
  leaf(compare, -.318, -.044, .052, .63, -.86);
  const compSkin = skinCard(compare, .247, -.115, .65);
  oval(compSkin, pink, -.022, .061, .009, .078, .015, .033);
  const diagramJet = cyl(compare, aqua, .020, .031, .30, .247, .065, .047);
  const diagramDrops = Array.from({ length: 7 }, () => oval(compare, blue, 0, 0, 0, .014));

  const wound = skinCard(coverage);
  for (let i = 0; i < 7; i++) oval(wound, i % 2 ? pink : coral, (i - 3) * .027, .038 + .018 * Math.cos(i), .045, .032, .027, .014);
  const smear = put(coverage, 'white-paste-silhouette');
  for (let i = 0; i < 6; i++) oval(smear, white, -.12 + i * .046, .026 * Math.sin(i * .96), .079, .069, .075, .022);

  const rejectTray = block(reject, periwinkle, .89, .044, .41, 0, -.143, .097);
  const remedies = [-.245, 0, .245].map(x => put(reject, 'remedy-on-counter', x, -.11, .106));
  const rejectTube = toothpaste(remedies[0]); rejectTube.scale.setScalar(.89); rejectTube.rotation.z = -.23;
  block(remedies[1], gold, .153, .104, .124, 0, .055, 0).rotation.y = -.23;
  block(remedies[1], ivory, .155, .013, .124, 0, .014, 0).rotation.y = -.23;
  for (const [x, y, z, r] of [[-.042,.038,.016,.1],[.044,.039,.023,-.19],[.009,.103,-.013,.27]]) {
    block(remedies[2], aqua, .076, .072, .071, x, y, z).rotation.y = r;
    block(remedies[2], white, .04, .01, .006, x, y + .017, z + .038).rotation.z = .4;
  }
  const sweep = arm(reject, aideSkin, teal); sweep.scale.setScalar(.84); sweep.rotation.y = 1.30;

  const blisterSkin = skinCard(blister, 0, -.053, 1.04);
  oval(blisterSkin, pink, 0, .052, .038, .106, .029, .021);
  oval(blisterSkin, gold, 0, .074, .047, .070, .059, .028);
  oval(blisterSkin, ivory, -.019, .094, .072, .027, .010, .006).rotation.z = .34;
  const blisterRing = mesh(blister, new T.RingGeometry(.105, .111, 48), teal, 0, .025, .103);

  const icons = [-.283, 0, .283].map(x => put(serious, 'sensitive-area-icon', x, .005, .05));
  for (const icon of icons) oval(icon, periwinkle, 0, 0, 0, .125, .17, .016);
  oval(icons[0], peach, 0, .019, .021, .068, .090, .018);
  for (const x of [-.024, .024]) oval(icons[0], ink, x, .032, .041, .006, .009, .004);
  oval(icons[0], coral, .032, -.012, .043, .025, .027, .004);
  oval(icons[1], peach, 0, -.030, .022, .055, .063, .018);
  for (let i = 0; i < 4; i++) oval(icons[1], peach, -.041 + i * .025, .041, .022, .012, .045 - .006 * (i % 2), .014);
  oval(icons[1], peach, .056, -.025, .020, .013, .033, .014).rotation.z = -.53;
  oval(icons[1], coral, -.018, -.034, .041, .024, .030, .005);
  skinCard(icons[2], 0, -.02, .32);
  oval(icons[2], coral, 0, .028, .062, .069, .023, .011);
  block(icons[2], coral, .04, .044, .012, .019, .006, .058);

  const lightning = put(hazards, 'electrical-hazard', -.237, 0, .052);
  const chemical = put(hazards, 'chemical-hazard', .237, 0, .052);
  for (const icon of [lightning, chemical]) oval(icon, periwinkle, 0, 0, 0, .174, .201, .013);
  const bolt = new T.Shape();
  bolt.moveTo(.012,.137); bolt.lineTo(-.085,-.016); bolt.lineTo(-.008,-.016); bolt.lineTo(-.041,-.140);
  bolt.lineTo(.084,.025); bolt.lineTo(.011,.025); bolt.lineTo(.045,.137); bolt.closePath();
  mesh(lightning, new T.ExtrudeGeometry(bolt, { depth:.017, bevelEnabled:false }), gold, 0, 0, .017);
  const flask = profile(chemical, teal, [[0,0],[.075,0],[.086,.018],[.035,.112],[.035,.177],[.024,.177],[.023,.108],[.066,.023],[0,.018]], 0, -.079, .045);
  flask.rotation.z = -.35;
  for (let i = 0; i < 3; i++) oval(chemical, mint, .058 + .021 * i, .071 + .022 * i, .057, .012 - .002 * i);

  const littlePan = pan(cause, -.237, -.103, .072, .132);
  littlePan.rotation.set(.84, -.26, .19);
  const time = clock(cause, .236, .035, .077);
  const panels = [cloth, compare, coverage, reject, blister, serious, hazards, cause];
  const starts = [shotStart('leave-stuck-cloth-alone'), shotStart('mint-versus-running-water'), shotStart('paste-obscures-the-diagram'),
    shotStart('three-remedies-move-away'), shotStart('leave-the-blister-intact'), shotStart('sensitive-areas-need-help'),
    shotStart('different-hazards-same-call'), shotStart('report-the-cause-and-the-time'), shotStart('one-cools-the-other-calls')];
  set.onTick = t => {
    for (const [i, panel] of panels.entries()) {
      panel.visible = during(t, starts[i], starts[i + 1]) && !(i === 0 && t >= shotStart('mint-is-a-sensation'));
      panel.position.y = -.018 * (1 - ease(t, starts[i], starts[i] + .26));
    }
    const hesitate = pulse(t, starts[0] + .32, starts[0] + 1.19, starts[0] + 1.48, starts[0] + 2.13);
    pointing.position.set(.23 + .17 * (1 - hesitate), .13 + .11 * (1 - hesitate), .25 + .065 * (1 - hesitate));
    diagramJet.scale.x = diagramJet.scale.z = 1 + .06 * Math.sin(t * 14);
    for (const [i, d] of diagramDrops.entries()) {
      const u = (t * 2.55 + i / diagramDrops.length) % 1;
      d.position.set(.247 + Math.cos(i * 2.4) * u * .12, -.059 + .046 * Math.sin(Math.PI * u) - .08 * u, .055 + .032 * u);
      d.scale.set(.008, .015 - .006 * u, .008);
    }
    const cover = ease(t, CUE.paste, CUE.paste + .66);
    smear.visible = t >= CUE.paste;
    smear.position.set(.31 * (1 - cover), .16 * (1 - cover), 0); smear.scale.set(.68 + .32 * cover, .62 + .38 * cover, 1);
    const push = ease(t, CUE.reject + .28, CUE.reject + 1.17);
    for (const [i, o] of remedies.entries()) {
      o.position.x = -.245 + i * .245 - .69 * push;
      o.rotation.z = .12 * push;
      o.visible = o.position.x > -.43;
    }
    sweep.position.set(.375 - .70 * push, -.047, .177);
    sweep.visible = during(t, CUE.reject + .18, CUE.reject + 1.24);
    rejectTray.rotation.x = -.035;
    blisterRing.scale.setScalar(.88 + .16 * ease(t, CUE.blister + .32, CUE.blister + .7));
    blisterRing.visible = t >= CUE.blister + .32;
    for (const [i, icon] of icons.entries()) icon.scale.setScalar(.72 + .28 * ease(t, CUE.serious + i * .41, CUE.serious + .30 + i * .41));
    chemical.scale.setScalar(.74 + .26 * ease(t, CUE.hazards + .39, CUE.hazards + .77));
    time.hand.rotation.z = -.47 - 1.62 * ease(t, CUE.time, CUE.time + .56);
  };
  return set;
}

export function buildSets(): StageSetHandle[] {
  return [kitchenSet(), bathSet(), diagramSet()];
}
