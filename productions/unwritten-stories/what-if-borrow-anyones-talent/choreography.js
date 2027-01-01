// Time-derived clay staging, contacts and camera-independent actor poses.
// All joints are reset every sample; no accumulated delta-time integration.
export function makeChoreography(T){
  const vec=(x=0,y=0,z=0)=>new T.Vector3(x,y,z);
  const down=vec(0,-1,0), clamp=(x,a,b)=>Math.min(b,Math.max(a,x));
  const lerp=(a,b,u)=>a+(b-a)*u;
  const smooth=u=>{u=clamp(u,0,1);return u*u*(3-2*u);};
  const Q=(axis,angle)=>new T.Quaternion().setFromAxisAngle(axis,angle);
  const zero=[0,0,0];
  function reset(c,t,{x=0,y=0,z=0,yaw=0,expr='neutral',lookX=0,lookY=0,talk=0,seated=false,lean=0,still=false}={}){
    c.root.visible=true;c.root.position.set(x,y,z);c.root.rotation.set(0,yaw,0);
    const u=still?0:Math.sin(t*2.8+c.root.userData.phase)*.012;
    c.setPose({hipY:seated?.49:c.hipHeight,
      hipsRot:[0,0,0],spineRot:[lean+u,0,0],neckRot:[u*.5,lookX*.06,0],headRot:[lookY*.09,lookX*.12,u*.3],
      leftShoulder:[0,0,-.12],rightShoulder:[0,0,.12],leftElbow:[-.12,0,0],rightElbow:[-.12,0,0],
      leftHip:[seated?-1.40:0,0,0],rightHip:[seated?-1.40:0,0,0],
      leftKnee:[seated?1.40:0,0,0],rightKnee:[seated?1.40:0,0,0]});
    for(const side of ['left','right']){
      const j=c.joints[side+'Arm'];j.hand.rotation.set(0,0,0);
      for(const f of j.handRig.fingers)f.rotation.set(.08,0,0);
      c.joints[side+'Leg'].foot.rotation.set(0,0,0);
    }
    c.applyExpression(expr,t,{lookX,lookY,talkAmount:talk,blinkOffset:c.root.userData.phase*.47,autoBlink:!still});
    c.root.updateMatrixWorld(true);
  }
  function standing(c,t,p,opts={}){reset(c,t,{...opts,x:p.x,y:p.y??0,z:p.z});}
  function seated(c,t,piano,opts={}){
    const p=piano.world(vec(opts.offsetX??0,0,-.73));
    reset(c,t,{...opts,x:p.x,y:p.y,z:p.z,yaw:piano.group.rotation.y,seated:true});
  }
  function gesture(c,t,kind,u=0){
    // Deliberate, readable upper-body acting without narration-driven mouths.
    const wave=Math.sin(Math.PI*clamp(u,0,1));
    const j=c.joints;
    if(kind==='worry'){j.leftArm.shoulder.rotation.set(-.19,0,-.29);j.leftArm.elbow.rotation.set(-1.18,.10,0);j.rightArm.shoulder.rotation.set(-.19,0,.27);j.rightArm.elbow.rotation.set(-1.12,-.07,0);}
    if(kind==='explain'){j.leftArm.shoulder.rotation.set(-.33,0,-.48);j.leftArm.elbow.rotation.set(-.72-wave*.32,0,0);j.rightArm.shoulder.rotation.set(-.18,0,.28);j.rightArm.elbow.rotation.set(-.68,0,0);}
    if(kind==='point'){j.leftArm.shoulder.rotation.set(-.92,0,-.39);j.leftArm.elbow.rotation.set(-.28-wave*.20,0,0);j.rightArm.shoulder.rotation.set(-.12,0,.12);}
    if(kind==='open'){j.leftArm.shoulder.rotation.set(-.34,0,-.58);j.leftArm.elbow.rotation.set(-.75,0,0);j.rightArm.shoulder.rotation.set(-.36,0,.58);j.rightArm.elbow.rotation.set(-.70,0,0);}
    if(kind==='clap'){const v=(Math.sin(t*11)+1)/2;j.leftArm.shoulder.rotation.set(-.58,0,-.34+v*.17);j.rightArm.shoulder.rotation.set(-.58,0,.34-v*.17);j.leftArm.elbow.rotation.set(-1.1,0,.15+v*.25);j.rightArm.elbow.rotation.set(-1.1,0,-.15-v*.25);}
    if(kind==='nod')j.headGroup.rotation.x=.30*Math.sin(Math.PI*u);
    c.root.updateMatrixWorld(true);
  }
  function gaze(c,target){
    // Apply modest head-only gaze after eye targeting; root/stance is stable.
    const local=c.root.worldToLocal(target.clone());
    c.joints.headGroup.rotation.y=clamp(Math.atan2(local.x,local.z)*.52,-.72,.72);
    c.joints.headGroup.rotation.x=clamp((1.08-local.y)*.20,-.20,.26);
    c.root.updateMatrixWorld(true);
  }
  function reach(c,side,wristWorld,tipWorld,bendHint){
    // Analytic two-bone arm. Wrist targets are chosen inside the actual reach,
    // then evaluated and reported rather than silently clamped farther away.
    const a=c.joints[side+'Arm'],parent=a.shoulder.parent;
    parent.updateWorldMatrix(true,false);
    const origin=a.shoulder.position.clone();
    const target=parent.worldToLocal(wristWorld.clone());
    const delta=target.clone().sub(origin),raw=delta.length();
    const l1=.235,l2=.225;
    if(raw>l1+l2-.001 || raw<.012)return {reachable:false,raw,residual:null,side};
    const unit=delta.clone().normalize();
    let bend=bendHint?.clone()??vec(side==='left'?-.55:.55,-1,0);
    bend.addScaledVector(unit,-bend.dot(unit));
    if(bend.lengthSq()<.001)bend=vec(0,0,-1).addScaledVector(unit,unit.z);
    bend.normalize();
    const along=(l1*l1-l2*l2+raw*raw)/(2*raw);
    const height=Math.sqrt(Math.max(0,l1*l1-along*along));
    const elbow=origin.clone().addScaledVector(unit,along).addScaledVector(bend,height);
    const u=elbow.clone().sub(origin).normalize();
    a.shoulder.quaternion.setFromUnitVectors(down,u);
    const v=target.clone().sub(elbow).normalize().applyQuaternion(a.shoulder.quaternion.clone().invert());
    a.elbow.quaternion.setFromUnitVectors(down,v);
    c.root.updateMatrixWorld(true);
    if(tipWorld){
      const tipDir=tipWorld.clone().sub(wristWorld).normalize();
      const handWorld=new T.Quaternion().setFromUnitVectors(down,tipDir);
      // The wrist's local -Y points along the contact direction. Keep fingers
      // in practical orientation and rotate the wrist by the parent transform.
      const qParent=a.hand.parent.getWorldQuaternion(new T.Quaternion());
      a.hand.quaternion.copy(qParent.invert().multiply(handWorld));
    }
    c.root.updateMatrixWorld(true);
    const actual=a.hand.getWorldPosition(vec());
    return {reachable:true,raw,residual:actual.distanceTo(wristWorld),side,
      wrist:actual.toArray(),target:wristWorld.toArray()};
  }
  function keyMotion(c,piano,t,shot,elapsed,kind='own'){
    const id=Number(shot.id.slice(1));
    let left,right,leftPress,rightPress;
    // Finger movement follows non-melodic independent motion phases; no sound is generated.
    if(kind==='borrowed'||kind==='restored'){
      const playing=t*(kind==='borrowed'?3.35:2.7);const phase=playing%1;
      const leftCycle=Math.floor(playing)%3,rightCycle=(Math.floor(playing*1.31)+1)%3;
      left=3+leftCycle;right=8+rightCycle;
      leftPress=Math.sin(Math.PI*phase)**2;rightPress=Math.sin(Math.PI*((phase+.39)%1))**2;
    }else if(kind==='paused-donor'||shot.pose==='failed'){
      left=4;right=id===181||id===150?9:10;
      const phase=elapsed/Math.max(.001,shot.end-shot.start);
      leftPress=phase>.46?.13*Math.sin(phase*Math.PI):0;
      rightPress=Math.sin(Math.PI*clamp(phase,0,1))**4;
    }else{
      const phase=t*.82%1;
      left=4+Math.floor(t*.82)%2;right=8+(Math.floor(t*.64)%2);
      leftPress=Math.sin(Math.PI*phase)**2*.65;rightPress=Math.sin(Math.PI*((phase+.48)%1))**2*.75;
    }
    // Explicit opening and ending matched key actions.
    if(id===1){left=4;right=8;leftPress=rightPress=.85*Math.sin(Math.PI*clamp(elapsed/(shot.end-shot.start),0,1));}
    if(id===181){left=4;right=9;leftPress=.0;rightPress=.82*Math.sin(Math.PI*clamp(elapsed/(shot.end-shot.start),0,1));}
    if(id===182){left=4;right=8;leftPress=.35;rightPress=.82*Math.sin(Math.PI*clamp(elapsed/(shot.end-shot.start),0,1));}
    // Keys reset with every call, including seeks from other scenes.
    const out=[];
    for(const [side,k,force] of [['left',left,leftPress],['right',right,rightPress]]){
      piano.press(k,force);
      const tip=piano.keyPoint(k);tip.y-=.028*force;
      const wrist=tip.clone().add(vec(0,.049+.025*(1-force),-.112));
      const worldTip=piano.world(tip),worldWrist=piano.world(wrist);
      const check=reach(c,side,worldWrist,worldTip);
      if(check.reachable){
        const rig=c.joints[side+'Arm'];
        for(let j=0;j<rig.handRig.fingers.length;j++)rig.handRig.fingers[j].rotation.x=.05+(j===1?force*.18:.11);
      }
      out.push({...check,key:k,pressure:force,tip:worldTip.toArray()});
    }
    return out;
  }
  function holdObject(c,g,{two=true,press=false,u=0,width=.242}={}){
    g.updateWorldMatrix(true,false);
    const half=width/2;
    const anchors=[['left',vec(-half-.032,-.11,-.022)],['right',vec(half+.032,-.11,-.022)]];
    if(press)anchors[1][1].set(half+.09,-.085,.070);
    const checks=[];
    for(const [side,p] of anchors){
      if(!two&&side==='left')continue;
      const wr=g.localToWorld(p);
      const edge=side==='left'?-half+.012:half-.012;
      const tip=g.localToWorld(vec(edge,press&&side==='right'?-.16:-.17,press&&side==='right'?.055:-.015));
      checks.push(reach(c,side,wr,tip));
    }
    return checks;
  }
  function walking(c,t,from,to,u,opts={}){
    const d=from.distanceTo(to),f=smooth(u),p=from.clone().lerp(to,f);
    const yaw=Math.atan2(to.x-from.x,to.z-from.z);
    reset(c,t,{...opts,x:p.x,y:p.y,z:p.z,yaw,expr:'focused',lookY:0});
    const dist=d*f,stride=.52;
    c.joints.hips.position.y=c.hipHeight-.045-.012*Math.sin(dist/stride*Math.PI*2)**2;
    for(const [side,off] of [['left',0],['right',.5]]){
      const phase=(dist/stride+off)%1;
      const planted=phase<.5;
      const z=planted?stride*(.25-phase):lerp(-stride*.25,stride*.25,smooth((phase-.5)*2));
      const lift=planted?0:.075*Math.sin((phase-.5)*Math.PI*2);
      // Hip->ankle vector in sagittal plane with world-locked support during stance.
      const y=-(c.joints.hips.position.y-.02-.068-lift),a=.345,b=.335;
      const len=Math.hypot(y,z);
      if(len<=a+b&&len>Math.abs(a-b)){
        const theta=Math.atan2(z,-y),bend=Math.acos(clamp((a*a+len*len-b*b)/(2*a*len),-1,1));
        const knee=Math.PI-Math.acos(clamp((a*a+b*b-len*len)/(2*a*b),-1,1));
        const hip=-theta-bend;
        c.joints[side+'Leg'].hip.rotation.x=hip;c.joints[side+'Leg'].knee.rotation.x=knee;
        c.joints[side+'Leg'].foot.rotation.x=-hip-knee;
      }
      c.joints[side+'Arm'].shoulder.rotation.x=.27*Math.cos(phase*Math.PI*2);
    }
    c.root.updateMatrixWorld(true);
  }
  return {reset,standing,seated,gesture,gaze,reach,keyMotion,holdObject,walking,vec};
}
