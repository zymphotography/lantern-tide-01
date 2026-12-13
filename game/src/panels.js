// Lantern Tide — everything the angler reads: HUD, meters, cards,
// the tackle shop, the species log, and the day's settlement.

import { W, H, SURFACE_Y, DOCK_X, dayGrade } from './engine.js';
import { SPOTS, SPECIES, GEAR, RARITY_NAMES, RARITY_COLORS, DAY_PART_NAMES, clockText, dayPart, speciesById } from './species.js';
import { drawFish } from './scene.js';

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function panel(ctx, x, y, w, h, fill = 'rgba(16,28,40,0.88)') {
  ctx.fillStyle = fill;
  ctx.strokeStyle = 'rgba(255,214,150,0.4)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, 16);
  ctx.fill(); ctx.stroke();
}

function text(ctx, str, x, y, { size = 18, weight = 700, color = '#f5ecd8', align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px system-ui, sans-serif`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(str, x, y);
}

export const spotTabRect = (i) => ({ x: 356 + i * 196, y: 14, w: 186, h: 46 });
export const shopButtonRect = (i) => ({ x: 120, y: 196 + i * 118, w: 470, h: 104 });
export const shopTabRect = () => ({ x: 14, y: H - 100, w: 132, h: 46 });
export const logTabRect = () => ({ x: 156, y: H - 100, w: 132, h: 46 });
export const panelCloseRect = () => ({ x: 1128, y: 104, w: 46, h: 46 });

export function drawHud(ctx, g) {
  // Top-left: the day at a glance.
  panel(ctx, 14, 14, 324, 76, 'rgba(14,26,38,0.82)');
  text(ctx, `Day ${g.day} · ${clockText(g.clock)}`, 32, 48, { size: 26, weight: 900 });
  text(ctx, DAY_PART_NAMES[dayPart(g.clock)], 322, 48, { size: 16, color: '#ffd98a', align: 'right' });
  // Clock arc 06:00 -> 20:00
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(32, 60, 288, 9, 5); ctx.fill();
  const k = clamp((g.clock - 360) / 840, 0, 1);
  const grad = ctx.createLinearGradient(32, 0, 320, 0);
  grad.addColorStop(0, '#f2b04c'); grad.addColorStop(0.6, '#ffe9a8'); grad.addColorStop(1, '#c96a8e');
  ctx.fillStyle = grad;
  ctx.beginPath(); ctx.roundRect(32, 60, 288 * k, 9, 5); ctx.fill();
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(32 + 288 * k, 64.5, 8, 0, 6.29); ctx.fill();

  // Spot tabs
  SPOTS.forEach((spot, i) => {
    const r = spotTabRect(i);
    const active = i === g.spot;
    panel(ctx, r.x, r.y, r.w, r.h, active ? 'rgba(120,72,30,0.92)' : 'rgba(14,26,38,0.78)');
    text(ctx, `${spot.key}  ${spot.name}`, r.x + r.w / 2, r.y + 30,
      { size: 17, weight: active ? 900 : 700, align: 'center', color: active ? '#ffe9b0' : '#cfdde6' });
  });

  // Top-right: coins, quota, creel count, wind.
  panel(ctx, 968, 14, 298, 76, 'rgba(14,26,38,0.82)');
  text(ctx, `🪙 ${g.coins}`, 988, 48, { size: g.coins > 9999 ? 21 : 26, weight: 900, color: '#ffd94c' });
  text(ctx, `🐟 ${g.catches.length} caught`, 1118, 48, { size: 18 });
  const qk = clamp(g.dayCoins / g.quota, 0, 1);
  ctx.fillStyle = 'rgba(255,255,255,0.18)';
  ctx.beginPath(); ctx.roundRect(988, 60, 258, 9, 5); ctx.fill();
  ctx.fillStyle = qk >= 1 ? '#7fc97f' : '#f2b04c';
  ctx.beginPath(); ctx.roundRect(988, 60, 258 * qk, 9, 5); ctx.fill();
  text(ctx, `today ${g.dayCoins} / quota ${g.quota}`, 988, 86 - 2, { size: 13.5, color: '#b8ccd6', weight: 600 });

  if (!['shop', 'log', 'settle'].includes(g.phase)) {
    const windText = g.wind === 0 ? 'wind: calm' : `wind: ${g.wind > 0 ? '→'.repeat(g.wind) : '←'.repeat(-g.wind)}`;
    text(ctx, windText, 1266, 112, { size: 15, align: 'right', color: 'rgba(240,246,250,0.9)' });
    const gearText = GEAR.map((item) => `${item.icon}${g.gear[item.id]}`).join('  ');
    text(ctx, gearText, 1266, 134, { size: 15, align: 'right', color: 'rgba(240,246,250,0.85)' });
  }

  drawTodayLog(ctx, g);

  // Touch-first doors to the shop and the log.
  if (['aim', 'title'].includes(g.phase)) {
    for (const [rect, label] of [[shopTabRect(), '🏮 Shop (B)'], [logTabRect(), '📖 Log (L)']]) {
      panel(ctx, rect.x, rect.y, rect.w, rect.h, 'rgba(14,26,38,0.85)');
      text(ctx, label, rect.x + rect.w / 2, rect.y + 30, { size: 17, weight: 800, align: 'center' });
    }
  }
}

export function drawPanelClose(ctx) {
  const r = panelCloseRect();
  panel(ctx, r.x, r.y, r.w, r.h, 'rgba(90,40,30,0.9)');
  text(ctx, '✕', r.x + r.w / 2, r.y + 33, { size: 24, weight: 900, align: 'center' });
}

// The little ledger that never leaves the screen: what the day is worth.
function drawTodayLog(ctx, g) {
  if (!g.catches.length) return;
  if (['catch', 'shop', 'log', 'settle'].includes(g.phase)) return;
  const rows = g.catches.slice(-4);
  const hgt = 44 + rows.length * 24;
  panel(ctx, 968, 150, 298, hgt, 'rgba(14,26,38,0.72)');
  text(ctx, "Today's log", 988, 178, { size: 16, weight: 900, color: '#ffd98a' });
  text(ctx, `${g.dayCoins} coins`, 1246, 178, { size: 16, weight: 900, align: 'right', color: '#ffd94c' });
  rows.forEach((c, i) => {
    const s = speciesById(c.id);
    const y = 204 + i * 24;
    ctx.fillStyle = RARITY_COLORS[s.rarity];
    ctx.beginPath(); ctx.arc(996, y - 5, 5, 0, 6.29); ctx.fill();
    text(ctx, s.name, 1010, y, { size: 15, weight: 600 });
    text(ctx, `${c.kg.toFixed(1)}kg · ${c.value}`, 1246, y, { size: 15, align: 'right', weight: 600, color: '#cfdde6' });
  });
}

export function drawMeters(ctx, g) {
  if (g.phase === 'charge') {
    const x = 440, y = H - 86, w = 400;
    panel(ctx, x - 18, y - 44, w + 36, 84, 'rgba(14,26,38,0.85)');
    text(ctx, 'CAST POWER', x, y - 16, { size: 15, weight: 900, color: '#ffd98a' });
    const landX = DOCK_X + 190 + (g.power / 100) * 640 + g.wind * 22;
    const zone = landX < 700 ? 'near · shallows' : landX < 960 ? 'mid-water' : 'far · deep water';
    text(ctx, zone, x + w, y - 16, { size: 15, align: 'right', color: '#cfdde6' });
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(x, y, w, 18, 9); ctx.fill();
    const grad = ctx.createLinearGradient(x, 0, x + w, 0);
    grad.addColorStop(0, '#7fc97f'); grad.addColorStop(0.65, '#f2b04c'); grad.addColorStop(1, '#e86a5e');
    ctx.fillStyle = grad;
    ctx.beginPath(); ctx.roundRect(x, y, (w * g.power) / 100, 18, 9); ctx.fill();
  }
  if (g.phase === 'fight' && g.fish) {
    const x = 390, y = H - 114, w = 500;
    panel(ctx, x - 18, y - 58, w + 36, 124, 'rgba(14,26,38,0.88)');
    const s = g.fish.species;
    text(ctx, 'LINE TENSION', x, y - 30, { size: 15, weight: 900, color: '#ffd98a' });
    text(ctx, g.surge === 'surge' ? 'IT RUNS!' : g.surge === 'windup' ? 'about to run…' : g.stamina <= 0 ? 'it is tired — reel it in!' : 'hold to reel · release to give line',
      x + w, y - 30, { size: 15, align: 'right', color: g.surge === 'calm' ? '#cfdde6' : '#ffb0a0' });
    // Zones: slack | sweet | strain | snap
    const zones = [[0, 9, '#5d7f9e'], [9, 34, '#8aa86b'], [34, 78, '#57b06b'], [78, 90, '#e8a04c'], [90, 100, '#e84a3d']];
    for (const [a, b, color] of zones) {
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.85;
      ctx.fillRect(x + (w * a) / 100, y, (w * (b - a)) / 100, 18);
    }
    ctx.globalAlpha = 1;
    text(ctx, 'slack', x + 4, y + 36, { size: 12.5, color: '#9fc0d4', weight: 600 });
    text(ctx, 'sweet zone', x + w * 0.56, y + 36, { size: 12.5, align: 'center', color: '#a8dcb0', weight: 700 });
    text(ctx, 'SNAP', x + w - 4, y + 36, { size: 12.5, align: 'right', color: '#ffb0a0', weight: 800 });
    const nx = x + (w * g.tension) / 100;
    ctx.fillStyle = '#fff';
    ctx.strokeStyle = '#20303e'; ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(nx, y - 7); ctx.lineTo(nx - 8, y - 19); ctx.lineTo(nx + 8, y - 19);
    ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillRect(nx - 1.8, y, 3.6, 18);
    // Distance + stamina, the other half of the fight.
    text(ctx, `distance ${Math.round(g.distance)}m`, x, y + 58, { size: 14.5, weight: 700 });
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(x + 128, y + 46, 150, 10, 5); ctx.fill();
    ctx.fillStyle = '#5db8e8';
    ctx.beginPath(); ctx.roundRect(x + 128, y + 46, 150 * clamp(g.distance / 100, 0, 1), 10, 5); ctx.fill();
    text(ctx, 'fish stamina', x + 300, y + 58, { size: 14.5, weight: 700 });
    ctx.fillStyle = 'rgba(255,255,255,0.16)';
    ctx.beginPath(); ctx.roundRect(x + 398, y + 46, 102, 10, 5); ctx.fill();
    ctx.fillStyle = g.stamina <= 0 ? '#7fc97f' : '#e88ca0';
    ctx.beginPath(); ctx.roundRect(x + 398, y + 46, 102 * clamp(g.stamina, 0, 1), 10, 5); ctx.fill();
    void s;
  }
}

const HINTS = {
  title: 'SPACE / click — begin the day',
  aim: 'Hold SPACE (or mouse) to charge · 1-3 spots · B shop · L log · M mute',
  charge: 'Release to cast — farther reaches deeper water',
  wait: 'Wait for the plunge… nibbles are only a taste',
  bite: 'NOW! Press SPACE to set the hook!',
  fight: 'Hold to reel in the sweet zone · release when it runs',
  catch: 'SPACE — back to the water',
  lost: 'SPACE — cast again',
  shop: 'Click a row to buy · B / Esc to close',
  log: 'L / Esc to close',
  settle: 'SPACE — sleep, and fish tomorrow',
};

export function drawMessageAndHint(ctx, g) {
  if (g.messageT > 0 && g.message) {
    ctx.font = '800 22px system-ui, sans-serif';
    const w = ctx.measureText(g.message).width + 44;
    panel(ctx, (W - w) / 2, 104, w, 44, 'rgba(14,26,38,0.85)');
    text(ctx, g.message, W / 2, 133, { size: 22, weight: 800, align: 'center', color: '#ffeec4' });
  }
  const hint = HINTS[g.phase];
  if (hint) {
    ctx.font = '600 16px system-ui, sans-serif';
    const w = ctx.measureText(hint).width + 36;
    panel(ctx, (W - w) / 2, H - 40, w, 32, 'rgba(10,20,30,0.72)');
    text(ctx, hint, W / 2, H - 18, { size: 16, weight: 600, align: 'center', color: '#d8e6ee' });
  }
  if (g.paused) {
    ctx.fillStyle = 'rgba(8,14,22,0.55)';
    ctx.fillRect(0, 0, W, H);
    text(ctx, 'Paused — P to resume', W / 2, H / 2, { size: 40, weight: 900, align: 'center' });
  }
}

export function drawTitle(ctx, g) {
  if (g.phase !== 'title') return;
  const bob = Math.sin(g.t * 1.8) * 5;
  ctx.save();
  ctx.textAlign = 'center';
  ctx.font = '900 104px Georgia, serif';
  ctx.fillStyle = 'rgba(20,30,44,0.55)';
  ctx.fillText('Lantern Tide', W / 2 + 4, 196 + bob + 4);
  const grad = ctx.createLinearGradient(0, 110, 0, 210);
  grad.addColorStop(0, '#fff3d0'); grad.addColorStop(1, '#f2a56b');
  ctx.fillStyle = grad;
  ctx.fillText('Lantern Tide', W / 2, 196 + bob);
  ctx.font = 'italic 600 25px Georgia, serif';
  ctx.fillStyle = '#f7ecd4';
  ctx.fillText('one lake, one day, twelve kinds of trouble', W / 2, 240 + bob);
  ctx.restore();
  panel(ctx, 340, 452, 600, 150, 'rgba(14,26,38,0.86)');
  const lines = [
    '🎣  Hold SPACE to charge, release to cast far or near.',
    '❗  Strike only when the bobber plunges — nibbles lie.',
    '🪢  Reel in the sweet zone; give line when it runs.',
    '🏮  Fill the quota by dusk. The Leviathan feeds at dusk.',
  ];
  lines.forEach((line, i) => text(ctx, line, 380, 492 + i * 32, { size: 19, weight: 600 }));
}

export function drawCatchCard(ctx, g) {
  if (g.phase !== 'catch' || !g.lastCatch) return;
  const c = g.lastCatch;
  const s = speciesById(c.id);
  const x = 690, y = 120, w = 520, h = 400;
  panel(ctx, x, y, w, h, 'rgba(16,30,44,0.94)');
  ctx.strokeStyle = RARITY_COLORS[s.rarity];
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.roundRect(x, y, w, h, 16); ctx.stroke();
  text(ctx, c.grade.toUpperCase(), x + 30, y + 46, { size: 16, weight: 900, color: '#ffd98a' });
  text(ctx, s.name, x + 30, y + 92, { size: 40, weight: 900 });
  text(ctx, `${'★'.repeat(s.rarity)}${'☆'.repeat(5 - s.rarity)}  ${RARITY_NAMES[s.rarity]}`, x + 30, y + 124,
    { size: 19, weight: 800, color: RARITY_COLORS[s.rarity] });
  // The fish, presented.
  const glow = ctx.createRadialGradient(x + w / 2, y + 216, 10, x + w / 2, y + 216, 190);
  glow.addColorStop(0, 'rgba(255,220,150,0.28)');
  glow.addColorStop(1, 'rgba(255,220,150,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(x + 20, y + 130, w - 40, 180);
  drawFish(ctx, s, x + w / 2, y + 216, 330, Math.sin(g.t * 2.4) * 0.05, 1, { wiggle: g.t * 7 });
  text(ctx, `${c.kg.toFixed(2)} kg`, x + 30, y + 330, { size: 27, weight: 900 });
  text(ctx, `sold for ${c.value} coins`, x + w - 30, y + 330, { size: 24, weight: 900, align: 'right', color: '#ffd94c' });
  text(ctx, s.blurb, x + 30, y + 364, { size: 16.5, weight: 500, color: '#c8d8e2' });
  if (c.isNew || c.isRecord) {
    ctx.save();
    ctx.translate(x + w - 84, y + 60);
    ctx.rotate(0.18);
    ctx.strokeStyle = '#e86a5e'; ctx.lineWidth = 3.4;
    ctx.beginPath(); ctx.roundRect(-72, -24, 144, 48, 8); ctx.stroke();
    text(ctx, c.isNew ? 'NEW SPECIES' : 'NEW RECORD', 0, 8, { size: 19, weight: 900, align: 'center', color: '#ff9a8a' });
    ctx.restore();
  }
}

export function drawLostCard(ctx, g) {
  if (g.phase !== 'lost') return;
  panel(ctx, 700, 150, 480, 190, 'rgba(30,22,30,0.92)');
  text(ctx, 'It got away…', 740, 212, { size: 38, weight: 900, color: '#ffb0a0' });
  text(ctx, g.lostReason, 740, 256, { size: 20, weight: 600 });
  const s = g.fish ? g.fish.species : null;
  if (s) {
    drawFish(ctx, s, 940, 294, 210, 0.12, -1, { silhouette: true, alpha: 0.65, wiggle: g.t * 5 });
    text(ctx, `It was a ${s.name}.`, 740, 316, { size: 17, color: '#c8d8e2', weight: 600 });
  }
}

function drawCodex(ctx, g, x, y, cols, cellW, cellH) {
  SPECIES.forEach((s, i) => {
    const cx = x + (i % cols) * cellW;
    const cy = y + Math.floor(i / cols) * cellH;
    const known = g.codex[s.id];
    ctx.fillStyle = known ? 'rgba(255,240,210,0.08)' : 'rgba(0,0,0,0.25)';
    ctx.beginPath(); ctx.roundRect(cx, cy, cellW - 10, cellH - 10, 12); ctx.fill();
    drawFish(ctx, s, cx + (cellW - 10) / 2, cy + cellH * 0.36, cellW * 0.72, 0, 1,
      known ? { wiggle: g.t * 4 + i } : { silhouette: true, alpha: 0.75 });
    text(ctx, known ? s.name : '???', cx + (cellW - 10) / 2, cy + cellH - 34,
      { size: 14.5, weight: 800, align: 'center', color: known ? '#f5ecd8' : '#7d94a4' });
    text(ctx, known ? `×${known.count} · best ${known.best.toFixed(1)}kg` : RARITY_NAMES[s.rarity],
      cx + (cellW - 10) / 2, cy + cellH - 15,
      { size: 12.5, weight: 600, align: 'center', color: RARITY_COLORS[s.rarity] });
  });
}

export function drawShop(ctx, g) {
  if (g.phase !== 'shop') return;
  ctx.fillStyle = 'rgba(8,16,26,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 84, 92, 1112, 544, 'rgba(16,30,44,0.95)');
  text(ctx, '🏮 Tackle Shop', 120, 152, { size: 36, weight: 900 });
  text(ctx, `🪙 ${g.coins} coins`, 1160, 152, { size: 26, weight: 900, align: 'right', color: '#ffd94c' });
  GEAR.forEach((item, i) => {
    const r = shopButtonRect(i);
    const level = g.gear[item.id];
    const maxed = level >= item.prices.length;
    const price = maxed ? null : item.prices[level];
    const afford = !maxed && g.coins >= price;
    ctx.fillStyle = afford ? 'rgba(120,72,30,0.5)' : 'rgba(255,255,255,0.05)';
    ctx.strokeStyle = afford ? 'rgba(255,200,110,0.65)' : 'rgba(255,255,255,0.14)';
    ctx.lineWidth = 2;
    ctx.beginPath(); ctx.roundRect(r.x, r.y, r.w, r.h, 14); ctx.fill(); ctx.stroke();
    text(ctx, `${item.icon} ${item.tiers[level]}`, r.x + 24, r.y + 40, { size: 24, weight: 900 });
    text(ctx, item.note, r.x + 24, r.y + 70, { size: 16, weight: 500, color: '#c8d8e2' });
    const pips = '●'.repeat(level) + '○'.repeat(3 - level);
    text(ctx, pips, r.x + 24, r.y + 94, { size: 16, color: '#ffd98a' });
    text(ctx, maxed ? 'BEST IN LAKE' : `→ ${item.tiers[level + 1]} · ${price} 🪙`,
      r.x + r.w - 24, r.y + 40, { size: 18, weight: 900, align: 'right', color: maxed ? '#7fc97f' : afford ? '#ffd94c' : '#8aa0ae' });
  });
  drawPanelClose(ctx);
  text(ctx, 'Species log', 660, 152, { size: 24, weight: 900, color: '#ffd98a' });
  const found = Object.keys(g.codex).length;
  text(ctx, `${found} / ${SPECIES.length} discovered`, 1160, 186, { size: 15, align: 'right', color: '#b8ccd6', weight: 600 });
  drawCodex(ctx, g, 648, 198, 3, 172, 106);
}

export function drawLog(ctx, g) {
  if (g.phase !== 'log') return;
  ctx.fillStyle = 'rgba(8,16,26,0.45)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 84, 84, 1112, 544, 'rgba(16,30,44,0.95)');
  drawPanelClose(ctx);
  text(ctx, '📖 The Lake Log', 120, 142, { size: 36, weight: 900 });
  const found = Object.keys(g.codex).length;
  text(ctx, `${found} / ${SPECIES.length} species · ${g.totalCatches} fish all-time · heaviest ${g.bestKg.toFixed(1)}kg`,
    1160, 142, { size: 18, align: 'right', weight: 700, color: '#ffd98a' });
  drawCodex(ctx, g, 116, 176, 4, 272, 138);
  text(ctx, 'Rare fish keep their own hours: eels and the Leviathan feed at dusk, koi at golden hour.',
    W / 2, 604, { size: 16.5, align: 'center', weight: 600, color: '#b8ccd6' });
}

export function drawSettle(ctx, g) {
  if (g.phase !== 'settle') return;
  ctx.fillStyle = 'rgba(10,12,30,0.4)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, 290, 84, 700, 540, 'rgba(18,26,48,0.95)');
  text(ctx, `🌙 Day ${g.day} — the lanterns come on`, W / 2, 148, { size: 34, weight: 900, align: 'center' });
  const rows = [...g.catches].sort((a, b) => b.value - a.value).slice(0, 8);
  if (!rows.length) text(ctx, 'An empty creel. The lake keeps its secrets.', W / 2, 220, { size: 20, align: 'center', weight: 600 });
  rows.forEach((c, i) => {
    const s = speciesById(c.id);
    const y = 196 + i * 36;
    drawFish(ctx, s, 392, y - 8, 74, 0, 1, { wiggle: g.t * 4 + i });
    text(ctx, s.name, 448, y, { size: 19, weight: 700 });
    text(ctx, `${c.kg.toFixed(2)} kg`, 730, y, { size: 17, weight: 600, color: '#b8ccd6' });
    text(ctx, `${c.value} 🪙`, 920, y, { size: 19, weight: 900, align: 'right', color: '#ffd94c' });
  });
  if (g.catches.length > 8) {
    text(ctx, `…and ${g.catches.length - 8} more in the creel`, W / 2, 196 + 8 * 36, { size: 16, align: 'center', color: '#b8ccd6', weight: 600 });
  }
  const ly = 196 + Math.min(8, Math.max(1, rows.length)) * 36 + 26;
  ctx.strokeStyle = 'rgba(255,214,150,0.4)';
  ctx.beginPath(); ctx.moveTo(350, ly - 24); ctx.lineTo(930, ly - 24); ctx.stroke();
  text(ctx, `Day's worth: ${g.dayCoins} coins`, 350, ly + 14, { size: 25, weight: 900 });
  text(ctx, `quota ${g.quota} ${g.dayCoins >= g.quota ? '✓ met' : '✗ missed'}`, 930, ly + 14,
    { size: 20, weight: 800, align: 'right', color: g.dayCoins >= g.quota ? '#7fc97f' : '#ff9a8a' });
  text(ctx, dayGrade(g), W / 2, ly + 62, { size: 30, weight: 900, align: 'center', color: '#ffd98a' });
}
