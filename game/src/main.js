// Lantern Tide — input, the frame loop, and staged scenes for screenshots.
// ?seed=7 replays a lake; ?shot=cover|bite|catch|shop stages a moment.

import {
  W, H, SURFACE_Y, createGame, update, pressDown, pressUp,
  chooseSpot, openPanel, closePanel, buyGear, addRipple, addSplash,
} from './engine.js';
import { GEAR, speciesById } from './species.js';
import {
  drawSkyAndShore, drawWater, drawAmbientFish, drawDockAndAngler,
  drawLineAndBobber, drawReeds, drawRipplesAndSplashes, drawHookedFish,
} from './scene.js';
import {
  drawHud, drawMeters, drawMessageAndHint, drawTitle, drawCatchCard,
  drawLostCard, drawShop, drawLog, drawSettle, spotTabRect, shopButtonRect,
  shopTabRect, logTabRect, panelCloseRect,
} from './panels.js';
import { ensureAudio, playEvent, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');

// Older browsers lack roundRect; the panels lean on it everywhere.
if (!CanvasRenderingContext2D.prototype.roundRect) {
  CanvasRenderingContext2D.prototype.roundRect = function roundRect(x, y, w, h, r = 0) {
    const rad = Math.min(r, w / 2, h / 2);
    this.moveTo(x + rad, y);
    this.arcTo(x + w, y, x + w, y + h, rad);
    this.arcTo(x + w, y + h, x, y + h, rad);
    this.arcTo(x, y + h, x, y, rad);
    this.arcTo(x, y, x + w, y, rad);
    this.closePath();
    return this;
  };
}
const status = document.getElementById('status');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || 7);
const g = createGame(seed);

let view = { scale: 1, ox: 0, oy: 0 };
function resize() {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  canvas.width = Math.floor(innerWidth * dpr);
  canvas.height = Math.floor(innerHeight * dpr);
  const scale = Math.min(canvas.width / W, canvas.height / H);
  view = { scale, ox: (canvas.width - W * scale) / 2, oy: (canvas.height - H * scale) / 2 };
}
addEventListener('resize', resize);
resize();

let held = false;
let lastPhase = '';

function drainEvents() {
  for (const name of g.events.splice(0)) playEvent(name);
  if (g.phase !== lastPhase) {
    lastPhase = g.phase;
    status.textContent = `Lantern Tide: ${g.phase}. Day ${g.day}, ${g.catches.length} fish caught, ${g.coins} coins.`;
  }
}

function render() {
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  ctx.fillStyle = '#101c2c';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.setTransform(view.scale, 0, 0, view.scale, view.ox, view.oy);
  drawSkyAndShore(ctx, g);
  drawWater(ctx, g);
  drawAmbientFish(ctx, g);
  drawReeds(ctx, g);
  drawHookedFish(ctx, g);
  drawDockAndAngler(ctx, g);
  drawLineAndBobber(ctx, g);
  drawRipplesAndSplashes(ctx, g);
  drawTitle(ctx, g);
  drawHud(ctx, g);
  drawMeters(ctx, g);
  drawCatchCard(ctx, g);
  drawLostCard(ctx, g);
  drawShop(ctx, g);
  drawLog(ctx, g);
  drawSettle(ctx, g);
  drawMessageAndHint(ctx, g);
}

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  update(g, dt, held);
  drainEvents();
  render();
  requestAnimationFrame(frame);
}

// ---- keyboard ------------------------------------------------------------
addEventListener('keydown', (e) => {
  if (e.repeat) return;
  const k = e.key.toLowerCase();
  if (k === ' ' || k === 'enter') {
    e.preventDefault();
    ensureAudio();
    if (!held) { held = true; pressDown(g); }
  } else if (k >= '1' && k <= '3') {
    if (g.phase === 'shop') buyGear(g, GEAR[Number(k) - 1].id);
    else chooseSpot(g, Number(k) - 1);
  }
  else if (k === 'arrowleft') chooseSpot(g, Math.max(0, g.spot - 1));
  else if (k === 'arrowright') chooseSpot(g, Math.min(2, g.spot + 1));
  else if (k === 'b') { ensureAudio(); g.phase === 'shop' ? closePanel(g) : openPanel(g, 'shop'); }
  else if (k === 'l') { ensureAudio(); g.phase === 'log' ? closePanel(g) : openPanel(g, 'log'); }
  else if (k === 'escape') closePanel(g);
  else if (k === 'm') { ensureAudio(); g.message = toggleMute() ? 'Sound off' : 'Sound on'; g.messageT = 1.6; }
  else if (k === 'p') g.paused = !g.paused;
});
addEventListener('keyup', (e) => {
  if (e.key === ' ' || e.key === 'Enter') {
    held = false;
    pressUp(g);
  }
});

