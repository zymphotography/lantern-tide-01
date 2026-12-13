// Lantern Tide — painting the lake: sky by the hour, a dock, a bent rod,
// and fish that look like their species.

import { W, H, SURFACE_Y, DOCK_X, spotOf } from './engine.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, k) => a + (b - a) * k;

function mixColor(c1, c2, k) {
  const p = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
  const a = p(c1), b = p(c2);
  const m = a.map((v, i) => Math.round(lerp(v, b[i], k)));
  return `rgb(${m[0]},${m[1]},${m[2]})`;
}

// Four palettes the day slides through: dawn, daylight, golden, dusk.
const SKIES = [
  { at: 360, top: '#3d4a7a', mid: '#c96f5e', low: '#f2b04c', sun: '#ffd98a', hill: '#3a4a63', pine: '#22344a' },
  { at: 600, top: '#4a90c4', mid: '#8fc4dd', low: '#dcefe8', sun: '#fff3c4', hill: '#5d7f8a', pine: '#2c4a42' },
  { at: 1020, top: '#5d6fa8', mid: '#e08a5e', low: '#f7c873', sun: '#ffcf7a', hill: '#4a4a63', pine: '#26344a' },
  { at: 1200, top: '#1e2447', mid: '#5c3d63', low: '#c96a5e', sun: '#f2a56b', hill: '#2c3050', pine: '#161e33' },
];

export function skyAt(clock) {
  let i = 0;
  while (i < SKIES.length - 2 && clock > SKIES[i + 1].at) i++;
  const a = SKIES[i], b = SKIES[i + 1];
  const k = clamp((clock - a.at) / (b.at - a.at), 0, 1);
  const out = {};
  for (const key of ['top', 'mid', 'low', 'sun', 'hill', 'pine']) out[key] = mixColor(a[key], b[key], k);
  return out;
}

function ridge(ctx, baseY, amp, seed, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.moveTo(0, SURFACE_Y + 2);
  for (let x = 0; x <= W; x += 32) {
    const y = baseY - Math.abs(Math.sin(x * 0.004 + seed)) * amp - Math.sin(x * 0.013 + seed * 2) * amp * 0.35;
    ctx.lineTo(x, y);
  }
  ctx.lineTo(W, SURFACE_Y + 2);
  ctx.closePath();
  ctx.fill();
}

function pine(ctx, x, y, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x - 2, y - h * 0.18, 4, h * 0.18);
  for (let i = 0; i < 3; i++) {
    const w = h * (0.42 - i * 0.1);
    const ty = y - h * (0.14 + i * 0.27);
    ctx.beginPath();
    ctx.moveTo(x - w / 2, ty);
    ctx.lineTo(x + w / 2, ty);
    ctx.lineTo(x, ty - h * 0.38);
    ctx.closePath();
    ctx.fill();
  }
}

