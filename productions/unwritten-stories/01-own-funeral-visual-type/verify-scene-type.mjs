import assert from 'node:assert/strict';
import {facetLettering} from './scene-type.js';
const labels=[
'DANIEL','IN LOVING MEMORY','GARAGE STAFF','FOUR YEARS TOGETHER','DEATH CERTIFICATE','Official record','AARON','Remembrances','Always there.','Fixed our cars.','Never turned us away.','We’ll miss you.','A kind friend.','The best jokes.','Always helped at','the garage.','Thank you, Daniel.','With sympathy,','Old friends,','Our prayers are','with the family.','MEMORIAL','SERVICE','ME     DAD    UNCLE','LUCY • SEVEN','Profile picture','AGE TWELVE','DANIEL & AARON','FUNERAL HOME'
];
const ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},fillText(){throw Error('Unexpected non-geometric fallback');}};
for(const text of labels){for(const style of ['print','hand','plaque','headline','screen']){
 const r=facetLettering(ctx,text,250,100,{style,align:'center',maxWidth:250});
 assert.equal(r.unsupported.length,0,text);assert(r.width<=250+1e-8,text);assert(r.width>0,text);
}}
console.log('PASS '+labels.length+' exact labels × five geometric lettering styles; no fallback, width bound met.');
