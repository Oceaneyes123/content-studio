import * as T from "three";
import {makeToonMaterial, type StageSetHandle} from "../../engine";

export function buildSets(loopStart = Infinity, end = Infinity): StageSetHandle[] {
  const group = new T.Group();
  const materials = new Map<string, T.Material>();
  const cube = new T.BoxGeometry();
  function box(color: string, x: number, y: number, z: number, w: number, h: number, d: number, parent = group) {
    let material = materials.get(color);
    if (!material) {
      material = makeToonMaterial({color, blotch: 0.04});
      materials.set(color, material);
    }
    const mesh = new T.Mesh(cube, material);
    mesh.position.set(x, y, z);
    mesh.scale.set(w, h, d);
    parent.add(mesh);
    return mesh;
  }

  const ivory = "#fff3db", burgundy = "#862f3b", mustard = "#e9a641";
  const steel = "#92a5ad", slate = "#353c4d", paper = "#fff7df";
  box("#dcc9a6", 0, -0.06, 0, 12, 0.12, 12);
  const footShadow = new T.Mesh(new T.CircleGeometry(1, 32), new T.MeshBasicMaterial({color: "#5c453f", opacity: 0.12, transparent: true, depthWrite: false}));
  footShadow.position.set(0.65, 0.003, 0.5);
  footShadow.rotation.x = -Math.PI / 2;
  footShadow.scale.set(0.23, 0.13, 1);
  group.add(footShadow);
  box("#dfb88e", 0, 1.9, -2.38, 10, 4, 0.12);
  box("#faf0d9", 0, 0.94, -2.29, 8, 1.9, 0.05);
  for (let x = -3; x <= 3; x += 0.25) box("#d1bc9d", x, 0.95, -2.25, 0.012, 1.9, 0.015);
  for (let y = 0.36; y <= 1.9; y += 0.22) box("#d1bc9d", 0, y, -2.25, 6, 0.012, 0.015);

  // The serving pass and heat lamps sit behind the cashier and stay visible over the near counter.
  box(slate, 0.57, 1.48, -2.2, 2.24, 1.2, 0.12);
  box("#566675", 0.57, 1.44, -2.12, 2.10, 1.05, 0.10);
  box(steel, 0.57, 1.12, -1.94, 2.23, 0.08, 0.53);
  box(ivory, 0.57, 1.18, -1.68, 2.23, 0.055, 0.047);
  for (const x of [-0.10, 0.64, 1.23]) {
    box(slate, x, 1.96, -1.83, 0.28, 0.13, 0.26);
    box("#ffcc7d", x, 1.89, -1.83, 0.24, 0.035, 0.22);
  }
  // Menu panels use food silhouettes so the set reads at phone size without explanatory copy.
  for (const [i, x] of [-0.75, 0, 0.75].entries()) {
    box(i === 1 ? mustard : burgundy, x, 2.32, -2.13, 0.68, 0.47, 0.12);
    box(ivory, x, 2.31, -2.057, 0.43, 0.032, 0.035);
    if (i === 1) {
      for (const dx of [-0.085, 0, 0.085]) box("#ffe1a3", x + dx, 2.43, -2.054, 0.043, 0.12, 0.041).rotation.z = dx * 5;
      box(burgundy, x, 2.34, -2.039, 0.24, 0.071, 0.04);
    } else {
      const bun = new T.Mesh(new T.SphereGeometry(1, 20, 12), makeToonMaterial({color: mustard, blotch: 0.05}));
      bun.position.set(x, 2.43, -2.05);
      bun.scale.set(0.143, 0.072, 0.043);
      group.add(bun);
      box("#603527", x, 2.4, -2.005, 0.26, 0.035, 0.053);
      box("#ffc883", x, 2.365, -2.005, 0.23, 0.032, 0.04);
    }
  }

  box(burgundy, -0.5, 0.49, 0.025, 1.93, 0.98, 0.58);
  box(ivory, -0.5, 0.96, 0.045, 2.03, 0.086, 0.73);
  box("#ab4c50", -0.5, 0.69, 0.32, 1.86, 0.16, 0.01);
  box(slate, -0.73, 1.02, -0.15, 0.29, 0.06, 0.2);
  box(slate, -0.73, 1.13, -0.18, 0.27, 0.20, 0.055).rotation.x = -0.14;
  box("#8ddac7", -0.73, 1.135, -0.143, 0.22, 0.13, 0.018).rotation.x = -0.14;
  box(slate, -0.36, 1.015, 0.115, 0.155, 0.03, 0.11);

  // The customer stands beside the tray. Its bare base stays readable in the close-up.
  box(slate, 0.027, 1.015, 0.22, 0.52, 0.028, 0.30);
  box(burgundy, 0.027, 1.03, 0.22, 0.48, 0.01, 0.265);
  for (const x of [-0.22, 0.274]) box(slate, x, 1.04, 0.22, 0.025, 0.03, 0.30);
  for (const z of [0.082, 0.358]) box(slate, 0.027, 1.04, z, 0.491, 0.03, 0.025);

  const card = new T.Group();
  group.add(card);
  box(paper, 0, 0, 0, 0.17, 0.009, 0.14, card);
  const label = document.createElement("canvas");
  label.width = 256;
  label.height = 216;
  const ink = label.getContext("2d")!;
  ink.fillStyle = paper;
  ink.fillRect(0, 0, label.width, label.height);
  ink.fillStyle = burgundy;
  ink.fillRect(0, 17, label.width, 13);
  ink.font = "bold 140px sans-serif";
  ink.textAlign = "center";
  ink.fillText("42", 128, 165);
  const texture = new T.CanvasTexture(label);
  texture.colorSpace = T.SRGBColorSpace;
  const number = new T.Mesh(new T.PlaneGeometry(0.168, 0.138), new T.MeshBasicMaterial({map: texture}));
  number.rotation.x = -Math.PI / 2;
  number.position.y = 0.005;
  card.add(number);

  const cardBack = new T.Object3D();
  cardBack.position.set(-0.072, 0.049, -0.019);
  const cardFront = new T.Object3D();
  cardFront.position.set(0.07, 0.007, 0.037);
  card.add(cardBack, cardFront);
  const openPalm = new T.Object3D();
  group.add(openPalm);

  return [{
    id: "modern-counter",
    group,
    sockets: {cardBack, cardFront, openPalm},
    practicals: [],
    onTick: (episodeSeconds) => {
      const seconds = episodeSeconds >= loopStart ? Math.max(0, episodeSeconds - end + .13) : episodeSeconds;
      const slide = T.MathUtils.smootherstep(seconds, 0.12, 0.89);
      const lift = T.MathUtils.smootherstep(seconds, 0.94, 1.55);
      const checkTray = T.MathUtils.smootherstep(seconds, 1.31, 1.7);
      card.position.set(-0.30 + 0.46 * slide + 0.055 * lift, 1.049 + 0.132 * lift, -0.008 + 0.21 * slide + 0.22 * lift);
      card.rotation.set(0.91 * lift, 0.1 - 0.27 * slide, -0.035);
      openPalm.position.set(0.42, 1.12 - 0.075 * checkTray, 0.46);
    },
  }];
}
