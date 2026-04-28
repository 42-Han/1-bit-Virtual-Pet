function getBeans(player) {
  return player.currency.beans;
}

function addBeans(player, n) {
  if (n < 0) throw new Error('addBeans 不接受负数，用 spendBeans');
  player.currency.beans += n;
}

function spendBeans(player, n) {
  if (n < 0) throw new Error('spendBeans 不接受负数');
  if (player.currency.beans < n) return false;
  player.currency.beans -= n;
  return true;
}

module.exports = { getBeans, addBeans, spendBeans };
