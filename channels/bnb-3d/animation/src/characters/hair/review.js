import {fits,makeLook} from './accessories.js';
import {portraitRig} from './portrait.js';
import {makeHair,styles,catalog} from './catalog.js';

document.head.insertAdjacentHTML('beforeend',`<meta name="viewport" content="width=device-width,initial-scale=1"><title>BNB 3D | ${ACCESSORIES?'Accessories':'Hair study'}</title><style>
body{margin:3%;background:#153637;color:#fff6dc;font:16px Arial}
header,nav{display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap}
h1{font-size:27px;letter-spacing:-1px}small{color:#ffc76e;letter-spacing:2px;font-weight:bold}
main{display:grid;grid-template-columns:repeat(${ACCESSORIES?4:7},1fr);gap:12px;margin-top:16px}
article{background:#fff4dd;border-radius:14px;text-align:center;color:#183a39;font-weight:bold;padding-bottom:14px;position:relative}
img{width:100%;display:block;border-radius:14px}img+img{position:absolute;width:27%;bottom:${ACCESSORIES?29:17}%;right:1%;background:#f2dcb9;border-radius:50%}
b{color:#a34e29;margin-right:7px}
select{display:block;margin:7px auto 0;background:#eee1c6;color:#153637;border:0;border-radius:7px;padding:5px;font:inherit;font-size:14px;max-width:96%}button{border:0;background:#315859;color:white;padding:10px 16px;border-radius:30px;cursor:pointer}button.active{background:#ffc76e;color:#153637}
@media(max-width:1100px){main{grid-template-columns:repeat(4,1fr)}}@media(max-width:730px){main{grid-template-columns:repeat(2,1fr)}article{font-size:13px}}
</style>`);
document.body.innerHTML='<header><div><small>BAKIT NGA BA &nbsp; / &nbsp; 3D</small><h1>' + (ACCESSORIES?'Headwear &amp; accessories &nbsp;·&nbsp; 12 pairings':'Hairstyle study &nbsp;·&nbsp; ' + styles.length + ' looks') + '</h1></div><nav></nav></header><main></main>';
const {renderer,scene,camera,bust}=portraitRig();
if(ACCESSORIES){
  camera.zoom=.873;
  camera.updateProjectionMatrix();
}
const hairs=ACCESSORIES ? Object.keys(fits).map((name,i)=>[String(i+1),makeLook(name)]) : Object.entries(catalog).map(([id,name])=>[id,makeHair(name)]);
function portrait(hair,angle){
  bust.rotation.y=ACCESSORIES && angle===.33 ? (hair.name==='Scrunchie'?2.13:.54) : angle;
  bust.position.x=angle===.33 && hair.name!=='Scrunchie' ? -.115 : 0;
  bust.add(hair);
  renderer.render(scene,camera);
  bust.remove(hair);
  return renderer.domElement.toDataURL();
}
function show(angle){
  const main=document.querySelector('main');
  main.innerHTML=hairs.map(([id,hair])=>
    `<article><img alt="${hair.name}" src="${portrait(hair,angle)}">${angle===.33?'<img alt="Rear view" src="'+portrait(hair,2.48)+'">':''}<b>${id.padStart(2,'0')}</b>${hair.name}${ACCESSORIES?'<select aria-label="Hairstyle for '+hair.name+'">'+fits[hair.name].map(n=>'<option value="'+n+'" '+(hair.userData.fit===n?'selected':'')+'>'+catalog[n]+'</option>').join('')+'</select>':''}</article>`).join('');
  main.querySelectorAll('select').forEach((select,i)=>{
    select.onchange=()=>{
      const old=hairs[i][1], fit=Number(select.value);
      const next=makeLook(old.name,fit);
      next.userData.fit=fit;
      hairs[i][1]=next;
      old.traverse(m=>{if(m.isMesh){m.geometry.dispose();m.material.dispose();}});
      const images=select.closest('article').querySelectorAll('img');
      images[0].src=portrait(next,angle);
      if(images[1]) images[1].src=portrait(next,2.48);
    };
  });
}
for(const [label,angle] of Object.entries({Compare:.33,Front:0,'¾ view':.81,Profile:1.57,Back:Math.PI})){
  const button=document.createElement('button');
  button.textContent=label;
  button.onclick=()=>{
    document.querySelector('.active')?.classList.remove('active');
    button.className='active';
    show(angle);
  };
  document.querySelector('nav').append(button);
}
document.querySelector('button').click();

