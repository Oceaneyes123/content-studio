import {StoryLayer, type StoryCue} from "../fx/StoryLayer";
import {ExpressionSheet} from "../character/ExpressionSheet";
import React, { useEffect, useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Audio, getInputProps, staticFile, useCurrentFrame, useRemotionEnvironment, useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BlendFunction,
  BloomEffect,
  EffectComposer,
  EffectPass,
  RenderPass,
  ToneMappingEffect,
  ToneMappingMode,
} from "postprocessing";

import { WorldStage, StageSetHandle } from "../world/WorldStage";
import { CameraDirector, ShotSpec, CameraKick } from "../camera/CameraDirector";
import { auditEpisodeScene } from "../camera/linter";
import { ChoreographyStage, ActorTrackSpec } from "../choreo/timeline";
import { TurnaroundSheet } from "../character/TurnaroundSheet";
import { WIND } from "../lighting/shade";
import { HERO_INK, InkPass, NOINK, type InkOptions, noInkFallback } from "../post/ink";
import { LensBlur } from "../post/lensblur";
import { WhipBlurEffect } from "../post/whipblur";
import { GradeEffect, PRESET_GRADES } from "../post/grade";
import { StudioSubtitles, CaptionCard } from "./Subtitles";
import { FxStage, FxCueSpec } from "../fx/fxKit";

export interface EpisodePlanData {
  story?: StoryCue[];
  locationGrades?: Record<string, import("../post/grade").GradeParams>;
  benchmark?: boolean;
  ink?: InkOptions;
  slug: string;
  durationSec: number;
  fps: number;
  shots: ShotSpec[];
  kicks?: CameraKick[];
  actors: ActorTrackSpec[];
  fxCues?: FxCueSpec[];
}

export interface StudioSceneComposerProps {
  plan: EpisodePlanData;
  buildSets: () => StageSetHandle[];
  captions: CaptionCard[];
  audioSrc?: string;
}

function makeNormalizedBloom(): BloomEffect {
  const b = new BloomEffect({
    blendFunction: BlendFunction.ADD,
    intensity: 0.35,
    luminanceThreshold: 0.88,
    luminanceSmoothing: 0.22,
    mipmapBlur: true,
    levels: 6,
    radius: 0.6,
  });
  // Normalize mipmap blur height to 1920 so --scale=0.5 previews and --scale=1.3333 2K exports match identically!
  const mip = b.mipmapBlurPass;
  const origSetSize = mip.setSize.bind(mip);
  mip.setSize = (w: number, h: number) =>
    origSetSize(Math.max(1, Math.round((1920 * w) / Math.max(h, 1))), 1920);
  return b;
}

const _fwd = new THREE.Vector3();

