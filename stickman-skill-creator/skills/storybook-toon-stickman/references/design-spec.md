# Storybook Toon Stickman — Design Specification

Source reference: `stickman-skill-creator/artifacts/ref-video.mp4` (`720x1280`, `30 fps`, extracted frames in `artifacts/references/ref-video/`).

## 1. Format & Coordinate System
- **Canvas:** Vertical `9:16` (`720x1280` QA preview, `1080x1920` delivery), `30 fps`.
- **Units:** Right-handed meters, `1 unit = 1m`, ground plane at `y = 0`, hero faces `+Z`.
- **Total Hero Height:** `~1.85` units (soles flush at `y = 0.00`, crown top at `y = 1.85`).

## 2. Character Proportions ("Cartoon-PBR Hybrid Stickman")

| Part | Height Range (`y`) | Dimensions | Notes |
| --- | --- | --- | --- |
| Feet (ovals) | `0.00 – 0.03` | `0.062 L × 0.028 H × 0.036 W` | Angled outward `±18°`, flat sole resting at `y = 0` |
| Legs (FK noodle) | `0.02 – 0.66` | radius `0.020`, stance `x = ±0.10` | Dramatic contrast vs. chunky torso; rounded knee spheres |
| Torso (pill tunic) | `0.64 – 1.13` | height `0.49`, width `~0.34` | Rounded tapered `LatheGeometry` pill, not a thin stick |
| Waist belt + buckle | `0.70 – 0.76` | buckle `0.088 × 0.072 × 0.024` | Dark leather wrap with protruding chunky gold square frame |
| Neck / Collar scarf | `1.05 – 1.13` | radius `~0.165` | Warm orange-gold band cleanly bridging tunic and head |
| Head (egg sphere) | `1.13 – 1.63` | base `r = 0.265`, scale `(1.06, 0.96, 0.94)` | Smooth porcelain cream with rosy blush cheeks |
| Hat brim | `1.54 – 1.63` | outer `r ≈ 0.32`, tube `r = 0.044` | Thick rounded warm-brown rolled rim |
| Hat crown | `1.61 – 1.85` | bottom `r = 0.28`, top `r = 0.26` | Rounded flat-top navy cylinder with cream horizontal band |
| Arms (FK noodle) | shoulder `y = 1.06` | `upper = 0.22`, `lower = 0.21`, `r = 0.019` | Attach at `x = ±0.16`, tiny gold cuff ring before mitten hand |
| Hands (mittens) | elbow + `0.21` | `r ≈ 0.038`, slight oval + thumb | Dark brown glossy-matte oval mittens |

### Silhouette Ratio Rule
Head (~27% of height) + Hat (~17%) + Chunky Tunic (~26%) dominate the upper frame, while ultra-thin stick legs (~35%) visually anchor the hero lightly on the ground path. Never thicken the legs past `r = 0.028` or narrow the torso below `0.28` wide.

## 3. Color Palette

### Hero Character
| Token | Hex | Usage |
| --- | --- | --- |
| Ink Outline | `#12131A` | Inverted-hull BackSide outlines, mouth rim |
| Head Porcelain | `#F4EFEA` | Smooth egg head base |
| Blush Cheek | `#E48D8B` | Soft radial alpha blush below outer eye edges |
| Eye Ring | `#111318` | Thick circular cartoon eye border |
| Eye Sclera | `#FFFFFF` | Clean white eyeball fill |
| Iris Teal | `#1FA3A3` | Radial gradient teal-emerald iris (`#0E6068` outer ring) |
| Pupil | `#0D1117` | Deep black center pupil + dual crisp white catchlights |
| Eyebrow | `#1A1B22` | Curved tapered brow strokes |
| Mustache | `#4E2C1E` | Double-puff warm chocolate brown mustache |
| Mouth Interior | `#3D151E` | Deep burgundy open smile cavity |
| Tongue | `#D66A7A` | Soft rounded pink lower tongue |
| Hat Crown | `#263248` | Navy flat-top rounded cylinder |
| Hat Band | `#EAE4D3` | Cream horizontal crown stripe |
| Hat Brim | `#6E3F24` | Thick warm-brown rolled brim |
| Hat Brim Accent | `#D9A441` | Subtle gold trim ring between brim & crown |
| Collar Scarf | `#E8961E` | Warm orange-gold wrap at tunic top |
| Chest Lapel | `#F2ECE4` | Cream V-shaped upper tunic panel + dark center placket |
| Gold Badge | `#D9A84E` | Small round left-chest button/badge |
| Tunic Body | `#6A28A8` | Vibrant royal purple chunky pill body |
| Waist Belt | `#2A1E24` | Dark leather belt strap |
| Belt Buckle | `#E8B931` | Chunky gold square hollow buckle |
| Stick Limbs & Feet | `#2C3042` | Ultra-thin dark navy-charcoal arms, legs, oval shoes |
| Mitten Hands | `#4A2E1B` | Dark brown oval mitten hands |

