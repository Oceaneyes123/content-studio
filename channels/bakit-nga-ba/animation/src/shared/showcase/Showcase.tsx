// Visual verification showcase for the shared 3D graphics, character rig, 3-tier ink, lighting & subtitle kit.
// Frame 0: sunlit daytime village; Frame 45: golden-hour lanterns; Frame 75: night scene with moonlight & subtitles.
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useThree } from "@react-three/fiber";
import { Batch } from "../batch";
import { Actor, addActor, type CamInfo, Fx, type Place, Pool } from "../cast";
import { roughGroundGeo, terrainHillGeo } from "../geo";
import { markHeroInk, NOINK } from "../ink";
import { LIGHTS, LOOK, type LightMode } from "../lights";
import { cloudHD } from "../paint";
import {
  addArchitecturalBuilding,
  addBanderitas,
  addBambooFence,
  addClayJar,
  addCrate,
  addDetailedPalm,
  addHorizonBackdrop,
  addKarstCluster,
  addLanternPost,
  addLayeredTree,
  addPropShadow,
  addWorkbenchClutter,
  addWovenBasket,
  createAmbientParticles,
  makeDefaultPropsPalette,
  scatterGround,
} from "../props";
import { SceneComposer } from "../SceneComposer";
import { CHAR, TONE, untone, WIND } from "../shade";
import { type CaptionCue, Subtitles } from "../Subtitles";
import { filipino, FISHERMAN, fxExclaim, fxSparkle } from "../toon";
import { createWaterPlane } from "../water";

export const SHOWCASE_FRAMES = 90;

const CUES: CaptionCue[] = [
  { from: 0.0, to: 1.0, text: "SUNLIT VILLAGE WORKSHOP", emphasisWords: ["WORKSHOP"] },
  { from: 1.0, to: 2.0, text: "GOLDEN HOUR LANTERNS", emphasisWords: ["GOLDEN"] },
  { from: 2.0, to: 3.0, text: "STARLIT COASTAL BREEZE", emphasisWords: ["STARLIT"] },
];

const SKY_V = /* glsl */ `
varying vec3 vDir;
void main() {
  vec4 w = modelMatrix * vec4(position, 1.0);
  vDir = w.xyz - cameraPosition;
  gl_Position = projectionMatrix * viewMatrix * w;
}`;

const SKY_F = /* glsl */ `
uniform vec3 uC[5];
uniform float uE[5];
uniform vec3 uSun;
uniform vec3 uSunCol;
varying vec3 vDir;
void main() {
  vec3 d = normalize(vDir);
  float el = degrees(asin(clamp(d.y, -1.0, 1.0)));
  vec3 col = uC[0];
  for (int i = 1; i < 5; i++) col = mix(col, uC[i], smoothstep(uE[i - 1], uE[i], el));
  float sd = max(dot(d, uSun), 0.0);
  col += uSunCol * (smoothstep(0.9978, 0.9994, sd) + 0.14 * pow(sd, 22.0));
  gl_FragColor = vec4(col, 1.0);
}`;

function modeForFrame(f: number): LightMode {
  if (f < 30) return "day";
  if (f < 60) return "golden";
  return "night";
}

class ShowcaseWorld {
  root = new THREE.Group();
  skyMat: THREE.ShaderMaterial;
  skyMesh: THREE.Mesh;
  sun = new THREE.DirectionalLight(0xfff3e0, 2.8);
  hemi = new THREE.HemisphereLight(0xdcecff, 0xb49a78, 0.55);
  clouds: { mesh: THREE.Mesh; mat: THREE.MeshBasicMaterial; seed: number }[] = [];
  cloudMaps: Record<LightMode, THREE.Texture[]>;
  water = createWaterPlane(240, 140, 0, -0.05, -78, { foamStrength: 0.45, nearTile: 8, farTile: 36 });
  dust: ReturnType<typeof createAmbientParticles>;
  fireflies: ReturnType<typeof createAmbientParticles>;
  lanternBeam: THREE.Mesh | null = null;
  fog = new THREE.Fog("#b8d0ec", 25, 300);

  pool = new Pool();
  actors = [new Actor(this.pool), new Actor(this.pool)];
  fxCard = new Fx();

