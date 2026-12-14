import * as T from "three";
import { portrait, wardrobe } from "./design.js";
import { createCharacterMaterials } from "./materials.js";
import {
  bindSkinnedMesh,
  buildAnkleMesh,
  buildContinuousArmSkinAndHand,
  buildContinuousTrousers,
  buildLoftGeometry,
  buildPennyLoafer,
  buildSkinnedHandMesh,
  ensureBone,
} from "./geometry-builders.js";
import {
  V,
  world,
  joint,
  expressionAt,
  solve,
  grip,
} from "../shared/performance.js";

const skin = 0x9b5e39,
  navy = 0x263250,
  linen = 0xd4c2a7,
  hair = 0x3b3e4b,
  gold = 0xd49c45;

export function shape(p, g, c, x, y, z) {
  const m = new T.Mesh(
    g,
    new T.MeshStandardMaterial({
      color: c,
      flatShading: true,
      roughness: 0.72,
      metalness: c === gold ? 0.5 : 0,
    }),
  );
  m.position.set(x, y, z);
  m.castShadow = true;
  m.receiveShadow = true;
  p.add(m);
  return m;
}
export const box = (p, c, x, y, z, w, h, d) =>
  shape(p, new T.BoxGeometry(w, h, d), c, x, y, z);
export function oval(p, c, x, y, z, a, b, d, n = 1) {
  const o = shape(p, new T.IcosahedronGeometry(1, n), c, x, y, z);
  o.scale.set(a, b, d);
  return o;
}

function handRig(wrist, s, elbowBone, handBone, skinMat) {
  const palm = joint(wrist);
  palm.scale.x = -s;

  const fingers = [];
  const tips = [];
  const fingerBones = [];
  for (let i = 0; i < 4; i++) {
    let parent = joint(palm, 0.015, -0.036, (1.5 - i) * 0.0225);
    const chain = [];
    for (let j = 0; j < 3; j++) {
      const len = [0.037, 0.028, 0.021][j] * [0.97, 1, 0.93, 0.77][i];
      chain.push(parent);
      fingerBones.push(ensureBone(parent, `f${i}_${j}`));
      parent = joint(parent, len, 0, 0);
    }
    tips.push(parent);
    fingers.push(chain);
  }

  const thumb = joint(palm, -0.002, 0.026, 0.012);
  const thumbBone = ensureBone(thumb, "thumb");
  const thumbTip = joint(thumb, 0.028, 0, 0);
  const thumbTipBone = ensureBone(thumbTip, "thumbTip");

  buildContinuousArmSkinAndHand(wrist.parent, [elbowBone, handBone], skinMat, s);
  buildSkinnedHandMesh(
    palm,
    [handBone, ...fingerBones, thumbBone, thumbTipBone],
    skinMat,
    s,
  );

  return { thumb, thumbTip, fingers, tips };
}

function buildCardiganSleeve(shoulder, bodyBone, shoulderBone, elbowBone, mats, s) {
  const sleeveRows = [
    { y: 0.030, rx: 0.046, rz: 0.058, cx: -s * 0.014, shade: 0.88, weights: [[0, 0.55], [1, 0.45]] },
    { y: 0.000, rx: 0.053, rz: 0.062, cx: -s * 0.004, shade: 0.98, weights: [[0, 0.22], [1, 0.78]] },
    { y: -0.048, rx: 0.056, rz: 0.060, shade: 1.00, weights: [[1, 1]] },
    { y: -0.145, rx: 0.054, rz: 0.056, shade: 1.00, weights: [[1, 1]] },
    { y: -0.220, rx: 0.058, rz: 0.060, foldAmp: 0.04, foldFreq: 5, shade: 1.02, weights: [[1, 0.88], [2, 0.12]] },
    { y: -0.258, rx: 0.065, rz: 0.065, foldAmp: 0.05, foldFreq: 6, shade: 1.05, weights: [[1, 0.65], [2, 0.35]] },
    { y: -0.280, rx: 0.062, rz: 0.062, shade: 0.90, weights: [[1, 0.50], [2, 0.50]] },
    { y: -0.274, rx: 0.050, rz: 0.051, shade: 0.62, weights: [[1, 0.50], [2, 0.50]] },
  ];
  const sleeveGeo = buildLoftGeometry(sleeveRows, 10, { capStart: true, capEnd: false });
  bindSkinnedMesh(sleeveGeo, mats.cardigan, [bodyBone, shoulderBone, elbowBone], shoulder);
}

