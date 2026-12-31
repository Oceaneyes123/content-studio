import * as THREE from "three";
import {
  addStylizedTree,
  Batch,
  batchScenery,
  buildInteriorRoom,
  contactShade,
  makeDocumentProp,
  makeFlipCounter,
  makeToonMaterial,
  paintedFinish,
  steamWisps,
  type StageSetHandle,
} from "../../engine";
import { cue } from "./cues";

const cube = new THREE.BoxGeometry();
const cyl = new THREE.CylinderGeometry(1, 1, 1, 18);

const toon = (color: string, extra?: Partial<Parameters<typeof makeToonMaterial>[0]>) =>
  makeToonMaterial({ color, blotch: 0.04, ...extra });

const mats = {
  smBlue: toon("#1f57a4"),
  smDeepBlue: toon("#163d75"),
  skyBlue: toon("#7cb4db"),
  frostCyan: toon("#7ad7f0"),
  coolSlate: toon("#50647a"),
  glass: new THREE.MeshToonMaterial({
    color: "#9ad1ed",
    transparent: true,
    opacity: 0.42,
    depthWrite: false,
  }),
  chalk: toon("#f7f6f2"),
  steel: paintedFinish("steel", 1.2),
  tile: paintedFinish("tile", 1.32),
  asphalt: paintedFinish("asphalt", 1.8),
  oak: paintedFinish("oak", 0.9),
  concrete: toon("#cfd3d8"),
  curb: toon("#e4e6e8"),
  darkFrame: toon("#2a3240"),
  rubber: toon("#1c2029"),
  shutter: toon("#95a3b3"),
  crateLight: toon("#d4a26a"),
  crateDark: toon("#b8824c"),
  gold: toon("#eab64f"),
  safetyYellow: toon("#f4c430"),
  red: toon("#c8434a"),
  amber: toon("#f2a93b"),
  green: toon("#2e8b67"),
  foliage: toon("#4d9152"),
  pot: toon("#786d80"),
  rope: toon("#b83546"),
  busBlue: toon("#2f6db3"),
  jeepYellow: toon("#edb94a"),
  carWhite: toon("#edf0f4"),
  carRed: toon("#c94a52"),
  carTeal: toon("#2e8f8b"),
};

function makeGroup(parent: THREE.Object3D, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}

function addBox(
  parent: THREE.Object3D,
  mat: THREE.Material,
  w: number,
  h: number,
  d: number,
  x = 0,
  y = 0,
  z = 0
) {
  const mesh = new THREE.Mesh(cube, mat);
  mesh.scale.set(w, h, d);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function addCyl(
  parent: THREE.Object3D,
  mat: THREE.Material,
  r: number,
  h: number,
  x = 0,
  y = 0,
  z = 0
) {
  const mesh = new THREE.Mesh(cyl, mat);
  mesh.scale.set(r, h, r);
  mesh.position.set(x, y, z);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

const ease = (t: number, a: number, b: number) => THREE.MathUtils.smootherstep(t, a, b);

/** High-contrast analog clock with hour, minute, and ticking second hand. */
function makeAnalogClock(radius = 0.44): {
  group: THREE.Group;
  setTime: (hour: number, minute: number, second?: number) => void;
} {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, 512, 512);
  ctx.beginPath();
  ctx.arc(256, 256, 238, 0, Math.PI * 2);
  ctx.fillStyle = "#fafcff";
  ctx.fill();
  ctx.lineWidth = 22;
  ctx.strokeStyle = "#16263d";
  ctx.stroke();

  for (let i = 0; i < 60; i++) {
    const a = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const isQuarter = i % 15 === 0;
    const r0 = isQuarter ? 164 : isHour ? 182 : 204;
    const r1 = 220;
    ctx.strokeStyle = isQuarter ? "#1f57a4" : isHour ? "#1c2636" : "#8996a8";
    ctx.lineWidth = isQuarter ? 18 : isHour ? 11 : 4;
    ctx.beginPath();
    ctx.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
    ctx.lineTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
    ctx.stroke();
  }

  // Bold 12 / 3 / 6 / 9 numerals for instant phone-size legibility
  ctx.fillStyle = "#16263d";
  ctx.font = "900 58px Arial, sans-serif";
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.fillText("12", 256, 122);
  ctx.fillText("3", 392, 260);
  ctx.fillText("6", 256, 396);
  ctx.fillText("9", 122, 260);

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;

  const group = new THREE.Group();
  const rim = new THREE.Mesh(
    new THREE.CylinderGeometry(radius + 0.055, radius + 0.055, 0.12, 32),
    mats.smDeepBlue
  );
  rim.rotation.x = Math.PI / 2;
  group.add(rim);

  const face = new THREE.Mesh(
    new THREE.CircleGeometry(radius, 32),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
  face.position.z = 0.066;
  group.add(face);

  const handMat = toon("#161922");
  const hourPivot = makeGroup(group, 0, 0, 0.078);
  addBox(hourPivot, handMat, radius * 0.12, radius * 0.48, 0.02, 0, radius * 0.2, 0);

  const minPivot = makeGroup(group, 0, 0, 0.088);
  addBox(minPivot, toon("#1f57a4"), radius * 0.085, radius * 0.68, 0.02, 0, radius * 0.31, 0);

  const secPivot = makeGroup(group, 0, 0, 0.098);
  addBox(secPivot, mats.red, radius * 0.036, radius * 0.8, 0.015, 0, radius * 0.34, 0);

  const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.048, 14), mats.gold);
  pin.rotation.x = Math.PI / 2;
  pin.position.z = 0.106;
  group.add(pin);

  const setTime = (hour: number, minute: number, second = 0) => {
    const sAngle = (second / 60) * Math.PI * 2;
    const mAngle = ((minute + second / 60) / 60) * Math.PI * 2;
    const hAngle = (((hour % 12) + minute / 60) / 12) * Math.PI * 2;
    secPivot.rotation.z = -sAngle;
    minPivot.rotation.z = -mAngle;
    hourPivot.rotation.z = -hAngle;
  };
  setTime(9, 45, 0);
  return { group, setTime };
}

