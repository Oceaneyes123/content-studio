import {bindPetMotion} from './pets/motion.js';
import {breeds, makePet} from './pets/catalog.js';
import {makeLook} from './pets/accessories.js';

export function applyPetAppearance(parent, sheet, id) {
  const actor = sheet.cast.find(pet => pet.id === id);
  if (!actor) throw new Error('Missing cast member: ' + id);
  const {breed, accessory} = actor;
  const model = accessory === null ? makePet(breed) : makeLook(accessory, breed);
  model.updateMotion = bindPetMotion(model, breed, breeds[breed].species);
  parent.add(model);
  return model;
}
