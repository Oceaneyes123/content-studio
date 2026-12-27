/**
 * Pure, seek-safe posing and emotional expression driver for Pawverse 3D pets.
 * Every transform is computed from initial rest transforms + current inputs,
 * never accumulating deltas across frames.
 */

const EMOTIONS = {
  neutral: {browTilt: 0, browY: 0, lidClose: 0, earLift: 0, tailPitch: 0, tongue: false, defaultWag: 0.25},
  curious: {browTilt: -0.18, browY: 0.015, lidClose: 0, earLift: 0.22, tailPitch: 0.15, tongue: false, defaultWag: 0.45, headRoll: 0.22},
  sad: {browTilt: 0.34, browY: 0.012, lidClose: 0.32, earLift: -0.35, tailPitch: -0.42, tongue: false, defaultWag: 0.08},
  hopeful: {browTilt: 0.18, browY: 0.022, lidClose: 0, earLift: 0.16, tailPitch: 0.12, tongue: false, defaultWag: 0.65},
  happy: {browTilt: -0.12, browY: 0.02, lidClose: 0.08, earLift: 0.18, tailPitch: 0.28, tongue: true, defaultWag: 1.0},
  guilty: {browTilt: 0.30, browY: 0.008, lidClose: 0.22, earLift: -0.30, tailPitch: -0.28, tongue: false, defaultWag: 0.18},
  sleepy: {browTilt: 0.08, browY: -0.01, lidClose: 0.68, earLift: -0.18, tailPitch: -0.20, tongue: false, defaultWag: 0.04},
};

function cacheRest(pet) {
  if (pet.userData.rest) return pet.userData.rest;
  const grab = name => {
    const obj = pet.getObjectByName(name);
    return obj ? {obj, pos: obj.position.clone(), rot: obj.rotation.clone()} : null;
  };
  const rest = {
    body: grab('Body'),
    head: grab('Head'),
    browL: grab('BrowLeft'),
    browR: grab('BrowRight'),
    lidL: grab('EyelidLeft'),
    lidR: grab('EyelidRight'),
    earL: grab('EarLeft'),
    earR: grab('EarRight'),
    tail: grab('Tail'),
    legFL: grab('LegFL'),
    legFR: grab('LegFR'),
    legBL: grab('LegBL'),
    legBR: grab('LegBR'),
    tongue: grab('Tongue'),
  };
  pet.userData.rest = rest;
  return rest;
}

export function applyDogPose(pet, state = {}, seconds = 0) {
  const r = cacheRest(pet);
  const t = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
  const pose = state.pose ?? 'stand';
  const emotion = EMOTIONS[state.emotion] ?? EMOTIONS.neutral;
  const headState = state.head ?? {};
  const blink = Math.max(0, Math.min(1, state.blink ?? 0));
  const wag = Number.isFinite(state.wag) ? state.wag : emotion.defaultWag;

  // Reset base transforms cleanly
  for (const key of ['body', 'legFL', 'legFR', 'legBL', 'legBR']) {
    if (r[key]) {
      r[key].obj.position.copy(r[key].pos);
      r[key].obj.rotation.copy(r[key].rot);
    }
  }

  // Body & limb poses
  if (r.body) {
    const breath = Math.sin(t * 2.2) * 0.008;
    r.body.obj.position.y = r.body.pos.y + breath;
    if (pose === 'sit') {
      r.body.obj.rotation.x = -0.36;
      r.body.obj.position.y = r.body.pos.y - 0.05;
      if (r.legBL) r.legBL.obj.rotation.x = -1.15;
      if (r.legBR) r.legBR.obj.rotation.x = -1.15;
      if (r.legFL) r.legFL.obj.rotation.x = 0.28;
      if (r.legFR) r.legFR.obj.rotation.x = 0.28;
    } else if (pose === 'lie') {
      r.body.obj.position.y = r.body.pos.y - 0.16;
      if (r.legFL) r.legFL.obj.rotation.x = -1.25;
      if (r.legFR) r.legFR.obj.rotation.x = -1.25;
      if (r.legBL) r.legBL.obj.rotation.x = 1.25;
      if (r.legBR) r.legBR.obj.rotation.x = 1.25;
    } else if (pose === 'play-bow') {
      r.body.obj.rotation.x = 0.34;
      r.body.obj.position.y = r.body.pos.y - 0.04;
      if (r.legFL) r.legFL.obj.rotation.x = -1.05;
      if (r.legFR) r.legFR.obj.rotation.x = -1.05;
    } else if (pose === 'paw-lift') {
      r.body.obj.rotation.x = -0.18;
      if (r.legFR) r.legFR.obj.rotation.x = -0.95;
    }
  }

  // Head rotation (counter-pitch slightly when sitting/bowing so eyes stay level)
  if (r.head) {
    const bodyPitchComp = r.body ? -r.body.obj.rotation.x * 0.65 : 0;
    const yaw = headState.yaw ?? 0;
    const pitch = (headState.pitch ?? 0) + bodyPitchComp;
    const roll = headState.roll ?? emotion.headRoll ?? 0;
    r.head.obj.rotation.set(pitch, yaw, roll, 'YXZ');
  }

  // Brows
  if (r.browL && r.browR) {
    r.browL.obj.position.y = r.browL.pos.y + emotion.browY;
    r.browR.obj.position.y = r.browR.pos.y + emotion.browY;
    r.browL.obj.rotation.z = r.browL.rot.z - emotion.browTilt;
    r.browR.obj.rotation.z = r.browR.rot.z + emotion.browTilt;
  }

  // Eyelids (emotion droop + blink)
  const lidAmt = Math.min(1, Math.max(emotion.lidClose, blink));
  const lidAngle = -0.95 + lidAmt * 1.05;
  if (r.lidL) r.lidL.obj.rotation.x = lidAngle;
  if (r.lidR) r.lidR.obj.rotation.x = lidAngle;

  // Tongue
  if (r.tongue) {
    r.tongue.obj.visible = Boolean(state.tongue ?? emotion.tongue);
    if (r.tongue.obj.visible) {
      r.tongue.obj.position.y = r.tongue.pos.y - Math.abs(Math.sin(t * 6.5)) * 0.012;
    }
  }

  // Ears
  if (r.earL) {
    r.earL.obj.rotation.set(r.earL.rot.x + emotion.earLift * 0.4, r.earL.rot.y, r.earL.rot.z - emotion.earLift * 0.5);
  }
  if (r.earR) {
    r.earR.obj.rotation.set(r.earR.rot.x + emotion.earLift * 0.4, r.earR.rot.y, r.earR.rot.z + emotion.earLift * 0.5);
  }

  // Tail
  if (r.tail) {
    const breedId = pet.userData.breedId ?? 1;
    const freq = pet.userData.species === 'cat' ? 2.4 : 7.5;
    const sway = wag === 0 ? 0 : Math.sin(t * freq + breedId * 0.7) * 0.40 * wag;
    r.tail.obj.rotation.set(r.tail.rot.x + emotion.tailPitch, r.tail.rot.y + sway, r.tail.rot.z + sway * 0.35);
  }
}

export const applyPetPose = applyDogPose;
export const emotionList = Object.keys(EMOTIONS);
export const poseList = ['stand', 'sit', 'lie', 'play-bow', 'paw-lift'];