const InnerRigDriver: React.FC<{
  plan: EpisodePlanData;
  buildSets: () => StageSetHandle[];
  frame: number;
  fps: number;
  auditMode?: boolean;
}> = ({ plan, buildSets, frame, fps, auditMode }) => {
  const { gl, camera, scene, size } = useThree();
  const perspCam = camera as THREE.PerspectiveCamera;

  const engine = useMemo(() => {
    const world = new WorldStage();
    const sets = buildSets();
    const allSockets: Record<string, THREE.Object3D> = {};
    for (const s of sets) {
      world.registerSet(s);
      Object.assign(allSockets, s.sockets);
    }
    const camDirector = new CameraDirector(plan.shots, plan.kicks ?? []);
    const choreo = new ChoreographyStage(world.root, plan.actors);
    const fxStage = new FxStage(world.root, plan.fxCues ?? []);
    noInkFallback(world.root);
    return { world, camDirector, choreo, fxStage, allSockets };
  }, [plan, buildSets]);

  const fx = useMemo(() => {
    gl.toneMapping = THREE.NoToneMapping;
    perspCam.layers.enable(NOINK);
    perspCam.layers.enable(HERO_INK);

    const ink = new InkPass(scene, perspCam, plan.ink);
    const dof = new LensBlur({ maxCoC: 24, nearScale: 1.25 });
    const whip = new WhipBlurEffect();
    const bloom = makeNormalizedBloom();
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const grade = new GradeEffect(PRESET_GRADES.bright_day, 1.0);

    const composer = new EffectComposer(gl, {
      multisampling: 4,
      frameBufferType: THREE.HalfFloatType,
    });
    composer.addPass(new RenderPass(scene, perspCam));
    composer.addPass(ink);
    composer.addPass(new EffectPass(perspCam, dof.pre));
    composer.addPass(new EffectPass(perspCam, dof.main));
    composer.addPass(new EffectPass(perspCam, whip));
    composer.addPass(new EffectPass(perspCam, bloom, tone, grade));
    composer.setSize(size.width, size.height);

    return { composer, ink, dof, whip, bloom, grade };
  }, [gl, scene, perspCam, size.width, size.height, plan.ink]);

  useEffect(() => {
    if (auditMode && frame === 0) {
      const report = auditEpisodeScene(
        plan,
        engine.world,
        engine.camDirector,
        engine.choreo,
        engine.allSockets,
        fps
      );
      console.log("SCENE_AUDIT_JSON:" + JSON.stringify(report));
    }
  }, [auditMode, frame, plan, engine, fps]);

  useEffect(() => {
    return () => {
      fx.ink.dispose();
      fx.dof.dispose();
      fx.whip.dispose();
      fx.grade.dispose();
      fx.composer.dispose();
      engine.choreo.dispose();
      engine.fxStage.dispose();
      engine.world.dispose();
    };
  }, [engine, fx]);

  // Deterministic frame-pure synchronous update!
  const tSec = frame / fps;
  WIND.uWindTime.value = tSec; // Auto-tick global wind sway so trees & bunting never freeze!
  scene.fog = engine.world.fog;

  const camState = engine.camDirector.evaluate(tSec, fps);
  const preset = engine.world.applyPreset(
    camState.shot.lightPreset,
    camState.shot.lightPresetEnd,
    camState.shotProgress
  );

  const direction = camState.shot.direction;
  const light = direction?.lighting;
  if (light) {
    const mix = THREE.MathUtils.smootherstep(camState.shotProgress,0,1);
    engine.world.sun.intensity *= THREE.MathUtils.lerp(1,light.key,mix);
    engine.world.hemi.intensity *= THREE.MathUtils.lerp(1,light.fill,mix);
  }
  perspCam.position.copy(camState.pos);
  perspCam.fov = camState.fov;
  perspCam.up.set(Math.sin(camState.roll), Math.cos(camState.roll), 0);
  perspCam.lookAt(camState.target);
  perspCam.updateProjectionMatrix();
  perspCam.updateMatrixWorld();

  const practicals = engine.world.updateFrame(
    camState.shot.setId,
    camState.shot.portalSetId,
    camState.target,
    camState.focusDist,
    tSec,
    frame
  );

  engine.choreo.updateFrame(
    camState.shot.setId,
    camState.shot.portalSetId,
    tSec,
    frame,
    perspCam,
    engine.world.sunDirWorld,
    preset.cardAmbient,
    preset.cardSun,
    preset.cardRim,
    preset.rimStrength * (light?.rim ?? 1),
    practicals,
    engine.allSockets
  );

  engine.fxStage.updateFrame(
    camState.shot.setId,
    camState.shot.portalSetId,
    tSec,
    perspCam,
    engine.choreo.actors,
    engine.allSockets
  );

  noInkFallback(engine.world.root);

  // Project focus distance cleanly along view axis
  perspCam.getWorldDirection(_fwd);
  fx.dof.focus = Math.max(0.4, camState.focusDist);
  const follow = direction?.focusOn;
  if (follow) {
    const subject = "actor" in follow
      ? engine.choreo.actors.find(a=>a.spec.character.id===follow.actor && a.root.visible)?.headWorldPos
      : engine.world.sets.get(camState.shot.setId)?.sockets[follow.socket]?.getWorldPosition(new THREE.Vector3());
    if (!subject) throw Error("Missing focus subject in shot " + camState.shot.id);
    fx.dof.focus = Math.max(.4,subject.clone().sub(perspCam.position).dot(_fwd));
  }
  const aperture = direction?.optics?.aperture;
  fx.dof.cInf = aperture ? THREE.MathUtils.clamp(camState.dofBlur*2.8/aperture,0,24) : camState.dofBlur;
  fx.whip.dir = camState.whipBlurVec;
  fx.bloom.intensity = preset.bloomIntensity;
  fx.grade.set(
    plan.locationGrades?.[camState.shot.setId] ?? PRESET_GRADES[camState.shot.lightPreset],
    camState.shot.lightPresetEnd ? PRESET_GRADES[camState.shot.lightPresetEnd] : undefined,
    camState.shotProgress
  );

  useFrame((_, delta) => {
    fx.composer.setSize(size.width, size.height);
    if (!plan.benchmark) return fx.composer.render(delta);
    const reset = gl.info.autoReset;
    gl.info.autoReset = false;
    gl.info.reset();
    try {
      fx.composer.render(delta);
      console.log("FRAME_STATS:"+JSON.stringify({...gl.info.render,...gl.info.memory,frame}));
    } finally {
      gl.info.autoReset = reset;
    }
  }, 1);

  return <primitive object={engine.world.root} dispose={null} />;
};

