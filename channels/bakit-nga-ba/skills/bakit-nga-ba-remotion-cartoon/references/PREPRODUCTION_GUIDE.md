# Pre-Production Guide: Cast Sheets, Stage Sets & Beat Boards

Every short must be planned in `PLAN.ts` before writing 3D geometry in `sets.ts`.

## 1. Cast Sheet Diversity Rules
Never reuse identical round bean clones across a cast:
- Vary **`build`**: `child` (`1.24 m`), `lean` (`1.74 m`), `average` (`1.68 m`), `broad` (`1.72 m`), `elderStooped` (`1.60 m`).
- Vary **`hair` & `hat`**: `pompadour`, `spiky`, `braids`, `grandmaBun`, `balding`, `sidePart`, `salakot`, `baseballCap`, `fedora`.
- Pair key characters with **`accessory`** (`eyeglasses`, `mustache`, `glassesMustache`) and distinct wardrobe (`barong`, `apron`, `striped`, `vest`, `buttoned`).
- **Custom Modular Wardrobe/Hair (`registry.ts`):** When an episode needs unique historical hats, hair, outfits, or held 2D props, call `registerHair()`, `registerHat()`, `registerOutfit()`, `registerProp2D()`, or `defineCharacterArchetype()` inside the episode's `PLAN.ts`—never fork `src/engine/character/rig.ts`.

## 2. Scoped `StageSet` Environment Planning
Instead of placing 6 barren squares on one giant lawn:
- Design **2 to 3 dense `StageSet` locations** toggled automatically by `WorldStage`.
- Include at least **1 enclosed `buildInteriorRoom` stage-box** whenever a scene involves a workshop, store, parlor, office, museum, or home.
- Include **diegetic typography (`makeSignboardMesh`, `AnimatedDiagramBoard`)** so names, mechanics, and labels communicate visually.

## 3. Beat Board Pacing & `visualNewInfo`
- Plan [camera choreography](CAMERA_CHOREOGRAPHY.md) in board notes alongside `PLAN.ts`. Each move needs a starting frame, purpose, timed trigger, subject, path, destination, arrival time, acting cue and exit direction. Use existing shot fields and comments.
- Sketch the travel corridor, foreground clearance and actor marks before decorating. Check sight lines at both ends and midway through turns.
- Let a shot contain multiple related beats. Use 3-5 seconds as a rough pacing reference and cut when the viewer needs a new viewpoint.
- Every shot must state **`visualNewInfo`**: what the audience *learns or feels visually* beyond repeating the spoken noun.

## Camera board review
For each directed shot, mark the gaze change, contact frame, focus destination, protected landmarks and arrival hold. Inspect a muted animatic and the closing-to-opening cut together. Run npm run test:camera from animation for the pilot regression suite.
