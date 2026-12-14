// The interface: a top bar that always counts the day (coins, catches,
// what they are worth), spot tabs, power and tension meters, the catch
// log and gear shop, and the title / help / pause panels. Buttons are
// registered as hit-rects on the state for main.js to dispatch clicks.

import { W, H, WATER_Y } from './art.js';
import { SPOTS, GEAR, RARITY, dayQuota, dayPartAt } from './species.js';
import { clamp } from './rng.js';

const SANS = "'Avenir Next','Segoe UI',system-ui,sans-serif";
const SERIF = "Georgia,'Times New Roman',serif";
const INK = '#f4f1e6';
const GOLD = '#ffc94d';
const PANEL = 'rgba(10,34,48,0.82)';
const PANEL_EDGE = 'rgba(255,201,77,0.45)';

export function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function panel(ctx, x, y, w, h, r = 16) {
  ctx.fillStyle = PANEL;
  roundRect(ctx, x, y, w, h, r);
  ctx.fill();
  ctx.strokeStyle = PANEL_EDGE;
  ctx.lineWidth = 1.6;
  ctx.stroke();
}

function text(ctx, str, x, y, size, color = INK, align = 'left', weight = 600, font = SANS) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function shadowText(ctx, str, x, y, size, color, align = 'center', weight = 700, font = SERIF) {
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = 'rgba(8,26,40,0.55)';
  ctx.fillText(str, x + 3, y + 4);
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

const PART_LABEL = { dawn: 'Dawn', morning: 'Morning', midday: 'Midday', afternoon: 'Afternoon', dusk: 'Dusk' };
const PART_ICON = { dawn: '🌅', morning: '🌤️', midday: '☀️', afternoon: '🌤️', dusk: '🌇' };

export function drawTopBar(ctx, state) {
  panel(ctx, 16, 14, W - 32, 58, 14);
  const part = dayPartAt(state.dayT);
  text(ctx, `Day ${state.day}`, 38, 36, 25, GOLD, 'left', 800);
  text(ctx, `${PART_ICON[part]} ${PART_LABEL[part]}`, 38, 60, 15, '#cfe3ea', 'left', 600);

  // Sun-track: where the day stands, dawn to dusk.
  const tx = 210, tw = 330;
  const grad = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  grad.addColorStop(0, '#f2a65a'); grad.addColorStop(0.5, '#8fd0ee'); grad.addColorStop(1, '#e87a5a');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, tx, 38, tw, 10, 5); ctx.fill();
  ctx.fillStyle = grad;
  roundRect(ctx, tx, 38, tw * clamp(state.dayT, 0, 1), 10, 5); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(tx + tw * clamp(state.dayT, 0, 1), 43, 9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = GOLD; ctx.lineWidth = 2; ctx.stroke();
  text(ctx, 'dawn', tx, 62, 12, '#9fc0cc', 'left', 600);
  text(ctx, 'dusk — day ends', tx + tw, 62, 12, '#9fc0cc', 'right', 600);

  // The count that matters: catches, their worth, the quota, the purse.
  const quota = dayQuota(state.day);
  text(ctx, `🎣 Caught today: ${state.caughtToday}`, 580, 36, 22, INK, 'left', 800);
  text(ctx, `worth ${state.dayWorth} coins  ·  quota ${quota}`, 580, 60, 15,
    state.dayWorth >= quota ? '#7fd08a' : '#cfe3ea', 'left', 600);
  // Quota bar.
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, 880, 52, 150, 9, 4); ctx.fill();
  ctx.fillStyle = state.dayWorth >= quota ? '#7fd08a' : GOLD;
  roundRect(ctx, 880, 52, 150 * clamp(state.dayWorth / quota, 0, 1), 9, 4); ctx.fill();

  text(ctx, `🪙 ${state.coins}`, 1058, 36, 24, GOLD, 'left', 800);
  text(ctx, `L log · H help · P pause · M ${state.muted ? 'unmute' : 'mute'}`,
    W - 38, 60, 13, '#9fc0cc', 'right', 600);
}

