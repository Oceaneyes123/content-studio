import * as T from "three";
import {
  Batch,
  buildInteriorRoom,
  makeToonMaterial,
  texAsphalt,
  texBrushedMetal,
  texCheckerTile,
  texPlaster,
  texWoodPlanks,
  type EpisodePlanData,
  type StageSetHandle,
} from "../../engine";

const cream = "#fff2d6";
const steel = "#8aa0a8";
const burgundy = "#8c2c36";
const dark = "#34414e";
const contact = (t: number, a: number, b: number) => T.MathUtils.smootherstep(t, a, b);

export function buildLocations(plan: EpisodePlanData): StageSetHandle[] {
  const cube = new T.BoxGeometry();
  const ball = new T.SphereGeometry(1, 16, 10);
  const cyl = new T.CylinderGeometry(1, 1, 1, 20);

  function helpers(group: T.Group, sockets: StageSetHandle["sockets"]) {
    const mats = new Map<string, T.Material>();
    const mat = (color: string) => {
      let m = mats.get(color);
      if (!m) {
        m = makeToonMaterial({ color, blotch: 0.045 });
        mats.set(color, m);
      }
      return m;
    };
    const mesh = (
      geo: T.BufferGeometry,
      color: string,
      x: number,
      y: number,
      z: number,
      w: number,
      h: number,
      d: number,
      parent: T.Object3D = group,
    ) => {
      const m = new T.Mesh(geo, mat(color));
      m.position.set(x, y, z);
      m.scale.set(w, h, d);
      parent.add(m);
      return m;
    };
    const box = (c: string, x: number, y: number, z: number, w: number, h: number, d: number, p: T.Object3D = group) =>
      mesh(cube, c, x, y, z, w, h, d, p);
    const prop = (x: number, y: number, z: number) => {
      const g = new T.Group();
      g.position.set(x, y, z);
      group.add(g);
      return g;
    };
    const grip = (name: string, parent: T.Object3D, x: number, y: number, z: number) => {
      const o = new T.Object3D();
      o.position.set(x, y, z);
      parent.add(o);
      sockets[name] = o;
    };
    const burger = (x: number, y: number, z: number) => {
      const item = prop(x, y, z);
      mesh(cyl, "#d48e43", 0, 0.017, 0, 0.104, 0.035, 0.104, item);
      mesh(cyl, "#693b27", 0, 0.043, 0, 0.109, 0.032, 0.109, item);
      box("#eab44f", 0, 0.061, 0, 0.16, 0.01, 0.16, item).rotation.y = 0.42;
      mesh(ball, "#d99646", 0, 0.074, 0, 0.108, 0.044, 0.108, item);
      return item;
    };
    return { mat, mesh, box, prop, grip, burger };
  }

  function shotTime(id: string, t: number) {
    const shot = plan.shots.find((s) => s.setId === id && t >= s.startSec && t < s.endSec);
    return { shot: shot?.id ?? 0, u: shot ? (t - shot.startSec) / (shot.endSec - shot.startSec) : 0 };
  }

  // 1. DINING — Moody wood-floored bistro with foreground round linen table + back chef stove & clock
  function buildDining(): StageSetHandle {
    const group = new T.Group();
    const sockets: StageSetHandle["sockets"] = {};
    const practicals: StageSetHandle["practicals"] = [];
    const { box, mesh, prop, grip } = helpers(group, sockets);

    const room = buildInteriorRoom(group, practicals, {
      width: 9.2,
      depth: 7.4,
      height: 4.8,
      floorStyle: "wood",
      wallColor: "#783f44",
      dadoColor: "#4f2d34",
      hasBackWindow: true,
      pendantLampPos: [0.1, 3.35, 0.85],
      pendantColor: "#ffd480",
      pendantIntensity: 3.4,
    });
    const b = room.batch;
    const oak = makeToonMaterial({ map: texWoodPlanks("#9f6b43", 2, 1, 309), blotch: 0.05 });
    const slate = makeToonMaterial({ color: dark, blotch: 0.04 });
    const linen = makeToonMaterial({ map: texPlaster("#f7efe0", 1, 1, 211), blotch: 0.03 });
    const chrome = makeToonMaterial({ map: texBrushedMetal("#9eb0b8", 1, 1, 709), blotch: 0.04 });

    // Back chef prep island + gas stove (distinct from fast-food counter)
    b.box(oak, 1.85, 0.88, 0.72, 0.0, 0.44, -0.75, 0, 0, { ao: { groundY: 0, height: 0.45, min: 0.78 } });
    b.box(linen, 1.94, 0.07, 0.80, 0.0, 0.915, -0.75);
    b.box(slate, 0.62, 0.06, 0.52, -0.45, 0.98, -0.74);
    b.box(oak, 0.42, 0.04, 0.34, 0.28, 0.97, -0.72);
    // Framed art on dining wall
    for (const wx of [-2.4, -0.4]) {
      b.box(oak, 0.74, 0.76, 0.06, wx, 2.25, -3.56);
      b.box(slate, 0.60, 0.62, 0.04, wx, 2.25, -3.53);
    }
    // Foreground round white-linen dining table + cutlery
    b.cyl(slate, 0.08, 0.24, 0.72, 0.38, 0.36, 1.08, 14, 0, 0, 0, { ao: { groundY: 0, height: 0.4, min: 0.76 } });
    b.cyl(linen, 0.58, 0.54, 0.14, 0.38, 0.74, 1.08, 22);
    b.box(chrome, 0.025, 0.015, 0.22, 0.08, 0.82, 1.08);
    b.box(chrome, 0.025, 0.015, 0.22, 0.68, 0.82, 1.08);
    b.cyl(chrome, 0.045, 0.04, 0.14, 0.66, 0.88, 0.88, 12);
    b.flush(group);

    // Advancing wall clock
    const clock = prop(-1.42, 2.32, -3.50);
    const face = mesh(cyl, cream, 0, 0, 0, 0.28, 0.04, 0.28, clock);
    face.rotation.x = Math.PI / 2;
    const hand = prop(0, 0, 0.03);
    clock.add(hand);
    box(dark, 0, 0.09, 0, 0.018, 0.19, 0.014, hand);

    // Order rail + clipping chit
    box(steel, -0.88, 1.46, -0.68, 0.42, 0.05, 0.07);
    const chit = box(cream, -0.88, 1.32, -0.64, 0.13, 0.24, 0.018);
    for (const dy of [-0.05, 0, 0.05]) box("#b38770", -0.88, 1.32 + dy, -0.625, 0.09, 0.01, 0.01);

    // Skillet + foreground plate + cooked meal
    const pan = prop(-0.45, 1.02, -0.74);
    mesh(cyl, dark, 0, 0.025, 0, 0.21, 0.052, 0.21, pan);
    box(dark, -0.22, 0.04, 0, 0.21, 0.032, 0.04, pan);
    grip("pan", pan, -0.27, 0.06, 0);

    mesh(cyl, cream, 0.38, 0.825, 1.08, 0.21, 0.032, 0.21);
    const meal = mesh(ball, "#9a5733", 0.38, 0.87, 1.08, 0.11, 0.046, 0.085);

    return {
      id: "dining",
      group,
      sockets,
      practicals,
      onTick(t: number) {
        const { shot, u } = shotTime("dining", t);
        pan.rotation.z = 0.22 * Math.sin(u * Math.PI * 3);
        pan.position.x = -0.52 + 0.32 * contact(u, 0.15, 0.82);
        hand.rotation.z = -u * Math.PI * (shot === 4 ? 3.5 : 2);
        chit.position.y = 1.32 - 0.16 * (1 - contact(u, 0.03, 0.28));
        meal.visible = shot === 21 && u > 0.78;
      },
    };
  }

  // 2. LUNCH — Modern PH branch: tile floor, glass entrance door, zig-zag queue, separate register & pickup, waiting rail
  function buildLunch(): StageSetHandle {
    const group = new T.Group();
    const sockets: StageSetHandle["sockets"] = {};
    const { box, mesh, prop, grip } = helpers(group, sockets);

    const b = new Batch();
    const tile = makeToonMaterial({ map: texCheckerTile("#f2e8d4", "#d9c8ab", 7, 7, 412), blotch: 0.04 });
    const wall = makeToonMaterial({ map: texPlaster("#f6ebd4", 3, 2, 204), blotch: 0.04 });
    const trim = makeToonMaterial({ color: burgundy, blotch: 0.04 });
    const counterTop = makeToonMaterial({ color: cream, blotch: 0.03 });
    const metal = makeToonMaterial({ map: texBrushedMetal("#98aab3", 2, 1, 712), blotch: 0.04 });
    const slateMat = makeToonMaterial({ color: dark, blotch: 0.04 });
    const mustardMat = makeToonMaterial({ color: "#e8a43b", blotch: 0.04 });

    // Floor + back wall (with doorway cutout on left x=[-3.15, -2.05])
    b.box(tile, 12, 0.12, 12, 0, -0.06, 0, 0, 0, { uvMode: "preserve" });
    b.box(wall, 6.2, 4.0, 0.16, 1.05, 2.0, -2.25);
    b.box(wall, 2.0, 4.0, 0.16, -4.15, 2.0, -2.25);
    b.box(wall, 1.15, 1.65, 0.16, -2.6, 3.175, -2.25);
    // Exterior light sky box behind glass entrance doorway
    b.box(counterTop, 1.6, 2.6, 0.1, -2.6, 1.3, -3.5);
    b.box(trim, 6.2, 0.72, 0.12, 1.05, 0.36, -2.14, 0, 0, { ao: { groundY: 0, height: 0.45, min: 0.76 } });
    // Door frame
    b.box(slateMat, 0.09, 2.38, 0.22, -3.16, 1.19, -2.22);
    b.box(slateMat, 0.09, 2.38, 0.22, -2.04, 1.19, -2.22);
    b.box(slateMat, 1.24, 0.10, 0.22, -2.60, 2.35, -2.22);

    // Left Register Counter (x=[-1.7, -0.1], z=-0.35)
    b.box(trim, 1.62, 0.96, 0.54, -0.90, 0.48, -0.35, 0, 0, { ao: { groundY: 0, height: 0.5, min: 0.78 } });
    b.box(counterTop, 1.72, 0.08, 0.68, -0.90, 1.00, -0.35);
    b.box(slateMat, 0.34, 0.22, 0.12, -1.32, 1.15, -0.28);

    // Right Elevated Pickup Shelf + Pass Hood (x=[0.25, 1.75], z=-0.35)
    b.box(metal, 1.52, 0.96, 0.54, 1.00, 0.48, -0.35, 0, 0, { ao: { groundY: 0, height: 0.5, min: 0.78 } });
    b.box(counterTop, 1.60, 0.08, 0.68, 1.00, 1.00, -0.35);
    b.box(metal, 0.08, 0.92, 0.10, 0.28, 1.48, -0.45);
    b.box(metal, 0.08, 0.92, 0.10, 1.72, 1.48, -0.45);
    b.box(slateMat, 1.54, 0.16, 0.32, 1.00, 1.98, -0.42);
    // Menu lightboxes above pass
    for (const [i, mx] of [-0.7, 0.35, 1.4].entries()) {
      b.box(i === 1 ? mustardMat : trim, 0.88, 0.58, 0.10, mx, 2.52, -2.08);
      b.box(counterTop, 0.56, 0.05, 0.05, mx, 2.42, -2.01);
    }
    // Queue stanchion posts + rail
    for (const z of [0.35, 1.15, 1.95]) {
      b.cyl(metal, 0.04, 0.04, 0.92, -1.52, 0.46, z, 8);
      b.cyl(slateMat, 0.13, 0.13, 0.07, -1.52, 0.035, z, 10);
    }
    b.box(trim, 0.04, 0.09, 1.64, -1.52, 0.82, 1.15);
    // Right-foreground waiting bench + lean rail
    b.box(slateMat, 0.08, 0.78, 1.10, 1.62, 0.39, 1.25, 0, 0, { ao: { groundY: 0, height: 0.4, min: 0.78 } });
    b.box(mustardMat, 0.42, 0.08, 1.26, 1.62, 0.48, 1.25);
    b.flush(group);

    // Swinging glass entrance door (pivots at x=-3.12, z=-2.22)
    const doorPivot = prop(-3.12, 0, -2.22);
    const glassMat = new T.MeshBasicMaterial({ color: "#b6dde8", transparent: true, opacity: 0.32, depthWrite: false });
    const glass = new T.Mesh(cube, glassMat);
    glass.position.set(0.54, 1.16, 0);
    glass.scale.set(1.04, 2.26, 0.03);
    glass.userData.noOcclusion = true;
    doorPivot.add(glass);
    const doorBar = box(steel, 0.54, 0.05, 0.08, 0.96, 1.06, 0.04, doorPivot);
    doorBar.userData.noOcclusion = true;

    // Register waiting card
    const card = prop(-0.92, 1.055, -0.22);
    box(cream, 0, 0, 0, 0.15, 0.013, 0.13, card);
    box(burgundy, 0, 0.009, -0.04, 0.14, 0.009, 0.023, card);
    grip("orderCard", card, 0.046, 0.021, 0.043);

    // Pickup bag (stays on right shelf beside cook, never covering cook's face)
    const bag = prop(0.76, 1.04, -0.18);
    box("#c1945b", 0, 0.16, 0, 0.28, 0.32, 0.20, bag);
    box(cream, 0, 0.195, 0.104, 0.23, 0.18, 0.016, bag);
    box(burgundy, 0, 0.172, 0.116, 0.14, 0.03, 0.015, bag);
    box("#b08352", 0, 0.332, 0, 0.28, 0.024, 0.20, bag);
    grip("bag", bag, -0.04, 0.30, -0.02);
    grip("bagPickup", bag, 0.10, 0.24, 0.10);

    // Departing diner's tray + waiting customers' cards
    const departTray = prop(-0.35, 1.02, 1.25);
    box(dark, 0, 0, 0, 0.38, 0.026, 0.26, departTray);
    box("#c1945b", 0, 0.13, 0, 0.18, 0.22, 0.14, departTray);
    grip("departTray", departTray, 0.16, 0.03, 0.02);

    const waitCard17 = prop(1.20, 0.90, 0.72);
    box(cream, 0, 0, 0, 0.10, 0.12, 0.012, waitCard17);
    box(burgundy, 0, 0.04, 0.008, 0.085, 0.02, 0.008, waitCard17);
    grip("waitCard17", waitCard17, 0.02, 0, 0.02);

    const waitCard29 = prop(1.40, 0.90, 1.22);
    box(cream, 0, 0, 0, 0.10, 0.12, 0.012, waitCard29);
    box(burgundy, 0, 0.04, 0.008, 0.085, 0.02, 0.008, waitCard29);
    grip("waitCard29", waitCard29, 0.02, 0, 0.02);

    return {
      id: "lunch",
      group,
      sockets,
      practicals: [],
      onTick(t: number) {
        const { shot, u } = shotTime("lunch", t);
        const send = contact(u, 0.20, 0.55);
        doorPivot.rotation.y = shot === 6 ? -1.18 * contact(u, 0.05, 0.55) : 0;
        bag.visible = [2, 5, 11, 22].includes(shot);
        bag.position.set(0.68 + 0.24 * send, 1.04 + 0.03 * send, -0.16 + 0.26 * send);
        card.visible = shot === 9;
        card.position.set(-0.92, 1.055, -0.24 + 0.24 * send);
        departTray.visible = shot === 7;
        departTray.position.set(-0.20 - 1.95 * u, 1.02, 1.25);
        waitCard17.visible = shot === 10 || shot === 11;
        waitCard29.visible = shot === 10 || shot === 11;
      },
    };
  }

  // 3. SPEEDEE — Outdoor 1948 San Bernardino walk-up stand: asphalt lot, red/cream awning, walk-up glass windows, 4-station line
  function buildSpeedee(): StageSetHandle {
    const group = new T.Group();
    const sockets: StageSetHandle["sockets"] = {};
    const { box, mesh, prop, grip, burger } = helpers(group, sockets);

    const b = new Batch();
    const asphalt = makeToonMaterial({ map: texAsphalt("#6c727a", 815), blotch: 0.05 });
    const tile = makeToonMaterial({ map: texCheckerTile("#f5e3be", "#cf7b59", 5, 5, 421), blotch: 0.04 });
    const creamMat = makeToonMaterial({ map: texPlaster("#f6e5c3", 2, 1, 231), blotch: 0.04 });
    const redMat = makeToonMaterial({ color: burgundy, blotch: 0.04 });
    const tealMat = makeToonMaterial({ color: "#4f857d", blotch: 0.04 });
    const slateMat = makeToonMaterial({ color: dark, blotch: 0.04 });
    const metalMat = makeToonMaterial({ map: texBrushedMetal("#98aab3", 1, 1, 720), blotch: 0.04 });

    // Exterior asphalt lot + interior checkered kitchen floor
    b.box(asphalt, 14, 0.12, 6.4, 0, -0.06, 3.25, 0, 0, { uvMode: "preserve" });
    b.box(tile, 6.4, 0.12, 3.6, 0, -0.05, -1.75, 0, 0, { uvMode: "preserve" });
    // Stand back wall & side framing + marquee roof
    b.box(creamMat, 6.0, 3.4, 0.18, 0, 1.7, -2.55);
    b.box(redMat, 6.1, 0.42, 0.22, 0, 2.86, -2.44);
    for (const sx of [-2.45, 2.45]) {
      b.box(creamMat, 0.24, 3.2, 2.75, sx, 1.6, -1.22);
      b.box(redMat, 0.28, 0.96, 2.82, sx, 0.48, -1.22);
    }
    // Lower walk-up counter wall + exterior steel ledge + interior work counter
    b.box(tealMat, 4.72, 0.98, 0.56, 0, 0.49, -0.20, 0, 0, { ao: { groundY: 0, height: 0.5, min: 0.78 } });
    b.box(creamMat, 4.86, 0.09, 0.84, 0, 1.02, -0.14);
    b.box(metalMat, 4.86, 0.05, 0.26, 0, 0.98, 0.34);
    // Overhead fascia + striped 1948 awning over walk-up window (z=+0.15..+0.95)
    b.box(creamMat, 5.1, 0.36, 0.22, 0, 2.58, 0.05);
    b.box(redMat, 5.16, 0.14, 0.25, 0, 2.78, 0.06);
    for (let i = 0; i < 8; i++) {
      b.box(i % 2 === 0 ? redMat : creamMat, 0.62, 0.08, 0.96, -2.17 + i * 0.62, 2.34, 0.48, 0, 0);
    }
    // Mullions for walk-up window (open below y=2.12; upper sash glass clear)
    for (const mx of [-2.35, -0.82, 0.82, 2.35]) {
      b.box(creamMat, 0.12, 1.48, 0.16, mx, 1.78, 0.02);
    }
    // Iron flat-top griddle + stacked bun trays + pickle/condiment bins
    b.box(slateMat, 0.92, 0.05, 0.54, -1.25, 1.09, -0.24);
    b.box(creamMat, 0.38, 0.06, 0.32, -0.58, 1.09, -0.34);
    b.box(metalMat, 0.32, 0.06, 0.24, -0.15, 1.09, -0.34);
    b.flush(group);

    // Upper window glass (noOcclusion so camera never trips raycast)
    const upperGlass = new T.Mesh(
      cube,
      new T.MeshBasicMaterial({ color: "#b6dde8", transparent: true, opacity: 0.24, depthWrite: false }),
    );
    upperGlass.position.set(0, 2.04, 0.02);
    upperGlass.scale.set(4.56, 0.62, 0.03);
    upperGlass.userData.noOcclusion = true;
    group.add(upperGlass);

    // Griddle patties & turner
    [-1.48, -1.25, -1.02].map((x) => mesh(cyl, "#754a35", x, 1.13, -0.22, 0.097, 0.038, 0.097));
    const midPatty = mesh(cyl, "#754a35", -1.25, 1.13, -0.22, 0.097, 0.038, 0.097);
    const turner = prop(-1.25, 1.12, -0.28);
    box(steel, 0, 0.024, 0.06, 0.13, 0.018, 0.17, turner);
    box(dark, 0, 0.03, -0.105, 0.051, 0.032, 0.22, turner);
    grip("spatula", turner, 0, 0.054, -0.138);

    // Dressing burger
    const assembled = burger(-0.35, 1.067, -0.18);
    grip("assembly", assembled, 0.06, 0.10, -0.05);

    // Sliding wrapper rack (repositioned closer to window by brothers in Shot 13) + ready wrapped burger
    const wrapRack = prop(0.45, 1.07, -0.28);
    box(steel, 0, 0.025, 0, 0.66, 0.05, 0.34, wrapRack);
    const readyBurger = prop(0.18, 0.05, 0.05);
    wrapRack.add(readyBurger);
    box(cream, 0, 0.035, 0, 0.22, 0.062, 0.20, readyBurger);
    box(burgundy, 0, 0.068, 0, 0.17, 0.007, 0.022, readyBurger);
    grip("rackSlide", wrapRack, -0.28, 0.06, -0.12);

    const wrapper = prop(0.55, 1.067, -0.15);
    const wrapSheet = box(cream, 0, 0.035, 0, 0.25, 0.065, 0.23, wrapper);
    box(burgundy, 0, 0.07, 0, 0.19, 0.007, 0.023, wrapper);
    grip("wrap", wrapper, 0.045, 0.06, -0.04);
    grip("burgerPickup", wrapper, 0.10, 0.05, 0.11);

    return {
      id: "speedee",
      group,
      sockets,
      practicals: [],
      onTick(t: number) {
        const { shot, u } = shotTime("speedee", t);
        const repeat = (u * (shot === 14 || shot === 15 ? 2 : 1)) % 1;
        turner.rotation.x = 0.45 * Math.sin(repeat * Math.PI);
        turner.position.x = -1.36 + 0.24 * contact(repeat, 0.18, 0.68);
        midPatty.position.y = 1.13 + 0.08 * Math.sin(repeat * Math.PI);
        midPatty.rotation.z = 0.78 * Math.sin(repeat * Math.PI);
        assembled.position.x = -0.52 + 0.48 * contact(repeat, 0.18, 0.65);
        wrapRack.position.x = shot === 13 ? 0.15 + 0.40 * contact(u, 0.25, 0.75) : 0.55;
        wrapper.position.set(
          0.42 + 0.46 * contact(u, 0.15, 0.69),
          1.067 + 0.055 * contact(u, 0.4, 0.69),
          -0.15 + (shot === 17 ? 0.34 * contact(u, 0.45, 0.75) : 0),
        );
        wrapSheet.scale.y = 0.032 + 0.035 * contact(u, 0.12, 0.34);
      },
    };
  }

  // 4. RUSH — Multi-channel kitchen bottleneck: prep island + glowing fryer + real drive-thru window w/ car outside + courier shelf
  function buildRush(): StageSetHandle {
    const group = new T.Group();
    const sockets: StageSetHandle["sockets"] = {};
    const { box, mesh, prop, grip } = helpers(group, sockets);

    const b = new Batch();
    const tile = makeToonMaterial({ map: texCheckerTile("#7b8890", "#68757d", 5, 5, 430), blotch: 0.04 });
    const wall = makeToonMaterial({ map: texPlaster("#cad3d8", 3, 2, 240), blotch: 0.04 });
    const steelMat = makeToonMaterial({ map: texBrushedMetal("#98aab3", 2, 1, 730), blotch: 0.04 });
    const darkMat = makeToonMaterial({ color: dark, blotch: 0.04 });
    const asphalt = makeToonMaterial({ map: texAsphalt("#5c646e", 830), blotch: 0.05 });

    // Kitchen quarry-tile floor + exterior drive-thru asphalt lane (z=-3.6)
    b.box(tile, 10, 0.12, 7.0, 0, -0.06, 0.5, 0, 0, { uvMode: "preserve" });
    b.box(asphalt, 10, 0.12, 4.0, 0, -0.06, -4.4, 0, 0, { uvMode: "preserve" });

    // Back kitchen wall with real recessed drive-thru window cutout on right (x=[0.6, 2.3], y=[1.1, 2.35])
    b.box(wall, 4.8, 3.8, 0.16, -1.8, 1.9, -2.20);
    b.box(wall, 1.4, 3.8, 0.16, 3.0, 1.9, -2.20);
    b.box(wall, 1.7, 1.1, 0.16, 1.45, 0.55, -2.20);
    b.box(wall, 1.7, 1.45, 0.16, 1.45, 3.075, -2.20);
    b.box(darkMat, 1.82, 0.08, 0.28, 1.45, 1.10, -2.16);
    b.box(darkMat, 1.82, 0.08, 0.24, 1.45, 2.35, -2.16);

    // Left Prep Island (rice + spaghetti + waiting plate) + Center Fryer Counter + Right Courier Alcove
    b.box(steelMat, 2.65, 0.96, 0.62, -0.25, 0.48, -0.14, 0, 0, { ao: { groundY: 0, height: 0.5, min: 0.78 } });
    b.box(steelMat, 2.75, 0.07, 0.72, -0.25, 1.00, -0.14);
    b.box(steelMat, 0.95, 0.96, 0.62, 1.42, 0.48, 0.30, 0, 0, { ao: { groundY: 0, height: 0.5, min: 0.78 } });
    b.box(steelMat, 1.02, 0.07, 0.72, 1.42, 1.00, 0.30);

    // Fryer body + glowing oil vat + side-mounted timer box (keeps fry-cook face clear)
    b.box(darkMat, 0.84, 0.09, 0.50, 0.65, 1.06, -0.15);
    b.box(makeToonMaterial({ color: "#b86827", blotch: 0.04 }), 0.54, 0.04, 0.36, 0.65, 1.10, -0.15);
    b.box(darkMat, 0.24, 0.16, 0.12, 1.04, 1.18, -0.32);

    // Overhead order ticket rail above center-left
    b.box(darkMat, 1.30, 0.06, 0.09, -0.45, 2.02, -0.82);
    b.flush(group);

    // Order slips
    const slips = [-0.88, -0.44, 0.0].map((x) => prop(x, 1.84, -0.78));
    for (const s of slips) box(cream, 0, 0, 0, 0.21, 0.28, 0.025, s);

    // Fryer wire basket + fried chicken
    const basket = prop(0.65, 1.12, -0.15);
    for (const x of [-0.23, 0.23]) box(steel, x, 0.11, 0, 0.023, 0.12, 0.32, basket);
    for (const z of [-0.157, 0.157]) for (let y = 0.08; y < 0.176; y += 0.029) box(steel, 0, y, z, 0.48, 0.011, 0.009, basket);
    box(steel, 0, 0.19, -0.22, 0.045, 0.19, 0.075, basket);
    box(dark, 0, 0.275, -0.255, 0.048, 0.039, 0.24, basket);
    grip("basket", basket, 0, 0.28, -0.28);
    for (const x of [-0.14, 0, 0.13]) mesh(ball, "#cf7933", x, 0.13, 0.03, 0.076, 0.063, 0.064, basket);

    // Rice, spaghetti, chicken plates + rice scoop
    const meals = [-1.18, -0.66, -0.14].map((x) => prop(x, 1.04, 0.06));
    meals.forEach((m) => mesh(cyl, cream, 0, 0, 0, 0.17, 0.026, 0.17, m));
    const rice = mesh(ball, "#fff7dc", 0, 0.044, 0, 0.101, 0.061, 0.076, meals[0]);
    for (let i = 0; i < 8; i++)
      mesh(ball, "#c66739", Math.cos(i * 2) * 0.075, 0.037, Math.sin(i * 2) * 0.066, 0.058, 0.025, 0.05, meals[1]);
    const chicken = mesh(ball, "#cf7933", 0, 0.048, 0, 0.11, 0.073, 0.096, meals[2]);

    const scoop = prop(-0.85, 1.12, -0.08);
    box(steel, 0, 0, 0, 0.048, 0.036, 0.24, scoop);
    grip("scoop", scoop, 0, 0.03, -0.095);

    // Full-scale drive-thru car outside back-right window (z=-3.15)
    const vehicle = prop(2.8, 0.85, -3.15);
    box("#4d849b", 0, 0.06, 0, 2.3, 0.72, 1.05, vehicle);
    box("#315570", -0.08, 0.62, 0, 1.25, 0.52, 0.92, vehicle);
    box("#a1c5ce", -0.08, 0.62, 0.47, 1.02, 0.36, 0.03, vehicle);
    box("#ffe38c", -1.16, 0.14, 0.28, 0.06, 0.14, 0.22, vehicle);
    for (const wx of [-0.72, 0.72]) {
      const wheel = mesh(cyl, dark, wx, -0.34, 0.46, 0.30, 0.18, 0.30, vehicle);
      wheel.rotation.x = Math.PI / 2;
    }

    // Delivery rider's insulated bag on right shelf
    const riderBag = prop(1.26, 1.22, 0.24);
    box("#64764e", 0, 0, 0, 0.34, 0.39, 0.29, riderBag);
    box(cream, 0, 0.115, 0.149, 0.29, 0.048, 0.018, riderBag);
    grip("riderBag", riderBag, 0.16, 0.05, 0.12);

    return {
      id: "rush",
      group,
      sockets,
      practicals: [],
      onTick(t: number) {
        const { shot, u } = shotTime("rush", t);
        slips.forEach((slip, i) => {
          slip.visible = shot > 18 || u > 0.12 + i * 0.195;
        });
        scoop.position.x = -0.82 - 0.34 * contact(u, 0.07, 0.45);
        scoop.rotation.z = -0.41 * Math.sin(u * Math.PI);
        rice.scale.y = 0.061 * (shot >= 19 ? contact(u, 0.19, 0.45) : 0);
        basket.position.y = 1.12 + (shot === 20 ? 0.18 * contact(u, 0.38, 0.65) : 0);
        chicken.visible = shot === 20 && u > 0.74;
        meals[2].position.x = -0.14 + 0.45 * contact(u, 0.78, 1);
        vehicle.position.x = 3.2 - 1.55 * contact(u, 0.08, 0.55);
        riderBag.position.y = 1.22 + (shot === 20 ? 0.10 * contact(u, 0.42, 0.72) : 0);
      },
    };
  }

  return [buildDining(), buildLunch(), buildSpeedee(), buildRush()];
}