function makeCanvasPanel(
  widthM: number,
  heightM: number,
  draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void
): THREE.Mesh {
  const c = document.createElement("canvas");
  c.width = 512;
  c.height = 512;
  draw(c.getContext("2d")!, 512, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  return new THREE.Mesh(
    new THREE.PlaneGeometry(widthM, heightM),
    new THREE.MeshBasicMaterial({ map: tex, toneMapped: false })
  );
}

function makeParolLantern(radius = 0.34): THREE.Group {
  const grp = new THREE.Group();
  const ring = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.026, 10, 28), mats.gold);
  grp.add(ring);

  const starShape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const a = (i * Math.PI) / 5 - Math.PI / 2;
    const r = i % 2 === 0 ? radius * 0.94 : radius * 0.42;
    if (i === 0) starShape.moveTo(Math.cos(a) * r, Math.sin(a) * r);
    else starShape.lineTo(Math.cos(a) * r, Math.sin(a) * r);
  }
  starShape.closePath();
  const starGeo = new THREE.ExtrudeGeometry(starShape, { depth: 0.08, bevelEnabled: false });
  starGeo.translate(0, 0, -0.04);
  const star = new THREE.Mesh(starGeo, toon("#f8d66d"));
  grp.add(star);

  for (const sx of [-0.14, 0.14]) {
    addBox(grp, mats.red, 0.06, 0.24, 0.02, sx, -radius - 0.1, 0);
  }
  return grp;
}

