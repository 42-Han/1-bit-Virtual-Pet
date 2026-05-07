const RECIPES = require('../data/recipes');
const inv = require('./inventory');

const BY_ID = {};
for (const r of RECIPES) BY_ID[r.id] = r;

function canCraft(player, recipeId) {
  const r = BY_ID[recipeId];
  if (!r) return false;
  for (const input of r.inputs) {
    if (inv.count(player, 'materials', input.id) < input.count) return false;
  }
  return true;
}

function craft(player, recipeId) {
  const r = BY_ID[recipeId];
  if (!r) return { success: false, message: '没有这个配方' };
  if (!canCraft(player, recipeId)) return { success: false, message: '原料不足' };

  // 消耗
  for (const input of r.inputs) {
    for (let i = 0; i < input.count; i++) {
      inv.consume(player, 'materials', input.id);
    }
  }
  // 产出
  inv.add(player, r.output.category, r.output.id, r.output.count);
  return { success: true, message: `合成了${r.name}` };
}

function listRecipes(player) {
  return RECIPES.map(r => ({ ...r, canCraft: canCraft(player, r.id) }));
}

module.exports = { canCraft, craft, listRecipes };