// ---- mouse and touch -----------------------------------------------------
function toGame(e) {
  const rect = canvas.getBoundingClientRect();
  const px = (e.clientX - rect.left) * (canvas.width / rect.width);
  const py = (e.clientY - rect.top) * (canvas.height / rect.height);
  return { x: (px - view.ox) / view.scale, y: (py - view.oy) / view.scale };
}
const inside = (p, r) => p.x >= r.x && p.x <= r.x + r.w && p.y >= r.y && p.y <= r.y + r.h;

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const p = toGame(e);
  if (g.phase === 'shop' || g.phase === 'log') {
    if (inside(p, panelCloseRect())) { closePanel(g); return; }
    if (g.phase === 'shop') {
      let bought = false;
      GEAR.forEach((item, i) => { if (inside(p, shopButtonRect(i))) { buyGear(g, item.id); bought = true; } });
      if (!bought && (p.x < 84 || p.x > 1196 || p.y < 92 || p.y > 636)) closePanel(g);
    } else if (p.x < 84 || p.x > 1196 || p.y < 84 || p.y > 628) closePanel(g);
    return;
  }
  if (['aim', 'title'].includes(g.phase)) {
    if (inside(p, shopTabRect())) { openPanel(g, 'shop'); return; }
    if (inside(p, logTabRect())) { openPanel(g, 'log'); return; }
    for (let i = 0; i < 3; i++) {
      if (inside(p, spotTabRect(i))) { chooseSpot(g, i); return; }
    }
  }
  if (!held) { held = true; pressDown(g); }
});
function releaseHold() {
  if (held) { held = false; pressUp(g); }
}
addEventListener('pointerup', releaseHold);
addEventListener('pointercancel', releaseHold);
addEventListener('blur', releaseHold);
canvas.addEventListener('touchmove', (e) => e.preventDefault(), { passive: false });

// ---- staged moments for screenshots (real game state, honestly posed) ----
function stageCatch(id, kg, value, grade = 'Good hook') {
  const s = speciesById(id);
  g.catches.push({ id, kg, value, grade, isNew: false, isRecord: false });
  g.codex[id] = { count: (g.codex[id]?.count || 0) + 1, best: Math.max(g.codex[id]?.best || 0, kg) };
  g.totalCatches++;
  g.bestKg = Math.max(g.bestKg, kg);
  void s;
}

function stage(shot) {
  g.phase = 'aim';
  if (shot === 'cover') {
    // Golden hour, a Moonfin Koi on the line, the day's log filling up.
    g.clock = 1065; g.spot = 1; g.coins = 386; g.dayCoins = 296; g.wind = 1;
    g.gear = { rod: 1, line: 1, lure: 1 };
    stageCatch('perch', 0.7, 14); stageCatch('trout', 1.6, 44);
    stageCatch('bass', 2.4, 52); stageCatch('eel', 1.9, 96); stageCatch('sunfish', 0.4, 12);
    const koi = speciesById('koi');
    g.fish = { species: koi, kg: 5.8, x: 830, y: SURFACE_Y + 128, angle: -0.18, wiggle: 2.2, grade: 'Perfect hook!' };
    g.phase = 'fight';
    g.tension = 63; g.distance = 41; g.stamina = 0.58; g.surge = 'windup'; g.surgeT = 9;
    g.message = 'Perfect hook! Something heavy is on!';
    g.messageT = 99;
    addRipple(g, 700, true); addRipple(g, 920);
    addSplash(g, 830, SURFACE_Y, 10, 0.8);
  } else if (shot === 'bite') {
    g.clock = 425; g.spot = 0; g.coins = 128; g.dayCoins = 88;
    stageCatch('minnow', 0.2, 8); stageCatch('sunfish', 0.5, 14); stageCatch('perch', 0.8, 18);
    g.phase = 'bite';
    g.pendingSpecies = speciesById('bass');
    g.bobber.x = 880; g.bobber.y = SURFACE_Y + 14;
    g.biteT = 0.1;
    g.message = 'The bobber plunges — strike now!';
    g.messageT = 99;
    addRipple(g, 880, true); addRipple(g, 880); addSplash(g, 880, SURFACE_Y, 14, 0.9);
  } else if (shot === 'catch') {
    g.clock = 1010; g.spot = 1; g.coins = 512; g.dayCoins = 341;
    stageCatch('perch', 0.6, 12); stageCatch('catfish', 3.9, 58); stageCatch('trout', 1.4, 38);
    const eel = speciesById('eel');
    g.fish = { species: eel, kg: 2.3, x: 420, y: SURFACE_Y + 90, angle: 0, wiggle: 1, grade: 'Perfect hook!' };
    g.lastCatch = { id: 'eel', kg: 2.31, value: 118, grade: 'Perfect hook!', isNew: true, isRecord: false };
    g.catches.push(g.lastCatch);
    g.codex.eel = { count: 1, best: 2.31 };
    g.phase = 'catch';
    addSplash(g, 340, SURFACE_Y, 16, 1);
  } else if (shot === 'shop') {
    g.clock = 1145; g.spot = 2; g.coins = 640; g.dayCoins = 402;
    g.gear = { rod: 2, line: 1, lure: 2 };
    for (const [id, kg, v] of [['minnow', 0.2, 8], ['perch', 0.8, 18], ['sunfish', 0.4, 12],
      ['trout', 1.9, 52], ['bass', 2.8, 61], ['catfish', 4.6, 72], ['pike', 3.8, 104],
      ['eel', 1.7, 88], ['koi', 4.9, 168]]) stageCatch(id, kg, v);
    g.phase = 'shop';
  }
}

const shot = params.get('shot');
if (shot) stage(shot);
requestAnimationFrame(frame);

// A handle for playtests and the curious.
window.lanternTide = { game: g, pressDown, pressUp };