export function drawSkyAndShore(ctx, g) {
  const sky = skyAt(g.clock);
  const grad = ctx.createLinearGradient(0, 0, 0, SURFACE_Y);
  grad.addColorStop(0, sky.top);
  grad.addColorStop(0.62, sky.mid);
  grad.addColorStop(1, sky.low);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, W, SURFACE_Y);

  // The sun walks its arc; at dusk it hands over to the moon.
  const dayK = clamp((g.clock - 360) / 840, 0, 1);
  const sunX = lerp(180, 1120, dayK);
  const sunY = SURFACE_Y - 36 - Math.sin(dayK * Math.PI) * 218;
  const glow = ctx.createRadialGradient(sunX, sunY, 4, sunX, sunY, 130);
  glow.addColorStop(0, sky.sun);
  glow.addColorStop(0.25, 'rgba(255,214,140,0.55)');
  glow.addColorStop(1, 'rgba(255,214,140,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(sunX - 140, sunY - 140, 280, 280);
  ctx.fillStyle = sky.sun;
  ctx.beginPath(); ctx.arc(sunX, sunY, 27, 0, 6.29); ctx.fill();
  if (g.clock > 1110) {
    ctx.fillStyle = 'rgba(240,240,225,0.92)';
    ctx.beginPath(); ctx.arc(1130, 78, 19, 0, 6.29); ctx.fill();
    ctx.fillStyle = sky.top;
    ctx.beginPath(); ctx.arc(1141, 71, 16, 0, 6.29); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.75)';
    for (let i = 0; i < 46; i++) {
      const sx = (i * 173) % W, sy = (i * 67) % 190;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(g.t * 1.4 + i));
      ctx.globalAlpha = tw * clamp((g.clock - 1110) / 80, 0, 1);
      ctx.fillRect(sx, sy, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  // Clouds drift with the wind the cast will feel.
  ctx.fillStyle = 'rgba(255,246,230,0.3)';
  for (let i = 0; i < 6; i++) {
    const cx = ((i * 260 + g.t * (4 + g.wind * 3)) % (W + 260)) - 130;
    const cy = 52 + (i % 3) * 44;
    for (const [dx, dy, r] of [[0, 0, 30], [34, 6, 22], [-34, 8, 20], [8, -12, 20]]) {
      ctx.beginPath(); ctx.arc(cx + dx, cy + dy, r, 0, 6.29); ctx.fill();
    }
  }

  ridge(ctx, 268, 92, 1.7, sky.hill);
  ridge(ctx, 306, 58, 4.2, mixColor('#2c4a42', '#161e33', clamp((g.clock - 900) / 300, 0, 1)));
  for (let i = 0; i < 26; i++) {
    const x = 330 + i * 38 + Math.sin(i * 7.3) * 9;
    pine(ctx, x, SURFACE_Y + 4, 44 + ((i * 37) % 40), sky.pine);
  }
  // A far shore lantern or two, answering ours.
  for (const lx of [760, 1010]) {
    ctx.fillStyle = 'rgba(255,190,90,0.9)';
    ctx.beginPath(); ctx.arc(lx, SURFACE_Y - 16, 3.4, 0, 6.29); ctx.fill();
  }
}

export function drawWater(ctx, g) {
  const spot = spotOf(g);
  const grad = ctx.createLinearGradient(0, SURFACE_Y, 0, H);
  grad.addColorStop(0, spot.water[0]);
  grad.addColorStop(1, spot.water[1]);
  ctx.fillStyle = grad;
  ctx.fillRect(0, SURFACE_Y, W, H - SURFACE_Y);

  // Sun glitter on the surface, and light shafts below it.
  const dayK = clamp((g.clock - 360) / 840, 0, 1);
  const sunX = lerp(180, 1120, dayK);
  ctx.save();
  ctx.globalAlpha = 0.09;
  ctx.fillStyle = '#ffe9b0';
  for (let i = 0; i < 5; i++) {
    const x = sunX - 90 + i * 44 + Math.sin(g.t * 0.7 + i) * 8;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y);
    ctx.lineTo(x + 26, SURFACE_Y);
    ctx.lineTo(x + 86, H);
    ctx.lineTo(x - 30, H);
    ctx.closePath(); ctx.fill();
  }
  ctx.restore();

  ctx.strokeStyle = 'rgba(255,240,200,0.5)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= W; x += 16) {
    const y = SURFACE_Y + Math.sin(x * 0.02 + g.t * 2.1) * 2.2;
    if (x === 0) ctx.moveTo(x, y); else ctx.lineTo(x, y);
  }
  ctx.stroke();
  ctx.strokeStyle = 'rgba(255,255,255,0.16)';
  for (let row = 0; row < 4; row++) {
    ctx.beginPath();
    for (let x = 300; x <= W; x += 42) {
      const y = SURFACE_Y + 26 + row * 34 + Math.sin(x * 0.03 + g.t * 1.6 + row) * 3;
      ctx.moveTo(x, y);
      ctx.lineTo(x + 22, y);
    }
    ctx.stroke();
  }

  // The lake bed: stones, weed, a sunken rowboat in the deep channel.
  ctx.fillStyle = 'rgba(10,30,40,0.55)';
  ctx.beginPath();
  ctx.moveTo(0, H);
  for (let x = 0; x <= W; x += 40) ctx.lineTo(x, H - 26 - Math.sin(x * 0.008 + 2) * 20);
  ctx.lineTo(W, H);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(90,160,120,0.5)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 22; i++) {
    const x = 380 + i * 42 + Math.sin(i * 3.1) * 12;
    const sway = Math.sin(g.t * 1.3 + i) * 7;
    ctx.beginPath();
    ctx.moveTo(x, H - 34);
    ctx.quadraticCurveTo(x + sway, H - 84, x + sway * 1.7, H - 118 - (i % 4) * 16);
    ctx.stroke();
  }
  if (spot.id === 'deep') {
    ctx.save();
    ctx.translate(980, H - 58); ctx.rotate(-0.06);
    ctx.fillStyle = 'rgba(16,34,48,0.8)';
    ctx.beginPath();
    ctx.moveTo(-90, 0); ctx.lineTo(90, 0); ctx.lineTo(62, 30); ctx.lineTo(-62, 30);
    ctx.closePath(); ctx.fill();
    ctx.fillRect(-4, -42, 7, 42);
    ctx.restore();
  }
}

