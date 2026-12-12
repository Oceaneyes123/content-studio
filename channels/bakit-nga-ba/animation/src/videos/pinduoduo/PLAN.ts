import type { EpisodePlanData } from "../../engine";
import timing from "./approved-timing.json";

type Vec = [number, number, number];
type Shot = EpisodePlanData["shots"][number];
type Actor = EpisodePlanData["actors"][number];
type Beat = Actor["beats"][number];

export const duration = timing.duration_seconds;
export const fps = 30;
const logoStart:Vec = [-.22,2.85,2.88];
const logoArrival:Vec = [.16,2.82,2.56];
const logoTarget:Vec = [0,2.86,-.88];
const opening:Vec = [-1.28,1.58,3.62];
const openingTarget:Vec = [-.16,1.14,-.18];

interface Board {
  at:number;
  set:string;
  cue:string;
  evidence:string;
  kind:Shot["archetype"];
  camera:Vec;
  arrival:Vec;
  target:Vec;
  fov:number;
  purpose:Shot["narrativePurpose"];
}
function shot(at:number,set:string,cue:string,evidence:string,kind:Shot["archetype"],camera:Vec,arrival:Vec,target:Vec,fov:number,purpose:Shot["narrativePurpose"]="insert_proof"):Board {
  return {at,set,cue,evidence,kind,camera,arrival,target,fov,purpose};
}
// Each row is a cut unless the world and subject carry across by a matched camera move.
export const board = [
  shot(0,"market","Akala mo ba simpleng pang-scam","Open on the Pinduoduo storefront sign above the market stall awning.","establishingWide",logoStart,logoArrival,logoTarget,42,"hook_mystery"),
  shot(1.60,"market","o low quality","Slide across two identical mint fans tagged with unequal stacks of tokens; buyer leans in.","twoShot",opening,[-.62,1.48,2.97],openingTarget,40,"hook_mystery"),
  shot(2.75,"market","lang ang mga paninda sa Pinduoduo","Track the fan lifted by the skeptical shopper; the other stays beside its larger price stack.","macroInsert",[.06,1.53,2.20],[-.10,1.49,1.99],[-.38,1.26,-.12],43),
  shot(4.53,"market","kaya sobrang mura nito","Rack attention from the lifted fan to the shopper's raised brow as she turns it over.","reactionMCU",[-1.36,1.66,1.88],[-1.22,1.61,1.72],[-.51,1.23,-.47],40),
  shot(8.21,"phone","Kasi kung totoong basura lang ang binebenta diyan","Over the shoulder, an unfamiliar listing shows the same fan and unreadable interface.","overTheShoulder",[-.84,1.78,2.33],[-.58,1.69,1.99],[-.03,1.25,-.07],44),
  shot(10.99,"phone","hindi magtitiyagang mag-translate ng Chinese characters","Follow the shopper's finger to the translation control; a scan changes the screen to readable copy.","macroInsert",[.54,1.61,2.13],[.32,1.51,1.85],[.08,1.23,-.11],45),
  shot(14.66,"phone","makapag-checkout lang.","The shopper touches checkout; an order confirmation replaces the listing.","macroInsert",[-.47,1.52,2.22],[-.23,1.46,1.90],[.04,1.20,-.10],46),
  shot(16.03,"market","Alamin natin kung bakit nga ba nahuhumaling ngayon","Pull back to the stall and two more shoppers with distinctive silhouettes; parcels arrive at the counter.","establishingWide",[1.10,1.85,4.8],[.58,1.90,5.15],[-.08,1.17,-.47],47,"setup"),
  shot(19.84,"market","Unahin natin ang nakikita ng marami.","An arriving reseller looks to the parcel; a second shopper steps toward the display.","mediumGroup",[-1.52,1.56,3.1],[-1.18,1.59,2.94],[.05,1.25,-.42],43),
  shot(22.06,"phone","Kahit walang official English version ang app na ito","A second onscreen pass shows why the translation button is needed.","overTheShoulder",[-.95,1.74,2.27],[-.51,1.63,1.92],[-.06,1.21,-.1],44),
  shot(25,"forward","maraming Pinoy buyers at resellers","A teal-striped parcel moves from the seller station to a warehouse worker.","establishingWide",[-2.1,2.1,4.6],[-1.32,1.82,3.72],[-.68,1.12,-.35],43),
  shot(27.72,"forward","screen translator at freight forwarders","Follow the parcel across a packing bench as the forwarder seals and labels it.","mediumClose",[-.76,1.66,2.8],[.28,1.54,2.28],[.03,1.09,-.18],37),
  shot(29.68,"forward","para lang maka-order nang direkta mula sa China.","The striped parcel rolls to the dispatch van. Cut on its stripe to the received box.","mediumGroup",[.27,1.64,3.18],[2.88,1.69,3.22],[.14,1.08,-.26],42),
  shot(32.62,"home","Ang akala tuloy ng iba, nagpapakahirap lang sila","The shopper lifts the lid of the striped parcel and extracts the mint fan.","mediumClose",[-1.29,1.53,2.9],[-.56,1.52,2.36],[.03,1.21,-.36],39),
  shot(35.90,"home","mga mumurahing imitasyon.","Close on the fan as it turns in the shopper's hand and then spins. She checks it, eyebrows lifting.","macroInsert",[.77,1.52,1.50],[.48,1.55,1.39],[.10,1.40,-.38],37),
  shot(37.74,"factory","Pero ang totoo, dalawang malakas na strategy","Match the fan rotor to a running production jig. A rewards wheel appears on a device by dispatch.","establishingWide",[-2.6,2.35,4.9],[-1.77,1.92,4.1],[-.27,1.15,-.48],42,"payoff_reveal"),
  shot(41.66,"factory","ang direct factory model at gamified shopping.","Pass the finished fan and a physical device displaying the reward wheel.","twoShot",[1.89,1.60,3.48],[1.02,1.56,2.93],[.47,1.16,-.39],38),
  shot(44.42,"factory","Sa business model na tinatawag na Consumer to Manufacturer","Operators feed the mint fan along a conveyor through a fabrication press.","establishingWide",[-2.55,2.42,4.65],[-1.23,1.94,4],[-.38,1.05,-.43],43),
  shot(47.94,"factory","direkta nang kumokonekta ang mga factory sa mamimili.","Track the finished fan leaving the press with dispatch and the buyer's pickup in view.","mediumGroup",[-.68,1.74,3.5],[.70,1.65,3.16],[.44,1.10,-.30],41),
  shot(50.8,"routes","Dahil dito, natatanggal ang patong ng mga middleman","See the conventional sample cross two transfer stations and receive an extra token at each.","birdsEyeOverhead",[-1.27,3.66,2.82],[.40,3.43,2.72],[.04,.79,-.18],45),
  shot(54.78,"routes","na madalas mong nakikita sa ibang shopping apps,","Track the other identical fan along the shorter lane; intermediary stations stay behind it.","mediumGroup",[-1.9,1.77,3.48],[.66,1.56,3.24],[.32,.93,.09],43),
  shot(57.24,"routes","kaya halos presyong puhunan mo na itong makukuha.","Compare the same two fans and their unnumbered token stacks at the destination.","macroInsert",[1.32,1.60,2.33],[1.51,1.38,1.94],[1.00,1.02,-.07],36,"payoff_reveal"),
  shot(59.72,"phone","Bukod doon, ginawa nilang parang laro ang pamimili.","Return to the shopper's phone; the first touch opens the group-order view.","overTheShoulder",[-.85,1.85,2.22],[-.56,1.69,1.92],[-.06,1.23,-.12],44),
  shot(63.34,"phone","Sa pamamagitan ng group buying discounts, spin the wheel","Three distinct buyer icons join; a tap starts the wheel, which slows on a reward.","macroInsert",[.52,1.65,2.13],[.30,1.48,1.80],[.10,1.23,-.11],45),
  shot(68.18,"phone","sa bawat voucher na nakukuha","A ticket rises out of the device. The shopper brightens and reaches toward another listing.","twoShot",[-1.05,1.66,2.46],[-.61,1.52,1.99],[-.06,1.25,-.18],41),
  shot(72.18,"phone","kaya mas nakaka-adik itong i-browse","Another tap scrolls the listing and repeats the shopping interaction.","macroInsert",[.58,1.44,2.08],[.37,1.43,1.85],[.10,1.19,-.10],43),
  shot(75.9,"market","Kaya pinagsamang tipid sa presyo at saya sa paglalaro","The reward ticket lands beside the cheaper fan. The shopper lifts it and checks it before the loop.","mediumGroup",[1.47,1.6,3.30],[.46,1.58,2.85],[.06,1.19,-.37],44,"payoff_reveal"),
  shot(82.32,"market","Pero aminin mo,","Travel back to the exact opening Pinduoduo storefront sign.","establishingWide",[-.62,1.48,2.97],logoStart,logoTarget,42,"loop_bridge"),
];

