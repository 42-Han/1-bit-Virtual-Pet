const inv = require('../../miniprogram/core/inventory');

function basePlayer() {
  return {
    inventory: {
      foods: { basic_meal: 3 },
      medicines: {},
      items: {},
      materials: { warm_stone: 1 },
      mementos: []
    }
  };
}

describe('inventory', () => {
  test('count 返回某物品数量', () => {
    const p = basePlayer();
    expect(inv.count(p, 'foods', 'basic_meal')).toBe(3);
    expect(inv.count(p, 'foods', 'unknown')).toBe(0);
  });

  test('add 增加物品数量', () => {
    const p = basePlayer();
    inv.add(p, 'foods', 'basic_meal', 2);
    expect(inv.count(p, 'foods', 'basic_meal')).toBe(5);
  });

  test('add 新物品自动初始化', () => {
    const p = basePlayer();
    inv.add(p, 'medicines', 'common_med', 1);
    expect(inv.count(p, 'medicines', 'common_med')).toBe(1);
  });

  test('consume 数量充足 → 扣 1 返回 true', () => {
    const p = basePlayer();
    expect(inv.consume(p, 'foods', 'basic_meal')).toBe(true);
    expect(inv.count(p, 'foods', 'basic_meal')).toBe(2);
  });

  test('consume 数量不足 → 返回 false 不扣', () => {
    const p = basePlayer();
    expect(inv.consume(p, 'foods', 'unknown')).toBe(false);
    expect(inv.consume(p, 'medicines', 'common_med')).toBe(false);
  });

  test('addMemento 追加纪念物到列表', () => {
    const p = basePlayer();
    inv.addMemento(p, { name: '温热的石头', from: '豆豆' });
    expect(p.inventory.mementos.length).toBe(1);
    expect(p.inventory.mementos[0].name).toBe('温热的石头');
  });

  test('list 列出某类物品（数量 > 0）', () => {
    const p = basePlayer();
    inv.add(p, 'foods', 'energy_block', 0);
    const list = inv.list(p, 'foods');
    expect(list).toEqual([{ id: 'basic_meal', count: 3 }]);
  });
});
