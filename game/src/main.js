// Dawncatch Cove — boot, state machine, and the fishing itself.
//
// The loop: pick a spot, hold to charge a cast into the feeding ring,
// ignore the nibble fake-outs, strike on the plunge, then fight the
// fish with tension and lean. Catches are counted, logged and paid on
// the spot; between days the shop turns coins into better gear.

import { makeRng, clamp, lerp, easeOut } from './rng.js';
import { SPOTS, SPECIES, GEAR, DAY_LENGTH, dayPartAt, dayQuota, rollSpecies, rollWeight, catchValue } from './species.js';
import {
  W, H, WATER_Y, FISHER_X, paletteAt, drawSky, drawWater, drawFish,
  drawDockAndFisher, drawLine, drawBobber, drawRipple,
} from './art.js';
import {
  drawTopBar, drawSpotTabs, drawMiniLog, drawPowerMeter, drawTensionMeter,
  drawHint, drawBanner, drawCaughtCard, drawTitle, drawLogShop, drawHelp,
  drawPause, drawDayEndBanner, roundRect,
} from './hud.js';
import { initAudio, toggleMute, isMuted, sfx } from './audio.js';
import { applyShot } from './shots.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 20261213;
const rng = makeRng(seed);
const shotName = params.get('shot');

const state = {
  phase: 'title',           // title idle charging flying waiting bite fight caught escaped
  overlay: 'none',          // none log help pause dayend
  time: 0,
  day: 1, dayT: 0.04,
  coins: 40, caughtToday: 0, dayWorth: 0, totalCaught: 0, quotasBeaten: 0,
  log: [], bestToday: null,
  gear: { rod: 0, line: 0, bait: 0, lantern: 0 },
  spotIndex: 0,
  power: 0, powerDir: 1,
  bobber: null,             // {x, y, tx, t, fromX, fromY}
  inRing: false,
  nibble: false, nibbleT: 0, biteIn: 0, nibblesLeft: 0, biteWindow: 0,
  hooked: null,             // {species, kg, value}
  tension: 0, fishDist: 0, fishStamina: 1, fishPull: 0, pullT: 0,
  surge: 'calm', surgeT: 3,           // calm -> warn -> run
  jumpT: -1, jumpIn: 4,
  overT: 0, slackT: 0,
  reeling: false, lean: 0, held: new Set(),
  caughtCard: null,
  banner: '', bannerSub: '', bannerColor: '#ffc94d', bannerT: 0,
  buttons: [], muted: false,
  shotMode: Boolean(shotName),
  mouse: { x: W / 2, y: H / 2 },
};

const spot = () => SPOTS[state.spotIndex];
const ringX = (s = spot()) => s.ringX * W;
const ringRadius = () => 62 + state.gear.rod * 9;
const castTargetX = (power) => W * (0.42 + 0.56 * power);

// ---- scenery that lives outside the state machine --------------------

const clouds = Array.from({ length: 7 }, (_, i) => ({
  x: rng.range(0, W), y: rng.range(36, 190), s: rng.range(0.7, 1.5),
  speed: rng.range(4, 11), alpha: rng.range(0.55, 0.88),
  puffs: [[0, 0, 62, 20], [-44, 6, 42, 15], [46, 7, 48, 16], [8, -13, 40, 17]],
  phase: i,
}));
const birds = Array.from({ length: 6 }, () => ({
  x: rng.range(0, W), y: rng.range(60, 210), speed: rng.range(16, 30), phase: rng.range(0, 9),
}));
const kelp = Array.from({ length: 26 }, () => ({
  x: rng.range(360, W - 16), h: rng.range(52, 168), phase: rng.range(0, 9),
  width: rng.range(4, 7.5),
  color: rng.pick(['rgba(28,92,66,0.75)', 'rgba(36,110,78,0.7)', 'rgba(22,76,84,0.8)']),
}));
const bubbles = Array.from({ length: 34 }, () => ({
  x: rng.range(380, W - 20), y: rng.range(WATER_Y + 30, H - 16),
  r: rng.range(1.6, 4.4), speed: rng.range(9, 26), phase: rng.range(0, 9), a: rng.next(),
}));
const ambientFish = Array.from({ length: 10 }, () => {
  const species = rng.pick(SPECIES);
  return {
    species, x: rng.range(400, W), y: rng.range(WATER_Y + 46, H - 70),
    dir: rng.chance(0.5) ? 1 : -1, speed: rng.range(14, 38),
    len: rng.range(38, 92), phase: rng.range(0, 9),
  };
});
let ripples = [];
let particles = [];
let floaters = [];