export function drawAmbientFish(ctx, g) {
  for (const a of g.ambient) {
    const wig = Math.sin(g.t * 5 + a.phase) * 0.16;
    ctx.save();
    ctx.translate(a.x, a.y + Math.sin(g.t + a.phase) * 6);
    ctx.scale(a.dir * a.size, a.size);
    ctx.rotate(wig * 0.4);
    ctx.fillStyle = 'rgba(12,38,52,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 0, 34, 11, 0, 0, 6.29);
    ctx.moveTo(-30, 0); ctx.lineTo(-48, -13); ctx.lineTo(-48, 13);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }
}

// One fish, drawn from its species card. size = body length in px.
export function drawFish(ctx, s, x, y, size, angle = 0, flip = 1, opts = {}) {
  const wig = opts.wiggle ?? 0;
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.scale(flip, 1);
  if (opts.alpha !== undefined) ctx.globalAlpha = opts.alpha;
  const L = size, Hh = size * (s.id === 'eel' ? 0.2 : s.id === 'pike' || s.id === 'leviathan' ? 0.3 : 0.42);
  const body = opts.silhouette ? '#1c2c3a' : s.body;
  const belly = opts.silhouette ? '#1c2c3a' : s.belly;
  const fin = opts.silhouette ? '#1c2c3a' : s.fin;
  const tailSwing = Math.sin(wig) * L * 0.09;

  // Tail fin
  ctx.fillStyle = fin;
  ctx.beginPath();
  ctx.moveTo(-L * 0.42, 0);
  ctx.quadraticCurveTo(-L * 0.62, -Hh * 0.75 + tailSwing, -L * 0.66, -Hh * 0.62 + tailSwing);
  ctx.quadraticCurveTo(-L * 0.56, tailSwing * 0.6, -L * 0.66, Hh * 0.62 + tailSwing);
  ctx.quadraticCurveTo(-L * 0.62, Hh * 0.75 + tailSwing, -L * 0.42, 0);
  ctx.fill();
  // Dorsal fin
  ctx.beginPath();
  ctx.moveTo(-L * 0.18, -Hh * 0.42);
  ctx.quadraticCurveTo(L * 0.02, -Hh * 0.95, L * 0.22, -Hh * 0.4);
  ctx.quadraticCurveTo(0, -Hh * 0.3, -L * 0.18, -Hh * 0.42);
  ctx.fill();

  // Body
  const grad = ctx.createLinearGradient(0, -Hh / 2, 0, Hh / 2);
  grad.addColorStop(0, body);
  grad.addColorStop(0.72, body);
  grad.addColorStop(1, belly);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.moveTo(-L * 0.48, 0);
  ctx.quadraticCurveTo(-L * 0.2, -Hh * 0.58, L * 0.22, -Hh * 0.46);
  ctx.quadraticCurveTo(L * 0.52, -Hh * 0.2, L * 0.52, 0);
  ctx.quadraticCurveTo(L * 0.52, Hh * 0.24, L * 0.2, Hh * 0.48);
  ctx.quadraticCurveTo(-L * 0.2, Hh * 0.58, -L * 0.48, 0);
  ctx.fill();

  if (!opts.silhouette) {
    ctx.save();
    ctx.clip();
    if (s.pattern === 'stripe') {
      ctx.fillStyle = 'rgba(255,255,255,0.35)';
      ctx.fillRect(-L * 0.5, -Hh * 0.1, L, Hh * 0.18);
      ctx.fillStyle = fin;
      ctx.globalAlpha *= 0.55;
      ctx.fillRect(-L * 0.5, -Hh * 0.34, L, Hh * 0.12);
    } else if (s.pattern === 'band') {
      ctx.fillStyle = s.id === 'koi' ? 'rgba(217,95,75,0.75)' : 'rgba(20,30,30,0.4)';
      for (const bx of [-0.3, -0.05, 0.2]) ctx.fillRect(L * bx, -Hh * 0.6, L * 0.09, Hh * 1.2);
    } else if (s.pattern === 'spot') {
      ctx.fillStyle = fin;
      for (let i = 0; i < 14; i++) {
        const px = -L * 0.4 + ((i * 53) % 80) / 100 * L;
        const py = -Hh * 0.36 + ((i * 29) % 60) / 100 * Hh;
        ctx.beginPath(); ctx.arc(px, py, L * 0.028, 0, 6.29); ctx.fill();
      }
    }
    ctx.restore();
    // Pectoral fin, gill, eye, mouth
    ctx.fillStyle = fin;
    ctx.beginPath();
    ctx.moveTo(L * 0.14, Hh * 0.12);
    ctx.quadraticCurveTo(L * 0.02, Hh * 0.52, -L * 0.08, Hh * 0.5);
    ctx.quadraticCurveTo(L * 0.04, Hh * 0.2, L * 0.14, Hh * 0.12);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,30,40,0.35)';
    ctx.lineWidth = Math.max(1.4, L * 0.014);
    ctx.beginPath();
    ctx.arc(L * 0.3, 0, Hh * 0.34, -1.1, 1.1);
    ctx.stroke();
    ctx.fillStyle = '#14202c';
    ctx.beginPath(); ctx.arc(L * 0.38, -Hh * 0.14, Math.max(2, L * 0.032), 0, 6.29); ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.beginPath(); ctx.arc(L * 0.39, -Hh * 0.17, Math.max(0.8, L * 0.012), 0, 6.29); ctx.fill();
    if (s.id === 'catfish') {
      ctx.strokeStyle = belly;
      ctx.lineWidth = Math.max(1.4, L * 0.016);
      for (const sgn of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(L * 0.5, Hh * 0.08 * sgn);
        ctx.quadraticCurveTo(L * 0.68, Hh * 0.3 * sgn, L * 0.8, Hh * 0.18 * sgn + Math.sin(wig) * 3);
        ctx.stroke();
      }
    }
    if (s.id === 'axolotl') {
      ctx.strokeStyle = fin;
      ctx.lineWidth = Math.max(2, L * 0.03);
      ctx.lineCap = 'round';
      for (let i = 0; i < 3; i++) {
        ctx.beginPath();
        ctx.moveTo(L * 0.3, -Hh * 0.2 + i * Hh * 0.18);
        ctx.lineTo(L * 0.12, -Hh * 0.44 + i * Hh * 0.3);
        ctx.stroke();
      }
    }
    if (s.id === 'eel' || s.id === 'leviathan') {
      const pulse = 0.55 + 0.45 * Math.sin(wig * 0.7);
      ctx.fillStyle = `rgba(255,190,90,${pulse})`;
      ctx.beginPath(); ctx.arc(-L * 0.52, 0, L * 0.05, 0, 6.29); ctx.fill();
    }
  }
  ctx.restore();
}

