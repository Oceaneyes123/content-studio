import type {StoryCue} from "./StoryLayer";
import type {ShotSpec} from "../camera/CameraDirector";

type Join = "match"|"iris"|"wipe"|"window"|"clock";
export function joinShots(outgoing:ShotSpec,incoming:ShotSpec,kind:Join,seconds=.48,sound?:string):StoryCue {
  if(Math.abs(outgoing.endSec-incoming.startSec)>.001) throw Error("Transition requires adjacent shots");
  const duration = Math.min(seconds,2*(outgoing.endSec-outgoing.startSec),2*(incoming.endSec-incoming.startSec));
  if(duration<=0) throw Error("Empty transition");
  return {kind,at:incoming.startSec-duration/2,duration,sound,color:"#276a69"};
}
