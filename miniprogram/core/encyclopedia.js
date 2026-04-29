const ITEMS = require('../data/items');

const ALL_CREATURES = [
  { id: 'egg',             name: '蛋',          desc: '凝固的可能性' },
  { id: 'larva',           name: '幼体',        desc: '形态简单可爱' },
  { id: 'growth',          name: '成长体',      desc: '形态完整，性格倾向显现' },
  { id: 'adult_feast',     name: '末段·暴食型', desc: '体型大、缓慢、强壮' },
  { id: 'adult_symbiosis', name: '末段·共生型', desc: '体型适中、灵巧、对称' },
  { id: 'adult_mutation',  name: '末段·变异型', desc: '形态扭曲、有附肢、最稀有' }
];

function addCreature(player, id) {
  if (player.encyclopedia.creatures.includes(id)) return false;
  player.encyclopedia.creatures.push(id);
  return true;
}

function addItem(player, id) {
  if (player.encyclopedia.items.includes(id)) return false;
  player.encyclopedia.items.push(id);
  return true;
}

function hasCreature(player, id) {
  return player.encyclopedia.creatures.includes(id);
}

function hasItem(player, id) {
  return player.encyclopedia.items.includes(id);
}

function listCreatures(player) {
  const unlockedSet = new Set(player.encyclopedia.creatures);
  return ALL_CREATURES.map(c => ({ ...c, unlocked: unlockedSet.has(c.id) }));
}

function listItems(player) {
  const unlockedSet = new Set(player.encyclopedia.items);
  return Object.entries(ITEMS).map(([id, meta]) => ({
    id, ...meta, unlocked: unlockedSet.has(id)
  }));
}

module.exports = { addCreature, addItem, hasCreature, hasItem, listCreatures, listItems, ALL_CREATURES };