function addRipple(x, big = false, color) {
  ripples.push({ x, y: WATER_Y + 4, r: big ? 16 : 8, alpha: 0.85, color });
}
function splash(x, count = 22, power = 1) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x: x + rng.range(-8, 8), y: WATER_Y + 2,
      vx: rng.range(-70, 70) * power, vy: rng.range(-230, -70) * power,
      r: rng.range(1.6, 4.2), life: rng.range(0.4, 0.9), t: 0,
      color: 'rgba(225,246,255,',
    });
  }
}
function sparkle(x, y, count = 18) {
  for (let i = 0; i < count; i++) {
    particles.push({
      x, y, vx: rng.range(-90, 90), vy: rng.range(-120, 30),
      r: rng.range(1.8, 3.6), life: rng.range(0.5, 1.1), t: 0,
      color: 'rgba(255,214,110,',
    });
  }
}
function banner(main, sub = '', color = '#ffc94d', hold = 2.2) {
  state.banner = main; state.bannerSub = sub; state.bannerColor = color;
  state.bannerT = hold;
}
function announce(msg) { statusEl.textContent = msg; }

// ---- the fishing ------------------------------------------------------

function startDay(day) {
  state.day = day;
  state.dayT = 0.02;
  state.caughtToday = 0;
  state.dayWorth = 0;
  state.log = [];
  state.bestToday = null;
  state.phase = 'idle';
  state.overlay = 'none';
  state.bobber = null;
  state.hooked = null;
  banner(`Day ${day}`, `Quota: ${dayQuota(day)} coins by dusk`, '#fff3d6', 2.6);
  announce(`Day ${day}. Quota ${dayQuota(day)} coins.`);
}

function beginCharge() {
  if (state.phase !== 'idle') return;
  state.phase = 'charging';
  state.power = 0;
  state.powerDir = 1;
}

function releaseCast() {
  if (state.phase !== 'charging') return;
  const tx = castTargetX(state.power);
  state.phase = 'flying';
  state.bobber = { x: 430, y: 250, tx, t: 0, fromX: 430, fromY: 250, arc: 130 + state.power * 150 };
  state.inRing = Math.abs(tx - ringX()) <= ringRadius();
  sfx.cast();
}

function landBobber() {
  const b = state.bobber;
  b.x = b.tx; b.y = WATER_Y;
  state.phase = 'waiting';
  splash(b.x, state.inRing ? 16 : 10, 0.7);
  addRipple(b.x, true, state.inRing ? '255,214,110' : undefined);
  sfx.plop();
  if (state.inRing) banner('In the ring!', 'The fish are already circling…', '#ffc94d', 1.6);

  const part = dayPartAt(state.dayT);
  const hot = spot().bestAt === part || (spot().id === 'reeds' && part === 'dawn')
    || (spot().id === 'lantern' && part === 'dusk');
  let wait = rng.range(3.2, 7.5) / spot().biteSpeed;
  wait /= 1 + state.gear.bait * 0.28;
  if (state.inRing) wait *= 0.55;
  if (hot) wait *= 0.75;
  state.biteIn = Math.max(1.4, wait);
  state.nibblesLeft = rng.int(0, 3);
  state.nibble = false;
  state.nibbleT = 0;
  // Roll the fish now: it is the shadow that circles your bobber.
  const species = rollSpecies(rng, spot(), part, state.gear, state.inRing);
  const kg = rollWeight(rng, species);
  state.hooked = { species, kg, value: catchValue(species, kg) };
}

function pressAction() {
  // One button — SPACE or mouse — does whatever the moment asks.
  if (state.overlay === 'dayend') return;
  if (state.overlay !== 'none') return;
  switch (state.phase) {
    case 'title': startDay(1); break;
    case 'idle': beginCharge(); break;
    case 'waiting':
      // Striking at a nibble scares the fish clean away.
      banner('Too soon!', 'That was only a nibble. The shadow is gone.', '#ff9d8a', 2);
      sfx.escape();
      state.phase = 'escaped';
      state.escapeT = 1.3;
      if (state.bobber) splash(state.bobber.x, 12, 0.8);
      break;
    case 'bite': hookFish(); break;
    case 'caught': case 'escaped':
      state.phase = 'idle'; state.bobber = null; state.caughtCard = null;
      break;
    default: break;
  }
}