### Storybook Village ("Makulay" Daylight)
| Token | Hex | Usage |
| --- | --- | --- |
| Sky Zenith | `#2E6FD1` | Upper daytime sky gradient |
| Sky Mid | `#5BA3F5` | Bright saturated midday sky |
| Sky Horizon | `#B8DCFF` | Soft atmospheric horizon haze |
| Meadow Grass | `#4E8A31` | Undulating grassy ground (`#3F7828` – `#66A63E` variation) |
| Dirt Path | `#C4A47C` | Winding warm-tan footpath with pebble grain |
| Fence Timber | `#5C3A21` | Rustic weathered posts and double rails |
| Cottage Stucco | `#EFE5D1` | Half-timbered upper cottage walls |
| Cottage Stone | `#7D776E` | Lower stone cottage masonry base |
| Timber Beams | `#3E2723` | Structural posts, lintels, diagonal X-braces |
| Roof Tiles | `#C85A32` | Pitched terracotta barrel-tile roofs |
| Shutters (Left / Right) | `#1E4631` / `#4A2545` | Forest green & deep plum accents |
| Wildflowers | `#E54B4B`, `#F4C430`, `#9B5DE5`, `#F2842D` | Seeded blossom clusters along path |

## 4. Inverted-Hull Outline & Rim Light Recipe

### Normal-Extruded BackSide Ink Outline
Apply to every major character mesh using smooth vertex normals (prefer `LatheGeometry`, `SphereGeometry`, `CapsuleGeometry`, `TorusGeometry`, or rounded `TubeGeometry` to prevent split-normal gaps):