export function drawSpotTabs(ctx, state) {
  state.buttons = state.buttons.filter((b) => !b.action.startsWith('spot:'));
  SPOTS.forEach((spot, i) => {
    const x = 430 + i * 196, y = 84, w = 184, h = 44;
    const active = state.spotIndex === i;
    ctx.fillStyle = active ? 'rgba(255,201,77,0.92)' : 'rgba(10,34,48,0.72)';
    roundRect(ctx, x, y, w, h, 12); ctx.fill();
    ctx.strokeStyle = active ? '#fff3c4' : 'rgba(160,210,230,0.4)';
    ctx.lineWidth = active ? 2.4 : 1.4;
    ctx.stroke();
    text(ctx, `${spot.key}  ${spot.name}`, x + w / 2, y + 16, 17,
      active ? '#24303a' : INK, 'center', 800);
    const part = dayPartAt(state.dayT);
    const hot = spot.bestAt === part || (spot.id === 'reeds' && part === 'dawn') || (spot.id === 'lantern' && part === 'dusk');
    text(ctx, hot ? '★ fishing hot now' : spot.blurb.split('.')[0].toLowerCase(),
      x + w / 2, y + 34, 12.5, active ? '#5a4632' : (hot ? GOLD : '#9fc0cc'), 'center', 700);
    state.buttons.push({ x, y, w, h, action: `spot:${i}` });
  });
}

// Mini log, always on screen: the day so far, in three lines.
export function drawMiniLog(ctx, state) {
  if (state.overlay !== 'none' || state.phase === 'title') return;
  const x = state.phase === 'fight' ? 16 : W - 316, y = 140, w = 300;
  const rows = state.log.slice(-3).reverse();
  const h = 52 + Math.max(1, rows.length) * 27;
  panel(ctx, x, y, w, h, 14);
  text(ctx, `📒 Today: ${state.caughtToday} fish · ${state.dayWorth} coins`,
    x + 16, y + 22, 17, GOLD, 'left', 800);
  if (rows.length === 0) {
    text(ctx, 'Nothing yet. The cove is waiting…', x + 16, y + 52, 15, '#cfe3ea');
  }
  rows.forEach((entry, i) => {
    const ry = y + 52 + i * 27;
    ctx.fillStyle = entry.species.body;
    ctx.beginPath(); ctx.ellipse(x + 24, ry, 11, 5.5, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 14, ry); ctx.lineTo(x + 6, ry - 6); ctx.lineTo(x + 6, ry + 6);
    ctx.closePath(); ctx.fill();
    text(ctx, entry.species.name, x + 44, ry,
      entry.species.name.length > 16 ? 13.5 : 15.5, RARITY[entry.species.rarity].color, 'left', 700);
    text(ctx, `${entry.kg.toFixed(2)} kg · ${entry.value}c`, x + w - 14, ry, 15, INK, 'right', 700);
  });
}

export function drawPowerMeter(ctx, state) {
  if (state.phase !== 'charging' && state.phase !== 'idle') return;
  const x = 76, y = 196, w = 30, h = 210;
  panel(ctx, x - 34, y - 44, 140, h + 92, 14);
  text(ctx, 'CAST', x + 15, y - 24, 17, GOLD, 'center', 800);
  text(ctx, 'POWER', x + 15, y - 4, 13, '#cfe3ea', 'center', 700);
  const grad = ctx.createLinearGradient(0, y + h, 0, y);
  grad.addColorStop(0, '#7fd08a'); grad.addColorStop(0.65, '#ffc94d'); grad.addColorStop(1, '#e85a4a');
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, x, y, w, h, 8); ctx.fill();
  if (state.power > 0) {
    ctx.fillStyle = grad;
    const fh = h * clamp(state.power, 0, 1);
    roundRect(ctx, x, y + h - fh, w, fh, 8); ctx.fill();
  }
  // The sweet band: where the feeding ring sits for this spot.
  const spot = SPOTS[state.spotIndex];
  const sweet = (spot.ringX - 0.42) / 0.56;
  ctx.strokeStyle = '#ffffff';
  ctx.lineWidth = 2.4;
  const sy = y + h - h * clamp(sweet, 0, 1);
  ctx.beginPath(); ctx.moveTo(x - 7, sy); ctx.lineTo(x + w + 7, sy); ctx.stroke();
  text(ctx, 'ring', x + w + 34, sy, 13, '#ffffff', 'center', 800);
  text(ctx, state.phase === 'charging' ? 'release!' : 'hold SPACE', x + 15, y + h + 22, 14.5,
    state.phase === 'charging' ? GOLD : '#cfe3ea', 'center', 800);
  text(ctx, 'or mouse', x + 15, y + h + 42, 12.5, '#9fc0cc', 'center', 600);
}

