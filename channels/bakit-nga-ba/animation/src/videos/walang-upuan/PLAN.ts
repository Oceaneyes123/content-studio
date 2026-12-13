import timing from "../../../../../../productions/bakit-nga-ba/52-walang-upuan-sa-7-eleven/jesse-stress/timing.json";
import type {ActionBeat,EpisodePlanData,ShotSpec} from "../../engine";

const board:[number,string,string,number][]=[
 [0,"glass","Knees dip into empty space",1.56],
 [3.3,"glass","He checks behind his back",4.9],
 [5.68,"glass","Hot noodles at the sill",7.46],
 [9.22,"dream","A restaurant in the aisle",11],
 [12.34,"dream","A customer backs out",13.46],
 [16,"glass","Bare ledge beside the entrance",18.82],
 [20.02,"till","Two lunch orders",21.8],
 [22.58,"orders","Rice and noodles change hands",24.46],
 [26.02,"ledge","Bottle cannot fit behind cup",27.8],
 [30.26,"glass","Shopper squeezes past",31.66],
 [33.4,"plan","Chair overlaps rack",34.08],
 [36,"plan","Lift the shelf to make room",37.96],
 [39.16,"plan","Sales area beside open lane",40.88],
 [42.72,"aisle","Bottle leaves shelf",44.1],
 [46.22,"scan","Bottle crosses scanner",46.86],
 [47.2,"plan","Chair takes same footprint",48.78],
 [49.64,"cafe","A comfortable place to read",53.08],
 [54.68,"till","Takeaway cup leaves register",57.02],
 [57.94,"glass","Last noodle",60.62],
 [61.22,"door","Discard cup and exit",61.8],
 [62.48,"door","Clear path inside",64.38],
 [66.12,"plan","Shopping and passing together",67.96],
 [70.58,"return","New diner at the window",72.5],
 [73.04,"glass","Reach back into the opening",74.36]
];

type V=[number,number,number];
type Track=EpisodePlanData["actors"][number];
type Emotion=NonNullable<ActionBeat["reaction"]>["emotion"];
const durationSec=timing.duration_seconds;
const snap=(sec:number)=>Math.round(sec*30)/30;
const overhead:V=[0,4.85,.08], tile:V=[0,0,0];
const hook:V=[.32,.65,2.79], low:V=[-.11,.77,0];
// Camera start, destination, focus and optional initial focus.
const moves:[V,V,V,V?][]=[
 [hook,[.25,.85,3.2],[-.06,.87,0],low],
 [[-.65,1.43,2.44],[.08,1.28,2.55],[-.12,1.15,0]],
 [[.36,1.04,2.86],[.18,1.37,2.02],[.045,1.17,.12]],
 [[.27,1.38,1.97],[.38,1.55,4.45],[0,1,0],[-.12,.95,.08]],
 [[-.24,1.14,4.35],[.12,1.15,4.08],[.12,.99,0]],
 [[.1,1.13,4.12],[-.52,1.61,3.72],[.08,1.08,0]],
 [[-.56,1.41,4.16],[.21,1.59,3.8],[0,1.04,0]],
 [[-.33,1.62,1.35],[.38,1.68,1.19],[.03,1.06,.1]],
 [[.75,1.5,1.15],[.34,1.35,1.36],[.04,1.03,0]],
 [[.13,1.44,3.57],[-.52,1.47,2.61],[0,1.07,.02]],
 [overhead,overhead,tile],[overhead,overhead,tile],[overhead,[.12,5.3,.65],tile],
 [[-.33,1.55,3.25],[.11,1.3,2.79],[-.036,1.08,.06]],
 [[.33,1.49,1.19],[-.16,1.44,1.26],[0,1.06,.12]],
 [overhead,overhead,tile],
 [[.48,1.39,2.46],[.35,1.45,3.41],[-.012,.92,0]],
 [[.35,1.55,3.78],[.45,1.36,4.38],[.008,1.06,.03]],
 [[.18,1.37,2.04],[.23,1.25,2.63],[.04,1.13,.11]],
 [[.01,1.08,3.66],[.34,1.21,4.07],[.11,.9,0]],
 [[-.24,1.14,4.35],[.12,1.15,4.08],[.12,.99,0]],
 [[.42,3.1,2.51],overhead,tile],
 [[-.39,1.53,3.56],[.25,.85,3.2],[-.06,.87,0]],
 [[.25,.85,3.2],hook,low,[-.06,.87,0]]
];
export const shots:ShotSpec[]=board.map(([at,setId,name,arrival],i)=>{
 const startSec=snap(at),endSec=board[i+1]?snap(board[i+1][0]):durationSec;
 const [camPos,camPosEnd,target,first=target]=moves[i];
 return {id:i+1,name,visualNewInfo:name,setId,startSec,endSec,camPos,camPosEnd,target,
 archetype:[7,8,14].includes(i)?"macroInsert":i===0?"lowAngleHero":i===1?"reactionMCU":"establishingWide",
 narrativePurpose:i===0?"hook_mystery":i===23?"loop_bridge":i===21?"payoff_reveal":"insert_proof",
 fov:40,lightPreset:"bright_day",transitionIn:"cut",holdStyle:"authored",subtitleTopPercent:79,
 keys:[{sec:startSec,camPos,target:first,fov:40,durSec:0},{sec:startSec+.03,durSec:arrival-startSec-.03,camPos:camPosEnd,target,fov:40}]};
});

