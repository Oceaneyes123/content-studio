import * as T from "three";
import { Batch, NOINK, buildInteriorRoom, makeToonMaterial, texWoodPlanks, type StageSetHandle } from "../../engine";
import { ACTION } from "./PLAN";

const colors = ["#e45952","#e87c46","#ffcb47","#f7e280","#a9c45b","#5ba46e","#349a8a","#5aa7c7","#4d72aa","#929ddd","#9162ad","#da78a1","#eda9ba","#a75e43","#825243","#776380"];
const clamp = (n:number) => T.MathUtils.clamp(n,0,1);
const ramp = (t:number, start:number, d:number) => T.MathUtils.smootherstep(t,start,start+d);
const mat = (color:string) => makeToonMaterial({color, blotch:.025});

export function buildSets(): StageSetHandle[] {
  const wood = makeToonMaterial({map:texWoodPlanks("#be8656",2,2,25),blotch:.045});
  const blue = mat("#4e8292"), iron = mat("#435560"), butter = mat("#f2c544"), green = mat("#39835d"), greenDark = mat("#225444");
  const kraft = mat("#aa8a5c"), navy = mat("#496a87"), cream = mat("#f2e2b5"), brass = mat("#b38947");
  const wax = colors.map(mat);
  const labels = colors.map(c=>makeToonMaterial({color:new T.Color(c).lerp(new T.Color("#fff6db"),.32).getStyle(),blotch:.04}));
  const boxGeo = new T.BoxGeometry(1,1,1);
  const socket = (parent:T.Group,x:number,y:number,z:number) => {const node=new T.Object3D();node.position.set(x,y,z);parent.add(node);return node;};
  function group(parent:T.Group,x:number,y:number,z:number) {const g = new T.Group();g.position.set(x,y,z);parent.add(g);return g;}
  function block(parent:T.Group,m:T.Material,w:number,h:number,d:number,x:number,y:number,z:number) {
    const mesh = new T.Mesh(boxGeo,m);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);mesh.castShadow=true;mesh.receiveShadow=true;parent.add(mesh);return mesh;
  }
  function crayon(batch:Batch,i:number,x:number,y:number,z:number,w:number,h:number,wrapped=true) {
    batch.cyl(wax[i],w,w,h,x,y+h*.5,z,9);
    batch.cyl(wax[i],w*.48,w*.98,w*1.3,x,y+h+w*.65,z,9);
    if (wrapped) {
      batch.cyl(labels[i],w*1.055,w*1.055,h*.68,x,y+h*.42,z,9);
      for (const stripe of [.18,.66]) batch.cyl(wax[i],w*1.07,w*1.07,h*.052,x,y+h*stripe,z,9);
    }
  }
  function desk(b:Batch,x:number,y:number,z:number,w:number,d:number,m=iron) {
    b.box(wood,w,.083,d,x,y-.0415,z);
    b.box(wood,w-.09,.096,.052,x,y-.119,z+d*.43);
    for (const sx of [-1,1]) for (const sz of [-1,1]) b.box(m,.053,y-.08,.061,x+sx*(w/2-.091),(y-.08)/2,z+sz*(d/2-.08));
  }
  function rainbow(parent:T.Group,x:number,y:number,z:number,scale=1) {
    const body=group(parent,x,y,z);body.scale.setScalar(scale);
    const b=new Batch();
    const w=.736,d=.38;
    b.box(green,w,.065,d,0,.033,0);
    b.box(butter,w,.26,.034,0,.16,d/2);
    b.box(butter,w,.32,.04,0,.19,-d/2);
    for (const side of [-1,1]) b.box(butter,.029,.267,d,side*w/2,.164,0);
    b.box(green,w,.055,.040,0,.215,d/2+.005);
    b.box(green,w,.027,.040,0,.087,d/2+.005);
    b.box(cream,.24,.064,.019,-.055,.156,d/2+.03,0,-.09);
    for (let i=0;i<6;i++) b.box(wax[(i*2)%16],.032,.032,.022,-.14+i*.039,.154,d/2+.044,0,-.11);
    const trays=group(body,0,.022,-.015);
    const tb=new Batch();
    for (let row=0;row<4;row++) {
      const base=.064+row*.045;
      tb.box(kraft,.69,.048,.078,0,base,-.103*row+.148);
      for (let i=0;i<16;i++) crayon(tb,(i+row*3)%16,-.312+i*.0416,base+.021,-.103*row+.148,.017,.213+((i+row)%3)*.011);
    }
    tb.flush(trays);
    const lid=group(body,0,.352,-.20);
    block(lid,butter,.752,.025,.398,0,0,.197);
    block(lid,green,.75,.031,.063,0,0,.364);
    const sharpener=group(body,.204,.204,-.213);
    sharpener.rotation.x=-Math.PI/2;
    const sharpBatch=new Batch();
    sharpBatch.cyl(greenDark,.075,.075,.022,0,0,0,24);
    sharpBatch.cyl(iron,.049,.049,.027,0,.015,0,24);
    sharpBatch.cyl(mat("#251f2a"),.025,.025,.031,0,.025,0,20);
    sharpBatch.flush(sharpener);
    b.flush(body);
    const grip=socket(body,.382,.235,-.145);
    const glint=socket(body,.08,.52,.06);
    return {body,trays,lid,grip,glint};
  }
  function pack(parent:T.Group,x:number,y:number,z:number) {
    const b=new Batch();
    b.box(navy,.29,.038,.18,x,y+.02,z);b.box(cream,.28,.066,.147,x,y+.065,z+.025);
    for (const [i,k] of [2,8,5,14,0,10,7,12].entries()) {
      crayon(b,k,x-.115+i*.033,y+.032,z-.024,.013,i===6?.105:.046+(i%3)*.015,i%3!==0);
    }
    b.box(navy,.295,.018,.14,x,y+.103,z+.022,0,.035);
    b.box(cream,.16,.019,.044,x,y+.114,z+.022,0,.035);
    b.flush(parent);
  }
  function flatCrayon(parent:T.Group,i:number,x:number,y:number,z:number,h:number,angle:number,wrap=true) {
    const g = group(parent,x,y,z);g.rotation.set(Math.PI/2,0,angle,"YXZ");
    const b=new Batch();crayon(b,i,0,0,0,.014,h,wrap);b.flush(g);return g;
  }
  function picture(parent:T.Group) {
    const paper = document.createElement("canvas");paper.width=512;paper.height=640;
    const c = paper.getContext("2d")!;
    c.fillStyle="#fff6db";c.fillRect(0,0,512,640);
    let seed=25;const rand=()=>((seed=Math.imul(seed,1664525)+1013904223|0)>>>0)/4294967296;
    for(let i=0;i<4200;i++){c.fillStyle=i%2?"#8e674b15":"#ffffff65";c.fillRect(rand()*512,rand()*640,2+rand()*4,1+rand()*2);}
    const marks:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>[]=[];
    const plane = (img:HTMLCanvasElement,y:number) => {
      const map = new T.CanvasTexture(img);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
      const mesh=new T.Mesh(new T.PlaneGeometry(.45,.55),new T.MeshBasicMaterial({map,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1}));
      mesh.layers.set(NOINK);mesh.rotation.x=-Math.PI/2;mesh.position.y=y;mesh.renderOrder=Math.round(y*10000);parent.add(mesh);return mesh;
    };
    plane(paper,0);
    for(let k=0;k<4;k++) {
      const mark=document.createElement("canvas");mark.width=512;mark.height=640;const ctx=mark.getContext("2d")!;
      ctx.lineCap="round";
      const path = (points:number[][],stroke:string,width:number) => {
        for(let j=0;j<14;j++) {
          ctx.globalAlpha=.24;ctx.strokeStyle=stroke;ctx.lineWidth=width*(.24+rand()*.7);ctx.beginPath();
          points.forEach(([x,y],i)=>{const px=x+(rand()-.5)*15,py=y+(rand()-.5)*15;i?ctx.lineTo(px,py):ctx.moveTo(px,py);});ctx.stroke();
        }
      };
      if(k===0) {
        path(Array.from({length:24},(_,i)=>[121+44*Math.cos(i*2*Math.PI/23),127+44*Math.sin(i*2*Math.PI/23)]),"#e5ac22",21);
        for(let i=0;i<8;i++){const a=i*Math.PI/4;path([[121+60*Math.cos(a),127+60*Math.sin(a)],[121+82*Math.cos(a),127+82*Math.sin(a)]],"#e5ac22",8);}
      }
      if(k===1) for(let i=0;i<5;i++) path([[220+i*9,82+i*34],[308,91+i*29],[446-i*15,78+i*30]],"#468dc1",15);
      if(k===2) {
        path([[178,492],[201,332],[194,493],[179,493]],"#926244",14);
        for(let i=0;i<7;i++) path([[120+i*4,321+i*12],[167,248+i*18],[239-i*3,257+i*17],[255,326+i*7],[130+i*5,361+i*3]],"#509c56",27);
      }
      if(k===3) {
        for(let i=0;i<9;i++) path([[254+i*4,478+i*6],[362,316+i*16],[476-i*4,472+i*6]],"#9c6750",14);
        path([[61,523],[163,530],[246,522],[357,531],[454,522]],"#659a53",11);
      }
      marks.push(plane(mark,(k+1)*.001));
    }
    return marks;
  }
  const room=(shop:boolean)=>{
    const stage=new T.Group(), practicals: StageSetHandle["practicals"]=[];
    const width=8.8, depth=8.5;
    const {batch:b}=buildInteriorRoom(stage,practicals,{width,depth,height:4.3,wallColor:shop?"#d6b38c":"#e3c89f",dadoColor:shop?"#895b53":"#568275",hasBackWindow:!shop,pendantLampPos:shop?[.16,3.1,.36]:undefined,pendantIntensity:shop?1.3:undefined});
    if (shop) {
      desk(b,0,.91,.10,2.43,1.02);
      b.box(wood,2.5,.95,.39,-.89,.49,-3.72);
      for (const y of [1.09,1.66,2.24]) {
        b.box(wood,2.75,.09,.39,-.69,y,-3.67);
        for(let i=0;i<10;i++) {const h=.15+(i%4)*.046;b.box(wax[(i*3+Math.round(y*10))%16],.17,h,.25,-1.86+i*.255,y+.045+h/2,-3.66);}
      }
      b.box(navy,1.42,.88,.052,1.55,1.97,-4.09);b.box(cream,1.3,.75,.061,1.55,1.97,-4.065);
      for(let i=0;i<5;i++) b.box(wax[2+i*2],.16,.42,.021,1.12+i*.215,1.96,-4.024,0,-.12);
    } else {
      desk(b,-.62,.73,.14,1.07,.73,blue);desk(b,.52,.73,.14,1.12,.73,blue);
      for (const x of [-1.83,1.85]) for (const z of [-1.18,-2.32]) {
        desk(b,x,.71,z,1,.61,blue);b.box(cream,.27,.015,.31,x-.14,.721,z+.04);b.box(navy,.19,.047,.19,x+.22,.74,z-.055);
        b.box(blue,.55,.39,.052,x,.46,z-.53);b.box(wood,.54,.067,.48,x,.37,z-.58);
      }
      b.box(wood,2.92,1.26,.11,-1.48,2.48,-4.09);
      b.box(mat("#356257"),2.76,1.1,.10,-1.48,2.48,-4.013);
      for(let i=0;i<5;i++) b.box(cream,.18+i*.019,.022,.013,-2.33+i*.32,2.3+(i%2)*.13,-3.953,0,.11*(i-2));
      b.box(wood,.91,.95,.32,3.05,.51,-3.89);
      const clock=group(stage,-.15,3.24,-4.005);clock.rotation.x=Math.PI/2;
      const face=new Batch();face.cyl(wood,.236,.236,.042,0,0,0,36);face.cyl(cream,.207,.207,.052,0,.015,0,36);face.flush(clock);
      const hands=group(clock,0,.048,0);
      block(hands,iron,.017,.009,.13,0,0,-.054);block(clock,iron,.02,.009,.08,.032,.05,.023).rotation.y=.9;
      stage.userData.clockHand=hands;
    }
    b.flush(stage);
    return {stage,practicals};
  };

  const classStage=room(false);
  const classroom=classStage.stage;
  const main=rainbow(classroom,.4,.73,.045);
  pack(classroom,-.73,.73,-.035);
  const page=group(classroom,-.36,.74,.188);page.rotation.y=-.15;
  const marks=picture(page);
  const chunks=[2,8,5,14].map((k,i)=>flatCrayon(classroom,k,-.79+(i%2)*.11,.747,.13+Math.floor(i/2)*.17,.07+i*.006,i*.41,i%2===0));
  flatCrayon(classroom,0,-1.01,.748,.215,.066,.41,false);
  flatCrayon(classroom,0,-.973,.748,.303,.037,.62,false);
  const active=[2,8,5,14].map((k)=>flatCrayon(classroom,k,0,.77,0,.135,.68));

  const shopStage=room(true);
  const shop=shopStage.stage;
  const display=rainbow(shop,.42,.91,.06,1.12);
  pack(shop,-.54,.91,.29);
  const grinding=flatCrayon(shop,10,.649,1.139,-.30,.19,0);
  const shavingGeo=new T.TorusGeometry(.019,.004,5,13,Math.PI*1.33);
  const shavings=Array.from({length:7},()=>{const m = new T.Mesh(shavingGeo,wax[10]);shop.add(m);return m;});
  const coinGeo=new T.CylinderGeometry(.048,.048,.012,20);
  const coins=Array.from({length:20},(_,i)=>{const coin=new T.Mesh(coinGeo,i%4===0?cream:brass);coin.castShadow=true;coin.receiveShadow=true;shop.add(coin);return coin;});
  return [
    { id:"classroom", group:classroom, practicals:classStage.practicals, sockets:{rainbow:main.glint,cartonGrip:main.grip,stub:socket(classroom,-.68,.82,.05),page:socket(classroom,-.36,.75,.188)},onTick:t=>{
      main.body.visible=t<7.4 || t>=18.067;
      const dropped = t>=18.067 && t<ACTION.land;
      main.body.position.y=.73+(dropped ? .27*(1-ramp(t,18.067,ACTION.land-18.067)) : 0);
      const open = t<17.95 || t>ACTION.lid+.54 ? 1 : ramp(t,ACTION.lid,.54);
      main.lid.rotation.x=-1.88*open;
      main.trays.scale.y=.51+.49*open;
      for(let i=0;i<marks.length;i++) {
        const p=ramp(t,ACTION.draft[i],.72);
        marks[i].material.opacity=t<7.4 ? 1 : p;
        const a=active[i];a.visible=t>=ACTION.draft[i] && t<ACTION.draft[i]+.72;
        const paths=[[-.42,.09,.15],[-.23,.08,.29],[-.43,.31,.21],[-.26,.44,.17]];
        const [x,z,d]=paths[i];a.position.set(x+d*p,.764,z+Math.sin(p*15)*.038);
        a.rotation.z=.55+Math.sin(p*13)*.28;
        chunks[i].scale.y=t<42.4?1:.69;
      }
      classroom.userData.clockHand.rotation.y=t<25 || t>29 ? -.9-(t<25?t:25)*.28 : -.9-25*.28;
    } },
    { id:"shop",group:shop,practicals:shopStage.practicals,sockets:{display:display.glint,change:socket(shop,.18,.92,.43)},onTick:t=>{
      display.lid.rotation.x=-1.67;
      display.trays.position.y=.022+.049*ramp(t,68.27,1.05);
      const p=clamp((t-ACTION.sharpen)/1.32);
      grinding.visible=t>=69.9 && t<72.5;
      grinding.position.z=-.59+.14*ramp(t,ACTION.sharpen-.5,.53)-.13*ramp(t,ACTION.sharpen+1.32,.42);
      grinding.rotation.set(Math.PI/2,0,0);
      grinding.rotateY(p*Math.PI*7);
      shavings.forEach((m,i)=>{const v=clamp((t-ACTION.sharpen-i*.13)/.49);m.visible=v>0 && t<72.5;m.position.set(.643+i*.012,.927+.21*(1-v*v),-.274-i*.011);m.rotation.set(v*7+i, i*.83,v*5+i);});
      coins.forEach((m,i)=>{const pile=i>=3,j=i-3;const release=ACTION.budget+((i<3?i:j%5)*.12);const landing=ramp(t,release-.21,.21);m.visible=t>=release-.21;m.position.set(pile?.19+(j%5)*.095:-.64+i*.104,.921+(pile?Math.floor(j/5)*.012:0)+.32*(1-landing),pile?.36+(j%3)*.052:.49);m.rotation.x=(1-landing)*1.2;});
    } },
  ];
}