export function drawTensionMeter(ctx, state) {
  if (state.phase !== 'fight') return;
  const x = W - 96, y = 300, w = 34, h = 300;
  panel(ctx, x - 58, y - 58, 148, h + 128, 16);
  text(ctx, 'LINE', x + w / 2, y - 38, 18, GOLD, 'center', 800);
  text(ctx, 'TENSION', x + w / 2, y - 16, 13, '#cfe3ea', 'center', 700);
  // Zones: slack (escape), sweet (reel!), danger (snap).
  const zones = [
    [0, 0.16, '#5fb6e8'], [0.16, 0.72, '#7fd08a'], [0.72, 0.9, '#ffc94d'], [0.9, 1, '#e85a4a'],
  ];
  for (const [lo, hi, color] of zones) {
    ctx.fillStyle = color;
    ctx.globalAlpha = 0.62;
    ctx.fillRect(x, y + h - h * hi, w, h * (hi - lo));
    ctx.globalAlpha = 1;
  }
  text(ctx, 'snap', x - 8, y + h * 0.05, 12.5, '#ff9d8a', 'right', 800);
  text(ctx, 'careful', x - 8, y + h * 0.19, 12.5, '#ffcf87', 'right', 800);
  text(ctx, 'REEL!', x - 8, y + h * 0.56, 13.5, '#7fd08a', 'right', 800);
  text(ctx, 'slack', x - 8, y + h * 0.92, 12.5, '#9fd0ee', 'right', 800);
  ctx.strokeStyle = 'rgba(255,255,255,0.5)';
  ctx.lineWidth = 1.6;
  roundRect(ctx, x, y, w, h, 8); ctx.stroke();
  const ty = y + h - h * clamp(state.tension, 0, 1);
  ctx.fillStyle = state.tension > 0.9 ? '#ff5a4a' : '#ffffff';
  roundRect(ctx, x - 7, ty - 7, w + 14, 14, 7); ctx.fill();
  ctx.strokeStyle = '#24303a'; ctx.lineWidth = 2; ctx.stroke();

  // Fish stamina + distance under the meter.
  const bx = x - 44, bw = 122;
  text(ctx, 'fish stamina', bx + bw / 2, y + h + 24, 13, '#cfe3ea', 'center', 700);
  ctx.fillStyle = 'rgba(255,255,255,0.14)';
  roundRect(ctx, bx, y + h + 34, bw, 11, 5); ctx.fill();
  ctx.fillStyle = '#e86a9a';
  roundRect(ctx, bx, y + h + 34, bw * clamp(state.fishStamina, 0, 1), 11, 5); ctx.fill();
  text(ctx, `distance ${Math.max(0, state.fishDist).toFixed(0)} m`, bx + bw / 2, y + h + 60, 14, INK, 'center', 800);

  // Which way it is pulling: lean against it.
  if (state.fishPull !== 0) {
    const dir = state.fishPull > 0 ? '▶' : '◀';
    const leanKey = state.fishPull > 0 ? 'lean ◀ A' : 'lean ▶ D';
    ctx.fillStyle = 'rgba(10,34,48,0.85)';
    roundRect(ctx, bx - 6, y - 104, bw + 12, 44, 12); ctx.fill();
    ctx.strokeStyle = 'rgba(255,207,135,0.6)'; ctx.lineWidth = 1.4; ctx.stroke();
    text(ctx, `pulling ${dir}`, bx + bw / 2, y - 92, 16, '#ffcf87', 'center', 800);
    text(ctx, leanKey, bx + bw / 2, y - 72, 13, '#cfe3ea', 'center', 700);
  }
}

