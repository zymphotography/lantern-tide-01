// Lantern Tide — the lake's cast of characters.
// Every species has a home spot, a preferred casting zone, hours when it
// feeds, a body to draw, and a temper once it is on the line.

export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    note: 'Warm, weedy, forgiving. Small fish, fast bites.',
    water: ['#2e7f86', '#14555e'], biteRate: 1.25, rareBias: 0.7,
  },
  {
    id: 'dock', name: 'Lantern Dock', key: '2',
    note: 'Lantern light draws a mixed crowd after noon.',
    water: ['#2b6f8e', '#123f5c'], biteRate: 1.0, rareBias: 1.0,
  },
  {
    id: 'deep', name: 'Deep Channel', key: '3',
    note: 'Cold and slow. The big old ones live here.',
    water: ['#27557f', '#0d2c4a'], biteRate: 0.72, rareBias: 1.3,
  },
];

// zones: 0 = near cast, 1 = mid cast, 2 = far cast
// hours: feeding appetite at dawn / day / golden / dusk (0..1)
export const SPECIES = [
  { id: 'minnow', name: 'Ember Minnow', rarity: 1, spots: ['reeds', 'dock', 'deep'], zones: [0, 1],
    hours: [0.9, 1, 0.8, 0.4], kg: [0.05, 0.3], value: 6, strength: 0.35, temper: 'gentle',
    body: '#e8a04c', belly: '#f7dcb0', fin: '#c46a2d', pattern: 'stripe',
    blurb: 'A spark with fins. The shallows are full of them.' },
  { id: 'perch', name: 'Bandit Perch', rarity: 1, spots: ['reeds', 'dock', 'deep'], zones: [0, 1, 2],
    hours: [0.8, 1, 0.9, 0.5], kg: [0.2, 0.9], value: 12, strength: 0.55, temper: 'steady',
    body: '#7fa653', belly: '#e6e3b8', fin: '#d97b36', pattern: 'band',
    blurb: 'Wears a mask and steals bait like it means it.' },
  { id: 'sunfish', name: 'Copper Sunfish', rarity: 1, spots: ['reeds'], zones: [0, 1],
    hours: [0.6, 1, 0.7, 0.2], kg: [0.15, 0.6], value: 10, strength: 0.45, temper: 'gentle',
    body: '#d98a4b', belly: '#f2c184', fin: '#8a5a8e', pattern: 'spot',
    blurb: 'A coin that learned to swim, warm from the sun.' },
  { id: 'trout', name: 'Prism Trout', rarity: 2, spots: ['dock', 'deep'], zones: [1, 2],
    hours: [1, 0.7, 1, 0.6], kg: [0.5, 2.2], value: 30, strength: 0.85, temper: 'runner',
    body: '#5d8fa8', belly: '#e8d8c8', fin: '#c65b7c', pattern: 'spot',
    blurb: 'Rainbow freckles, river manners, lake address.' },
  { id: 'bass', name: 'Mossback Bass', rarity: 2, spots: ['reeds', 'dock'], zones: [1, 2],
    hours: [0.9, 0.8, 1, 0.7], kg: [0.8, 3.4], value: 34, strength: 1.0, temper: 'lunger',
    body: '#5c7a4a', belly: '#d8dcb4', fin: '#42592f', pattern: 'stripe',
    blurb: 'Hits the lure like it owes him money.' },
  { id: 'catfish', name: 'Whisker Catfish', rarity: 2, spots: ['dock', 'deep'], zones: [1, 2],
    hours: [0.4, 0.5, 0.9, 1], kg: [1.2, 5.5], value: 40, strength: 1.05, temper: 'steady',
    body: '#6b6f7e', belly: '#c9c4b4', fin: '#4a4e5c', pattern: 'plain',
    blurb: 'All whiskers and patience. Mostly whiskers.' },
  { id: 'pike', name: 'Glass Pike', rarity: 3, spots: ['deep', 'reeds'], zones: [2],
    hours: [1, 0.6, 0.8, 0.5], kg: [1.5, 6.0], value: 68, strength: 1.25, temper: 'runner',
    body: '#8fb8a4', belly: '#eef0d8', fin: '#5d8a72', pattern: 'spot',
    blurb: 'Long, pale, and faster than your reflexes.' },
  { id: 'eel', name: 'Lantern Eel', rarity: 3, spots: ['dock', 'deep'], zones: [1, 2],
    hours: [0.2, 0.3, 0.8, 1], kg: [0.6, 2.8], value: 74, strength: 1.15, temper: 'lunger',
    body: '#3d4a6b', belly: '#a8b8d8', fin: '#f2b04c', pattern: 'stripe',
    blurb: 'Its tail glows amber. The dock lanterns envy it.' },
  { id: 'koi', name: 'Moonfin Koi', rarity: 4, spots: ['dock'], zones: [1, 2],
    hours: [0.5, 0.4, 1, 0.9], kg: [2.0, 7.5], value: 150, strength: 1.35, temper: 'runner',
    body: '#e8e2d4', belly: '#ffffff', fin: '#d95f4b', pattern: 'band',
    blurb: 'White as a full moon, patched with vermilion.' },
  { id: 'sturgeon', name: 'Old Bell Sturgeon', rarity: 4, spots: ['deep'], zones: [2],
    hours: [0.7, 0.5, 0.7, 0.8], kg: [6, 18], value: 190, strength: 1.55, temper: 'steady',
    body: '#7a7f72', belly: '#d4d2c0', fin: '#565a4e', pattern: 'band',
    blurb: 'Older than the dock. Rings like a bell when it rolls.' },
  { id: 'axolotl', name: 'Petal Axolotl', rarity: 4, spots: ['reeds'], zones: [0, 1],
    hours: [0.8, 0.5, 0.9, 0.6], kg: [0.1, 0.5], value: 165, strength: 0.7, temper: 'gentle',
    body: '#f2c4c4', belly: '#fbe8e4', fin: '#e88ca0', pattern: 'plain',
    blurb: 'Not a fish, technically. Nobody tells it that.' },
  { id: 'leviathan', name: 'The Dusk Leviathan', rarity: 5, spots: ['deep'], zones: [2],
    hours: [0.1, 0.1, 0.6, 1], kg: [14, 32], value: 420, strength: 1.9, temper: 'lunger',
    body: '#2e3a5c', belly: '#8fa3c8', fin: '#f2b04c', pattern: 'spot',
    blurb: 'One per lake. This lake. At dusk. Maybe.' },
];

