import * as T from "three";
import { createLowPolyActor } from "../../../channels/unwritten-stories/characters/lowpoly-cast.js";
import { V, ease, mix } from "./player.js";

const materials = new Map();
const boxShape = new T.BoxGeometry(1, 1, 1);
export function matte(color) {
  if (!materials.has(color)) materials.set(color, new T.MeshStandardMaterial({ color, roughness: .89 }));
  return materials.get(color);
}
export function mesh(parent, geometry, color, x, y, z) {
  const object = new T.Mesh(geometry, color?.isMaterial ? color : matte(color));
  object.position.set(x, y, z);
  object.castShadow = true;
  object.receiveShadow = true;
  parent.add(object);
  return object;
}
export function box(parent, color, x, y, z, w, h, d) {
  const object = mesh(parent, boxShape, color, x, y, z);
  object.scale.set(w, h, d);
  return object;
}
export function group(parent, x = 0, y = 0, z = 0) {
  const item = new T.Group();
  parent.add(item);
  item.position.set(x, y, z);
  return item;
}
export function cylinder(parent, color, x, y, z, top, bottom, height, sides = 10) {
  return mesh(parent, new T.CylinderGeometry(top, bottom, height, sides), color, x, y, z);
}
export function ball(parent, color, x, y, z, w, h, d) {
  const item = mesh(parent, new T.IcosahedronGeometry(1, 1), color, x, y, z);
  item.scale.set(w, h, d);
  return item;
}
export function bulb(parent, x, y, z, color, power, distance = 5) {
  const light = new T.PointLight(color, power, distance);
  light.position.set(x, y, z);
  parent.add(light);
  return light;
}
export function scene(backdrop, floor, key = 0xffd7a5, fill = 0x9cbfdf) {
  const world = new T.Scene();
  world.background = new T.Color(backdrop);
  const ambient = new T.HemisphereLight(fill, 0x5a4031, 1.4);
  world.add(ambient);
  const light = new T.DirectionalLight(key, 2.45);
  light.position.set(-3.5, 6, 4);
  light.castShadow = true;
  light.shadow.mapSize.set(1024, 1024);
  light.shadow.camera.left = -7;
  light.shadow.camera.right = 7;
  light.shadow.camera.bottom = -6;
  light.shadow.camera.top = 6;
  light.shadow.normalBias = .027;
  world.add(light);
  box(world, floor, 0, -.075, 0, 21, .15, 19);
  return world;
}
export function boards(parent, colors, { width = 9, depth = 6, y = -.007, z = -.5, plank = .32 } = {}) {
  for (let x = -width / 2 + plank / 2, i = 0; x < width / 2; x += plank, i++) {
    box(parent, colors[i % colors.length], x, y, z, plank - .012, .022, depth);
  }
}
export function wall(parent, color, x, z, w, h = 3.5, d = .15) {
  return box(parent, color, x, h / 2, z, w, h, d);
}
export function plankDoor(parent, { x, z, color = 0x604535, label }) {
  const frame = group(parent, x, 0, z);
  box(frame, 0x262b29, .57, 2.21, 0, 1.22, .12, .13);
  for (const i of [-.06, 1.2]) box(frame, 0x262b29, i, 1.1, 0, .1, 2.23, .13);
  const hinge = group(frame);
  box(hinge, color, .567, 1.07, 0, 1.13, 2.14, .105);
  for (const h of [.57, 1.54]) box(hinge, color, .55, h, .07, .86, .58, .05);
  cylinder(hinge, 0xcfa369, .98, .99, .1, .038, .038, .12, 8).rotation.x = Math.PI / 2;
  if (label) sign(hinge, [label], { x: .57, y: 1.75, z: .108, w: .66, h: .19, bg: "#2b3634", fg: "#f4d9af" });
  return { hinge, frame };
}
export function table(parent, x, z, w, d, color = 0x805942, h = .8) {
  const obj = group(parent, x, 0, z);
  box(obj, color, 0, h, 0, w, .085, d);
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    box(obj, color, side * (w / 2 - .09), h / 2, end * (d / 2 - .09), .083, h, .083);
  }
  return obj;
}
export function chair(parent, x, z, color = 0x694231) {
  const obj = group(parent, x, 0, z);
  box(obj, color, 0, .46, 0, .48, .076, .49);
  box(obj, color, 0, .85, -.22, .48, .29, .08);
  for (const side of [-1, 1]) for (const end of [-1, 1]) {
    box(obj, color, side * .19, end > 0 ? .23 : .46, end * .19, .055, end > 0 ? .46 : .92, .055);
  }
  return obj;
}
export function cup(parent, color, x, y, z, cracked = false) {
  const item = group(parent, x, y, z);
  cylinder(item, color, 0, .078, 0, .073, .061, .145);
  cylinder(item, 0x42251c, 0, .15, 0, .057, .057, .004);
  mesh(item, new T.TorusGeometry(.046, .009, 5, 9), color, .078, .085, 0);
  if (cracked) {
    box(item, 0x403225, -.02, .106, .069, .005, .059, .005).rotation.z = -.2;
    box(item, 0x403225, -.01, .073, .069, .005, .022, .005).rotation.z = .4;
  }
  return item;
}
export function texture(width, height, paint) {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  paint(canvas.getContext("2d"), width, height);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}
export function picture(parent, map, x, y, z, w, h) {
  const object = mesh(parent, new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ map, toneMapped: false, side: T.DoubleSide }), x, y, z);
  object.castShadow = false;
  return object;
}
export function sign(parent, lines, { x, y, z, w, h, bg = "#e6d2a2", fg = "#2d2b27", font = 40, align = "center" }) {
  const map = texture(640, Math.round(640 * h / w), (ctx, sw, sh) => {
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, sw, sh);
    ctx.strokeStyle = fg;
    ctx.lineWidth = 3;
    ctx.strokeRect(10, 10, sw - 20, sh - 20);
    ctx.fillStyle = fg;
    ctx.textAlign = align;
    ctx.textBaseline = "middle";
    ctx.font = "600 " + font + "px system-ui";
    lines.forEach((line, i) => ctx.fillText(line, align === "left" ? 35 : sw / 2, sh * (i + 1) / (lines.length + 1), sw - 62));
  });
  return picture(parent, map, x, y, z, w, h);
}
export function phone(parent, x, y, z, width = .4) {
  const item = group(parent, x, y, z);
  const height = width * 1.88;
  box(item, 0x343d40, 0, 0, 0, width, height, .045);
  box(item, 0x080e16, 0, 0, .026, width * .96, height * .97, .006);
  const w = width * .89;
  const h = height * .87;
  const screen = picture(item, null, 0, 0, .032, w, h);
  screen.material.color.setHex(0x121c29);
  box(item, 0x566166, 0, height * .459, .032, width * .19, .006, .002);
  return { item, screen, w, h };
}
export function screenMap(phone, map) {
  const mat = phone.screen.material;
  if (mat.map !== map) {
    mat.map = map;
    mat.color.setHex(map ? 0xffffff : 0x121c29);
    mat.needsUpdate = true;
  }
}
export function display(width, height) {
  const canvas = document.createElement("canvas");
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.setSize(width, height, false);
  renderer.outputColorSpace = T.SRGBColorSpace;
  renderer.toneMapping = T.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.17;
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const camera = new T.PerspectiveCamera(36, width / height, .04, 60);
  return {
    map,
    render(world, pos, target, lens = 36) {
      camera.position.set(...pos);
      camera.lookAt(...target);
      camera.fov = lens;
      camera.updateProjectionMatrix();
      renderer.render(world, camera);
      map.needsUpdate = true;
    },
  };
}
export function character(parent, kind, appearance) {
  const cues = {};
  const actor = createLowPolyActor(parent, kind, 0, 0, 0, { appearance, performanceAt: () => cues });
  return {
    ...actor,
    act(t, x, z, angle, pose = {}, expressions = {}) {
      actor.root.visible = true;
      actor.root.position.set(x, 0, z);
      actor.root.rotation.y = angle;
      actor.root.updateMatrixWorld(true);
      Object.assign(cues, { alarm: 0, shock: 0, headTurn: 0, lookUp: 0, relief: 0, extraBlink: 0 }, expressions);
      const targets = (pose.reach ?? []).map(hand => hand && actor.root.localToWorld(V(...hand)));
      actor.pose(t, { ...pose, targets });
    },
  };
}
export function hide(...actors) {
  for (const actor of actors) actor.root.visible = false;
}
export function walk(actor, t, p, from, to, angle, pose = {}) {
  const u = ease(0, 1, p);
  actor.act(t, mix(from[0], to[0], u), mix(from[1], to[1], u), angle,
    { ...pose, walk: Math.hypot(to[0] - from[0], to[1] - from[1]) * u });
}
export function stick(actor, object, hand, offset = [0, -.04, 0]) {
  actor.arms[hand].hand.updateWorldMatrix(true, false);
  object.parent.updateWorldMatrix(true, false);
  const pos = actor.arms[hand].hand.getWorldPosition(V());
  object.position.copy(object.parent.worldToLocal(pos)).add(V(...offset));
}