export function drawDockAndAngler(ctx, g) {
  const deckY = SURFACE_Y - 26;
  // Posts and planks
  ctx.fillStyle = '#4a3626';
  for (const px of [40, 150, 262]) ctx.fillRect(px, deckY, 14, 130);
  ctx.fillStyle = '#6b4c30';
  ctx.fillRect(0, deckY - 12, 330, 14);
  ctx.fillStyle = 'rgba(0,0,0,0.22)';
  for (let x = 8; x < 330; x += 34) ctx.fillRect(x, deckY - 12, 3, 14);
  ctx.fillStyle = '#7d5a38';
  ctx.fillRect(0, deckY - 15, 330, 4);

  // Lantern posts with a string of paper lanterns — the game's namesake.
  const lanternGlow = g.clock > 960 || g.clock < 480 ? 1 : 0.35;
  for (const px of [56, 300]) {
    ctx.fillStyle = '#3d2c1e';
    ctx.fillRect(px, deckY - 118, 7, 108);
  }
  ctx.strokeStyle = 'rgba(30,24,20,0.7)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(60, deckY - 116);
  ctx.quadraticCurveTo(178, deckY - 82, 303, deckY - 116);
  ctx.stroke();
  const lanternColors = ['#f2b04c', '#e86a5e', '#f7dc8a', '#7fc9a8', '#e88ca0', '#f2b04c'];
  for (let i = 0; i < 6; i++) {
    const k = (i + 0.5) / 6;
    const lx = lerp(60, 303, k);
    const ly = deckY - 116 + Math.sin(k * Math.PI) * 30 + Math.sin(g.t * 1.8 + i * 1.3) * 2.4;
    const halo = ctx.createRadialGradient(lx, ly + 10, 2, lx, ly + 10, 34);
    halo.addColorStop(0, `rgba(255,200,110,${0.5 * lanternGlow})`);
    halo.addColorStop(1, 'rgba(255,200,110,0)');
    ctx.fillStyle = halo;
    ctx.fillRect(lx - 36, ly - 26, 72, 72);
    ctx.fillStyle = lanternColors[i];
    ctx.beginPath(); ctx.ellipse(lx, ly + 10, 11, 13, 0, 0, 6.29); ctx.fill();
    ctx.strokeStyle = 'rgba(90,40,20,0.45)';
    ctx.lineWidth = 1.2;
    for (const off of [-6, 0, 6]) {
      ctx.beginPath(); ctx.ellipse(lx, ly + 10, Math.abs(off) + 3, 13, 0, 0, 6.29); ctx.stroke();
    }
    ctx.fillStyle = '#3d2c1e';
    ctx.fillRect(lx - 5, ly - 5, 10, 4);
    ctx.fillRect(lx - 5, ly + 22, 10, 4);
  }

  // A creel basket and a spare bucket: the day's work, waiting.
  ctx.fillStyle = '#8a6a42';
  ctx.beginPath();
  ctx.moveTo(96, deckY - 14); ctx.lineTo(142, deckY - 14); ctx.lineTo(136, deckY - 46); ctx.lineTo(102, deckY - 46);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(60,40,20,0.6)';
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.moveTo(99 + i * 2, deckY - 20 - i * 7); ctx.lineTo(139 - i * 2, deckY - 20 - i * 7); ctx.stroke();
  }
  if (g.catches.length) {
    // A tail fin sticking out of the creel: the day is going well.
    ctx.save();
    ctx.translate(112, deckY - 44); ctx.rotate(-0.9);
    ctx.fillStyle = 'rgba(150,190,205,0.95)';
    ctx.beginPath();
    ctx.moveTo(0, 0); ctx.lineTo(20, -13); ctx.lineTo(17, 0); ctx.lineTo(20, 13);
    ctx.closePath(); ctx.fill();
    ctx.restore();
  }

  drawAngler(ctx, g, deckY);
}

