// All of Dawncatch Cove is drawn with canvas paths — sky, water, dock,
// fisher, and every fish species with its own pattern. The day's light
// is one interpolated palette: dawn gold, midday blue, dusk violet.

import { clamp, lerp } from './rng.js';

export const W = 1280;
export const H = 720;
export const WATER_Y = 402;
export const DOCK_Y = 458;
export const FISHER_X = 218;

const STOPS = [
  { t: 0.0, skyTop: '#2c3e70', skyMid: '#7d6aa8', skyLow: '#f2a65a', sun: '#ffd98a',
    waterTop: '#3d7ea6', waterDeep: '#123a56', hill: '#3a4a72', glow: 0.9 },
  { t: 0.25, skyTop: '#4a90c4', skyMid: '#93c6e0', skyLow: '#f7dcb0', sun: '#fff3c4',
    waterTop: '#3f9db8', waterDeep: '#155263', hill: '#4a7a8a', glow: 0.45 },
  { t: 0.55, skyTop: '#3d8fd1', skyMid: '#8fd0ee', skyLow: '#e8f6f2', sun: '#fffbe8',
    waterTop: '#35a8c4', waterDeep: '#0f5a72', hill: '#3f8296', glow: 0.25 },
  { t: 0.85, skyTop: '#4a5a9e', skyMid: '#c97b8a', skyLow: '#ffb36b', sun: '#ffcf87',
    waterTop: '#3a7fa8', waterDeep: '#14385c', hill: '#44507e', glow: 0.8 },
  { t: 1.0, skyTop: '#232c56', skyMid: '#6a4a7d', skyLow: '#e87a5a', sun: '#ff9d6b',
    waterTop: '#2e6390', waterDeep: '#0d2c4c', hill: '#2c3560', glow: 1.0 },
];

function hexRgb(hex) {
  return [parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16)];
}
function mixHex(a, b, t) {
  const A = hexRgb(a), B = hexRgb(b);
  return `rgb(${A.map((v, i) => Math.round(lerp(v, B[i], t))).join(',')})`;
}

export function paletteAt(dayT) {
  const t = clamp(dayT, 0, 1);
  let i = 0;
  while (i < STOPS.length - 2 && t > STOPS[i + 1].t) i++;
  const a = STOPS[i], b = STOPS[i + 1];
  const f = clamp((t - a.t) / (b.t - a.t), 0, 1);
  const out = { glow: lerp(a.glow, b.glow, f) };
  for (const k of ['skyTop', 'skyMid', 'skyLow', 'sun', 'waterTop', 'waterDeep', 'hill']) {
    out[k] = mixHex(a[k], b[k], f);
  }
  return out;
}

export function sunPos(dayT) {
  const angle = Math.PI * (0.08 + dayT * 0.84);
  return { x: 1280 * (0.16 + dayT * 0.68), y: WATER_Y - Math.sin(angle) * 300 - 18 };
}

