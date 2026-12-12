import {Img, staticFile} from "remotion";

type Art = {src:string; alt:string};
export type Illustration =
  | {kind:"magnify"; art:Art; center:[number,number]; radius:number}
  | {kind:"cutaway"|"window"|"history"; exterior:Art; interior:Art}
  | {kind:"explode"; layers:Array<Art & {offset:[number,number]}>}
  | {kind:"object"; art:Art; reverse?:boolean};

// Source plates share the episode's 1080 × 1920 coordinates.
// Remotion Img holds the render until each local image has decoded.
export function IllustrationLayer({art,t}:{art:Illustration;t:number}) {
  const u = t*t*(3-2*t);
  const plate = (item:Art,transform?:string,clipPath?:string) =>
    <Img src={staticFile(item.src)} alt={item.alt} style={{position:"absolute",inset:0,width:"100%",height:"100%",transformOrigin:"0 0",transform,clipPath}}/>;
  if(art.kind==="explode") return <>{art.layers.map((layer,i)=>
    <div key={i}>{plate(layer,`translate(${u*layer.offset[0]}px,${u*layer.offset[1]}px)`)}</div>)}</>;
  if(art.kind==="object") return plate(art.art,`translateX(${(art.reverse?-1:1)*(2*u-1)*108}%)`);
  if(art.kind==="magnify") {
    const [x,y]=art.center;
    const r = art.radius*Math.min(1,6*t,6*(1-t));
    return <>{plate(art.art)}
      <div style={{position:"absolute",inset:0,clipPath:`circle(${r}px at ${x}px ${y}px)`}}>
        {plate(art.art,`translate(${-x}px,${-y}px) scale(2)`)}
      </div>
      <div style={{position:"absolute",left:x-r,top:y-r,width:2*r,height:2*r,borderRadius:"50%",
        boxSizing:"border-box",border:r>5?"8px solid #281825":"none"}}/>
    </>;
  }
  const clip = art.kind==="cutaway" ? `circle(${u*75}% at 50% 50%)` :
    art.kind==="window" ? `inset(${50*(1-u)}% round 20px)` : `inset(0 ${100*(1-u)}% 0 0)`;
  return <>{plate(art.exterior)}{plate(art.interior,undefined,clip)}</>;
}