function releaseAction() {
  if (state.phase === 'charging') releaseCast();
}

function hookFish() {
  const { species } = state.hooked;
  state.phase = 'fight';
  state.tension = 0.42;
  state.fishDist = clamp((state.bobber.x - FISHER_X) / 26, 12, 34);
  state.fishStamina = 1;
  state.surge = 'calm';
  state.surgeT = rng.range(1.6, 3.2);
  state.fishPull = 0;
  state.pullT = rng.range(1.2, 2.4);
  state.jumpT = -1;
  state.jumpIn = rng.range(2.5, 5);
  state.overT = 0; state.slackT = 0;
  splash(state.bobber.x, 30, 1.15);
  addRipple(state.bobber.x, true);
  sfx.hook(); sfx.splash(true);
  banner(species.rarity === 'legendary' ? 'SOMETHING HUGE!' : 'Hooked!',
    'Hold to reel — ease off when it runs', '#ffc94d', 1.7);
  announce(`Hooked a ${species.name}!`);
}

function landFish() {
  const { species, kg, value } = state.hooked;
  state.phase = 'caught';
  state.caughtToday += 1;
  state.totalCaught += 1;
  state.dayWorth += value;
  state.coins += value;
  const entry = { species, kg, value, spotName: spot().name, part: dayPartAt(state.dayT) };
  state.log.push(entry);
  const isRecord = !state.bestToday || kg > state.bestToday.kg;
  if (isRecord) state.bestToday = entry;
  state.caughtCard = { species, kg, value, isRecord: isRecord && state.caughtToday > 1 };
  state.tension = 0.25;
  sparkle(430, 330, species.rarity === 'legendary' ? 46 : 22);
  splash(430, 18, 0.8);
  floaters.push({ x: 470, y: 300, text: `+${value} 🪙`, t: 0 });
  sfx.fanfare(species.rarity === 'legendary' || species.rarity === 'epic');
  sfx.coin();
  announce(`Caught a ${species.name}, ${kg.toFixed(2)} kilograms, worth ${value} coins. Catch number ${state.caughtToday} today.`);
}

function loseFish(reason) {
  state.phase = 'escaped';
  state.escapeT = 1.8;
  state.tension = 0;
  if (reason === 'snap') {
    banner('SNAP!', 'The line gave out. Ease off in the red.', '#ff8a7a', 2.4);
    sfx.snap();
  } else if (reason === 'slack') {
    banner('It shook free…', 'Too much slack. Keep the line singing.', '#ff9d8a', 2.4);
    sfx.escape();
  } else if (reason === 'spooled') {
    banner('Spooled!', 'It took every metre of line you had.', '#ff8a7a', 2.4);
    sfx.escape();
  } else {
    banner('It got away…', 'The bobber settles. Cast again.', '#ff9d8a', 2.2);
    sfx.escape();
  }
  announce('The fish got away.');
}

function endDay() {
  const quota = dayQuota(state.day);
  if (state.dayWorth >= quota) state.quotasBeaten += 1;
  state.phase = 'idle';
  state.bobber = null;
  state.hooked = null;
  state.overlay = 'dayend';
  sfx.dayEnd();
  announce(`Day ${state.day} over. ${state.caughtToday} fish worth ${state.dayWorth} coins.`);
}

function buyGear(id) {
  const gear = GEAR.find((g) => g.id === id);
  const level = state.gear[id];
  if (!gear || level >= 3) return;
  const price = gear.prices[level];
  if (state.coins < price) { sfx.deny(); return; }
  state.coins -= price;
  state.gear[id] += 1;
  sfx.buy();
  banner(`${gear.levels[level + 1]}!`, gear.blurb[level + 1], '#7fd08a', 1.8);
  announce(`Bought ${gear.levels[level + 1]}.`);
}

// ---- update -----------------------------------------------------------

let reelClickT = 0;

