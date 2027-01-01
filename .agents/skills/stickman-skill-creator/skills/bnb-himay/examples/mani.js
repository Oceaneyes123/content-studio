import { studio, mix, ease, randomSequence, paper, tomato, wood, ink, mango, clamp } from '../lib/studio.js';
import { performer, blinkAt } from '../lib/cast.js';
import { room, counter } from '../lib/sets.js';
import { cutJar, numberDisplay, scaleProp, pathMarks } from '../lib/props.js';

export function createScene(context) {
  return studio(context, {
    title: 'Bakit kulang ang mani?', duration: 9, target: [0.03, 1.44, 0.10], eye: [0.75, 2.31, 4.30],
  }, (api) => {
    const { THREE, scene, group, ball, rounded, rod, mesh, world, vector } = api;
    room(api, 'market');
    counter(api, 'palengke-counter', 0.23, 1.04, 0.30, 2.06, 0.86);
    const vendor = performer(api, 'vendor', 'vendor', [-1.20, 0, 0.65], 0.12);
    const shopper = performer(api, 'shopper', 'shopper', [0.89, 0, -0.45], -0.44);
    const { readout, button, surface, tare } = scaleProp(api, [0.28, 1.04, 0.40]);
    const jar = cutJar(api, surface);
    const jarCenter = world(surface);
    const tray = group(scene, 'peanut-tray', [-0.46, 1.08, 0.35]);
    rounded(tray, 'tin-tray', '#778780', [0, 0, 0], [0.51, 0.08, 0.41], 0.035);
    const rng = randomSequence(29);
    const peanutGeo = new THREE.SphereGeometry(1, 9, 7);
    const colors = ['#b9633b', '#df9450', '#f0b86c', '#a95230'];
    const rimY = jarCenter.y + 0.65;
    const portion = Array.from({ length: 50 }, (_, i) => {
      const j = i % 10, layer = Math.floor(i / 10);
      const angle = j / 9 * Math.PI * 2 + layer * 0.67;
      const radial = j === 9 ? 0 : mix(0.148, 0.230, rng());
      const settled = jarCenter.clone().add(vector([
        Math.cos(angle) * radial, 0.107 + layer * 0.102 + rng() * 0.021, Math.sin(angle) * radial,
      ]));
      const inTray = world(tray).add(vector([rng() * 0.37 - 0.185, 0.053 + rng() * 0.065, rng() * 0.25 - 0.125]));
      const nut = mesh(scene, 'portion-peanut-' + i, peanutGeo, colors[i % 4], [0, 0, 0], [0.049, 0.034, 0.032]);
      return { nut, settled, inTray, spin: [rng() * 2, rng() * 3, rng()] };
    });

    const removedPortion = portion.slice(0, 30).map(({ inTray, spin }, i) => {
      const nut = mesh(scene, 'removed-peanut-' + i, peanutGeo, colors[i % 4], inTray.toArray(), [0.049, 0.034, 0.032]);
      nut.rotation.set(...spin);
      return nut;
    });

    // This scoop is a prop in the isolated teaching insert. The real hands
    // remain in the set, where the vendor presses the scale's tare button.
    const scoop = group(scene, 'diagram-scoop', [jarCenter.x - 0.53, rimY + 0.33, jarCenter.z + 0.01]);
    scoop.rotation.z = -0.29;
    rounded(scoop, 'wood-handle', wood, [0.06, 0, 0], [0.23, 0.062, 0.08], 0.025);
    ball(scoop, 'scoop-bowl', '#8a9c93', [0.30, 0.008, 0], [0.23, 0.064, 0.13]);
    ball(scoop, 'scoop-interior', '#4e6968', [0.31, 0.047, 0], [0.19, 0.029, 0.106], false);
    const scoopLip = group(scoop, 'pour-lip', [0.49, 0.009, 0]);
    const source = world(scoopLip);
    const diagram = group(scene, 'transfer-illustration');
    const trace = pathMarks(api, diagram, 'ink-transfer-path', ink, 9, 0.016);
    const cut = group(diagram, 'cutaway-emblem', [0.70, 2.46, 0.66]);
    rounded(cut, 'rice-paper-cutaway-tab', paper, [0, 0, 0], [0.28, 0.27, 0.054], 0.036);
    rod(cut, 'emblem-cut-edge', mango, [-0.087, -0.078, 0.048], [0.076, 0.089, 0.048], 0.016);
    for (const x of [-0.048, 0.004, 0.056]) {
      rod(cut, 'emblem-hatch-' + x, ink, [x, -0.09, 0.052], [x + 0.045, -0.045, 0.052], 0.007);
    }

    function removal(u, settled, landing) {
      const exit = vector([jarCenter.x, rimY + 0.123, jarCenter.z + 0.07]);
      const crossing = 0.37;
      if (u <= crossing) return settled.clone().lerp(exit, ease(u, 0, crossing));
      const p = clamp((u - crossing) / (1 - crossing));
      const aboveTray = vector([landing.x, exit.y, landing.z + 0.08]);
      if (p <= 0.50) return exit.lerp(aboveTray, ease(p, 0, 0.50));
      const fall = (p - 0.50) * 2;
      return aboveTray.lerp(landing, fall * fall);
    }

    function refill(u, settled, lane = 0) {
      const start = source.clone().add(vector([0, lane * 0.016, lane * 0.054]));
      const end = start.clone().lerp(settled, u * u);
      end.x += 0.072 * Math.sin(u * Math.PI);
      return end;
    }
    const witness = group(jar, 'fill-line-marker', [0, 0.36, 0.281]);
    rod(witness, 'old-fill-line', paper, [-0.17, 0, 0], [0.17, 0, 0], 0.013);
    ball(witness, 'marker-rivet', tomato, [-0.18, 0, 0], [0.027, 0.027, 0.018], false);
    const proof = group(scene, 'weight-proof', [0.39, 2.49, 0.27]);
    rounded(proof, 'rice-paper-weight-card', paper, [0, 0, 0], [0.79, 0.44, 0.052], 0.055);
    const miniJar = cutJar(api, proof);
    miniJar.position.set(-0.24, -0.13, 0.07);
    miniJar.scale.setScalar(0.39);
    const isolatedWeight = numberDisplay(api, proof, 'empty-jar-weight', [0.104, 0.008, 0.058]);
    isolatedWeight.output.scale.setScalar(0.74);
    isolatedWeight.set(100);

    return (t) => {
      let inside = 0;
      let removing = 0;
      let refilling = 0;
      const refillMode = t >= 5.25;
      portion.forEach(({ nut, settled, inTray, spin }, i) => {
        if (refillMode) {
          const u = clamp((t - (5.31 + i * 0.037)) / 0.38);
          nut.visible = u > 0;
          nut.position.copy(refill(u, settled, i % 3 - 1));
          if (nut.visible && nut.position.y <= rimY) inside++;
          if (u > 0 && u < 1) refilling++;
        } else {
          const u = clamp((t - (1.18 + (29 - i) * 0.029)) / 0.60);
          nut.visible = i < 30;
          nut.position.copy(removal(u, settled, inTray));
          if (nut.visible && nut.position.y <= rimY && u < 0.37) inside++;
          if (nut.visible && u > 0 && u < 1) removing++;
        }
        nut.rotation.set(spin[0] + (nut.position.distanceTo(settled) * 3), spin[1], spin[2]);
      });
      const airborne = refilling + removing;
      removedPortion.forEach((nut) => { nut.visible = refillMode; });
      const net = 5 * inside;
      const zeroed = t >= 4.75;
      const reading = net + (zeroed ? 0 : 100);
      readout.set(reading);

      const removeInsert = t >= 1.15 && t < 2.67;
      const refillInsert = t >= 5.25 && t < 7.56;
      diagram.visible = removeInsert || refillInsert;
      const tareInsert = t >= 4.10 && t < 5.25;
      vendor.root.visible = !diagram.visible;
      shopper.root.visible = !diagram.visible && !tareInsert;
      scoop.visible = refillInsert;
      trace.at((u) => (refillInsert
        ? refill(mix(0.08, 0.71, u), portion[0].settled)
        : removal(mix(0.37, 0.94, u), portion[29].settled, portion[29].inTray)).toArray());

      const press = ease(t, 4.41, 4.75) * (1 - ease(t, 4.80, 4.98));
      button.position.z = 0.410 - 0.021 * press;
      const tarePoint = world(tare).toArray();
      const touching = t >= 4.73 && t <= 4.83;
      const approach = ease(t, 4.12, 4.73) * (1 - ease(t, 4.83, 5.13));
      const reach = [-0.76, 1.12, 0.65].map((n, i) => mix(n, tarePoint[i], approach));
      vendor.pose({
        reach, grip: touching, gaze: approach > 0.15 ? tarePoint : [0.22, 1.79, 0.56],
        headFollow: ease(t, 0.14, 0.42), blink: blinkAt(t, 6.7), lean: 0.12 * approach,
        expression: 0.74 * ease(t, 7.38, 8.05),
      });
      shopper.pose({
        gaze: [0.29, t < 5 ? 1.51 : 1.88, 0.55], expression: mix(-0.68, 0.94, ease(t, 7.1, 8.05)),
        attention: ease(t, 0, 0.11), headFollow: ease(t, 0.10, 0.39), blink: blinkAt(t, 3.6),
      });
      proof.visible = t >= 2.70 && t < 4.16;
      proof.scale.setScalar(mix(0.82, 1, ease(t, 2.70, 2.95)));
      witness.visible = t < 1.12 || t >= 6.84;
      // A cutaway insert isolates the mechanism. The separate tare insert
      // keeps the real hand in frame, followed by the returning reaction shot.
      const insert = Number(diagram.visible || tareInsert);
      const eye = [mix(0.19, 0.27, insert), mix(2.36, 2.65, insert), mix(9.15, removeInsert ? 5.28 : 4.74, insert)];
      const focus = [mix(-0.26, removeInsert ? -0.035 : 0.27, insert), tareInsert ? 1.56 : mix(1.52, removeInsert ? 1.70 : 1.78, insert), 0.44];
      const evidence = world(jar).add(vector([0, 0.35, 0]));
      return {
        eye, focus, reading, emptyJarGrams: 100, contentsGrams: net, tared: zeroed,
        jar: evidence.toArray(), jarBase: world(jar).toArray(), platform: jarCenter.toArray(),
        rimY, diagram: diagram.visible, scoopVisible: scoop.visible, fillSource: source.toArray(),
        inside, airborne, removing, refilling, insert,
        contact: touching ? { hand: world(vendor.hand).toArray(), anchor: tarePoint } : null,
        performers: [vendor.sample(), shopper.sample()],
      };
    };
  });
}
