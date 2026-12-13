import { staticFile } from "remotion";

const brands = ["shell.svg", "petron.png", "caltex.png"];
function logo(
  parent: THREE.Group,
  i: number,
  height: number,
  x: number,
  y: number,
  z: number,
) {
  const map = new THREE.TextureLoader().load(
    staticFile("gasolina-martes/logos/" + brands[i]),
  );
  map.colorSpace = THREE.SRGBColorSpace;
  const material = new THREE.MeshBasicMaterial({
    map,
    transparent: true,
    toneMapped: false,
  });
  const width = i === 1 ? (height * 139) / 170 : height;
  return mesh(
    parent,
    new THREE.PlaneGeometry(),
    material,
    [width, height, 1],
    [x, y, z],
  );
}
import * as THREE from "three";
import { makeToonMaterial, type StageSetHandle } from "../../engine";
import { shotAt } from "./PLAN";
const paint = (color: string) => makeToonMaterial({ color, blotch: 0.027 });
const boxGeometry = new THREE.BoxGeometry();
const ballGeometry = new THREE.SphereGeometry(1, 16, 10);
const rodGeometry = new THREE.CapsuleGeometry(0.5, 1, 4, 10);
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
function mesh(
  parent: THREE.Group,
  geometry: THREE.BufferGeometry,
  material: THREE.Material,
  size: Vec,
  pos: Vec,
) {
  const obj = new THREE.Mesh(geometry, material);
  obj.scale.set(...size);
  obj.position.set(...pos);
  obj.castShadow = obj.receiveShadow = !material.transparent;
  parent.add(obj);
  return obj;
}
function box(
  parent: THREE.Group,
  m: THREE.Material,
  w: number,
  h: number,
  d: number,
  x: number,
  y: number,
  z: number,
) {
  return mesh(parent, boxGeometry, m, [w, h, d], [x, y, z]);
}
function ball(parent: THREE.Group, m: THREE.Material, size: Vec, pos: Vec) {
  return mesh(parent, ballGeometry, m, size, pos);
}
function cylinder(
  parent: THREE.Group,
  m: THREE.Material,
  top: number,
  bottom: number,
  h: number,
  x: number,
  y: number,
  z: number,
  open = false,
) {
  return mesh(
    parent,
    new THREE.CylinderGeometry(top, bottom, h, 32, 1, open),
    m,
    [1, 1, 1],
    [x, y, z],
  );
}
function hoop(
  parent: THREE.Group,
  m: THREE.Material,
  radius: number,
  tube: number,
  x: number,
  y: number,
  z: number,
) {
  const ring = mesh(
    parent,
    new THREE.TorusGeometry(radius, tube, 8, 40),
    m,
    [1, 1, 1],
    [x, y, z],
  );
  ring.rotation.x = pi / 2;
  return ring;
}
function socket(
  set: StageSetHandle,
  parent: THREE.Group,
  name: string,
  x = 0,
  y = 0,
  z = 0,
) {
  set.sockets[
    ["cab", "market", "doe"].includes(set.id) ? set.id + name : name
  ] = group(parent, x, y, z);
}
function stage(id: string): StageSetHandle {
  return { id, group: new THREE.Group(), sockets: {}, practicals: [] };
}
const ink = paint("#20304a"),
  paper = paint("#fff4dc"),
  red = paint("#e74539"),
  gold = paint("#ffbd33"),
  blue = paint("#2187ad"),
  mint = paint("#58c6ba");