```js
function createInkMaterial(THREE, width = 0.011, color = 0x12131a) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uWidth: { value: width },
    },
    vertexShader: `
      uniform float uWidth;
      void main() {
        vec3 extruded = position + normalize(normal) * uWidth;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(extruded, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      void main() {
        gl_FragColor = vec4(uColor, 1.0);
      }
    `,
  });
}
```
- **Recommended widths:** `0.013` (head, hat brim, hat crown, torso), `0.0085` (limbs, mitten hands, feet), `0.005` (collar/belt accents).
- Always disable `castShadow` on outline meshes so shadow maps stay clean.

### Warm Fresnel Rim Overlay
Layer a lightweight additive Fresnel shell over hero skin, hat, and torso to replicate the bright golden edge bloom from the reference video without fragile `onBeforeCompile` shader chunk patches:

```js
function createRimMaterial(THREE, color = 0xffd27a, power = 2.6, strength = 0.65) {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uColor: { value: new THREE.Color(color) },
      uPower: { value: power },
      uStrength: { value: strength },
    },
    vertexShader: `
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        vNormal = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: `
      uniform vec3 uColor;
      uniform float uPower;
      uniform float uStrength;
      varying vec3 vNormal;
      varying vec3 vViewPos;
      void main() {
        float fresnel = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPos))), uPower);
        gl_FragColor = vec4(uColor * fresnel * uStrength, fresnel * uStrength);
      }
    `,
  });
}
```

## 5. Facial Rig & 8 Deterministic Expression Presets (`lib/expressions.js`)
Project facial features radially onto the front surface of the egg head so they hug the curvature cleanly in `front`, `three-quarter`, and `side` views. Keep eye fills (`sclera`, `iris`, `pupil`, `catchlights`) unlit (`MeshBasicMaterial`) so strong rim/key lights never wash out an eyeball. Seat the boater hat tilted slightly back (`y = 0.178, rotX = -0.075`) and brows at pitch `0.395` for clean forehead clearance even when brows peak high.

| Preset | Eyes | Brows | Mouth | Secondary Motion |
| --- | --- | --- | --- | --- |
| `neutral` | Open (`scaleY = 0.96`), slight top softness | Relaxed gentle arch | Closed gentle smile arc | Moderate blush (`0.50`) |
| `happy` | Bright open sparkling | Soft lifted arch | Open grin + pink tongue | Warm blush (`0.86`), slight head lift |
| `talk` | Open, lively | Tracking openness | Deterministic viseme cycle (`small`/`wide`/`open-O`) | Mustache bounce coupled to openness |
| `wink` | Right eye closed curved arc + lash flick; left wider (`1.08`) | Asymmetric playful | Slightly tilted open smile | Head tilt (`-0.11 rad`), blush (`0.90`) |
| `joyClosed` | BOTH eyes closed in happy `^ ^` arcs (`frame_005`) | Cheerfully high arch | Wide beaming open grin | Strongest blush (`1.0`, scale `1.16`) |
| `surprised` | Wide sclera (`1.16`), contracted pupil (`0.78`) | High arched (`+0.030`) | Tall rounded `"O"` mouth | Vertical head stretch (`scaleY = 1.045`) |
| `skeptical` | Upper lid hood lowered on viewer's left, side-eye (`lookX = 0.45`) | One flat low, one raised high | Asymmetric half-smirk | Slight head turn & tilt |
| `determined` | Angled V-narrowed upper lid hoods, focused pupils (`0.86`) | Inward V-furrow (`±0.34 rad`) | Wide clenched/shouting mouth + upper tooth bar | Forward action lean (`rotX = +0.08`) |

- **Blending:** Use `blendExpression(fromName, toName, alpha)` or `evaluateExpressionTimeline(keyframes, t)` for organic eased transitions.
- **Gaze Tracking:** `(lookX, lookY)` shifts iris/pupil/catchlights clamped strictly inside the sclera radius (`maxOffset = 0.0175`).
- **Auto-Blink:** Periodic crisp `~0.14s` blink every `~3.1s` (automatically suppressed during `wink` and `joyClosed`, opt out with `autoBlink: false`).

## 6. Costume Variants (Same Hero Rig)
From `frame_005.png` crowd lineup:
- **Explorer / Host (default):** Striped navy boater hat, purple tunic, orange scarf, cream V-lapel, gold badge.
- **Chef:** Tall puffy white toque, white double-breasted jacket, dark neckerchief.
- **Striped Pajama / Sailor:** Blue-and-white vertical striped tunic, matching flat cap.
- **Knight / Action:** Hero tunic paired with stylized cel-shaded katana or battle axe (`frame_008.png`–`frame_010.png`).

## 7. Three Signature Environment & Lighting Moods (`lib/environments.js`)

Call `createStorybookEnvironment(THREE, { preset })` -> `{ preset, group, lighting, update(t), applyToScene(scene, heroRig) }`:

### Mood A — `makulay-day` (**Makulay**, Vibrant Daylight Default)
- Crisp blue sky dome (`#1F5EC2 -> #4B96F2 -> #D4EAFF`) with soft sun halo, drifting clouds, snow-capped alpine peaks, feathered dirt footpath with stepping stones, weathered wood fences, half-timbered cottages with rafter tails & overflowing flowerboxes, firewood & barrel props, latticed stone windmill with balcony posts, multi-tier oak/pine trees, wildflowers, and sunlit pollen motes.
- `HemisphereLight(0xbbe0ff, 0xa89b78, 1.15)`, sun key `0xfff2d6 (2.6)`, cool fill `0x7db9ff (0.62)`, golden rim `0xffcf70 (3.1)`, hero Fresnel `#FFDC88 (power = 2.15, strength = 0.95)`, fog `0xb5d8fc (18..52)`.

