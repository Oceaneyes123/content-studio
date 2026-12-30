/**
 * Urban Clay Diorama — 30-Second Vertical 9:16 Demo Reel (720×1280 @ 30fps, 900 frames).
 * 4-Act continuous-motion mini-story across ALL 4 upgraded environments:
 *   Act 1 ( 0.0 –  7.5s): barangay-court-street (kids basketball → sidewalk maintenance)
 *   Act 2 ( 7.5 – 15.0s): diorama-cutaway (Sponge City cutaway + rising cyan cistern water)
 *   Act 3 (15.0 – 21.5s): filipino-home-interior (warm cozy family dinner conversation)
 *   Act 4 (21.5 – 30.0s): creator-desk-night (Manila skyway drone → creator desk + finale banner)
 */

import { createUrbanClayCharacter, buildBasketballProp } from '../skills/urban-clay-diorama/lib/character.js';
import { createUrbanClayEnvironment } from '../skills/urban-clay-diorama/lib/environments.js';
import { createHoloRing, createHudCard } from '../skills/urban-clay-diorama/lib/graphics.js';
import { evaluateExpressionTimeline } from '../skills/urban-clay-diorama/lib/expressions.js';

function clamp01(v) {
  return Math.max(0, Math.min(1, v));
}

function easeInOut(u) {
  const x = clamp01(u);
  return x * x * (3 - 2 * x);
}

function lerp(a, b, u) {
  return a + (b - a) * u;
}

function lerpVec(out, a, b, u) {
  out.set(lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u));
  return out;
}

