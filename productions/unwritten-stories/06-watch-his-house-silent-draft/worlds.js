import { ease, mix, mount } from "../_silent-preview/player.js";
import { box, character, cup, display, hide, screenMap, stick, table, texture, walk } from "../_silent-preview/stage.js";
import { callHouse, florida, hallway, kitchen, spareRoom } from "./sets.js";

const windowSet = callHouse();
const kitchenSet = kitchen();
const corridor = hallway();
const spare = spareRoom();
const reception = florida();
const memory = kitchen();
const brotherA = character(memory.world, "ben", { shirt: 0x937b3e, jacket: 0x937b3e });
const brotherB = character(memory.world, "ben", { shirt: 0x795737, jacket: 0x795737 });
memory.counter.position.y = -.27;
const tin = box(memory.world, 0x9f5937, -.06, .727, .17, .45, .18, .27);
box(memory.world, 0xbb7950, -.06, .82, .17, .477, .032, .287);
const hotelCup = cup(reception.world, 0xecd8ae, -.42, .88, -.32);
const handsetTable = table(reception.world, -.50, -.35, .55, .49, 0x6d5041, .84);
handsetTable.visible = false;
const video = display(384, 576);
const labels = texture(400, 128, (ctx, w, h) => {
  ctx.fillStyle = "#121e26";
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#8ee2b5";
  ctx.beginPath(); ctx.arc(40, 48, 9, 0, 2 * Math.PI); ctx.fill();
  ctx.fillStyle = "#edf2ec"; ctx.font = "bold 38px system-ui"; ctx.fillText("Graham", 66, 61);
  ctx.fillStyle = "#b3c5ca"; ctx.font = "23px system-ui"; ctx.fillText("Florida • live", 67, 103);
});
const ended = texture(380, 584, (ctx, w, h) => {
  ctx.fillStyle = "#141d27"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#f3e2d9"; ctx.font = "bold 32px system-ui"; ctx.textAlign = "center";
  ctx.fillText("Call ended", w / 2, h * .52);
});
const alert = texture(380, 584, (ctx, w, h) => {
  ctx.fillStyle = "#1d3541"; ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = "#edf1ea"; ctx.font = "bold 45px system-ui"; ctx.textAlign = "center";
  ctx.fillText("Graham", w / 2, h * .36);
  ctx.fillStyle = "#93dfae"; ctx.font = "28px system-ui"; ctx.fillText("Incoming call", w / 2, h * .44);
});
for (const { mobile } of [windowSet, kitchenSet, corridor]) {
  const strip = mobile.screen.clone();
  strip.material = strip.material.clone();
  strip.material.map = labels;
  strip.material.color.setHex(0xffffff);
  strip.scale.y = .155;
  strip.position.y = mobile.h * .412;
  strip.position.z += .001;
  mobile.item.add(strip);
  mobile.strip = strip;
}
for (const pete of [windowSet.pete, kitchenSet.pete, corridor.pete, spare.pete]) {
  box(pete.face, 0xebba92, .049, .033, .105, .017, .005, .004).rotation.z = .88;
}

