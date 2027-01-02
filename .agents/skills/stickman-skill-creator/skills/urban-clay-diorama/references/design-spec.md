# Urban Clay Diorama — Visual Design Spec

Reference footage: `stickman-skill-creator/artifacts/us1.mp4` and `us2.mp4`
Contact sheets:
- `stickman-skill-creator/artifacts/references/us1-ref/contact_sheet.png`
- `stickman-skill-creator/artifacts/references/us2-ref/contact_sheet.png`

## 1. Core Aesthetic Rules
- **Render Feel:** Soft-matte Cycles-like vinyl/clay PBR (`MeshStandardMaterial`, ACES Filmic tone mapping, `PCFSoftShadowMap`, warm hemisphere bounce, gentle rim separation).
- **Outline Policy:** **No black ink outlines.** Do not use inverted-hull `BackSide` meshes.
- **Formats Supported:**
  - `9:16` Vertical Explainer (`720x1280` preview / `1080x1920` production, `30 fps`).
  - `16:9` Widescreen Narrative Drama (`640x360` test / `1280x720` preview / `1920x1080` production, `30 fps`).
- **Lighting Moods:**
  - `afternoon-sun` (`barangay-court-street`): Sky `#CFE0EC`, ground bounce `#B89C7A`, warm key `#FFF0D4` (`intensity 2.55`), cool fill `#B7D3F0`, soft fog.
  - `diorama-night` (`diorama-cutaway`): Deep navy-slate backdrop `#132844`, crisp overhead key `#EBF4FF`, cool rim `#6FB7FF`, warm underside bounce.
  - `home-warm` (`filipino-home-interior`): Warm cream ambience, pendant cone point light `#FFD28C`, daylight window fill `#DCEEFF`.
  - `studio-night` (`creator-desk-night`): Petrol-slate mood `#22343D`, warm desk key `#FFD091`, glowing parol & city window accents, cool back rim `#6D97C2`.
  - **Narrative Drama Moods (`16:9`):**
    - `present-cool`: Overcast key `#DFE8F0` (`2.45`), slate backdrop `#1F2E38`, cool rim `#94B8D6`.
    - `memory-warm`: Golden key `#FFD79E` (`3.05`), soft amber bounce `#2D2824`, warm rim `#F0C28C`.
    - `bedside-night`: Dim blue key `#88A6CC` (`0.85`), night backdrop `#16202E`, practical warm bedside lamp point light (`#FFB96C`).
    - `golden-resolve`: Soft low-angle amber key `#FFCB94` (`2.35`), cool-blue counter rim `#8EA9CC`, calm dusk backdrop `#252C36`.

## 2. Character Proportions & Palette
- **Age Variants:**
  - `adult`: `~1.74` units (`hipHeight ~0.748`), head-to-body `~1:3.5`.
  - `elder`: `~1.66` units, slight shoulder stoop (`+0.085` rad chest pitch), silver hair & brows, optional `glasses: true` & `shirtStyle: 'cardigan'`.
  - `child`: `~1.28` units (`hipHeight ~0.489`), head-to-body `~1:3.0`.
  - `toddler`: head-to-body `~1:2.6`, fuller cheeks, shorter limbs.
  - `baby`: head-to-body `~1:2.4`, chubbier torso, rosy cheeks, larger glossy eyes.
- **Head, Eyes, Brows & Mouth:** Large smooth egg-oval head, short cylindrical neck meeting a rounded collar (`tee`, `polo`, or `cardigan`), soft side ears, sculpted soft rounded-wedge nose, tall glossy dark oval eyes (`#1B1C22`, roughness `0.12`) with crisp white upper-left catchlight (`#FFFFFF`), optional tear drops, thick floating curved brows (`#231A15`), clean smile curve (`#42211B`) or D-shaped laugh mouth with white teeth and pink tongue.
- **Skin Tones:** Default `#D89A68`, Warm Tan `#C98A58`, Fair Golden `#E0A676`.
- **Hair:** Matte espresso-brown (`#2B1E17`, roughness `0.78`) or elder silver (`#A3A49E`): `parted`, `bangs-tuft`, `top-bun`, `short-crop`, `none`.
- **Joint & Grip Contract:**
  - True chest split: `root -> hips -> spine -> chest -> (neck -> head, leftArm, rightArm)`.
  - Full `setPose()` controls: `hipY`, `hipsRot`, `spineRot`, `chestRot`, `neckRot`, `headRot`, `left/rightShoulder`, `left/rightElbow`, `left/rightWrist`, `left/rightGrip`, `left/rightHip`, `left/rightKnee`, `left/rightAnkle`.
  - `GRIP_PRESETS`: `open`, `relaxed`, `pinch`, `holdCard`, `gripCylinder`, `point`, `fist`.
  - Local palm-normal socket: `attachPropToHand(prop, side, opts)` keeps props locked cleanly inside palms at any yaw.
  - Legacy note: `joints.leftArm` (`dir=-1`) and `joints.rightArm` (`dir=+1`) preserve sandbox compatibility; `joints.anatomical` exposes true anatomical left/right.

