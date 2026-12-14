import * as T from "three";
import { actor, box, oval } from "./actor.js";
import {
  V,
  world,
  joint,
  pulse,
  ease as E,
  stride,
  socket,
} from "../shared/performance.js";
const scene = new T.Scene(),
  camera = new T.PerspectiveCamera(30, 16 / 9, 0.02, 60);
const renderer = new T.WebGLRenderer({
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setSize(960, 540);
document.body.append(renderer.domElement);
scene.background = new T.Color(0x253746);
scene.add(new T.HemisphereLight(0xfff4ee, 0xa0a7c7, 1.38));
for (const [x, y, z, c, i] of [
  [3, 4, 4, 0xffd09b, 2.3],
  [-2, 2, -3, 0x7acaff, 3],
]) {
  const light = new T.DirectionalLight(c, i);
  light.position.set(x, y, z);
  scene.add(light);
}
box(scene, 0x374653, 0, -0.046, 0, 32, 0.09, 32);
const grid = new T.GridHelper(16, 32, 0x758e97, 0x536374);
scene.add(grid);
const a = actor(scene),
  b = actor(scene, true);
const table = joint(scene),
  book = joint(scene),
  seat = joint(scene),
  panel = joint(scene),
  drawer = joint(scene),
  door = joint(scene);
box(table, 0x77442a, 0, 0.866, 0.603, 1.75, 0.068, 0.51);
box(table, 0xd19755, 0, 0.876, 0.86, 1.75, 0.009, 0.006);
box(book, 0xeacba0, 0, 0, 0, 0.316, 0.043, 0.186);
for (const s of [-1, 1])
  box(book, 0xaa3424, 0, 0.023 * s, 0, 0.32, 0.004, 0.19);
box(book, 0x92271f, 0, 0, 0.094, 0.32, 0.05, 0.009);
box(book, 0xe8ba74, 0, 0, 0.1, 0.265, 0.006, 0.002);
box(seat, 0x704329, 0, 0.427, -0.355, 0.45, 0.045, 0.39);
for (const x of [-0.18, 0.18])
  for (const z of [-0.5, -0.21])
    box(seat, 0x233344, x, 0.203, z, 0.04, 0.41, 0.04);
box(seat, 0x704329, 0, 0.73, -0.55, 0.43, 0.62, 0.05);
box(panel, 0x182831, 0.25, 0.945, 0.46, 0.24, 0.09, 0.164);
const button = box(panel, 0xe89242, 0.25, 1, 0.46, 0.096, 0.032, 0.092);
box(drawer, 0x824832, 0.21, 1.14, 0.71, 0.45, 0.21, 0.26);
box(drawer, 0xe8ac56, 0.21, 1.14, 0.489, 0.145, 0.042, 0.048);
for (const x of [0.14, 0.28])
  box(drawer, 0xb88037, x, 1.14, 0.54, 0.019, 0.02, 0.08);
door.position.set(-0.2, 0, 0.54);
box(door, 0x76472f, 0.255, 0.91, 0, 0.51, 1.82, 0.044);
box(door, 0xc09043, 0.43, 1.16, -0.05, 0.02, 0.02, 0.1);
box(door, 0xe4ad60, 0.385, 1.16, -0.105, 0.152, 0.05, 0.044);
const quat = (x, y, z) => new T.Quaternion().setFromEuler(new T.Euler(x, y, z));
const blinks = [0.64, 2.63, 4.39];
function view(x, y, z, u, v, w) {
  camera.position.set(x, y, z);
  camera.lookAt(u, v, w);
}
const cabinet = joint(scene);
for (const s of [-1, 1])
  box(cabinet, 0x54331f, 0.21 + s * 0.245, 0.676, 0.765, 0.032, 1.35, 0.39);
box(cabinet, 0x56321a, 0.21, 1.297, 0.765, 0.53, 0.044, 0.4);
box(cabinet, 0x45291e, 0.21, 0.504, 0.767, 0.46, 1, 0.37);
const plinth = box(table, 0x43271e, 0, 0.93, 0.502, 0.207, 0.06, 0.164);
const frame = joint(scene);
box(frame, 0x392923, -0.24, 0.94, 0.54, 0.07, 1.88, 0.09);
box(frame, 0x392923, 0.35, 0.94, 0.54, 0.064, 1.88, 0.09);
box(frame, 0x392923, 0.055, 1.86, 0.54, 0.6, 0.08, 0.09);
const shadows = [a, b].map((r) =>
  r.legs.map(() => {
    const m = oval(scene, 0x15212a, 0, 0.001, 0, 0.093, 0.002, 0.166);
    m.material.transparent = true;
    return m;
  }),
);
window.draw = (id, t, render = true) => {
  for (const obj of [table, book, seat, panel, drawer, door, b.root])
    obj.visible = false;
  cabinet.visible = id === "drawer";
  frame.visible = id === "door";
  plinth.visible = id === "book";
  const p = { blinks, position: V(0, 0.944, 0) },
    checks = {};
  let err = 0;
  if (id === "face") {
    view(0.26, 1.64, 1.08, 0, 1.6, 0);
    const doubt = pulse(t, 1.28, 1.87, 3, 3.4),
      shock = E(t, 3.32, 3.59);
    Object.assign(p, {
      gaze:
        0.9 * E(t, 1, 1.13) - 0.64 * E(t, 1.4, 1.68) - 0.94 * E(t, 3.1, 3.23),
      turn: 0.42 * E(t, 1.2, 1.71) - 0.69 * E(t, 3.25, 3.7),
      brow: 0.24 * doubt - 0.32 * shock,
      asym: doubt * 0.27,
      tilt: -0.105 * doubt,
      squint: 0.27 * doubt - 0.15 * shock,
      jaw: 0.67 * shock,
      lean: 0.09 * doubt - 0.063 * shock,
      still: shock,
      pitch: 0.14 * (1 - E(t, 1.05, 1.59)),
    });
  } else if (id === "walk") {
    view(4.32, 1.27, 2.76, 0, 0.92, 1.05);
    const { feet, z, phase } = stride(t - 0.65, "walk");
    const q = E(t, 0, 0.64);
    p.position = V(
      -0.035 * Math.sin(phase),
      0.925 -
        0.008 * Math.cos(phase * 2) +
        0.024 * (1 - pulse(t, 0.65, 1.05, 3.62, 4.01)),
      z,
    );
    p.yaw = -0.38 * (1 - q);
    p.turn = 0.25 * pulse(t, 0, 0.17, 0.34, 0.62);
    p.feet = feet;
    for (const foot of feet) foot.rotation = quat(0, 0, 0);
    p.twist = 0.12 * Math.sin(phase) * pulse(t, 0.65, 1, 3.51, 4.02);
    p.hands = [-1, 1].map((s) => ({
      point: p.position
        .clone()
        .add(
          V(
            0.315 * s,
            -0.113,
            0.055 +
              s *
                0.133 *
                Math.sin(phase - Math.PI / 2) *
                pulse(t, 0.65, 1, 3.51, 4.02),
          ).applyAxisAngle(V(0, 1, 0), p.yaw),
        ),
      rotation: quat(0, 0, s * 1.28),
    }));
  } else if (id === "seat") {
    seat.visible = true;
    view(3.32, 1.26, 1.9, 0, 0.94, -0.12);
    const low = 1 - pulse(t, 0.72, 1.78, 3.18, 4.3);
    p.position = V(0, 0.941 - 0.371 * low, -0.34 * low);
    p.lean =
      0.41 * (pulse(t, 0.13, 0.76, 0.8, 1.88) + pulse(t, 2.68, 3.24, 3.8, 4.7));
    p.feet = [-0.109, 0.109].map((x) => ({ point: V(x, 0.088, 0.045) }));
  } else if (id === "book") {
    table.visible = book.visible = true;
    view(0.67, 1.64, 2.48, 0, 1.25, 0.32);
    const hold = pulse(t, 0.2, 1.22, 4, 4.86),
      lift = pulse(t, 1.35, 2.3, 3, 3.98);
    book.position.set(
      0.062 * Math.sin(Math.PI * lift),
      0.985 + lift * 0.28,
      0.502 - 0.16 * lift,
    );
    book.rotation.y = 0.31 * lift;
    p.lean = 0.12 * hold;
    p.pitch = 0.38 * hold;
    p.hands = [-1, 1].map((s) => {
      const point = socket(book, s * (0.189 + 0.13 * (1 - hold)), 0, 0);
      point.y += 0.12 * E(1 - hold, 0.68, 1);
      return {
        point,
        rotation: book.quaternion.clone(),
        curl: 0,
        thumb: 0.58 * (1 - hold) + 0.086,
      };
    });
  } else if (id === "press") {
    table.visible = panel.visible = true;
    view(1.14, 1.59, 0.98, 0.25, 1.11, 0.45);
    const u = pulse(t, 0.32, 1.86, 2.46, 3.75),
      press = pulse(t, 1.86, 2, 2.27, 2.46);
    button.position.y = 1 - 0.014 * press;
    button.material.color.set(t >= 1.86 ? 0x54dccb : 0xf79434);
    const point = V(
      0.2155,
      1.016 + 0.10142 + 0.095 * (1 - u),
      0.496 - 0.19 * (1 - u),
    );
    point.y -= 0.014 * press;
    p.hands = [
      null,
      {
        point,
        rotation: quat(0, Math.PI / 2, Math.PI / 2),
        pointing: true,
        curl: 0.92,
        thumb: 0.86,
      },
    ];
  } else if (id === "drawer" || id === "door") {
    const isDoor = id === "door",
      item = isDoor ? door : drawer;
    item.visible = true;
    view(1.16, 1.61, -0.07, 0.22, 1.16, 0.4);
    const u = pulse(t, 0.12, 1.11, 4, 4.86),
      open = pulse(t, 1.38, 2.4, 2.86, 3.86);
    door.rotation.y = 0.43 * open;
    drawer.position.z = -0.15 * open;
    const target = isDoor
      ? socket(door, 0.385, 1.16, -0.105)
      : socket(drawer, 0.21, 1.14, 0.489);
    const angle = isDoor ? door.rotation.y : 0;
    const point = target
      .clone()
      .add(
        V(
          0.16 * (1 - u),
          0,
          -(isDoor ? 0.051 : 0.053) - 0.067 * (1 - u),
        ).applyAxisAngle(V(0, 1, 0), angle),
      );
    p.hands = [
      null,
      {
        point,
        rotation: quat(0, Math.PI / 2 + angle, 0),
        thumb: 0.085 + 0.43 * (1 - u),
        curl: 0,
        hook: 0.67 * pulse(t, 1.11, 1.34, 3.88, 4),
      },
    ];
  } else if (id === "pass") {
    book.visible = b.root.visible = true;
    view(0, 1.58, 2.24, 0, 1.34, 0.13);
    const give = E(t, 0.56, 1.92),
      take = E(t, 2.79, 4.3);
    book.position.set(
      -0.235 + 0.235 * (give + take),
      1.13 + 0.11 * (give - take),
      0.265,
    );
    book.rotation.y = 0;
    for (const [r, sign] of [
      [a, -1],
      [b, 1],
    ]) {
      const engage = sign < 0 ? 1 - E(t, 2.43, 3.46) : E(t, 0.92, 2.04);
      const hand = socket(book, 0.189 * sign, 0, 0);
      hand.x += 0.104 * sign * (1 - engage);
      hand.y -= 0.15 * E(1 - engage, 0.74, 1);
      const hands = [null, null];
      hands[sign < 0 ? 1 : 0] = {
        point: hand,
        rotation: quat(0, Math.PI, 0),
        curl: 0,
        thumb: 0.086 + 0.42 * (1 - engage),
      };
      const role = {
        position: V(0.54 * sign, 0.944, 0),
        yaw: -sign * 0.59,
        turn: -sign * (0.2 + 0.32 * give),
        pitch: 0.35 * pulse(t, 0.33, 1.15, 3.2, 4.6),
        hands,
        blinks: sign < 0 ? [0.44, 3.5] : [1.24, 4.28],
      };
      if (sign < 0) Object.assign(p, role);
      else err = b.pose(t, role);
    }
  } else if (id === "duo") {
    view(0, 1.54, 2.55, 0, 1.43, 0);
    b.root.visible = true;
    const look = pulse(t, 0.92, 1.19, 3.5, 3.85);
    Object.assign(p, {
      position: V(-0.48, 0.944, 0),
      yaw: 0.84,
      turn: 0.49,
      gaze: 0.65,
      words: [0.45, 0.86, 1.31, 1.75].map((start) => ({
        start,
        end: start + 0.33,
      })),
      brow: 0.17 * look,
    });
    err = b.pose(t, {
      position: V(0.48, 0.944, 0),
      yaw: -0.84,
      phase: 2,
      turn: -0.47 * look,
      gaze: -0.8 * E(t, 0.72, 0.87),
      pitch: 0.27 * (1 - look),
      blinks: [1.4, 3.24],
      asym: 0.37 * look,
      visemes: [
        { start: 2.69, end: 2.93, jaw: 0.41, round: 0.75 },
        { start: 2.93, end: 3.2, jaw: 0.7 },
      ],
    });
  }
  checks.error = Math.max(err, a.pose(t, p));
  if (id === "press" && t >= 1.86 && t <= 2.46)
    checks.tip = world(a.arms[1].tips[0]).toArray();
  if (p.feet) checks.feet = a.legs.map((l) => world(l.hand).toArray());
  for (const [j, rig] of [a, b].entries())
    rig.legs.forEach((leg, i) => {
      const foot = world(leg.hand),
        m = shadows[j][i];
      m.visible = rig.root.visible;
      m.position.set(foot.x, 0.001, foot.z + 0.044);
      m.material.opacity = 0.54 * Math.max(0, 1 - (foot.y - 0.088) * 8);
    });
  if (id === "press" && t >= 1.86 && t <= 2.46)
    checks.padGap = Math.abs(checks.tip[1] - 0.003 - button.position.y - 0.016);
  if (id === "book" && t >= 1.22 && t <= 4)
    checks.padGap = Math.max(
      ...a.arms.flatMap((arm) =>
        arm.tips.map((tip) =>
          Math.abs(book.worldToLocal(world(tip)).y + 0.036),
        ),
      ),
    );
  if (id === "pass") {
    const holders = [
      ...(t <= 2.43 ? [a.arms[1]] : []),
      ...(t >= 2.04 ? [b.arms[0]] : []),
    ];
    checks.padGap = Math.max(
      ...holders.flatMap((arm) =>
        arm.tips.map((tip) =>
          Math.abs(book.worldToLocal(world(tip)).y + 0.036),
        ),
      ),
    );
  }
  if ((id === "door" || id === "drawer") && t >= 1.11 && t <= 4) {
    const item = id === "door" ? door : drawer;
    const local = item.worldToLocal(world(a.arms[1].hand));
    checks.padGap = Math.abs(local.z - (id === "door" ? -0.156 : 0.436));
  }
  if (render) renderer.render(scene, camera);
  return checks;
};
window.draw("face", 0);
