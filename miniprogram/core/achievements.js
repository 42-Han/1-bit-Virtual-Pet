const ACHIEVEMENTS = require('../data/achievements');
const inv = require('./inventory');
const { addBeans } = require('./currency');

const BY_ID = {};
for (const a of ACHIEVEMENTS) BY_ID[a.id] = a;

function unlockAchievement(player, id) {
  const ach = BY_ID[id];
  if (!ach) return false;
  if (player.encyclopedia.achievements.includes(id)) return false;
  player.encyclopedia.achievements.push(id);
  if (ach.reward) {
    if (ach.reward.beans) addBeans(player, ach.reward.beans);
    if (ach.reward.item) inv.add(player, 'items', ach.reward.item, 1);
  }
  return true;
}

function checkAchievements(player, pet) {
  const newly = [];
  const tryUnlock = id => { if (unlockAchievement(player, id)) newly.push(id); };

  if (pet.stage !== 'egg') tryUnlock('first_hatch');
  if (pet.branch) tryUnlock('first_evolve');
  if (pet.level >= 5) tryUnlock('reach_l5');
  if (pet.level >= 20) tryUnlock('reach_l20');

  if (player.encyclopedia.items.length >= 20) tryUnlock('collect_20_items');
  if (player.archive.length >= 1) tryUnlock('first_seal');

  const branches = new Set((player.archive || []).map(a => a.branch).filter(Boolean));
  if (pet.branch) branches.add(pet.branch);
  if (branches.has('feast') && branches.has('symbiosis') && branches.has('mutation')) {
    tryUnlock('all_branches');
  }

  if (player.archive.length >= 5) tryUnlock('seal_5');
  if (player.archive.length >= 10) tryUnlock('seal_10');
  if (player.archive.length >= 20) tryUnlock('seal_20');

  return newly;
}

function listAll(player) {
  const unlockedSet = new Set(player.encyclopedia.achievements);
  return ACHIEVEMENTS.map(a => ({ ...a, unlocked: unlockedSet.has(a.id) }));
}

module.exports = { unlockAchievement, checkAchievements, listAll };
