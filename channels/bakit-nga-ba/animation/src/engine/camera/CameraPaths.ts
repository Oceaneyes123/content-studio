import {fit, verticalFov, type Framing} from "./framing";
import {COVERAGE, railPosition, type CameraRail, type Coverage} from "./Cinematography";
import {MathUtils, Vector3} from "three";
import type {ShotSpec} from "./CameraDirector";

type Point = [number, number, number];
type Window = [number, number];
const lenses = {wide: 46, normal: 40, portrait: 36, detail: 34} as const;

export interface Direction {
  move: "arc" | "track" | "push" | "pull" | "crane" | "hold";
  lighting?: {key:number; fill:number; rim?:number};
  framing?: Framing;
  optics?: {mm:number; sensorHeight?:number; aperture?:number; breathing?:number};
  focusOn?: {actor:string} | {socket:string};
  coverage?: Coverage;
  rail?: CameraRail;
  /** Pure subject position in set coordinates, sampled at absolute episode time. */
  follow?: {at:(seconds:number)=>Point; weight:number; lagSec?:number};
  bend?: Point;
  travel?: Window;
  curve?: "smooth" | "linear" | "settle" | "snap";
  lens?: keyof typeof lenses;
  focus?: {from: Point; to: Point; during: Window};
  /** Landmarks to keep in the vertical action area. */
  landmarks?: Point[];
}

function phase(t: number, [a,b]: Window) {
  if (!(0 <= a && a < b && b <= 1)) throw Error("Expected an increasing normalized camera window");
  return MathUtils.clamp((t-a)/(b-a), 0, 1);
}

// End on the last visible frame. No integration or dependence on previous frames.
export function direct(shot: ShotSpec, d: Direction, t: number, defaultFov: number, seconds: number) {
  if (!shot.camPos || shot.keys?.length) throw Error("Directed shots require camPos without keys");
  if (d.rail && d.bend) throw Error("Choose either a rail or a bend");
  if (d.coverage) d = {...COVERAGE[d.coverage], ...d};
  const p = phase(t, d.travel ?? [0,1]);
  const u = d.move === "hold" ? 0 : d.curve === "linear" ? p :
    d.curve === "settle" ? 1-(1-p)**3 :
    d.curve === "snap" ? 1-(1-p)**2*(1-1.45*p) : MathUtils.smootherstep(p,0,1);
  const position = (a: Point, b: Point = a) => u === 1 ? new Vector3(...b) :
    new Vector3(...a).lerp(new Vector3(...b), u);
  const pos = d.rail
    ? railPosition(shot.camPos, shot.camPosEnd ?? shot.camPos, shot.target, d.rail, u)
    : position(shot.camPos, shot.camPosEnd);
  if (d.bend) pos.addScaledVector(new Vector3(...d.bend), 4*u*(1-u));
  const target = position(shot.target, shot.targetEnd);
  if (d.follow) {
    const {at, weight, lagSec = 0} = d.follow;
    const subject = at(Math.max(shot.startSec, seconds - lagSec));
    target.lerp(new Vector3(...subject), MathUtils.clamp(weight,0,1));
  }
  const start = shot.fov ?? defaultFov;
  const end = shot.fovEnd ?? (d.optics ? verticalFov(d.optics.mm,d.optics.sensorHeight) : d.lens ? lenses[d.lens] : start);
  const breathing = d.focus ? phase(t,d.focus.during)*(d.optics?.breathing ?? 0) : 0;
  const fov = MathUtils.lerp(start,end,u)+breathing;
  return {pos,target,fov:d.framing ? fit(pos,target,fov,d.framing,seconds) : fov};
}

export function focusDepth(rack: NonNullable<Direction["focus"]>, t: number, pos: Vector3, target: Vector3) {
  const point = new Vector3(...rack.from).lerp(new Vector3(...rack.to),
    MathUtils.smootherstep(phase(t, rack.during), 0, 1));
  return point.sub(pos).dot(target.clone().sub(pos).normalize());
}
