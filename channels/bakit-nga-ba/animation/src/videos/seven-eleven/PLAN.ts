import timing from "../../../../../../productions/bakit-nga-ba/51-bakit-7-eleven-ang-pangalan/jesse-stress-v2/timing.json";
import type {ActionBeat,EpisodePlanData,ShotSpec} from "../../engine";
const FPS=30,durationSec=timing.duration_seconds;
type Vec=[number,number,number];
// Cue, evidence, focus height, distance, lateral approach, focus depth and horizontal center.
const board:[number,string,string,number,number,number,number?,number?][]=[
[0,"counter","Lotto • balls bounce into the tray",1.29,2.3,.2,.64],
[2.75,"street","Seven-Eleven • match numbers to marquee",2.78,5.62,-.6],
[4.24,"street","Bukas • doors slide apart under the lit sign",1.72,8.2,1.8],
[7,"street","Karatula • follow the stripes to the name",2.78,5.62,.8],
[9.12,"counter","Ngayon • shopper weighs the idea",1.7,2.28,-.32,0],
[11.55,"street","Twenty-four seven • imaginary sign flips over",2.78,5.94,-.4],
[14.56,"street","Bakit nga ba • original name swings back",2.56,6.6,.7],
[17,"street","Convenience store • reveal stocked windows",1.53,8.6,-1.6],
[19.16,"counter","Marami • customer turns to the clock",1.7,2.45,.28],
[21.52,"street","Alas dos • clock reaches two beneath moon",4.15,4.08,-.28],
[24.12,"street","Maliwanag • windows light up",2.06,9.4,2],
[26.8,"counter","Mapapaisip • puzzled look down at the numbers",1.7,2.12,-.26],
[29,"counter","Numero • balls exchange positions",1.25,2.19,-.14,.64],
[31.8,"counter","Birthday • cake rises into view",1.36,2.83,.21,.62],
[34.45,"counter","Bilang • model shops multiply",1.26,2.57,-.25,.62],
[37.25,"street","Totoo • clock hands spin backward",4.15,4.08,.46],
[40.8,"dock","Texas • reveal timber depot",1.65,9.4,-1.95],
[43.8,"dock","Ice dock • block slides across planks",1.28,2.55,.31,.65,-.33],
[46.1,"dock","Gatas at tinapay • bottle and loaf land",1.34,2.81,-.3,.65,.26],
[48.15,"dock","Tote’m • tilt toward hanging board",2.72,7.95,.68],
[50.3,"dock","1946 • old sign lifts out",2.5,7.5,-.94],
[53.25,"dock","Seven-Eleven • new name drops into brackets",2.72,5.65,.34],
[55.5,"street","Schedule • clock above the marquee",3.55,6.18,-.69],
[57.45,"street","Maaga • grocery shutter descends",1.8,8.6,1.2],
[60.9,"street","Bukas • shutter lifts at sunrise",1.77,8.7,-1.1],
[62.85,"street","Seven AM • morning dial",4.15,4.08,.24],
[64,"street","Eleven PM • sun sets as hand sweeps",4.15,4.08,-.34],
[65.6,"street","Pitong araw • seven lights turn on",3.38,6.83,.52],
[67.7,"street","1960s • night rolls into day with doors open",2.59,9.8,-1.45],
[71.6,"street","Sikat • name stays fixed through another night",2.8,5.33,.5],
[74.95,"dock","Lumang record • return to timber storefront",2.37,7.64,-1.22],
[77.55,"street","Bawat kanto • match cut to modern corner",2.37,7.64,-1.22],
[80.65,"counter","Aminin mo • return to the lottery tray",1.29,2.75,-.12,.64],
];
const openingCamera:Vec=[.2,1.39,2.94];
const setups=board.map(([t,set,name,y,d,x,z=0,c=0])=>({
 t,set,name,target:[c,y,z] as Vec,camPos:[c+x,y+(d>4?-.46:.1),z+d] as Vec,
 archetype:(d>7?"establishingWide":set==="counter"&&z===0?"reactionMCU":d>4?"lowAngleHero":"macroInsert") as ShotSpec["archetype"]
}));
const snap = (sec: number) => Math.round(sec * FPS) / FPS;
const shots: ShotSpec[] = setups.map(({t:at,set:setId,name,archetype,camPos,target}, idx) => {
  const fov=40; const startSec = snap(at);
  const endSec = idx + 1 < setups.length ? snap(setups[idx + 1].t) : durationSec;
  const loop = idx === setups.length - 1;
  const camPosEnd: Vec = loop ? openingCamera : [
    target[0]+(camPos[0]-target[0])*.38, target[1], camPos[2]-(camPos[2]-target[2])*.09,
  ];
  return {
    id: idx + 1, name, visualNewInfo: name, setId, startSec, endSec, archetype, camPos, camPosEnd,
    fov, target, transitionIn: "cut", lightPreset: "bright_day", holdStyle: "authored",
    narrativePurpose: idx === 0 ? "hook_mystery" : loop ? "loop_bridge" : idx === 23 ? "payoff_reveal" : "insert_proof",
    dofBlur: archetype === "macroInsert" ? 3 : 2, pushRate: loop ? 0 : .038, subtitleTopPercent: 79,
    keys: [
      { sec: startSec, camPos, target, fov },
      { sec: startSec + .12, durSec: Math.min(loop ? .60 : 1.25, endSec - startSec - .16), camPos: camPosEnd, target, fov },
    ],
  };
});

export function shotAt(t: number) {
  return shots.find((shot) => t >= shot.startSec && t < shot.endSec)?.id ?? 1;
}

const shopper = {
  build: "lean", heightM: 1.61, hair: "sidePart", hairColor: "#322833", skin: "#b97855",
  top: "buttoned", topColor: "#297f8f", accentColor: "#efc77a", pantsColor: "#3e4a64",
} as const;
const beat = (startSec: number, endSec: number, lookAt: ActionBeat["lookAt"],
  extra: Partial<ActionBeat> = {}): ActionBeat => ({ startSec, endSec, gesture: "idle", lookAt, ...extra });

export const plan:EpisodePlanData={slug:"seven-eleven",fps:FPS,durationSec,shots,actors:[
 {setId:"counter",character:{...shopper,id:"customer"},initialPos:[0,.53,0],
 beats:[0,9.12,19.16,26.8,29,31.8,34.45,80.65].map((at,i)=>
 beat(at,[2.75,11.55,21.52,29,31.8,34.45,37.25,durationSec][i],i===2?[.6,2,.8]:i%2?"screen":[.2,1.52,1.25],
 {gesture:"nod",reaction:{emotion:i===1?"suspicion":i===5?"excitement":"confusion",delay:.25}}))}
]};
