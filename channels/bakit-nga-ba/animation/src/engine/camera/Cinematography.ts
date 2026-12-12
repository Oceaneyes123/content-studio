import {CatmullRomCurve3, MathUtils, Vector3} from "three";
import type {Direction} from "./CameraPaths";

type Point = [number, number, number];
export type CameraRail =
  | {kind:"spline"; via: Point[]}
  | {kind:"orbit"; degrees:number; rise?:number}
  | {kind:"cubic"; controls:[Point,Point]};

export function railPosition(start: Point, end: Point, pivot: Point, rail: CameraRail, u: number) {
  if (rail.kind === "spline") {
    if (u<=0 || u>=1) return new Vector3(...(u<=0?start:end));
    const path = new CatmullRomCurve3([start,...rail.via,end].map(p=>new Vector3(...p)));
    return path.getPointAt(MathUtils.clamp(u,0,1));
  }
  const p = new Vector3(...start);
  if (rail.kind === "orbit") {
    const center = new Vector3(...pivot);
    p.sub(center).applyAxisAngle(new Vector3(0,1,0), MathUtils.degToRad(rail.degrees)*u).add(center);
    p.y += (rail.rise ?? 0)*u;
    return p;
  }
  const [a,b] = rail.controls;
  const v = 1-u;
  return p.multiplyScalar(v**3)
    .addScaledVector(new Vector3(...a),3*v*v*u)
    .addScaledVector(new Vector3(...b),3*v*u*u)
    .addScaledVector(new Vector3(...end),u**3);
}

// Camera intent sets optical and pacing defaults. Explicit shot settings win.
export const COVERAGE = {
  discovery: {lens:"wide", curve:"settle", travel:[0,.78], blur:3},
  reaction: {lens:"portrait", curve:"snap", travel:[.08,.6], blur:9},
  demonstration: {lens:"detail", curve:"smooth", travel:[.06,.74], blur:5},
  pursuit: {lens:"normal", curve:"smooth", travel:[0,1], blur:4},
  comparison: {lens:"wide", curve:"smooth", travel:[0,.85], blur:1},
} satisfies Record<string, Required<Pick<Direction,"lens"|"curve"|"travel">> & {blur:number}>;

export type Coverage = keyof typeof COVERAGE;
