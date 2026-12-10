// Shared R3F post-processing composer:
// RenderPass -> InkPass (3-tier outline) -> LensBlur (pre + main) -> WhipBlurEffect -> Bloom -> PBR Neutral ToneMapping -> GradeEffect -> [GrainEffect]
import React, { useEffect, useMemo } from "react";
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
import * as THREE from "three";
import { GradeEffect, GRADES, gradeFor } from "./grade";
import { HERO_INK, InkPass, NOINK, noInkFallback } from "./ink";
import { GrainEffect, LensBlur } from "./lensblur";
import type { LightMode } from "./lights";
import { WhipBlurEffect } from "./whipblur";

export type SceneComposerProps = {
  light: LightMode;
  focus?: number;
  cInf?: number;
  maxCoC?: number;
  nearScale?: number;
  bloomIntensity?: number;
  whip?: [number, number] | THREE.Vector2;
  grain?: number;
  gradeAmount?: number;
  noInkRoot?: THREE.Object3D | null;
  children?: React.ReactNode;
};

export const SceneComposer: React.FC<SceneComposerProps> = ({
  light,
  focus = 8.5,
  cInf = 4.5,
  maxCoC = 24,
  nearScale = 1.2,
  bloomIntensity = 0.5,
  whip = [0, 0],
  grain = 0,
  gradeAmount,
  noInkRoot,
  children,
}) => {
  const { gl, camera, scene, size } = useThree();

  const fx = useMemo(() => {
    gl.toneMapping = THREE.NoToneMapping;
    camera.layers.enable(NOINK);
    camera.layers.enable(HERO_INK);

    const ink = new InkPass(scene, camera as THREE.PerspectiveCamera);
    const lens = new LensBlur({ maxCoC, nearScale });
    const whipFx = new WhipBlurEffect();
    const bloom = new BloomEffect({
      blendFunction: BlendFunction.ADD,
      intensity: bloomIntensity,
      luminanceThreshold: 1.0,
      luminanceSmoothing: 0.2,
      mipmapBlur: true,
      levels: 6,
      radius: 0.6,
    });
    const tone = new ToneMappingEffect({ mode: ToneMappingMode.NEUTRAL });
    const grade = new GradeEffect(GRADES.day, 1);
    const grainFx = new GrainEffect({ amount: 0 });

    const composer = new EffectComposer(gl, {
      multisampling: 4,
      frameBufferType: THREE.HalfFloatType,
    });
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(ink);
    composer.addPass(new EffectPass(camera, lens.pre));
    composer.addPass(new EffectPass(camera, lens.main));
    composer.addPass(new EffectPass(camera, whipFx));
    composer.addPass(new EffectPass(camera, bloom, tone, grade, grainFx));
    composer.setSize(size.width, size.height);
    return { composer, ink, lens, whipFx, grade, grainFx };
  }, [gl, camera, scene, size.width, size.height, maxCoC, nearScale, bloomIntensity]);

  useEffect(() => () => {
    fx.ink.dispose();
    fx.lens.dispose();
    fx.composer.dispose();
  }, [fx]);

  fx.lens.focus = focus;
  fx.lens.cInf = cInf;
  fx.whipFx.dir = whip;
  gradeFor(fx.grade, light);
  if (gradeAmount !== undefined) fx.grade.amount = gradeAmount;
  fx.grainFx.amount = grain;
  if (noInkRoot) noInkFallback(noInkRoot);

  useFrame((_, delta) => {
    fx.composer.setSize(size.width, size.height);
    fx.composer.render(delta);
  }, 1);

  return <>{children}</>;
};