const colors = [red, blue, gold];
function sign(
  g: THREE.Group,
  str: string,
  w: number,
  h: number,
  x: number,
  y: number,
  z: number,
  bg = "#192842",
  fg = "#fff7dc",
) {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = Math.round((512 * h) / w);
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, 512, c.height);
  ctx.font = "900 " + c.height * 0.79 + "px Arial";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillStyle = fg;
  ctx.fillText(str, 256, c.height * 0.54, 460);
  const map = new THREE.CanvasTexture(c);
  map.colorSpace = THREE.SRGBColorSpace;
  return mesh(
    g,
    new THREE.PlaneGeometry(),
    new THREE.MeshBasicMaterial({ map, toneMapped: false }),
    [w, h, 1],
    [x, y, z],
  );
}
function exterior(id: string) {
  const set = stage(id),
    g = set.group,
    night = id === "queue";
  box(g, paint(night ? "#263959" : "#95def5"), 60, 32, 0.2, 0, 5, -13);
  box(
    g,
    paint(id === "port" ? "#218bb5" : "#788397"),
    40,
    0.1,
    40,
    0,
    -0.06,
    0,
  );
  for (let i = -9; i <= 9; i++) {
    const h = 2 + 1.7 * Math.sin(i * 32);
    box(
      g,
      paint(night ? "#24304a" : "#7aa2b3"),
      1.32,
      h,
      1,
      i * 1.4,
      h / 2,
      -10,
    );
    for (let j = 0; j < 3; j++)
      box(
        g,
        night ? gold : paper,
        0.74,
        0.11,
        0.1,
        i * 1.4,
        h - 0.3 - j * 0.4,
        -9.48,
      );
  }
  return set;
}
function driver(id: string) {
  const set = exterior(id),
    g = set.group;
  box(g, ink, 4, 1, 0.3, 0, 0.58, -0.55);
  box(g, blue, 1, 1.28, 0.2, -0.23, 1, -0.37);
  box(g, ink, 4, 0.23, 2, 0, 2.39, 0);
  for (const x of [-0.83, 0.83])
    box(g, ink, 0.13, 2, 0.16, x, 1.52, -0.39).rotation.z = x * 0.22;
  box(g, ink, 3, 0.97, 0.16, 0, 0.49, 0.77);
  const wheel = hoop(g, ink, 0.35, 0.042, -0.28, 1, 0.63);
  wheel.rotation.x = 0.32;
  const mobile = group(g, 0.21, 1.32, 0.54);
  box(mobile, ink, 0.202, 0.364, 0.03, 0, 0, 0);
  box(mobile, paint("#536789"), 0.18, 0.336, 0.005, 0, 0, 0.016);
  for (const y of [0.126, 0.073]) {
    ball(mobile, ink, [0.023, 0.023, 0.006], [-0.052, y, 0.021]);
    ball(mobile, blue, [0.009, 0.009, 0.007], [-0.056, y + 0.004, 0.023]);
  }
  ball(mobile, paper, [0.009, 0.009, 0.006], [-0.016, 0.115, 0.022]);
  const skin = paint("#b97855");
  for (let i = 0; i < 3; i++) {
    ball(mobile, ink, [0.026, 0.017, 0.02], [0.092, -0.066 - i * 0.026, 0.021]);
    ball(
      mobile,
      skin,
      [0.023, 0.014, 0.019],
      [0.092, -0.066 - i * 0.026, 0.025],
    );
  }
  const grip = group(g, -0.341, 1.319, 0.743);
  ball(grip, ink, [0.064, 0.061, 0.045], [0, 0, 0]);
  ball(grip, skin, [0.055, 0.052, 0.044], [0, 0, 0.011]);

  socket(set, mobile, "screen");
  socket(set, mobile, "grip", 0.07, -0.126, 0.032);
  box(g, ink, 0.71, 0.085, 0.053, -0.28, 1.07, 0.663);
  ball(g, ink, [0.11, 0.1, 0.063], [-0.28, 1.07, 0.67]);
  ball(g, blue, [0.059, 0.052, 0.015], [-0.28, 1.07, 0.736]);
  socket(set, g, "wheel", -0.31, 0.65, 0.54);
  const mirror = group(g, -0.08, 1.99, 0.58);
  box(mirror, ink, 0.67, 0.19, 0.056, 0, 0, 0);
  box(mirror, blue, 0.62, 0.14, 0.02, 0, 0, 0.034);
  socket(set, mirror, "mirror");
  const lights = Array.from({ length: 6 }, (_, i) =>
    ball(
      mirror,
      new THREE.MeshBasicMaterial({ color: "#fff2ab" }),
      [0.023, 0.019, 0.01],
      [-0.24 + Math.floor(i / 2) * 0.19 + (i % 2) * 0.08, 0, 0.049],
    ),
  );
  const tab = group(g, 0.18, 1.16, 0.8);
  socket(set, tab, "day");
  box(tab, paper, 0.286, 0.25, 0.026, 0, 0, 0);
  sign(tab, "MARTES", 0.27, 0.091, 0, 0, 0.015, "#fff6df", "#162849");
  const page = sign(tab, "LUNES", 0.27, 0.11, 0, 0, 0.019);
  box(tab, red, 0.29, 0.042, 0.039, 0, 0.102, 0);
  const clock = group(g, 0.15, 1.2, 0.8);
  cylinder(clock, paper, 0.147, 0.147, 0.02, 0, 0, 0).rotation.x = pi / 2;
  for (let i = 0; i < 12; i++)
    box(
      clock,
      ink,
      0.008,
      0.023,
      0.008,
      0.125 * Math.sin((i * pi) / 6),
      0.125 * Math.cos((i * pi) / 6),
      0.02,
    ).rotation.z = (-i * pi) / 6;
  const hand = group(clock);
  box(hand, red, 0.012, 0.108, 0.012, 0, 0.054, 0.033);
  box(clock, ink, 0.017, 0.075, 0.01, 0, -0.037, 0.024);
  const coin = group(g, 0, 1.15, 0.65);
  cylinder(coin, gold, 0.048, 0.048, 0.014, 0, 0, 0).rotation.x = pi / 2;
  sign(coin, "₱", 0.052, 0.055, 0, 0, 0.011, "#f3ba3e", "#42211b");
  socket(set, coin, "coin");
  socket(set, g, "palm", 0.05, 0.72, 0.62);
  box(g, ink, 0.25, 0.08, 0.15, 0.19, 0.94, 0.57);
  const palm = group(g, 0.118, 1.077, 0.61);
  ball(palm, ink, [0.096, 0.042, 0.061], [0, 0, 0]);
  ball(palm, skin, [0.089, 0.036, 0.058], [0, 0.003, 0.007]);
  cylinder(palm, ink, 0.025, 0.025, 0.28, -0.109, -0.056, -0.079).rotation.z =
    -1.12;

  set.onTick = (t) => {
    const id = shotAt(t);
    mobile.visible = id === 8;
    mobile.position.y =
      1.32 -
      0.34 * (id === 33 ? 1 - ease(t, 76.67, 77.47) : ease(t, 14.27, 15.13));
    mobile.rotation.z =
      0.05 * Math.sin(34 * t) * ease(t, 0, 0.12) * (1 - ease(t, 0.15, 0.55));
    tab.visible = id === 5 || id === 8;
    page.scale.y = 0.11 * (1 - ease(t, 7.63, 7.93));
    page.visible = t < 7.93;
    clock.visible = id === 12;
    hand.rotation.z = -3.6 - 2.56 * ease(t, 24.38, 25.47);
    lights.forEach(
      (v, i) => (v.visible = id === 10 && t >= 18.6 + 0.14 * Math.floor(i / 2)),
    );
    palm.visible = coin.visible = id === 16;
    const u = ease(t, 32.56, 33.3);
    coin.position.set(-0.09 + 0.21 * u, 1.15 + 0.12 * Math.sin(pi * u), 0.65);
    coin.rotation.z = -u * 2 * pi;
  };
  return set;
}
function station() {
  const set = exterior("forecourt"),
    g = set.group;
  box(g, red, 7, 0.26, 3, 0, 3.1, 0);
  box(g, paper, 7, 0.1, 3, 0, 2.94, 0);
  box(g, paper, 4, 0.17, 1.3, 0, 0.08, 0);
  const pump = group(g, 0.37, 0, 0);
  const color = blue;
  box(pump, ink, 0.17, 3, 0.18, 0, 1.5, -0.61);
  box(pump, color, 0.72, 1.94, 0.43, 0, 1.13, 0);
  box(pump, paper, 0.74, 0.69, 0.45, 0, 1.61, 0);
  box(pump, ink, 0.48, 0.2, 0.02, 0, 1.07, 0.23);
  for (let k = 0; k < 4; k++)
    box(
      pump,
      k === 3 ? gold : mint,
      0.074,
      0.06,
      0.02,
      k * 0.1 - 0.15,
      1.08,
      0.25,
    );
  const path = new THREE.CatmullRomCurve3(
    [
      [0.34, 1.81],
      [0.49, 1.44],
      [0.48, 0.54],
      [0.34, 0.45],
      [0.29, 1.1],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0.24)),
  );
  mesh(
    pump,
    new THREE.TubeGeometry(path, 24, 0.023, 8),
    ink,
    [1, 1, 1],
    [0, 0, 0],
  );
  box(pump, ink, 0.09, 0.29, 0.08, 0.29, 1.17, 0.28).rotation.z = -0.25;

  socket(set, pump, "meter", 0, 1.66, 0.23);
  const calendar = group(pump, 0, 2.34);
  socket(set, calendar, "leaf", -0.27, -0.14, 0.07);
  box(calendar, paper, 0.69, 0.42, 0.12, 0, 0, 0);
  sign(calendar, "MARTES", 0.63, 0.21, 0, 0, 0.065, "#fffbdd", "#20304a");
  const monday = sign(calendar, "LUNES", 0.63, 0.22, 0, 0, 0.069);
  box(calendar, red, 0.71, 0.085, 0.15, 0, 0.19, 0);
  sign(pump, "₱ / L", 0.6, 0.17, 0, 1.79, 0.24);
  box(pump, ink, 0.61, 0.25, 0.03, 0, 1.54, 0.24);
  const dial = box(pump, gold, 0.29, 0.058, 0.012, 0, 1.49, 0.26);
  const arrow = sign(
    pump,
    "↑",
    0.11,
    0.18,
    0.203,
    1.54,
    0.277,
    "#192842",
    "#ffbb31",
  );
  const hand = group(pump, -0.31, 2.12, 0.13);
  ball(hand, ink, [0.068, 0.071, 0.055], [0, 0, 0]);
  ball(hand, paint("#b97855"), [0.059, 0.061, 0.055], [0, 0, 0.012]);
  const arm = cylinder(g, ink, 0.023, 0.023, 1, 0, 0, 0.16);
  for (const x of [-0.22])
    for (let i = 0; i < 3; i++)
      box(pump, paper, 0.05, 0.014, 0.015, x, 1.49 + i * 0.05, 0.262);
  set.onTick = (t) => {
    calendar.visible = t > 60;
    monday.visible = t < 62.27;
    monday.position.y = 0.02 * ease(t, 61.97, 62.27);
    const at = t < 20 ? 17.23 : t < 70 ? 64.63 : 74.87;
    dial.position.y = 1.46 + 0.16 * ease(t, at - 0.47, at);
    arrow.visible = t >= at - 0.46;
    hand.visible = arm.visible = t >= 61.77 && t < 63.3;
    const reach = ease(t, 61.77, 62.18) * (1 - ease(t, 62.4, 63.3));
    hand.position.y = 1.05 + 1.1 * reach;
    hand.position.x = -0.405 + 0.045 * reach;
    const dx = hand.position.x + 0.49,
      dy = hand.position.y - 1.12;
    arm.position.set(-0.12 + dx / 2, 1.12 + dy / 2, 0.14);
    arm.scale.y = Math.hypot(dx, dy);
    arm.rotation.z = -Math.atan2(dx, dy);
  };
  return set;
}
function queue() {
  const set = exterior("queue"),
    g = set.group;
  const cars = [...colors, mint, paper].map((color, i) => {
    const car = group(g);
    box(car, color, 1.28, 0.5, 2, 0, 0.51, 0);
    box(car, ink, 1.1, 0.52, 1.1, 0, 0.93, -0.13);
    box(car, color, 1.17, 0.09, 1.22, 0, 1.22, -0.13);
    box(car, ink, 0.55, 0.19, 0.04, 0, 0.48, 1);
    for (const x of [-0.46, 0.46]) {
      ball(
        car,
        new THREE.MeshBasicMaterial({ color: "#fff6b2" }),
        [0.15, 0.09, 0.04],
        [x, 0.59, 1],
      );
      for (const z of [-0.64, 0.64])
        cylinder(car, ink, 0.24, 0.24, 0.21, x * 1.27, 0.24, z).rotation.z =
          pi / 2;
    }
    return car;
  });
  for (let i = 0; i < 10; i++)
    box(g, gold, 0.09, 0.02, 0.72, -1, 0.01, 2 - i * 1.5);

  box(g, ink, 0.22, 3, 0.22, 1.65, 1.5, -1);
  box(g, red, 4, 0.25, 2.7, 1.1, 3, -0.65);
  box(
    g,
    new THREE.MeshBasicMaterial({ color: "#fffde8" }),
    3.8,
    0.08,
    2.55,
    1.1,
    2.84,
    -0.65,
  );
  box(g, blue, 0.62, 1.74, 0.53, 1.64, 0.87, -0.35);
  sign(g, "₱ / L", 0.52, 0.22, 1.64, 1.38, -0.07);
  const nozzle = group(g, 1.42, 1, -0.05);
  box(nozzle, ink, 0.09, 0.26, 0.09, 0, 0, 0);
  box(nozzle, gold, 0.23, 0.08, 0.08, 0.07, 0.12, 0);
  socket(set, nozzle, "nozzle");
  ball(nozzle, ink, [0.073, 0.075, 0.04], [0, 0, 0.044]);
  ball(nozzle, paint("#bf7648"), [0.064, 0.064, 0.035], [0, 0, 0.056]);
  const sleeve = cylinder(g, ink, 0.024, 0.024, 1, 0, 0, -0.02);
  const hose = hoop(g, ink, 0.32, 0.026, 1.57, 0.65, -0.03);
  hose.rotation.x = 0.05;
  const lamp = new THREE.PointLight("#fff3c6", 4, 5);
  lamp.position.set(0.67, 2.56, 0.31);
  g.add(lamp);
  cars.forEach((car, i) => {
    for (const x of i === 1 ? [-0.27, 0.27] : [0.24]) {
      ball(car, ink, [0.144, 0.16, 0.06], [x, 1, 0.426]);
      ball(car, paint("#d59263"), [0.128, 0.116, 0.06], [x, 0.977, 0.439]);
      for (const dx of [-0.044, 0.044])
        ball(car, ink, [0.011, 0.018, 0.01], [x + dx, 0.988, 0.496]);
    }
  });
  set.onTick = (t) => {
    nozzle.position.x = 0.66 + 0.81 * ease(t, 21.55, 22.17);

    sleeve.visible = t < 22.23;
    sleeve.position.set((nozzle.position.x + 1.06) / 2, 0.94, -0.03);
    sleeve.scale.y = Math.hypot(nozzle.position.x - 1.06, 0.12);
    sleeve.rotation.z = -Math.atan2(nozzle.position.x - 1.06, 0.12);
    nozzle.rotation.z = 0.85 * (1 - ease(t, 21.55, 22.17));
    cars.forEach(
      (car, i) =>
        (car.position.z =
          -0.65 -
          i * 2.43 +
          (i === 0
            ? 5 * ease(t, 22.18, 23.32)
            : 2.42 * ease(t, 22.87 + (i - 1) * 0.62, 23.53 + (i - 1) * 0.62))),
    );
  };
  return set;
}
function port() {
  const set = exterior("port"),
    g = set.group,
    ship = group(g);
  box(ship, red, 2.72, 0.36, 0.79, 0, 0.22, 0);
  box(ship, ink, 2.86, 0.19, 0.86, 0, 0.43, 0);
  box(ship, paper, 0.61, 0.66, 0.68, -0.97, 0.86, 0);
  box(ship, ink, 0.69, 0.14, 0.72, -0.97, 1.04, 0);
  cylinder(ship, red, 0.11, 0.11, 0.51, -1.08, 1.43, 0);
  for (let i = 0; i < 3; i++) {
    const x = -0.27 + i * 0.61;
    cylinder(ship, mint, 0.275, 0.275, 0.52, x, 0.78, 0);
    cylinder(ship, paper, 0.28, 0.28, 0.08, x, 0.84, 0);
    cylinder(ship, ink, 0.09, 0.09, 0.08, x, 1.08, 0);
  }
  for (let i = 0; i < 36; i++)
    box(
      g,
      paper,
      0.12 + (i % 4) * 0.08,
      0.012,
      0.042,
      Math.sin(i * 21) * 3,
      0,
      Math.cos(i * 7) * 2,
    );

  const dock = group(g, 1.7, 0, 0);
  box(dock, ink, 1.63, 0.42, 2.2, 0, 0.18, 0);
  cylinder(dock, paper, 0.55, 0.55, 1.37, 0.1, 1.06, 0);
  for (const y of [0.6, 1.56])
    cylinder(dock, red, 0.56, 0.56, 0.075, 0.1, y, 0);
  const arm = group(dock, -0.61, 1.23, 0.52);
  cylinder(arm, gold, 0.072, 0.072, 1.23, 0, -0.61, 0);
  cylinder(arm, ink, 0.094, 0.094, 0.16, 0, -1.18, 0);
  box(dock, gold, 1.06, 0.144, 0.145, -0.13, 1.23, 0.52);
  const drops = Array.from({ length: 5 }, () =>
    ball(dock, mint, [0.053, 0.052, 0.052], [0, 1.23, 0.6]),
  );
  set.onTick = (t) => {
    dock.visible = t > 40;
    ship.position.x =
      t < 39
        ? mix(-1.4, 0.18, ease(t, 35, 36.98))
        : mix(-1.34, -0.62, ease(t, 40.17, 41.44));
    ship.rotation.z = 0.018 * Math.sin(4 * t) * (1 - ease(t, 40, 41.4));
    arm.rotation.z = -0.19 - 1.14 * ease(t, 41.15, 41.83);
    drops.forEach((v, i) => {
      v.visible = t >= 41.83;
      v.position.x = -0.62 + ((t - 41.83 + i * 0.2) % 1) * 0.8;
    });
  };
  return set;
}

