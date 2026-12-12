import {crossing} from "./crossing";
import type {Direction} from "../../engine/camera/CameraPaths";

type Point = [number,number,number];
type Cue = Direction & {end?: Point; aim?: Point};
const shops: Point[] = [[-.97,.69,.13],[.97,.69,.13]];
const rice: Point = [.13,1.2,.6];
const grill: Point = [.22,1.14,.48];
const till: Point = [.22,1.13,.64];
const diner: Point = [-.29,1.65,-.03];

// Ordered with the approved narration beats. Travel windows leave the payoff still.
export const cues: Cue[] = [
  {move:"pull",end:[0,2.25,4.98],curve:"settle",travel:[0,.78],landmarks:shops},
  {move:"arc",coverage:"demonstration",rail:{kind:"orbit",degrees:-11,rise:.13},aim:rice,landmarks:[rice]},
  {move:"push",end:[-.91,1.88,2.99],aim:[-.22,1.46,.21],travel:[.22,.8],
    focus:{from:till,to:[-.4,1.57,-.05],during:[.34,.62]}},
  {move:"crane",end:[.05,2.17,2.85],aim:[0,1.1,.59],travel:[.26,.86]},
  {move:"track",end:[-.29,2.2,4.73],landmarks:shops},
  {move:"push",end:[-.38,1.71,2.79],aim:[-.19,1.43,.26],coverage:"reaction"},
  {move:"arc",end:[-.17,1.87,3.57],aim:[0,1.45,.23],coverage:"discovery",rail:{kind:"cubic",controls:[[.21,2.31,4.19],[-.29,2.11,3.84]]},
    focus:{from:[-.31,1.53,-.12],to:grill,during:[.72,.96]}},
  {move:"track",end:[.15,1.78,2.19],aim:grill,travel:[.08,.76],landmarks:[grill]},
  {move:"crane",end:[0,4.1,3.1],aim:[0,.24,0],lens:"wide"},
  {move:"pull",end:[0,2.62,4.1],aim:[0,1.2,.42],curve:"settle"},
  {move:"push",end:[.15,1.95,2.14],aim:till,lens:"detail",travel:[.35,.81]},
  {move:"crane",end:[0,1.81,4.57],landmarks:shops},
  {move:"track",end:[.87,1.49,2.96],coverage:"pursuit",aim:[.43,.38,.46],travel:[.04,.81],
    follow:{weight:.56,lagSec:.09,at:(time) => {
      const {x,z} = crossing(time,0);
      return [x,.34,z];
    }}},
  {move:"crane",coverage:"comparison",end:[0,3.68,3.84],aim:[0,.35,.25],landmarks:shops},
  {move:"arc",end:[-.39,1.55,2.94],bend:[0,.12,.19],aim:[.32,.39,.36]},
  {move:"hold"},
  {move:"track",end:[-.71,1.71,2.93],aim:[.21,1.17,.59],travel:[.08,.8]},
  {move:"crane",end:[0,3.52,1.02],aim:[0,1.06,.58],travel:[0,.235],
    landmarks:[[-.38,1.07,.52],[.38,1.07,.7]]},
  {move:"pull",end:[1.28,1.79,2.92],curve:"settle"},
  {move:"track",end:[-.24,2.09,3.33],aim:[-.2,.32,.64],travel:[.07,.88]},
  {move:"pull",end:[0,2.47,4.83],aim:[0,.62,.12],landmarks:shops},
  {move:"push",end:[.03,1.73,2.56],aim:[.05,1.21,.54],lens:"portrait",
    focus:{from:diner,to:rice,during:[.12,.53]}},
  {move:"arc",end:[.31,1.82,2.26],aim:rice,bend:[0,.09,.05],travel:[.04,.57]},
  {move:"track",end:[.02,2.1,4.25],landmarks:shops},
];
