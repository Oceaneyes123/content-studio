import {bindMotion} from './hair/motion.js';
import {catalog,makeHair} from './hair/catalog.js';
import {fits,makeLook} from './hair/accessories.js';

export function applyAppearance(head,sheet,id){
  const actor=sheet.cast.find(person=>person.id===id);
  if(!actor) throw new Error('Missing cast member: '+id);
  const {hair,accessory}=actor;
  const model=accessory===null ? makeHair(catalog[hair]) : makeLook(accessory,hair);
  model.updateMotion=bindMotion(model,hair,accessory);
  head.add(model);
  return model;
}