export function drawSky(ctx, pal, dayT, time, clouds, birds) {
  const g = ctx.createLinearGradient(0, 0, 0, WATER_Y);
  g.addColorStop(0, pal.skyTop);
  g.addColorStop(0.55, pal.skyMid);
  g.addColorStop(1, pal.skyLow);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, WATER_Y + 2);

  // Stars that fade as the day brightens, back again at dusk.
  const starAlpha = clamp(pal.glow - 0.55, 0, 0.45);
  if (starAlpha > 0.02) {
    ctx.fillStyle = `rgba(255,250,230,${starAlpha})`;
    for (let i = 0; i < 70; i++) {
      const x = (i * 173.3) % W, y = (i * 97.7) % 210;
      const tw = 0.6 + 0.4 * Math.sin(time * 2 + i * 1.7);
      ctx.globalAlpha = starAlpha * tw;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  const sun = sunPos(dayT);
  const halo = ctx.createRadialGradient(sun.x, sun.y, 8, sun.x, sun.y, 190);
  halo.addColorStop(0, 'rgba(255,225,160,0.85)');
  halo.addColorStop(0.35, `rgba(255,190,110,${0.35 * pal.glow + 0.1})`);
  halo.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(sun.x - 200, sun.y - 200, 400, 400);
  ctx.fillStyle = pal.sun;
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 34, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.75)';
  ctx.beginPath(); ctx.arc(sun.x, sun.y, 27, 0, Math.PI * 2); ctx.fill();

  // Clouds: soft stacked ellipses drifting slowly.
  for (const c of clouds) {
    const x = ((c.x + time * c.speed) % (W + 320)) - 160;
    ctx.fillStyle = `rgba(255,244,230,${c.alpha})`;
    for (const [dx, dy, rx, ry] of c.puffs) {
      ctx.beginPath();
      ctx.ellipse(x + dx * c.s, c.y + dy * c.s, rx * c.s, ry * c.s, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // Far hills and the little lighthouse on the point.
  ctx.fillStyle = pal.hill;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.moveTo(0, WATER_Y);
  ctx.quadraticCurveTo(240, WATER_Y - 92, 520, WATER_Y - 40);
  ctx.quadraticCurveTo(760, WATER_Y - 118, 1020, WATER_Y - 52);
  ctx.quadraticCurveTo(1160, WATER_Y - 84, W, WATER_Y - 30);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 0.9;
  ctx.beginPath();
  ctx.moveTo(1052, WATER_Y);
  ctx.quadraticCurveTo(1140, WATER_Y - 66, 1218, WATER_Y - 58);
  ctx.quadraticCurveTo(1264, WATER_Y - 40, W, WATER_Y - 22);
  ctx.lineTo(W, WATER_Y);
  ctx.closePath(); ctx.fill();
  ctx.globalAlpha = 1;
  drawLighthouse(ctx, 1152, WATER_Y - 56, time, pal);

  // Birds: two-stroke wings, far away.
  ctx.strokeStyle = 'rgba(30,40,70,0.65)';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  for (const b of birds) {
    const x = ((b.x + time * b.speed) % (W + 120)) - 60;
    const y = b.y + Math.sin(time * 1.3 + b.phase) * 7;
    const flap = Math.sin(time * 7 + b.phase) * 5;
    ctx.beginPath();
    ctx.moveTo(x - 11, y - flap);
    ctx.quadraticCurveTo(x - 4, y + 3, x, y);
    ctx.quadraticCurveTo(x + 4, y + 3, x + 11, y - flap);
    ctx.stroke();
  }
}

function drawLighthouse(ctx, x, baseY, time, pal) {
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath();
  ctx.moveTo(x - 11, baseY); ctx.lineTo(x - 7, baseY - 58);
  ctx.lineTo(x + 7, baseY - 58); ctx.lineTo(x + 11, baseY);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c4503c';
  ctx.fillRect(x - 9, baseY - 42, 18, 11);
  ctx.fillRect(x - 8, baseY - 22, 16, 10);
  ctx.fillStyle = '#2c3550';
  ctx.fillRect(x - 8, baseY - 68, 16, 10);
  ctx.beginPath();
  ctx.moveTo(x - 10, baseY - 68); ctx.lineTo(x, baseY - 80); ctx.lineTo(x + 10, baseY - 68);
  ctx.closePath(); ctx.fill();
  const lampOn = pal.glow > 0.55;
  ctx.fillStyle = lampOn ? '#ffe9a0' : '#8a97ad';
  ctx.beginPath(); ctx.arc(x, baseY - 63, 4.5, 0, Math.PI * 2); ctx.fill();
  if (lampOn) {
    const sweep = Math.sin(time * 0.55) * 0.5;
    const grad = ctx.createLinearGradient(x, baseY - 63, x - 300, baseY - 63 + sweep * 160);
    grad.addColorStop(0, 'rgba(255,233,160,0.4)');
    grad.addColorStop(1, 'rgba(255,233,160,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, baseY - 63);
    ctx.lineTo(x - 310, baseY - 96 + sweep * 170);
    ctx.lineTo(x - 310, baseY - 30 + sweep * 170);
    ctx.closePath(); ctx.fill();
  }
}

export function drawWater(ctx, pal, dayT, time, kelp, bubbles) {
  const g = ctx.createLinearGradient(0, WATER_Y, 0, H);
  g.addColorStop(0, pal.waterTop);
  g.addColorStop(0.4, mixHex('#2a7ba8', '#1c5a80', pal.glow * 0.4));
  g.addColorStop(1, pal.waterDeep);
  ctx.fillStyle = g;
  ctx.fillRect(0, WATER_Y, W, H - WATER_Y);

  // Sun glitter path on the surface.
  const sun = sunPos(dayT);
  ctx.fillStyle = 'rgba(255,226,160,0.5)';
  for (let i = 0; i < 46; i++) {
    const y = WATER_Y + 6 + (i * 53.7) % 150;
    const spread = 26 + (y - WATER_Y) * 0.55;
    const x = sun.x + Math.sin(i * 12.9 + time * 1.6) * spread;
    const wdt = 8 + ((i * 29) % 22);
    ctx.globalAlpha = 0.16 + 0.3 * Math.abs(Math.sin(time * 2.2 + i * 2.3)) * pal.glow;
    ctx.fillRect(x - wdt / 2, y, wdt, 2.4);
  }
  ctx.globalAlpha = 1;

  // Light rays slanting down.
  ctx.save();
  ctx.beginPath(); ctx.rect(0, WATER_Y, W, H - WATER_Y); ctx.clip();
  for (let i = 0; i < 7; i++) {
    const x = 180 + i * 165 + Math.sin(time * 0.24 + i * 1.9) * 26;
    const grad = ctx.createLinearGradient(x, WATER_Y, x - 90, H);
    grad.addColorStop(0, `rgba(190,240,255,${0.13 - pal.glow * 0.05})`);
    grad.addColorStop(1, 'rgba(190,240,255,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(x, WATER_Y); ctx.lineTo(x + 46, WATER_Y);
    ctx.lineTo(x - 40, H); ctx.lineTo(x - 130, H);
    ctx.closePath(); ctx.fill();
  }

  // Sandy floor, rocks, kelp and reeds.
  ctx.fillStyle = 'rgba(16,52,66,0.85)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(320, H - 44, 680, H - 26);
  ctx.quadraticCurveTo(1020, H - 52, W, H - 30);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(240,220,170,0.16)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  ctx.quadraticCurveTo(400, H - 34, 820, H - 18);
  ctx.quadraticCurveTo(1080, H - 40, W, H - 22);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();

  for (const k of kelp) {
    const sway = Math.sin(time * 0.9 + k.phase) * 13;
    ctx.strokeStyle = k.color;
    ctx.lineWidth = k.width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(k.x, H - 6);
    ctx.quadraticCurveTo(k.x + sway * 0.4, H - k.h * 0.55, k.x + sway, H - k.h);
    ctx.stroke();
    // Leaves along the stalk.
    ctx.fillStyle = k.color;
    for (let j = 1; j <= 3; j++) {
      const t = j / 4;
      const lx = k.x + sway * t * t, ly = H - 6 - k.h * t;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate((j % 2 ? 1 : -1) * 0.7 + sway * 0.01);
      ctx.beginPath();
      ctx.ellipse(11, 0, 13, 4.6, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Rising bubbles.
  ctx.strokeStyle = 'rgba(220,245,255,0.55)';
  ctx.lineWidth = 1.4;
  for (const b of bubbles) {
    ctx.globalAlpha = 0.25 + 0.4 * b.a;
    ctx.beginPath();
    ctx.arc(b.x + Math.sin(time * 3 + b.phase) * 3, b.y, b.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.globalAlpha = 1;
  ctx.restore();

  // Surface line with a travelling wave.
  ctx.strokeStyle = 'rgba(235,250,255,0.85)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + Math.sin(x * 0.021 + time * 2.1) * 2.6 + Math.sin(x * 0.008 - time * 1.2) * 2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(160,220,245,0.35)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = WATER_Y + 7 + Math.sin(x * 0.017 + time * 1.7 + 2) * 3;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

// One fish, drawn facing +x, `len` nose-to-tail. Patterns are clipped to
// the body so stripes and spots sit on the fish, not around it.
export function drawFish(ctx, x, y, len, angle, species, opts = {}) {
  const { alpha = 1, shadow = false, wiggle = 0, time = 0, flip = false } = opts;
  const hgt = len * 0.34;
  const tailWag = Math.sin(time * 9 + wiggle) * len * 0.07;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  if (flip) ctx.scale(1, -1);
  ctx.globalAlpha = alpha;

  const bodyPath = () => {
    ctx.beginPath();
    ctx.moveTo(len * 0.5, 0);
    ctx.quadraticCurveTo(len * 0.18, -hgt * 0.62, -len * 0.28, -hgt * 0.34);
    ctx.quadraticCurveTo(-len * 0.42, -hgt * 0.12, -len * 0.42, 0);
    ctx.quadraticCurveTo(-len * 0.42, hgt * 0.12, -len * 0.28, hgt * 0.34);
    ctx.quadraticCurveTo(len * 0.18, hgt * 0.62, len * 0.5, 0);
    ctx.closePath();
  };

  // Tail fin, wagging.
  ctx.fillStyle = shadow ? 'rgba(10,40,60,0.55)' : species.fin;
  ctx.beginPath();
  ctx.moveTo(-len * 0.38, 0);
  ctx.quadraticCurveTo(-len * 0.62, -hgt * 0.62 + tailWag, -len * 0.66, -hgt * 0.66 + tailWag);
  ctx.quadraticCurveTo(-len * 0.52, tailWag * 0.6, -len * 0.66, hgt * 0.66 + tailWag);
  ctx.quadraticCurveTo(-len * 0.62, hgt * 0.62 + tailWag, -len * 0.38, 0);
  ctx.closePath(); ctx.fill();

  // Dorsal fin.
  ctx.beginPath();
  ctx.moveTo(len * 0.16, -hgt * 0.44);
  ctx.quadraticCurveTo(-len * 0.05, -hgt * 0.95, -len * 0.3, -hgt * 0.4);
  ctx.quadraticCurveTo(-len * 0.08, -hgt * 0.5, len * 0.16, -hgt * 0.44);
  ctx.closePath(); ctx.fill();

  // Body with a top-to-belly gradient.
  if (shadow) {
    ctx.fillStyle = 'rgba(10,40,60,0.55)';
    bodyPath(); ctx.fill();
  } else {
    const g = ctx.createLinearGradient(0, -hgt * 0.6, 0, hgt * 0.6);
    g.addColorStop(0, species.body);
    g.addColorStop(0.62, species.body);
    g.addColorStop(1, species.belly);
    ctx.fillStyle = g;
    bodyPath(); ctx.fill();

    ctx.save();
    bodyPath(); ctx.clip();
    ctx.fillStyle = species.accent;
    if (species.pattern === 'stripes') {
      ctx.globalAlpha = alpha * 0.55;
      for (let i = 0; i < 4; i++) {
        const sx = len * (0.22 - i * 0.17);
        ctx.save();
        ctx.translate(sx, 0); ctx.rotate(0.28);
        ctx.fillRect(-len * 0.035, -hgt, len * 0.07, hgt * 2);
        ctx.restore();
      }
    } else if (species.pattern === 'bands') {
      ctx.globalAlpha = alpha * 0.4;
      for (let i = 0; i < 3; i++) {
        ctx.fillRect(len * (0.08 - i * 0.2), -hgt, len * 0.09, hgt * 2);
      }
    } else if (species.pattern === 'spots') {
      ctx.globalAlpha = alpha * 0.75;
      const spots = [[0.24, -0.18], [0.05, 0.12], [-0.12, -0.2], [-0.26, 0.08], [0.34, 0.16], [-0.02, -0.34]];
      for (const [sx, sy] of spots) {
        ctx.beginPath();
        ctx.arc(len * sx, hgt * sy, len * 0.045, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (species.pattern === 'glow') {
      ctx.globalAlpha = alpha;
      for (let i = 0; i < 5; i++) {
        const gx = len * (0.3 - i * 0.16);
        const glow = ctx.createRadialGradient(gx, hgt * 0.18, 0, gx, hgt * 0.18, len * 0.09);
        glow.addColorStop(0, 'rgba(255,240,180,0.95)');
        glow.addColorStop(1, 'rgba(255,240,180,0)');
        ctx.fillStyle = glow;
        ctx.beginPath(); ctx.arc(gx, hgt * 0.18, len * 0.09, 0, Math.PI * 2); ctx.fill();
      }
      ctx.fillStyle = species.accent;
    }
    // Scale sheen.
    ctx.globalAlpha = alpha * 0.18;
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.ellipse(len * 0.08, -hgt * 0.28, len * 0.34, hgt * 0.2, -0.15, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    ctx.globalAlpha = alpha;

    // Pectoral fin.
    ctx.fillStyle = species.fin;
    ctx.globalAlpha = alpha * 0.9;
    ctx.beginPath();
    ctx.moveTo(len * 0.18, hgt * 0.22);
    ctx.quadraticCurveTo(len * 0.02, hgt * 0.72, -len * 0.1, hgt * 0.62);
    ctx.quadraticCurveTo(len * 0.04, hgt * 0.3, len * 0.18, hgt * 0.22);
    ctx.closePath(); ctx.fill();
    ctx.globalAlpha = alpha;

    // Gill curve and eye.
    ctx.strokeStyle = 'rgba(20,40,50,0.35)';
    ctx.lineWidth = Math.max(1.4, len * 0.014);
    ctx.beginPath();
    ctx.arc(len * 0.3, 0, hgt * 0.42, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.36, -hgt * 0.16, len * 0.045, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#14242e';
    ctx.beginPath(); ctx.arc(len * 0.375, -hgt * 0.16, len * 0.026, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.arc(len * 0.385, -hgt * 0.2, len * 0.01, 0, Math.PI * 2); ctx.fill();

    // The crown bass earns its name; glow fish carry a lure.
    if (species.pattern === 'crown') {
      ctx.fillStyle = species.accent;
      ctx.beginPath();
      const cx = len * 0.3, cy = -hgt * 0.52;
      ctx.moveTo(cx - len * 0.09, cy);
      ctx.lineTo(cx - len * 0.07, cy - len * 0.1);
      ctx.lineTo(cx - len * 0.03, cy - len * 0.04);
      ctx.lineTo(cx, cy - len * 0.13);
      ctx.lineTo(cx + len * 0.035, cy - len * 0.04);
      ctx.lineTo(cx + len * 0.07, cy - len * 0.1);
      ctx.lineTo(cx + len * 0.09, cy);
      ctx.closePath(); ctx.fill();
    }
    if (species.pattern === 'glow') {
      ctx.strokeStyle = species.body;
      ctx.lineWidth = Math.max(1.6, len * 0.016);
      ctx.beginPath();
      ctx.moveTo(len * 0.34, -hgt * 0.4);
      ctx.quadraticCurveTo(len * 0.52, -hgt * 0.85, len * 0.62, -hgt * 0.55);
      ctx.stroke();
      const bulb = ctx.createRadialGradient(len * 0.62, -hgt * 0.55, 0, len * 0.62, -hgt * 0.55, len * 0.13);
      bulb.addColorStop(0, 'rgba(255,246,200,1)');
      bulb.addColorStop(0.4, 'rgba(255,220,130,0.8)');
      bulb.addColorStop(1, 'rgba(255,220,130,0)');
      ctx.fillStyle = bulb;
      ctx.beginPath(); ctx.arc(len * 0.62, -hgt * 0.55, len * 0.13, 0, Math.PI * 2); ctx.fill();
    }
  }
  ctx.restore();
}

// The dock, the fisher, and a rod that bends toward whatever is pulling.
// Returns the rod tip so the line can be drawn from it.
export function drawDockAndFisher(ctx, state, time) {
  // Dock posts and planks.
  ctx.fillStyle = '#5d4230';
  for (const px of [36, 150, 262, 348]) {
    ctx.fillRect(px, DOCK_Y - 4, 17, 150);
    ctx.fillStyle = 'rgba(20,50,70,0.35)';
    ctx.fillRect(px, WATER_Y + 26, 17, 128);
    ctx.fillStyle = '#5d4230';
  }
  for (let i = 0; i < 9; i++) {
    const x = -10 + i * 46;
    ctx.fillStyle = i % 2 ? '#8a6242' : '#966e4a';
    ctx.fillRect(x, DOCK_Y - 12, 44, 13);
    ctx.fillStyle = 'rgba(60,38,22,0.5)';
    ctx.fillRect(x, DOCK_Y - 2, 44, 2);
    ctx.fillStyle = 'rgba(255,230,190,0.18)';
    ctx.fillRect(x, DOCK_Y - 12, 44, 3);
  }
  ctx.fillStyle = '#6d4c33';
  ctx.fillRect(-10, DOCK_Y + 1, 404, 9);

  // Bucket of the day's catch and a coiled rope.
  ctx.fillStyle = '#3f6d7d';
  ctx.beginPath();
  ctx.moveTo(96, DOCK_Y - 12); ctx.lineTo(104, DOCK_Y - 44);
  ctx.lineTo(140, DOCK_Y - 44); ctx.lineTo(148, DOCK_Y - 12);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d93a5';
  ctx.fillRect(102, DOCK_Y - 48, 40, 7);
  if (state.caughtToday > 0) {
    ctx.fillStyle = '#b9d2de';
    ctx.beginPath();
    ctx.ellipse(122, DOCK_Y - 47, 15, 6, -0.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(134, DOCK_Y - 47); ctx.lineTo(146, DOCK_Y - 56); ctx.lineTo(144, DOCK_Y - 40);
    ctx.closePath(); ctx.fill();
  }
  ctx.strokeStyle = '#c9a86a';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    ctx.beginPath();
    ctx.ellipse(316, DOCK_Y - 14 - i * 4, 24 - i * 4, 7, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
  // Lantern on a post, lit when owned or at dusk.
  const lit = state.gear.lantern > 0 || state.dayT > 0.82;
  ctx.fillStyle = '#4c3626';
  ctx.fillRect(366, DOCK_Y - 96, 8, 84);
  ctx.fillRect(356, DOCK_Y - 104, 28, 7);
  if (lit) {
    const glow = ctx.createRadialGradient(370, DOCK_Y - 84, 2, 370, DOCK_Y - 84, 90 + state.gear.lantern * 26);
    glow.addColorStop(0, 'rgba(255,214,130,0.75)');
    glow.addColorStop(1, 'rgba(255,214,130,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(370 - 170, DOCK_Y - 254, 340, 340);
  }
  ctx.fillStyle = lit ? '#ffd76a' : '#9db3bd';
  ctx.fillRect(360, DOCK_Y - 96, 20, 24);
  ctx.strokeStyle = '#33424e';
  ctx.lineWidth = 2.4;
  ctx.strokeRect(360, DOCK_Y - 96, 20, 24);
  ctx.beginPath(); ctx.moveTo(370, DOCK_Y - 96); ctx.lineTo(370, DOCK_Y - 72); ctx.stroke();

  // The fisher: boots, waders, jacket, scarf, hat. Lean follows the rod.
  const lean = state.lean * 10 + (state.phase === 'fight' ? state.tension * 7 : 0);
  const fx = FISHER_X, feet = DOCK_Y - 12;
  const bob = Math.sin(time * 1.6) * 1.6;
  ctx.save();
  ctx.translate(fx, feet);
  ctx.rotate(lean * 0.004);
  // Legs and boots.
  ctx.fillStyle = '#3d5a66';
  ctx.fillRect(-13, -58, 11, 50);
  ctx.fillRect(3, -58, 11, 50);
  ctx.fillStyle = '#2c2c34';
  ctx.fillRect(-16, -10, 17, 10);
  ctx.fillRect(2, -10, 17, 10);
  // Jacket.
  const jacket = ctx.createLinearGradient(0, -118, 0, -52);
  jacket.addColorStop(0, '#d97b3f');
  jacket.addColorStop(1, '#b85c28');
  ctx.fillStyle = jacket;
  ctx.beginPath();
  ctx.moveTo(-19, -52);
  ctx.quadraticCurveTo(-23, -96, -14, -114 + bob);
  ctx.lineTo(15, -114 + bob);
  ctx.quadraticCurveTo(24, -94, 19, -52);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,210,0.85)';
  ctx.fillRect(-2.5, -112 + bob, 5, 58);
  ctx.fillStyle = '#8a4a20';
  ctx.fillRect(-19, -60, 38, 8);
  // Head, hat, scarf.
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(2, -128 + bob, 14.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5a3d28';
  ctx.beginPath(); ctx.arc(8, -130 + bob, 2, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#38618a';
  ctx.beginPath();
  ctx.ellipse(1, -140 + bob, 23, 6.5, -0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.arc(1, -141 + bob, 13.5, Math.PI, 0);
  ctx.fill();
  ctx.fillStyle = '#c4503c';
  ctx.fillRect(-11, -117 + bob, 27, 9);
  ctx.beginPath();
  ctx.moveTo(-11, -110 + bob);
  ctx.quadraticCurveTo(-24 - Math.sin(time * 2.4) * 4, -92, -19, -78 + Math.sin(time * 3.1) * 3);
  ctx.lineTo(-8, -82);
  ctx.quadraticCurveTo(-9, -96, -6, -108 + bob);
  ctx.closePath(); ctx.fill();
  ctx.restore();

  // Rod: from the hands, bending by cast charge or fight tension.
  const handX = fx + 26 + lean * 0.4, handY = feet - 92 + bob;
  const bend = state.phase === 'charging' ? -state.power * 46
    : state.phase === 'fight' ? state.tension * 64
    : state.phase === 'waiting' || state.phase === 'bite' ? 12 : 4;
  const rodLen = 218 + state.gear.rod * 22;
  const baseAngle = state.phase === 'charging' ? -0.72 - state.power * 0.35
    : state.phase === 'flying' ? -0.25
    : -0.58;
  const tipX = handX + Math.cos(baseAngle) * rodLen;
  const tipY = handY + Math.sin(baseAngle) * rodLen + bend;
  const ctrlX = handX + Math.cos(baseAngle) * rodLen * 0.55;
  const ctrlY = handY + Math.sin(baseAngle) * rodLen * 0.55 + bend * 0.25;

  // Arms reaching to the rod grip.
  ctx.strokeStyle = '#c96a32';
  ctx.lineWidth = 10;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(fx + 12, feet - 104 + bob);
  ctx.quadraticCurveTo(fx + 26, feet - 96, handX, handY);
  ctx.stroke();
  ctx.strokeStyle = '#b85c28';
  ctx.beginPath();
  ctx.moveTo(fx + 6, feet - 100 + bob);
  ctx.quadraticCurveTo(fx + 16, feet - 84, handX - 12, handY + 9);
  ctx.stroke();
  ctx.fillStyle = '#e8b48a';
  ctx.beginPath(); ctx.arc(handX, handY, 6, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(handX - 12, handY + 9, 5.5, 0, Math.PI * 2); ctx.fill();

  // Reel.
  ctx.fillStyle = '#33424e';
  ctx.beginPath(); ctx.arc(handX - 4, handY + 13, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9db3bd';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(handX - 4, handY + 13, 5, 0, Math.PI * 2); ctx.stroke();
  if (state.reeling) {
    const a = time * 22;
    ctx.strokeStyle = '#e8e2d4';
    ctx.beginPath();
    ctx.moveTo(handX - 4, handY + 13);
    ctx.lineTo(handX - 4 + Math.cos(a) * 11, handY + 13 + Math.sin(a) * 11);
    ctx.stroke();
  }

  // The rod itself, tapered by drawing it twice.
  ctx.strokeStyle = ['#8a6242', '#a87c4a', '#3d4a56', '#7d4a8a'][state.gear.rod] || '#8a6242';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.moveTo(handX - 16, handY + 12);
  ctx.quadraticCurveTo(ctrlX, ctrlY, tipX, tipY);
  ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = 'rgba(255,245,225,0.5)';
  ctx.beginPath();
  ctx.moveTo(handX - 16, handY + 11);
  ctx.quadraticCurveTo(ctrlX, ctrlY - 1.5, tipX, tipY);
  ctx.stroke();
  // Guides.
  ctx.fillStyle = '#e8e2d4';
  for (const t of [0.45, 0.68, 0.86, 1]) {
    const gx = (1 - t) * (1 - t) * (handX - 16) + 2 * (1 - t) * t * ctrlX + t * t * tipX;
    const gy = (1 - t) * (1 - t) * (handY + 12) + 2 * (1 - t) * t * ctrlY + t * t * tipY;
    ctx.beginPath(); ctx.arc(gx, gy + 3, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  return { tipX, tipY, handX, handY };
}

// The line from rod tip to bobber or fish: slack sags, tension sings taut.
export function drawLine(ctx, tip, target, tension) {
  const sag = (1 - clamp(tension, 0, 1)) * Math.min(90, Math.abs(target.x - tip.tipX) * 0.16);
  ctx.strokeStyle = tension > 0.82 ? 'rgba(255,190,160,0.95)' : 'rgba(245,250,252,0.85)';
  ctx.lineWidth = tension > 0.82 ? 2 : 1.5;
  ctx.beginPath();
  ctx.moveTo(tip.tipX, tip.tipY);
  ctx.quadraticCurveTo(
    (tip.tipX + target.x) / 2,
    Math.max(tip.tipY, target.y) + sag * 0.4,
    target.x, target.y,
  );
  ctx.stroke();
}

export function drawBobber(ctx, x, y, dip, time) {
  const bobY = y + Math.sin(time * 2.6) * 2.4 + dip * 15;
  ctx.save();
  ctx.translate(x, bobY);
  ctx.rotate(Math.sin(time * 2.2) * 0.14 + dip * 0.3);
  ctx.fillStyle = '#e8e2d4';
  ctx.beginPath(); ctx.arc(0, 0, 9, 0, Math.PI); ctx.fill();
  ctx.fillStyle = '#d93b2e';
  ctx.beginPath(); ctx.arc(0, 0, 9, Math.PI, 0); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.8)';
  ctx.beginPath(); ctx.arc(-3, -4, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#33424e';
  ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(0, -9); ctx.lineTo(0, -19); ctx.stroke();
  ctx.fillStyle = '#ffc94d';
  ctx.beginPath(); ctx.arc(0, -21, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  return bobY;
}

export function drawRipple(ctx, x, y, r, alpha, color = '235,250,255') {
  ctx.strokeStyle = `rgba(${color},${alpha})`;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(x, y, r, r * 0.26, 0, 0, Math.PI * 2);
  ctx.stroke();
}
