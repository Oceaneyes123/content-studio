import { studio, mix, ease, paper, teal, mango, tomato, indigo, ink } from '../lib/studio.js';
import { performer, blinkAt } from '../lib/cast.js';
import { room, counter, snack } from '../lib/sets.js';
import { pathMarks } from '../lib/props.js';

export function createScene(context) {
  return studio(context, {
    title: 'Bakit nasa tabi ng kahera?', duration: 8.85, target: [-0.20, 1.27, 0.28], eye: [0.55, 2.04, 5.68], mood: 'evening',
  }, (api) => {
    const { scene, group, rounded, box, rod, ball, world, vector } = api;
    room(api, 'checkout');
    counter(api, 'cashier-lane', 0.62, 1.06, 0.05, 1.28, 1.11);
    const shopper = performer(api, 'shopper', 'shopper', [-0.81, 0, 0.40], 0.13);
    const clerk = performer(api, 'clerk', 'clerk', [0.75, 0, -0.79], -0.35);
    const register = group(scene, 'register', [0.86, 1.055, -0.19]);
    register.rotation.y = -0.3;
    rounded(register, 'register-foot', indigo, [0, 0.047, 0], [0.49, 0.081, 0.34], 0.035);
    rod(register, 'register-mount', ink, [0, 0.057, 0], [0, 0.37, -0.05], 0.044);
    rounded(register, 'angled-register', indigo, [0, 0.32, -0.10], [0.54, 0.30, 0.10], 0.04).rotation.x = -0.30;
    rounded(register, 'screen-inset', '#a3b5a9', [0, 0.33, -0.034], [0.43, 0.19, 0.018], 0.026, false).rotation.x = -0.30;
    for (let i = 0; i < 3; i++) {
      box(register, 'register-row-' + i, teal, [-0.045 + i * 0.023, 0.288 + i * 0.039, -0.015 + i * 0.012], [0.24, 0.014, 0.014]);
    }

    const rail = group(scene, 'placement-rail', [0.06, 1.057, 0.53]);
    rounded(rail, 'reach-comparison-track', '#8d6355', [0.48, 0.025, -0.095], [1.17, 0.045, 0.30], 0.029);
    const tray = group(rail, 'snack-display');
    rounded(tray, 'display-base', tomato, [0, 0.095, -0.078], [0.48, 0.143, 0.36], 0.047);
    rounded(tray, 'display-back', '#aa563f', [0, 0.19, -0.222], [0.47, 0.235, 0.069], 0.034);
    const pack = snack(api, scene, 'feature-snack', [0, 0, 0]);
    const mount = group(tray, 'wrapper-shelf-anchor', [0, 0.365, -0.024]);

    const basket = group(scene, 'wire-basket', [-0.48, 0.99, 0.92]);
    rounded(basket, 'basket-base', teal, [0, 0, 0], [0.48, 0.065, 0.35], 0.04);
    for (const s of [-1, 1]) {
      rod(basket, 'basket-rim-x-' + s, teal, [-0.28, 0.29, s * 0.21], [0.28, 0.29, s * 0.21], 0.026);
      rod(basket, 'basket-rim-z-' + s, teal, [s * 0.28, 0.29, -0.21], [s * 0.28, 0.29, 0.21], 0.026);
      for (let i = -3; i <= 3; i++) {
        rod(basket, 'basket-wall-' + s + '-' + i, teal,
          [i * 0.066, 0.02, s * 0.16], [i * 0.079, 0.28, s * 0.205], 0.013);
      }
      for (let i = -2; i <= 2; i++) {
        rod(basket, 'basket-end-' + s + '-' + i, teal,
          [s * 0.235, 0.02, i * 0.069], [s * 0.274, 0.28, i * 0.084], 0.013);
      }
    }
    const foldedBag = rounded(basket, 'folded-shopping-bag', paper, [-0.333, 0.16, 0.036], [0.084, 0.21, 0.20], 0.025);
    rod(basket, 'bag-loop', paper, [-0.35, 0.23, 0.03], [-0.269, 0.29, 0.03], 0.016);
    const coinDish = rounded(scene, 'sukli-dish', teal, [0.48, 1.086, -0.204], [0.26, 0.038, 0.18], 0.028);
    for (const [i, x] of [-0.059, 0.036, 0.081].entries()) {
      ball(coinDish, 'change-coin-' + i, i === 1 ? paper : mango, [x, 0.035 + i * 0.004, (i - 1) * 0.027],
        [0.043, 0.009, 0.042], false);
    }
    const stand = group(scene, 'basket-stand', [-0.48, 0.46, 0.92]);
    rounded(stand, 'basket-stand-body', '#657773', [0, 0, 0], [0.43, 0.89, 0.32], 0.04);
    const basketSpot = group(basket, 'basket-drop-anchor', [0.012, 0.287, 0.008]);
    const first = pathMarks(api, scene, 'attention', paper, 10, 0.012);
    const gap = pathMarks(api, scene, 'reach-gap', mango, 7, 0.018);
    const reachDot = ball(scene, 'reach-limit', mango, [0, 0, 0], [0.047, 0.047, 0.047], false);
    const grip = group(pack, 'wrapper-grip', [-0.151, 0.012, 0.054]);
    const nearGrip = [-0.091, 1.434, 0.560];
    const resting = [-0.43, 0.97, 0.59];
    const drop = world(basketSpot).toArray();
    const carryHeight = 1.70;
    const approach = (goal, p) => resting.map((n, i) =>
      mix(n, goal[i], p) + (i === 1 ? Math.sin(p * Math.PI) * 0.11 : 0));
    const reachArc = (t, start) => ease(t, start, start + 0.58) * (1 - ease(t, start + 0.80, start + 1.10));

    return (t) => {
      const far = ease(t, 3.47, 4.23) * (1 - ease(t, 5.60, 6.24));
      tray.position.set(0.84 * far, 0, -0.18 * far);
      const stored = world(mount).toArray();
      const nearTry = reachArc(t, 2.14);
      const farTry = reachArc(t, 4.27);
      const testedReach = Math.max(reachArc(t, -0.32), nearTry, farTry);
      const collect = ease(t, 6.23, 6.70);
      const lift = ease(t, 6.70, 6.96);
      const carry = ease(t, 6.96, 7.32);
      const lower = ease(t, 7.32, 7.75);
      const release = ease(t, 7.75, 8.13);
      const holding = t >= 6.70 && t < 7.75;
      const landed = t >= 7.75;
      // The wrapper follows its own authored path. The arm solves to the
      // wrapper's local grip transformed by the animated packet orientation.
      // Lift above the rim before crossing it, then lower through the
      // basket opening with the wrapper centered and upright.
      pack.position.set(
        mix(stored[0], drop[0], carry),
        mix(mix(stored[1], carryHeight, lift), drop[1], lower),
        mix(stored[2], drop[2], carry),
      );
      const swing = Math.sin(carry * Math.PI);
      pack.rotation.set(-0.10 * swing, 0.21 * swing, 0.10 * swing);
      const packGrip = world(grip).toArray();
      const armPoint = collect > 0
        ? approach(packGrip, collect * (1 - release))
        : approach(nearGrip, testedReach);
      const lookAtBasket = ease(t, 7.02, 7.39);
      shopper.pose({
        gaze: stored.map((n, i) => mix(n, drop[i], lookAtBasket)),
        expression: -0.58 * far + 0.86 * ease(t, 7.57, 8.04),
        attention: ease(t, 0, 0.12), headFollow: ease(t, 0.11, 0.38),
        reach: armPoint, grip: holding, lean: 0.10 * (testedReach + carry * (1 - release)),
        blink: Math.max(blinkAt(t, 1.54), blinkAt(t, 8.26)),
      });
      const showChange = ease(t, 5.81, 6.35) * (1 - ease(t, 6.72, 7.20));
      clerk.pose({
        gaze: t < 5.84 ? [-0.57, 1.81, 0.41] : showChange > 0.3 ? [0.48, 1.12, -0.20] : drop,
        leftReach: [mix(0.40, 0.48, showChange), mix(1.01, 1.17, showChange), mix(-0.62, -0.22, showChange)],
        lean: 0.12 * showChange, blink: blinkAt(t, 5.36), expression: 0.20 + 0.39 * ease(t, 7.73, 8.19),
      });
      const person = shopper.sample();
      const hand = person.hand;
      first.path.visible = t >= 1.70 && t < 3.19;
      first.at((u) => [mix(person.head[0] + 0.22, stored[0], u), mix(person.head[1] + 0.025, stored[1] + 0.13, u),
        mix(person.head[2] + 0.26, stored[2] + 0.05, u)]);
      gap.path.visible = t >= 4.70 && t < 5.26;
      const marker = [hand[0] + 0.034, hand[1] + 0.095, hand[2] + 0.041];
      gap.at((u) => [mix(marker[0], stored[0] - 0.17, u),
        mix(marker[1], stored[1] + 0.11, u), mix(marker[2], stored[2] + 0.17, u)]);
      reachDot.visible = gap.path.visible;
      reachDot.position.set(...marker);
      const wide = ease(t, 0.75, 1.50);
      const payoff = ease(t, 6.13, 6.70);
      const basketLip = basket.localToWorld(vector([0, 0.29, 0])).toArray();
      return {
        eye: [mix(mix(0.02, 0.25, wide), -0.24, payoff), mix(2.08, 2.27, wide), mix(mix(4.66, 7.18, wide), 5.65, payoff)],
        focus: [mix(mix(-0.22, 0.35, wide), -0.40, payoff), mix(mix(1.48, 1.36, wide), 1.43, payoff), 0.37],
        comparison: far > 0.99 ? 'far' : far === 0 ? 'near' : 'moving',
        target: stored, hand, snack: pack.position.toArray(), basketLip, landed, holding, payoff: t >= 6.70,
        contact: holding ? { hand, anchor: packGrip } : null,
        receiver: { center: drop, bag: world(foldedBag).toArray() },
        performers: [person, clerk.sample()],
      };
    };
  });
}