function buildShirtCuff(elbow, shoulderBone, elbowBone, mats) {
  const cuffGeo = buildLoftGeometry(
    [
      { y: 0.064, rx: 0.056, rz: 0.057, shade: 0.88, weights: [[0, 0.45], [1, 0.55]] },
      { y: 0.052, rx: 0.060, rz: 0.060, p: 2.1, shade: 1.04, weights: [[0, 0.25], [1, 0.75]] },
      { y: 0.022, rx: 0.058, rz: 0.058, p: 2.1, shade: 1.00, weights: [[1, 1]] },
      { y: 0.012, rx: 0.054, rz: 0.055, shade: 0.86, weights: [[1, 1]] },
      { y: 0.016, rx: 0.044, rz: 0.045, shade: 0.62, weights: [[1, 1]] },
    ],
    10,
    { capStart: false, capEnd: false },
  );
  bindSkinnedMesh(cuffGeo, mats.shirt, [shoulderBone, elbowBone], elbow);
}

function buildWatch(elbow, mats) {
  const strapGeo = buildLoftGeometry(
    [
      { y: -0.266, rx: 0.030, rz: 0.025, p: 2.3, shade: 1.04 },
      { y: -0.290, rx: 0.029, rz: 0.024, p: 2.3, shade: 1.04 },
    ],
    10,
    { capStart: true, capEnd: true },
  );
  const strap = new T.Mesh(strapGeo, mats.shirt);
  strap.castShadow = true;
  elbow.add(strap);

  const watchGroup = new T.Group();
  watchGroup.position.set(0.025, -0.278, 0.016);
  watchGroup.rotation.y = -0.55;
  elbow.add(watchGroup);

  const bezel = new T.Mesh(new T.BoxGeometry(0.008, 0.028, 0.025), mats.brass);
  bezel.castShadow = true;
  watchGroup.add(bezel);

  const dial = new T.Mesh(new T.BoxGeometry(0.002, 0.022, 0.019), mats.watchDial);
  dial.position.x = 0.0036;
  watchGroup.add(dial);
}

