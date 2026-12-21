import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtempSync,mkdirSync,readFileSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Group} from 'three';
import {selectCast,prepare} from './prepare.mjs';
import {applyAppearance} from './appearance.js';

test('five-lead window, cast variety, compatible optional accessories and stable reruns',()=>{
  const history=[];
  for(let i=1;i<=40;i++){
    const input=[{id:'lead'},{id:'friend'},{id:'neighbor'}];
    const sheet=selectCast(String(i),input,history);
    assert.deepEqual(sheet,selectCast(String(i),input,history));
    assert.ok(!history.slice(-5).some(p=>p.cast[0].hair===sheet.cast[0].hair));
    assert.equal(new Set(sheet.cast.map(p=>p.hair)).size,3);
    for(const person of sheet.cast){
      if(person.accessory) assert.ok(!history.at(-1)?.cast.some(p=>p.accessory===person.accessory));
    }
    history.push(sheet);
  }
  assert.ok(history.some(p=>p.cast[0].accessory));
});

test('returning cast, restricted fits, manual overrides and actual Three.js attachment',()=>{
  const first=selectCast('04',[{id:'chef',identity:'mar',accessory:"Chef's hat"}],[]);
  const sheet=selectCast('05',[{id:'kid',styles:[1,2,3]},{id:'dad',identity:'mar'},{id:'student',hair:17,accessory:null}],[first]);
  assert.equal(sheet.cast[1].hair,first.cast[0].hair);
  assert.equal(sheet.cast[1].accessory,"Chef's hat");
  assert.notEqual(sheet.cast[0].hair,sheet.cast[1].hair);
  const head=new Group();
  assert.ok(applyAppearance(head,sheet,'dad').getObjectByName('Accessory'));
  assert.equal(head.children.length,1);
  assert.equal(applyAppearance(new Group(),sheet,'student').name,'Twin braids');
  assert.throws(()=>applyAppearance(head,sheet,'unknown'));
  assert.throws(()=>selectCast('06',[{id:'kid',hair:17,accessory:'Beanie'}],[]));
  assert.throws(()=>selectCast('06',[{id:'kid',hair:9}],[]));
  assert.throws(()=>selectCast('06',[{id:'kid'},{id:'kid'}],[]));
});

test('assign distinct styles when constrained cast requires planning ahead',()=>{
  const sheet=selectCast('04',[{id:'a',styles:[1,2,3]},{id:'b',styles:[1,2]},{id:'c',styles:[1,2]}],[]);
  assert.equal(sheet.cast[0].hair,3);
});

test('numbered episodes persist to renderer and production, refuse stale input',t=>{
  const dir=mkdtempSync(join(tmpdir(),'bnb-cast-'));
  t.after(()=>rmSync(dir,{recursive:true,force:true}));
  const videos=join(dir,'videos'), productions=join(dir,'productions');
  for(const name of ['10-next','9-first']){
    mkdirSync(join(videos,name),{recursive:true});
    writeFileSync(join(videos,name,'cast.json'),'[{"id":"lead"}]');
  }
  const history=prepare(videos,productions);
  assert.deepEqual(history.map(s=>s.episode),['9-first','10-next']);
  assert.notEqual(history[0].cast[0].hair,history[1].cast[0].hair);
  assert.deepEqual(prepare(videos,productions),JSON.parse(JSON.stringify(history)));
  const snapshot=readFileSync(join(videos,'9-first','appearance.json'),'utf8');
  assert.equal(snapshot,readFileSync(join(productions,'9-first','appearance.json'),'utf8'));
  writeFileSync(join(videos,'9-first','cast.json'),'[{"id":"other"}]');
  assert.throws(()=>prepare(videos,productions),/cast changed/);
  assert.equal(snapshot,readFileSync(join(videos,'9-first','appearance.json'),'utf8'));
});