const frame = (title, set, pos, aim, lens, move, follow) => ({ title, set, pos, aim, lens, move, follow });
const shots = [
  frame("Bow tie and bathrobe", windowSet, [-.48,1.64,3.64],[-.03,1.56,.49],29,[.09,-.025,-.05]),
  frame("Cupboard by touch", windowSet, [2.22,1.85,-.19],[1.16,1.49,-2.03],36,[-.29,.027,-.10]),
  frame("Both men answer", windowSet, [-.55,1.70,3.51],[-.025,1.52,.64],28,[-.07,.018,.02]),
  frame("Close your curtains", windowSet, [-.53,1.62,3.35],[-.49,1.53,2.39],29,[.036,0,-.055]),
  frame("His wife recognizes Pete", windowSet, [-.77,1.72,3.42],[-.47,1.54,2.39],31,[.095,-.07,-.03]),
  frame("The cat chooses", windowSet, [-.97,.43,1.45],[.53,.24,-1.02],39,[.47,.01,-.48],[.48,0,-.57]),
  frame("Cookbooks", kitchenSet, [.30,1.91,-.44],[-.67,1.80,-1.89],52,[-.18,-.018,-.06]),
  frame("Spare key", windowSet, [.42,1.67,2.83],[.65,1.033,2.03],51,[.15,.02,-.04]),
  frame("At the front door", corridor, [-.98,1.69,.91],[-1.89,1.31,-.94],37,[.16,.05,-.18]),
  frame("Two mugs", kitchenSet, [2.56,1.66,1.52],[.48,1.02,.04],47,[-.33,-.03,.03]),
  frame("Boys and one bicycle", kitchenSet, [-.27,1.48,1.16],[-.28,1.38,.04],32,[-.08,-.014,-.18]),
  frame("Pete's eyebrow", kitchenSet, [1.56,1.68,1.05],[.86,1.58,.31],59,[-.09,.03,-.10]),
  frame("The red-case request", kitchenSet, [-.40,1.62,1.00],[-.34,1.27,-.10],35,[.07,-.05,-.06]),
  frame("The second lock", corridor, [2.61,1.68,.92],[1.54,1.25,-1.21],44,[-.19,-.01,-.22]),
  frame("Phone between them", corridor, [-.91,1.39,.70],[-.30,1.27,-.75],42,[.15,.035,-.06]),
  frame("Who owns the recording?", corridor, [1.18,1.48,1.63],[.04,1.38,-.62],40,[-.33,.02,-.10]),
  frame("Pete's invitation", corridor, [.86,1.49,.70],[.71,1.23,-.14],42,[-.05,-.10,-.08]),
  frame("She won't be there", corridor, [.79,1.60,.70],[.65,1.50,-.54],51,[-.14,-.055,.07]),
  frame("The neighbor hesitates", corridor, [-2.0,1.62,.9],[-.56,1.40,-.65],53,[.19,-.04,-.07]),
  frame("Graham takes a minute", reception, [.56,1.66,1.97],[-.37,1.40,-.37],48,[-.17,-.04,-.14]),
  frame("The door opens", corridor, [2.21,1.67,1.23],[.85,1.31,-1.04],34,[-.25,.02,-.27]),
  frame("Under the player", spare, [.69,1.74,.18],[-.51,1.12,-.76],42,[.19,-.08,-.12]),
  frame("Cassette goes in", spare, [.99,1.44,.22],[.36,1.00,-.77],49,[-.11,-.10,-.13]),
  frame("They hear her", spare, [1.82,1.45,1.37],[-.3,1.31,-.58],33,[-.32,.03,-.13]),
  frame("The extra invitation", corridor, [-.13,1.42,.66],[-.37,1.14,-.29],55,[-.05,.04,-.04]),
  frame("Searching the bread tin", memory, [1.16,1.05,1.51],[-.19,.79,.14],43,[-.27,.12,-.22]),
  frame("The tape runs out", spare, [-.28,1.19,.06],[.40,1.005,-.85],74,[.10,.015,-.06]),
  frame("The empty place setting", reception, [-2.92,1.42,-.015],[-2.0,.96,-.90],52,[.22,-.04,-.06]),
  frame("Pete stays", corridor, [-1.45,1.59,.44],[.05,1.33,-.56],40,[.21,.02,-.16]),
  frame("First turn", reception, [2.73,1.28,3.43],[-.14,1.25,-.15],38,[-.47,.08,-.09]),
  frame("Another chair", kitchenSet, [2.59,.92,1.43],[.79,.77,.03],41,[-.35,.21,-.11],[0,.35,0]),
  frame("Both cups through the window", windowSet, [-.43,1.66,3.73],[.16,1.50,.35],28,[.11,-.028,.12]),
];

