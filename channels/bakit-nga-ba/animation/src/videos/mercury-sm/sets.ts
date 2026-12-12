import * as T from "three";
import {batchScenery, buildInteriorRoom, makeToonMaterial, paintedFinish, type StageSetHandle} from "../../engine";
import {cue} from "./PLAN";

const toon = (color: string) => makeToonMaterial({color, blotch: .045});
const ink = toon("#352843"), chalk = toon("#fff4d9"), stone = toon("#c2b1a7");
const sand = toon("#deb88a"), wood = toon("#9f6753"), leather = toon("#704a41");
const blue = toon("#385bab"), sky = toon("#83b9d6"), pane = toon("#3d5980");
const green = toon("#178b85"), mint = toon("#9de0bf"), red = toon("#c34453");
const yellow = toon("#edb953"), purple = toon("#8177a2"), asphalt = toon("#686e86");
const roadFinish = paintedFinish("asphalt", 1.8);
const tableFinish = paintedFinish("oak", .8);
const cube = new T.BoxGeometry();
const cylinder = new T.CylinderGeometry(1, 1, 1, 18);
const sphere = new T.SphereGeometry(1, 16, 12);
const ease = (t: number, a: number, b: number) => T.MathUtils.smootherstep(t, a, b);

export type BrandImages = {mercury: HTMLImageElement; sm: HTMLImageElement; watsons: HTMLImageElement};
type Signs = {mercury: T.Material; sm: T.Material; watsons: T.Material};