/** Set 1: Sunlit concrete mall entrance plaza with front-mounted SM sign + live analog clock. */
export function buildMallEntrance(): StageSetHandle {
  const group = new THREE.Group();
  const staticGroup = makeGroup(group);

  // Sidewalk plaza & distant street
  addBox(staticGroup, mats.tile, 16, 0.2, 10, 0, -0.1, 2.0);
  addBox(staticGroup, mats.curb, 16, 0.14, 0.35, 0, -0.02, 5.4);
  addBox(staticGroup, mats.asphalt, 24, 0.2, 6, 0, -0.22, 8.4);

  // Interior glimpse behind glass (warm-bright lit lobby depth)
  addBox(staticGroup, toon("#eef3f7"), 8.2, 0.14, 4.4, 0, -0.04, -3.2);
  addBox(staticGroup, toon("#edf2f7"), 8.4, 4.4, 0.2, 0, 2.2, -5.2);
  addBox(staticGroup, toon("#e2e8f0"), 0.24, 4.4, 4.6, -4.1, 2.2, -3.1);
  addBox(staticGroup, toon("#e2e8f0"), 0.24, 4.4, 4.6, 4.1, 2.2, -3.1);
  addBox(staticGroup, toon("#f5f8fc"), 8.4, 0.2, 4.6, 0, 4.35, -3.1);
  addBox(staticGroup, toon("#c5d2df"), 2.1, 1.5, 0.2, -2.0, 2.2, -4.6);
  addBox(staticGroup, toon("#6288b5"), 1.5, 1.1, 0.45, 1.9, 0.55, -4.3);

  // Exterior facade framing glass double doors
  addBox(staticGroup, mats.smBlue, 4.6, 4.8, 0.42, -4.2, 2.4, -1.1);
  addBox(staticGroup, mats.smBlue, 4.6, 4.8, 0.42, 4.2, 2.4, -1.1);
  addBox(staticGroup, mats.chalk, 4.0, 1.55, 0.38, 0, 3.88, -1.1);
  addBox(staticGroup, mats.smDeepBlue, 13.0, 0.55, 0.52, 0, 4.85, -1.0);

  // Overhanging canopy with taller front fascia so SM sign + clock sit CLEARLY in camera view!
  addBox(staticGroup, mats.chalk, 6.8, 0.26, 2.55, 0, 3.24, -0.05);
  addBox(staticGroup, mats.smBlue, 6.9, 0.96, 0.22, 0, 3.74, 1.24);
  addBox(staticGroup, mats.chalk, 7.0, 0.12, 0.28, 0, 4.24, 1.24);
  for (const sx of [-2.95, 2.95]) {
    addBox(staticGroup, mats.chalk, 0.34, 3.16, 0.34, sx, 1.58, 0.95);
    addBox(staticGroup, mats.smBlue, 0.42, 0.24, 0.42, sx, 0.12, 0.95);
  }

  // Doorway frame mullions
  addBox(staticGroup, mats.darkFrame, 0.12, 3.1, 0.18, -1.94, 1.55, -1.05);
  addBox(staticGroup, mats.darkFrame, 0.12, 3.1, 0.18, 1.94, 1.55, -1.05);
  addBox(staticGroup, mats.darkFrame, 4.0, 0.12, 0.18, 0, 3.06, -1.05);
  addBox(staticGroup, mats.darkFrame, 0.1, 3.1, 0.16, -1.32, 1.55, -1.05);
  addBox(staticGroup, mats.darkFrame, 0.1, 3.1, 0.16, 1.32, 1.55, -1.05);

  // Flanking planters
  for (const sx of [-2.6, 2.6]) {
    addCyl(staticGroup, mats.pot, 0.34, 0.48, sx, 0.24, 0.18);
    const bush = new THREE.Mesh(new THREE.IcosahedronGeometry(0.42, 1), mats.foliage);
    bush.position.set(sx, 0.68, 0.18);
    bush.scale.set(1.05, 0.85, 1.0);
    bush.castShadow = true;
    staticGroup.add(bush);
  }

  const treeBatch = new Batch();
  addStylizedTree(treeBatch, group, -5.8, -0.4, 1.05, "#4c8f52");
  addStylizedTree(treeBatch, group, 5.9, -0.2, 0.98, "#569c58");
  treeBatch.flush(group);

  batchScenery(staticGroup);

  // Front-mounted SM emblem sign (aspect-matched 1024x384 canvas, clear of the clock rim!)
  const signTex = (() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 384;
    const ctx = c.getContext("2d")!;
    ctx.fillStyle = "#1f57a4";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = "#ffffff";
    ctx.beginPath();
    ctx.arc(204, 192, 138, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#1f57a4";
    ctx.font = "900 138px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SM", 204, 200);
    ctx.fillStyle = "#ffffff";
    ctx.font = "900 148px Arial, sans-serif";
    ctx.textAlign = "left";
    ctx.fillText("MALL", 386, 202);
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
  })();
  const signPanel = new THREE.Mesh(
    new THREE.PlaneGeometry(1.64, 0.62),
    new THREE.MeshBasicMaterial({ map: signTex, toneMapped: false })
  );
  signPanel.position.set(-0.52, 3.74, 1.37);
  group.add(signPanel);

  // Front-mounted live analog clock (NOW unoccluded on canopy fascia!)
  const clock = makeAnalogClock(0.46);
  clock.group.position.set(1.12, 3.74, 1.34);
  group.add(clock.group);

  // Holiday parol lantern hanging in clear view during Shot 8
  const parol = makeParolLantern(0.38);
  parol.position.set(-0.98, 2.66, 0.52);
  group.add(parol);

  // Animated glass sliding double doors
  const leftDoor = makeGroup(group, -0.64, 0, -1.05);
  const rightDoor = makeGroup(group, 0.64, 0, -1.05);
  for (const [door, handleSide] of [
    [leftDoor, 1],
    [rightDoor, -1],
  ] as const) {
    addBox(door, mats.darkFrame, 1.26, 0.1, 0.08, 0, 2.94, 0);
    addBox(door, mats.darkFrame, 1.26, 0.14, 0.08, 0, 0.07, 0);
    addBox(door, mats.darkFrame, 0.08, 2.96, 0.08, -0.6, 1.48, 0);
    addBox(door, mats.darkFrame, 0.08, 2.96, 0.08, 0.6, 1.48, 0);
    const glassPane = new THREE.Mesh(cube, mats.glass);
    glassPane.scale.set(1.16, 2.78, 0.03);
    glassPane.position.set(0, 1.5, 0);
    door.add(glassPane);
    addCyl(door, mats.steel, 0.025, 0.56, handleSide * 0.44, 1.12, 0.08);
  }

  // Flip plaque mounted cleanly above guard's shoulder: 10:00 (Shot 1 & 9) / 11:00 (Shot 8)
  const doorPlaque = makeFlipCounter({
    title: "OPEN",
    bgHex: "#1c365c",
    cardHex: "#f9fafb",
    textHex: "#162030",
    widthM: 0.78,
    heightM: 0.48,
  });
  doorPlaque.setValue("10", "00", 1);
  doorPlaque.group.position.set(0.98, 2.16, -0.88);
  group.add(doorPlaque.group);

  // Stanchion posts & velvet rope tucked near doorway threshold
  const stanchionGroup = makeGroup(group);
  for (const sx of [-0.95, 0.95]) {
    addCyl(stanchionGroup, mats.gold, 0.13, 0.04, sx, 0.02, -0.58);
    addCyl(stanchionGroup, mats.gold, 0.028, 0.92, sx, 0.46, -0.58);
  }
  const rope = new THREE.Mesh(
    new THREE.TubeGeometry(
      new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(-0.95, 0.84, -0.58),
        new THREE.Vector3(0, 0.66, -0.58),
        new THREE.Vector3(0.95, 0.84, -0.58)
      ),
      16,
      0.026,
      8,
      false
    ),
    mats.rope
  );
  stanchionGroup.add(rope);

  contactShade(group, -2.6, 0.0, 0.18, 1.0, 1.0);
  contactShade(group, 2.6, 0.0, 0.18, 1.0, 1.0);
  contactShade(group, 0, 0.0, -0.95, 3.2, 0.8);

  // Teaser crates crossing behind locked glass in Shot 1
  const behindCrate = makeGroup(group, -1.6, 0, -2.65);
  addBox(behindCrate, mats.crateDark, 0.72, 0.56, 0.62, 0, 0.42, 0);
  addBox(behindCrate, mats.crateLight, 0.58, 0.46, 0.52, 0.02, 0.93, -0.02);
  addBox(behindCrate, toon("#3a424d"), 0.84, 0.1, 0.72, 0, 0.12, 0);

  // Cool AC mist wisps wafting out when doors open in Shot 9
  const acMist = steamWisps(group, 8);
  acMist.forEach((s) => {
    s.material.color.set("#d8f3ff");
  });

  const doorSignSocket = new THREE.Object3D();
  doorSignSocket.position.set(0.84, 1.98, -0.8);
  group.add(doorSignSocket);

  const doorHandleSocket = new THREE.Object3D();
  doorHandleSocket.position.set(-0.22, 1.12, -0.92);
  group.add(doorHandleSocket);

  return {
    id: "mall_entrance",
    group,
    sockets: {
      door_sign_socket: doorSignSocket,
      door_handle_socket: doorHandleSocket,
    },
    practicals: [],
    onTick: (t) => {
      const teaseP = ease(t, 0.8, 5.4);
      behindCrate.position.x = -1.75 + teaseP * 3.5;

      parol.visible = t >= cue.s8_mmda && t < cue.s9_payoff;
      parol.rotation.z = Math.sin(t * 2.4) * 0.08;

      if (t >= cue.s8_mmda && t < cue.s9_payoff) {
        // Flip 10:00 -> 11:00 smoothly & sweep clock hand from 10:00 -> 11:00
        const flipU = THREE.MathUtils.clamp((t - (cue.s8_mmda + 2.6)) / 0.55, 0, 1);
        doorPlaque.setValue(flipU < 0.5 ? "10" : "11", "00", flipU < 0.5 ? 1 - flipU * 2 : (flipU - 0.5) * 2);
        const sweepMin = THREE.MathUtils.lerp(0, 60, ease(t, cue.s8_mmda + 1.8, cue.s8_mmda + 3.6));
        clock.setTime(10, sweepMin, (t * 8) % 60);
        leftDoor.position.x = -0.64;
        rightDoor.position.x = 0.64;
        stanchionGroup.visible = true;
        acMist.forEach((s) => {
          s.visible = false;
        });
      } else if (t >= cue.s9_payoff) {
        doorPlaque.setValue("10", "00", 1);
        const openP = ease(t, cue.s9_payoff + 1.8, cue.s9_payoff + 3.4);
        const min = THREE.MathUtils.lerp(56, 60, ease(t, cue.s9_payoff, cue.s9_payoff + 1.8));
        clock.setTime(9, min, Math.floor(t * 2) % 60);
        leftDoor.position.x = -0.64 - openP * 1.1;
        rightDoor.position.x = 0.64 + openP * 1.1;
        stanchionGroup.visible = openP < 0.3;
        acMist.forEach((s, i) => {
          s.visible = openP > 0.25;
          const phase = (t * 0.65 + i * 0.16) % 1;
          s.position.set(Math.sin(i * 2.1 + t) * 0.62, 0.35 + phase * 1.65, -0.95 + phase * 1.55);
          const sc = (0.48 + phase * 0.85) * openP;
          s.scale.set(sc, sc * 0.72, 1);
        });
      } else {
        // Shot 1: 9:45 with briskly ticking second hand
        clock.setTime(9, 45 + (t / 5.9) * 1.0, (t * 4) % 60);
        doorPlaque.setValue("10", "00", 1);
        leftDoor.position.x = -0.64;
        rightDoor.position.x = 0.64;
        stanchionGroup.visible = true;
        acMist.forEach((s) => {
          s.visible = false;
        });
      }
    },
  };
}