/**
 * Canonical single-canvas Studio Scene Composer:
 *  - Zero XFADE dual-canvas opacity dissolves (prevents ghosting & halves transition VRAM/GPU cost)
 *  - Imperative postprocessing chain matching InkPass + LensBlur + WhipBlur + Normalized Bloom + Grade
 *  - Dynamic camera subtitle safe-zone routing
 */
export const StudioSceneComposer: React.FC<StudioSceneComposerProps> = ({
  plan,
  buildSets,
  captions,
  audioSrc,
}) => {
  const frame = useCurrentFrame();
  const { width, height, fps } = useVideoConfig();
  const { isPlayer } = useRemotionEnvironment();
  const inputProps: { auditMode?: "audit" | "turnaround" | "expressions"; actorId?: string } | undefined =
    isPlayer ? undefined : getInputProps();

  const camDirector = useMemo(
    () => new CameraDirector(plan.shots, plan.kicks ?? []),
    [plan.shots, plan.kicks]
  );

  if (inputProps?.auditMode === "expressions") {
    const actor = inputProps.actorId ? plan.actors.find(a => a.character.id === inputProps.actorId) : plan.actors[0];
    if (!actor) throw Error("Select a valid actorId for the expression sheet");
    return <ExpressionSheet actor={actor.character}/>;
  }

  if (inputProps?.auditMode === "turnaround") {
    return <TurnaroundSheet actors={plan.actors} title={`${plan.slug.toUpperCase()} — TURNAROUND SHEET`} />;
  }

  const subtitleTop = camDirector.evaluate(frame / fps, fps).subtitleTopPercent;

  return (
    <AbsoluteFill style={{ backgroundColor: "#0e0b16" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows
        gl={{
          antialias: false,
          stencil: false,
          powerPreference: "high-performance",
          toneMappingExposure: 1.0,
        }}
        camera={{ fov: 36, near: 0.2, far: 1200 }}
      >
        <InnerRigDriver
          plan={plan}
          buildSets={buildSets}
          frame={frame}
          fps={fps}
          auditMode={inputProps?.auditMode === "audit"}
        />
      </ThreeCanvas>
      {plan.story && <StoryLayer cues={plan.story} frame={frame} fps={fps}/>}
      <StudioSubtitles cards={captions} topPercent={subtitleTop} />
      {audioSrc ? <Audio src={staticFile(audioSrc)} /> : null}
    </AbsoluteFill>
  );
};
