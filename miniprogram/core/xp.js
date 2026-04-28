const DAILY_LIMITS = { feed: 30, pet: 10, play: 50 };

const LEVEL_CURVE = {
  1: 30, 2: 60, 3: 100, 4: 100,
  5: 200, 6: 200, 7: 200, 8: 200, 9: 200,
  10: 400, 11: 400, 12: 400, 13: 400, 14: 400,
  15: 800, 16: 800, 17: 800, 18: 800, 19: 800
};

function expForLevel(level) {
  return LEVEL_CURVE[level] || 800;
}

function gainExp(pet, amount, source) {
  if (!pet.daily) pet.daily = { feed: 0, pet: 0, play: 0 };

  let granted = amount;
  if (DAILY_LIMITS[source] !== undefined) {
    const remaining = DAILY_LIMITS[source] - (pet.daily[source] || 0);
    granted = Math.max(0, Math.min(amount, remaining));
    pet.daily[source] = (pet.daily[source] || 0) + granted;
  }

  if (granted === 0) return { leveledUp: false, gained: 0 };

  pet.exp += granted;
  let leveledUp = false;
  while (pet.exp >= expForLevel(pet.level)) {
    pet.exp -= expForLevel(pet.level);
    pet.level += 1;
    leveledUp = true;
  }
  return { leveledUp, gained: granted };
}

module.exports = { gainExp, expForLevel, DAILY_LIMITS, LEVEL_CURVE };