function rodTip(g) {
  const handX = DOCK_X - 6, handY = SURFACE_Y - 118;
  let bend = 0, lift = 0;
  if (g.phase === 'charge') { bend = g.power * 0.5; lift = g.power * 0.32; }
  if (g.phase === 'fight') { bend = 18 + g.tension * 0.85; lift = g.tension * 0.3; }
  if (g.phase === 'wait' || g.phase === 'bite') { bend = 8; lift = 6; }
  if (g.phase === 'flight') { bend = -14; lift = 26; }
  return { handX, handY, tipX: handX + 128 - bend * 0.55, tipY: handY - 96 - lift + bend * 0.42, bend };
}

function drawAngler(ctx, g, deckY) {
  const x = DOCK_X - 26;
  const hipY = deckY - 58;
  const bob = Math.sin(g.t * 1.6) * 1.6;
  // Legs and boots
  ctx.strokeStyle = '#33455c';
  ctx.lineWidth = 13; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, hipY); ctx.lineTo(x - 14, deckY - 16); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 6, hipY); ctx.lineTo(x + 24, deckY - 16); ctx.stroke();
  ctx.fillStyle = '#2c2118';
  ctx.fillRect(x - 24, deckY - 17, 22, 8);
  ctx.fillRect(x + 16, deckY - 17, 22, 8);
  // Coat
  ctx.fillStyle = '#c65b3d';
  ctx.beginPath();
  ctx.moveTo(x - 17, hipY + 8);
  ctx.quadraticCurveTo(x - 20, hipY - 44 + bob, x - 4, hipY - 56 + bob);
  ctx.quadraticCurveTo(x + 18, hipY - 58 + bob, x + 20, hipY - 30 + bob);
  ctx.quadraticCurveTo(x + 20, hipY + 4, x + 14, hipY + 10);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#a34a30';
  ctx.fillRect(x - 17, hipY - 2, 36, 7);
  // Head, hat, scarf
  const headY = hipY - 72 + bob;
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(x + 3, headY, 15, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#e8c85a';
  ctx.beginPath(); ctx.ellipse(x + 3, headY - 9, 27, 7, -0.08, 0, 6.29); ctx.fill();
  ctx.beginPath(); ctx.arc(x + 3, headY - 11, 14, Math.PI, 6.29); ctx.fill();
  ctx.fillStyle = '#3d6b7a';
  ctx.fillRect(x - 9, headY + 11, 26, 9);
  ctx.fillRect(x - 14, headY + 14, 9, 22 + Math.sin(g.t * 2.2) * 2);
  // Arms to the rod
  const rod = rodTip(g);
  ctx.strokeStyle = '#c65b3d';
  ctx.lineWidth = 11;
  ctx.beginPath(); ctx.moveTo(x + 12, hipY - 44 + bob); ctx.lineTo(rod.handX, rod.handY); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 8, hipY - 38 + bob); ctx.lineTo(rod.handX - 16, rod.handY + 13); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(rod.handX, rod.handY, 6.5, 0, 6.29); ctx.fill();

  // The rod itself, bending with the fight.
  ctx.strokeStyle = '#5a4028';
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  ctx.moveTo(rod.handX - 30, rod.handY + 22);
  ctx.quadraticCurveTo(
    rod.handX + 62, rod.handY - 62 - rod.bend * 0.2,
    rod.tipX, rod.tipY,
  );
  ctx.stroke();
  ctx.fillStyle = '#c8ccd4';
  ctx.beginPath(); ctx.arc(rod.handX - 8, rod.handY + 10, 8, 0, 6.29); ctx.fill();
  ctx.fillStyle = '#6b7280';
  ctx.beginPath(); ctx.arc(rod.handX - 8, rod.handY + 10, 3.4, 0, 6.29); ctx.fill();
  return rod;
}