/** Builds either the active morning-prep atrium or the empty 7:30 AM atrium (no actors!). */
function buildMallInteriorVariant(id: string, isEmptyVariant: boolean): StageSetHandle {
  const group = new THREE.Group();
  const staticGroup = makeGroup(group);

  // Polished tile atrium floor & bright neutral walls
  addBox(staticGroup, mats.tile, 14, 0.2, 12, 0, -0.1, 0);
  addBox(staticGroup, toon("#edf2f7"), 14, 5.2, 0.25, 0, 2.6, -4.6);
  addBox(staticGroup, toon("#e2e8f0"), 0.25, 5.2, 12, -6.8, 2.6, 0);
  addBox(staticGroup, toon("#e2e8f0"), 0.25, 5.2, 12, 6.8, 2.6, 0);

  // Vaulted ceiling beams + bright overhead skylight strips
  addBox(staticGroup, toon("#d8e1eb"), 14, 0.22, 12, 0, 5.25, 0);
  for (const bx of [-4.2, -1.4, 1.4, 4.2]) {
    addBox(staticGroup, mats.smBlue, 0.3, 0.34, 11.4, bx, 5.05, 0);
  }
  const skylightMat = new THREE.MeshBasicMaterial({ color: isEmptyVariant ? "#d8eeff" : "#f2f8ff" });
  const skylight = new THREE.Mesh(cube, skylightMat);
  skylight.scale.set(5.2, 0.08, 9.2);
  skylight.position.set(0, 5.14, 0);
  staticGroup.add(skylight);

  // Bright, well-lit tenant bays along back wall (no dark cave interiors!)
  const bayXs = [-3.8, -1.2, 1.4];
  const shopBgColors = ["#f6efe4", "#e7f3f0", "#f4ebf0"];
  const shelfColors = ["#e89a64", "#5aa897", "#7c94c4"];
  for (const [i, bx] of bayXs.entries()) {
    const fascia = [mats.smBlue, mats.green, mats.red][i % 3];
    addBox(staticGroup, mats.darkFrame, 2.24, 2.85, 0.22, bx, 1.425, -4.38);
    addBox(staticGroup, fascia, 2.38, 0.48, 0.32, bx, 3.06, -4.32);
    // Lit interior display wall + shelf silhouettes
    const shopBack = new THREE.Mesh(cube, new THREE.MeshBasicMaterial({ color: shopBgColors[i] }));
    shopBack.scale.set(2.02, 2.55, 0.12);
    shopBack.position.set(bx, 1.28, -4.46);
    staticGroup.add(shopBack);
    for (let s = 0; s < 3; s++) {
      addBox(staticGroup, mats.chalk, 1.55, 0.08, 0.22, bx, 0.72 + s * 0.62, -4.36);
      for (let p = -1; p <= 1; p++) {
        addBox(staticGroup, toon(shelfColors[(i + s + p + 3) % 3]), 0.26, 0.3, 0.16, bx + p * 0.45, 0.91 + s * 0.62, -4.34);
      }
    }
  }

  // HVAC ceiling diffuser vents
  for (const vx of [-2.4, 0.0, 2.4]) {
    addBox(staticGroup, mats.coolSlate, 1.25, 0.2, 0.62, vx, 4.72, -1.8);
    addBox(staticGroup, mats.frostCyan, 1.05, 0.08, 0.44, vx, 4.6, -1.8);
  }

  // Prominent Hero Escalator Bank (exact right-handed slope: +theta tilts +Z DOWN, -Z UP!)
  const zBot = 1.85;
  const yBot = 0.08;
  const zTop = -2.15;
  const yTop = 2.18;
  const escRun = zBot - zTop; // 4.00m
  const escRise = yTop - yBot; // 2.10m
  const escSlopeLen = Math.hypot(escRun, escRise);
  const escMidZ = (zBot + zTop) * 0.5; // -0.15m
  const escMidY = (yBot + yTop) * 0.5; // 1.13m
  const slopeAngle = Math.atan2(escRise, escRun); // +0.4835 rad!

  const escGroup = makeGroup(group, isEmptyVariant ? 0.65 : 3.55, 0, isEmptyVariant ? -0.45 : -1.2);
  escGroup.rotation.y = isEmptyVariant ? -0.62 : -0.45;

  const escStatic = makeGroup(escGroup);
  // Bottom landing comb plate (flush on floor) & top mezzanine slab supported on twin columns
  addBox(escStatic, mats.coolSlate, 1.82, 0.08, 0.85, 0, 0.04, 2.25);
  addBox(escStatic, mats.steel, 1.54, 0.03, 0.34, 0, 0.085, 1.98);
  addBox(escStatic, mats.coolSlate, 1.96, 0.28, 1.35, 0, yTop - 0.14, zTop - 0.62);
  addBox(escStatic, mats.steel, 1.54, 0.03, 0.34, 0, yTop + 0.015, zTop - 0.08);
  for (const sx of [-0.78, 0.78]) {
    addBox(escStatic, mats.chalk, 0.24, yTop - 0.2, 0.24, sx, (yTop - 0.2) * 0.5, zTop - 0.88);
    // Mezzanine upper glass railing
    const topRailGlass = new THREE.Mesh(cube, mats.glass);
    topRailGlass.scale.set(0.05, 0.78, 0.86);
    topRailGlass.position.set(sx, yTop + 0.42, zTop - 0.78);
    escStatic.add(topRailGlass);
  }

  // Structural truss deck cleanly UNDERNEATH the steps (zero cross-intersection!)
  const truss = addBox(escStatic, mats.coolSlate, 1.72, 0.54, escSlopeLen + 0.18, 0, escMidY - 0.42, escMidZ);
  truss.rotation.x = slopeAngle;
  // Side brushed-steel trim skirts flanking the steps + sloped glass balustrades + continuous handrails
  for (const sx of [-0.78, 0.78]) {
    const skirt = addBox(escStatic, mats.steel, 0.14, 0.46, escSlopeLen + 0.16, sx, escMidY - 0.08, escMidZ);
    skirt.rotation.x = slopeAngle;

    const glassRail = new THREE.Mesh(cube, mats.glass);
    glassRail.scale.set(0.05, 0.76, escSlopeLen + 0.05);
    glassRail.position.set(sx, escMidY + 0.52, escMidZ);
    glassRail.rotation.x = slopeAngle;
    escStatic.add(glassRail);

    const rail = addBox(escStatic, mats.rubber, 0.14, 0.1, escSlopeLen + 0.08, sx, escMidY + 0.92, escMidZ);
    rail.rotation.x = slopeAngle;

    // Horizontal handrail returns + rounded drum caps at bottom & top landings
    addBox(escStatic, mats.rubber, 0.14, 0.1, 0.58, sx, yBot + 0.92, zBot + 0.28);
    addBox(escStatic, mats.steel, 0.12, 0.9, 0.52, sx, yBot + 0.45, zBot + 0.3);
    const botCap = addCyl(escStatic, mats.rubber, 0.12, 0.14, sx, yBot + 0.86, zBot + 0.56);
    botCap.rotation.z = Math.PI / 2;

    addBox(escStatic, mats.rubber, 0.14, 0.1, 0.56, sx, yTop + 0.92, zTop - 0.28);
    const topCap = addCyl(escStatic, mats.rubber, 0.12, 0.14, sx, yTop + 0.86, zTop - 0.56);
    topCap.rotation.z = Math.PI / 2;
  }

  // Green UP arrow sign mounted neatly on front-left balustrade end housing
  const arrowSign = makeCanvasPanel(0.42, 0.42, (ctx, w, h) => {
    ctx.fillStyle = "#162030";
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#39e68d";
    ctx.beginPath();
    ctx.moveTo(256, 86);
    ctx.lineTo(410, 286);
    ctx.lineTo(318, 286);
    ctx.lineTo(318, 424);
    ctx.lineTo(194, 424);
    ctx.lineTo(194, 286);
    ctx.lineTo(102, 286);
    ctx.closePath();
    ctx.fill();
  });
  arrowSign.position.set(-0.78, 0.54, zBot + 0.69);
  escGroup.add(arrowSign);

  // Batch static atrium & escalator truss meshes to stay well under draw-call target
  batchScenery(staticGroup);
  batchScenery(escStatic);

  // Atrium clock (positioned cleanly above escalator/bay junction so 7:30 reads in Shot 5!)
  const atriumClock = makeAnalogClock(0.5);
  atriumClock.group.position.set(isEmptyVariant ? -0.45 : -0.1, isEmptyVariant ? 3.55 : 3.38, -4.18);
  group.add(atriumClock.group);

  // Animated roll-up metal shutters
  const shutters = bayXs.map((bx) => {
    const s = makeGroup(group, bx, 0, -4.31);
    addBox(s, mats.shutter, 2.02, 2.55, 0.08, 0, 1.28, 0);
    return s;
  });

  // 12 Solid L-Shaped Escalator Steps (tread + yellow safety nosing + vertical riser)
  const stepCount = 12;
  const escSteps = Array.from({ length: stepCount }, () => {
    const st = makeGroup(escGroup);
    addBox(st, mats.steel, 1.38, 0.05, 0.36, 0, 0.0, 0.0);
    addBox(st, mats.safetyYellow, 1.38, 0.042, 0.06, 0, 0.015, 0.16);
    addBox(st, mats.darkFrame, 1.38, 0.22, 0.045, 0, -0.11, 0.165);
    return st;
  });
  // Moving yellow handrail markers aligned strictly on TOP of the sloped handrail
  const handrailMarkers = Array.from({ length: 10 }, (_, i) => {
    const side = i % 2 === 0 ? -0.78 : 0.78;
    const m = addBox(escGroup, mats.safetyYellow, 0.17, 0.04, 0.16, side, 0, 0);
    m.rotation.x = slopeAngle;
    return { mesh: m, side, idx: Math.floor(i / 2) };
  });

  // Active-atrium props (hidden on empty 7:30 AM variant!)
  const dolly = makeGroup(group, -2.5, 0, -1.65);
  addBox(dolly, mats.darkFrame, 0.92, 0.1, 0.72, 0, 0.14, 0);
  for (const wx of [-0.34, 0.34]) {
    for (const wz of [-0.24, 0.24]) {
      const wheel = addCyl(dolly, mats.darkFrame, 0.09, 0.07, wx, 0.09, wz);
      wheel.rotation.x = Math.PI / 2;
    }
  }
  addBox(dolly, mats.steel, 0.06, 1.05, 0.64, -0.44, 0.64, 0);
  addBox(dolly, mats.crateDark, 0.66, 0.48, 0.56, 0.05, 0.44, 0);
  addBox(dolly, mats.crateLight, 0.54, 0.42, 0.48, 0.02, 0.89, 0.02);
  dolly.visible = !isEmptyVariant;

  const dollyHandleSocket = new THREE.Object3D();
  dollyHandleSocket.position.set(-0.44, 1.02, 0.0);
  dolly.add(dollyHandleSocket);

  const broom = makeGroup(group, -2.0, 0, 0.2);
  addBox(broom, mats.oak, 0.54, 0.09, 0.12, 0, 0.05, 0);
  addBox(broom, mats.gold, 0.52, 0.06, 0.1, 0, 0.02, 0);
  const broomPole = addCyl(broom, mats.oak, 0.026, 1.38, 0, 0.72, 0);
  broomPole.rotation.z = -0.18;
  broom.visible = !isEmptyVariant;

  const broomSocket = new THREE.Object3D();
  broomSocket.position.set(-0.18, 1.04, 0.0);
  broom.add(broomSocket);

  const briefingBoard = makeDocumentProp({
    title: "PREP",
    lines: ["• DELIVERY", "• RESTOCK", "• MOP FLOOR", "• BRIEFING"],
    stampText: "10:00",
    stampColor: "#1f57a4",
    clipboard: true,
    widthM: 0.46,
    heightM: 0.58,
  });
  briefingBoard.position.set(1.25, 1.36, -1.65);
  briefingBoard.visible = !isEmptyVariant;
  group.add(briefingBoard);
  const briefingBoardSocket = new THREE.Object3D();
  briefingBoardSocket.position.set(1.12, 1.24, -1.55);
  group.add(briefingBoardSocket);

  // Cool AC air ribbons flowing down from overhead vents
  const acAir = steamWisps(group, isEmptyVariant ? 14 : 9);
  acAir.forEach((s) => {
    s.material.color.set("#b6ebff");
  });

  contactShade(group, isEmptyVariant ? 0.55 : 3.55, 0, isEmptyVariant ? -0.9 : -1.5, 2.2, 4.6);

  return {
    id,
    group,
    sockets: isEmptyVariant
      ? {}
      : {
          dolly_handle_socket: dollyHandleSocket,
          broom_socket: broomSocket,
          briefing_board_socket: briefingBoardSocket,
        },
    practicals: [],
    onTick: (t) => {
      atriumClock.setTime(isEmptyVariant ? 7 : 9, isEmptyVariant ? 30 : 45, (t * 6) % 60);

      shutters.forEach((sh, i) => {
        if (isEmptyVariant) {
          sh.position.y = 0.0;
        } else {
          const openU = ease(t, cue.s2_reveal + i * 0.4, cue.s2_reveal + 3.0 + i * 0.4);
          sh.position.y = 0.78 + openU * 1.48;
        }
      });

      if (!isEmptyVariant) {
        if (t < cue.s3_prep) {
          const p = ease(t, cue.s2_reveal + 0.3, cue.s3_prep);
          dolly.position.set(-2.6 + p * 2.1, 0, -1.65);
        } else {
          const p = ease(t, cue.s3_prep, cue.s3_prep + 6.0);
          dolly.position.set(-0.5 + p * 1.1, 0, -1.65);
        }
        broom.visible = t >= cue.s3_prep;
        broom.position.set(-2.15 + Math.sin(t * 2.8) * 0.42, 0, 0.25);
        broom.rotation.z = Math.sin(t * 2.8) * 0.08;
        briefingBoard.visible = t >= cue.s3_prep;
      }

      // Smoothly ascending solid L-shaped escalator steps & aligned yellow handrail markers!
      const escSpeed = isEmptyVariant ? 0.34 : 0.22;
      escSteps.forEach((step, i) => {
        const phase = (i / stepCount + t * escSpeed) % 1;
        step.position.set(0, yBot + phase * escRise, zBot - phase * escRun);
        const edgeFade = Math.min(phase * 14, (1 - phase) * 14, 1);
        step.scale.set(1, Math.max(0.05, edgeFade), 1);
      });
      handrailMarkers.forEach(({ mesh, side, idx }) => {
        const phase = (idx / 5 + t * escSpeed) % 1;
        mesh.position.set(side, yBot + 0.98 + phase * escRise, zBot - phase * escRun);
      });

      // Cold AC wisps blast downward strongly in empty Shot 5!
      acAir.forEach((s, i) => {
        const vx = [-2.4, 0.0, 2.4][i % 3];
        const phase = (t * (isEmptyVariant ? 0.92 : 0.65) + i * 0.14) % 1;
        s.position.set(vx + Math.sin(t * 2.2 + i) * 0.3, 4.5 - phase * 2.5, -1.8 + Math.cos(i) * 0.25);
        const sc = (isEmptyVariant ? 0.78 : 0.52) + phase * 0.48;
        s.scale.set(sc, sc * 1.35, 1);
      });
    },
  };
}