function stage(id: string): StageSetHandle {
  return {id, group: new T.Group(), sockets: {}, practicals: []};
}
function group(parent: T.Group, x = 0, y = 0, z = 0) {
  const g = new T.Group();
  g.position.set(x, y, z);
  parent.add(g);
  return g;
}
function shape(parent: T.Group, geometry: T.BufferGeometry, mat: T.Material,
  w: number, h: number, d: number, x = 0, y = 0, z = 0) {
  const mesh = new T.Mesh(geometry, mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(w, h, d);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
const box = (g: T.Group, m: T.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  shape(g, cube, m, w, h, d, x, y, z);
const ball = (g: T.Group, m: T.Material, w: number, h: number, d: number, x = 0, y = 0, z = 0) =>
  shape(g, sphere, m, w, h, d, x, y, z);

function path(g: T.Group, mat: T.Material, y = 0) {
  box(g, mat, 22, .22, 18, 0, y - .11, -2);
}

function cross(g: T.Group, x: number, y: number, z: number, size: number, mat = chalk) {
  box(g, mat, size, size * .29, .028, x, y, z);
  box(g, mat, size * .29, size, .030, x, y, z);
}

function bottle(g: T.Group, color: T.Material, x: number, y: number, z: number, scale = 1) {
  shape(g, cylinder, color, .045 * scale, .15 * scale, .045 * scale, x, y + .075 * scale, z);
  shape(g, cylinder, chalk, .037 * scale, .022 * scale, .037 * scale, x, y + .16 * scale, z);
}

function storefront(g: T.Group, color: T.Material, x: number, y: number, z: number, scale = 1, sign?: T.Material) {
  const shop = group(g, x, y, z);
  shop.scale.setScalar(scale);
  box(shop, color, 1.61, 2.22, .80, 0, 1.11, -.42);
  box(shop, pane, 1.38, 1.55, .054, 0, .81, -.005);
  box(shop, stone, 1.44, .09, .43, 0, .045, .13);
  box(shop, color, 1.64, .39, .31, 0, 1.96, .10);
  if (sign) signFace(shop, sign, 1.59, .344, 0, 1.96, .261);
  else cross(shop, 0, 1.96, .272, .25);
  for (const i of [-1, 1]) {
    box(shop, chalk, .052, 1.58, .068, i * .63, .84, .036);
    box(shop, color, .057, 1.58, .078, i * .19, .84, .036);
  }
  box(shop, sky, .32, 1.47, .035, 0, .81, .07);
  box(shop, chalk, .024, .22, .032, .105, .81, .102);
  for (let j = 0; j < 3; j++) {
    box(shop, chalk, .33, .028, .092, -.41, .51 + j * .28, .051);
    for (let i = 0; i < 3; i++) bottle(shop, [mint, yellow, chalk][(i + j) % 3], -.51 + i * .105, .54 + j * .28, .094, .75);
    box(shop, chalk, .33, .027, .086, .41, .51 + j * .28, .051);
    for (let i = 0; i < 3; i++) box(shop, [red, sky, mint][(i + j) % 3], .072, .097, .035, .31 + i * .1, .58 + j * .28, .108);
  }
  return shop;
}

function signMaterial(canvas: HTMLCanvasElement) {
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 8;
  return new T.MeshBasicMaterial({map: texture, toneMapped: false});
}

function signFace(g: T.Group, mat: T.Material, w: number, h: number, x: number, y: number, z: number) {
  const face = new T.Mesh(new T.PlaneGeometry(w, h), mat);
  face.position.set(x, y, z);
  g.add(face);
}

function officialSign(logo: HTMLImageElement, background: string, panelHeight: number, logoWidth: number) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = panelHeight;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = background;
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  const height = logoWidth * logo.naturalHeight / logo.naturalWidth;
  ctx.drawImage(logo, (canvas.width - logoWidth) / 2, (canvas.height - height) / 2, logoWidth, height);
  return signMaterial(canvas);
}

function mercurySign(logo?: HTMLImageElement) {
  const canvas = document.createElement("canvas");
  canvas.width = 1024;
  canvas.height = 224;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff5e4";
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#c1283e";
  if (logo) {
    for (let row = 0; row < 3; row++) {
      ctx.fillRect(25, 70 + 22 * row, 101, 17);
      ctx.fillRect(898, 70 + 22 * row, 101, 17);
    }
    ctx.drawImage(logo, 140, 39, 744, 744 * logo.naturalHeight / logo.naturalWidth);
  } else {
    ctx.font = "bold 89px Georgia, serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("MERCURY DRUG", 512, 120, 950);
  }
  return signMaterial(canvas);
}

function mercuryStorefront(g: T.Group, sign: T.Material, x: number, y: number, z: number, scale = 1) {
  const shop = group(g, x, y, z);
  shop.scale.setScalar(scale);
  box(shop, chalk, 1.88, 2.31, .84, 0, 1.155, -.42);
  box(shop, pane, 1.65, 1.55, .055, 0, .91, .011);
  box(shop, stone, 1.91, .10, .40, 0, .05, .139);
  box(shop, chalk, 1.88, .13, .33, 0, 1.68, .100);
  box(shop, red, 1.89, .043, .34, 0, 1.752, .105);
  box(shop, chalk, 1.88, .43, .30, 0, 1.973, .095);
  signFace(shop, sign, 1.83, .400, 0, 1.973, .248);
  box(shop, chalk, 1.91, .074, .34, 0, 2.204, .084);
  for (const x of [-.86, -.215, .215, .86]) {
    box(shop, chalk, Math.abs(x) > .8 ? .081 : .029, 1.53, .105, x, .91, .056);
  }
  for (const side of [-1, 1]) {
    box(shop, sky, .191, 1.46, .026, side * .100, .888, .077);
    box(shop, chalk, .019, .151, .039, side * .039, .892, .108);
    box(shop, red, .635, .038, .110, side * .519, .575, .107);
    for (let shelf = 0; shelf < 3; shelf++) {
      const h = .425 + shelf * .303;
      box(shop, chalk, .57, .029, .084, side * .536, h, .081);
      for (let i = 0; i < 5; i++) {
        const color = [mint, red, yellow, chalk, sky][(i + shelf + (side > 0 ? 2 : 0)) % 5];
        const px = side * .536 + (i - 2) * .109;
        if (i % 3 === 0) bottle(shop, color, px, h + .019, .093, .71);
        else box(shop, color, .082, .091 + i % 2 * .04, .033, px, h + .080, .095);
      }
    }
  }
  return shop;
}

function planter(g: T.Group, x: number, z: number) {
  shape(g, cylinder, purple, .19, .29, .19, x, .145, z);
  ball(g, green, .22, .21, .20, x, .42, z);
  ball(g, mint, .13, .19, .14, x + .13, .49, z);
}

function mall(signs: Signs, other = false) {
  const set = stage(other ? "other" : "mall"), g = set.group;
  path(g, stone);
  const wall = other ? purple : blue;
  box(g, wall, 5.2, 3.84, .22, -.87, 2.28, -2.05);
  box(g, pane, 4.83, 2.83, .12, -.85, 1.59, -1.82);
  box(g, chalk, 4.95, .16, .66, -.84, 2.97, -1.43);
  box(g, wall, 4.88, .61, .49, -.84, 3.31, -1.49);
  box(g, sky, 4.77, .41, .11, -.86, 3.37, -1.19);
  for (let i = 0; i < 7; i++) box(g, chalk, .045, .40, .047, -3.20 + i * .77, 3.36, -1.12);
  for (const x of [-2.93, 1.17]) box(g, chalk, .18, 2.88, .44, x, 1.44, -.86);
  box(g, chalk, 4.28, .22, .65, -.86, 2.76, -.82);
  box(g, yellow, 3.89, .051, .21, -.86, 2.65, -.68);
  box(g, chalk, 3.88, .075, 1.75, -.86, .04, -.59);
  if (other) mercuryStorefront(g, signs.mercury, -.76, .08, -1.04, 1.04);
  else {
    storefront(g, green, -.76, .08, -1.04, 1.04, signs.watsons);
    box(g, chalk, 2.24, .37, .13, -.41, 3.20, -1.03);
    signFace(g, signs.sm, 2.18, .315, -.41, 3.20, -.963);
  }
  for (let i = 0; i < 9; i++) {
    box(g, i % 2 ? sky : pane, .077, 1.86, .032, -2.49 + i * .38, 1.04, -1.69);
  }
  if (!other) {
    box(g, roadFinish, 1.14, .022, 6.1, .69, .014, 2.78);
    for (let i = 0; i < 6; i++) box(g, chalk, .097, .009, .332, .69, .029, .06 + i * .89);
    for (const x of [.08, 1.30]) box(g, chalk, .08, .065, 6.1, x, .039, 2.78);
    for (let i = 0; i < 4; i++) box(g, chalk, .88, .007, .071, .69, .029, 1.90 + i * .16);
    mercuryStorefront(g, signs.mercury, 1.54, .025, .29, .98);
    box(g, purple, 1.12, 1.92, .66, 3, .97, -.07);
    box(g, sand, 1.22, .24, .72, 3, 1.95, -.03);
  } else {
    storefront(g, purple, 1.92, .025, -1.29, .99);
    box(g, mint, 1.91, .055, .28, .40, .043, .54);
  }
  for (let i = 0; i < 7; i++) box(g, slate(i), .027, .009, 4.0, -3.3 + i * .53, .008, .89);
  planter(g, -2.49, -.12);
  if (other) planter(g, 1.84, -.05);
  return set;
}
const slate = (i: number) => i % 2 === 0 ? chalk : sky;

function shoe(g: T.Group, x: number, z: number, color: T.Material) {
  const s = group(g, x, .92, z);
  box(s, ink, .157, .048, .317, 0, .025, 0);
  ball(s, color, .074, .046, .149, 0, .077, .005);
  ball(s, color, .069, .075, .075, 0, .104, -.065);
  for (let i = 0; i < 3; i++) box(s, chalk, .075, .012, .011, 0, .137 - i * .008, -.044 + i * .029);
  return s;
}

function street(sign: T.Material) {
  const set = stage("street"), g = set.group;
  path(g, sand);
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * 2.20;
    box(g, i % 2 ? wood : sand, 2.19, 3.4, .66, x, 1.7, -2.12);
    box(g, chalk, 2.23, .14, .74, x, 3.17, -2.04);
    for (const dx of [-.50, .50]) box(g, pane, .63, .69, .037, x + dx, 2.52, -1.763);
  }
  mercuryStorefront(g, sign, .59, .02, -1.34, .95);
  for (let i = 0; i < 12; i++) {
    const awning = box(g, i % 2 ? red : chalk, .138, .042, .42, -.14 + i * .137, 1.70, -.90);
    awning.rotation.x = .21;
  }
  box(g, chalk, 5.2, .071, .46, -.36, .042, -1.05);
  box(g, tableFinish, .95, .11, .62, -.73, .86, .19);
  for (const x of [-1.06, -.41]) {
    for (const z of [-.01, .39]) box(g, leather, .085, .81, .093, x, .41, z);
  }
  const lead = shoe(g, -.82, .27, leather);
  shoe(g, -.55, .22, purple).rotation.y = -.21;
  shoe(g, -.99, .13, ink).rotation.y = .25;
  box(g, wood, .31, .22, .32, -.72, .11, .22);
  box(g, chalk, 4.35, .035, .04, -.58, .027, .89);
  set.onTick = t => {
    lead.rotation.y = -.33 + .48 * ease(t, 20.1, 20.60);
    lead.position.z = .24 + .08 * ease(t, 20.1, 20.60);
  };
  return set;
}

function desk(g: T.Group, width: number) {
  box(g, wood, width, .14, 1.15, 0, .91, 0);
  box(g, ink, width - .15, .08, .91, 0, .80, 0);
  for (const x of [-width * .38, width * .38]) {
    for (const z of [-.35, .35]) box(g, leather, .13, .80, .13, x, .40, z);
  }
}

function paper(g: T.Group, x: number, y: number, z: number, color: T.Material, angle: number, scale = 1) {
  const doc = group(g, x, y, z);
  doc.scale.setScalar(scale);
  doc.rotation.y = angle;
  box(doc, color, .34, .012, .46);
  box(doc, ink, .19, .003, .028, -.037, .007, -.144);
  for (let i = 0; i < 5; i++) box(doc, ink, .208 - (i % 3) * .025, .002, .008, -.015, .008, -.078 + i * .041);
  return doc;
}

function office() {
  const set = stage("office"), g = set.group;
  const {batch} = buildInteriorRoom(g, set.practicals, {
    width: 5.6, depth: 5.2, height: 3.2, wallColor: "#d6b998", dadoColor: "#5c7290",
    hasBackWindow: true, pendantIntensity: .72,
  });
  batch.box(blue, .86, 1.13, .28, 1.33, .58, -2.08);
  for (let i = 0; i < 3; i++) batch.box(chalk, .70, .025, .053, 1.33, .28 + i * .24, -1.906);
  batch.flush(g);
  desk(g, 2.03);
  const letter = paper(g, -.41, .986, .14, chalk, -.18, 1.04);
  const pen = box(g, ink, .021, .021, .238, -.19, 1.008, .19);
  pen.rotation.y = -.23;
  const lease = paper(g, .15, .99, -.08, chalk, .10);
  const left = paper(g, -.81, .995, -.12, sky, -.12);
  const right = paper(g, .81, .995, -.10, mint, .17);
  const coinPiles = [-.36, .66].map((x, side) => {
    const pile = group(g, x, .995, .33);
    for (let i = 0; i < 2 + 3 * side; i++) {
      shape(pile, cylinder, yellow, .047, .020, .047, 0, .012 + i * .020, 0);
    }
    return pile;
  });
  set.onTick = t => {
    const withdraw = ease(t, 46.50, 47.20);
    coinPiles[0].position.x = -.40 + .31 * ease(t, 44.68, 45.27) - .36 * withdraw;
    coinPiles[1].position.x = .74 - .36 * ease(t, 45.34, 45.93) + .37 * withdraw;
    coinPiles.forEach(pile => { pile.visible = t >= cue.rent && t < cue.venture; });
    letter.visible = pen.visible = t < cue.rent;
    lease.visible = t >= cue.rent && t < cue.venture;
    left.visible = right.visible = t >= cue.venture;
    const deal = ease(t, 49.00, 50.33);
    left.position.x = -.82 + .65 * deal;
    right.position.x = .83 - .66 * deal;
    left.rotation.y = -.12 * (1 - deal);
    right.rotation.y = .17 * (1 - deal);
  };
  return set;
}

function tower(g: T.Group, x: number, z: number, height: number, entrance = false) {
  const b = group(g, x, .98, z);
  if (entrance) {
    box(b, pane, .69, height, .065, 0, height / 2, -.19);
    for (const side of [-1, 1]) box(b, blue, .14, height, .45, side * .275, height / 2);
    box(b, blue, .69, .12, .45, 0, height - .06);
  } else {
    box(b, blue, .69, height, .45, 0, height / 2);
    for (let i = 0; i < 3; i++) box(b, sky, .10, height * .57, .032, -.23 + i * .23, height * .55, .237);
  }
  box(b, chalk, .75, .055, .49, 0, height);
  return b;
}

function model(signs: Signs) {
  const set = stage("model"), g = set.group;
  path(g, purple);
  box(g, sky, 10, 4, .12, 0, 1.99, -3);
  const platform = group(g);
  platform.position.z = .18;
  desk(platform, 2.08);
  box(g, chalk, 1.98, .035, 1.26, 0, .99, .23);
  box(g, asphalt, 1.88, .009, .170, 0, 1.013, .44);
  for (let i = 0; i < 8; i++) box(g, chalk, .091, .005, .018, -.79 + i * .22, 1.02, .44);
  const shopMall = tower(g, -.41, -.19, .61, true);
  const high = tower(g, .40, -.15, .81);
  signFace(shopMall, signs.sm, .65, .096, 0, .567, .256);
  signFace(high, signs.sm, .65, .096, 0, .765, .256);
  const teal = storefront(g, green, -.41, 1.015, .09, .205, signs.watsons);
  const competitor = mercuryStorefront(g, signs.mercury, .49, 1.015, .25, .22);
  const gate = group(g, .43, 1.20, .59);
  for (const dx of [-.24, .24]) box(gate, ink, .025, .26, .041, dx, -.065);
  const arm = group(gate, -.24);
  box(arm, red, .48, .052, .030, .24);
  for (let i = 0; i < 5; i++) box(arm, chalk, .028, .053, .035, .05 + i * .09);
  const annex = tower(g, .69, -.27, .35);
  annex.scale.x = .57;
  set.onTick = t => {
    const opening = t < cue.legend;
    shopMall.scale.y = opening ? .95 : .49 + .51 * ease(t, 30.48, 31.34);
    const highRise = opening ? ease(t, 9.65, 10.57) : ease(t, 31.26, 32.22);
    high.visible = highRise > 0 && t < cue.arrival;
    high.scale.y = highRise;
    const annexRise = opening ? ease(t, 10.66, 11.60) : 0;
    annex.visible = annexRise > 0;
    annex.scale.y = annexRise;
    teal.visible = t >= cue.arrival;
    teal.position.z = .43 - .42 * ease(t, 51.77, 53.13);
    competitor.visible = (t >= cue.barred && t < cue.correction) || t >= cue.strategy;
    competitor.position.z = t < cue.venture ? .35 : .25 + .49 * ease(t, 69.55, 71.57);
    gate.visible = t >= cue.barred && t < cue.correction;
    arm.rotation.z = Math.PI * .42 * (1 - ease(t, 33.56, 34.13));
  };
  return set;
}

function house(signs: Signs) {
  const set = stage("house"), g = set.group;
  path(g, mint);
  box(g, sky, 12, 4, .16, 0, 1.99, -3);
  box(g, chalk, 1.61, 1.73, .98, -.39, .93, -.65);
  const roof = shape(g, new T.CylinderGeometry(1, 1, 1, 3), blue, 1.01, .99, .73, -.39, 1.99, -.65);
  roof.rotation.x = Math.PI / 2;
  roof.rotation.y = Math.PI;
  storefront(g, green, -.39, .09, -.14, .57, signs.watsons);
  box(g, sand, .81, .045, 1.20, -.39, .028, .47);
  const rival = mercuryStorefront(g, signs.mercury, .84, .02, .44, .38);
  planter(g, -1.46, -.41);
  planter(g, 1.38, -.55);
  set.onTick = t => {
    const approach = ease(t, 58.83, 60.20);
    rival.position.x = 1.21 - .40 * approach;
    rival.position.z = .58 - .29 * approach;
    rival.rotation.y = -.22 * (1 - approach);
  };
  return set;
}

export function buildSets(logos: BrandImages) {
  const signs = {
    mercury: mercurySign(logos.mercury),
    sm: officialSign(logos.sm, "#fff5e4", 148, 952),
    watsons: officialSign(logos.watsons, "#008b89", 222, 920),
  };
  const sets = [mall(signs), mall(signs, true), street(mercurySign()), model(signs), house(signs)];
  sets.forEach(set => batchSetGroups(set.group));
  return [...sets, office()];
}

// Motion is applied to parent groups. Merge only the geometry attached to each group.
function batchSetGroups(parent: T.Group) {
  for (const child of parent.children) {
    if (child instanceof T.Group) batchSetGroups(child);
  }
  batchScenery(parent);
}
