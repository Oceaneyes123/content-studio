import { CharacterIdentity } from "./turnaround";

export interface InkSpec {
  color: string;
  outer: number;
  seam: number;
  detail: number;
}

export interface HairDrawContext {
  g: CanvasRenderingContext2D;
  char: CharacterIdentity;
  hx: number;
  hy: number;
  rx: number;
  ry: number;
  faceShiftX: number;
  lag: number;
  isRear: boolean;
  ink: InkSpec;
  mix: (a: string, b: string, t: number) => string;
}

export interface HairPlugin {
  back?: (ctx: HairDrawContext) => void;
  front?: (ctx: HairDrawContext) => void;
}

export type HatDrawContext = HairDrawContext;

export interface OutfitDrawContext {
  g: CanvasRenderingContext2D;
  char: CharacterIdentity;
  torsoCx: number;
  torsoTopY: number;
  hipY: number;
  bw: number;
  bh: number;
  faceShiftX: number;
  isRear: boolean;
  ink: InkSpec;
  mix: (a: string, b: string, t: number) => string;
}

export interface Prop2DDrawContext {
  g: CanvasRenderingContext2D;
  handAngle: number;
  ink: InkSpec;
  mix: (a: string, b: string, t: number) => string;
}

const hairRegistry = new Map<string, HairPlugin>();
const hatRegistry = new Map<string, (ctx: HatDrawContext) => void>();
const outfitRegistry = new Map<string, (ctx: OutfitDrawContext) => void>();
const prop2DRegistry = new Map<string, (ctx: Prop2DDrawContext) => void>();
const archetypeRegistry = new Map<string, CharacterIdentity>();

/** Registers a custom modular hair drawer (back and/or front pass) without editing engine code. */
export function registerHair(name: string, plugin: HairPlugin): void {
  hairRegistry.set(name, plugin);
}

/** Registers a custom modular hat drawer for Front, 3/4, Side, and Rear views. */
export function registerHat(name: string, drawer: (ctx: HatDrawContext) => void): void {
  hatRegistry.set(name, drawer);
}

/** Registers a custom torso wardrobe overlay drawer (drawn over base torso capsule). */
export function registerOutfit(name: string, drawer: (ctx: OutfitDrawContext) => void): void {
  outfitRegistry.set(name, drawer);
}

/** Registers a custom 2D hand-held prop drawn inside the character's mitt hand. */
export function registerProp2D(name: string, drawer: (ctx: Prop2DDrawContext) => void): void {
  prop2DRegistry.set(name, drawer);
}

/** Registers and returns a named reusable CharacterIdentity archetype. */
export function defineCharacterArchetype(name: string, identity: CharacterIdentity): CharacterIdentity {
  archetypeRegistry.set(name, identity);
  return identity;
}

export function getCharacterArchetype(name: string): CharacterIdentity | undefined {
  return archetypeRegistry.get(name);
}

export function getCustomHair(name: string): HairPlugin | undefined {
  return hairRegistry.get(name);
}

export function getCustomHat(name?: string): ((ctx: HatDrawContext) => void) | undefined {
  return name ? hatRegistry.get(name) : undefined;
}

export function getCustomOutfit(name: string): ((ctx: OutfitDrawContext) => void) | undefined {
  return outfitRegistry.get(name);
}

export function getCustomProp2D(name?: string): ((ctx: Prop2DDrawContext) => void) | undefined {
  return name ? prop2DRegistry.get(name) : undefined;
}

export function listRegisteredAssets(): {
  hair: string[];
  hats: string[];
  outfits: string[];
  props2D: string[];
  archetypes: string[];
} {
  return {
    hair: [...hairRegistry.keys()],
    hats: [...hatRegistry.keys()],
    outfits: [...outfitRegistry.keys()],
    props2D: [...prop2DRegistry.keys()],
    archetypes: [...archetypeRegistry.keys()],
  };
}
