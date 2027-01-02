import { createUrbanClayCharacter } from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/character.js';
import { clamp, smoothstep, resetCharacter } from '../../../stickman-skill-creator/skills/urban-clay-diorama/lib/motion.js';
import { createDesign } from './worlds.js';
import { stageShot } from './choreography.js';

const shotNumber = (s) => Number(s.id.slice(1));

export function activeShot(shots, t) {
  let lo = 0;
  let hi = shots.length - 1;
  while (lo < hi) {
    const m = (lo + hi) >> 1;
    if (t < shots[m].endSec) hi = m;
    else lo = m + 1;
  }
  return shots[lo];
}

export function createScene({ THREE: T, width = 1920, height = 1080, board }) {
  const scene = new T.Scene();
  scene.background = new T.Color(0x192a34);
  const camera = new T.PerspectiveCamera(36, width / height, 0.025, 45);
  const design = createDesign(T);
  const {
    worlds,
    matLib,
    mat,
    palette,
    box,
    sphere,
    bar,
    photo,
    paper,
    bicycle,
    floralBox,
    createSmokeGroup,
    createAbsenceSilhouette,
    createCameraProp,
  } = design;

  const probe = new T.HemisphereLight(0xf8e7cf, 0x4f6979, 1.15);
  scene.add(probe);
  const key = new T.DirectionalLight(0xffdfb3, 2.9);
  key.position.set(-3.6, 5, 3.9);
  key.castShadow = true;
  key.shadow.mapSize.set(1024, 1024);
  Object.assign(key.shadow.camera, { left: -6, right: 6, top: 5, bottom: -5, near: 0.4, far: 15 });
  key.shadow.normalBias = 0.027;
  key.shadow.bias = -0.00035;
  scene.add(key, key.target);
  const rim = new T.DirectionalLight(0x91b9dc, 1.0);
  rim.position.set(4, 3, -2.5);
  scene.add(rim);
  scene.environment = matLib.envMap;

  for (const w of Object.values(worlds)) {
    scene.add(w.g);
    w.g.visible = false;
  }

  const make = (name, opts, scale = 1) => {
    const a = createUrbanClayCharacter(T, { materials: matLib, ...opts });
    a.root.name = name;
    a.root.scale.setScalar(scale);
    scene.add(a.root);
    return a;
  };

  const dad = make('Dad', {
    hairStyle: 'parted',
    hairColor: 0x3c2b24,
    shirtColor: 0x344f70,
    shirtTrimColor: 0xc69a58,
    shirtStyle: 'polo',
    pantsColor: 0x35404b,
    footwear: 'sneakers',
    shoeColor: 0xadb5b4,
    watch: true,
  });
  const dadPast = make('Dad earlier', {
    hairStyle: 'parted',
    hairColor: 0x3c2b24,
    shirtColor: 0xb99466,
    pantsColor: 0x414c56,
    footwear: 'sneakers',
    shoeColor: 0xc1b5a3,
  });
  const grandfather = make('Grandfather', {
    age: 'elder',
    hairStyle: 'short-crop',
    hairColor: 0x9e9f9a,
    browColor: 0x8b8c87,
    shirtColor: 0x70816b,
    shirtTrimColor: 0xe0dbbf,
    shirtStyle: 'cardigan',
    glasses: true,
    pantsColor: 0x716759,
    footwear: 'slipons',
    skinTone: 0xc18b66,
  });
  const girl = make(
    'Daughter age ten',
    {
      age: 'child',
      gender: 'female',
      hairStyle: 'top-bun',
      hairColor: 0x35261f,
      shirtColor: 0x784761,
      pantsColor: 0x46786d,
      pantsStyle: 'pants',
      footwear: 'sneakers',
      shoeColor: 0xf1d7b0,
    },
    1.06
  );
  const young = make(
    'Daughter age seven',
    {
      age: 'child',
      gender: 'female',
      hairStyle: 'bangs-tuft',
      hairColor: 0x35261f,
      shirtColor: 0xbe758b,
      pantsColor: 0x697f8a,
      pantsStyle: 'pants',
      footwear: 'sneakers',
      shoeColor: 0xe6d5bc,
    },
    0.91
  );
  const baby = make(
    'Daughter baby',
    {
      age: 'baby',
      gender: 'female',
      hairStyle: 'bangs-tuft',
      hairColor: 0x35261f,
      shirtColor: 0xe8c56a,
      pantsColor: 0xf2dfbd,
      footwear: 'slipons',
      shoeColor: 0xf2e4cb,
    },
    0.92
  );
  const chars = [dad, dadPast, grandfather, girl, young, baby];
  chars.forEach((a, i) => {
    a.seed = i + 1;
  });

  // Clone materials on memory-fade actors (dadPast & grandfather) so smooth opacity fades in S005 never leak onto other actors
  const cloneCharMats = (actor) => {
    const mats = [];
    const seen = new Map();
    actor.root.traverse((obj) => {
      if (!obj.isMesh || !obj.material) return;
      const list = Array.isArray(obj.material) ? obj.material : [obj.material];
      const next = list.map((m) => {
        if (!seen.has(m)) {
          const c = m.clone();
          c.userData = { ...(m.userData || {}), baseOpacity: m.opacity ?? 1, baseTransparent: !!m.transparent };
          seen.set(m, c);
          mats.push(c);
        }
        return seen.get(m);
      });
      obj.material = Array.isArray(obj.material) ? next : next[0];
    });
    return mats;
  };
  const fadeMats = new Map([
    [dadPast, cloneCharMats(dadPast)],
    [grandfather, cloneCharMats(grandfather)],
  ]);
  const setCharOpacity = (actor, opacity) => {
    const op = clamp(opacity, 0, 1);
    const mats = fadeMats.get(actor);
    if (!mats) return;
    if (op <= 0.01) actor.root.visible = false;
    if (actor.shadowDisc && op <= 0.35) actor.shadowDisc.visible = false;
    for (const m of mats) {
      const targetOp = (m.userData.baseOpacity ?? 1) * op;
      const needTrans = m.userData.baseTransparent || op < 0.995;
      if (m.transparent !== needTrans) {
        m.transparent = needTrans;
        m.needsUpdate = true;
      }
      m.opacity = targetOp;
      m.depthWrite = op > 0.4;
    }
  };

  const props = {};
  function add(name, o) {
    props[name] = o;
    scene.add(o);
    o.visible = false;
    return o;
  }

  const phone = new T.Group();
  phone.add(box(0.19, 0.34, 0.028, palette.dark, 0, 0, 0, 0.032));
  phone.add(box(0.176, 0.318, 0.008, mat(0x152433), 0, 0, 0.02, 0.018));
  const pc = document.createElement('canvas');
  pc.width = 420;
  pc.height = 730;
  const ctx = pc.getContext('2d');
  const pt = new T.CanvasTexture(pc);
  pt.colorSpace = T.SRGBColorSpace;
  const display = new T.Mesh(
    new T.PlaneGeometry(0.171, 0.312),
    new T.MeshBasicMaterial({ map: pt, toneMapped: false })
  );
  display.position.z = 0.026;
  phone.add(display, box(0.044, 0.006, 0.007, palette.dark, 0, 0.148, 0.03));
  add('phone', phone);

  add('notice', paper('notice'));
  add('paid', paper('paid'));
  add('notes', paper('record'));
  add('lastnote', paper('last'));
  for (const name of ['birthday', 'breakfast', 'bike', 'father', 'new']) {
    add('photo-' + name, photo(name));
  }
  add('box', floralBox());

  const keys = new T.Group();
  const ring = new T.Mesh(new T.TorusGeometry(0.036, 0.009, 8, 20), palette.brass);
  keys.add(
    ring,
    box(0.018, 0.15, 0.025, palette.brass, 0.022, -0.06, 0),
    box(0.04, 0.024, 0.025, palette.brass, 0.031, -0.11, 0),
    box(0.013, 0.11, 0.025, palette.brass, -0.015, -0.049, 0)
  );
  add('keys', keys);

  add('pencil', bar([0, 0, 0], [0, 0.135, 0], 0.008, mat(0xd5a350)));
  add('crayon', bar([0, 0, 0], [0, 0.085, 0], 0.012, palette.red));
  add('towel', box(0.22, 0.26, 0.016, palette.paper));

  const screwdriver = new T.Group();
  screwdriver.add(box(0.043, 0.12, 0.044, palette.red, 0, -0.03, 0), bar([0, 0.03, 0], [0, 0.19, 0], 0.009, palette.brass));
  add('tool', screwdriver);

  const makeHelmet = (color) => {
    const a = new T.Group();
    a.add(sphere(0.175, mat(color), 0, 0.03, 0, [1.02, 0.7, 0.94]));
    a.add(box(0.22, 0.026, 0.16, palette.dark, 0, -0.035, 0.045));
    for (const x of [-0.12, 0.12]) a.add(bar([x, -0.03, 0.02], [x * 0.55, -0.14, 0.02], 0.009, palette.dark));
    return a;
  };
  add('helmet', makeHelmet(0xe2be62));
  add('oldhelmet', makeHelmet(0xa6a483));

  const tiny = bicycle(true);
  const large = bicycle(false);
  add('smallbike', tiny.root);
  add('bigbike', large.root);

  const smoke = createSmokeGroup();
  add('smoke', smoke);
  const absence = createAbsenceSilhouette();
  scene.add(absence);
  absence.visible = false;
  const cameraProp = createCameraProp();
  scene.add(cameraProp);
  cameraProp.visible = false;

  let lastScreen = null;
  const cash = (n) => '$' + n.toLocaleString('en-US');
  const memoryLabels = ['BREAKFAST', 'BIRTHDAY', 'FIRST WORD', 'BICYCLE', 'FRONT DOOR', 'LAST EVENING'];
  const memories = ['breakfast', 'birthday', 'first-word', 'bicycle', 'door', 'last-words'];

  function drawPhone(s, p, ui = {}) {
    const id = shotNumber(s);
    const e = s.economy;
    const state = e.event && p < 0.58 && id !== 6 && id !== 3 ? e.before : e.after;
    let mode = 'APP';
    if (
      [4, 37, 38, 54, 55, 59, 60, 61, 102, 125, 166].includes(id) ||
      (/receipt|bank balance|cash|payment received/i.test(s.staging) && id !== 6)
    )
      mode = 'BALANCE';
    if ([12, 13].includes(id)) mode = 'CALLS';
    if ([11, 98, 149].includes(id)) mode = 'CLOCK';
    if (id === 167 && state.paidToBank === 0) mode = 'PAY';
    if (id >= 167 && id <= 170 && state.paidToBank === 6000) mode = 'PAID';
    if (id === 187 || id === 185 || id === 184) mode = 'PHOTO';
    if ([2, 14, 15, 16].includes(id)) mode = 'OFFER';
    if (id === 17) mode = 'DISMISS_TO_GRID';
    if (id === 168) mode = 'PAID';

    const pressAmount = Math.round((ui.pressAmount ?? 0) * 20) / 20;
    const pressed = !!ui.pressed;
    const cardDrain = Math.round((ui.cardDrain ?? 0) * 20) / 20;
    const dismissHover = Math.round((ui.dismissHover ?? 0) * 20) / 20;
    const swipeIndex = ui.swipeIndex ?? -1;
    const scrollOffset = Math.round((ui.scrollOffset ?? 0) * 20) / 20;
    const showDisabledReplace = !!ui.showDisabledReplace;
    const showEraseWarning = !!ui.showEraseWarning;
    const redactLast = !!ui.redactLast;
    const showSixSlots = !!ui.showSixSlots;
    const offerFocus = ui.offerFocus || 'both';
    const previewExpand = Math.round((ui.previewExpand ?? 0) * 20) / 20;
    const isS004Transfer = id === 4;
    const isS003Sale = id === 3;

    const keyString = JSON.stringify([
      id, mode, state.sold, state.bankBalance,
      id === 149 ? 554 : id === 98 ? 400 : 350,
      id >= 167,
      pressAmount, pressed, cardDrain, dismissHover, swipeIndex,
      scrollOffset, showDisabledReplace, showEraseWarning, redactLast,
      showSixSlots, offerFocus, previewExpand,
    ]);
    if (keyString === lastScreen) return;
    lastScreen = keyString;

    ctx.fillStyle = '#10232e';
    ctx.fillRect(0, 0, 420, 730);
    ctx.fillStyle = '#25404e';
    ctx.fillRect(0, 0, 420, 98);
    ctx.fillStyle = '#fbedcf';
    ctx.font = 'bold 24px Arial';
    ctx.textAlign = 'left';
    ctx.fillText(['PAID', 'PAY'].includes(mode) ? 'HOME BANK' : mode === 'CALLS' ? 'CALLS & MESSAGES' : 'MEMORY EXCHANGE', 24, 60);

    const text = (str, y, size = 44, color = '#ffffff', x = 210) => {
      ctx.fillStyle = color;
      ctx.font = 'bold ' + size + 'px Arial';
      ctx.textAlign = 'center';
      ctx.fillText(str, x, y);
    };
    const lerpCol = (c1, c2, k) => {
      const t = clamp(k, 0, 1);
      const r = Math.round(c1[0] + (c2[0] - c1[0]) * t);
      const g = Math.round(c1[1] + (c2[1] - c1[1]) * t);
      const b = Math.round(c1[2] + (c2[2] - c1[2]) * t);
      return `rgb(${r},${g},${b})`;
    };
    const drawDismissX = (hoverAmt = 0) => {
      const cx = 374, cy = 50, r = 24;
      if (hoverAmt > 0.05) {
        ctx.fillStyle = `rgba(241, 120, 102, ${0.22 + hoverAmt * 0.45})`;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 6 + hoverAmt * 5, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = hoverAmt > 0.4 ? '#c95344' : '#3a5566';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fff5e6';
      ctx.lineWidth = 4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx - 9, cy - 9);
      ctx.lineTo(cx + 9, cy + 9);
      ctx.moveTo(cx + 9, cy - 9);
      ctx.lineTo(cx - 9, cy + 9);
      ctx.stroke();
    };

    const drawGrid = ({ drainFirst = 0, activeIdx = -1, redactSixth = false, ghostSample = false, slotsFooter = false, alpha = 1 } = {}) => {
      ctx.save();
      ctx.globalAlpha = alpha;
      const cards = memories;
      cards.forEach((m, i) => {
        const x = 30 + 185 * (i % 2);
        const y = 238 + 112 * Math.floor(i / 2);
        const isFirstDrain = i === 0 && drainFirst > 0;
        const sold = state.sold.includes(m) && !isS003Sale;
        const isHighlighted = i === activeIdx;
        const isRedacted = redactSixth && i === 5;
        const isGhost = ghostSample && i === 0;

        let fill = sold ? '#3b4548' : '#395d68';
        if (isFirstDrain) fill = lerpCol([57, 93, 104], [62, 69, 72], drainFirst);
        if (isGhost) fill = '#23323a';
        if (isRedacted) fill = '#26343d';
        ctx.fillStyle = fill;
        ctx.fillRect(x, y, 175, 96);

        // Mini warm thumbnail strip at top of unsold card
        if (!sold && !isRedacted && !isGhost) {
          const thumbCols = ['#d99f5e', '#d68295', '#87a8c2', '#6ea388', '#b0865c', '#5b667c'];
          ctx.fillStyle = isFirstDrain ? lerpCol([217, 159, 94], [108, 112, 114], drainFirst) : thumbCols[i];
          ctx.fillRect(x + 8, y + 8, 159, 14);
        }
        if (isGhost) {
          ctx.strokeStyle = '#d98a70';
          ctx.lineWidth = 3;
          ctx.setLineDash([8, 6]);
          ctx.strokeRect(x + 3, y + 3, 169, 90);
          ctx.setLineDash([]);
        }
        if (isHighlighted) {
          ctx.strokeStyle = '#f6cb68';
          ctx.lineWidth = 5;
          ctx.strokeRect(x - 2, y - 2, 179, 100);
        }

        ctx.fillStyle = sold ? '#8f9b9e' : isGhost ? '#e6b8a8' : isRedacted ? '#7d8c94' : isFirstDrain ? lerpCol([255, 240, 202], [150, 156, 158], drainFirst) : '#fff0ca';
        ctx.font = 'bold 17px Arial';
        ctx.textAlign = 'center';
        ctx.fillText(isRedacted ? 'FINAL •••••' : memoryLabels[i], x + 87, y + 48);
        ctx.font = 'bold 22px Arial';
        ctx.fillText(
          sold ? 'SOLD' : isFirstDrain && drainFirst > 0.72 ? 'SELLING...' : isGhost ? 'ERASED' : isRedacted ? 'PRIVATE' : '$1,000',
          x + 87,
          y + 78
        );
        if (sold) {
          ctx.strokeStyle = '#d97a66';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.moveTo(x + 14, y + 14);
          ctx.lineTo(x + 161, y + 82);
          ctx.stroke();
        }
      });

      if (slotsFooter) {
        // S025: 6 compact card icons beneath 6 slot boxes
        for (let i = 0; i < 6; i++) {
          const sx = 34 + i * 59;
          ctx.fillStyle = '#253c47';
          ctx.fillRect(sx, 580, 48, 28);
          ctx.strokeStyle = '#f2cd75';
          ctx.lineWidth = 2;
          ctx.strokeRect(sx, 580, 48, 28);
          ctx.fillStyle = '#f2cd75';
          ctx.fillRect(sx + 10, 616, 28, 18);
        }
      }
      ctx.restore();
    };

    if (mode === 'OFFER') {
      drawDismissX(0);
      if (offerFocus === 'amount') {
        // S016 locked match on large $1,000
        text('OFFER AMOUNT', 175, 32, '#c8d6dc');
        ctx.fillStyle = '#274352';
        ctx.fillRect(28, 212, 364, 216);
        ctx.strokeStyle = '#f4c86b';
        ctx.lineWidth = 5;
        ctx.strokeRect(28, 212, 364, 216);
        text('$1,000', 330, 108, '#f4c86b');
        text('PER MEMORY', 398, 32, '#fff0ca');
        ctx.fillStyle = '#579a88';
        ctx.fillRect(44, 520, 332, 92);
        text('VIEW OFFER', 578, 36);
      } else if (offerFocus === 'title') {
        // S015 3/4 OTS showing SELL A MEMORY + breakfast preview
        text('SELL A', 196, 58, '#fff4dc');
        text('MEMORY', 256, 62, '#fff4dc');
        ctx.fillStyle = '#3f5f66';
        ctx.fillRect(58, 290, 304, 108);
        ctx.fillStyle = '#d99f5e';
        ctx.fillRect(72, 304, 92, 80);
        ctx.fillStyle = '#4a2c1e';
        ctx.fillRect(92, 328, 48, 38);
        text('BREAKFAST PREVIEW', 340, 19, '#fbedcf', 265);
        text('EARN $1,000', 462, 42, '#f4c86b');
        ctx.fillStyle = '#579a88';
        ctx.fillRect(44, 528, 332, 96);
        text('VIEW OFFER', 588, 36);
      } else {
        // S002 / S014 waking offer with breakfast thumbnail
        text('SELL A MEMORY', 176, 40, '#fff4dc');
        ctx.fillStyle = '#395d68';
        ctx.fillRect(46, 206, 328, 128);
        ctx.fillStyle = '#d99f5e';
        ctx.fillRect(62, 222, 98, 96);
        ctx.fillStyle = '#4a2c1e';
        ctx.fillRect(88, 250, 44, 38);
        text('SUNDAY', 258, 24, '#fbedcf', 262);
        text('BREAKFAST', 288, 24, '#fbedcf', 262);
        text('$1,000', 432, 86, '#f4c86b');
        text('PER MEMORY', 488, 30, '#c8d6dc');
        ctx.fillStyle = '#579a88';
        ctx.fillRect(44, 535, 332, 96);
        text('VIEW OFFER', 596, 36);
      }
    } else if (mode === 'DISMISS_TO_GRID') {
      // S017: dismiss X highlighted while 6-card preview expands underneath
      drawDismissX(dismissHover);
      text('DELETE OFFER?', 154, 30, '#f1ac96');
      text('6 MEMORIES FOUND', 198, 28, '#f4c86b');
      drawGrid({ redactSixth: true, alpha: 0.42 + previewExpand * 0.58 });
    } else if (mode === 'BALANCE') {
      text('BANK BALANCE', 178, 32, '#c8d6dc');
      text(isS004Transfer ? '$0 → $1,000' : cash(state.bankBalance), 278, isS004Transfer ? 58 : 82, '#f2cd75');
      text('TRANSFER RECEIVED', 346, 27, '#b7e0ce');
      text(state.remaining + ' OF 6 LEFT', 392, 28, '#fbedcf');
      // 6 slot strip crossing out sold slots
      for (let i = 0; i < 6; i++) {
        const sx = 32 + i * 60;
        const sold = state.sold.includes(memories[i]);
        ctx.fillStyle = sold ? '#3a454a' : '#2e5563';
        ctx.fillRect(sx, 430, 50, 74);
        ctx.strokeStyle = sold ? '#d97a66' : '#6f9ca8';
        ctx.lineWidth = 3;
        ctx.strokeRect(sx, 430, 50, 74);
        if (sold) {
          ctx.beginPath();
          ctx.moveTo(sx + 6, 436);
          ctx.lineTo(sx + 44, 498);
          ctx.moveTo(sx + 44, 436);
          ctx.lineTo(sx + 6, 498);
          ctx.stroke();
        }
      }
      text('1 SOLD — BREAKFAST', 558, 24, '#e6a593');
    } else if (mode === 'CLOCK') {
      text(id >= 145 ? '5:54 PM' : id >= 97 ? '4:00 PM' : '6:00 PM', 300, 72);
      text(id >= 145 ? '6 MINUTES LEFT' : id >= 97 ? '2 HOURS LEFT' : 'FINAL DEADLINE', 420, 36, '#f1ac78');
    } else if (mode === 'CALLS') {
      text('LOAN REQUESTS', 162, 36, '#fbedcf');
      const entries = [
        ['MOM', 'NOT AVAILABLE'],
        ['BROTHER', 'NOT AVAILABLE'],
        ['CO-WORKER', 'VOICEMAIL'],
        ['BANK DESK', 'NO EXTENSION'],
      ];
      const baseOff = scrollOffset * 90;
      entries.forEach(([who, status], j) => {
        const y = 205 + j * 116 - baseOff;
        if (y < 110 || y > 680) return;
        ctx.fillStyle = '#2e4654';
        ctx.fillRect(28, y, 364, 96);
        text(who, y + 36, 26, '#fbedcf');
        text(status, y + 72, 24, '#ed9c87');
      });
    } else if (mode === 'PAY') {
      text('PAY BANK', 210, 60);
      text('$6,000', 350, 82, '#f4c86b');
      text('CONFIRM', 585, 49, '#83d2ae');
    } else if (mode === 'PAID') {
      text('PAYMENT', 250, 58, '#83d2ae');
      text('RECEIVED', 312, 58, '#83d2ae');
      text('$6,000 PAID', 445, 49);
      text('DEADLINE CLEARED', 548, 31, '#83d2ae');
    } else if (id === 165) {
      ctx.fillStyle = '#f8ebd8';
      ctx.fillRect(0, 0, 420, 730);
    } else if (mode === 'PHOTO') {
      text('NEW PHOTO', 181, 42);
      ctx.fillStyle = '#d4c7a7';
      ctx.fillRect(34, 220, 352, 320);
      for (let i = 0; i < 2; i++) {
        ctx.fillStyle = i ? '#765067' : '#34546f';
        ctx.fillRect(70 + 160 * i, 390, 120, 110);
        ctx.fillStyle = '#d9a276';
        ctx.beginPath();
        ctx.ellipse(130 + i * 160, 337, 53, 70, 0, 0, 7);
        ctx.fill();
      }
      text('TOGETHER', 615, 36);
    } else {
      if (showEraseWarning) {
        // S029 permanent erase warning banner
        ctx.fillStyle = '#a83c32';
        ctx.fillRect(20, 114, 380, 76);
        text('PERMANENT ERASE', 146, 26, '#fff5e6');
        text('CANNOT UNDO', 176, 22, '#ffd6a6');
      } else {
        text(cash(state.bankBalance), 162, 54, '#f2cd75');
        text(id === 26 ? '$1,000 PER CARD' : state.remaining + ' OF 6 LEFT', 204, 26, id === 26 ? '#fbedcf' : '#c5d4da');
      }

      drawGrid({
        drainFirst: cardDrain,
        activeIdx: swipeIndex,
        redactSixth: redactLast,
        ghostSample: showEraseWarning,
        slotsFooter: showSixSlots,
      });

      if (showDisabledReplace) {
        // S028 disabled replace control
        ctx.fillStyle = '#2d373d';
        ctx.fillRect(36, 588, 348, 84);
        ctx.strokeStyle = '#d97a66';
        ctx.lineWidth = 4;
        ctx.strokeRect(36, 588, 348, 84);
        text('CHOOSE DIFFERENT', 636, 26, '#8f9ba0');
        text('DISABLED', 662, 18, '#ed9c87');
        ctx.strokeStyle = '#c94a3c';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.moveTo(46, 598);
        ctx.lineTo(374, 662);
        ctx.moveTo(374, 598);
        ctx.lineTo(46, 662);
        ctx.stroke();
      } else if (!showSixSlots) {
        // Primary SELL button with live press depression & ripple feedback
        const btnShift = pressed || pressAmount > 0.72 ? 5 : Math.round(pressAmount * 3);
        const btnFill = state.remaining
          ? lerpCol([180, 122, 69], [232, 166, 78], pressAmount)
          : '#40595d';
        ctx.fillStyle = '#18242b';
        ctx.fillRect(44, 604, 332, 77);
        ctx.fillStyle = btnFill;
        ctx.fillRect(44, 598 + btnShift, 332, 77);
        if (pressed || pressAmount > 0.72) {
          ctx.strokeStyle = 'rgba(255,244,210,0.92)';
          ctx.lineWidth = 5;
          ctx.strokeRect(46, 600 + btnShift, 328, 73);
          ctx.strokeStyle = `rgba(255,235,175,${clamp(1.2 - pressAmount * 0.4, 0.25, 0.9)})`;
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(210, 636 + btnShift, 26 + pressAmount * 52, 0, Math.PI * 2);
          ctx.stroke();
        }
        text(state.remaining ? 'SELL' : 'COMPLETE', 648 + btnShift, 37);
      }
    }
    pt.needsUpdate = true;
  }

  const shotFor = (t) => activeShot(board.shots, clamp(t, 0, board.durationSec - 0.000001));
  let current = null;

  function renderAt(time) {
    const t = clamp(time, 0, board.durationSec - 0.000001);
    const s = shotFor(t);
    const id = shotNumber(s);
    const p = clamp((t - s.startSec) / (s.endSec - s.startSec));
    const e = smoothstep(p);
    const isLockedEvidence = s.camera.mode === 'LOCKED_EVIDENCE';
    const isShockHold = s.camera.mode === 'SHOCK_HOLD';
    const stillness = isLockedEvidence ? 0.0 : isShockHold ? 0.15 : 1.0;
    const mem = ['B', 'P', 'N', 'Y7', 'H5', 'F'].includes(s.location);
    const paid = id >= 168;

    for (const [k, w] of Object.entries(worlds)) w.g.visible = k === s.location;
    for (const a of chars) resetCharacter(a, t, { stillness });
    setCharOpacity(dadPast, 1);
    setCharOpacity(grandfather, 1);
    for (const o of Object.values(props)) {
      o.visible = false;
      o.rotation.set(0, 0, 0);
      o.scale.setScalar(1);
    }
    props.box.userData.updateProgress?.(id === 7 ? clamp(0.15 + e * 0.85, 0, 1) : 1);
    const world = worlds[s.location];

    // Mood lighting presets aligned to design-spec.md
    if (s.location === 'F') {
      scene.background.set(id === 24 ? 0x0b111b : 0x101824);
      key.color.set(0x88a6cc);
      key.intensity = id === 24 ? 0.22 : 0.65;
      key.position.set(2.5, 3.2, 2.8);
      rim.color.set(0x6c8bb8);
      rim.intensity = id === 24 ? 0.16 : 0.42;
      probe.intensity = id === 24 ? 0.12 : 0.32;
      if (world.lamp) world.lamp.intensity = id === 24 ? 4.2 : 2.8;
    } else if (s.location === 'D') {
      const isNight = (id >= 141 && id <= 142) || id >= 176;
      scene.background.set(isNight ? 0x182330 : 0x2b3440);
      key.color.set(isNight ? 0x93add0 : 0xe8bc92);
      key.intensity = isNight ? 0.95 : 1.55;
      key.position.set(-2.8, 3.6, 3.5);
      rim.color.set(0x9ab8d8);
      rim.intensity = 0.72;
      probe.intensity = 0.55;
      if (world.lamp) world.lamp.intensity = 2.4;
    } else if (s.location === 'Y' || s.location === 'Y7') {
      scene.background.set(0x9ec7de);
      key.color.set(mem ? 0xffe0ad : 0xf5e5cc);
      key.intensity = 3.0;
      key.position.set(-3.2, 5.6, 4.2);
      rim.color.set(0xc0d9ed);
      rim.intensity = 0.95;
      probe.intensity = 1.25;
    } else if (mem) {
      if (id === 5) {
        // Smooth warm-memory -> cool-empty fade across S005
        const fadeOut = smoothstep((p - 0.25) / 0.65);
        scene.background.setHex(0x2d2824).lerp(new T.Color(0x1f2e38), fadeOut);
        key.color.setHex(0xffd79e).lerp(new T.Color(0x8fa9bd), fadeOut);
        key.intensity = 3.05 * (1 - fadeOut * 0.52);
        key.position.set(-3.4, 4.8, 3.8);
        rim.color.setHex(0xf0c28c).lerp(new T.Color(0x7c9cb8), fadeOut);
        rim.intensity = 0.95 * (1 - fadeOut * 0.35);
        probe.intensity = 1.0 * (1 - fadeOut * 0.42);
      } else {
        scene.background.set(0x2d2824);
        key.color.set(0xffd79e);
        key.intensity = 3.05;
        key.position.set(-3.4, 4.8, 3.8);
        rim.color.set(0xf0c28c);
        rim.intensity = 0.95;
        probe.intensity = 1.0;
      }
    } else if (paid || id >= 176) {
      scene.background.set(0x252c36);
      key.color.set(0xffcb94);
      key.intensity = 2.35;
      key.position.set(-3.8, 3.4, 3.8);
      rim.color.set(0x8ea9cc);
      rim.intensity = 1.05;
      probe.intensity = 0.85;
    } else {
      const coolAmt = id === 13 ? smoothstep((p - 0.35) / 0.65) : 0;
      scene.background.setHex(0x1f2e38);
      key.color.setHex(0xdfe8f0).lerp(new T.Color(0xa6bfd6), coolAmt);
      key.intensity = 2.45 * (1 - coolAmt * 0.28);
      key.position.set(-3.6, 5.0, 3.9);
      rim.color.set(0x94b8d6);
      rim.intensity = 1.18;
      probe.intensity = 0.92 * (1 - coolAmt * 0.22);
    }

    if (world.clock) {
      const hours = id < 6 ? 3.83 : id === 6 ? 3.83 - (3.83 - 3.5) * e : id < 98 ? 3.5 + (id - 6) / 200 : id < 132 ? 4 : 5.9;
      world.clock.hand.rotation.z = -hours * Math.PI / 6;
      world.clock.minute.rotation.z = -(hours % 1) * Math.PI * 2;
    }

    const staged = stageShot({
      T,
      s,
      id,
      p,
      e,
      t,
      locked: isLockedEvidence,
      stillness,
      actors: { dad, dadPast, grandfather, girl, young, baby, chars },
      props,
      worlds,
      smoke,
      absence,
      cameraProp,
      tiny,
      large,
      drawPhone,
      setCharOpacity,
    });

    // Storyboard-motivated camera staging (zero algorithmic id%5 yaw!)
    // LOCKED_EVIDENCE strictly enforces 0.0 camera drift!
    const lens = s.camera.lensMm;
    camera.fov = (2 * Math.atan(36 / (2 * lens * (width / height))) * 180) / Math.PI;
    const fov = (camera.fov * Math.PI) / 180;
    const distance = staged.camDist ?? clamp(staged.focusSize / (2 * Math.tan(fov / 2)), 0.95, 8.5);
    const effMotion = isLockedEvidence ? 0 : stillness;
    const gentle = id === 143 || id === 174 ? 0.25 : 1.0;

    const target = staged.focus.clone();
    if (effMotion > 0) {
      target.x += (p - 0.5) * (staged.panDelta || 0.028) * effMotion * gentle;
      target.y += (p - 0.5) * (staged.tiltDelta || 0) * effMotion * gentle;
      target.y += 0.006 * Math.sin(t * 1.4 + id * 0.23) * effMotion * gentle;
    }

    const camYaw = staged.yaw + (staged.panDelta ? (p - 0.5) * 0.08 * effMotion : 0);
    const camElev = staged.elev + (staged.elevDelta ? (p - 0.5) * staged.elevDelta * effMotion : 0);
    const radial = distance * (1 + (staged.pushAmount || -0.028) * (p - 0.5) * effMotion * gentle);
    const travel = effMotion * gentle * (s.camera.mode === 'MOTIVATED_MOVE' ? 0.1 : 0.032);
    camera.position.set(
      target.x + Math.sin(camYaw) * radial,
      target.y + radial * camElev + effMotion * 0.008 * Math.cos(t * 1.3) * gentle,
      target.z + Math.cos(camYaw) * radial + travel * (p - 0.5)
    );
    camera.lookAt(target);
    camera.rotation.z += effMotion * 0.003 * Math.sin(t * 0.95);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld(true);

    // Expose live character joint diagnostics for verify-preview.cjs!
    const visibleChars = chars.filter((a) => a.root.visible);
    const poseSnapshot = {};
    for (const a of visibleChars) {
      poseSnapshot[a.root.name] = {
        pos: a.root.position.toArray(),
        rotY: a.root.rotation.y,
        hipY: a.joints.hips.position.y,
        leftHipX: a.joints.leftLeg.hip.rotation.x,
        rightHipX: a.joints.rightLeg.hip.rotation.x,
        leftShoulderX: a.joints.leftArm.shoulder.rotation.x,
        rightShoulderX: a.joints.rightArm.shoulder.rotation.x,
        rightElbowX: a.joints.rightArm.elbow.rotation.x,
        rightWrist: a.joints.rightArm.hand.rotation.toArray().slice(0, 3),
        chestX: a.joints.chest.rotation.x,
        chestY: a.joints.chest.rotation.y,
        headX: a.joints.headGroup.rotation.x,
        headY: a.joints.headGroup.rotation.y,
        leftFootY: a.joints.leftLeg.foot.getWorldPosition(new T.Vector3()).y,
        rightFootY: a.joints.rightLeg.foot.getWorldPosition(new T.Vector3()).y,
        isSupine: Math.abs(a.root.rotation.x) > 1.0,
      };
    }

    current = {
      id: s.id,
      time: t,
      shot: s,
      focus: staged.focusName,
      bank: s.economy.after.bankBalance,
      remaining: s.economy.after.remaining,
      position: camera.position.toArray(),
      quaternion: camera.quaternion.toArray(),
      fov: camera.fov,
      visible: visibleChars.map((a) => a.root.name),
      poses: poseSnapshot,
    };
    return current;
  }

  renderAt(0);
  return {
    scene,
    camera,
    renderAt,
    shotFor,
    meta: { width, height, duration: board.durationSec, style: 'urban-clay-diorama', status: 'choreographed-v2' },
    get current() {
      return current;
    },
  };
}
