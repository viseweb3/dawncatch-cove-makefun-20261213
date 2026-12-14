// The cove's fish, its three casting spots, and the gear the shop sells.
// Every species carries its own palette and pattern so a shadow under the
// surface — and the fish on the line — reads as itself, not a recolour.

export const RARITY = {
  common:    { label: 'Common',    color: '#b8c9c4', stars: 1 },
  uncommon:  { label: 'Uncommon',  color: '#7fd08a', stars: 2 },
  rare:      { label: 'Rare',      color: '#5fb6e8', stars: 3 },
  epic:      { label: 'Epic',      color: '#c792ea', stars: 4 },
  legendary: { label: 'Legendary', color: '#ffc94d', stars: 5 },
};

// spots: which water you cast into. depth drives where shadows swim,
// pool weights the species mix, and each spot has hours it fishes best.
export const SPOTS = [
  {
    id: 'reeds', name: 'Reed Shallows', key: '1',
    blurb: 'Warm, bright, busy. Small fish, fast bites.',
    depth: 0.32, biteSpeed: 1.35, ringX: 0.62,
    bestAt: 'morning',
  },
  {
    id: 'kelp', name: 'Kelp Drop', key: '2',
    blurb: 'The shelf falls away. Bigger mouths patrol it.',
    depth: 0.58, biteSpeed: 1.0, ringX: 0.74,
    bestAt: 'midday',
  },
  {
    id: 'lantern', name: 'Lantern Deep', key: '3',
    blurb: 'Cold and dark past the buoy. Patience pays here.',
    depth: 0.82, biteSpeed: 0.72, ringX: 0.86,
    bestAt: 'dusk',
  },
];

// fight: how hard it pulls (0..1). stamina: how long it can keep pulling.
// value: coins per kilogram at the dockside buyer. pattern is drawn by
// art.js: stripes, spots, bands, plain, glow or crown.
export const SPECIES = [
  { id: 'glass-minnow', name: 'Glass Minnow', rarity: 'common', spots: ['reeds'],
    kg: [0.05, 0.3], value: 14, fight: 0.12, stamina: 0.25, pattern: 'plain',
    body: '#cfe8e2', belly: '#f4fbf7', fin: '#9fc6bd', accent: '#6fae9f',
    note: 'See-through, almost. The herons love them.' },
  { id: 'ember-perch', name: 'Ember Perch', rarity: 'common', spots: ['reeds', 'kelp'],
    kg: [0.2, 0.9], value: 22, fight: 0.28, stamina: 0.4, pattern: 'stripes',
    body: '#e8873a', belly: '#ffd9a0', fin: '#c75b1e', accent: '#8a3c10',
    note: 'Orange as a coal. Fights above its weight.' },
  { id: 'reed-darter', name: 'Reed Darter', rarity: 'common', spots: ['reeds'],
    kg: [0.1, 0.5], value: 18, fight: 0.22, stamina: 0.3, pattern: 'bands',
    body: '#7fae4c', belly: '#e6f0c8', fin: '#557c2e', accent: '#38531c',
    note: 'Darts between the stems; gone before you blink.' },
  { id: 'silver-tiderunner', name: 'Silver Tiderunner', rarity: 'uncommon', spots: ['reeds', 'kelp'],
    kg: [0.6, 2.2], value: 34, fight: 0.45, stamina: 0.55, pattern: 'plain',
    body: '#b9d2de', belly: '#f2f8fa', fin: '#7fa3b5', accent: '#4e7386',
    note: 'Runs with the tide and takes line with it.' },
  { id: 'mudwhisker', name: 'Mudwhisker Catfish', rarity: 'uncommon', spots: ['kelp'],
    kg: [1.2, 4.5], value: 30, fight: 0.52, stamina: 0.8, pattern: 'spots',
    body: '#6d7a6a', belly: '#cfd4bd', fin: '#4c574a', accent: '#39443a',
    note: 'All whiskers and stubbornness. Sits on the bottom.' },
  { id: 'coral-bream', name: 'Coral Bream', rarity: 'uncommon', spots: ['kelp'],
    kg: [0.8, 3.0], value: 44, fight: 0.48, stamina: 0.6, pattern: 'bands',
    body: '#e86a7d', belly: '#ffd3d8', fin: '#c2435c', accent: '#8c2a40',
    note: 'Pink as harbour paint. The buyer pays well.' },
  { id: 'kelp-eel', name: 'Kelp Ribbon Eel', rarity: 'rare', spots: ['kelp', 'lantern'],
    kg: [0.9, 3.4], value: 58, fight: 0.58, stamina: 0.85, pattern: 'stripes',
    body: '#3f7d5a', belly: '#bfe0c4', fin: '#2a5a3f', accent: '#173d29',
    note: 'A green ribbon that ties itself in knots.' },
  { id: 'moon-koi', name: 'Moon Koi', rarity: 'rare', spots: ['reeds', 'lantern'],
    kg: [1.5, 5.0], value: 72, fight: 0.5, stamina: 0.65, pattern: 'spots',
    body: '#f2ede0', belly: '#ffffff', fin: '#d8cdb2', accent: '#c4503c',
    note: 'White with one red moon. Lucky, they say.' },
  { id: 'aurora-trout', name: 'Aurora Trout', rarity: 'rare', spots: ['kelp'],
    kg: [1.0, 3.8], value: 68, fight: 0.66, stamina: 0.7, pattern: 'spots',
    body: '#4c8fa8', belly: '#d9f0e8', fin: '#7fd0b8', accent: '#e86a9a',
    note: 'Shimmers green-pink when it turns in the light.' },
  { id: 'lantern-cod', name: 'Lantern Cod', rarity: 'epic', spots: ['lantern'],
    kg: [2.5, 8.0], value: 95, fight: 0.72, stamina: 0.9, pattern: 'glow',
    body: '#3a4a72', belly: '#9fb4d8', fin: '#27335a', accent: '#ffd76a',
    note: 'Carries its own lamp down in the dark water.' },
  { id: 'crown-bass', name: 'Crown Bass', rarity: 'epic', spots: ['kelp', 'lantern'],
    kg: [3.0, 9.5], value: 110, fight: 0.85, stamina: 0.95, pattern: 'crown',
    body: '#5a7d3c', belly: '#eef0d0', fin: '#3f5c28', accent: '#ffc94d',
    note: 'A gold crest and a temper to match.' },
  { id: 'abyss-lanternfish', name: 'Abyss Lanternfish', rarity: 'legendary', spots: ['lantern'],
    kg: [4.0, 12.0], value: 180, fight: 0.95, stamina: 1.0, pattern: 'glow',
    body: '#232c52', belly: '#7d92c9', fin: '#161d3d', accent: '#8ff2ff',
    note: 'It should not be this shallow. It is. Hold on.' },
  { id: 'gilded-arowana', name: 'Gilded Arowana', rarity: 'legendary', spots: ['reeds', 'lantern'],
    kg: [2.0, 7.0], value: 220, fight: 0.8, stamina: 0.8, pattern: 'bands',
    body: '#d9a441', belly: '#ffe9b0', fin: '#b57f22', accent: '#8a5c10',
    note: 'Solid-gold scales. One catch makes a season.' },
];

