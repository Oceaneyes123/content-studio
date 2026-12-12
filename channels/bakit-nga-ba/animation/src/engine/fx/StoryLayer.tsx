import {IllustrationLayer,type Illustration} from "./Illustration";
import {Audio, Sequence, staticFile} from "remotion";

export type StoryCue = {
  at:number; duration:number; x?:number; y?:number; color?:string; sound?:string;
  kind:"wipe"|"iris"|"window"|"match"|"clock"|"impact"|"speed"|"dust"|"sparkle"|"stress"|
    "surprise"|"question"|"rain"|"smoke"|"rays"|"flow"|"compare"|"explode"|"cutaway"|"scale";
  values?: [number,number];
  illustration?: Illustration;
};

function mark(c:StoryCue,t:number) {
  const color = c.color ?? "#ffcf50";
  const u = t*t*(3-2*t), pulse = Math.sin(Math.PI*t);
  const n = (count:number) => Array.from({length:count},(_,i)=>i);
  switch(c.kind) {
    case "wipe": return <rect x={-2400+3600*u} y={0} width={2400} height={1920} fill={color}/>;
    case "iris": case "match": return <circle r={2350*pulse} fill={color}/>;
    case "window": return <rect x={-1200*pulse} y={-2000*pulse} width={2400*pulse} height={4000*pulse} rx={56} fill={color}/>;
    case "clock": return <circle r={1150} fill="none" stroke={color} strokeWidth={2300} strokeDasharray={pulse*7226+" 7227"}/>;
    case "rain": case "rays": return n(c.kind==="rain"?72:6).map(i=>
      <path key={i} d={c.kind==="rain"?`M${i*193%1250} ${(i*337+t*2300)%2100-90}l-13 54`:`M${i*230} 0l-650 1920`}
        stroke="#fff" opacity={pulse*.17} strokeWidth={c.kind==="rain"?4:70}/>);
    case "surprise": case "question": return <text fill={color} stroke="#25182b" strokeWidth={9} paintOrder="stroke" textAnchor="middle" fontWeight={900} fontSize={154*pulse}>{c.kind==="question"?"?":"!"}</text>;
    case "impact": return <circle r={40+220*u} fill="none" stroke={color} strokeWidth={19*(1-t)} opacity={1-t}/>;
    case "smoke": case "dust": return n(9).map(i=><circle key={i} cx={Math.cos(i*4)*125*t} cy={-t*(c.kind==="smoke"?420:75)-i*8} r={(24+i*3)*pulse} fill={color} opacity={.2*pulse}/>);
    case "flow": return <path d={`M-230 0H${440*u-210}l-38 -32m38 32l-38 32`} stroke={color} strokeWidth={16} fill="none"/>;
    case "compare": case "scale": {
      const values = c.values ?? [1,2];
      return values.map((v,i)=>{
        const size = 350*v/Math.max(1,...values)*Math.min(1,2*u);
        return <g key={i} transform={`translate(${i*270-135} 100)`}>
          {c.kind==="compare"?<rect x={-90} y={-size} width={180} height={size} rx={12} fill={color}/>:
            <circle cy={-size/3} r={size/3} fill={color}/>}
          <text y={64} fontSize={45} fill="white" textAnchor="middle">{v}</text></g>;
      });
    }
    case "cutaway": case "explode": return n(3).map(i=>
      <circle key={i} cx={c.kind==="explode"?(i-1)*300*u:0} r={140-i*41} stroke="#281825" strokeWidth={7}
        fill={[color,"#fffbdf","#35ab98"][i]} strokeDasharray={c.kind==="cutaway"?"550 350":undefined}/>);
    default: return n(c.kind==="stress"?3:10).map(i=>
      <path key={i} transform={`rotate(${i*36}) scale(${pulse})`} stroke={color} strokeLinecap="round" strokeWidth={12}
        d={c.kind==="sparkle"?"M0 -82v-52m-20 26h40":c.kind==="speed"?"M0 -240L0 -500":"M0 -80v-50"}/>);
  }
}

export function StoryLayer({cues,frame,fps}:{cues:StoryCue[];frame:number;fps:number}) {
  return <>{cues.map((c,i)=>{
    const start=Math.round(c.at*fps), length=Math.max(2,Math.round(c.duration*fps));
    const t=(frame-start)/(length-1);
    const full=["rain","rays","wipe"].includes(c.kind);
    return <Sequence key={i} from={start} durationInFrames={length} layout="none">
      {c.sound && <Audio src={staticFile(c.sound)}/>}
      {t>=0 && t<=1 && (c.illustration ? <IllustrationLayer art={c.illustration} t={t}/> : <svg viewBox="0 0 1080 1920" style={{position:"absolute",inset:0,pointerEvents:"none"}}>
        <g transform={`translate(${c.x??(full?0:540)} ${c.y??(full?0:960)})`}>{mark(c,t)}</g>
      </svg>)}
    </Sequence>;
  })}</>;
}