const beats = (entries: Array<[number,number,Beat["gesture"],Beat["lookAt"],Partial<Beat>?]>):Beat[] =>
  entries.map(([startSec,endSec,gesture,lookAt,more])=>({startSec,endSec,gesture,lookAt,...more}));
const buyer:Actor["character"] = {id:"shopper",heightM:1.66,build:"lean",hair:"sidePart",skin:"#bd8058",hairColor:"#302331",top:"buttoned",topColor:"#177d77",pantsColor:"#35445e"};
const packer:Actor["character"] = {...buyer,id:"packer",heightM:1.73,build:"broad",hair:"shortCap",topColor:"#526c86",skin:"#a87353"};
const reseller:Actor["character"] = {...buyer,id:"reseller",heightM:1.53,build:"average",hair:"grandmaBun",topColor:"#bd6843",skin:"#a66e54"};
const visitor:Actor["character"] = {...buyer,id:"visitor",heightM:1.77,hair:"shortCap",topColor:"#766394",skin:"#d49863"};

export const PLAN:EpisodePlanData = {
  slug:"pinduoduo",durationSec:duration,fps,
  shots:board.map((s,i)=>({
    id:i+1,name:s.evidence,visualNewInfo:s.evidence,setId:s.set,startSec:s.at,endSec:board[i+1]?.at??duration,
    archetype:s.kind,camPos:s.camera,camPosEnd:s.arrival,target:s.target,fov:s.fov,holdStyle:"authored",
    lightPreset:"bright_day",transitionIn:[6,11,18,21,23,27].includes(i)?"matchFollow":"cut",narrativePurpose:s.purpose,
    keys:[{sec:s.at,camPos:s.camera,target:s.target,fov:s.fov},
      {sec:s.at+.04,durSec:Math.min(i===board.length-1?.88:3.6,(board[i+1]?.at??duration)-s.at-.06),
        camPos:s.arrival,target:s.at===29.68?[2.69,1.12,-.51]:s.target,fov:s.fov}],
  })),
  actors:[
    {setId:"market",character:buyer,initialPos:[-.82,0,-.91],performance:true,beats:beats([
      [0,2.43,"idle","marketCheap",{brow:"raised"}],[2.43,4.53,"idle","marketFan",{rightHandSocket:"marketFan",brow:"furrowed"}],
      [4.53,8.21,"idle","marketFan",{rightHandSocket:"marketFan",brow:"raised"}],[16.03,25,"nod","marketParcel"],
      [75.9,77.35,"pointForward","marketTicket"],[77.35,81.72,"idle","marketFan",{rightHandSocket:"marketFan",brow:"raised",mouth:"openLaugh"}],[81.72,duration,"idle","marketCheap"],
    ])},
    {setId:"market",character:reseller,initialPos:[2.45,0,-.77],performance:true,
      waypoints:[{sec:16.03,pos:[2.45,0,-.77]},{sec:17.5,pos:[1.24,0,-.85]},{sec:22.06,pos:[1.24,0,-.85]},{sec:24,pos:[2.45,0,-.77]},{sec:75.9,pos:[2.45,0,-.77]},{sec:78.2,pos:[1.24,0,-.85]},{sec:80.42,pos:[1.24,0,-.85]},{sec:82.32,pos:[2.45,0,-.77]}],
      beats:beats([[16.03,19.84,"idle","marketParcel"],[19.84,22.06,"pointForward","marketParcel"],[76,82,"nod","marketTicket"]])},
    {setId:"market",character:visitor,initialPos:[-2.2,0,-.95],performance:true,
      waypoints:[{sec:16.03,pos:[-2.2,0,-.95]},{sec:18.6,pos:[-1.51,0,-.8]},{sec:24.8,pos:[-2.2,0,-.95]}],
      beats:beats([[16.03,25,"pointForward","marketCheap"],[75.9,82.32,"nod","marketCheap"]])},
    {setId:"phone",character:buyer,initialPos:[-.62,0,-.26],initialYaw:.65,performance:true,beats:beats([
      [8.21,10.99,"idle","screen",{brow:"furrowed"}],[10.99,13.55,"pointForward","screen",{rightHandSocket:"tapTranslate",actionSec:.64,brow:"furrowed"}],
      [14.66,16.03,"pointForward","screen",{rightHandSocket:"tapCheckout",actionSec:.53,brow:"raised"}],
      [22.06,25,"pointForward","screen",{rightHandSocket:"tapTranslate",actionSec:.68}],
      [59.72,63.34,"pointForward","screen",{rightHandSocket:"tapCheckout",actionSec:.65}],
      [63.34,68.18,"pointForward","screen",{rightHandSocket:"tapCheckout",actionSec:.85,brow:"raised"}],
      [68.18,72.18,"excitedHop","screen",{brow:"raised",mouth:"openLaugh"}],
      [72.18,75.9,"pointForward","screen",{rightHandSocket:"tapCheckout",actionSec:.56}],
    ])},
    {setId:"forward",character:packer,initialPos:[-.15,0,-1.02],performance:true,beats:beats([
      [25,27.72,"idle","forwardParcel"],[27.72,29.68,"applyTapeSocket","forwardParcel",{rightHandSocket:"forwardParcel",actionSec:1.14}],
      [29.68,32.62,"pointForward","forwardParcel"],
    ])},
    {setId:"home",character:buyer,initialPos:[-.57,0,-1.03],performance:true,beats:beats([
      [32.62,34.15,"idle","homeFlap",{rightHandSocket:"homeFlap",brow:"furrowed"}],
      [34.15,37.74,"idle","homeFan",{rightHandSocket:"homeFan",brow:"raised"}],
    ])},
    {setId:"factory",character:packer,initialPos:[-1.37,0,-1.24],performance:true,beats:beats([
      [37.74,44.42,"idle","press"],[44.42,47.94,"pointForward","press"],[47.94,50.8,"nod","belt"],
    ])},
    {setId:"factory",character:visitor,initialPos:[1.52,0,-1.24],performance:true,beats:beats([
      [37.74,44.42,"pointForward","factoryPhone"],[44.42,50.8,"idle","belt"],
    ])},
  ],
};

