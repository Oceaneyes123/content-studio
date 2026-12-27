import * as T from "three";
import { ball, boards, box, bulb, chair, character, cup, cylinder, group, mesh, phone, picture, plankDoor, scene, sign, table, texture, wall } from "../_silent-preview/stage.js";

const pine = 0x8e6450;
const cream = 0xc8a986;
const terracotta = 0x895641;
const blue = 0x23495a;
const twin = { skin: 0xd69e75, hair: 0x574334, hairAccent: 0x9b7763, beard: false };
const robe = { ...twin, shirt: 0xacaba1, jacket: 0x9fadae, pants: 0x827f75, shoe: 0x654c42, openJacket: true };
const tux = { ...twin, shirt: 0xf9ebcd, jacket: 0x17283d, pants: 0x222e45, shoe: 0x28242a, openJacket: true };
const narr = { shirt: 0x547a72, jacket: 0x547a72, skin: 0xad714e, hair: 0x281c17, pants: 0x343e4c };
const silk = { jacket: 0x933b48, shirt: 0xc77468, pants: 0x613642, shoe: 0x53323c };

function books(parent, x, y, z) {
  const row = group(parent, x, y, z);
  [0x873f2a, 0x395b49, 0xbba04f, 0x5d5956, 0x9b505a].forEach((color, i) => {
    const h = .24 + i % 3 * .041;
    box(row, color, i * .108, h / 2, 0, .095, h, .2);
    box(row, 0xc6a374, i * .108, h * .71, .105, .065, .011, .009);
    box(row, 0xd2b289, i * .108, h * .23, .105, .071, .007, .009);
  });
  return row;
}
function panes(parent, x, y, z, width, height, color, dividers = true) {
  for (const side of [-1, 1]) {
    box(parent, color, x + side * width / 2, y, z, .065, height + .1, .15);
    box(parent, color, x, y + side * height / 2, z, width + .1, .065, .15);
  }
  if (dividers) {
    box(parent, color, x, y, z, .045, height, .11);
    box(parent, color, x, y - .04, z, width, .042, .11);
  }
  box(parent, color, x, y - height / 2 - .055, z + .055, width + .18, .045, .33);
}
function curtain(parent, x, y, z, color) {
  const bundle = group(parent, x, y, z);
  for (let i = 0; i < 9; i++) box(bundle, i % 2 ? color : 0x434f55, i * .048, 0, .035 * Math.sin(i * 1.6), .06, 2.12, .105);
  return bundle;
}
function mugHook(parent, x, y, z) {
  const item = cup(parent, 0xe1b68b, x, y, z);
  item.rotation.z = Math.PI;
}
function shelf(parent, x, y, z, w, color = pine) {
  box(parent, color, x, y, z, w, .08, .37);
  for (const side of [-1, 1]) box(parent, color, x + side * w * .4, y - .13, z -.08, .06, .19, .14);
}
function cabinet(parent, x, z, w, color) {
  box(parent, color, x, .48, z, w, .96, .59);
  box(parent, cream, x, .98, z, w + .07, .08, .69);
  for (let i = 0; i < Math.floor(w / .5); i++) {
    const dx = x - w / 2 + .26 + i * .5;
    box(parent, color, dx, .47, z + .31, .46, .82, .047);
    box(parent, 0x503932, dx + .13, .72, z + .346, .09, .019, .025);
  }
}
function cat(parent) {
  const obj = group(parent);
  ball(obj, 0xc48348, 0, .16, 0, .12, .12, .26);
  ball(obj, 0xd39554, 0, .22, .18, .096, .10, .10);
  ball(obj, 0xf0c593, 0, .17, .237, .066, .048, .048);
  for (const side of [-1, 1]) {
    cylinder(obj, 0xbb7640, side * .055, .323, .167, .008, .038, .09, 3).rotation.z = side * -.22;
    ball(obj, 0x292322, side * .044, .244, .258, .012, .013, .007);
  }
  const paws = [];
  for (const x of [-.069, .069]) for (const z of [-.13, .13]) {
    const leg = group(obj, x, .137, z);
    cylinder(leg, 0xbf7d42, 0, -.068, 0, .033, .024, .135, 7);
    paws.push(leg);
  }
  const tail = group(obj, 0, .186, -.21);
  cylinder(tail, 0x9a5a32, 0, .11, -.05, .021, .035, .245, 7).rotation.x = -.41;
  return { obj, place(x, z, angle, t, moving = 0) {
    obj.position.set(x, 0, z);
    obj.rotation.y = angle;
    paws.forEach((leg, i) => { leg.rotation.x = moving * Math.sin(t * 17 + i % 3 * Math.PI) * .48; });
    tail.rotation.z = Math.sin(t * 3.2) * .22;
  } };
}
function outdoors(parent, z, dusk = true) {
  for (let i = 0; i < 13; i++) {
    const x = -6 + i;
    const height = 1.1 + Math.sin(i * 4.7) * .15;
    cylinder(parent, 0x384742, x, .45, z, .064, .09, .94);
    ball(parent, dusk ? 0x2d483e : 0x365555, x, height, z, .58, .92, .47);
  }
}
export function callHouse() {
  const world = scene(0x162737, 0x343c37, 0xfae2b4, 0x6586a5);
  // Open-sided sets physically separate the narrator's room from the house across the yard.
  const near = group(world, 0, 0, 2.04);
  box(near, 0x3d4d50, 0, .37, 0, 5, .73, .12);
  panes(near, 0, 1.62, 0, 3.04, 1.81, 0x24383f, false);
  box(near, 0x52616a, 0, 2.69, 0, 4.5, .34, .14);
  curtain(near, -1.52, 1.62, .13, 0x656c69);
  const curtainRight = curtain(near, 1.27, 1.62, .13, 0x656c69);
  const mobile = phone(world, -.51, 1.52, 2.39, .285);
  const host = character(world, "staff", narr);
  const dish = group(world, .64, 1.015, 2.075);
  cylinder(dish, 0x6d9398, 0, 0, 0, .18, .13, .043);
  const key = group(dish, 0, .035, 0);
  mesh(key, new T.TorusGeometry(.045, .008, 7, 15), 0xcab471, -.045, 0, 0).rotation.x = Math.PI / 2;
  box(key, 0xcab471, .022, 0, 0, .11, .012, .022);
  box(key, 0xcab471, .061, 0, .019, .028, .012, .022);
  const far = group(world, .83, 0, -1.7);
  const siding = 0x365452;
  wall(far, siding, -1.65, 0, 1.35, 3.36);
  wall(far, siding, 1.65, 0, 1.35, 3.36);
  box(far, siding, 0, .35, 0, 2, .7, .18);
  box(far, siding, 0, 2.86, 0, 2, .98, .18);
  for (let i = 0; i < 9; i++) for (const side of [-1, 1]) box(far, 0x66816e, side * 1.65, .16 + i * .37, .102, 1.35, .02, .016);
  panes(far, 0, 1.55, .1, 1.98, 1.7, 0x68452d, false);
  box(far, 0x68452d, 0, 1.21, .1, 1.99, .046, .105);
  box(far, 0x68452d, 0, 1.56, .10, .046, 1.7, .105);
  const interior = group(far, 0, 0, -1.15);
  wall(interior, 0xc88454, 0, -.55, 5, 3.5);
  cabinet(interior, 0, -.31, 3.3, 0x9c5e3f);
  bulb(interior, 0, 2.18, .5, 0xffa754, 29);
  box(far, 0x1b2b31, 0, 3.36, 0, 5.05, .19, .65);
  const pete = character(far, "dad", robe);
  const grahamCup = cup(far, 0x3e747e, 0, 1.02, -.11);
  const peteCup = cup(far, 0xecd6a7, .4, 1.02, -.11, true);
  const yardCat = cat(world);
  outdoors(world, -4.65);
  for (let i = 0; i < 9; i++) box(world, 0x5e6257, .32 + (i % 2) * .15, .006, -1.26 + i * .29, .36, .025, .16).rotation.y = .22 * Math.sin(i * 2);
  return { world, curtainRight, mobile, host, dish, key, pete, grahamCup, peteCup, cat: yardCat };
}
export function kitchen() {
  const world = scene(0x4f3d33, 0x80644e);
  boards(world, [0x8e6c55, 0x96765d, 0x886954, 0x9e846b]);
  wall(world, 0xb78764, 0, -2.25, 8);
  wall(world, 0x674d3c, -3.5, -1.43, .14, 3.5, 1.65);
  cabinet(world, -.85, -1.86, 5.18, 0x775140);
  for (let i = 0; i < 17; i++) for (let j = 0; j < 3; j++) box(world, i % 3 ? 0xccb29b : 0xd5bc9d, -3.39 + i * .301, 1.12 + j * .148, -2.152, .29, .135, .027);
  box(world, 0x624b3f, 1.35, 2.36, -2.02, 1.2, .65, .42);
  mugHook(world, -2.5, 1.85, -2.01);
  mugHook(world, -2.17, 1.85, -2.01);
  shelf(world, -.6, 1.63, -1.97, 1.52);
  const cookbooks = books(world, -.94, 1.68, -1.91);
  const counter = table(world, .36, .14, 1.66, .8, pine, .91);
  const spareChair = chair(world, 1.53, -.03);
  spareChair.rotation.y = -1.04;
  chair(world, -.24, -.72).rotation.y = Math.PI;
  const bulbShade = cylinder(world, cream, .36, 2.7, .03, .14, .37, .24, 12);
  bulbShade.material = bulbShade.material.clone();
  bulbShade.material.emissive.setHex(0x573324);
  bulb(world, .36, 2.52, .03, 0xffb65d, 21);
  const peteSeat = character(world, "dad", robe);
  const witness = character(world, "staff", narr);
  const grahamCup = cup(world, 0x3e747e, .08, .96, .11);
  const peteCup = cup(world, 0xecd6a7, .41, .96, .08, true);
  const cameraPhone = phone(world, -.36, 1.25, -.11, .31);
  const kitten = cat(world);
  const photoTexture = texture(760, 590, (ctx, w, h) => {
    ctx.fillStyle = "#e2cc9c"; ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = "#72583c"; ctx.fillRect(28, 27, w - 56, 446);
    ctx.fillStyle = "#a89164"; ctx.fillRect(40, 43, w - 80, 212);
    ctx.fillStyle = "#7d7e52"; ctx.fillRect(40, 256, w - 80, 202);
    for (const x of [184, 559]) {
      ctx.fillStyle = "#514433"; ctx.fillRect(x - 24, 95, 24, 190);
      ctx.fillStyle = "#888553"; ctx.beginPath(); ctx.ellipse(x - 12, 106, 76, 58, 0, 0, Math.PI * 2); ctx.fill();
    }
    function fill(points, color) {
      ctx.fillStyle = color; ctx.beginPath(); points.forEach(([x,y], i) => i ? ctx.lineTo(x,y) : ctx.moveTo(x,y)); ctx.closePath(); ctx.fill();
    }
    for (const [x, shirt] of [[279, "#ccaa66"], [478, "#92704b"]]) {
      fill([[x-52,204],[x-35,181],[x+35,181],[x+55,204],[x+46,313],[x-45,314]], shirt);
      fill([[x-39,310],[x+43,311],[x+31,440],[x+2,440],[x-5,347],[x-16,440],[x-45,440]], "#474337");
      fill([[x-37,135],[x-29,107],[x+30,103],[x+42,143],[x+24,176],[x-23,172]], "#dcaa78");
      fill([[x-40,140],[x-34,106],[x-8,94],[x+31,100],[x+42,127],[x-18,123]], "#463c2e");
      ctx.fillStyle = "#44372a"; ctx.fillRect(x - 15, 140, 6, 4); ctx.fillRect(x + 15, 140, 6, 4);
      if (x > 400) fill([[x+16,132],[x+31,127],[x+31,131],[x+18,137]], "#f4c69b");
    }
    ctx.strokeStyle = "#3a3427"; ctx.lineWidth = 10;
    for (const x of [292, 461]) { ctx.beginPath(); ctx.arc(x, 387, 52, 0, Math.PI * 2); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(292,387); ctx.lineTo(363,297); ctx.lineTo(382,387); ctx.lineTo(292,387); ctx.moveTo(382,387); ctx.lineTo(451,289); ctx.lineTo(461,387); ctx.stroke();
    ctx.fillStyle = "#433927"; ctx.font = "italic 52px Georgia"; ctx.textAlign = "center"; ctx.fillText("Graham  &  Pete", w / 2, 546);
  });
  const photo = group(world, -.32, 1.93, -2.04);
  box(photo, 0xb29a73, 0, 0, 0, .65, .51, .014);
  picture(photo, photoTexture, 0, 0, .01, .64, .497);
  return { world, cookbooks, pete: peteSeat, host: witness, grahamCup, peteCup, mobile: cameraPhone, chair: spareChair, cat: kitten, photo, counter };
}
export function hallway() {
  const world = scene(0x283535, 0x563f39, 0xffd1a5, 0x879faf);
  boards(world, [0x5e4940, 0x6c5446, 0x72594a], { width: 7, depth: 7 });
  box(world, 0x396062, -.2, .019, .47, 1.36, .017, 3.64);
  for (const x of [-.81, .45]) box(world, 0x999377, x, .033, .47, .032, .01, 3.46);
  const doors = [plankDoor(world, { x: -2.5, z: -1.55, color: blue }), plankDoor(world, { x: .55, z: -1.55, color: 0x87644e })];
  for (const [x,w] of [[-3.15,1.18],[-.44,1.99],[2.37,1.19]]) wall(world, 0x6b8076,x,-1.62,w);
  for (const x of [-1.93,1.12]) box(world, 0x6b8076,x,2.84,-1.62,1.39,1.21,.15);
  table(world,-.32,-.8,.87,.43,0x604535,1.00);
  const mobile = phone(world, -.28, 1.29, -.73, .28);
  const letter = group(world, -.38, 1.15, -.29);
  box(letter, 0xd3c295, 0, 0, 0, .42, .27, .018);
  sign(letter, ["PETE", "WEDDING INVITATION"], { x:0,y:0,z:.012,w:.405,h:.25,font:70 });
  cylinder(world, cream, -.65, 1.4, -.97, .095, .22, .23);
  bulb(world, -.65, 1.32, -.91, 0xffba7d, 12);
  const keys = group(world, -.27, 1.12, -.52);
  for (const x of [-.043, .016]) {
    mesh(keys, new T.TorusGeometry(.031, .007, 5, 12), 0xcdac60, x, .012, 0).rotation.x = Math.PI / 2;
    box(keys, 0xcb9f51, x, .01, .054, .023, .009, .071);
    box(keys, 0xcb9f51, x + .02, .01, .083, .038, .009, .017);
  }
  return { world, doors, mobile, letter, keys, host: character(world,"staff",narr), pete: character(world,"dad",robe) };
}
export function spareRoom() {
  const world = scene(0x443840, 0x574639, 0xffbc8b, 0x7c8f98);
  wall(world, 0x635c65, 0, -1.97, 7);
  boards(world,[0x715648,0x7c6157,0x6d5550]);
  for (const x of [-2.4, 1.9]) {
    box(world, 0x886851, x, .25, -1.45, .7, .5, .65);
    box(world, 0xb99b73, x, .47, -1.45, .73, .14, .67);
  }
  const t = table(world,-.23,-.97,1.95,.73,0x745540,.81);
  bulb(world, .24, 1.86, -.63, 0xffbc63, 16);
  const caseBox = group(world, -.53, .94, -.79);
  box(caseBox, 0x8d363b, 0, 0, 0, .55, .19, .37);
  const lidHinge = group(caseBox, 0, .098, -.185);
  box(lidHinge, 0xa14747, 0, 0, .185, .55, .035, .37);
  for (const x of [-.17,.17]) box(caseBox, 0xcf9e6a,x,.02,.19,.053,.091,.011);
  box(caseBox, 0x402c2f,0,-.026,.255,.18,.034,.04);
  const tape = group(world,.42,.96,-.72);
  box(tape, 0x2b2b35, 0, 0, 0, .3,.186,.037);
  sign(tape,["FOR BOTH OF YOU"],{x:0,y:.036,z:.022,w:.26,h:.077,font:73});
  for (const x of [-.055,.055]) cylinder(tape, 0xd8bd91,x,-.02,.023,.024,.024,.012).rotation.x=Math.PI/2;
  const player = group(world,.52,.99,-.97);
  box(player,0x443c3d,0,0,0,.67,.27,.33);
  for (let i = 0; i < 12; i++) box(player,0x7a6d62,-.26 + i * .023,0,.17,.008,.147,.014);
  box(player,0x928677,.133,.009,.171,.225,.128,.018);
  const led = mesh(player, new T.SphereGeometry(.015, 7, 5), new T.MeshBasicMaterial({color:0xf38052,toneMapped:false}), .275, .064, .176);
  const note = group(world,-.30,1.08,-.48);
  box(note,0xe7d3ab,0,0,0,.40,.24,.013);
  sign(note,["GRAHAM & PETE","Play the whole tape."],{x:0,y:0,z:.009,w:.385,h:.224,font:78});
  return { world, caseBox, lid:lidHinge, note, tape, player, led, desk:t, pete: character(world,"dad",robe), host:character(world,"staff",narr) };
}
export function florida() {
  const world = scene(0x2f4648, 0x8b795b, 0xffe0b7, 0xa1c9c8);
  wall(world, 0x526e6e, 0, -2.6, 10);
  for (let i = -4; i <= 4; i++) {
    box(world, 0x758b81, i, 1.3, -2.51, .035, 2.5, .07);
    box(world, 0x8c8e70, i, 2.72, -2.49, .2, .19, .11);
  }
  for (let i = -4; i <= 4; i++) {
    const x = i * .42;
    const y = 2.86 + .16 * (i / 4) ** 2;
    const small = new T.MeshBasicMaterial({color:0xf9bc6f,toneMapped:false});
    mesh(world,new T.SphereGeometry(.035,8,6),small,x,y,-2.25);
  }
  const roseTable = table(world, 1.17, -1.66, 1.25, .61, 0xc0a582, .88);
  cylinder(roseTable, 0x426b68, 0, 1.07, 0, .093, .136, .30);
  for (let i = 0; i < 7; i++) {
    const x = .035 * (i - 3), z = Math.sin(i * 7) * .092;
    const y = 1.28 + (i % 3) * .045;
    cylinder(roseTable, 0x4a6e49, x * .6, 1.18, z * .5, .009, .012, .23).rotation.z = -x * 2.7;
    ball(roseTable, i % 3 ? 0xba555a : 0xe29886, x, y, z, .057,.05,.055);
  }
  table(world,-2.1,-1.13,1.19,.75,0xd7bf9a,.81);
  chair(world,-2.27,-1.68).rotation.y = Math.PI;
  chair(world,-1.35,-.99).rotation.y = -.95;
  const placeCard = group(world,-2.02,.966,-.91);
  box(placeCard,0xe8d9b0,0,0,0,.38,.17,.018);
  sign(placeCard,["Pete"],{x:0,y:0,z:.011,w:.366,h:.154,font:151});
  const mate = character(world,"mom",silk);
  const graham = character(world,"dad",tux);
  const bow = group(graham.chest, 0, .535, .148);
  for (const side of [-1, 1]) box(bow,0x761f34,side*.051,0,0,.095,.042,.023).rotation.z = side * .18;
  box(bow,0x8f2d41,0,0,.013,.038,.048,.026);
  return { world, mate, graham, placeCard };
}