function office(id: "market" | "doe") {
  const set = stage(id),
    g = set.group,
    doe = id === "doe",
    side = doe ? -1 : 1;
  box(g, paint(doe ? "#75988d" : "#456384"), 10, 7, 0.2, 0, 1, -1.3);
  box(g, paint("#ae7950"), 3, 0.17, 1, 0, 0.94, 0.51);
  box(g, ink, 2, 0.12, 0.1, 0, 1.96, -1);
  box(g, paint("#553d3c"), 2.9, 1, 0.16, 0, 0.46, 0.72);
  if (doe) {
    for (let i = 0; i < 9; i++)
      box(
        g,
        [mint, blue, paper][i % 3],
        0.091,
        0.32,
        0.18,
        i * 0.115 - 0.19,
        2.17,
        -0.97,
      );
    sign(g, "DOE", 0.78, 0.34, -0.44, 2.24, -0.87);
  } else {
    box(g, paint("#ace6ee"), 2.5, 1.57, 0.09, 0, 2.1, -1.09);
    for (let i = -2; i < 3; i++)
      box(g, ink, 0.057, 1.67, 0.13, i * 0.49, 2.1, -1);
    for (let i = -4; i < 5; i++)
      box(
        g,
        blue,
        0.18,
        0.54 + 0.27 * Math.sin(i * 4),
        0.06,
        i * 0.24,
        1.62,
        -1.02,
      );
  }
  const monitor = group(g, 0.297 * side, 1.49, 0.31);
  box(monitor, ink, 0.73, 0.58, 0.086, 0, 0, 0);
  box(monitor, ink, 0.09, 0.23, 0.08, 0, -0.38, 0);
  box(monitor, paper, 0.68, 0.53, 0.018, 0, 0, 0.051);
  socket(set, monitor, "display");
  const mouse = group(g, -0.084 * side, 1.06, 0.47);
  socket(set, mouse, "mouse");
  ball(mouse, ink, [0.067, 0.054, 0.06], [0, 0.044, 0]);
  ball(
    mouse,
    paint(doe ? "#b97855" : "#c58160"),
    [0.061, 0.049, 0.058],
    [0, 0.046, 0.006],
  );
  ball(mouse, ink, [0.065, 0.042, 0.089], [0, 0, 0]);
  box(g, ink, 0.39, 0.036, 0.165, 0.29 * side, 1.055, 0.54);
  for (let i = 0; i < 7; i++)
    box(
      g,
      paper,
      0.034,
      0.01,
      0.116,
      side * 0.29 + (i - 3) * 0.049,
      1.078,
      0.54,
    );
  const mail = group(monitor);
  sign(mail, doe ? "DOE" : "MOPS", 0.66, 0.144, 0, 0.18, 0.072);
  for (let i = 0; i < 3; i++)
    box(mail, mint, 0.44, 0.019, 0.009, 0, -0.022 - i * 0.067, 0.073);
  const envelope = group(mail, 0, 0, 0.09);
  box(envelope, gold, 0.33, 0.197, 0.018, 0, 0, 0);
  for (const x of [-1, 1])
    box(envelope, ink, 0.19, 0.013, 0.01, x * 0.082, 0.046, 0.016).rotation.z =
      x * 0.52;
  const quote = group(monitor);
  sign(quote, "MOPS", 0.66, 0.16, 0, 0.168, 0.07);
  const bars = [0.1, 0.18, 0.12, 0.24, 0.19].map((h, i) =>
    box(quote, blue, 0.076, h, 0.015, -0.236 + i * 0.11, h / 2 - 0.208, 0.076),
  );
  const bracket = sign(
    quote,
    "↕",
    0.114,
    0.238,
    0.264,
    -0.05,
    0.09,
    "#fab536",
    "#21354b",
  );
  set.onTick = (t) => {
    const click = doe ? (t < 45 ? 39.47 : 59.73) : 57.13;
    mouse.position.y = 1.06 - 0.019 * Math.max(0, 1 - Math.abs(t - click) * 10);
    mail.visible = doe || (t >= 56.75 && t < 60);
    quote.visible = !mail.visible;
    const arrive = t < 45 ? 38.73 : 59.1;
    envelope.position.y = doe
      ? 0.77 * (1 - ease(t, arrive - 0.47, arrive))
      : 0.86 * ease(t, 57.13, 57.7);
    envelope.scale.setScalar(
      doe
        ? ease(t, arrive - 0.4, arrive) * (1 - ease(t, click, click + 0.28))
        : 1 - ease(t, 57.28, 57.7),
    );
    bars.forEach((b, i) => (b.visible = t >= 44.48 + i * 0.26));
    bracket.visible = t > 52;
    bracket.position.y = -0.09 + 0.073 * ease(t, 72.6, 73.13);
  };
  return set;
}
function road() {
  const set = exterior("road"),
    g = set.group,
    strip = group(g);
  box(strip, paper, 23, 0.18, 2, 0, 0.05, -0.81);
  for (let i = -7; i <= 7; i++)
    box(strip, paper, 0.74, 0.015, 0.08, i * 1.5, 0.006, 1.29);
  const stations = [gold, blue, red].map((color, i) => {
    const bay = group(strip, (i - 1) * 3.25, 0, -0.64);
    box(bay, ink, 0.17, 3, 0.16, -1, 1.54, -0.51);
    box(bay, ink, 0.17, 3, 0.16, 1, 1.54, -0.51);
    box(bay, color, 2.89, 0.23, 1.52, 0, 2.89, 0);
    box(bay, paper, 2.9, 0.065, 1.53, 0, 2.73, 0);
    box(bay, ink, 1.18, 1.08, 0.12, 0, 2.27, 0.16);
    box(bay, paper, 1.08, 1, 0.13, 0, 2.27, 0.18);
    logo(bay, i, 0.87, 0, 2.27, 0.257);
    box(bay, color, 1.02, 1.56, 0.5, 0, 0.92, 0);
    box(bay, ink, 0.88, 0.73, 0.05, 0, 1.24, 0.267);
    sign(bay, "₱ / L", 0.72, 0.25, 0, 1.45, 0.298);
    const bar = box(bay, gold, 0.53, 0.087, 0.033, 0, 1, 0.302);
    for (let n = 0; n < 3; n++)
      box(bay, paper, 0.06, 0.024, 0.032, -0.35, 1 + n * 0.12, 0.303);
    const hose = hoop(bay, ink, 0.32, 0.04, 0.58, 0.77, 0.03);
    hose.rotation.x = 0;
    hose.scale.y = 1.7;
    box(bay, ink, 0.135, 0.38, 0.15, 0.6, 1.16, 0.22).rotation.z = -0.24;
    return { bar, bay };
  });
  const car = group(g, 0, 0, 0.68);
  box(car, ink, 1.76, 0.34, 0.74, 0, 0.4, 0);
  box(car, mint, 1.82, 0.31, 0.76, 0, 0.45, 0);
  box(car, ink, 1.1, 0.445, 0.66, -0.06, 0.8, 0);
  box(car, blue, 1, 0.36, 0.025, -0.06, 0.8, 0.335);
  box(car, mint, 1.18, 0.075, 0.73, -0.06, 1.04, 0);
  box(car, ink, 0.055, 0.41, 0.035, -0.15, 0.8, 0.36);
  box(car, gold, 0.18, 0.106, 0.04, 0.79, 0.498, 0.384);
  box(car, red, 0.12, 0.13, 0.04, -0.84, 0.494, 0.384);
  box(car, ink, 0.13, 0.037, 0.03, 0.02, 0.528, 0.386);
  car.scale.setScalar(0.88);
  const head = group(car, 0.126, 0.801, 0.365);
  ball(head, ink, [0.151, 0.15, 0.04], [0, 0, 0]);
  ball(head, paint("#c77f58"), [0.137, 0.136, 0.038], [0, 0, 0.009]);
  ball(head, ink, [0.145, 0.073, 0.045], [0, 0.082, 0.01]);
  for (const x of [0.012, 0.091])
    ball(head, ink, [0.014, 0.024, 0.01], [x, 0, 0.052]);
  const wheels = [-0.58, 0.58].map((x) => {
    const w = group(car, x, 0.206, 0.39);
    cylinder(w, ink, 0.206, 0.206, 0.094, 0, 0, 0).rotation.x = pi / 2;
    cylinder(w, paper, 0.115, 0.115, 0.098, 0, 0, 0).rotation.x = pi / 2;
    box(w, blue, 0.154, 0.035, 0.018, 0, 0, 0.055);
    return w;
  });
  set.onTick = (t) => {
    const search = t > 26 && t < 34;
    const local = t > 76 ? t - 77.6666667 : t;
    const sweep = search
      ? ease(t, 28.83, 30.63)
      : ease(local, 2.04, 2.39) + ease(local, 2.59, 2.96);
    strip.position.x = 3.25 * (1 - (search ? 2 : 1) * sweep);
    car.position.x = search
      ? -0.63 + 1.15 * ease(t, 28.83, 31.29)
      : -0.41 + 0.49 * ease(local, -0.95, 1.23) + 0.38 * ease(local, 3, 3.73);
    head.rotation.z = 0.27 * ease(local, 0, 1.1) - 0.24 * ease(local, 3, 3.65);
    wheels.forEach(
      (w) => (w.rotation.z = (strip.position.x - car.position.x) / 0.206),
    );
    stations.forEach(({ bar, bay }, i) => {
      const at = search ? 29.03 + i * 0.8 : 0.17;
      bar.position.y =
        1 + 0.035 * i + 0.23 * ease(t > 76 ? -1 : t, at, at + 0.35);
      bay.position.y =
        0.12 *
        Math.sin(
          Math.PI * ease(local, [1.86, 2.3, 2.85][i], [2.2, 2.64, 3.18][i]),
        );
    });
  };
  return set;
}