export function createScene({ THREE, width, height }) {
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 120);
  const tmpLook = new THREE.Vector3();

  // ---------------- ACT 1: barangay-court-street ----------------
  const envCourt = createUrbanClayEnvironment(THREE, { preset: 'barangay-court-street', seed: 1042 });

  const heroKid = createUrbanClayCharacter(THREE, {
    age: 'child', gender: 'male', skinTone: 0xd89a68, hairStyle: 'bangs-tuft',
    shirtColor: 0xf2d25b, pantsColor: 0x2f9e8f, pantsStyle: 'shorts',
    footwear: 'tsinelas', shoeColor: 0x2d77b8, materials: envCourt.matLib,
  });
  heroKid.root.position.set(-0.75, 0.01, -0.35);
  envCourt.group.add(heroKid.root);

  const friendKid = createUrbanClayCharacter(THREE, {
    age: 'child', gender: 'male', skinTone: 0xc98a58, hairStyle: 'bangs-tuft',
    shirtColor: 0xd44e46, pantsColor: 0x24344d, pantsStyle: 'shorts',
    footwear: 'tsinelas', shoeColor: 0x2d77b8, materials: envCourt.matLib,
  });
  friendKid.root.position.set(-1.55, 0.01, -2.05);
  friendKid.root.rotation.y = 0.34;
  envCourt.group.add(friendKid.root);

  const ballRadius = 0.135;
  const basketball = buildBasketballProp(THREE, envCourt.matLib, ballRadius);
  envCourt.group.add(basketball);
  const ballShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(0.42, 0.42),
    envCourt.matLib.contactShadowMat
  );
  ballShadow.rotation.x = -Math.PI / 2;
  envCourt.group.add(ballShadow);

  const holoRing = createHoloRing(THREE, { radius: 1.5, color: 0x4ce0ff });
  holoRing.position.set(-0.75, 0.018, -0.35);
  envCourt.group.add(holoRing);

  const worker1 = createUrbanClayCharacter(THREE, {
    age: 'adult', gender: 'male', skinTone: 0xc98a58, hairStyle: 'short-crop',
    hat: 'hardhat-yellow', shirtColor: 0xcfe041, pantsColor: 0x3b3530,
    pantsStyle: 'pants', footwear: 'sneakers', prop: 'clipboard',
    materials: envCourt.matLib,
  });
  worker1.root.position.set(2.92, 0.14, -1.65);
  worker1.root.rotation.y = 0.14;
  envCourt.group.add(worker1.root);

  const worker2 = createUrbanClayCharacter(THREE, {
    age: 'adult', gender: 'male', skinTone: 0xd89a68, hairStyle: 'short-crop',
    hat: 'hardhat-white', shirtColor: 0xcfe041, pantsColor: 0x34465d,
    pantsStyle: 'pants', footwear: 'sneakers', prop: 'rake',
    materials: envCourt.matLib,
  });
  worker2.root.position.set(4.82, 0.0, 0.25);
  worker2.root.rotation.y = -0.34;
  envCourt.group.add(worker2.root);

  const drainHud = createHudCard(THREE, {
    title: 'MAAYOS NA DRAINAGE',
    subtitle: 'Regular na maintenance',
    badge: 'icon',
    width: 2.05,
    height: 0.48,
  });
  drainHud.position.set(3.85, 2.72, -0.9);
  envCourt.group.add(drainHud);

  // ---------------- ACT 2: diorama-cutaway ----------------
  const envCut = createUrbanClayEnvironment(THREE, { preset: 'diorama-cutaway', seed: 202 });
  const spongeHud = createHudCard(THREE, {
    title: 'KONSEPTO: SPONGE CITY',
    accentHex: '#F2C94C',
    dashedBorder: true,
    width: 2.72,
    height: 0.49,
  });
  spongeHud.position.set(0.0, 3.25, 0.0);
  envCut.group.add(spongeHud);

  // ---------------- ACT 3: filipino-home-interior ----------------
  const envHome = createUrbanClayEnvironment(THREE, { preset: 'filipino-home-interior', seed: 303 });

  const dad = createUrbanClayCharacter(THREE, {
    age: 'adult', gender: 'male', skinTone: 0xc98a58, hairStyle: 'parted',
    shirtStyle: 'polo', shirtColor: 0x7bb8dc, pantsColor: 0x24344d,
    watch: true, prop: 'spoon', materials: envHome.matLib,
  });
  dad.root.position.set(-0.78, 0.0, -0.36);
  dad.root.rotation.y = 0.68;
  envHome.group.add(dad.root);

  const famKid = createUrbanClayCharacter(THREE, {
    age: 'child', gender: 'male', skinTone: 0xd89a68, hairStyle: 'bangs-tuft',
    shirtColor: 0xf2d25b, pantsColor: 0x2f9e8f, pantsStyle: 'shorts',
    materials: envHome.matLib,
  });
  famKid.root.position.set(0.0, 0.18, -0.92);
  envHome.group.add(famKid.root);

  const mom = createUrbanClayCharacter(THREE, {
    age: 'adult', gender: 'female', skinTone: 0xe0a676, hairStyle: 'top-bun',
    shirtColor: 0xe88284, shirtTrimColor: 0x241f1d, pantsColor: 0x3b4856,
    earrings: true, showLashes: true, materials: envHome.matLib,
  });
  mom.root.position.set(0.78, 0.0, -0.36);
  mom.root.rotation.y = -0.68;
  envHome.group.add(mom.root);

  // ---------------- ACT 4: creator-desk-night ----------------
  const envDesk = createUrbanClayEnvironment(THREE, { preset: 'creator-desk-night', seed: 404 });

  const creator = createUrbanClayCharacter(THREE, {
    age: 'adult', gender: 'male', skinTone: 0xd89a68, hairStyle: 'short-crop',
    shirtColor: 0x2b2d33, pantsColor: 0xa3a098, armCast: true,
    withContactShadow: false, materials: envDesk.matLib,
  });
  creator.root.position.set(0.35, 0.02, 1.02);
  creator.root.rotation.y = Math.PI;
  envDesk.group.add(creator.root);

  const envs = [envCourt, envCut, envHome, envDesk];
  for (const e of envs) scene.add(e.group);

  // Expression timelines
  const kidAct1Expr = [
    { t: 0.0, expr: 'laugh' },
    { t: 1.6, expr: 'happy' },
    { t: 2.8, expr: 'laugh' },
    { t: 4.0, expr: 'happy' },
  ];
  const dadExpr = [
    { t: 15.0, expr: 'happy' },
    { t: 15.8, expr: 'talk' },
    { t: 17.6, expr: 'happy' },
    { t: 19.6, expr: 'laugh' },
  ];
  const famKidExpr = [
    { t: 15.0, expr: 'laugh' },
    { t: 17.2, expr: 'happy' },
    { t: 18.4, expr: 'talk' },
    { t: 20.2, expr: 'laugh' },
  ];
  const momExpr = [
    { t: 15.0, expr: 'happy' },
    { t: 16.9, expr: 'happy' },
    { t: 18.6, expr: 'happy' },
    { t: 19.8, expr: 'talk' },
  ];

  function renderAt(t = 0) {
    const time = Math.max(0, Math.min(30.0, t));

    const act = time < 7.5 ? 0 : time < 15.0 ? 1 : time < 21.5 ? 2 : 3;
    envs.forEach((e, i) => {
      e.group.visible = i === act;
    });
    envs[act].applyToScene(scene);

    if (act === 0) {
      // ACT 1: barangay-court-street — single unbroken camera glide from kids to maintenance workers
      envCourt.update(time);
      holoRing.userData.update(time);

      // Kids basketball bounce & acting
      const bounce = Math.abs(Math.sin(time * 4.5));
      const ballY = ballRadius + 0.01 + bounce * 0.5;
      basketball.position.set(-0.62, ballY, 0.04);
      basketball.rotation.x = time * 5.0;
      ballShadow.position.set(-0.62, 0.015, 0.04);
      const bs = 1.0 - bounce * 0.35;
      ballShadow.scale.set(bs, bs, 1);

      const bob = Math.sin(time * 4.5) * 0.025;
      heroKid.setPose({
        hipY: heroKid.hipHeight - 0.03 + bob,
        spineRot: [0.09, Math.sin(time * 2.1) * 0.09, 0.03],
        headRot: [-0.05, Math.sin(time * 1.4) * 0.14, -0.04],
        rightShoulder: [-0.56 - bounce * 0.22, 0, 0.26],
        rightElbow: [-0.72 + bounce * 0.28, 0, 0],
        leftShoulder: [-0.28, 0, -0.68 - Math.sin(time * 2.5) * 0.18],
        leftElbow: [-0.35, 0, 0],
        leftHip: [-0.24, 0, -0.04], leftKnee: [0.3, 0, 0],
        rightHip: [0.18, 0, 0.05], rightKnee: [0.22, 0, 0],
      });
      heroKid.applyExpression(evaluateExpressionTimeline(kidAct1Expr, time), time, { autoBlink: true, blinkOffset: 0.9 });

      const run = Math.sin(time * 5.4);
      friendKid.setPose({
        hipY: friendKid.hipHeight - 0.02 + Math.abs(run) * 0.03,
        spineRot: [0.12, -run * 0.12, 0],
        rightShoulder: [-0.48 + run * 0.42, 0, 0.4], rightElbow: [-0.5, 0, 0],
        leftShoulder: [-0.48 - run * 0.42, 0, -0.4], leftElbow: [-0.5, 0, 0],
        leftHip: [run * 0.38, 0, 0], leftKnee: [Math.max(0, -run) * 0.5, 0, 0],
        rightHip: [-run * 0.38, 0, 0], rightKnee: [Math.max(0, run) * 0.5, 0, 0],
      });
      friendKid.applyExpression('happy', time, { blinkOffset: 1.8 });

      // Maintenance workers animated nodding + rhythmic leaf raking
      const nod = Math.sin(time * 2.8) * 0.08;
      worker1.setPose({
        headRot: [0.06 + nod, -0.14 + Math.sin(time * 1.1) * 0.08, 0],
        leftShoulder: [-0.52, 0, -0.2], leftElbow: [-1.1, 0.2, 0.4],
        rightShoulder: [-0.62, 0, 0.18], rightElbow: [-1.05, -0.22, -0.35],
      });
      worker1.applyExpression('happy', time, { blinkOffset: 0.5 });

      const sweep = Math.sin(time * 3.8) * 0.16;
      worker2.setPose({
        spineRot: [0.18 + Math.abs(sweep) * 0.08, -0.16 + sweep * 0.45, 0],
        headRot: [0.16, 0.08 - sweep * 0.2, 0],
        rightShoulder: [-0.72 + sweep * 0.45, -0.1, -0.22],
        rightElbow: [-0.52, 0.12, 0.18],
        leftShoulder: [-0.86 + sweep * 0.45, 0.14, 0.18],
        leftElbow: [-0.54, -0.18, 0.14],
        leftHip: [-0.14, 0, 0], leftKnee: [0.2, 0, 0],
        rightHip: [0.18, 0, 0], rightKnee: [0.16, 0, 0],
      });
      worker2.applyExpression('focused', time, { blinkOffset: 2.1 });

      // Continuous unbroken camera choreography: kids arc (0–3.5s) -> swift glide across fence (3.5–5.1s) -> hero hold/drift on workers (5.1–7.5s)
      if (time < 3.5) {
        const u = easeInOut(time / 3.5);
        lerpVec(camera.position, [-1.05, 1.55, 3.85], [-0.25, 1.24, 2.75], u);
        lerpVec(tmpLook, [-0.85, 0.92, -0.65], [-0.72, 0.86, -0.45], u);
        drainHud.visible = false;
      } else if (time < 5.1) {
        const u = easeInOut((time - 3.5) / 1.6);
        lerpVec(camera.position, [-0.25, 1.24, 2.75], [4.15, 1.88, 6.25], u);
        lerpVec(tmpLook, [-0.72, 0.86, -0.45], [3.92, 1.15, -0.75], u);
        drainHud.visible = u > 0.55;
      } else {
        const u = easeInOut((time - 5.1) / 2.4);
        lerpVec(camera.position, [4.15, 1.88, 6.25], [3.92, 1.72, 5.45], u);
        lerpVec(tmpLook, [3.92, 1.15, -0.75], [3.88, 1.12, -0.7], u);
        drainHud.visible = true;
      }
      camera.lookAt(tmpLook);
      drainHud.lookAt(camera.position);
    } else if (act === 1) {
      // ACT 2: diorama-cutaway — rain + smoothly rising translucent cyan water inside cistern
      const lt = time - 7.5;
      envCut.update(time);

      const wm = envCut.meta.waterMesh;
      if (wm) {
        const fill = lerp(0.24, 0.84, easeInOut(lt / 6.2));
        wm.scale.y = fill * 1.38;
        const hNow = envCut.meta.cisternMaxH * fill;
        wm.position.y = envCut.meta.cisternBaseY + hNow * 0.5;
      }

      if (lt < 3.4) {
        const u = easeInOut(lt / 3.4);
        lerpVec(camera.position, [5.4, 4.9, 10.2], [3.4, 0.15, 5.35], u);
        lerpVec(tmpLook, [0.0, 0.4, 0.0], [0.15, -0.68, 0.85], u);
      } else {
        const u = easeInOut((lt - 3.4) / 4.1);
        lerpVec(camera.position, [3.4, 0.15, 5.35], [5.45, 4.45, 9.25], u);
        lerpVec(tmpLook, [0.15, -0.68, 0.85], [0.0, 0.34, 0.0], u);
      }
      camera.lookAt(tmpLook);
      spongeHud.lookAt(camera.position);
      spongeHud.visible = lt < 2.8 || lt > 5.0;
    } else if (act === 2) {
      // ACT 3: filipino-home-interior — cozy warm pendant-lit family dinner
      const lt = time - 15.0;
      envHome.update(time);

      const spoonLift = Math.sin(lt * 2.2) * 0.18;
      dad.setPose({
        hipY: dad.hipHeight - 0.16,
        headRot: [0.04, 0.12 * Math.sin(lt * 0.9), 0],
        leftHip: [-1.45, 0, 0], leftKnee: [1.45, 0, 0],
        rightHip: [-1.45, 0, 0], rightKnee: [1.45, 0, 0],
        rightShoulder: [-0.72 - spoonLift * 0.4, 0, 0.24],
        rightElbow: [-0.95 - spoonLift * 0.5, 0, 0],
        leftShoulder: [-0.52, 0, -0.22], leftElbow: [-0.78, 0, 0],
      });
      dad.applyExpression(evaluateExpressionTimeline(dadExpr, time), time, {
        talkAmount: time >= 15.8 && time <= 17.6 ? 0.85 : 0,
        blinkOffset: 0.4,
      });

      famKid.setPose({
        headRot: [-0.04, Math.sin(lt * 1.4) * 0.24, Math.sin(lt * 2.1) * 0.06],
        leftShoulder: [-0.58, 0, -0.22], leftElbow: [-0.65, 0, 0],
        rightShoulder: [-0.58 + Math.max(0, Math.sin(lt * 2.6)) * -0.25, 0, 0.22],
        rightElbow: [-0.65, 0, 0],
      });
      famKid.applyExpression(evaluateExpressionTimeline(famKidExpr, time), time, {
        talkAmount: time >= 18.4 && time <= 19.6 ? 0.9 : 0,
        blinkOffset: 1.5,
      });

      mom.setPose({
        hipY: mom.hipHeight - 0.16,
        headRot: [0.03, -0.1 + Math.sin(lt * 0.85) * 0.12, 0],
        leftHip: [-1.45, 0, 0], leftKnee: [1.45, 0, 0],
        rightHip: [-1.45, 0, 0], rightKnee: [1.45, 0, 0],
        leftShoulder: [-0.68, 0, -0.22], leftElbow: [-0.92, 0, 0],
        rightShoulder: [-0.52, 0, 0.22], rightElbow: [-0.78, 0, 0],
      });
      mom.applyExpression(evaluateExpressionTimeline(momExpr, time), time, {
        talkAmount: time >= 19.8 && time <= 21.1 ? 0.8 : 0,
        blinkOffset: 2.3,
      });

      const u = easeInOut(lt / 6.5);
      lerpVec(camera.position, [-0.72, 1.92, 5.15], [0.22, 1.78, 4.05], u);
      lerpVec(tmpLook, [0.0, 1.38, -1.85], [0.0, 1.15, -0.6], u);
      camera.lookAt(tmpLook);
    } else {
      // ACT 4: creator-desk-night — continuous glide from Manila skyway diorama -> Creator desk finale
      const lt = time - 21.5;
      envDesk.update(time);

      const typeTap = Math.sin(time * 12.0) * 0.04;
      creator.setPose({
        hipY: creator.hipHeight - 0.14,
        headRot: [0.06, Math.sin(lt * 0.8) * 0.14, 0],
        leftHip: [-1.48, 0, 0], leftKnee: [1.48, 0, 0],
        rightHip: [-1.48, 0, 0], rightKnee: [1.48, 0, 0],
        leftShoulder: [-0.46, 0.08, -0.06],
        leftElbow: [-1.48, 0.22, 1.44],
        rightShoulder: [-0.92, 0, 0.06],
        rightElbow: [-0.45 + typeTap, 0, -0.14],
      });
      creator.applyExpression(lt > 4.5 ? 'laugh' : 'happy', time, { blinkOffset: 0.7 });

      if (lt < 4.3) {
        // Dramatic low-angle Manila skyway drone glide past red/yellow jeepneys & sedan
        const u = easeInOut(lt / 4.3);
        lerpVec(camera.position, [-0.55, 1.18, 1.65], [-0.75, 1.42, 1.95], u);
        lerpVec(tmpLook, [-0.74, 0.9, -0.08], [-0.45, 0.98, -0.15], u);
      } else {
        // Continuous pullback & orbit revealing Creator (blue cast + sling + keyboard) + skyway + parol + marquee monitor
        const u = easeInOut((lt - 4.3) / 3.2);
        lerpVec(camera.position, [-0.75, 1.42, 1.95], [-1.58, 2.08, 3.35], u);
        lerpVec(tmpLook, [-0.45, 0.98, -0.15], [0.38, 1.24, 0.12], u);
      }
      camera.lookAt(tmpLook);
    }
  }

  function getCaptionAt(t = 0) {
    if (t >= 0.5 && t < 2.0) return { text: 'Court kanina?', fontSize: 0.082, bottom: '12%', strokeWidth: 11 };
    if (t >= 2.1 && t < 3.6) return { text: 'Paano kung umulan?', fontSize: 0.074, bottom: '12%', strokeWidth: 10, wrap: true };
    if (t >= 4.9 && t < 7.3) return { text: 'Regular na maintenance', fontSize: 0.068, bottom: '12%', strokeWidth: 10, wrap: true };
    if (t >= 8.0 && t < 11.2) return { text: 'Konsepto: Sponge City', fontSize: 0.068, bottom: '12%', strokeWidth: 10, wrap: true };
    if (t >= 11.4 && t < 14.6) return { text: 'Dito mapupunta ang tubig', fontSize: 0.066, bottom: '12%', strokeWidth: 10, wrap: true };
    if (t >= 15.5 && t < 21.0) return { text: 'Ligtas sa bawat bagyo', fontSize: 0.07, bottom: '12%', strokeWidth: 10, wrap: true };
    if (t >= 22.0 && t < 25.5) return { text: 'Mas maayos na siyudad', fontSize: 0.068, bottom: '12%', strokeWidth: 10, wrap: true };
    if (t >= 25.8 && t < 27.6) return { text: 'Sana Ganito', fontSize: 0.088, bottom: '12%', strokeWidth: 12 };
    if (t >= 27.8) {
      const pop = easeInOut((t - 27.8) / 0.4);
      return {
        type: 'banner',
        title: 'URBAN CLAY\nDIORAMA',
        subtitle: '30S 3D SHOWCASE',
        scale: lerp(0.86, 1.0, pop),
        subtitleScale: lerp(0.82, 0.96, pop),
      };
    }
    return null;
  }

  return {
    scene,
    camera,
    renderAt,
    getCaptionAt,
    meta: { duration: 30.0, fps: 30, width, height },
  };
}