const diner={build:"lean",heightM:1.78,hair:"sidePart",hairColor:"#302537",skin:"#ce8053",
 top:"buttoned",topColor:"#128f91",accentColor:"#ffce66",pantsColor:"#3b4965"} as const;
const commuter={...diner,build:"average",heightM:1.68,hair:"grandmaBun",top:"striped",
 topColor:"#dc5542",accentColor:"#ffae65",accessory:"eyeglasses"} as const;
const clerk={...diner,build:"broad",hair:"shortCap",hat:"visor",hatColor:"#008961",top:"apron",
 topColor:"#f8b731",accentColor:"#188264"} as const;
const beat=(startSec:number,endSec:number,emotion:Emotion,lookAt:V,extra:Partial<ActionBeat>={}):ActionBeat=>
 ({startSec,endSec,gesture:"idle",reaction:{emotion,delay:.08},lookAt,...extra});
const actor=(setId:string,id:string,identity:Omit<Track["character"],"id">,initialPos:V,beats:ActionBeat[],path:[number,number,number][]=[]):Track=>({
 setId,character:{...identity,id},initialPos,beats,performance:true,fitSockets:true,waypoints:path.map(([sec,x,z])=>({sec,pos:[x,0,z]}))
});
const lunch:V=[.19,.99,.64], gap:V=[-.62,.46,.63];
const actors:Track[]=[
 actor("glass","diner",diner,[-.18,0,0],[
 beat(0,3.3,"realization",gap,{kneeBend:[0,.81],actionSec:.76,leftHandSocket:"glassSearch",reaction:{emotion:"panic",delay:.68}}),
 beat(3.3,4,"confusion",gap,{kneeBend:[.81,.81],leftHandSocket:"glassSearch"}),
 beat(4,5.68,"embarrassment",lunch,{kneeBend:[.81,0],actionSec:.87}),
 beat(5.68,9.22,"curiosity",lunch,{rightHandSocket:"fork",mouth:"aweO"}),
 beat(16,20.02,"confusion",gap,{body:"hesitate",gesture:"shakeHead"}),
 beat(30.26,33.4,"suspicion",lunch,{body:"recoil",actionSec:2}),
 beat(57.94,60,"satisfaction",lunch,{rightHandSocket:"fork",mouth:"aweO"}),
 beat(60,61.22,"satisfaction",lunch,{rightHandSocket:"fork",gesture:"nod"}),
 beat(73.04,durationSec,"curiosity",gap,{leftHandSocket:"glassSearch"})
 ]),

 actor("glass","passer",commuter,[-2,0,.65],[beat(30.3,33.4,"concentration",[2,1,.65])],
 [[30.32,-2,.65],[31.62,-.53,.65],[33.35,1.44,.65]]),
 actor("return","next",commuter,[-.18,0,0],[beat(70.58,73.04,"curiosity",lunch,{rightHandSocket:"returnCup"})]),
 actor("dream","guest",diner,[-.31,0,.2],[beat(9.22,16,"satisfaction",[.45,.98,.11],{kneeBend:[1,1],gesture:"nod",actionSec:2})]),
 actor("dream","waiting",commuter,[1.7,0,-.38],[beat(12.34,16,"disbelief",[-.11,1,.45],{body:"hesitate",actionSec:1.5})],
 [[12.32,1.7,-.38],[13.43,.51,-.38],[13.98,.51,-.38],[15.29,1.7,-.38]]),
 actor("cafe","reader",diner,[-.305,0,.16],[beat(49.64,54.68,"satisfaction",[.24,.76,.22],{kneeBend:[.57,1],actionSec:1.15,gesture:"nod"})]),
 actor("till","cashier",clerk,[.34,0,-.26],[beat(20,22.58,"curiosity",[-.28,1,.61],{rightHandSocket:"boxGrip"}),beat(54.68,57.94,"satisfaction",[-.22,1,.68],{gesture:"nod"})]),
 actor("till","buyer",commuter,[-.34,0,.04],[beat(20,22.58,"satisfaction",[.31,1,.74],{gesture:"nod"}),beat(54.68,57.94,"curiosity",[.3,1,.8],{rightHandSocket:"takeGrip"})],
 [[55.94,-.34,.04],[56.38,-.34,.63],[57.82,1.75,.63]]),
 actor("aisle","shopper",commuter,[-.28,0,0],[beat(42.72,46.22,"concentration",[.27,1.11,.74],{rightHandSocket:"bottleGrip"})]),
 actor("door","out",diner,[-.14,0,.1],[beat(61.22,61.36,"satisfaction",[-.28,.9,.41],{leftHandSocket:"discard"})],
 [[61.38,-.14,.1],[62.45,1.45,.1]]),
 actor("door","in",commuter,[1.8,0,-.42],[beat(62.48,66.12,"curiosity",[-.4,1,.39])],
 [[62.49,1.8,-.42],[63.78,.39,-.42],[64.54,.24,.18],[66.1,-1.38,.63]]),
];
export const plan:EpisodePlanData={slug:"walang-upuan",fps:30,durationSec,shots,actors};