export function lineEnd(g) {
  if (g.phase === 'fight' && g.fish) return { x: g.fish.x + 30, y: (g.fish.drawY ?? g.fish.y) - 6 };
  if (['flight', 'wait', 'bite'].includes(g.phase)) return { x: g.bobber.x, y: g.bobber.y - 8 };
  return null;
}

export function drawLineAndBobber(ctx, g) {
  const rod = rodTip(g);
  const end = lineEnd(g);
  if (end) {
    const taut = g.phase === 'fight' ? clamp(g.tension / 100, 0, 1) : 0.25;
    const sag = lerp(90, 8, taut);
    const midX = (rod.tipX + end.x) / 2;
    const midY = Math.max(rod.tipY, end.y) + sag * 0.4;
    const danger = g.phase === 'fight' && g.tension > 84;
    ctx.strokeStyle = danger
      ? `rgba(255,${90 + Math.sin(g.t * 24) * 40},70,0.95)`
      : 'rgba(245,248,250,0.85)';
    ctx.lineWidth = danger ? 2.4 : 1.7;
    ctx.beginPath();
    ctx.moveTo(rod.tipX, rod.tipY);
    ctx.quadraticCurveTo(midX, midY, end.x, end.y);
    ctx.stroke();
  }
  if (['flight', 'wait', 'bite'].includes(g.phase)) {
    const b = g.bobber;
    ctx.save();
    ctx.translate(b.x, b.y);
    ctx.rotate(g.phase === 'flight' ? g.t * 9 : Math.sin(g.t * 2.4) * 0.14);
    ctx.fillStyle = '#e84a3d';
    ctx.beginPath(); ctx.arc(0, -4, 8, Math.PI, 6.29); ctx.fill();
    ctx.fillStyle = '#f5f2e8';
    ctx.beginPath(); ctx.arc(0, -4, 8, 0, Math.PI); ctx.fill();
    ctx.fillStyle = '#2c2c34';
    ctx.fillRect(-1.6, -19, 3.2, 8);
    ctx.fillStyle = '#ffd94c';
    ctx.beginPath(); ctx.arc(0, -20, 3.4, 0, 6.29); ctx.fill();
    ctx.restore();
  }
  if (g.phase === 'bite') {
    const bx = g.bobber.x, by = SURFACE_Y - 66 + Math.sin(g.t * 10) * 5;
    ctx.fillStyle = '#ffd94c';
    ctx.strokeStyle = '#7a4a12';
    ctx.lineWidth = 3;
    ctx.beginPath(); ctx.arc(bx, by, 21, 0, 6.29); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a2c12';
    ctx.font = '900 30px system-ui, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText('!', bx, by + 1);
  }
  if (g.phase === 'wait' && g.nibbleIdx > 0) {
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.font = '700 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('· · ·', g.bobber.x, SURFACE_Y - 44 + Math.sin(g.t * 3) * 3);
  }
}

