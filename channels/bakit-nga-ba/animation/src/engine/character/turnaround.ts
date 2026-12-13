import * as THREE from "three";

export type TurnAngle = "S" | "E" | "N" | "W";
export const CARD_SOLE_Y = 935;

export type BodySilhouette = "child" | "lean" | "average" | "broad" | "elderStooped";

export type BuiltinHairStyle =
  | "none"
  | "shortCap"
  | "pompadour"
  | "spiky"
  | "sidePart"
  | "braids"
  | "grandmaBun"
  | "balding";

export type HairStyle = BuiltinHairStyle | (string & {});

export type BuiltinHatStyle =
  | "none"
  | "baseballCap"
  | "salakot"
  | "visor"
  | "fedora"
  | "shako"
  | "bandana";

export type HatStyle = BuiltinHatStyle | (string & {});

export type BuiltinOutfitTop =
  | "plain"
  | "buttoned"
  | "barong"
  | "vest"
  | "apron"
  | "striped"
  | "robe"
  | "jacket";

export type OutfitTop = BuiltinOutfitTop | (string & {});

export type HeldProp2D =
  | "none"
  | "screwdriver"
  | "tapeRoll"
  | "pen"
  | "chalk"
  | "lanternStick"
  | (string & {});

export type FacialAccessory = "none" | "eyeglasses" | "mustache" | "glassesMustache";

export type BrowPose = "neutral" | "raised" | "furrowed" | "sad" | "skeptical";
export type EyePose = "open" | "happyArc" | "squint" | "wide" | "wink" | "blink";
export type MouthPose = "smile" | "neutral" | "openLaugh" | "aweO" | "grinTeeth" | "concentrate" | "talkOpen";
export type HandPose = "mitt" | "grip" | "point" | "open";

export interface CharacterIdentity {
  id: string;
  build: BodySilhouette;
  heightM: number;
  skin: string;
  hair: HairStyle;
  clearBrows?: boolean;
  hairColor: string;
  hat?: HatStyle;
  hatColor?: string;
  top: OutfitTop;
  topColor: string;
  accentColor?: string;
  pantsColor?: string;
  accessory?: FacialAccessory;
}

export interface ArmTarget2D {
  /** Target wrist offset in normalized rig units relative to shoulder (x right, y down), or null for default rest/swing */
  wristX: number;
  wristY: number;
  bendDir?: 1 | -1;
  handPose?: HandPose;
  /** Optional small 2D held item drawn in the hand */
  heldProp?: HeldProp2D;
}

export interface EvaluatedActorPose {
  hipDrop?: number;
  turn: TurnAngle;
  stride?: number;
  quarter?: number;
  browBlend?: {from:BrowPose;to:BrowPose;mix:number};
  mouthScale?: number;
  /** Volume-preserving vertical stretch (sx = 1 / sqrt(sy)) */
  stretchY: number;
  /** Torso lean in radians */
  torsoLean: number;
  /** Head tilt in radians */
  headTilt: number;
  /** Gaze shift (-1..1 horizontal, -1..1 vertical) */
  gazeX: number;
  gazeY: number;
  brow: BrowPose;
  eye: EyePose;
  mouth: MouthPose;
  sweatDrop?: boolean;
  /** Vertical hop/bounce offset in meters */
  hopY: number;
  /** Secondary spring lag (-1..1) for hair tufts, hats, apron hems */
  secondaryLag: number;
  leftArm?: ArmTarget2D;
  rightArm?: ArmTarget2D;
}

const CARD_VIEWS: TurnAngle[] = ["S", "E", "N", "W"];

/** Selects a front, profile, or rear card from the actor and camera headings. */
export function computeTurnaround(
  actorWorldPos: THREE.Vector3,
  actorWorldYaw: number,
  cameraWorldPos: THREE.Vector3
): TurnAngle {
  const toCamX = cameraWorldPos.x - actorWorldPos.x;
  const toCamZ = cameraWorldPos.z - actorWorldPos.z;
  const angleToCam = Math.atan2(toCamX, toCamZ);
  let rel = actorWorldYaw - angleToCam;
  while (rel <= -Math.PI) rel += Math.PI * 2;
  while (rel > Math.PI) rel -= Math.PI * 2;

  const frontCone = (55 * Math.PI) / 180;
  const rearCone = (125 * Math.PI) / 180;
  if (Math.abs(rel) <= frontCone) return "S";
  if (Math.abs(rel) >= rearCone) return "N";
  return rel > 0 ? "E" : "W";
}