/** Set 3: Industrial HVAC chiller & electrical control room with UNOBSTRUCTED animated electric gauge! */
export function buildPowerRoom(): StageSetHandle {
  const group = new THREE.Group();
  const practicals: StageSetHandle["practicals"] = [];

  const { batch } = buildInteriorRoom(group, practicals, {
    width: 6.4,
    depth: 5.8,
    height: 4.0,
    floorStyle: "checker",
    wallColor: "#cbd4dc",
    dadoColor: "#46586b",
    hasBackWindow: true,
    pendantLampPos: [0, 3.25, 0.2],
    pendantColor: "#f0f5fa",
    pendantIntensity: 1.6,
  });

  // Towering HVAC Chiller tank on LEFT side, pipes routed BEHIND/ABOVE meter (zero dial occlusion!)
  batch.cyl(mats.smBlue, 0.62, 0.62, 2.35, -1.72, 1.25, -1.75, 20);
  batch.cyl(mats.steel, 0.66, 0.66, 0.18, -1.72, 2.42, -1.75, 20);
  batch.cyl(mats.steel, 0.66, 0.66, 0.18, -1.72, 0.18, -1.75, 20);
  // Vertical riser off to the far left (-1.72) up to ceiling, horizontal run high at y=3.18 behind meter!
  batch.cyl(mats.frostCyan, 0.14, 0.14, 1.0, -1.72, 2.85, -1.75, 12);
  batch.cyl(mats.frostCyan, 0.14, 0.14, 3.8, 0.1, 3.22, -2.05, 12, 0, 0, Math.PI / 2);
  // Electrical breaker cabinet on RIGHT
  batch.box(mats.coolSlate, 1.15, 1.75, 0.42, 1.48, 1.18, -1.85);
  batch.flush(group);

  // Oversized UNOBSTRUCTED electric meter & load gauge housing
  const meterGrp = makeGroup(group, -0.05, 1.72, -1.62);
  addBox(meterGrp, mats.darkFrame, 1.68, 1.72, 0.34, 0, 0, 0);

  const meterFace = makeCanvasPanel(1.48, 1.48, (ctx, w, h) => {
    ctx.fillStyle = "#f7fafd";
    ctx.fillRect(0, 0, w, h);

    // Subtle concentric backing arc
    ctx.strokeStyle = "#d9e2ec";
    ctx.lineWidth = 48;
    ctx.beginPath();
    ctx.arc(256, 266, 178, Math.PI * 0.82, Math.PI * 2.18);
    ctx.stroke();

    // Green safe zone
    ctx.strokeStyle = "#2e8b67";
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.arc(256, 266, 178, Math.PI * 0.82, Math.PI * 1.32);
    ctx.stroke();
    // Amber caution zone
    ctx.strokeStyle = "#f2a93b";
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.arc(256, 266, 178, Math.PI * 1.32, Math.PI * 1.66);
    ctx.stroke();
    // Red overload zone
    ctx.strokeStyle = "#d93842";
    ctx.lineWidth = 40;
    ctx.beginPath();
    ctx.arc(256, 266, 178, Math.PI * 1.66, Math.PI * 2.18);
    ctx.stroke();

    // Crisp radial tick marks
    for (let i = 0; i <= 12; i++) {
      const a = Math.PI * (0.82 + (i / 12) * 1.36);
      const major = i % 3 === 0;
      const r0 = major ? 132 : 148;
      const r1 = 204;
      ctx.strokeStyle = "#182230";
      ctx.lineWidth = major ? 8 : 4;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * r0, 266 + Math.sin(a) * r0);
      ctx.lineTo(256 + Math.cos(a) * r1, 266 + Math.sin(a) * r1);
      ctx.stroke();
    }

    ctx.fillStyle = "#182230";
    ctx.font = "900 58px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("kW", 256, 366);
    ctx.fillStyle = "#1f57a4";
    ctx.font = "900 36px Arial, sans-serif";
    ctx.fillText("AC > 50%", 256, 422);
  });
  meterFace.position.z = 0.18;
  meterGrp.add(meterFace);

  // Pulsing warning beacon lamp on top of meter housing
  const beaconMat = new THREE.MeshBasicMaterial({ color: "#34d399" });
  const beacon = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.18, 16), beaconMat);
  beacon.position.set(0, 0.95, 0.04);
  meterGrp.add(beacon);

  // Crisp analog needle with red counterweight
  const needlePivot = makeGroup(meterGrp, 0, -0.02, 0.21);
  addBox(needlePivot, mats.red, 0.06, 0.5, 0.024, 0, 0.22, 0);
  addBox(needlePivot, mats.darkFrame, 0.08, 0.14, 0.024, 0, -0.06, 0);
  const needleCap = addCyl(meterGrp, mats.darkFrame, 0.085, 0.055, 0, -0.02, 0.22);
  needleCap.rotation.x = Math.PI / 2;

  // High-contrast striped spinning induction disc beneath meter face
  const discGroup = makeGroup(meterGrp, 0, -0.64, 0.2);
  addCyl(discGroup, mats.gold, 0.34, 0.048, 0, 0, 0);
  addBox(discGroup, mats.red, 0.66, 0.056, 0.075, 0, 0, 0);
  addBox(discGroup, mats.darkFrame, 0.075, 0.056, 0.66, 0, 0, 0);

  // Animated 8-segment LED load bar beneath the disc!
  const ledBars = Array.from({ length: 8 }, (_, i) => {
    const mat = new THREE.MeshBasicMaterial({ color: "#2d3748" });
    const bar = new THREE.Mesh(cube, mat);
    bar.scale.set(0.14, 0.08, 0.06);
    bar.position.set(-0.56 + i * 0.16, -0.78, 0.21);
    meterGrp.add(bar);
    return mat;
  });

  // Heavy animated breaker lever on right cabinet
  const breakerPivot = makeGroup(group, 1.48, 1.32, -1.6);
  addCyl(breakerPivot, mats.steel, 0.036, 0.48, 0, 0.2, 0.14);
  addBox(breakerPivot, mats.red, 0.24, 0.11, 0.12, 0, 0.44, 0.18);

  const breakerSocket = new THREE.Object3D();
  breakerSocket.position.set(0, 0.44, 0.18);
  breakerPivot.add(breakerSocket);

  // Frost vapor wisps around chiller tank (left side, clear of dial!)
  const frostWisps = steamWisps(group, 7);
  frostWisps.forEach((s) => {
    s.material.color.set("#b9eeff");
  });

  // Cool/midday skylight glow panel that brightens in Shot 6
  const skylightGlow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.3, 1.8),
    new THREE.MeshBasicMaterial({ color: "#b6e0ff", toneMapped: false })
  );
  skylightGlow.position.set(2.5, 2.75, -2.85);
  group.add(skylightGlow);

  return {
    id: "power_room",
    group,
    sockets: {
      breaker_socket: breakerSocket,
      meter_socket: meterGrp,
    },
    practicals,
    onTick: (t) => {
      const isPrecool = t >= cue.s6_precool;
      let loadLevel = 0.2;
      if (isPrecool) {
        const calmP = ease(t, cue.s6_precool + 0.6, cue.s6_precool + 4.4);
        needlePivot.rotation.z = THREE.MathUtils.lerp(-1.28, 0.92, calmP) + Math.sin(t * 6) * 0.02 * (1 - calmP);
        discGroup.rotation.y = t * THREE.MathUtils.lerp(13.0, 2.6, calmP);
        breakerPivot.rotation.x = 0.25;
        loadLevel = THREE.MathUtils.lerp(0.95, 0.34, calmP);
        beaconMat.color.set(calmP > 0.45 ? "#34d399" : "#f59e0b");
        (skylightGlow.material as THREE.MeshBasicMaterial).color.set(calmP > 0.45 ? "#fff4cf" : "#b6e0ff");
      } else {
        const surgeP = ease(t, cue.s4_power + 1.0, cue.s4_power + 4.8);
        const wobble = Math.sin(t * 19) * 0.075 * surgeP;
        const overshoot = Math.sin(surgeP * Math.PI) * 0.16;
        needlePivot.rotation.z = THREE.MathUtils.lerp(0.95, -1.32, Math.min(1, surgeP + overshoot * 0.4)) + wobble;
        discGroup.rotation.y = t * (4.0 + surgeP * 14.0);
        breakerPivot.rotation.x = THREE.MathUtils.lerp(-0.45, 0.55, ease(t, cue.s4_power + 0.8, cue.s4_power + 1.4));
        loadLevel = 0.28 + surgeP * 0.72;
        const strobe = Math.sin(t * 14) > 0;
        beaconMat.color.set(surgeP > 0.55 ? (strobe ? "#ff3b47" : "#6b1d23") : "#f59e0b");
        (skylightGlow.material as THREE.MeshBasicMaterial).color.set("#b6e0ff");
      }

      const activeCount = Math.round(loadLevel * 8);
      ledBars.forEach((mat, i) => {
        if (i < activeCount) {
          mat.color.set(i < 3 ? "#34d399" : i < 5 ? "#f6ad55" : "#f54747");
        } else {
          mat.color.set("#283140");
        }
      });

      frostWisps.forEach((s, i) => {
        const phase = (t * 0.55 + i * 0.16) % 1;
        s.position.set(-1.72 + Math.sin(t * 1.6 + i) * 0.42, 2.55 - phase * 1.45, -1.3 + Math.cos(i) * 0.22);
        const sc = 0.45 + phase * 0.48;
        s.scale.set(sc, sc * 0.85, 1);
      });
    },
  };
}