export function drawHint(ctx, state) {
  if (state.overlay !== 'none' || state.phase === 'title') return;
  const hints = {
    idle: 'Hold SPACE / mouse to charge the cast — release to throw. 1/2/3 change spot.',
    charging: 'Release to cast! Land the bobber in the golden feeding ring.',
    flying: '…',
    waiting: state.nibble ? 'A nibble — not yet. Wait for the plunge!' : 'Watch the bobber. Small dips are lies; the plunge is the bite.',
    bite: 'NOW! Press SPACE / click to set the hook!',
    fight: 'Hold to reel, release to ease. Keep tension in the green — lean A/D against its pull!',
    caught: 'SPACE / click to cast again.',
    escaped: 'SPACE / click to cast again.',
  };
  const hint = hints[state.phase];
  if (!hint) return;
  ctx.font = `700 19px ${SANS}`;
  const wdt = ctx.measureText(hint).width + 44;
  panel(ctx, (W - wdt) / 2, H - 54, wdt, 40, 20);
  text(ctx, hint, W / 2, H - 34, 19, state.phase === 'bite' ? GOLD : INK, 'center', 700);
}

export function drawBanner(ctx, state) {
  if (!state.banner || state.bannerT <= 0) return;
  const a = clamp(state.bannerT, 0, 1);
  ctx.globalAlpha = a;
  shadowText(ctx, state.banner, W / 2, 168, 54, state.bannerColor || GOLD);
  if (state.bannerSub) shadowText(ctx, state.bannerSub, W / 2, 208, 24, INK, 'center', 700, SANS);
  ctx.globalAlpha = 1;
}

export function drawCaughtCard(ctx, state) {
  const card = state.caughtCard;
  if (!card || state.phase !== 'caught') return;
  const { species, kg, value, isRecord } = card;
  const x = W / 2 - 250, y = 196, w = 500, h = 208;
  panel(ctx, x, y, w, h, 20);
  const rar = RARITY[species.rarity];
  text(ctx, isRecord ? '★ NEW DAY RECORD ★' : 'CAUGHT!', W / 2, y + 34, 26, GOLD, 'center', 800);
  text(ctx, species.name, W / 2, y + 74, 40, rar.color, 'center', 800, SERIF);
  text(ctx, `${'★'.repeat(rar.stars)}${'☆'.repeat(5 - rar.stars)}  ${rar.label}`, W / 2, y + 108, 19, rar.color, 'center', 700);
  text(ctx, `${kg.toFixed(2)} kg   ·   ${value} coins`, W / 2, y + 140, 27, INK, 'center', 800);
  text(ctx, species.note, W / 2, y + 172, 16.5, '#cfe3ea', 'center', 600);
  text(ctx, `Catch #${state.caughtToday} today · day worth ${state.dayWorth} coins`,
    W / 2, y + h - 14, 14.5, '#9fc0cc', 'center', 700);
}