export function drawReeds(ctx, g) {
  const spot = spotOf(g);
  const density = spot.id === 'reeds' ? 30 : spot.id === 'dock' ? 14 : 7;
  ctx.lineCap = 'round';
  for (let i = 0; i < density; i++) {
    const x = 360 + ((i * 173) % 880) + Math.sin(i * 5.7) * 14;
    const hgt = 52 + ((i * 41) % 58);
    const sway = Math.sin(g.t * 1.5 + i * 0.9 + g.wind) * (4 + Math.abs(g.wind) * 2);
    ctx.strokeStyle = i % 3 ? 'rgba(64,120,84,0.85)' : 'rgba(96,150,96,0.85)';
    ctx.lineWidth = 3.4;
    ctx.beginPath();
    ctx.moveTo(x, SURFACE_Y + 16);
    ctx.quadraticCurveTo(x + sway * 0.4, SURFACE_Y - hgt * 0.55, x + sway, SURFACE_Y - hgt);
    ctx.stroke();
    if (i % 4 === 0) {
      ctx.fillStyle = '#6b4c30';
      ctx.beginPath();
      ctx.ellipse(x + sway, SURFACE_Y - hgt - 8, 4.4, 13, sway * 0.02, 0, 6.29);
      ctx.fill();
    }
  }
  // Lily pads near the reeds
  if (spot.id !== 'deep') {
    for (let i = 0; i < 7; i++) {
      const x = 470 + i * 108 + Math.sin(i * 4.3) * 20;
      const y = SURFACE_Y + 12 + (i % 3) * 15 + Math.sin(g.t * 1.8 + i) * 2;
      ctx.fillStyle = 'rgba(74,140,92,0.9)';
      ctx.beginPath(); ctx.ellipse(x, y, 26, 8, 0, 0.4, 5.9); ctx.fill();
      if (i % 3 === 0) {
        ctx.fillStyle = '#f2a8c0';
        for (let p = 0; p < 5; p++) {
          const a = (p / 5) * 6.28;
          ctx.beginPath();
          ctx.ellipse(x + Math.cos(a) * 6, y - 6 + Math.sin(a) * 3, 5.4, 3.4, a, 0, 6.29);
          ctx.fill();
        }
      }
    }
  }
}