test('all cuts seek consistently and settle after a turn',async()=>{
  const {catalog}=await import('./hair/catalog.js');
  const pose=t=>({yaw:Math.min(1,t*2),pitch:Math.min(.25,t)});
  for(const key of Object.keys(catalog)){
    const hair=Number(key);
    const model=applyAppearance(new Group(),{cast:[{id:'lead',hair,accessory:null}]},'lead');
    function sample(t){
      model.updateMotion(t,pose);
      return model.children.flatMap(m=>m.morphTargetInfluences??[]);
    }
    const turn=sample(.31);
    assert.ok(turn.every(Number.isFinite));
    assert.equal(turn.some(n=>Math.abs(n)>.001),![1,22,23].includes(hair),catalog[key]);
    assert.ok(sample(2).every(n=>n===0));
    assert.deepEqual(sample(.31),turn);
    assert.ok(sample(0).every(n=>n===0));
  }
});

test('Unang Pandesal selects both looks, saves them and stays outside rotation',t=>{
  const root=mkdtempSync(join(tmpdir(),'bnb-preview-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const videos=join(root,'videos'), productions=join(root,'productions');
  const preview='00-unang-pandesal-preview';
  const source=new URL('../videos/'+preview+'/',import.meta.url);
  const input=readFileSync(new URL('cast.json',source),'utf8');
  for(const name of [preview,'01-first']){
    mkdirSync(join(videos,name),{recursive:true});
    writeFileSync(join(videos,name,'cast.json'),input);
  }
  const first=prepare(videos,productions);
  assert.deepEqual(first.map(s=>s.episode),['01-first']);
  const expected=JSON.parse(readFileSync(new URL('appearance.json',source),'utf8'));
  assert.deepEqual(JSON.parse(readFileSync(join(productions,preview,'appearance.json'),'utf8')),expected);
  assert.deepEqual(JSON.parse(JSON.stringify(first[0].cast)),expected.cast);
  assert.ok(expected.cast.every(actor=>actor.accessory));
  const next=selectCast('02-next',expected.input,first);
  assert.notEqual(next.cast[0].hair,expected.cast[0].hair);
  assert.ok(next.cast.every(actor=>!expected.cast.some(old=>old.accessory===actor.accessory)));
});

test('Saranggola rotates from Unang Pandesal without changing production choices',t=>{
  const root=mkdtempSync(join(tmpdir(),'bnb-rotation-'));
  t.after(()=>rmSync(root,{recursive:true,force:true}));
  const videos=join(root,'videos'), productions=join(root,'productions');
  const first='00-unang-pandesal-preview',second='01-saranggola-preview';
  const source=(name,file)=>readFileSync(new URL('../videos/'+name+'/'+file,import.meta.url),'utf8');
  for(const name of [first,second,'02-production']){
    mkdirSync(join(videos,name),{recursive:true});
    writeFileSync(join(videos,name,'cast.json'),source(name===first?first:second,'cast.json'));
  }
  const [control]=prepare(videos,productions);
  const looks=sheet=>sheet.cast.map(p=>[p.hair,p.accessory]);
  const saved=JSON.parse(readFileSync(join(videos,second,'appearance.json'),'utf8'));
  assert.deepEqual(looks(control),[[15,'Scrunchie'],[2,null]]);
  assert.deepEqual(looks(saved),[[17,'Ribbon'],[3,'Baseball cap']]);
  assert.deepEqual(saved,JSON.parse(source(second,'appearance.json')));
  // Keep the hairstyle compatible to isolate accessory rotation from fit filtering.
  const lowPony=[{id:'maya',styles:[16],accessories:['Scrunchie','Straw hat']}];
  const earlier=JSON.parse(source(first,'appearance.json'));
  assert.equal(selectCast(second,lowPony,[]).cast[0].accessory,'Scrunchie');
  assert.equal(selectCast(second,lowPony,[earlier]).cast[0].accessory,'Straw hat');
  assert.deepEqual(looks(prepare(videos,productions)[0]),looks(control));
});
