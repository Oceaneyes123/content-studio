import {AbsoluteFill} from "remotion";
import {useLayoutEffect, useRef} from "react";
import {EXPRESSIONS} from "./expressions";
import {drawCharacterRig} from "./rig";
import type {CharacterIdentity} from "./turnaround";

function Portrait({actor, name}: {actor: CharacterIdentity; name:keyof typeof EXPRESSIONS}) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const face = EXPRESSIONS[name];
    drawCharacterRig(ref.current!, actor, {
      ...face, turn:"S", torsoLean:face.lean, headTilt:face.tilt,
      stretchY:1, gazeX:0, gazeY:0, hopY:0, secondaryLag:0,
    }, 1.8);
  }, [actor,name]);
  return <div style={{textAlign:"center"}}>
    <div style={{height:287,overflow:"hidden"}}>
      <canvas ref={ref} style={{width:470,marginTop:-42}}/>
    </div>
    <div style={{fontSize:32,fontWeight:700,textTransform:"capitalize"}}>{name}</div>
  </div>;
}

export function ExpressionSheet({actor}: {actor:CharacterIdentity}) {
  return <AbsoluteFill style={{background:"#faf5ec",color:"#281825",fontFamily:"sans-serif",padding:48}}>
    <div style={{fontSize:42,fontWeight:800,marginBottom:24}}>Expressions · {actor.id}</div>
    <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",rowGap:22}}>
      {(Object.keys(EXPRESSIONS) as Array<keyof typeof EXPRESSIONS>).map(name =>
        <Portrait key={name} actor={actor} name={name}/>)}
    </div>
  </AbsoluteFill>;
}