export function drawRipplesAndSplashes(ctx, g) {
  for (const r of g.ripples) {
    ctx.strokeStyle = `rgba(255,246,220,${Math.max(0, r.a)})`;
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r, r.r * 0.24, 0, 0, 6.29); ctx.stroke();
    ctx.beginPath(); ctx.ellipse(r.x, r.y, r.r * 0.62, r.r * 0.15, 0, 0, 6.29); ctx.stroke();
  }
  ctx.fillStyle = 'rgba(230,246,252,0.92)';
  for (const p of g.splashes) {
    ctx.beginPath(); ctx.arc(p.x, p.y, 2.6, 0, 6.29); ctx.fill();
  }
  ctx.textAlign = 'center';
  for (const f of g.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.font = '800 25px system-ui, sans-serif';
    ctx.fillStyle = f.color;
    ctx.strokeStyle = 'rgba(40,26,10,0.65)';
    ctx.lineWidth = 4;
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

export function drawHookedFish(ctx, g) {
  if (g.phase !== 'fight' || !g.fish) return;
  const f = g.fish;
  const s = f.species;
  const size = clamp(120 + f.kg * 13, 130, 330);
  // Near the dock the fish throws itself out of the water, smoothly.
  const leapK = g.distance < 20 ? Math.pow(Math.max(0, Math.sin(g.t * 2.6)), 1.6) : 0;
  const y = lerp(f.y, SURFACE_Y - 72, leapK);
  f.drawY = y;
  const angle = lerp(f.angle + Math.sin(f.wiggle * 0.5) * 0.08, -0.55, leapK);
  // The shadow first, so the fish sits in the water, not on it.
  if (leapK < 0.4) drawFish(ctx, s, f.x + 8, f.y + 16, size, angle, -1, { silhouette: true, alpha: 0.3, wiggle: f.wiggle });
  drawFish(ctx, s, f.x, y, size, angle, -1, { wiggle: f.wiggle });
  if (g.surge === 'windup') {
    ctx.fillStyle = '#ffd94c';
    ctx.font = '900 34px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.strokeStyle = 'rgba(90,50,10,0.8)';
    ctx.lineWidth = 5;
    const tx = f.x - size * 0.18, ty = Math.min(y, SURFACE_Y) - 52;
    ctx.strokeText('!', tx, ty);
    ctx.fillText('!', tx, ty);
    ctx.font = '800 17px system-ui, sans-serif';
    ctx.fillStyle = '#fff2cf';
    ctx.strokeText('about to run — ease off!', tx, ty + 26);
    ctx.fillText('about to run — ease off!', tx, ty + 26);
  }
}