### Mood B — `malambot-night` (**Malambot ang Ilaw**, Cozy Snowy Fairy-Lit Night)
- Reference: `frame_004.png`, `frame_005.png`, `frame_014.png`.
- Starry indigo-violet dusk dome (`#0E142F -> #1F244E -> #4E3B68 -> #C2806E`), glowing moon + halo, twinkling stars, snow-covered ground, sculpted 3D snow blankets + crystalline icicles on cottage eaves, snow-capped fences/windmill, glowing amber frosted windows with local `PointLight` pools, catenary overhead fairy lights with additive glow halos, snowman with scarf & top hat, snow-dusted pines, and falling deterministic snow particles.
- Cool moon key `0xaad4ff (1.45)`, warm window fill `0xffb35a (1.15)`, cyan-ice Fresnel rim `#9BD6FF (power = 2.1, strength = 1.05)`, fog `0x383a66 (15..46)`.

### Mood C — `sunset-fiesta` (Golden-Hour Village Street)
- Reference: `frame_008.png`, `frame_009.png`, `frame_010.png`.
- Magenta-purple to coral-amber sunset sky (`#2D1646 -> #762B5C -> #C95B48 -> #F8BA68`) with low backlit sun disc & golden halo behind the windmill ridge, catenary colorful fiesta **banderitas** swaying in the breeze, vintage glowing wrought-iron streetlamps with additive halos & warm point lights, warm amber cottage windows, and rising golden ember/dust motes.
- Golden key `0xffb866 (2.45)`, violet shadow fill `0x8c5bb0 (0.72)`, fiery orange rim `0xff8a2b (3.4)`, hero Fresnel `#FF9B42 (power = 1.95, strength = 1.1)`, fog `0xc26e58 (15..48)`.

## 8. Camera Grammar (`9:16` Vertical)
- **Lens:** `PerspectiveCamera(38, width / height, 0.1, 120)` — natural storybook telephoto feel that keeps cottage roofs and windmill imposing behind the hero without fisheye distortion.
- **Framing:** Keep full hero (`y = 0` to `1.85`) inside `~55%–68%` of frame height in hero/turnaround shots; ground path & shadow occupy bottom `12%–20%`, leaving headroom for sky/rooftops/titles in top `20%–25%`.
- **Presets:**
  - `front`: `[0, 1.05, 4.25]` -> `[0, 0.96, 0]`
  - `three-quarter`: `[2.3, 1.25, 3.65]` -> `[0, 0.98, 0]`
  - `side`: `[4.1, 1.05, 0.1]` -> `[0, 0.96, 0]`
  - `shot`: Gentle low-angle arc sweeping from `[-0.55, 0.98, 4.45]` to `[0.55, 1.08, 3.65]` looking at `[0, 1.04, 0]`, showcasing both the animated hero and the cottages/windmill depth behind him.

## 9. Caption & Pop Typography Overlay (Post / HTML Layer)
Match the bold viral Tagalog/English pop caption style from `frame_001.png`–`frame_016.png`:
- **Font:** Extra-bold rounded geometric sans (`Fredoka`, `Poppins Black`, `Montserrat ExtraBold`, or `Baloo 2 ExtraBold`).
- **Fill:** Crisp white (`#FFFFFF`) for active spoken word; warm orange-gold gradient (`#FFE26A -> #FF8A2B`) for headline banners.
- **Stroke / Outer Bubble:** Thick dark indigo-navy outline (`#1A102B`, `8–12px` stroke order behind fill) + soft drop shadow (`0 6px 14px rgba(10, 5, 22, 0.55)`).
- **Placement:** Center horizontal, lower third (`y ≈ 72%–78%` from top) for single-word pop captions; scale punch `0.85 -> 1.08 -> 1.0` over `0.12s` on word onset.
