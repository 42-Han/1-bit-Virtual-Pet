const inv = require('./inventory');
const { gainExp } = require('./xp');
const FOODS = require('../data/foods');

const MEDICINES = {
  common_med: { health: 30 },
  alien_serum: { health: 0, cures: ['alien_infection'] },
  awaken_potion: { health: 50, awaken: true }
};

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function applyAction(player, pet, type, payload) {
  if (pet.status === 'sleeping' || pet.status === 'sealed') {
    if (type !== 'use_medicine' || !payload || payload.medicineId !== 'awaken_potion') {
      return { success: false, message: '它正在沉睡，无法被打扰' };
    }
  }
  if (pet.stage === 'egg') {
    return { success: false, message: '蛋还没孵化' };
  }

  switch (type) {
    case 'feed':         return doFeed(player, pet, payload);
    case 'pet':          return doPet(player, pet);
    case 'hug':          return doHug(player, pet);
    case 'play':         return doPlay(player, pet);
    case 'clean':        return doClean(player, pet);
    case 'sleep':        return doSleep(player, pet, payload);
    case 'use_medicine': return doUseMedicine(player, pet, payload);
    default: return { success: false, message: `未知动作 ${type}` };
  }
}

function doFeed(player, pet, { foodId }) {
  const food = FOODS[foodId];
  if (!food) return { success: false, message: '没有这种食物' };
  if (!inv.consume(player, 'foods', foodId)) return { success: false, message: '库存不足' };

  pet.stats.hunger = clamp(pet.stats.hunger + food.hunger, 0, 100);
  if (food.preference) {
    pet.preferenceVector[food.preference] = (pet.preferenceVector[food.preference] || 0) + 1;
  }
  gainExp(pet, 2 + (food.extra_exp || 0), 'feed');
  return { success: true, message: `它吃下了${food.name}` };
}

function doPet(player, pet) {
  pet.stats.energy = Math.max(0, pet.stats.energy - 1);
  gainExp(pet, 1, 'pet');
  return { success: true, message: '它享受了你的抚摸' };
}

function doHug(player, pet) {
  pet.stats.energy = Math.max(0, pet.stats.energy - 2);
  gainExp(pet, 1, 'pet');
  return { success: true, message: '你把它抱了起来' };
}

function doPlay(player, pet) {
  if (pet.stats.energy < 5) return { success: false, message: '它太累了，玩不动' };
  pet.stats.energy -= 5;
  const toyBuff = consumeBuff(pet, 'tin_toy');
  const exp = toyBuff ? 10 : 5;
  gainExp(pet, exp, 'play');
  return { success: true, message: toyBuff ? '铁皮玩具转了一圈，它玩得很开心' : '你和它玩了一会儿' };
}

function doClean(player, pet) {
  pet.cleanliness = 100;
  gainExp(pet, 2, 'feed');
  return { success: true, message: '清洁完毕' };
}

function doSleep(player, pet, { minutes, now }) {
  pet.stats.energy = 100;
  pet.lastUpdate = now;
  return { success: true, message: `它睡了 ${minutes} 分钟` };
}

function doUseMedicine(player, pet, { medicineId }) {
  const med = MEDICINES[medicineId];
  if (!med) return { success: false, message: '没有这种药品' };
  if (!inv.consume(player, 'medicines', medicineId)) return { success: false, message: '库存不足' };

  pet.stats.health = clamp(pet.stats.health + med.health, 0, 100);
  if (med.cures) {
    pet.diseases = pet.diseases.filter(d => !med.cures.includes(d));
  }
  if (med.awaken && pet.status === 'sleeping') {
    pet.status = 'alive';
    pet.sleepingSince = null;
    pet.stats.hunger = Math.max(pet.stats.hunger, 50);
    pet.stats.energy = Math.max(pet.stats.energy, 50);
  }
  return { success: true, message: '药品使用成功' };
}

function consumeBuff(pet, id) {
  if (!pet.buffs) pet.buffs = [];
  const idx = pet.buffs.findIndex(b => b.id === id);
  if (idx === -1) return false;
  const buff = pet.buffs[idx];
  buff.uses = (buff.uses || 1) - 1;
  if (buff.uses <= 0) pet.buffs.splice(idx, 1);
  return true;
}

module.exports = { applyAction, FOODS, MEDICINES };