## 3. Environment Presets (`9:16` Explainers)
| Preset | Signature Elements | Backdrop / Mood |
| --- | --- | --- |
| `barangay-court-street` | Teal court (`#3D9478`), white lines, rust key (`#B85542`), backboard/rim, blue covered-court columns & `BRGY. MULTI-PURPOSE COURT` signboard, chain-link fence, herringbone brick sidewalk, curb storm-drain grate, asphalt street w/ leaf piles, utility pole/transformer/catenary wires, tropical trees & coconut palm | Warm afternoon sun |
| `diorama-cutaway` | Floating isometric Sponge City cutaway block, porous golden-ochre sponge/earth (`#D7AE42`), recessed concrete cistern + pillars + animated cyan water (`#4BA3E3`), drainage pipe, miniature gable houses, ribbon-window towers, dashed road, mini basketball court, falling rain streaks | Deep navy-slate (`#132844`) |
| `filipino-home-interior` | Cream upper walls, sage-teal wainscoting (`#628C7D`), checkered tile floor, wooden table w/ sage-cream tablecloth, stew bowls, plates, rice dome, glasses, red/green plastic stools, glowing pendant lamp, grilled window w/ orange-ochre curtains (`#C9782E`), red wall clock, minimalist family portrait, blue sofa | Warm cozy dining lamp |
| `creator-desk-night` | Deep petrol-slate walls (`#22343D`), sticky notes, warm fairy lights, wooden desk (`#B87B3B`), dark desk mat, mechanical keyboard (orange `Esc`/`Enter`), mouse, mug, `DISYEMBRE 22` calendar, blue-blade electric fan, curtained window w/ glowing Christmas parol star, bokeh motes, miniature Manila diorama w/ curved skyway, jeepneys, buses & glowing grid-window towers | Cozy night studio |

## 4. `16:9` Narrative Staging Guidelines
- **3-Wall Cutaway Rooms:** Include a back wall, left wall, and right cutaway wall with doorway frame so reverse shots never expose empty background void.
- **Storyboard-Motivated Camera Framing:** Use true two-shots, over-the-shoulder (OTS) reads on phones/notebooks/photos, doorway frames, low-angle wheel/foot details, and tight hand-contact inserts. Keep camera yaw strictly locked (`0.0` delta) on `LOCKED_EVIDENCE` shots.
- **Continuous Stillness Gating:** Attenuate idle breath, sway, and brow drift smoothly (`stillness` `0..1`) rather than abrupt binary pops.

## 5. Editorial 3D Graphics & Miniatures
- **Holo Ring (`createHoloRing`):** Concentric translucent glowing cyan ring (`#4CE0FF`).
- **HUD Card (`createHudCard`):** Dark navy rounded pill (`#172536`) with `#F2C94C` gold icon badge, bold white title/value, optional progress bar.
- **Miniature PUVs (`createMiniJeepney`, `createMiniBus`, `createMiniCar`):** Boxy Philippine jeepneys, buses, and commuter sedans.

## 6. Motion & Expression Library
- **14 Expression Presets:** `neutral`, `happy`, `laugh`, `talk`, `focused`, `surprised`, `sad`, `blink`, `worried`, `guilty`, `crying`, `forcedSmile`, `sleep`, `skeptical`. Supports `headTilt`, `lookX`/`lookY` (and `gazeX`/`gazeY` aliases), auto-driven syllable-varied `talk`, and independent `{ brows, eyes, mouth, tears }` channels.
- **Motion Primitives (`lib/motion.js`):** `blendPose`, `evaluatePoseTimeline`, `evaluateWalk`, `evaluateRun`, `turnToFace`, `sitPose`, `crouchPose`, `kneelPose`, `lieSupinePose`, `lieSidePose`, `actPhoneTap`, `actPhoneCall`, `actWrite`, `actDraw`, `actHandOff`, `actHug`, `actReachAndGrip`, `solveTwoBoneArmIK`, `measureFootGrounding`, `measureHandPropDistance`.
- **Automated Verification:** Validate non-zero joint delta across action clips, stance foot grounding (`minY ≈ 0`), hand-to-prop contact distance, and reverse-seek determinism.
