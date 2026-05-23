const HUNGER_BASE_INTERVAL = 15 * 60 * 1000;     // L1：15 分钟扣 1 点
const HEALTH_PUNISH_INTERVAL = 60 * 60 * 1000;   // 状态归 0 后，每小时扣 1 健康
const STARVATION_GRACE_MS = 6 * 60 * 60 * 1000;  // 饱食 0 持续 6 小时才开始扣健康
const ENERGY_PASSIVE_INTERVAL = 30 * 60 * 1000;  // 在线被动能量衰减（动作主消耗在 Plan 3）
const CLEANLINESS_INTERVAL = 90 * 60 * 1000;     // 清洁度慢速衰减
const DIRTY_HEALTH_INTERVAL = 3 * 60 * 60 * 1000; // 太脏时，每 3 小时扣 1 健康

function decayMultiplier(level) {
  return Math.max(0.4, 1 - 0.03 * (level - 1));
}

function recoveryMultiplier(level) {
  return Math.min(1.5, 1 + 0.025 * (level - 1));
}

function hungerIntervalMs(level) {
  return HUNGER_BASE_INTERVAL / decayMultiplier(level);
}

function isCalmActive(pet, now = Date.now()) {
  return pet.buffs.some(b => b.id === 'calm_potion' && b.expireAt > now);
}

function applyDecay(pet, elapsedMs) {
  if (elapsedMs <= 0) return;
  if (pet.status === 'sleeping' || pet.status === 'sealed') return;
  // 蛋阶段是孵化仪式，不计时不衰减
  if (pet.stage === 'egg') return;
  if (isCalmActive(pet)) return;

  const interval = hungerIntervalMs(pet.level);
  const hungerLost = Math.floor(elapsedMs / interval);
  pet.stats.hunger = Math.max(0, pet.stats.hunger - hungerLost);

  const energyLost = Math.floor(elapsedMs / (ENERGY_PASSIVE_INTERVAL / decayMultiplier(pet.level)));
  pet.stats.energy = Math.max(0, pet.stats.energy - energyLost);

  if (typeof pet.cleanliness !== 'number') pet.cleanliness = 100;
  const cleanlinessLost = Math.floor(elapsedMs / (CLEANLINESS_INTERVAL / decayMultiplier(pet.level)));
  pet.cleanliness = Math.max(0, pet.cleanliness - cleanlinessLost);

  // 饱食 / 能量归 0 长时间后扣健康
  if (pet.stats.hunger === 0 || pet.stats.energy === 0) {
    const punishHours = Math.floor(Math.max(0, elapsedMs - STARVATION_GRACE_MS) / HEALTH_PUNISH_INTERVAL);
    pet.stats.health = Math.max(0, pet.stats.health - punishHours);
  }

  if (pet.cleanliness < 20) {
    const dirtyPunish = Math.floor(elapsedMs / DIRTY_HEALTH_INTERVAL);
    pet.stats.health = Math.max(0, pet.stats.health - dirtyPunish);
  }

  if (pet.stats.health <= 0 && pet.status === 'alive') {
    pet.status = 'sleeping';
    pet.sleepingSince = pet.lastUpdate + elapsedMs;
  }
}

module.exports = {
  decayMultiplier,
  recoveryMultiplier,
  hungerIntervalMs,
  applyDecay,
  HUNGER_BASE_INTERVAL,
  STARVATION_GRACE_MS,
  CLEANLINESS_INTERVAL,
  DIRTY_HEALTH_INTERVAL
};
