const EGG_HATCH_TAPS = 5;
const GROWTH_LEVEL = 5;
const GROWTH_MIN_AGE_MS = 2 * 24 * 60 * 60 * 1000;
const ADULT_LEVEL = 12;

function tryEvolve(pet, { now }) {
  if (pet.stage === 'egg') {
    if (pet.eggTaps >= EGG_HATCH_TAPS) {
      pet.stage = 'larva';
      return true;
    }
    return false;
  }

  if (pet.stage === 'larva') {
    if (pet.level >= GROWTH_LEVEL && (now - pet.birthAt) >= GROWTH_MIN_AGE_MS) {
      pet.stage = 'growth';
      return true;
    }
    return false;
  }

  if (pet.stage === 'growth') {
    if (pet.level >= ADULT_LEVEL) {
      pet.branch = pickBranch(pet.preferenceVector);
      pet.stage = 'adult';
      return true;
    }
    return false;
  }

  return false;
}

function pickBranch(vec) {
  const { feast, symbiosis, mutation } = vec;
  const max = Math.max(feast, symbiosis, mutation);
  if (max === 0) return 'symbiosis';
  if (mutation === max) return 'mutation';
  if (feast === max) return 'feast';
  return 'symbiosis';
}

module.exports = {
  tryEvolve,
  pickBranch,
  EGG_HATCH_TAPS,
  GROWTH_LEVEL,
  GROWTH_MIN_AGE_MS,
  ADULT_LEVEL
};