const observe = [.32,1.21,.38];
const liftCup = [.29,1.43,.34];
const open = [.27,1.35,.33];
const listen = [-.30,1.12,.33];
const inHand = (actor, prop) => stick(actor, prop, 1, [0,-.028,.028]);
function setReception(t, u, id) {
  const g = reception.graham;
  const wife = reception.mate;
  handsetTable.visible = id === 20;
  reception.placeCard.visible = id === 28 || id === 30;
  hotelCup.visible = id === 32;
  if (id === 30) {
    const angle = u * 5.7;
    const x = Math.sin(angle) * .47 - .16;
    const z = Math.cos(angle) * .32;
    g.act(t,x,z,angle + Math.PI,{ reach:[listen,open], walk:u*1.2 });
    wife.act(t,-x-.32,-z,angle,{ reach:[listen,open], walk:u*1.21 });
    return;
  }
  const bx = id === 5 ? mix(.95,.44,ease(.1,.58,u)) : 1.03;
  wife.act(t,bx,-1.06,id === 2 ? -.16 : -.42,{ reach:[null,observe] });
  const closeness = id === 4 ? ease(.08,.66,u) * .22 : 0;
  g.act(t,-.22,.01+closeness,id === 2 ? .19 : .02,{
    bend: closeness * .83, gaze: id === 2 ? .34 : -.08,
    reach: id === 32 ? [null,liftCup] : id === 5 ? [null,observe] : [],
  },{alarm: id < 6 ? .24 : 0, relief: id === 32 ? .54 : 0});
  if (id === 32) inHand(g,hotelCup);
}
function live(mobile, id, u, t) {
  setReception(t,u,id);
  const two = id === 5 || id === 32;
  video.render(reception.world,two?[.07,1.68,2.73]:[-.24,1.70,2.17],
    two?[.07,1.48,-.20]:[-.21,1.53,-.02], two?42:36);
  screenMap(mobile,video.map);
  mobile.strip.visible = true;
}

function setWindow({ shot, progress:u, t }) {
  const id = shot.id;
  const s = windowSet;
  hide(s.host,s.pete);
  s.mobile.item.visible = id <= 5 || id === 32;
  s.mobile.strip.visible = false;
  s.mobile.item.position.set(id === 32 ? -.58 : -.51,1.52,2.39);
  s.mobile.item.rotation.set(.015, id === 5 ? -.07 : 0, id === 3 ? .035 : 0);
  s.curtainRight.position.x = 1.27;
  s.key.visible = id === 8 && u < .82;
  s.cat.obj.visible = id === 6;
  s.grahamCup.visible = false;
  s.peteCup.visible = id <= 3 || id === 32;
  if (id <= 3 || id === 32) {
    const rise = ease(.16,.6,u);
    const holding = id === 3 || id === 32;
    s.pete.act(t,.41,-.61,0,{ gaze:.12, reach:[null, holding ? liftCup : observe.map((x,i)=>i===1?x+.08*rise:x)] });
    inHand(s.pete,s.peteCup);
  }
  if (id === 8) {
    s.host.act(t,1,2.53,Math.PI,{reach:[null,[.29,1.05,.40]], bend:.15, nod:.18});
    if (u >= .82) {
      s.key.visible = true;
      stick(s.host,s.key,1,[0,.008,0]);
    } else s.key.position.set(0,.035,0);
  }
  if (id === 6) {
    s.pete.act(t,.86,.41,.19,{ bend:.24, nod:.36, reach:[null,[.29,.79,.35]] });
    const a = ease(0,.82,u);
    s.cat.place(mix(-.40,1.59,a),mix(1.34,-1.22,a),2.95,t,u<.81?1:0);
  }
  if (s.mobile.item.visible) {
    s.host.act(t,-1.02,2.60,Math.PI,{reach:[[-.44,1.245,.16]],nod:.15});
    stick(s.host,s.mobile.item,0,[.059,.253,-.025]);
    if (id === 5 && u > .70) screenMap(s.mobile,ended);
    else live(s.mobile,id,u,t);
  }
  return id === 1 || id === 3 ? ["live call", "occupied window"] : id === 5 ? [u > .70 ? "call ended" : "Graham's wife"] : [];
}

