// Deterministic screenshot scenes (?shot=title|cast|fight|log&seed=1).
// Each one poses the real game — same renderer, same HUD — at the
// moment that shows it best, with a believable day already in the log.

import { SPECIES, catchValue } from './species.js';

const byId = (id) => SPECIES.find((s) => s.id === id);

function entry(id, kg, spotName, part) {
  const species = byId(id);
  return { species, kg, value: catchValue(species, kg), spotName, part };
}

function fillDay(state, entries) {
  state.log = entries;
  state.caughtToday = entries.length;
  state.totalCaught = entries.length;
  state.dayWorth = entries.reduce((sum, e) => sum + e.value, 0);
  state.bestToday = entries.reduce((best, e) => (!best || e.kg > best.kg ? e : best), null);
}

const MORNING_LOG = [
  entry('ember-perch', 0.62, 'Reed Shallows', 'dawn'),
  entry('glass-minnow', 0.18, 'Reed Shallows', 'dawn'),
  entry('silver-tiderunner', 1.45, 'Kelp Drop', 'morning'),
];

const FULL_DAY_LOG = [
  entry('ember-perch', 0.62, 'Reed Shallows', 'dawn'),
  entry('reed-darter', 0.34, 'Reed Shallows', 'dawn'),
  entry('silver-tiderunner', 1.45, 'Kelp Drop', 'morning'),
  entry('coral-bream', 1.9, 'Kelp Drop', 'morning'),
  entry('mudwhisker', 3.1, 'Kelp Drop', 'midday'),
  entry('aurora-trout', 2.35, 'Kelp Drop', 'midday'),
  entry('moon-koi', 2.8, 'Reed Shallows', 'afternoon'),
  entry('kelp-eel', 2.2, 'Lantern Deep', 'afternoon'),
  entry('lantern-cod', 4.6, 'Lantern Deep', 'dusk'),
];

export function applyShot(state, name, fx) {
  state.time = 12.4;
  if (name === 'title') {
    state.phase = 'title';
    state.dayT = 0.05;
    state.gear.lantern = 1;
    state.titleFish = { species: byId('aurora-trout'), x: 1006, y: 306, len: 168, angle: 0.5 };
    fx.splash(1072, 30, 1.15);
    fx.splash(936, 18, 0.85);
    fx.addRipple(1072, true);
    fx.addRipple(936, true);
    fx.advance(0.34);
    return;
  }

  if (name === 'cast') {
    state.phase = 'charging';
    state.day = 2;
    state.dayT = 0.3;
    state.spotIndex = 1; // Kelp Drop
    state.power = 0.57;  // dead on the feeding ring
    state.coins = 264;
    state.gear = { rod: 1, line: 1, bait: 1, lantern: 0 };
    fillDay(state, MORNING_LOG);
    fx.banner('Land it in the ring!', 'Kelp Drop fishes hot at midday', '#ffc94d', 99);
    return;
  }

  if (name === 'fight') {
    state.phase = 'fight';
    state.day = 3;
    state.dayT = 0.93; // dusk, the deep water waking up
    state.spotIndex = 1;
    state.coins = 538;
    state.gear = { rod: 2, line: 1, bait: 2, lantern: 1 };
    fillDay(state, FULL_DAY_LOG.slice(0, 7));
    const species = byId('crown-bass');
    state.hooked = { species, kg: 6.4, value: catchValue(species, 6.4) };
    state.tension = 0.78;
    state.fishStamina = 0.42;
    state.fishDist = 13.5;
    state.fishPull = 1;
    state.surge = 'run';
    state.reeling = false;
    state.shotFishPos = { x: 884, y: 302, angle: 0.45 };
    fx.splash(962, 42, 1.35);
    fx.splash(820, 20, 0.9);
    fx.addRipple(962, true);
    fx.addRipple(820, true);
    fx.advance(0.32);
    fx.banner("IT'S A CROWN BASS!", '6.4 kg of trouble — ease off, it’s running!', '#ffc94d', 99);
    return;
  }

  if (name === 'log') {
    state.phase = 'idle';
    state.overlay = 'dayend';
    state.day = 3;
    state.dayT = 0.99;
    state.spotIndex = 2;
    state.coins = 1046;
    state.gear = { rod: 2, line: 1, bait: 2, lantern: 1 };
    fillDay(state, FULL_DAY_LOG);
    return;
  }

  state.phase = 'title';
  state.dayT = 0.05;
}