function update(dt) {
  state.time += dt;
  const t = state.time;
  if (state.shotMode) return; // screenshot scenes hold their pose, splash and all

  for (const b of bubbles) {
    b.y -= b.speed * dt;
    if (b.y < WATER_Y + 12) { b.y = H - rng.range(10, 60); b.x = rng.range(380, W - 20); }
  }
  for (const f of ambientFish) {
    f.x += f.dir * f.speed * dt;
    f.y += Math.sin(t * 0.8 + f.phase) * 6 * dt;
    if (f.x > W + 90) { f.x = 380; }
    if (f.x < 330) { f.x = W + 60; }
  }
  ripples = ripples.filter((r) => (r.r += dt * 46, r.alpha -= dt * 0.55, r.alpha > 0));
  particles = particles.filter((p) => {
    p.t += dt;
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 520 * dt;
    return p.t < p.life;
  });
  floaters = floaters.filter((f) => (f.t += dt, f.y -= dt * 42, f.t < 1.6));
  if (state.bannerT > 0) state.bannerT -= dt;

  if (state.overlay !== 'none') return;

  state.lean = (state.held.has('right') ? 1 : 0) - (state.held.has('left') ? 1 : 0);
  state.reeling = state.phase === 'fight' && (state.held.has('press'));

  if (state.phase !== 'title') {
    state.dayT += dt / DAY_LENGTH;
    if (state.dayT >= 1) { endDay(); return; }
  }

  switch (state.phase) {
    case 'charging': {
      state.power += state.powerDir * dt * 0.85;
      if (state.power >= 1) { state.power = 1; state.powerDir = -1; }
      if (state.power <= 0) { state.power = 0; state.powerDir = 1; }
      break;
    }
    case 'flying': {
      const b = state.bobber;
      b.t += dt / 0.95;
      const k = clamp(b.t, 0, 1);
      b.x = lerp(b.fromX, b.tx, k);
      b.y = lerp(b.fromY, WATER_Y, k) - Math.sin(k * Math.PI) * b.arc;
      if (b.t >= 1) landBobber();
      break;
    }
    case 'waiting': {
      state.biteIn -= dt;
      if (state.nibbleT > 0) {
        state.nibbleT -= dt;
        state.nibble = state.nibbleT > 0;
      } else if (state.nibblesLeft > 0 && state.biteIn < state.nibblesLeft * 1.5 && rng.chance(dt * 0.8)) {
        state.nibblesLeft -= 1;
        state.nibble = true;
        state.nibbleT = 0.45;
        addRipple(state.bobber.x);
        sfx.nibble();
      }
      if (rng.chance(dt * 0.5)) addRipple(state.bobber.x + rng.range(-30, 30));
      if (state.biteIn <= 0) {
        state.phase = 'bite';
        state.biteWindow = 0.8 + state.gear.bait * 0.12;
        state.nibble = false;
        splash(state.bobber.x, 14, 0.8);
        addRipple(state.bobber.x, true, '255,214,110');
        sfx.bite();
      }
      break;
    }
    case 'bite': {
      state.biteWindow -= dt;
      if (state.biteWindow <= 0) loseFish('missed');
      break;
    }
    case 'fight': updateFight(dt); break;
    case 'escaped': {
      state.escapeT -= dt;
      if (state.escapeT <= 0) { state.phase = 'idle'; state.bobber = null; }
      break;
    }
    default: break;
  }
}

