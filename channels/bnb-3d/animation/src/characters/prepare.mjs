import {existsSync,mkdirSync,readFileSync,readdirSync,writeFileSync} from 'node:fs';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {catalog} from './hair/catalog.js';
import {fits} from './hair/accessories.js';

// Alternate silhouettes when several looks have equal history. Mature cuts are opt-in.
const standard=[7,13,3,17,5,11,15,8,12,4,21,2,14,19,1,16,10,20];
const everyday=['Hair clips','Headband','Ribbon','Scrunchie'];
const slug=/^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const read=path=>JSON.parse(readFileSync(path,'utf8').replace(/^\uFEFF/,''));

function validateLook({hair,accessory}){
  if(!Number.isInteger(hair)||!Object.hasOwn(catalog,hair)||
    (accessory!==null && (!Object.hasOwn(fits,accessory)||!fits[accessory].includes(hair))))
    throw new Error('Invalid hair or incompatible accessory: '+hair+' / '+accessory);
}

export function selectCast(episode,cast,history){
  if(!Array.isArray(cast)||!cast.length) throw new Error('Supply a cast array with the lead first');
  const previous=history.flatMap(sheet=>sheet.cast);
  const leads=history.map(sheet=>sheet.cast[0]);
  const ids=new Set(), recurring=new Set();
  const result=cast.map(person=>{
    const {id,identity,hair,accessory,styles=standard,accessories=everyday}=person;
    const fail=msg=>{throw new Error(episode+' / '+id+': '+msg);};
    if(!slug.test(id)||typeof id!=='string'||ids.has(id)) fail('Invalid or duplicate id');
    ids.add(id);
    if(Object.keys(person).some(k=>!['id','identity','hair','accessory','styles','accessories'].includes(k))) fail('Unknown cast field');
    if(identity!==undefined){
      if(typeof identity!=='string'||!slug.test(identity)||recurring.has(identity)) fail('Invalid or duplicate identity');
      recurring.add(identity);
    }
    if(!Array.isArray(styles)||!styles.length||styles.some(n=>!Number.isInteger(n)||!Object.hasOwn(catalog,n))) fail('Invalid styles');
    if(!Array.isArray(accessories)||accessories.some(a=>!Object.hasOwn(fits,a))) fail('Invalid accessories');
    if(accessory!==undefined && accessory!==null && !Object.hasOwn(fits,accessory)) fail('Unknown accessory');
    const known=identity && previous.findLast(p=>p.identity===identity);
    const fixed=hair??known?.hair;
    if(hair!==undefined && (!Number.isInteger(hair)||!Object.hasOwn(catalog,hair))) fail('Invalid hair');
    const required=accessory!==undefined ? accessory : known && fixed===known.hair ? known.accessory : undefined;
    const choices=(fixed===undefined?styles:[fixed]).filter(n=>!required||fits[required].includes(n));
    if(!choices.length) fail('No compatible hairstyle for '+required);
    return {id,identity,choices,required,accessories};
  });
  // Reserve explicit and returning looks before choosing new ones.
  const used=new Set(result.filter(p=>p.choices.length===1).map(p=>p.choices[0]));
  const worn=new Set(result.map(p=>p.required).filter(Boolean));
  const recent=leads.slice(-5);
  const output=result.map(({id,identity,choices,required,accessories},index)=>{
    const pool=choices.filter(n=>!used.has(n));
    const options=pool.length?pool:choices;
    const last=n=>(index===0?leads:previous).findLastIndex(p=>p.hair===n);
    const rank=n=>index===0 && recent.some(p=>p.hair===n)?1:0;
    const ordered=options.sort((a,b)=>rank(a)-rank(b)||last(a)-last(b)||
      previous.findLastIndex(p=>p.hair===a)-previous.findLastIndex(p=>p.hair===b));
    // Preserve a distinct choice for later characters with narrower options.
    function canFitRest(candidate){
      const assignments=new Map();
      function assign(actor,visited){
        for(const n of actor.choices){
          if(n===candidate||used.has(n)||visited.has(n)) continue;
          visited.add(n);
          if(!assignments.has(n)||assign(assignments.get(n),visited)){
            assignments.set(n,actor);
            return true;
          }
        }
        return false;
      }
      return result.slice(index+1).every(actor=>actor.choices.length===1||assign(actor,new Set()));
    }
    const hair=ordered.find(canFitRest)??ordered[0];
    used.add(hair);
    const available=accessories.filter(a=>fits[a].includes(hair)&&!worn.has(a));
    const lastWorn=a=>previous.findLastIndex(p=>p.accessory===a);
    const pick=available.sort((a,b)=>lastWorn(a)-lastWorn(b))
      .find(a=>!history.at(-1)?.cast.some(p=>p.accessory===a));
    const accessory=required===undefined ? pick??null : required;
    if(accessory) worn.add(accessory);
    const look={id,identity,hair,style:catalog[hair],accessory};
    validateLook(look);
    return look;
  });
  return {episode,cast:output};
}

export function prepare(videos,productions){
  const history=[], previews=[];
  const legacy=['bakery','spaghetti','nanay','tito-boy'];
  const episodes=readdirSync(videos).filter(name=>{
    if(legacy.includes(name)) return false;
    const hasCast=existsSync(join(videos,name,'cast.json'));
    if(!hasCast && ['Episode.jsx','Episode.tsx','appearance.json'].some(file=>existsSync(join(videos,name,file))))
      throw new Error(name+': add cast.json before opening Remotion');
    return hasCast;
  })
    .sort((a,b)=>a.localeCompare(b,'en',{numeric:true}));
  for(const episode of episodes){
    if(!/^\d+-/.test(episode)||!slug.test(episode)) throw new Error('Use numbered episode folders: '+episode);
    const folder=join(videos,episode);
    const input=read(join(folder,'cast.json'));
    const path=join(folder,'appearance.json');
    const copy=join(productions,episode,'appearance.json');
    const saved=existsSync(path)?read(path):existsSync(copy)?read(copy):null;
    const rotation=episode.endsWith('-preview') ? previews : history;
    const sheet=saved??{...selectCast(episode,input,rotation),input};
    if(sheet.episode!==episode||JSON.stringify(sheet.input)!==JSON.stringify(input)||
       sheet.cast.length!==input.length||sheet.cast.some((p,i)=>p.id!==input[i].id||p.identity!==input[i].identity||catalog[p.hair]!==p.style))
      throw new Error(episode+': cast changed. Review the saved appearance before replacing it.');
    sheet.cast.forEach(validateLook);
    const json=JSON.stringify(sheet,null,2)+'\n';
    if(existsSync(copy)&&JSON.stringify(read(copy))!==JSON.stringify(sheet)) throw new Error('Conflicting appearance: '+copy);
    if(!existsSync(path)) writeFileSync(path,json,{flag:'wx'});
    if(!existsSync(copy)){
      mkdirSync(join(productions,episode),{recursive:true});
      writeFileSync(copy,json,{flag:'wx'});
    }
    rotation.push(sheet);
    if(rotation===previews) console.log('Preview only',episode,sheet.cast);
  }
  return history;
}

const here=fileURLToPath(import.meta.url);
if(process.argv[1] && resolve(process.argv[1])===here){
  const sheets=prepare(fileURLToPath(new URL('../videos/',import.meta.url)),fileURLToPath(new URL('../../../../../productions/bnb-3d/',import.meta.url)));
  for(const sheet of sheets) console.log(sheet.episode,sheet.cast.map(p=>[p.id,p.style,p.accessory].filter(Boolean).join(' / ')).join(', '));
}