function setKitchen({ shot, progress:u, t }) {
  const id = shot.id, s = kitchenSet;
  hide(s.pete,s.host);
  s.cookbooks.position.set(id === 11 ? -.94 + .29 * ease(.05,.43,u) : -.94,1.68,-1.91);
  s.photo.visible = id === 11;
  s.photo.position.set(-.41,1.34,.04);
  s.photo.rotation.set(-.13,-.07,.04);
  s.cat.obj.visible = id === 31;
  s.mobile.item.visible = id === 13;
  s.mobile.strip.visible = false;
  s.grahamCup.visible = id !== 7 && id !== 11;
  s.peteCup.visible = id !== 7 && id !== 11;
  s.grahamCup.position.set(.08,.96,.11);
  s.peteCup.position.set(.41,.96,.08);
  s.chair.position.set(1.53,0,-.03);
  if (id === 7) {
    s.host.act(t,-1.05,-1.13,Math.PI,{bend:.09,reach:[null,[.26,1.535,.35]]});
  } else if (id === 10) {
    s.pete.act(t,.86,-.50,.3,{gaze:-.23,reach:[null,observe]});
    inHand(s.pete,s.peteCup);
    s.host.act(t,-.81,-.21,.54,{gaze:.27});
  } else if (id === 11) {
    s.host.act(t,-.72,-.30,.08,{reach:[null,[.30,1.30,.35]],nod:.12});
    stick(s.host,s.photo,1,[.23,.10,.007]);
  } else if (id === 12) {
    s.pete.act(t,.92,.23,-.11,{reach:u < .5?[null,[.24,mix(1.23,1.00,ease(0,.50,u)),.33]]:[],nod:.12});
    if (u<.5) inHand(s.pete,s.peteCup);
    else s.peteCup.position.set(.71,.96,.38);
  } else if (id === 13) {
    if (u > .4) live(s.mobile,id,u,t);
    else screenMap(s.mobile,alert);
    s.host.act(t,-.79,-.5,.16,{gaze:.22, nod:.18,reach:[null,observe]});
  } else {
    s.pete.act(t,1.17,-.39,.07,{reach:[null,observe], gaze:-.24, bend:.09});
    s.chair.position.z = -.03 + ease(.22,.80,u) * .24;
    s.cat.place(mix(.74,1.40,u),-.23,1.68,t,1);
  }
  return id === 11 ? ["photo naming Graham and Pete"] : id === 12 ? ["eyebrow scar", "cracked cup"] : [];
}