  constructor() {
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      uniforms: {
        uC: { value: Array.from({ length: 5 }, () => new THREE.Color()) },
        uE: { value: [0, 3, 8, 16, 40] },
        uSun: { value: new THREE.Vector3(0.4, 0.6, -0.7).normalize() },
        uSunCol: { value: new THREE.Color(0x000000) },
      },
      vertexShader: SKY_V,
      fragmentShader: SKY_F,
    });
    this.skyMesh = new THREE.Mesh(new THREE.SphereGeometry(720, 32, 20), this.skyMat);
    this.skyMesh.layers.set(NOINK);
    this.skyMesh.frustumCulled = false;
    this.root.add(this.skyMesh);

    this.sun.castShadow = true;
    this.sun.shadow.mapSize.set(2048, 2048);
    this.sun.shadow.camera.near = 1;
    this.sun.shadow.camera.far = 160;
    const d = 28;
    Object.assign(this.sun.shadow.camera, { left: -d, right: d, top: d, bottom: -d });
    this.root.add(this.sun, this.sun.target, this.hemi);

    this.cloudMaps = {
      day: [1, 2, 3, 4].map((k) => cloudHD(k, LOOK.day.cloud)),
      golden: [1, 2, 3, 4].map((k) => cloudHD(k, LOOK.golden.cloud)),
      interior: [1, 2, 3, 4].map((k) => cloudHD(k, LOOK.interior.cloud)),
      night: [1, 2, 3, 4].map((k) => cloudHD(k, LOOK.night.cloud)),
    };
    const spots: [number, number, number, number][] = [
      [-26, 26, -88, 26],
      [24, 28, -96, 28],
      [-55, 32, -120, 32],
      [58, 30, -110, 30],
    ];
    spots.forEach(([cx, cy, cz, w], idx) => {
      const mat = new THREE.MeshBasicMaterial({
        map: this.cloudMaps.day[idx % 4],
        transparent: true,
        depthWrite: false,
        fog: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, w * 0.5), mat);
      mesh.position.set(cx, cy, cz);
      mesh.layers.set(NOINK);
      this.root.add(mesh);
      this.clouds.push({ mesh, mat, seed: idx });
    });

    this.root.add(this.water.mesh);

    const pal = makeDefaultPropsPalette();
    const b = new Batch();
    const heroBatch = new Batch();

    // Foreground ground: undulating grass meadow, sculpted sandy shoreline, and rough dirt village road
    const hillGeo = terrainHillGeo(
      50,
      24,
      24,
      12,
      (x, z) => (z < -6 ? -0.18 : Math.sin(x * 0.18) * 0.05 + Math.cos(z * 0.25) * 0.03),
      3.5,
    );
    b.add(hillGeo, pal.grass, { uvMode: "preserve", tr: (g) => g.translate(0, -0.02, 2) });
    b.add(roughGroundGeo(90, 9.5, 28, 8, 0.08, 3, 2.6), pal.sand, {
      uvMode: "preserve",
      tr: (g) => g.translate(0, 0.01, -9.2),
    });
    b.add(roughGroundGeo(4.4, 15, 10, 22, 0.035, 7, 2.2), pal.dirt, {
      uvMode: "preserve",
      tr: (g) => g.rotateY(0.08).translate(0.2, 0.045, 2.2),
    });

    // Left: coral-stone village house with lit capiz windows, bamboo fence, plus hero-ink foreground props
    addArchitecturalBuilding(b, pal, {
      x: -3.2,
      y: 0,
      z: -2.4,
      w: 4.8,
      h: 3.1,
      d: 3.6,
      ry: 0.32,
      style: "coral",
      litWindows: true,
      door: true,
    });
    addBambooFence(b, pal, -6.4, 0.8, -1.6, 0.6, 0, 1.0);

    // Foreground hero props receive 1.85x stronger outlines via HERO_INK
    addCrate(heroBatch, pal, -2.1, 0, 0.5, 0.72, 0.25);
    addClayJar(heroBatch, pal, -1.25, 0, 0.2, 1.0);
    addWovenBasket(heroBatch, pal, -1.35, 0, 1.15, 0.95, pal.leaves[2]);
    addPropShadow(this.root, -2.1, 0, 0.5, 0.65, 0.65);
    addPropShadow(this.root, -1.25, 0, 0.2, 0.45, 0.45);
    addPropShadow(this.root, -1.35, 0, 1.15, 0.45, 0.45);

    // Right: bahay-kubo workshop stall + workbench with clutter + karst cliff & palm/tree
    addArchitecturalBuilding(b, pal, {
      x: 3.6,
      y: 0,
      z: -3.4,
      w: 3.6,
      h: 2.5,
      d: 3.0,
      ry: -0.36,
      style: "bahayKubo",
      litWindows: false,
      door: true,
    });
    b.box(pal.wood, 1.65, 0.1, 0.95, 2.1, 0.82, 0.75, -0.2, 0, { tile: 1.5 });
    for (const lx of [-0.68, 0.68]) {
      for (const lz of [-0.36, 0.36]) {
        b.box(pal.darkWood, 0.1, 0.8, 0.1, 2.1 + lx * 0.96, 0.4, 0.75 + lz * 0.96, -0.2);
      }
    }
    addWorkbenchClutter(heroBatch, pal, 2.1, 0.87, 0.75, 42);
    addPropShadow(this.root, 2.1, 0, 0.75, 1.1, 0.75);

    addKarstCluster(b, pal, 5.8, 0, -7.2, 5.2, 4.4, 3.6, 17, true);
    addDetailedPalm(b, pal, -5.2, 0, -6.2, 4.8, 0.22, 11);
    addDetailedPalm(b, pal, 4.4, 0, -5.4, 4.4, 0.25, 23);
    addLayeredTree(b, pal, -6.4, 0, -2.8, 3.4, 31);

    this.lanternBeam = addLanternPost(b, pal, this.root, -1.45, 0, -0.85, 2.6, true, 0xffd680).beam;
    addBanderitas(b, pal, [-1.45, 2.45, -0.85], [2.4, 2.45, -2.0], 0.42);

    scatterGround(
      b,
      pal,
      { x0: -7.5, x1: 7.5, z0: -6.0, z1: 4.5, y: 0 },
      {
        count: 65,
        kinds: ["tuft", "flower", "pebble"],
        seed: 77,
        avoid: [
          { x: 0.2, z: 1.5, r: 1.9 },
          { x: -3.2, z: -2.4, r: 2.9 },
          { x: 3.6, z: -3.4, r: 2.4 },
          { x: 2.1, z: 0.75, r: 1.2 },
        ],
      },
    );
    scatterGround(
      b,
      pal,
      { x0: -9, x1: 9, z0: -11.5, z1: -6.5, y: 0.05 },
      { count: 24, kinds: ["pebble", "driftwood", "reed"], seed: 91 },
    );

    addHorizonBackdrop(b, pal, [0, -0.1, -34], {
      radius: 105,
      hills: 9,
      trees: 16,
      islets: false,
      seed: 55,
    });

    b.flush(this.root);

    const heroGroup = new THREE.Group();
    heroBatch.flush(heroGroup);
    markHeroInk(heroGroup);
    this.root.add(heroGroup);

    for (const a of this.actors) this.root.add(a.card, a.shd);
    this.root.add(this.fxCard.mesh);

    this.dust = createAmbientParticles(
      this.root,
      16,
      { x0: -3.5, x1: 3.5, y0: 0.6, y1: 3.4, z0: -4.5, z1: 2.5 },
      "dust",
      5,
    );
    this.fireflies = createAmbientParticles(
      this.root,
      20,
      { x0: -3.5, x1: 2.5, y0: 0.5, y1: 3.0, z0: -4.5, z1: 1.5 },
      "firefly",
      9,
    );
  }

  dispose() {
    this.pool.dispose();
  }

  update(f: number, cam: THREE.PerspectiveCamera, scene: THREE.Scene) {
    const mode = modeForFrame(f);
    const t = f / 30;
    const P = LIGHTS[mode];
    const K = LOOK[mode];

    if (mode === "day") {
      cam.position.set(0.2, 2.45, 9.6);
      cam.lookAt(0.1, 1.35, -1.0);
    } else if (mode === "golden") {
      cam.position.set(2.25, 2.05, 6.4);
      cam.lookAt(-0.35, 1.35, -1.0);
    } else {
      cam.position.set(-1.55, 2.0, 6.6);
      cam.lookAt(0.35, 1.32, -1.0);
    }
    cam.fov = 38;
    cam.near = 0.2;
    cam.far = 1500;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();

    const fwd = new THREE.Vector3();
    cam.getWorldDirection(fwd);
    const right = new THREE.Vector3().crossVectors(fwd, new THREE.Vector3(0, 1, 0)).normalize();
    const az = THREE.MathUtils.degToRad(P.az);
    const el = THREE.MathUtils.degToRad(P.el);
    const sunDir = new THREE.Vector3()
      .addScaledVector(fwd, Math.cos(az) * Math.cos(el))
      .addScaledVector(right, Math.sin(az) * Math.cos(el))
      .addScaledVector(new THREE.Vector3(0, 1, 0), Math.sin(el))
      .normalize();

    this.sun.position.copy(sunDir).multiplyScalar(120);
    this.sun.target.position.set(0, 0, -2);
    this.sun.color.set(P.sunCol);
    this.sun.intensity = P.sunI;
    this.sun.shadow.bias = P.bias;
    this.sun.shadow.normalBias = P.normalBias;
    this.hemi.color.set(P.sky);
    this.hemi.groundColor.set(P.ground);
    this.hemi.intensity = P.hemiI;

    TONE.uLitCol.value.set(...P.lit);
    TONE.uShadeCol.value.set(...P.shade);
    TONE.uShadeLift.value.set(...P.lift);
    TONE.uLambert.value = P.lambert;
    TONE.uSideK.value = P.sideK;
    TONE.uTerm.value = P.term;
    TONE.uBounce.value.set(...K.bounce);
    TONE.uSat.value = K.sat;

    WIND.uWindTime.value = t;
    WIND.uWindStrength.value = mode === "night" ? 1.25 : 1.0;

    CHAR.uCharTint.value.set(...P.charTint);
    CHAR.uCharShade.value = P.charShade;
    CHAR.uGrad.value = P.charGrad;
    CHAR.uBodyGrad.value = P.bodyGrad;
    CHAR.uSideTint.value.set(...P.sideTint);

    const su = this.skyMat.uniforms;
    K.sky.c.forEach((hex, i) => untone(hex, su.uC.value[i]));
    su.uE.value = K.sky.e;
    su.uSun.value.copy(sunDir);
    untone(P.sunDisc, su.uSunCol.value);
    this.skyMesh.position.copy(cam.position);

    untone(P.fog, this.fog.color);
    this.fog.near = P.fogNear;
    this.fog.far = P.fogFar;
    scene.fog = this.fog;
    scene.background = null;

    this.clouds.forEach((cl, idx) => {
      cl.mat.map = this.cloudMaps[mode][idx % 4];
      cl.mesh.lookAt(cam.position.x, cl.mesh.position.y, cam.position.z);
    });

    this.water.water.update(mode, t);
    if (this.lanternBeam) this.lanternBeam.visible = mode === "golden" || mode === "night";
    this.dust.group.visible = mode === "day";
    this.fireflies.group.visible = mode === "golden" || mode === "night";
    this.dust.update(t);
    this.fireflies.update(t);

    // Character billboards & comic accent FX
    const camInfo: CamInfo = { pos: cam.position, right, sun: this.sun.position };
    const places: Place[] = [];
    const villager = filipino(2);
    addActor(places, "villager", villager, 0.85, 0.04, 1.35, mode === "night" ? "shock" : "laugh", -1, camInfo, {
      wave: 0.72,
    }, 0.03, 0.92);
    addActor(places, "fisher", FISHERMAN, -0.45, 0.04, 1.55, "grin", 1, camInfo, {
      lift: 0.35,
    }, -0.02, 0.92);
    places.forEach((p, idx) => this.actors[idx]?.place(this.pool, p, camInfo));

    if (mode === "night") {
      const sp = Math.round(((t * 1.4) % 1) * 12) / 12;
      this.fxCard.place(
        this.pool,
        {
          key: `spark:${sp.toFixed(2)}`,
          cw: 256,
          ch: 256,
          draw: (p) => fxSparkle(p, sp),
          x: 1.12,
          y: 2.38,
          z: 1.35,
          w: 0.44,
          h: 0.44,
        },
        camInfo,
      );
    } else {
      this.fxCard.place(
        this.pool,
        {
          key: "exclaim",
          cw: 256,
          ch: 256,
          draw: (p) => fxExclaim(p),
          x: 1.12,
          y: 2.4,
          z: 1.35,
          w: 0.38,
          h: 0.38,
        },
        camInfo,
      );
    }
  }
}

const Inner: React.FC = () => {
  const f = useCurrentFrame();
  const { camera, scene } = useThree();
  const world = useMemo(() => new ShowcaseWorld(), []);
  const mode = modeForFrame(f);

  useEffect(() => () => world.dispose(), [world]);

  world.update(f, camera as THREE.PerspectiveCamera, scene);

  return (
    <SceneComposer light={mode} focus={8.2} cInf={4.5} noInkRoot={world.root}>
      <primitive object={world.root} dispose={null} />
    </SceneComposer>
  );
};

export const ShowcaseShort: React.FC = () => (
  <AbsoluteFill style={{ background: "#b8d0ec" }}>
    <ThreeCanvas
      width={1080}
      height={1920}
      shadows
      gl={{ antialias: false, stencil: false, powerPreference: "high-performance", toneMappingExposure: 1.0 }}
      camera={{ fov: 38, near: 0.2, far: 1500 }}
    >
      <Inner />
    </ThreeCanvas>
    <Subtitles cues={CUES} />
  </AbsoluteFill>
);