function makeVehicle(
  parent: THREE.Object3D,
  kind: "jeepney" | "bus" | "car",
  bodyMat: THREE.Material
): THREE.Group {
  const g = new THREE.Group();
  parent.add(g);
  if (kind === "bus") {
    addBox(g, bodyMat, 1.35, 1.55, 3.8, 0, 1.05, 0);
    addBox(g, mats.skyBlue, 1.24, 0.52, 3.55, 0, 1.4, 0.05);
    addBox(g, mats.chalk, 1.38, 0.2, 3.82, 0, 0.56, 0);
  } else if (kind === "jeepney") {
    addBox(g, bodyMat, 1.15, 1.08, 2.55, 0, 0.84, 0);
    addBox(g, mats.chalk, 1.18, 0.12, 2.6, 0, 1.4, 0);
    addBox(g, mats.red, 1.02, 0.36, 0.72, 0, 0.56, 1.42);
    addBox(g, mats.skyBlue, 1.06, 0.36, 0.1, 0, 1.05, 1.28);
  } else {
    addBox(g, bodyMat, 1.05, 0.58, 2.15, 0, 0.58, 0);
    addBox(g, mats.skyBlue, 0.94, 0.44, 1.12, 0, 1.04, -0.08);
  }
  const wzs = kind === "bus" ? [-1.25, 1.25] : [-0.72, 0.78];
  const wx = kind === "bus" ? 0.66 : 0.52;
  for (const x of [-wx, wx]) {
    for (const z of wzs) {
      const wheel = addCyl(g, mats.darkFrame, 0.26, 0.18, x, 0.26, z);
      wheel.rotation.z = Math.PI / 2;
    }
  }
  return g;
}

