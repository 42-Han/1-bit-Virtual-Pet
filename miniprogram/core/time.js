const MAX_OFFLINE_MS = 24 * 60 * 60 * 1000;

function elapsedCapped(now, lastUpdate) {
  const diff = now - lastUpdate;
  if (diff < 0) return 0;
  return Math.min(diff, MAX_OFFLINE_MS);
}

module.exports = { elapsedCapped, MAX_OFFLINE_MS };