export function drawTitle(ctx, state, time) {
  // A soft vignette so the title sits on the dawn, not over it.
  const grad = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  grad.addColorStop(0, 'rgba(16,32,56,0.42)');
  grad.addColorStop(1, 'rgba(16,32,56,0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, WATER_Y);

  shadowText(ctx, 'DAWNCATCH', W / 2, 128, 96, '#fff3d6');
  shadowText(ctx, 'C O V E', W / 2, 202, 64, GOLD);
  shadowText(ctx, 'One dock. Three spots. A whole day of fish.', W / 2, 252, 26, INK, 'center', 700, SANS);

  const pulse = 0.75 + 0.25 * Math.sin(time * 3.2);
  ctx.globalAlpha = pulse;
  panel(ctx, W / 2 - 230, 292, 460, 58, 29);
  text(ctx, '▶  Press ENTER or click to start Day 1', W / 2, 322, 24, GOLD, 'center', 800);
  ctx.globalAlpha = 1;
  state.buttons = [{ x: W / 2 - 230, y: 292, w: 460, h: 58, action: 'start' }];

  const lines = [
    'Hold & release to cast into the feeding ring',
    'Ignore the nibbles — strike on the plunge',
    'Reel in the green, ease off the red, lean against the pull',
    'Sell the day, upgrade your gear, beat tomorrow’s quota',
  ];
  panel(ctx, W / 2 - 330, 372, 660, 128, 16);
  lines.forEach((line, i) => {
    text(ctx, `•  ${line}`, W / 2, 398 + i * 28, 19, '#e6f0f2', 'center', 650);
  });
}

function drawLogColumn(ctx, state, x, y, w) {
  text(ctx, `📒 Catch log — Day ${state.day}`, x, y, 26, GOLD, 'left', 800);
  const quota = dayQuota(state.day);
  text(ctx, `${state.caughtToday} fish · worth ${state.dayWorth} coins · quota ${quota}${state.dayWorth >= quota ? ' ✓ beaten' : ''}`,
    x, y + 34, 17, state.dayWorth >= quota ? '#7fd08a' : '#cfe3ea', 'left', 700);
  if (state.log.length === 0) {
    text(ctx, 'No catches yet today.', x, y + 84, 18, '#cfe3ea');
    text(ctx, 'Cast into a golden feeding ring', x, y + 112, 16, '#9fc0cc');
    text(ctx, 'and wait for the real bite.', x, y + 136, 16, '#9fc0cc');
    return;
  }
  const rows = state.log.slice(-11).reverse();
  rows.forEach((entry, i) => {
    const ry = y + 76 + i * 34;
    if (i % 2 === 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.05)';
      roundRect(ctx, x - 10, ry - 15, w + 20, 31, 8); ctx.fill();
    }
    ctx.fillStyle = entry.species.body;
    ctx.beginPath(); ctx.ellipse(x + 16, ry, 14, 7, 0, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath();
    ctx.moveTo(x + 4, ry); ctx.lineTo(x - 6, ry - 8); ctx.lineTo(x - 6, ry + 8);
    ctx.closePath(); ctx.fill();
    text(ctx, entry.species.name, x + 42, ry, 18, RARITY[entry.species.rarity].color, 'left', 750);
    text(ctx, `${entry.kg.toFixed(2)} kg`, x + w - 118, ry, 17, INK, 'right', 700);
    text(ctx, `${entry.value}c`, x + w - 8, ry, 17, GOLD, 'right', 800);
  });
  if (state.bestToday) {
    text(ctx, `★ Biggest today: ${state.bestToday.species.name}, ${state.bestToday.kg.toFixed(2)} kg`,
      x, y + 76 + rows.length * 34 + 8, 16, GOLD, 'left', 700);
  }
}

function drawShopColumn(ctx, state, x, y, w) {
  text(ctx, '🛒 Dockside shop', x, y, 26, GOLD, 'left', 800);
  text(ctx, `Purse: 🪙 ${state.coins} coins`, x, y + 34, 17, INK, 'left', 700);
  GEAR.forEach((gear, i) => {
    const gy = y + 62 + i * 84;
    const level = state.gear[gear.id];
    const maxed = level >= 3;
    const price = maxed ? null : gear.prices[level];
    const afford = !maxed && state.coins >= price;
    ctx.fillStyle = 'rgba(255,255,255,0.06)';
    roundRect(ctx, x - 10, gy - 8, w + 20, 76, 12); ctx.fill();
    text(ctx, `${gear.icon} ${gear.name}`, x, gy + 12, 20, INK, 'left', 800);
    // Level pips.
    for (let p = 0; p < 3; p++) {
      ctx.fillStyle = p < level ? GOLD : 'rgba(255,255,255,0.2)';
      ctx.beginPath(); ctx.arc(x + 150 + p * 20, gy + 12, 6.5, 0, Math.PI * 2); ctx.fill();
    }
    text(ctx, gear.levels[level], x, gy + 38, 17, '#cfe3ea', 'left', 700);
    text(ctx, maxed ? gear.blurb[level] : `Next: ${gear.levels[level + 1]} — ${gear.blurb[level + 1]}`,
      x, gy + 60, 14.5, '#9fc0cc', 'left', 600);
    if (!maxed) {
      const bx = x + w - 118, by = gy + 6, bw = 118, bh = 40;
      ctx.fillStyle = afford ? GOLD : 'rgba(255,255,255,0.16)';
      roundRect(ctx, bx, by, bw, bh, 10); ctx.fill();
      text(ctx, `Buy ${price}c`, bx + bw / 2, by + bh / 2 + 1, 18,
        afford ? '#24303a' : '#8aa4ae', 'center', 800);
      state.buttons.push({ x: bx, y: by, w: bw, h: bh, action: `buy:${gear.id}` });
    } else {
      text(ctx, 'MAX', x + w - 8, gy + 26, 19, GOLD, 'right', 800);
    }
  });
}

export function drawLogShop(ctx, state) {
  ctx.fillStyle = 'rgba(6,22,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = 92, y = 84, w = W - 184, h = 566;
  panel(ctx, x, y, w, h, 22);
  state.buttons = state.buttons.filter((b) => b.action.startsWith('spot:'));
  drawLogColumn(ctx, state, x + 40, y + 48, 500);
  ctx.strokeStyle = 'rgba(255,201,77,0.3)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x + 580, y + 30); ctx.lineTo(x + 580, y + h - 30); ctx.stroke();
  drawShopColumn(ctx, state, x + 620, y + 48, 420);
  text(ctx, state.overlay === 'dayend'
    ? 'ENTER / click “Next day” to fish tomorrow · gear carries over'
    : 'L or ESC to close · the day clock pauses while you shop',
    W / 2, y + h - 17, 15, '#9fc0cc', 'center', 650);
  if (state.overlay === 'dayend') {
    const bx = W / 2 - 130, by = y + h - 82;
    ctx.fillStyle = GOLD;
    roundRect(ctx, bx, by, 260, 48, 14); ctx.fill();
    text(ctx, `▶  Start Day ${state.day + 1}`, W / 2, by + 25, 21, '#24303a', 'center', 800);
    state.buttons.push({ x: bx, y: by, w: 260, h: 48, action: 'nextday' });
  }
}

export function drawHelp(ctx, state) {
  ctx.fillStyle = 'rgba(6,22,34,0.55)';
  ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 430, y = 110, w = 860, h = 500;
  panel(ctx, x, y, w, h, 22);
  text(ctx, 'How to fish Dawncatch Cove', W / 2, y + 46, 34, GOLD, 'center', 800, SERIF);
  const rows = [
    ['1 / 2 / 3 or click tabs', 'Choose a spot: Reed Shallows, Kelp Drop, Lantern Deep.'],
    ['Hold SPACE / mouse', 'Charge the cast. The white tick is the feeding ring.'],
    ['Release', 'Throw. Land in the golden ring for faster, better bites.'],
    ['Wait…', 'Shadows circle the bobber. Small dips are nibbles — lies.'],
    ['The plunge + !', 'The real bite. Press SPACE / click at once to hook it.'],
    ['Hold / release', 'Reel and ease. Tension in the green gains line;'],
    ['', 'red snaps it, slack lets the fish shake free.'],
    ['A / D or ◀ ▶', 'Lean against the pull when it runs sideways.'],
    ['L', 'Catch log + shop. Sell nothing — coins land on the catch.'],
    ['H · P · M', 'Help · pause · mute. The day runs dawn to dusk.'],
  ];
  rows.forEach(([key, desc], i) => {
    const ry = y + 104 + i * 36;
    text(ctx, key, x + 330, ry, 18, GOLD, 'right', 800);
    text(ctx, desc, x + 356, ry, 18, INK, 'left', 600);
  });
  text(ctx, 'Dawn wakes the shallows, dusk wakes the deep. Beat the daily quota,', W / 2, y + h - 62, 17, '#cfe3ea', 'center', 650);
  text(ctx, 'upgrade rod, line, bait and lantern, and chase the gilded one.', W / 2, y + h - 36, 17, '#cfe3ea', 'center', 650);
}

export function drawPause(ctx) {
  ctx.fillStyle = 'rgba(6,22,34,0.5)';
  ctx.fillRect(0, 0, W, H);
  shadowText(ctx, 'Paused', W / 2, H / 2 - 30, 64, '#fff3d6');
  shadowText(ctx, 'P or ESC to keep fishing', W / 2, H / 2 + 26, 24, INK, 'center', 700, SANS);
}

export function drawDayEndBanner(ctx, state) {
  if (state.overlay !== 'dayend') return;
  const quota = dayQuota(state.day);
  const beat = state.dayWorth >= quota;
  shadowText(ctx, beat ? `Day ${state.day} — quota beaten! 🎉` : `Day ${state.day} — the light is gone`,
    W / 2, 56, 44, beat ? '#7fd08a' : '#fff3d6');
}