function updateFight(dt) {
  const { species, kg } = state.hooked;
  const sizeFactor = clamp(kg / species.kg[1], 0.35, 1);
  const strength = species.fight * (0.55 + sizeFactor * 0.65);
  const tired = 1 - state.fishStamina * 0.55; // a tired fish pulls less

  // Surge cycle: calm, a telegraphed warning shake, then the run.
  state.surgeT -= dt;
  if (state.surgeT <= 0) {
    if (state.surge === 'calm') {
      state.surge = 'warn'; state.surgeT = 0.65;
      banner('It’s about to run…', 'Ease off!', '#ffcf87', 0.9);
    } else if (state.surge === 'warn') {
      state.surge = 'run'; state.surgeT = rng.range(1.0, 1.9);
      state.fishPull = rng.chance(0.5) ? 1 : -1;
      sfx.splash();
      splash(fightFishPos().x, 20, 1);
    } else {
      state.surge = 'calm';
      state.surgeT = rng.range(1.8, 3.6) / (0.5 + strength);
    }
  }
  // Sideways pull changes between runs too; lean against it.
  state.pullT -= dt;
  if (state.pullT <= 0 && state.surge !== 'run') {
    state.fishPull = rng.pick([-1, 0, 1, 1, -1]);
    state.pullT = rng.range(1.4, 2.8);
  }
  const leaningRight = state.lean !== 0 && state.lean === -state.fishPull;
  const leaningWrong = state.lean !== 0 && state.lean === state.fishPull;

  // Leaps: glorious, and a tension spike if you keep winding.
  state.jumpIn -= dt;
  if (state.jumpT < 0 && state.jumpIn <= 0 && state.fishDist < 26) {
    state.jumpT = 0;
    splash(fightFishPos().x, 26, 1.1);
    sfx.splash();
  }
  if (state.jumpT >= 0) {
    state.jumpT += dt / 0.85;
    if (state.jumpT >= 1) {
      state.jumpT = -1;
      state.jumpIn = rng.range(3, 6.5);
      splash(fightFishPos().x, 30, 1.2);
      sfx.splash(true);
    }
  }

  const running = state.surge === 'run';
  if (state.reeling) {
    reelClickT -= dt;
    if (reelClickT <= 0) { sfx.reelClick(); reelClickT = 0.09; }
    const gain = (3.7 + state.gear.rod * 0.65) * (state.tension < 0.16 ? 0.4 : 1)
      * (leaningRight ? 1.25 : 1) * (0.75 + tired * 0.45);
    state.fishDist -= gain * dt;
    state.tension += dt * (0.23 + strength * 0.27 + (running ? 0.42 : 0)
      + (state.jumpT >= 0 ? 0.34 : 0) - state.gear.line * 0.045
      - (leaningRight ? 0.16 : 0) + (leaningWrong ? 0.14 : 0));
    if (state.tension > 0.72 && state.tension < 0.92 && rng.chance(dt * 2.2)) sfx.strain();
  } else {
    state.tension -= dt * (0.62 - strength * 0.16);
    state.fishDist += dt * (0.25 + strength * 1.1 * tired + (running ? 2.4 * tired : 0));
  }
  state.tension = clamp(state.tension, 0, 1.05);

  // Stamina drains fastest while you gain line in the green.
  const inGreen = state.tension >= 0.16 && state.tension <= 0.72;
  state.fishStamina -= dt * (state.reeling && inGreen ? 0.07 : 0.018)
    / (0.45 + species.stamina * 0.75);
  state.fishStamina = clamp(state.fishStamina, 0, 1);
  if (state.fishStamina <= 0) state.fishDist -= dt * 3.2; // spent: it comes to you

  if (state.tension >= 1) {
    state.overT += dt;
    if (state.overT > 0.3 + state.gear.line * 0.28) { loseFish('snap'); return; }
  } else state.overT = Math.max(0, state.overT - dt * 2);

  if (state.tension <= 0.03 && !state.reeling) {
    state.slackT += dt;
    if (state.slackT > 1.7) { loseFish('slack'); return; }
  } else state.slackT = 0;

  if (state.fishDist <= 2.4) { landFish(); return; }
  if (state.fishDist > 44) { loseFish('spooled'); return; }
  if (rng.chance(dt * (running ? 6 : 1.6))) addRipple(fightFishPos().x);
}

// Where the hooked fish is on screen right now.
function fightFishPos() {
  if (state.shotFishPos) return state.shotFishPos;
  const x = FISHER_X + state.fishDist * 26;
  const depthY = WATER_Y + 60 + spot().depth * 150;
  let y = depthY + Math.sin(state.time * 2.1) * 16;
  let angle = Math.sin(state.time * 3.2) * 0.16 + (state.surge === 'run' ? 0.22 : 0);
  if (state.jumpT >= 0) {
    const k = state.jumpT;
    y = WATER_Y - Math.sin(k * Math.PI) * 128 + 6;
    angle = lerp(-0.75, 0.85, k);
  }
  if (state.phase === 'caught') { return { x: 438, y: 348 + Math.sin(state.time * 6) * 7, angle: 1.25 }; }
  return { x: clamp(x, 400, W - 60), y, angle };
}

