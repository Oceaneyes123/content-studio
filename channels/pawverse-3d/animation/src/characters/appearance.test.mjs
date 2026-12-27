import assert from 'node:assert/strict';
import test from 'node:test';
import {mkdtempSync, mkdirSync, readFileSync, writeFileSync, rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {Group} from 'three';
import {selectCast, prepare} from './prepare.mjs';
import {applyPetAppearance} from './appearance.js';
import {breeds, dogBreeds} from './pets/catalog.js';
import {applyDogPose, emotionList, poseList} from './pets/acting.js';

test('five-lead window, species filtering, accessory rotation and stable reruns', () => {
  const history = [];
  for (let i = 1; i <= 24; i++) {
    const input = [{id: 'lead', species: 'dog'}, {id: 'cat', species: 'cat'}, {id: 'pal'}];
    const sheet = selectCast(String(i), input, history);
    assert.deepEqual(sheet, selectCast(String(i), input, history));
    assert.equal(sheet.cast[0].species, 'dog');
    assert.equal(sheet.cast[1].species, 'cat');
    assert.ok(!history.slice(-5).some(p => p.cast[0].breed === sheet.cast[0].breed));
    assert.equal(new Set(sheet.cast.map(p => p.breed)).size, 3);
    for (const pet of sheet.cast) {
      if (pet.accessory) assert.ok(!history.at(-1)?.cast.some(p => p.accessory === pet.accessory));
    }
    history.push(sheet);
  }
  assert.ok(history.some(p => p.cast[0].accessory));
});

test('returning pets, restricted fits, age presets, overrides and Three.js attachment', () => {
  const first = selectCast('01', [{id: 'barnaby', identity: 'barnaby-dog', species: 'dog', age: 'senior', accessory: 'Raincoat'}], []);
  const sheet = selectCast('02', [
    {id: 'pup', species: 'dog', age: 'puppy', breeds: [1, 2, 13], accessory: 'Knit sweater'},
    {id: 'old-friend', identity: 'barnaby-dog'},
    {id: 'kitten', species: 'cat', breed: 12, accessory: null},
  ], [first]);

  assert.equal(sheet.cast[1].breed, first.cast[0].breed);
  assert.equal(sheet.cast[1].accessory, 'Raincoat');
  assert.equal(sheet.cast[1].age, 'senior');
  assert.notEqual(sheet.cast[0].breed, sheet.cast[1].breed);

  const stage = new Group();
  const built = applyPetAppearance(stage, sheet, 'old-friend');
  assert.ok(built.getObjectByName('Accessory'));
  assert.ok(built.getObjectByName('SeniorFrost'));
  assert.ok(built.getObjectByName('MouthAnchor'));
  assert.equal(stage.children.length, 1);
  assert.equal(applyPetAppearance(new Group(), sheet, 'kitten').name, 'Scottish Fold');

  assert.throws(() => applyPetAppearance(stage, sheet, 'unknown'));
  assert.throws(() => selectCast('03', [{id: 'cat', species: 'cat', accessory: 'Raincoat'}], []));
  assert.throws(() => selectCast('03', [{id: 'chi', species: 'dog', breed: 14, accessory: 'Tiny backpack'}], []));
  assert.throws(() => selectCast('03', [{id: 'cat', species: 'cat', breed: 1}], []));
  assert.throws(() => selectCast('03', [{id: 'bad-age', age: 'ancient'}], []));
  assert.throws(() => selectCast('03', [{id: 'dup'}, {id: 'dup'}], []));
});

test('all 12 dog breeds build with articulated joints, mouth anchor, and seek-safe poses', () => {
  assert.equal(dogBreeds.length, 12);
  for (const breed of dogBreeds) {
    const model = applyPetAppearance(new Group(), {cast: [{id: 'dog', breed, accessory: 'Vet cone'}]}, 'dog');
    for (const part of ['Body', 'Head', 'MouthAnchor', 'EarLeft', 'EarRight', 'LegFL', 'LegFR', 'LegBL', 'LegBR', 'Tail', 'EyelidLeft', 'EyelidRight']) {
      assert.ok(model.getObjectByName(part), `${breeds[breed].name} missing ${part}`);
    }
    for (const pose of poseList) {
      for (const emotion of emotionList) {
        applyDogPose(model, {pose, emotion, head: {yaw: 0.25, pitch: -0.1}, blink: 0.4}, 1.25);
        const snap = [
          model.getObjectByName('Body').rotation.x,
          model.getObjectByName('Head').rotation.y,
          model.getObjectByName('Tail').rotation.y,
        ];
        assert.ok(snap.every(Number.isFinite));
        applyDogPose(model, {pose: 'stand', emotion: 'neutral'}, 0);
        applyDogPose(model, {pose, emotion, head: {yaw: 0.25, pitch: -0.1}, blink: 0.4}, 1.25);
        assert.deepEqual([
          model.getObjectByName('Body').rotation.x,
          model.getObjectByName('Head').rotation.y,
          model.getObjectByName('Tail').rotation.y,
        ], snap);
      }
    }
  }
});

test('numbered episodes persist to renderer and production, refuse stale cast', t => {
  const dir = mkdtempSync(join(tmpdir(), 'pawverse3d-cast-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const videos = join(dir, 'videos');
  const productions = join(dir, 'productions');

  for (const name of ['00-porch-preview', '02-next', '01-first']) {
    mkdirSync(join(videos, name), {recursive: true});
    writeFileSync(join(videos, name, 'cast.json'), '[{"id":"lead","species":"dog"},{"id":"sidekick","species":"cat"}]');
  }

  const history = prepare(videos, productions);
  assert.deepEqual(history.map(s => s.episode), ['01-first', '02-next']);
  assert.notEqual(history[0].cast[0].breed, history[1].cast[0].breed);
  assert.deepEqual(prepare(videos, productions), JSON.parse(JSON.stringify(history)));

  const snapshot = readFileSync(join(videos, '01-first', 'appearance.json'), 'utf8');
  assert.equal(snapshot, readFileSync(join(productions, '01-first', 'appearance.json'), 'utf8'));

  writeFileSync(join(videos, '01-first', 'cast.json'), '[{"id":"other","species":"cat"}]');
  assert.throws(() => prepare(videos, productions), /cast changed/);
  assert.equal(snapshot, readFileSync(join(videos, '01-first', 'appearance.json'), 'utf8'));
});

test('all breeds seek deterministically and settle when still', () => {
  const pose = t => ({yaw: Math.min(0.6, t * 1.2), pitch: Math.min(0.2, t * 0.5), wag: t < 1 ? 1 : 0});
  for (const key of Object.keys(breeds)) {
    const breed = Number(key);
    const model = applyPetAppearance(new Group(), {cast: [{id: 'pet', breed, accessory: null}]}, 'pet');
    const tail = model.getObjectByName('Tail');
    const ear = model.getObjectByName('EarLeft');
    const sample = t => {
      model.updateMotion(t, pose);
      return [tail.rotation.y, ear.rotation.z];
    };
    const mid = sample(0.35);
    assert.ok(mid.every(Number.isFinite));
    assert.deepEqual(sample(0.35), mid);
    const settled = sample(2.0);
    assert.equal(settled[0], 0);
  }
});
