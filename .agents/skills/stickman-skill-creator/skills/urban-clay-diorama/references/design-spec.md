# Urban Clay Diorama — Visual Design Spec

Reference footage: `stickman-skill-creator/artifacts/us1.mp4` and `us2.mp4`
Contact sheets:
- `stickman-skill-creator/artifacts/references/us1-ref/contact_sheet.png`
- `stickman-skill-creator/artifacts/references/us2-ref/contact_sheet.png`

## 1. Core Aesthetic Rules
- **Render Feel:** Soft-matte Cycles-like vinyl/clay PBR (`MeshStandardMaterial`, ACES Filmic tone mapping, `PCFSoftShadowMap`, warm hemisphere bounce, gentle rim separation).
- **Outline Policy:** **No black ink outlines.** Do not use inverted-hull `BackSide` meshes.
- **Lighting Moods:**
  - `afternoon-sun` (`barangay-court-street`): Sky `#CFE0EC`, ground bounce `#B89C7A`, warm key `#FFF0D4` (`intensity 2.55`), cool fill `#B7D3F0`, soft fog.
  - `diorama-night` (`diorama-cutaway`): Deep navy-slate backdrop `#132844`, crisp overhead key `#EBF4FF`, cool rim `#6FB7FF`, warm underside bounce.
  - `home-warm` (`filipino-home-interior`): Warm cream ambience, pendant cone point light `#FFD28C`, daylight window fill `#DCEEFF`.
  - `studio-night` (`creator-desk-night`): Petrol-slate mood `#22343D`, warm desk key `#FFD091`, glowing parol & city window accents, cool back rim `#6D97C2`.

## 2. Character Proportions & Palette
- **Heights:** Adult `~1.74` units (`hipHeight ~0.78`), Child `~1.28` units (`hipHeight ~0.56`).
- **Head-to-Body Ratio:** Adult `~1:3.5`, Child `~1:3.0`. Large smooth egg-oval head with subtle cheek fullness, soft rounded side ears, and a distinct **sculpted soft rounded-wedge nose** protruding subtly at center-face.
- **Neck & Collar:** Short visible cylindrical neck meeting a rounded shirt collar rim (`tee` or `polo`).
- **Eyes:** Tall vertical dark glossy ovals (`#1B1C22`, roughness `0.12`, metalness `0.08`) with crisp white upper-left specular catchlight dot (`#FFFFFF`, unlit `MeshBasicMaterial`). Optional outer eyelash ticks for female characters.
- **Eyebrows:** Thick flat-rounded curved dark-brown bars (`#231A15`) floating slightly proud of the brow ridge.
- **Mouth:** Clean recessed dark smile curve (`#42211B`) or D-shaped open laugh mouth with white upper tooth arc (`#F7F7F5`) and warm pink tongue (`#D96B72`).
- **Skin Tones (Filipino golden-tan clay):**
  - Default: `#D89A68`
  - Warm Tan: `#C98A58`
  - Fair Golden: `#E0A676`
- **Hair:** Sculpted matte espresso-brown (`#2B1E17`, roughness `0.78`) clay caps:
  - `parted` (side-swept wave, e.g., dad)
  - `bangs-tuft` (neat bangs + playful crown tuft, e.g., kid)
  - `top-bun` (pulled-back cap + high bun + `#F2C94C` yellow hair tie, e.g., mom)
  - `short-crop` (clean short crop, e.g., creator & maintenance workers)
- **Clothing & Accessories:**
  - Matte cotton flared shirts (`roughness 0.88`): kid yellow `#F2D25B` + teal shorts `#2F9E8F`, kid red `#D44E46` + navy shorts `#24344D`, hi-vis lime `#CFE041`, dad light-blue polo `#7BB8DC`, mom coral-pink `#E88284`, creator charcoal `#2B2D33` + light grey pants `#A3A098`.
  - Hands: Rounded palm + **4 distinct rounded fingers + opposable thumb**.
  - Footwear: `tsinelas` (flip-flops with V-strap), white `sneakers`, dark `slipons`.
  - Hardhats: `hardhat-white` (`#F1F2EE`), `hardhat-yellow` (`#F2BF2E`) with central ridge and visor.
  - Arm Cast: Bright blue forearm cast (`#3B82C4`) + white gauze cuff + navy sling strap (`#253459`) + silver buckle (`#C9CFD8`).
  - Props: `basketball` (`#E07822` with black seam lines), `clipboard`, `rake` (wood handle + `#3E7E4D` green fan head), `spoon`.

## 3. Environment Presets
| Preset | Signature Elements | Backdrop / Mood |
| --- | --- | --- |
| `barangay-court-street` | Teal court (`#3D9478`), white lines, rust key (`#B85542`), backboard/rim, blue covered-court columns & `BRGY. MULTI-PURPOSE COURT` signboard, chain-link fence, herringbone brick sidewalk, curb storm-drain grate, asphalt street w/ leaf piles, utility pole/transformer/catenary wires, tropical trees & coconut palm | Warm afternoon sun |
| `diorama-cutaway` | Floating isometric Sponge City cutaway block, porous golden-ochre sponge/earth (`#D7AE42`), recessed concrete cistern + pillars + animated cyan water (`#4BA3E3`), drainage pipe, miniature gable houses, ribbon-window towers, dashed road, mini basketball court, falling rain streaks | Deep navy-slate (`#132844`) |
| `filipino-home-interior` | Cream upper walls, sage-teal wainscoting (`#628C7D`), checkered tile floor, wooden table w/ sage-cream tablecloth, stew bowls, plates, rice dome, glasses, red/green plastic stools, glowing pendant lamp, grilled window w/ orange-ochre curtains (`#C9782E`), red wall clock, minimalist family portrait, blue sofa | Warm cozy dining lamp |
| `creator-desk-night` | Deep petrol-slate walls (`#22343D`), sticky notes, warm fairy lights, wooden desk (`#B87B3B`), dark desk mat, mechanical keyboard (orange `Esc`/`Enter`), mouse, mug, `DISYEMBRE 22` calendar, blue-blade electric fan, curtained window w/ glowing Christmas parol star, bokeh motes, miniature Manila diorama w/ curved skyway, jeepneys, buses & glowing grid-window towers | Cozy night studio |

## 4. Editorial 3D Graphics & Miniatures
- **Holo Ring (`createHoloRing`):** Concentric translucent glowing cyan ring (`#4CE0FF`) resting slightly above court/ground for spatial callouts.
- **HUD Card (`createHudCard`):** Dark navy rounded pill (`#172536`) with `#F2C94C` gold icon badge, bold white title/value, optional progress bar, subtle dark drop border.
- **Miniature PUVs (`createMiniJeepney`, `createMiniBus`, `createMiniCar`):** Colorful boxy Philippine jeepneys with chrome grilles, roof racks, side windows, warm glow; sleek buses; commuter sedans for desk skyway traffic.

## 5. Expression Presets
`neutral`, `happy`, `laugh` (D-mouth + white teeth + pink tongue), `talk`, `focused`, `surprised`, `sad`, `blink`. All driven deterministically from `t` (seconds) with zero `dt` integration.