export const speciesById = (id) => SPECIES.find((s) => s.id === id);

export const RARITY_NAMES = ['', 'Common', 'Uncommon', 'Rare', 'Epic', 'Legendary'];
export const RARITY_COLORS = ['', '#b8c4c8', '#7fc97f', '#5db8e8', '#c88ae8', '#f2b04c'];

// Three gear tracks, three upgrades each. Prices in coins.
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣', tiers: ['Bamboo Rod', 'Cedar Rod', 'Glass Rod', 'Lantern Rod'],
    prices: [90, 220, 480], note: 'Reels faster, tires fish sooner.' },
  { id: 'line', name: 'Line', icon: '🧵', tiers: ['Twine Line', 'Silk Line', 'Braided Line', 'Moonthread'],
    prices: [80, 200, 440], note: 'Forgives a longer stay in the red.' },
  { id: 'lure', name: 'Lure', icon: '🪝', tiers: ['Bread Crust', 'Copper Spoon', 'Prism Fly', 'Ember Lure'],
    prices: [100, 240, 520], note: 'Bites come sooner; rarer fish notice.' },
];

// The shape of a day: 06:00 to 20:00, in four feeding hours.
export function dayPart(clockMin) {
  if (clockMin < 540) return 0;   // dawn 06:00-09:00
  if (clockMin < 960) return 1;   // day  09:00-16:00
  if (clockMin < 1140) return 2;  // golden 16:00-19:00
  return 3;                        // dusk 19:00-20:00
}
export const DAY_PART_NAMES = ['Dawn', 'Daylight', 'Golden hour', 'Dusk'];

export function clockText(clockMin) {
  const h = Math.floor(clockMin / 60);
  const m = Math.floor(clockMin % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}
