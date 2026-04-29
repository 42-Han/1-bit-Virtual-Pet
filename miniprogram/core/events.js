const EVENTS = require('../data/events');

const EVENT_PROBABILITY = 0.05;
const TYPES = ['good', 'neutral', 'bad'];

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function maybeRollEvent(rng = Math.random) {
  if (rng() >= EVENT_PROBABILITY) return null;
  const type = pick(TYPES, rng);
  const evt = pick(EVENTS[type], rng);
  return { type, ...evt };
}

module.exports = { maybeRollEvent, EVENT_PROBABILITY };
