import {Composition,registerRoot} from "remotion";
import {Group} from "three";
import {buildInteriorRoom, StudioSceneComposer, type EpisodePlanData, type StageSetHandle} from "../engine";

const id = "StudioBenchmark";
const durationSec = 6;
const fps = 30;
function buildSets() {
  const room: StageSetHandle = {id:"room",group:new Group(),practicals:[],sockets:{}};
  const {batch,lampSocket} = buildInteriorRoom(room.group,room.practicals,{hasBackWindow:true});
  batch.flush(room.group);
  room.sockets.lamp = lampSocket;
  return [room];
}

const plan: EpisodePlanData = {
  slug:id, durationSec, fps, benchmark:true,
  shots:[{
    id:1,name:"Follow the glance",setId:"room",startSec:0,endSec:durationSec,
    transitionIn:"cut",archetype:"mediumClose",lightPreset:"window_day",
    narrativePurpose:"hook_mystery",visualNewInfo:"Host notices the overhead light",
    camPos:[-.6,1.55,3.75],camPosEnd:[.46,1.48,3.15],target:[0,1.32,0],fov:41,
    direction:{move:"arc",coverage:"reaction",rail:{kind:"spline",via:[[0,1.65,3.4]]},
      curve:"linear",travel:[0,1],focusOn:{actor:"host"},optics:{mm:54,aperture:3.2},
      lighting:{key:1.12,fill:1.05,rim:1.3},
      framing:{platform:"shorts",points:()=>[[0,1.82,0],[-.35,1,0],[.35,1,0]]}},
  }],
  actors:[{setId:"room",performance:true,initialPos:[0,0,0],character:{id:"host",heightM:1.7,build:"lean",
    hair:"sidePart",clearBrows:true,hairColor:"#36263d",skin:"#c88258",top:"buttoned",
    topColor:"#167e85",pantsColor:"#374359"},
    beats:[{startSec:0,endSec:durationSec,lookAt:[.35,2,2],gesture:"nod",body:"listen",
      reaction:{emotion:"curiosity",settleTo:"realization",settleAfter:2}}]}],
  story:[{at:2.15,duration:.65,kind:"surprise",x:785,y:525}],
};
function Episode() {
  return <StudioSceneComposer plan={plan} captions={[]} buildSets={buildSets}/>;
}
registerRoot(()=> <Composition id={id} component={Episode} fps={fps} durationInFrames={Math.ceil(durationSec*fps)} width={1080} height={1920}/>);
