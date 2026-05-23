const MAPS = require('../data/maps');
const { gainExp } = require('./xp');
const { rollDrop } = require('./drops');
const { maybeRollEvent } = require('./events');
const inv = require('./inventory');
const { addBeans } = require('./currency');
const enc = require('./encyclopedia');

function depart(player, pet, mapId, { now, boost = {} } = {}) {
  const map = MAPS[mapId];
  if (!map) return { success: false, message: '未知地图' };
  if (pet.stage === 'egg') return { success: false, message: '蛋还没孵化' };
  if (pet.status !== 'alive') return { success: false, message: '它现在不能出门' };
  if (pet.level < map.unlockLevel) return { success: false, message: `需要等级 ${map.unlockLevel}` };
  if (pet.stats.energy < map.energyCost) return { success: false, message: '能量不足' };
  if (pet.exploration && pet.exploration.active) return { success: false, message: '已经在外面了' };

  pet.stats.energy -= map.energyCost;
  pet.exploration = {
    active: true,
    mapId,
    departAt: now,
    returnAt: boost.skipWait ? now : now + map.durationMs,
    boost: boost
  };
  return { success: true, message: `它出发去${map.name}了` };
}

function isExplorationActive(pet) {
  return !!(pet.exploration && pet.exploration.active);
}

function isExplorationComplete(pet, now) {
  return isExplorationActive(pet) && now >= pet.exploration.returnAt;
}

function complete(player, pet, { now, rng = Math.random, boost = {} } = {}) {
  if (!isExplorationActive(pet)) return { success: false, message: '没有正在进行的探索' };
  if (now < pet.exploration.returnAt) return { success: false, message: '还没回来' };

  const map = MAPS[pet.exploration.mapId];
  const departureBoost = pet.exploration.boost || {};
  const isDoubled = !!(boost.doubleDrop || departureBoost.doubleDrop);
  const dropCount = isDoubled ? 2 : 1;

  if (!pet.pityCounters) pet.pityCounters = {};

  const drops = [];
  for (let i = 0; i < dropCount; i++) {
    const drop = rollDrop(map, pet.pityCounters, rng);
    drops.push(drop);
    inv.add(player, 'materials', drop.itemId, 1);
  }

  const beansBase = randInt(map.beansRange[0], map.beansRange[1], rng);
  const beans = isDoubled ? beansBase * 2 : beansBase;
  addBeans(player, beans);

  const expGain = isDoubled ? map.expReward * 2 : map.expReward;
  gainExp(pet, expGain, 'explore');

  const event = maybeRollEvent(rng);
  if (event) applyEventEffect(event, player, pet);

  pet.exploration = { active: false };

  return { success: true, drops, beans, expGain, event };
}

function applyEventEffect(event, player, pet) {
  const e = event.effect || {};
  if (e.extraBeans) addBeans(player, e.extraBeans);
  if (e.bonusExp) gainExp(pet, e.bonusExp, 'event');
  if (e.disease) {
    if (!pet.diseases.includes(e.disease)) pet.diseases.push(e.disease);
  }
  if (e.cleanlinessLoss) pet.cleanliness = Math.max(0, pet.cleanliness - e.cleanlinessLoss);
  if (e.extraEnergyLoss) pet.stats.energy = Math.max(0, pet.stats.energy - e.extraEnergyLoss);
  if (e.unlockEntry) enc.addItem(player, e.unlockEntry);
}

function randInt(lo, hi, rng) {
  return Math.floor(lo + rng() * (hi - lo + 1));
}

module.exports = { depart, isExplorationActive, isExplorationComplete, complete };