// A wind-up miniature keeps the hypothetical closure separate from real brands.
function toy() {
  const set = stage("toy"),
    g = set.group;
  box(g, paint("#89c6bf"), 20, 15, 0.15, 0, 2, -3);
  box(g, paint("#c08a56"), 15, 0.2, 10, 0, -0.12, 0);
  cylinder(g, ink, 1.63, 1.7, 0.21, 0, 0.1, 0);
  cylinder(g, paper, 1.57, 1.59, 0.05, 0, 0.221, 0);
  box(g, red, 2.36, 0.2, 0.88, 0, 1.82, -0.44);
  box(g, paper, 2.4, 0.06, 0.89, 0, 1.694, -0.44);
  for (const x of [-1, 1]) box(g, ink, 0.09, 1.52, 0.09, x, 0.98, -0.68);
  const drums = [-0.65, 0, 0.65].map((x) => {
    box(g, mint, 0.51, 1.02, 0.44, x, 0.77, -0.32);
    box(g, ink, 0.444, 0.48, 0.035, x, 0.96, -0.083);
    return box(g, gold, 0.314, 0.085, 0.028, x, 0.84, -0.05);
  });
  const lever = group(g, 0, 0.44, 1.09);
  box(g, ink, 0.88, 0.17, 0.53, 0, 0.314, 1.09);
  cylinder(lever, ink, 0.038, 0.038, 0.65, 0, 0.325, 0);
  ball(lever, red, [0.145, 0.145, 0.145], [0, 0.65, 0]);
  const gate = group(g, -1.13, 0.79, 0.46);
  box(g, ink, 0.16, 0.64, 0.17, -1.13, 0.55, 0.46);
  box(gate, red, 2.27, 0.22, 0.115, 1.135, 0, 0);
  for (let j = 0; j < 7; j++)
    box(
      gate,
      paper,
      0.139,
      0.215,
      0.014,
      0.15 + 0.32 * j,
      0,
      0.061,
    ).rotation.z = -0.24;
  const lock = group(g, 0, 0.83, 0.62);
  hoop(lock, ink, 0.178, 0.045, 0, 0.143, 0).rotation.x = 0;
  box(lock, gold, 0.46, 0.328, 0.09, 0, -0.061, 0);
  ball(lock, ink, [0.042, 0.064, 0.025], [0, -0.065, 0.05]);
  set.onTick = (t) => {
    const pull = ease(t, 10.28, 11.1);
    lever.rotation.z = 0.84 - 1.68 * pull;
    drums.forEach((d) => (d.position.y = 0.84 + 0.251 * ease(t, 11.09, 11.52)));
    gate.rotation.z = 1.49 * (1 - ease(t, 12.36, 13.23));
    lock.scale.setScalar(Math.max(0.001, ease(t, 13.23, 13.46)));
  };
  return set;
}

export function buildSets() {
  return [
    driver("cab"),
    road(),
    toy(),
    station(),
    queue(),
    port(),
    office("market"),
    office("doe"),
    stage("compare"),
    stage("week"),
  ];
}

