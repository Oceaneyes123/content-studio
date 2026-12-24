// Scene-embedded lettering only. Each glyph is built with straight segments and
// bevel joins, so printed evidence and signage belong to the faceted world.
// Canvas overlays/captions do not call this module. Units: baseline 7; descenders 9.
const G={
 A:'0,7 2.5,0 5,7|1,4.3 4,4.3',B:'0,7 0,0 3.5,0 5,1.2 5,2.5 3.7,3.4 0,3.4|3.7,3.4 5,4.4 5,5.9 3.8,7 0,7',
 C:'5,0.7 3.8,0 1.3,0 0,1.3 0,5.7 1.3,7 3.8,7 5,6.3',D:'0,7 0,0 3.2,0 5,1.8 5,5.2 3.2,7 0,7',
 E:'5,0 0,0 0,7 5,7|0,3.4 4.2,3.4',F:'5,0 0,0 0,7|0,3.3 4.1,3.3',
 G:'5,0.7 3.8,0 1.3,0 0,1.4 0,5.6 1.4,7 5,7 5,3.7 3,3.7',H:'0,0 0,7|5,0 5,7|0,3.4 5,3.4',
 I:'0,0 3,0|1.5,0 1.5,7|0,7 3,7',J:'1,0 5,0 5,5.7 3.7,7 1.2,7 0,5.8',
 K:'0,0 0,7|5,0 0,3.8 5,7',L:'0,0 0,7 5,7',M:'0,7 0,0 3,3.6 6,0 6,7',
 N:'0,7 0,0 5,7 5,0',O:'1.2,0 3.8,0 5,1.3 5,5.7 3.8,7 1.2,7 0,5.7 0,1.3 1.2,0',
 P:'0,7 0,0 3.8,0 5,1.2 5,2.5 3.8,3.7 0,3.7',Q:'1.2,0 3.8,0 5,1.3 5,5.7 3.8,7 1.2,7 0,5.7 0,1.3 1.2,0|3.1,5 5.4,7.5',
 R:'0,7 0,0 3.8,0 5,1.2 5,2.5 3.8,3.7 0,3.7|2.7,3.7 5,7',S:'5,0.8 3.8,0 1.2,0 0,1.2 0,2.4 1.4,3.5 3.6,3.5 5,4.6 5,5.8 3.8,7 1.2,7 0,6.2',
 T:'0,0 5.6,0|2.8,0 2.8,7',U:'0,0 0,5.7 1.3,7 3.8,7 5,5.7 5,0',
 V:'0,0 2.5,7 5,0',W:'0,0 1.5,7 3.4,3 5.4,7 7,0',X:'0,0 5,7|5,0 0,7',
 Y:'0,0 2.5,3.5 5,0|2.5,3.5 2.5,7',Z:'0,0 5,0 0,7 5,7',
 a:'4.3,7 4.3,2.6 1.3,2.6 0,3.9 0,5.8 1.2,7 2.9,7 4.3,5.8',b:'0,0 0,7 2.8,7 4.1,5.8 4.1,3.8 2.8,2.6 1.3,2.6 0,3.8',
 c:'4.3,3.3 3.3,2.6 1.2,2.6 0,3.8 0,5.8 1.2,7 3.4,7 4.3,6.2',d:'4.3,0 4.3,7 1.3,7 0,5.8 0,3.8 1.3,2.6 3.1,2.6 4.3,3.8',
 e:'0,4.9 4.3,4.9 4.3,3.6 3.3,2.6 1.2,2.6 0,3.8 0,5.8 1.2,7 3.2,7 4.3,6.3',
 f:'1.6,7 1.6,1.2 2.8,0 4.1,0|0,2.8 3.7,2.8',
 g:'4.3,2.6 1.3,2.6 0,3.8 0,5.8 1.3,7 4.3,7|4.3,2.6 4.3,8 3.1,9 1.1,9 0.2,8.4',
 h:'0,0 0,7|0,3.8 1.2,2.6 2.9,2.6 4.1,3.8 4.1,7',i:'0.5,2.6 0.5,7|0.15,1 0.85,1',
 j:'1.7,2.6 1.7,8 0.8,9 0,9|1.35,1 2.05,1',k:'0,0 0,7|4,2.6 0,4.9 4,7',
 l:'0,0 0,6 0.9,7',m:'0,7 0,2.6|0,3.8 1,2.6 2.4,2.6 3.4,3.8 3.4,7|3.4,3.8 4.4,2.6 5.8,2.6 6.8,3.8 6.8,7',
 n:'0,7 0,2.6|0,3.9 1.3,2.6 2.9,2.6 4.1,3.8 4.1,7',o:'1.2,2.6 3.1,2.6 4.3,3.8 4.3,5.8 3.1,7 1.2,7 0,5.8 0,3.8 1.2,2.6',
 p:'0,9 0,2.6 2.9,2.6 4.2,3.8 4.2,5.8 2.9,7 0,7',q:'4.3,9 4.3,2.6 1.3,2.6 0,3.8 0,5.8 1.3,7 4.3,7',
 r:'0,7 0,2.6|0,4 1.3,2.6 3.1,2.6',s:'4,3.2 3.1,2.6 1,2.6 0,3.6 0,4.2 4,5.5 4,6 3,7 0,7',
 t:'1.3,0.9 1.3,5.8 2.5,7 3.8,7|0,2.6 3.8,2.6',u:'0,2.6 0,5.8 1.2,7 2.9,7 4.1,5.8|4.1,2.6 4.1,7',
 v:'0,2.6 2.1,7 4.2,2.6',w:'0,2.6 1.2,7 3,3.9 4.8,7 6,2.6',x:'0,2.6 4.2,7|4.2,2.6 0,7',
 y:'0,2.6 2.1,6.9|4.2,2.6 2.1,6.9 1,9 0,9',z:'0,2.6 4.2,2.6 0,7 4.2,7',
 '0':'1.2,0 3.8,0 5,1.3 5,5.7 3.8,7 1.2,7 0,5.7 0,1.3 1.2,0','1':'0,1.6 2,0 2,7|0,7 4,7',
 '2':'0,1.1 1.1,0 3.8,0 5,1.2 5,2.5 0,6 0,7 5,7','3':'0,0.7 1.2,0 3.8,0 5,1.1 5,2.4 3.5,3.4 1.5,3.4|3.5,3.4 5,4.6 5,5.8 3.8,7 1.2,7 0,6.3',
 '4':'4,0 0,4.5 5.2,4.5|4,0 4,7','5':'5,0 0,0 0,3.4 3.8,3.4 5,4.6 5,5.8 3.8,7 1.2,7 0,6.2',
 '6':'5,0.7 3.8,0 1.2,0 0,1.3 0,5.7 1.2,7 3.8,7 5,5.8 5,4.5 3.8,3.3 1.2,3.3 0,4.5','7':'0,0 5,0 1.5,7',
 '8':'1.2,0 3.8,0 5,1.1 5,2.5 3.8,3.4 1.2,3.4 0,2.5 0,1.1 1.2,0|1.2,3.4 0,4.5 0,5.8 1.2,7 3.8,7 5,5.8 5,4.5 3.8,3.4',
 '9':'5,2.5 3.8,3.7 1.2,3.7 0,2.5 0,1.2 1.2,0 3.8,0 5,1.2 5,5.8 3.8,7 1.2,7 0,6.2',
 '.':'0,6.8 0.45,6.8',',':'0.5,6.7 0,8','!':'0.5,0 0.5,4.8|0.4,6.8 0.6,6.8',
 ':':'0.5,2.6 0.8,2.6|0.5,6.7 0.8,6.7',';':'0.5,2.6 0.8,2.6|0.8,6.7 0.3,8',
 "'":'0.7,0 0.2,1.8','’':'0.7,0 0.2,1.8','-':'0,3.8 3.3,3.8','–':'0,3.8 5,3.8',
 '&':'5.5,7 0,2.1 0,1.3 1.2,0 2.8,0 4,1.2 4,2.3 0,4.7 0,5.8 1.2,7 3.3,7 5,4.3 5.7,3.8',
 '·':'0.5,3.5 0.9,3.5','—':'0,3.8 7,3.8','_':'0,7 5,7', '•':'0.5,3.5 1.7,3.5','/':'0,7 4.3,0','(':'1.5,0 0,2 0,5 1.5,7',')':'0,0 1.5,2 1.5,5 0,7',
 '?':'0,1.2 1.2,0 3.4,0 4.6,1.2 4.6,2.4 2.3,4 2.3,4.9|2.2,6.8 2.4,6.8',
};
const glyphs={};for(const [ch,shape] of Object.entries(G)){let paths=shape.split('|').map(p=>p.split(' ').map(q=>q.split(',').map(Number)));glyphs[ch]={paths,width:Math.max(...paths.flat().map(p=>p[0]))};}
export function facetLettering(ctx,text,x,baseline,{height=30,maxWidth=Infinity,align='center',color='#3d342b',style='print',tracking=undefined}={}){
  if(!text)return {width:0,unsupported:[]};
  const isHand=style==='hand',isPlaque=style==='plaque',isScreen=style==='screen',isHeadline=style==='headline';
  const gap=tracking??(isHand?1.1:isHeadline?1.75:isPlaque?1.65:1.4),weight=isPlaque?1.12:isHeadline?1.18:isScreen?.84:isHand?.82:.90;
  const chars=Array.from(text);const unknown=chars.filter(ch=>ch!==' '&&!glyphs[ch]);
  // No lossy substitution for unknown letters: warn and retain literal glyph.
  const units=chars.reduce((n,ch,i)=>n+(ch===' '?2.8:(glyphs[ch]?.width??5))+(i<chars.length-1?gap:0),0)+weight;
  const sy=height/7,sx=Math.min(sy,maxWidth/units),width=units*sx;
  let cursor=x-(align==='center'?width/2:align==='right'?width:0)+weight*sx/2;
  ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.lineWidth=weight*Math.min(sx,sy);ctx.lineJoin='bevel';ctx.lineCap='square';
  if(isPlaque){ctx.shadowColor='#1b1a19';ctx.shadowOffsetX=1.2;ctx.shadowOffsetY=1.4;}
  chars.forEach((ch,i)=>{
    if(ch===' '){cursor+=(2.8+gap)*sx;return;}
    const glyph=glyphs[ch];if(!glyph){ctx.font=height+'px sans-serif';ctx.fillText(ch,cursor,baseline);cursor+=(5+gap)*sx;return;}
    const shift=isHand?Math.sin(i*2.35)*.15:0,skew=isHand?.09:0;
    for(const p of glyph.paths){ctx.beginPath();p.forEach(([px,py],j)=>{const a=cursor+(px+(7-py)*skew)*sx,b=baseline+(py-7+shift)*sy;j?ctx.lineTo(a,b):ctx.moveTo(a,b);});ctx.stroke();}
    cursor+=(glyph.width+gap)*sx;
  });
  ctx.restore();return {width,unsupported:unknown};
}
// Broad translucent triangles suggest paper/paint facets, without noise obscuring type.
export function materialFacets(ctx,w,h,style='paper'){
  const ink=style==='screen'?'rgba(129,153,165,.065)':style==='plaque'?'rgba(237,211,169,.10)':'rgba(140,107,65,.05)';
  ctx.save();ctx.fillStyle=ink;ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(w*.44,0);ctx.lineTo(0,h*.76);ctx.fill();ctx.beginPath();ctx.moveTo(w,h*.24);ctx.lineTo(w,h);ctx.lineTo(w*.57,h);ctx.fill();ctx.restore();
}
