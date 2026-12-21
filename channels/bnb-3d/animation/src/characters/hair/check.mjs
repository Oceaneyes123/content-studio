import {fits,makeLook} from './accessories.js';
import assert from 'node:assert/strict';
import {styles,makeHair} from './catalog.js';
import {Box3} from 'three';

assert.equal(new Set(styles).size,21);
assert.throws(()=>makeHair('missing'), /Unknown hairstyle/);
for(const name of styles){
  const hair=makeHair(name);
  const surface=hair.getObjectByName('Silhouette');
  assert.ok(surface,name);
  const points=surface.geometry.attributes.position;
  for(let i=0;i<points.count;i++){
    const x=points.getX(i), y=points.getY(i), z=points.getZ(i);
    assert.ok(Number.isFinite(x+y+z),name);
    if(['Layered bob','Chin-length bob','Straight flowing','Loose waves'].includes(name)
        && Math.abs(z)<.09 && Math.abs(y+.043)<.13){
      const ear=((Math.abs(x)-.533)/.092)**2+((y+.043)/.128)**2+(z/.086)**2;
      assert.ok(ear>1,name+' intersects the ear');
    }
  }
  const bounds=new Box3().setFromObject(hair);
  assert.ok(!bounds.isEmpty(),name);
  assert.ok([...bounds.min,...bounds.max].every(Number.isFinite),name);
}

assert.equal(Object.keys(fits).length,12);
assert.throws(()=>makeLook('Baseball cap',21),/Unsupported pairing/);
for(const [name,ids] of Object.entries(fits)){
  for(const id of ids){
    const accessory=makeLook(name,id).getObjectByName('Accessory');
    const bounds=new Box3().setFromObject(accessory);
    assert.ok(!bounds.isEmpty() && [...bounds.min,...bounds.max].every(Number.isFinite),name);
  }
}