/** Set 4: Stylized Metro Manila avenue (EDSA) contrasting jammed 8 AM rush vs clear 10 AM flow. */
export function buildEdsaMorning(): StageSetHandle {
  const group = new THREE.Group();
  const staticGroup = makeGroup(group);

  addBox(staticGroup, mats.asphalt, 18, 0.2, 16, 0, -0.1, 0);
  addBox(staticGroup, mats.curb, 18, 0.16, 2.8, 0, 0.02, 4.4);
  addBox(staticGroup, mats.curb, 18, 0.16, 2.6, 0, 0.02, -4.6);
  addBox(staticGroup, mats.concrete, 18, 0.18, 0.45, 0, 0.04, -0.2);

  for (let i = -3; i <= 3; i++) {
    addBox(staticGroup, mats.chalk, 1.15, 0.02, 0.12, i * 2.35, 0.015, 1.45);
    addBox(staticGroup, mats.chalk, 1.15, 0.02, 0.12, i * 2.35, 0.015, -1.85);
  }

  addBox(staticGroup, toon("#7f8c9e"), 22, 0.85, 1.6, 0, 4.35, -6.2);
  for (const px of [-6.5, -2.0, 2.5, 7.0]) {
    addBox(staticGroup, toon("#707d8e"), 0.85, 4.2, 0.85, px, 2.1, -6.2);
  }
  const towers: [number, number, number, string][] = [
    [-6.2, 8.8, -11.5, "#6e86a6"],
    [-3.1, 11.4, -12.2, "#7f96b5"],
    [0.8, 9.6, -11.8, "#6a80a0"],
    [4.4, 12.2, -12.4, "#7b91b0"],
    [7.2, 7.8, -11.2, "#6d83a1"],
  ];
  for (const [tx, th, tz, col] of towers) {
    addBox(staticGroup, toon(col), 2.5, th, 2.4, tx, th / 2, tz);
  }

  addCyl(staticGroup, mats.darkFrame, 0.09, 3.8, 2.35, 1.9, 3.35);
  addBox(staticGroup, mats.darkFrame, 0.42, 1.18, 0.34, 2.35, 3.45, 3.35);

  const treeBatch = new Batch();
  addStylizedTree(treeBatch, group, -5.6, -4.4, 0.92, "#4f9454");
  addStylizedTree(treeBatch, group, 5.2, -4.4, 0.96, "#569b5a");
  treeBatch.flush(group);

  batchScenery(staticGroup);

  const redBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 14, 12),
    new THREE.MeshBasicMaterial({ color: "#ff4d57" })
  );
  redBulb.position.set(2.35, 3.8, 3.53);
  group.add(redBulb);
  const greenBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 14, 12),
    new THREE.MeshBasicMaterial({ color: "#2d4a3d" })
  );
  greenBulb.position.set(2.35, 3.1, 3.53);
  group.add(greenBulb);

  const streetClock = makeFlipCounter({
    title: "EDSA",
    bgHex: "#1c2d42",
    cardHex: "#f9fafb",
    textHex: "#182230",
    widthM: 1.55,
    heightM: 0.85,
  });
  streetClock.group.position.set(0.0, 5.55, -5.1);
  group.add(streetClock.group);

  const mrt = makeGroup(group, -8, 4.95, -6.2);
  addBox(mrt, mats.chalk, 5.6, 0.92, 1.1, 0, 0.46, 0);
  addBox(mrt, mats.amber, 5.64, 0.22, 1.14, 0, 0.28, 0);
  addBox(mrt, mats.skyBlue, 5.1, 0.34, 1.14, 0, 0.62, 0);

  const vBus = makeVehicle(group, "bus", mats.busBlue);
  const vJeep = makeVehicle(group, "jeepney", mats.jeepYellow);
  const vCarA = makeVehicle(group, "car", mats.carRed);
  const vCarB = makeVehicle(group, "car", mats.carWhite);
  const vCarC = makeVehicle(group, "car", mats.carTeal);
  [vBus, vJeep, vCarA, vCarB, vCarC].forEach((v) => {
    v.rotation.y = Math.PI / 2;
  });

  return {
    id: "edsa_morning",
    group,
    sockets: {},
    practicals: [],
    onTick: (t) => {
      const localT = Math.max(0, t - cue.s7_edsa);
      const shiftU = ease(t, cue.s7_edsa + 7.5, cue.s7_edsa + 10.5);
      streetClock.setValue(shiftU < 0.5 ? "08" : "10", "00", shiftU < 0.5 ? 1 - shiftU * 2 : (shiftU - 0.5) * 2);

      (redBulb.material as THREE.MeshBasicMaterial).color.set(shiftU < 0.55 ? "#ff4d57" : "#4a2528");
      (greenBulb.material as THREE.MeshBasicMaterial).color.set(shiftU >= 0.55 ? "#42f59b" : "#223b2f");

      mrt.position.x = -9.5 + ((localT * 2.2) % 21.0);

      const creep = localT * 0.22 + Math.pow(shiftU, 1.4) * 5.2;
      vBus.position.set(-2.6 + creep * 0.85, 0, -1.65);
      vJeep.position.set(1.15 + creep * 0.72, 0, -1.65);
      vCarA.position.set(-0.7 + creep * 1.15, 0, 1.55);
      vCarB.position.set(-3.3 + creep * 1.05, 0, 1.55);
      vCarC.position.set(2.2 + creep * 1.35, 0, 1.55);
    },
  };
}

export function buildSets(): StageSetHandle[] {
  return [
    buildMallEntrance(),
    buildMallInteriorVariant("mall_interior", false),
    buildMallInteriorVariant("mall_interior_empty", true),
    buildPowerRoom(),
    buildEdsaMorning(),
  ];
}