function setHall({shot, progress:u, t}) {
  const id = shot.id, s = corridor;
  hide(s.pete,s.host);
  s.doors[0].hinge.rotation.y = id === 9 ? ease(.05,.37,u) * 1.63 : 0;
  s.doors[1].hinge.rotation.y = id === 21 ? ease(.58,.96,u) * 1.59 : 0;
  s.keys.visible = [9,14,15,16,19,21].includes(id);
  s.letter.visible = id === 17 || id === 25;
  s.letter.position.set(-.38,1.15,-.29);
  s.mobile.item.position.set(-.28,1.29,-.73);
  s.letter.rotation.set(-.39,-.03,0);
  s.mobile.item.visible = [15,16,18,19,21,29].includes(id);
  s.keys.position.set(-.27,1.12,-.52);
  if (s.mobile.item.visible) live(s.mobile,id,u,t);
  if (id === 9) {
    s.pete.act(t,-1.60,-1.66,.17,{gaze:-.14});
    s.host.act(t,-2.40,-.46,.14,{reach:[null,observe]});
    inHand(s.host,s.keys);
  } else if (id === 21) {
    walk(s.pete,t,ease(.52,.95,u),[.66,-.62],[1.48,-1.44],2.3,{reach:[null,observe]});
    s.host.act(t,-.65,-.24,.48,{gaze:.2});
    inHand(s.pete,s.keys);
  } else {
    if (id !== 25) {
      s.pete.act(t,id === 14 ? 1.48 : .65,id === 14 ? -.97 : -.54,
        id === 14 ? Math.PI : -.57,{
          gaze: id === 18 ? -.30 : .15, nod: id === 18 ? .23 : .04, bend: id === 29 ? .20 : .03,
          reach: id === 14 ? [null,[.23,1.01,.38]] : id === 17 ? [null,observe] : [],
        },{alarm:id === 14 ? .18 : 0, relief:id === 29 ? .3 : 0});
      s.host.act(t,-.96,-.48,.57,{gaze:.11,reach:id === 15 || id === 19 ? [null,observe]:[]});
    }
    if (id === 17) stick(s.pete,s.letter,1,[.13,.06,.05]);
    if (id === 14) inHand(s.host,s.keys);
    if (id === 15 && u < .65) stick(s.host,s.mobile.item,1,[.10,.082,.01]);
    else s.mobile.item.position.set(-.28,1.29,-.73);
  }
  return id === 17 || id === 25 ? ["invitation addressed to Pete"] : id === 14 ? ["locked door", "second key"] : [];
}
function setSpare({shot, progress:u, t}) {
  const id = shot.id, s = spare;
  s.pete.act(t,-.69,-.36,Math.PI * .76,{
    reach: id === 22 ? [[-.23,1.06,.28],[.24,1.06,.28]] : id === 23 ? [null,[.30,1.10,.36]] : [],
    bend:id <= 23 ?.22:.05, nod:id===24?.22:.10,
  },{relief:id===24?.2:0});
  s.host.act(t,.95,-.40,-.64,{ gaze:-.16 });
  s.caseBox.position.set(-.46,.94,mix(-1.06,-.63,id === 22 ? ease(.06,.62,u) : 1));
  s.lid.rotation.x = id === 22 ? -ease(.54,.92,u)*1.56 : -1.56;
  s.note.visible = id === 22 && u>.61;
  s.tape.visible = id === 22 ? u>.63 : id === 23 && u<.69;
  s.tape.position.set(id===22?-.47:mix(-.45,.64,ease(.12,.69,u)),.98,id===22?-.65:mix(-.65,-.80,ease(.12,.69,u)));
  s.tape.rotation.x = id === 22 ? -1.12 : -.18;
  s.led.visible = id === 23 && u>.7 || id === 24 || id === 27 && u<.74;
  return [s.led.visible ? "player running" : "player idle", "red case"];
}

function draw(state) {
  const { shot, progress, t } = state;
  let evidence = [];
  if (shot.set === windowSet) evidence = setWindow(state);
  if (shot.set === kitchenSet) evidence = setKitchen(state);
  if (shot.set === corridor) evidence = setHall(state);
  if (shot.set === spare) evidence = setSpare(state);
  if (shot.set === reception) {
    setReception(t,progress,shot.id);
    if (shot.id === 28) evidence = ["place card for Pete"];
  }
  if (shot.set === memory) {
    memory.photo.visible = false;
    memory.mobile.item.visible = false;
    memory.cat.obj.visible = false;
    memory.peteCup.visible = false;
    memory.grahamCup.visible = false;
    hide(memory.pete,memory.host);
    brotherA.act(t,-.67,.04,.58,{reach:[null,[.18,.74,.27]],nod:.21});
    brotherB.act(t,.12,-.37,-.24,{reach:[null,[.18,.71,.34]],nod:.17});
    tin.position.x = -.06 - .10 * ease(.16,.66,progress);
  }
  return { scene: shot.set.world, frame: shot, evidence };
}

await mount({ shots, draw });
