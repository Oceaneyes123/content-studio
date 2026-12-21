import * as T from 'three';

export const catalog = {
  1: 'Crew cut',
  2: 'Side part',
  3: 'Textured crop',
  4: 'Spiky hair',
  5: 'Brushed back',
  7: 'Curtain bangs',
  8: 'Messy waves',
  10: 'Mushroom cut',
  11: 'Layered bob',
  12: 'Chin-length bob',
  13: 'Straight flowing',
  14: 'Loose waves',
  15: 'High ponytail',
  16: 'Low ponytail',
  17: 'Twin braids',
  19: 'Messy bun',
  20: 'Low bun',
  21: 'Double buns',
  22: 'Receding hairline',
  23: 'Balding crown',
  24: 'Short silver curls',
};
export const styles = Object.values(catalog);

// Local coordinates match the BNB head radii (.555, .508, .502).
export function makeHair(style, color = style === 'Short silver curls' ? '#bbb6bf' : '#422738') {
  if (!styles.includes(style)) throw new Error('Unknown hairstyle: '+style);
  const root = new T.Group();
  root.name = style;
  const mat = new T.MeshStandardMaterial({color,roughness:.74});
  const sphere = new T.SphereGeometry(1,32,24);
  function oval(x,y,z,w,h,d,tilt=0,pitch=0){
    const mesh = new T.Mesh(sphere,mat);
    mesh.scale.set(w,h,d);
    mesh.position.set(x,y,z);
    mesh.rotation.set(pitch,0,tilt);
    root.add(mesh);
  }
  // Bend a tapered, rounded lock along a quadratic curve.
  function lock(a,b,c,width,depth=width,taper=.45){
    const curve = new T.QuadraticBezierCurve3(...[a,b,c].map(p=>new T.Vector3(...p)));
    const geo = sphere.clone(), pos = geo.attributes.position;
    const axis = Math.abs(c[2]-a[2]) > Math.abs(c[1]-a[1])+Math.abs(c[0]-a[0])
      ? new T.Vector3(1,0,0) : new T.Vector3(0,0,1);
    for(let i=0;i<pos.count;i++){
      const t=(1-pos.getY(i))/2, tangent=curve.getTangent(t);
      const u=tangent.clone().cross(axis).normalize(), v=u.clone().cross(tangent);
      const k=1+taper*(1-2*t);
      const p=curve.getPoint(t).addScaledVector(u,pos.getX(i)*width*k).addScaledVector(v,pos.getZ(i)*depth*k);
      pos.setXYZ(i,p.x,p.y,p.z);
    }
    geo.computeVertexNormals();
    root.add(new T.Mesh(geo,mat));
  }
  const sides=[-1,1], row=[-2,-1,0,1,2];
  // Sweep from the crown to a shaped hairline, then roll the edge inward.
  // The height, fullness and part are functions of the cut, not separate caps.
  const {sin,cos,abs,exp,PI}=Math;
  const smooth=T.MathUtils.smoothstep;
  function sculpt(profile, horseshoe=false){
    const vertices=[],indices=[];
    const around=144, rows=48;
    for(let i=0;i<around;i++){
      const a=2*PI*i/around, x=sin(a), z=cos(a);
      const front=smooth(z,.04,.84), back=smooth(-z,0,1);
      const temple=exp(-((z-.27)**2)/.012);
      const [line,lift,volume,drop=0,bend=0]=profile(x,z,front,back,temple,a);
      for(let j=0;j<=rows;j++){
        const t=Math.min(1,j/42), roll=(j-42)*PI/6;
        const edge=horseshoe && j<5 ? 1+cos(PI*j/5) : j>42 ? 1-cos(roll) : 0;
        const start=horseshoe ? 1.03+.58*smooth(z,-.15,.42) : 0;
        const angle=start+t*(Math.acos(line/.508)-start);
        const r=sin(angle), fall=drop*smooth(t,.61,1);
        // Keep the drape outside the skull and ears until it clears the jaw.
        const clearance=.022+.085*smooth(drop,.1,.4)*smooth(abs(x),.76,.99);
        const fullness=Math.max(volume*r+bend*sin(fall*8)*fall,
          (horseshoe ? -.2 : clearance)*r+.555*(sin(angle+Math.min(Math.max(0,PI/2-angle),fall*1.6))-r))-.076*edge;
        const y=.508*cos(angle)+lift*(1-t*t)-fall-(j>42?.043*sin(roll):0);
        vertices.push(x*(.555*r+fullness),y,z*(.502*r+fullness));
        if(j<rows){
          const k=i*(rows+1)+j,n=((i+1)%around)*(rows+1)+j;
          indices.push(k,k+1,n,n,k+1,n+1);
        }
      }
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    const normals=geo.attributes.normal;
    if(!horseshoe) for(let i=0;i<around;i++) normals.setXYZ(i*(rows+1),0,1,0);
    const mesh=new T.Mesh(geo,mat);
    mesh.name='Silhouette';
    root.add(mesh);
  }
  const dip=(x,center,width)=>exp(-(((x-center)/width)**2));
  function braid(s){
    // Gather behind the ear, then weave two overlapping rows toward the shoulder.
    const x=.536;
    oval(s*.443,-.086,-.222,.129,.232,.148,s*.37);
    lock([s*.32,.239,-.269],[s*.57,-.084,-.293],[s*x,-.38,.094],.145,.138,.17);
    for(let i=0;i<8;i++){
      const t=i/7, r=.069*(1-.34*t);
      const center=s*(x+.045*Math.sin(t*Math.PI)-.052*t*t);
      const y=-.26-.418*t, z=-.071+.411*t;
      for(const d of sides){
        oval(center+d*r*.56,y+d*r*.22,z,r*.83,r*1.73,r*1.44,-d*.68,-.58);
      }
    }
    const tip=s*(x-.052);
    lock([tip,-.653,.322],[tip,-.755,.383],[tip+s*.059,-.842,.377],.058,.054,.33);
  }
  switch(style){
    case 'Crew cut':
      sculpt((x,z,f,b,h)=>[.115+.242*f-.39*b-.092*h,.052,.031]);
      break;
    case 'Side part':
      sculpt((x,z,f,b,h)=>{
        const part=dip(x,.39,.14);
        return [.07+f*(.265+.096*part+.072*x)-.397*b-.114*h,.154,.09-.041*x-.05*part*f];
      });
      break;
    case 'Textured crop':
      sculpt((x,z,f,b,h,a)=>[.134+f*(.17+.027*sin(20*a)+.014*cos(31*a))-.365*b-.091*h,.088,.059+.018*cos(19*a)]);
      break;
    case 'Spiky hair':
      sculpt((x,z,f,b,h,a)=>[.09+.262*f-.316*b-.102*h+.024*sin(16*a),.085,.046]);
      for(let z of [-.25,.04,.29]) for(let i of row)
        lock([i*.16,.34-.028*i*i,z],[i*.21,.54,z],[i*.29+.101,.856-.067*i*i-.08*Math.abs(z*3),z-.1],.16,.18,.92);
      break;
    case 'Brushed back':
      sculpt((x,z,f,b,h)=>[.091+f*(.348-.052*dip(x,0,.27))-.441*b-.079*h,.204,.096+.024*cos(x*19)+.041*b]);
      break;
    case 'Curtain bangs':
      sculpt((x,z,f,b)=>[-.035+f*(.322+.15*dip(x,0,.265))-.314*b,.168,.112-.069*dip(x,0,.17)+.023*cos(13*x)]);
      break;
    case 'Messy waves':
      sculpt((x,z,f,b,h,a)=>[.025+.301*f-.364*b+.046*sin(8*a+.5)+.016*cos(17*a),.155,.11+.04*sin(9*a)+.019*cos(15*a)]);
      break;
    case 'Mushroom cut':
      sculpt((x,z,f,b)=>[.137+.144*f-.266*b,.129,.117+.027*f]);
      break;
    case 'Layered bob':
      sculpt((x,z,f,b,h,a)=>[.018+f*(.328+.077*x),.142,.129+.026*sin(11*a),(.45+.091*cos(9*a))*(1-smooth(z,.26,.749)),.123]);
      break;
    case 'Chin-length bob':
      sculpt((x,z,f)=>[.024+.271*smooth(z,.42,.66),.093,.118,.485*(1-smooth(z,.42,.66)),.052]);
      break;
    case 'Straight flowing':
      sculpt((x,z,f)=>[.015+f*(.337+.098*dip(x,0,.29)),.104,.103-.048*f*dip(x,0,.17)+.009*cos(23*x),1.06*(1-smooth(z,.32,.76))]);
      break;
    case 'Loose waves':
      sculpt((x,z,f,b,h,a)=>[.018+f*(.34-.077*x),.156,.135+.021*sin(12*a),(.986+.055*cos(10*a))*(1-smooth(z,.21,.741)),.078]);
      break;
    case 'High ponytail':
      sculpt((x,z,f,b,h)=>[.131+f*(.296-.05*dip(x,0,.23))-.376*b-.093*h,.087,.043+.01*cos(z*18)]);
      oval(0,.468,-.389,.218,.201,.19);
      lock([0,.436,-.354],[.288,.967,-1.072],[.456,-.477,-.84],.221,.205);
      break;
    case 'Low ponytail':
      sculpt((x,z,f,b,h)=>[.037+f*(.31+.085*x)-.395*b-.071*h,.064,.067-.031*x]);
      lock([0,-.052,-.37],[-.227,-.387,-.883],[-.41,-1.02,-.563],.201,.185);
      break;
    case 'Twin braids':
      sculpt((x,z,f,b)=>[.021+f*(.289+.083*dip(x,0,.24))-.356*b,.103,.082-.061*dip(x,0,.119)]);
      for(const s of sides) braid(s);
      break;
    case 'Messy bun':
      sculpt((x,z,f,b,h,a)=>[.064+.298*f-.392*b+.032*sin(7*a)-.081*h,.112,.082+.02*sin(10*a)]);
      oval(.075,.657,-.142,.306,.239,.278);
      for(const s of sides){
        oval(.087+s*.16,.715,-.086,.148,.217,.173,s*.77);
        lock([s*.344,.367,.283],[s*.643,.303,.244],[s*.461,-.199,.27],.065);
      }
      break;
    case 'Low bun':
      sculpt((x,z,f,b,h)=>[.05+f*(.273+.125*dip(x,-.44,.253))-.41*b-.079*h,.077,.064+.024*x]);
      oval(0,-.202,-.511,.31,.246,.236);
      break;
    case 'Double buns':
      sculpt((x,z,f,b,h,a)=>[.057+f*(.24+.024*cos(15*a))-.377*b-.11*h,.074,.055+.018*cos(10*a)]);
      for(const s of sides) oval(s*.424,.49,-.178,.239,.238,.233);
      break;
    case 'Receding hairline':
      sculpt((x,z,f,b,h)=>[.073+.408*smooth(z,.02,.517)-.405*b-.081*f*dip(x,0,.344),.044,.04]);
      break;
    case 'Balding crown':
      sculpt((x,z,f,b)=>[-.085-.243*b,0,.064-.17*smooth(z,.09,.45)],true);
      break;
    case 'Short silver curls':
      sculpt((x,z,f,b,h,a)=>[.052+.303*f-.328*b+.022*sin(19*a),.104,.068+.018*cos(18*a)]);
      for(let j=0;j<3;j++){
        const count=16-j*4,r=.488-.143*j;
        for(let i=0;i<count;i++){
          const a=2*PI*(i+.4*j)/count;
          oval(r*sin(a),.349+.119*j+.028*sin(5*a),r*.89*cos(a),.11,.106,.11);
        }
      }
      break;
  }
  return root;
}
