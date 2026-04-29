const PITY_RARE_THRESHOLD = 10;
const PITY_ULTRA_THRESHOLD = 30;

function pickFrom(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function rollDrop(map, pityCounters, rng = Math.random) {
  if (!pityCounters[map.id]) {
    pityCounters[map.id] = { rare: 0, ultra: 0 };
  }
  const counter = pityCounters[map.id];

  // 大保底优先
  if (counter.ultra >= PITY_ULTRA_THRESHOLD) {
    counter.ultra = 0;
    counter.rare = 0;
    return { tier: 'ultra', itemId: pickFrom(map.drops.ultra, rng), pityTriggered: true };
  }
  // 小保底
  if (counter.rare >= PITY_RARE_THRESHOLD) {
    counter.rare = 0;
    counter.ultra += 1;
    return { tier: 'rare', itemId: pickFrom(map.drops.rare, rng), pityTriggered: true };
  }

  const r = rng();
  let tier;
  if (r < 0.60) tier = 'common';
  else if (r < 0.90) tier = 'rare';
  else tier = 'ultra';

  if (tier === 'common') {
    counter.rare += 1;
    counter.ultra += 1;
  } else if (tier === 'rare') {
    counter.rare = 0;
    counter.ultra += 1;
  } else {
    counter.rare = 0;
    counter.ultra = 0;
  }

  return { tier, itemId: pickFrom(map.drops[tier], rng), pityTriggered: false };
}

module.exports = { rollDrop, PITY_RARE_THRESHOLD, PITY_ULTRA_THRESHOLD };
