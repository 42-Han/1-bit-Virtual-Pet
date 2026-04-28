function count(player, category, id) {
  if (category === 'mementos') return player.inventory.mementos.length;
  return player.inventory[category][id] || 0;
}

function add(player, category, id, n) {
  if (n <= 0) return;
  const bag = player.inventory[category];
  bag[id] = (bag[id] || 0) + n;
}

function consume(player, category, id) {
  const bag = player.inventory[category];
  if (!bag[id] || bag[id] <= 0) return false;
  bag[id] -= 1;
  if (bag[id] === 0) delete bag[id];
  return true;
}

function addMemento(player, memento) {
  player.inventory.mementos.push(memento);
}

function list(player, category) {
  if (category === 'mementos') return player.inventory.mementos.slice();
  return Object.entries(player.inventory[category])
    .filter(([, c]) => c > 0)
    .map(([id, c]) => ({ id, count: c }));
}

module.exports = { count, add, consume, addMemento, list };