function interestedFishPos() {
  // The shadow circling the bobber while you wait.
  const b = state.bobber;
  const a = state.time * 0.85;
  const r = state.phase === 'bite' ? 12 : 74 + Math.sin(state.time * 0.6) * 26;
  return {
    x: b.x + Math.cos(a) * r,
    y: WATER_Y + 52 + spot().depth * 90 + Math.sin(a * 1.7) * 22,
    angle: Math.cos(a) > 0 ? 0.1 : Math.PI - 0.1,
    flip: Math.cos(a) <= 0,
  };
}

// ---- render -----------------------------------------------------------

function drawFeedingRings() {
  SPOTS.forEach((s, i) => {
    const x = ringX(s);
    const active = i === state.spotIndex;
    const pulse = 1 + Math.sin(state.time * 2.6) * 0.05;
    ctx.strokeStyle = active ? 'rgba(255,201,77,0.95)' : 'rgba(200,230,240,0.35)';
    ctx.lineWidth = active ? 3.2 : 1.8;
    ctx.setLineDash(active ? [] : [7, 8]);
    ctx.beginPath();
    ctx.ellipse(x, WATER_Y + 5, ringRadius() * pulse, ringRadius() * 0.24 * pulse, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    if (active && (state.phase === 'idle' || state.phase === 'charging')) {
      ctx.font = "800 15px 'Avenir Next','Segoe UI',sans-serif";
      ctx.textAlign = 'center';
      ctx.fillStyle = 'rgba(10,34,48,0.65)';
      const label = '✦ feeding ring ✦';
      const wdt = ctx.measureText(label).width + 22;
      roundRect(ctx, x - wdt / 2, WATER_Y - 40, wdt, 26, 13);
      ctx.fill();
      ctx.fillStyle = '#ffc94d';
      ctx.textBaseline = 'middle';
      ctx.fillText(label, x, WATER_Y - 26);
    }
  });
  // The buoy marking the deep water.
  const bx = ringX(SPOTS[2]) + 118;
  const by = WATER_Y + Math.sin(state.time * 2) * 3;
  ctx.fillStyle = '#d93b2e';
  ctx.beginPath();
  ctx.moveTo(bx - 13, by + 8); ctx.lineTo(bx, by - 26); ctx.lineTo(bx + 13, by + 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f4f1e6';
  ctx.fillRect(bx - 8, by - 8, 16, 6);
}

function drawAimArc(tip) {
  if (state.phase !== 'charging' && state.phase !== 'idle') return;
  const tx = castTargetX(state.phase === 'charging' ? state.power : (spot().ringX - 0.42) / 0.56);
  for (let i = 1; i < 14; i++) {
    const k = i / 14;
    const x = lerp(tip.tipX, tx, k);
    const y = lerp(tip.tipY, WATER_Y, k) - Math.sin(k * Math.PI) * (120 + state.power * 140);
    ctx.fillStyle = 'rgba(20,44,62,0.55)';
    ctx.beginPath();
    ctx.arc(x, y + 1.6, 5.2 - k * 1.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = state.phase === 'charging' ? '#ffc94d' : 'rgba(255,201,77,0.55)';
    ctx.beginPath();
    ctx.arc(x, y, 4.4 - k * 1.6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = 'rgba(255,243,214,0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(tx, WATER_Y + 5, 15, 4.5, 0, 0, Math.PI * 2);
  ctx.stroke();
}

function render() {
  const pal = paletteAt(state.dayT);
  drawSky(ctx, pal, state.dayT, state.time, clouds, birds);
  drawWater(ctx, pal, state.dayT, state.time, kelp, bubbles);

  // Ambient shadows under the surface.
  for (const f of ambientFish) {
    drawFish(ctx, f.x, f.y, f.len, f.dir > 0 ? 0 : Math.PI, f.species, {
      alpha: 0.42, shadow: true, time: state.time, wiggle: f.phase, flip: f.dir < 0,
    });
  }
  // A hint of colour on the nearer ones.
  for (const f of ambientFish.slice(0, 4)) {
    drawFish(ctx, f.x, f.y, f.len, f.dir > 0 ? 0 : Math.PI, f.species, {
      alpha: 0.3, time: state.time, wiggle: f.phase, flip: f.dir < 0,
    });
  }

  if ((state.phase === 'waiting' || state.phase === 'bite') && state.hooked && state.bobber) {
    const p = interestedFishPos();
    const len = 64 + state.hooked.kg * 9;
    drawFish(ctx, p.x, p.y, len, p.angle, state.hooked.species, {
      alpha: 0.88, time: state.time, flip: p.flip,
    });
  }

  drawFeedingRings();
  for (const r of ripples) drawRipple(ctx, r.x, r.y, r.r, r.alpha, r.color);

  const tip = drawDockAndFisher(ctx, state, state.time);
  drawAimArc(tip);

  if (state.phase === 'flying' && state.bobber) {
    drawLine(ctx, tip, state.bobber, 0.25);
    drawBobber(ctx, state.bobber.x, state.bobber.y, 0, state.time);
  }
  if ((state.phase === 'waiting' || state.phase === 'bite') && state.bobber) {
    const dip = state.phase === 'bite' ? 1 : state.nibble ? 0.42 : 0;
    const bobY = drawBobber(ctx, state.bobber.x, WATER_Y, dip, state.time);
    drawLine(ctx, tip, { x: state.bobber.x, y: bobY - 16 }, state.phase === 'bite' ? 0.7 : 0.18);
    if (state.phase === 'bite') {
      const bounce = Math.abs(Math.sin(state.time * 9)) * 10;
      ctx.font = "900 64px Georgia,serif";
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(10,34,48,0.6)';
      ctx.fillText('!', state.bobber.x + 3, WATER_Y - 74 - bounce + 3);
      ctx.fillStyle = '#ffc94d';
      ctx.fillText('!', state.bobber.x, WATER_Y - 74 - bounce);
    }
  }
  if ((state.phase === 'fight' || state.phase === 'caught') && state.hooked) {
    const p = fightFishPos();
    const len = clamp(86 + state.hooked.kg * 13, 92, 230);
    // The fish faces the dock, mouth to the line.
    drawFish(ctx, p.x, p.y, len, Math.PI + p.angle, state.hooked.species, {
      alpha: 1, time: state.time, flip: true,
    });
    const mouth = {
      x: p.x - Math.cos(p.angle) * len * 0.5,
      y: p.y - Math.sin(p.angle) * len * 0.5,
    };
    drawLine(ctx, tip, mouth, state.tension);
    if (state.phase === 'fight' && p.y > WATER_Y + 30) {
      drawRipple(ctx, p.x, WATER_Y + 4, 34 + Math.sin(state.time * 5) * 7, 0.5);
    }
  }
  if (state.phase === 'title' && state.titleFish) {
    const p = state.titleFish;
    drawFish(ctx, p.x, p.y, p.len, Math.PI + p.angle, p.species, { time: state.time, flip: true });
    drawRipple(ctx, p.x - 40, WATER_Y + 4, 44, 0.55);
    drawRipple(ctx, p.x + 66, WATER_Y + 4, 30, 0.4);
  }

  for (const p of particles) {
    ctx.fillStyle = `${p.color}${clamp(1 - p.t / p.life, 0, 1)})`;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2); ctx.fill();
  }
  for (const f of floaters) {
    ctx.font = "800 26px 'Avenir Next','Segoe UI',sans-serif";
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = `rgba(255,201,77,${clamp(1.4 - f.t, 0, 1)})`;
    ctx.fillText(f.text, f.x, f.y);
  }

  if (state.phase === 'title') {
    drawTitle(ctx, state, state.time);
    return;
  }
  if (state.overlay === 'none') {
    drawTopBar(ctx, state);
    drawSpotTabs(ctx, state);
    drawMiniLog(ctx, state);
    drawPowerMeter(ctx, state);
    drawTensionMeter(ctx, state);
    drawBanner(ctx, state);
    drawCaughtCard(ctx, state);
    drawHint(ctx, state);
  }
  if (state.overlay === 'log' || state.overlay === 'dayend') {
    drawLogShop(ctx, state);
    drawDayEndBanner(ctx, state);
  } else if (state.overlay === 'help') drawHelp(ctx, state);
  else if (state.overlay === 'pause') drawPause(ctx);
}

// ---- input ------------------------------------------------------------

function toGameCoords(event) {
  const rect = canvas.getBoundingClientRect();
  const scale = Math.min(rect.width / W, rect.height / H);
  const ox = (rect.width - W * scale) / 2;
  const oy = (rect.height - H * scale) / 2;
  return {
    x: (event.clientX - rect.left - ox) / scale,
    y: (event.clientY - rect.top - oy) / scale,
  };
}

function hitButton(p) {
  return state.buttons.find((b) => p.x >= b.x && p.x <= b.x + b.w && p.y >= b.y && p.y <= b.y + b.h);
}

function dispatchButton(action) {
  if (action === 'start') { initAudio(); startDay(1); }
  else if (action === 'nextday') { initAudio(); startDay(state.day + 1); }
  else if (action.startsWith('spot:')) {
    if (state.phase === 'idle' || state.phase === 'charging') {
      state.spotIndex = Number(action.slice(5));
      sfx.ui();
    }
  } else if (action.startsWith('buy:')) buyGear(action.slice(4));
}

canvas.addEventListener('pointerdown', (event) => {
  initAudio();
  const p = toGameCoords(event);
  state.mouse = p;
  const btn = hitButton(p);
  if (btn && (state.phase === 'title' || state.overlay !== 'none' || btn.action.startsWith('spot:'))) {
    dispatchButton(btn.action);
    return;
  }
  state.held.add('press');
  pressAction();
});
window.addEventListener('pointerup', () => {
  state.held.delete('press');
  releaseAction();
});
canvas.addEventListener('pointermove', (event) => { state.mouse = toGameCoords(event); });

window.addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if ([' ', 'arrowleft', 'arrowright', 'arrowup', 'arrowdown', 'tab'].includes(key)) event.preventDefault();
  initAudio();
  if (key === 'a' || key === 'arrowleft') state.held.add('left');
  if (key === 'd' || key === 'arrowright') state.held.add('right');
  if (event.repeat) return;

  if (key === 'm') { state.muted = toggleMute(); return; }
  if (key === 'h') {
    state.overlay = state.overlay === 'help' ? 'none' : 'help';
    return;
  }
  if (key === 'p' || (key === 'escape' && state.overlay === 'pause')) {
    if (state.phase !== 'title') state.overlay = state.overlay === 'pause' ? 'none' : 'pause';
    return;
  }
  if (key === 'l' || key === 'tab') {
    if (state.phase !== 'title' && state.overlay !== 'dayend') {
      state.overlay = state.overlay === 'log' ? 'none' : 'log';
    }
    return;
  }
  if (key === 'escape') { state.overlay = 'none'; return; }
  if (state.overlay === 'dayend' && key === 'enter') { startDay(state.day + 1); return; }
  if (state.overlay !== 'none') return;

  if (['1', '2', '3'].includes(key) && (state.phase === 'idle' || state.phase === 'charging')) {
    state.spotIndex = Number(key) - 1;
    sfx.ui();
    return;
  }
  if (key === 'enter' && state.phase === 'title') { startDay(1); return; }
  if (key === ' ') {
    state.held.add('press');
    pressAction();
  }
});
window.addEventListener('keyup', (event) => {
  const key = event.key.toLowerCase();
  if (key === 'a' || key === 'arrowleft') state.held.delete('left');
  if (key === 'd' || key === 'arrowright') state.held.delete('right');
  if (key === ' ') {
    state.held.delete('press');
    releaseAction();
  }
});

// ---- boot -------------------------------------------------------------

function resize() {
  const dpr = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(window.innerWidth * dpr);
  canvas.height = Math.round(window.innerHeight * dpr);
}
window.addEventListener('resize', resize);
resize();

if (shotName) {
  applyShot(state, shotName, {
    splash, addRipple, sparkle, banner,
    // Step the splash droplets forward so a still frame catches them mid-air.
    advance(seconds) {
      for (const p of particles) {
        p.t += seconds;
        p.x += p.vx * seconds;
        p.y += p.vy * seconds + 260 * seconds * seconds;
        p.vy += 520 * seconds;
      }
      for (const r of ripples) { r.r += seconds * 46; r.alpha -= seconds * 0.4; }
    },
  });
  state.muted = isMuted();
}

window.dawncatch = state; // handy for poking the game from devtools

let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 0.05);
  last = now;
  update(dt);

  const scale = Math.min(canvas.width / W, canvas.height / H);
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#0b2233';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(scale, 0, 0, scale, (canvas.width - W * scale) / 2, (canvas.height - H * scale) / 2);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
