import test from "node:test";
import assert from "node:assert/strict";
import {inspectStyle} from "./check-style.mjs";

const scene = {"episode.tsx":"const view = <StudioSceneComposer />"};
const plan = {shots:[{setId:"shop",keys:[{},{}]}],actors:[{setId:"shop",beats:[{}]}]};
test("shared cast and directed shot pass",()=>{
  assert.deepEqual(inspectStyle(plan,scene),{errors:[],warnings:[]});
});
test("substitute scene, empty and unused casts fail",()=>{
  assert.match(inspectStyle(plan,{"episode.tsx":"const view=<canvas/>"}).errors[0],/Composer/);
  for(const actors of [[],[{setId:"unused",beats:[]}]]){
    const result=inspectStyle({...plan,actors},{...scene,"Layer.tsx":"const art=<svg/>"});
    assert.match(result.errors[0],/actors/);
    assert.match(result.warnings[0],/Layer/);
  }
});
test("inserts, deliberate holds and prop stories prompt review only",()=>{
  const result=inspectStyle({shots:[{setId:"shop"}],actors:[]},
    {...scene,"Insert.tsx":"const diagram=<AbsoluteFill><svg/></AbsoluteFill>"},
    {castFreeReason:"Follow the product through the machine"});
  assert.equal(result.errors.length,0);
  assert.equal(result.warnings.length,3);
});
