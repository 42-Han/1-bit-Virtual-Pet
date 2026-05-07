const { listRecipes, canCraft, craft } = require('../../miniprogram/core/recipes');
const inv = require('../../miniprogram/core/inventory');

function basePlayer() {
  return {
    currency: { beans: 0 },
    inventory: {
      foods: {}, medicines: {}, items: {},
      materials: { leaf: 5, crumb: 3, alien_spore: 1, metal_part: 2, old_gear: 1 },
      mementos: []
    },
    flags: {}
  };
}

describe('listRecipes', () => {
  test('返回完整配方列表（含可合成状态）', () => {
    const p = basePlayer();
    const list = listRecipes(p);
    expect(list.length).toBeGreaterThanOrEqual(5);
    const leafMeal = list.find(r => r.id === 'leaf_meal');
    expect(leafMeal.canCraft).toBe(true);
    const tinToy = list.find(r => r.id === 'tin_toy');
    expect(tinToy.canCraft).toBe(true);
  });

  test('原料不够时 canCraft false', () => {
    const p = basePlayer();
    p.inventory.materials = {};
    const list = listRecipes(p);
    const leafMeal = list.find(r => r.id === 'leaf_meal');
    expect(leafMeal.canCraft).toBe(false);
  });
});

describe('canCraft', () => {
  test('原料够 → true', () => {
    const p = basePlayer();
    expect(canCraft(p, 'leaf_meal')).toBe(true);
  });

  test('原料不够 → false', () => {
    const p = basePlayer();
    p.inventory.materials.leaf = 0;
    delete p.inventory.materials.leaf;
    expect(canCraft(p, 'leaf_meal')).toBe(false);
  });

  test('未知配方 → false', () => {
    expect(canCraft(basePlayer(), 'nonexistent')).toBe(false);
  });
});

describe('craft', () => {
  test('原料够 → 消耗输入、产出输出、返回 success', () => {
    const p = basePlayer();
    const r = craft(p, 'leaf_meal');
    expect(r.success).toBe(true);
    expect(inv.count(p, 'materials', 'leaf')).toBe(3);  // 5-2
    expect(inv.count(p, 'materials', 'crumb')).toBe(2); // 3-1
    expect(inv.count(p, 'foods', 'leaf_meal')).toBe(1);
  });

  test('原料不够 → 拒绝', () => {
    const p = basePlayer();
    p.inventory.materials = {};
    const r = craft(p, 'leaf_meal');
    expect(r.success).toBe(false);
  });

  test('未知配方 → 拒绝', () => {
    expect(craft(basePlayer(), 'unknown').success).toBe(false);
  });

  test('合成 tin_toy → 进 items 库存', () => {
    const p = basePlayer();
    const r = craft(p, 'tin_toy');
    expect(r.success).toBe(true);
    expect(inv.count(p, 'items', 'tin_toy')).toBe(1);
  });
});
