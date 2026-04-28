const SHOP = require('../data/shop');
const inv = require('./inventory');
const { spendBeans } = require('./currency');

function isUnlocked(item, player) {
  if (!item.requireFlag) return true;
  return !!(player.flags && player.flags[item.requireFlag]);
}

function listAvailable(player) {
  return Object.values(SHOP).filter(item => isUnlocked(item, player));
}

function buy(player, itemId) {
  const item = SHOP[itemId];
  if (!item) return false;
  if (!isUnlocked(item, player)) return false;
  if (!spendBeans(player, item.price)) return false;
  inv.add(player, item.category, item.id, 1);
  return true;
}

module.exports = { listAvailable, buy, SHOP };