const RARITY_WEIGHT = { common: 46, uncommon: 27, rare: 15, epic: 8, legendary: 2.2 };

// Pick the fish that takes the bait. Spot, time of day, bait quality and
// landing in a feeding ring all bend the odds; dusk is when the deep
// water wakes up, dawn when the shallows do.
export function rollSpecies(rng, spot, dayPart, gear, inRing) {
  const pool = SPECIES.filter((s) => s.spots.includes(spot.id));
  let total = 0;
  const weights = pool.map((s) => {
    let w = RARITY_WEIGHT[s.rarity];
    if (spot.bestAt === dayPart && s.rarity !== 'common') w *= 1.7;
    if (dayPart === 'dusk' && (s.rarity === 'epic' || s.rarity === 'legendary')) w *= 1.8;
    if (dayPart === 'dawn' && s.rarity === 'common') w *= 1.3;
    w *= 1 + gear.bait * 0.22 * (s.rarity === 'common' ? -0.4 : 1);
    if (inRing && s.rarity !== 'common') w *= 1.6;
    if (gear.lantern > 0 && spot.id === 'lantern' && s.pattern === 'glow') w *= 1 + gear.lantern * 0.5;
    total += w;
    return w;
  });
  let roll = rng.next() * total;
  for (let i = 0; i < pool.length; i++) {
    roll -= weights[i];
    if (roll <= 0) return pool[i];
  }
  return pool[pool.length - 1];
}

export function rollWeight(rng, species) {
  const [lo, hi] = species.kg;
  return lo + (hi - lo) * Math.pow(rng.bell(), 1.35);
}

export function catchValue(species, kg) {
  return Math.max(2, Math.round(species.value * kg));
}

// The shop: four ladders, three rungs each. Prices are in dockside coins;
// effects are read straight off the level wherever they matter.
export const GEAR = [
  { id: 'rod', name: 'Rod', icon: '🎣',
    levels: ['Cane Pole', 'Bamboo Rod', 'Carbon Rod', 'Dawncatch Rod'],
    prices: [90, 240, 520],
    blurb: ['A bent cane and hope.', 'Casts farther, bends kinder.',
            'Light, stiff, honest.', 'The rod the cove talks about.'] },
  { id: 'line', name: 'Line', icon: '🧵',
    levels: ['Twine', 'Braided Line', 'Steel Leader', 'Ghost Silk'],
    prices: [70, 200, 460],
    blurb: ['Snaps if you look at it.', 'Holds a real run.',
            'Nearly unbreakable.', 'Invisible, and stronger than it looks.'] },
  { id: 'bait', name: 'Bait', icon: '🪱',
    levels: ['Bread Crust', 'Worm Tin', 'Shrimp Pail', 'Moon Lure'],
    prices: [60, 180, 420],
    blurb: ['The minnows approve.', 'Faster bites, better fish.',
            'Everything with fins notices.', 'It glows. They cannot help it.'] },
  { id: 'lantern', name: 'Lantern', icon: '🏮',
    levels: ['No Lantern', 'Paper Lantern', 'Harbour Lamp', 'Beacon'],
    prices: [80, 220, 480],
    blurb: ['Dusk is just dark.', 'Glow-fish drift closer.',
            'The deep water lights up.', 'Half the cove can see your dock.'] },
];

export const DAY_LENGTH = 150; // seconds of fishing per day
export const dayQuota = (day) => 120 + (day - 1) * 90;

export function dayPartAt(t) {
  // t: 0..1 across the day
  if (t < 0.22) return 'dawn';
  if (t < 0.45) return 'morning';
  if (t < 0.72) return 'midday';
  if (t < 0.9) return 'afternoon';
  return 'dusk';
}