export function actor(scene, second = false) {
  const mats = createCharacterMaterials(second);
  const root = joint(scene);
  const body = joint(root);
  const head = joint(body, 0, 0.504, 0);

  const rootBone = ensureBone(root, "root");
  const bodyBone = ensureBone(body, "body");

  const animate = portrait(head, second, { skinColor: skin, hairMat: mats.hair });

  const arms = [];
  const legs = [];
  const shoulderBones = [];
  const hipBones = [];
  const kneeBones = [];

  for (const s of [-1, 1]) {
    const shoulder = joint(body, s * 0.153, 0.398, 0);
    const elbow = joint(shoulder, 0, -0.333, 0);
    const hand = joint(elbow, 0, -0.305, 0);

    const shoulderBone = ensureBone(shoulder, s < 0 ? "shoulderR" : "shoulderL");
    const elbowBone = ensureBone(elbow, s < 0 ? "elbowR" : "elbowL");
    const handBone = ensureBone(hand, s < 0 ? "handR" : "handL");
    shoulderBones.push(shoulderBone);

    buildCardiganSleeve(shoulder, bodyBone, shoulderBone, elbowBone, mats, s);
    buildShirtCuff(elbow, shoulderBone, elbowBone, mats);
    if (s === 1) buildWatch(elbow, mats);
    arms.push({ shoulder, elbow, hand, ...handRig(hand, s, elbowBone, handBone, mats.skin) });

    const hip = joint(root, 0.096 * s, 0, 0);
    const knee = joint(hip, 0, -0.4335, 0);
    const foot = joint(knee, 0, -0.4255, 0);

    const hipBone = ensureBone(hip, s < 0 ? "hipR" : "hipL");
    const kneeBone = ensureBone(knee, s < 0 ? "kneeR" : "kneeL");
    const footBone = ensureBone(foot, s < 0 ? "footR" : "footL");
    hipBones.push(hipBone);
    kneeBones.push(kneeBone);

    buildAnkleMesh(knee, [kneeBone, footBone], mats.skin, {
      topY: -0.275,
      botY: -0.455,
      zCenter: -0.010,
    });
    buildPennyLoafer(foot, mats, s);
    legs.push({ shoulder: hip, elbow: knee, hand: foot });
  }

  buildContinuousTrousers(
    root,
    [rootBone, hipBones[0], kneeBones[0], hipBones[1], kneeBones[1]],
    mats.trousers,
    { hipOffsetX: 0.096, kneeY: -0.4335, hemY: -0.728 },
  );

  const key = wardrobe(body, root, {
    bones: [bodyBone, shoulderBones[0], shoulderBones[1]],
    mats,
  });

  return {
    root,
    body,
    head,
    arms,
    legs,
    pose(t, p = {}) {
      const f = { ...expressionAt(t, p), ...p };
      root.position.copy(p.position ?? V(0, 0.901, 0));
      root.rotation.y = p.yaw ?? 0;
      body.rotation.set(
        (p.lean ?? 0) + 0.009 * f.breath,
        p.twist ?? 0,
        p.roll ?? 0,
      );
      key.rotation.x = -(p.lean ?? 0) * 0.11;
      head.rotation.set(p.pitch ?? 0, p.turn ?? 0, p.tilt ?? 0);
      animate(f);
      let error = 0;
      for (let i = 0; i < 2; i++) {
        const s = i * 2 - 1,
          a = arms[i],
          l = legs[i],
          h = p.hands?.[i];
        const feet = p.feet?.[i] ?? {
          point: root.localToWorld(V(0.100 * s, 0.088 - root.position.y, -0.008)),
        };
        const q = root.quaternion.clone();
        const rotate = (v) => v.applyQuaternion(q);
        error = Math.max(
          error,
          solve(
            l,
            feet.point,
            rotate(V(0, 0, 1)),
            (feet.rotation ?? q)
              .clone()
              .multiply(
                new T.Quaternion().setFromAxisAngle(
                  V(1, 0, 0),
                  feet.pitch ?? 0,
                ),
              ),
          ),
        );
        const target =
          h?.point ??
          world(a.shoulder).add(rotate(V(0.064 * s, -0.596, 0.044)));
        error = Math.max(
          error,
          solve(
            a,
            target,
            rotate(h?.pole ?? V((h ? 0.45 : 0.36) * s, -1, -0.52)),
            h?.rotation ??
              q
                .clone()
                .multiply(
                  new T.Quaternion().setFromAxisAngle(V(0, 0, 1), s * 1.38),
                )
                .multiply(
                  new T.Quaternion().setFromAxisAngle(V(1, 0, 0), 0.025),
                ),
          ),
        );
        if (h) grip(a, h.curl ?? 0.062, h.pointing);
        a.thumb.rotation.y = h ? 0 : -0.72;
        a.thumbTip.rotation.z = h ? 0 : -0.105;
        if (!h) {
          a.thumb.rotation.z = 0.08;
          for (const [digit, chain] of a.fingers.entries()) {
            chain[0].rotation.z = 0.06 + digit * 0.015;
            chain[1].rotation.z = 0.12 + digit * 0.020;
            chain[2].rotation.z = 0.08;
          }
        }
        if (h?.hook)
          for (const finger of a.fingers) finger[2].rotation.z = h.hook;
        if (h?.thumb !== undefined) a.thumb.rotation.z = h.thumb;
      }
      return error;
    },
  };
}
