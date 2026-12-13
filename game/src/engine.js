// Lantern Tide — the rules of the lake, with no drawing in sight.
// main.js feeds it input and time; scene.js and panels.js read its state.

import { SPOTS, SPECIES, GEAR, dayPart, speciesById } from './species.js';

export const W = 1280;
export const H = 720;
export const SURFACE_Y = 332;
export const DOCK_X = 252;
export const DAY_START = 360;   // 06:00
export const DAY_END = 1200;    // 20:00

// A tiny seeded generator so ?seed= replays the same lake.
export function makeRng(seed) {
  let a = (seed >>> 0) || 1;
  return function rng() {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function createGame(seed = 7) {
  const g = {
    seed, rng: makeRng(seed), t: 0,
    phase: 'title',           // title aim charge flight wait bite fight catch lost shop log settle
    day: 1, clock: DAY_START, coins: 40, dayCoins: 0, quota: 380,
    spot: 1, wind: 0, message: '', messageT: 0,
    catches: [],              // today's creel: {id, kg, value, grade}
    totalCatches: 0, bestKg: 0,
    codex: {},                // id -> {count, best}
    gear: { rod: 0, line: 0, lure: 0 },
    power: 0, powerDir: 1,
    bobber: { x: DOCK_X + 60, y: SURFACE_Y - 120, vx: 0, vy: 0 },
    landX: 0, zone: 1,
    waitT: 0, biteAt: 0, nibbles: [], nibbleIdx: 0, biteT: 0,
    fish: null,               // the hooked fish, once hooked
    tension: 0, distance: 0, stamina: 1,
    bobberDip: 0, flightT: 0, pendingSpecies: null,
    surge: 'calm', surgeT: 0, redT: 0, slackT: 0, fightT: 0, reelClickT: 0,
    lastCatch: null, lostReason: '', grade: '',
    events: [], ripples: [], splashes: [], floaters: [],
    ambient: [],              // decorative fish shadows
    paused: false, panelReturn: 'aim',
  };
  for (let i = 0; i < 7; i++) {
    g.ambient.push({
      x: 380 + g.rng() * 840, y: 420 + g.rng() * 240,
      dir: g.rng() < 0.5 ? -1 : 1, speed: 12 + g.rng() * 26,
      size: 0.5 + g.rng() * 0.9, phase: g.rng() * 6.28,
    });
  }
  g.wind = Math.round((g.rng() * 2 - 1) * 2);
  return g;
}

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
const lerp = (a, b, k) => a + (b - a) * k;

export function spotOf(g) { return SPOTS[g.spot]; }

function say(g, text, secs = 3.2) { g.message = text; g.messageT = secs; }
function emit(g, name) { g.events.push(name); }

export function addRipple(g, x, big = false) {
  g.ripples.push({ x, y: SURFACE_Y + 4, r: big ? 10 : 5, a: 0.75, big });
}
export function addSplash(g, x, y, n = 16, power = 1) {
  for (let i = 0; i < n; i++) {
    g.splashes.push({
      x, y, vx: (g.rng() * 2 - 1) * 130 * power,
      vy: -(90 + g.rng() * 210) * power, life: 0.55 + g.rng() * 0.4,
    });
  }
}
function addFloater(g, x, y, text, color = '#ffe9a8') {
  g.floaters.push({ x, y, text, color, life: 1.6 });
}

// Which fish notices the lure: spot, zone, hour and rarity all vote.
export function pickSpecies(g) {
  const spot = spotOf(g);
  const part = dayPart(g.clock);
  const lureBonus = 1 + g.gear.lure * 0.35;
  let total = 0;
  const weights = SPECIES.map((s) => {
    if (!s.spots.includes(spot.id)) return 0;
    if (!s.zones.includes(g.zone)) return 0;
    const appetite = s.hours[part];
    if (appetite <= 0.05) return 0;
    const rarityWeight = [0, 100, 46, 17, 5.5, 1.1][s.rarity];
    const w = rarityWeight * appetite
      * Math.pow(spot.rareBias, s.rarity - 1)
      * (s.rarity >= 3 ? lureBonus : 1);
    total += w;
    return w;
  });
  let roll = g.rng() * total;
  for (let i = 0; i < SPECIES.length; i++) {
    roll -= weights[i];
    if (roll <= 0 && weights[i] > 0) return SPECIES[i];
  }
  return SPECIES[0];
}

function rollFish(g, species) {
  const [lo, hi] = species.kg;
  const kg = lo + Math.pow(g.rng(), 1.6) * (hi - lo);
  return { species, kg, x: g.bobber.x, y: SURFACE_Y + 90, angle: 0, wiggle: g.rng() * 6.28 };
}

function advanceClock(g, minutes) {
  g.clock = Math.min(DAY_END, g.clock + minutes);
}

function dayIsOver(g) { return g.clock >= DAY_END; }

// ---- input actions -------------------------------------------------------

export function pressDown(g) {
  if (g.paused) return;
  if (g.phase === 'title') { g.phase = 'aim'; say(g, 'Hold SPACE to charge your cast. Release to throw.'); emit(g, 'ui'); return; }
  if (g.phase === 'aim') {
    g.phase = 'charge'; g.power = 0; g.powerDir = 1;
    return;
  }
  if (g.phase === 'wait') {
    // Striking at a nibble: the fish was only tasting.
    emit(g, 'splash'); addSplash(g, g.bobber.x, SURFACE_Y, 10, 0.7); addRipple(g, g.bobber.x, true);
    say(g, 'Too soon — that was only a nibble. It spooked.');
    advanceClock(g, 12);
    backToAim(g);
    return;
  }
  if (g.phase === 'bite') { hookFish(g); return; }
  if (g.phase === 'catch' || g.phase === 'lost') { confirmCard(g); return; }
  if (g.phase === 'settle') { nextDay(g); return; }
}

export function pressUp(g) {
  if (g.paused) return;
  if (g.phase === 'charge') releaseCast(g);
}

export function chooseSpot(g, idx) {
  if (g.paused || !['aim', 'title'].includes(g.phase)) return;
  if (idx === g.spot) return;
  g.spot = clamp(idx, 0, SPOTS.length - 1);
  emit(g, 'ui');
  say(g, `${spotOf(g).name} — ${spotOf(g).note}`);
}

export function openPanel(g, which) {
  if (g.paused || !['aim', 'title'].includes(g.phase)) return;
  g.panelReturn = g.phase;
  g.phase = which;
  emit(g, 'ui');
}
export function closePanel(g) {
  if (g.phase === 'shop' || g.phase === 'log') { g.phase = g.panelReturn; emit(g, 'ui'); }
}

export function buyGear(g, gearId) {
  if (g.paused) return;
  const item = GEAR.find((x) => x.id === gearId);
  const level = g.gear[gearId];
  if (level >= item.prices.length) { emit(g, 'deny'); return; }
  const price = item.prices[level];
  if (g.coins < price) { emit(g, 'deny'); say(g, `Not enough coins for the ${item.tiers[level + 1]}.`); return; }
  g.coins -= price;
  g.gear[gearId] = level + 1;
  emit(g, 'buy');
  say(g, `Bought the ${item.tiers[level + 1]}. ${item.note}`);
}

function backToAim(g) {
  g.phase = 'aim';
  g.fish = null; g.tension = 0; g.redT = 0; g.slackT = 0;
  g.bobber.x = DOCK_X + 60; g.bobber.y = SURFACE_Y - 120;
  if (dayIsOver(g)) settleDay(g);
}

function releaseCast(g) {
  const reach = 190 + (g.power / 100) * 640 + g.wind * 22;
  g.landX = clamp(DOCK_X + reach, 430, 1210);
  g.zone = g.landX < 700 ? 0 : g.landX < 960 ? 1 : 2;
  g.bobber.x = DOCK_X + 66;
  g.bobber.y = SURFACE_Y - 168;
  const flight = 0.85;
  g.bobber.vx = (g.landX - g.bobber.x) / flight;
  // Solve vy so the arc lands exactly on landX when the flight ends:
  // dy = vy*t + 0.5*gravity*t^2, with dy = 168px down to the surface.
  g.bobber.vy = (168 - 0.5 * 1010 * flight * flight) / flight;
  g.phase = 'flight';
  g.flightT = 0;
  emit(g, 'cast');
}

function landBobber(g) {
  g.bobber.x = g.landX;
  g.bobber.y = SURFACE_Y;
  addRipple(g, g.landX, true);
  addSplash(g, g.landX, SURFACE_Y, 8, 0.55);
  emit(g, 'plip');
  const spot = spotOf(g);
  const part = dayPart(g.clock);
  const appetite = [1.15, 0.85, 1.25, 1.1][part];
  const base = 2.4 + g.rng() * 3.6;
  g.biteAt = base / (spot.biteRate * appetite * (1 + g.gear.lure * 0.22));
  g.waitT = 0;
  g.nibbles = [0.38 + g.rng() * 0.15, 0.68 + g.rng() * 0.14, 0.88 + g.rng() * 0.07]
    .map((f) => f * g.biteAt);
  g.nibbleIdx = 0;
  g.phase = 'wait';
  const zoneName = ['the shallows', 'mid-water', 'the far water'][g.zone];
  say(g, `Cast into ${zoneName}. Watch the bobber…`, 2.4);
}

function startBite(g) {
  g.phase = 'bite';
  g.biteT = 0;
  g.pendingSpecies = pickSpecies(g);
  addRipple(g, g.bobber.x, true);
  addSplash(g, g.bobber.x, SURFACE_Y, 12, 0.8);
  emit(g, 'bite');
}

export function biteWindow(g) {
  const rare = g.pendingSpecies ? g.pendingSpecies.rarity : 1;
  return 0.95 - rare * 0.07; // legendaries give you less time
}

function hookFish(g) {
  const species = g.pendingSpecies || pickSpecies(g);
  const reaction = g.biteT;
  g.grade = reaction < 0.26 ? 'Perfect hook!' : reaction < 0.55 ? 'Good hook' : 'Late hook';
  g.fish = rollFish(g, species);
  g.fish.grade = g.grade;
  g.distance = 46 + g.zone * 17;
  g.stamina = species.rarity >= 4 ? 1.15 : 1;
  if (g.grade === 'Perfect hook!') g.stamina *= 0.72;
  if (g.grade === 'Late hook') g.stamina *= 1.18;
  g.tension = 42;
  g.surge = 'calm';
  g.surgeT = 1.1 + g.rng() * 1.2;
  g.redT = 0; g.slackT = 0; g.fightT = 0;
  g.phase = 'fight';
  emit(g, 'hook'); emit(g, 'splash');
  addSplash(g, g.bobber.x, SURFACE_Y, 22, 1.1);
  say(g, `${g.grade} Something ${species.rarity >= 3 ? 'heavy' : 'lively'} is on!`, 2.6);
}

function loseFish(g, reason) {
  g.lostReason = reason;
  g.phase = 'lost';
  emit(g, reason.includes('snapped') ? 'snap' : 'slip');
  addSplash(g, g.fish ? g.fish.x : g.bobber.x, SURFACE_Y, 18, 0.9);
  advanceClock(g, 26);
}

function landFish(g) {
  const f = g.fish;
  const s = f.species;
  const sizeK = (f.kg - s.kg[0]) / Math.max(0.01, s.kg[1] - s.kg[0]);
  let value = Math.round(s.value * (0.65 + sizeK * 1.15));
  if (f.grade === 'Perfect hook!') value = Math.round(value * 1.25);
  const isNew = !g.codex[s.id];
  const prevBest = isNew ? 0 : g.codex[s.id].best;
  g.codex[s.id] = { count: (isNew ? 0 : g.codex[s.id].count) + 1, best: Math.max(prevBest, f.kg) };
  const record = { id: s.id, kg: f.kg, value, grade: f.grade, isNew, isRecord: f.kg > prevBest && !isNew };
  g.catches.push(record);
  g.totalCatches++;
  g.bestKg = Math.max(g.bestKg, f.kg);
  g.coins += value;
  g.dayCoins += value;
  g.lastCatch = record;
  g.phase = 'catch';
  emit(g, s.rarity >= 4 ? 'rare' : 'catch');
  emit(g, 'coin');
  addSplash(g, DOCK_X + 90, SURFACE_Y, 26, 1.2);
  addFloater(g, DOCK_X + 130, SURFACE_Y - 150, `+${value} coins`);
  advanceClock(g, 30 + Math.min(24, g.fightT * 1.6));
}

function confirmCard(g) {
  emit(g, 'ui');
  if (dayIsOver(g)) { settleDay(g); return; }
  g.wind = clamp(g.wind + Math.round((g.rng() * 2 - 1) * 1.6), -2, 2);
  backToAim(g);
  say(g, 'Cast again — or press B for the tackle shop, L for the log.', 3);
}

function settleDay(g) {
  g.phase = 'settle';
  g.fish = null;
  emit(g, 'dusk');
}

export function dayGrade(g) {
  const ratio = g.dayCoins / g.quota;
  if (ratio >= 1.8) return 'S — Lantern Legend';
  if (ratio >= 1.25) return 'A — Fine Angler';
  if (ratio >= 1) return 'B — Quota Met';
  if (ratio >= 0.6) return 'C — A Decent Day';
  return 'D — The Fish Won';
}

function nextDay(g) {
  g.day++;
  g.clock = DAY_START;
  g.dayCoins = 0;
  g.catches = [];
  g.quota = Math.round(380 * Math.pow(1.32, g.day - 1));
  g.wind = Math.round((g.rng() * 2 - 1) * 2);
  g.phase = 'aim';
  emit(g, 'ui');
  say(g, `Day ${g.day}. The lake owes you ${g.quota} coins by dusk.`);
}

// ---- per-frame update ----------------------------------------------------

export function update(g, dt, held) {
  if (g.paused) return;
  g.t += dt;
  if (g.messageT > 0) g.messageT -= dt;

  for (const a of g.ambient) {
    a.x += a.dir * a.speed * dt;
    if (a.x < 360) { a.x = 360; a.dir = 1; }
    if (a.x > 1240) { a.x = 1240; a.dir = -1; }
  }
  g.ripples = g.ripples.filter((r) => (r.r += dt * (r.big ? 46 : 30), r.a -= dt * 0.55, r.a > 0));
  g.splashes = g.splashes.filter((p) => {
    p.x += p.vx * dt; p.y += p.vy * dt; p.vy += 760 * dt; p.life -= dt;
    return p.life > 0 && p.y < SURFACE_Y + 26;
  });
  g.floaters = g.floaters.filter((f) => (f.y -= dt * 34, f.life -= dt, f.life > 0));

  switch (g.phase) {
    case 'charge': {
      g.power += g.powerDir * dt * 105;
      if (g.power >= 100) { g.power = 100; g.powerDir = -1; }
      if (g.power <= 0) { g.power = 0; g.powerDir = 1; }
      break;
    }
    case 'flight': {
      g.flightT += dt;
      g.bobber.x += g.bobber.vx * dt;
      g.bobber.y += g.bobber.vy * dt;
      g.bobber.vy += 1010 * dt;
      if (g.bobber.y >= SURFACE_Y && g.bobber.vy > 0) landBobber(g);
      break;
    }
    case 'wait': {
      g.waitT += dt;
      g.bobber.y = SURFACE_Y + Math.sin(g.t * 2.4) * 3;
      while (g.nibbleIdx < g.nibbles.length && g.waitT >= g.nibbles[g.nibbleIdx]) {
        g.nibbleIdx++;
        addRipple(g, g.bobber.x);
        emit(g, 'nibble');
        g.bobberDip = 0.22;
      }
      if (g.bobberDip > 0) { g.bobberDip -= dt; g.bobber.y += 7; }
      if (g.waitT >= g.biteAt) startBite(g);
      break;
    }
    case 'bite': {
      g.biteT += dt;
      g.bobber.y = SURFACE_Y + 16 + Math.sin(g.t * 30) * 2;
      if (g.biteT > biteWindow(g)) {
        say(g, 'It took the bait and left a story.');
        emit(g, 'slip');
        advanceClock(g, 14);
        backToAim(g);
      }
      break;
    }
    case 'fight': updateFight(g, dt, held); break;
    default: break;
  }
}

function updateFight(g, dt, held) {
  const f = g.fish;
  const s = f.species;
  g.fightT += dt;

  // The fish's temper: calm, a telegraphed wind-up, then the surge.
  g.surgeT -= dt;
  if (g.surgeT <= 0) {
    if (g.surge === 'calm') {
      g.surge = 'windup';
      g.surgeT = s.temper === 'lunger' ? 0.38 : 0.55;
    } else if (g.surge === 'windup') {
      g.surge = 'surge';
      g.surgeT = 0.75 + g.rng() * 0.65;
      emit(g, 'surge');
      addSplash(g, f.x, SURFACE_Y, 14, 0.9);
    } else {
      g.surge = 'calm';
      const base = s.temper === 'runner' ? 0.9 : s.temper === 'gentle' ? 2.1 : 1.5;
      g.surgeT = base + g.rng() * 1.1;
    }
  }
  const surging = g.surge === 'surge';
  const tired = g.stamina <= 0;

  if (held) {
    // Reeling only really bites in the sweet zone; outside it the fish
    // mostly holds its ground while the line complains.
    const grip = g.tension >= 34 && g.tension <= 78 ? 1 : g.tension < 34 ? 0.55 : 0.4;
    const reelRate = (9.2 + g.gear.rod * 2.1) * (tired ? 1.7 : grip);
    g.distance -= reelRate * dt * (surging ? 0.35 : 1);
    const strain = s.strength * (surging ? 31 : 12) * (tired ? 0.35 : 1);
    g.tension += strain * dt;
    g.reelClickT -= dt;
    if (g.reelClickT <= 0) { emit(g, 'reel'); g.reelClickT = 0.09; }
    if (g.tension > 82 && g.rng() < dt * 3) emit(g, 'creak');
  } else {
    g.tension -= 34 * dt;
    if (!tired) g.distance += s.strength * (surging ? 6 : 2.2) * dt;
    g.stamina = Math.min(1.15, g.stamina + dt * 0.012); // it catches its breath
  }
  g.tension = clamp(g.tension, 0, 100);
  g.distance = clamp(g.distance, 0, 100);

  // The sweet zone: firm line, fish working, nobody breaking.
  const inSweet = g.tension >= 34 && g.tension <= 78;
  if (held && inSweet && !tired) {
    g.stamina -= dt * (0.085 + g.gear.rod * 0.016) * (1.25 - s.strength * 0.22);
  } else if (held && !tired) {
    g.stamina -= dt * 0.038;
  }
  if (g.fightT > 40 && !tired) g.stamina -= dt * 0.03; // nobody fights forever
  if (g.tension > 90) g.redT += dt; else g.redT = Math.max(0, g.redT - dt * 1.6);
  if (g.tension < 5 && !tired) g.slackT += dt; else g.slackT = Math.max(0, g.slackT - dt * 2);

  const snapLimit = 0.85 + g.gear.line * 0.45;
  if (g.redT > snapLimit) { loseFish(g, 'The line snapped in the red!'); return; }
  if (g.slackT > 2.6) { loseFish(g, 'Too much slack — the hook slipped free.'); return; }
  if (g.distance <= 3.5) { landFish(g); return; }
  if (tired && g.distance < 16 && held) { landFish(g); return; }

  // Where the fish is, for the painters.
  const shoreX = DOCK_X + 120;
  f.x = lerp(shoreX, 1180, g.distance / 100);
  const depth = 70 + s.rarity * 26 + Math.sin(g.t * 1.7) * 22;
  f.y = SURFACE_Y + clamp(depth, 46, 300);
  f.angle = clamp((g.tension - 50) / 160, -0.5, 0.5) * (held ? -1 : 0.6);
  f.wiggle += dt * (surging ? 16 : held ? 10 : 6);
  if (g.distance < 22 && g.rng() < dt * 0.8) {
    addSplash(g, f.x, SURFACE_Y, 12, 0.9);
    emit(g, 'splash');
  }
}

export { speciesById };
