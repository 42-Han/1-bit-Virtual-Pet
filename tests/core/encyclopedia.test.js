const enc = require('../../miniprogram/core/encyclopedia');

function basePlayer() {
  return {
    encyclopedia: { creatures: [], items: [], achievements: [] }
  };
}

describe('encyclopedia', () => {
  test('addCreature 首次添加 → 返回 true', () => {
    const p = basePlayer();
    expect(enc.addCreature(p, 'larva')).toBe(true);
    expect(p.encyclopedia.creatures).toEqual(['larva']);
  });

  test('addCreature 重复 → 返回 false', () => {
    const p = basePlayer();
    enc.addCreature(p, 'larva');
    expect(enc.addCreature(p, 'larva')).toBe(false);
  });

  test('addItem 首次 → true', () => {
    const p = basePlayer();
    expect(enc.addItem(p, 'warm_stone')).toBe(true);
  });

  test('addItem 重复 → false', () => {
    const p = basePlayer();
    enc.addItem(p, 'warm_stone');
    expect(enc.addItem(p, 'warm_stone')).toBe(false);
  });

  test('hasCreature / hasItem 查询', () => {
    const p = basePlayer();
    enc.addCreature(p, 'egg');
    enc.addItem(p, 'leaf');
    expect(enc.hasCreature(p, 'egg')).toBe(true);
    expect(enc.hasCreature(p, 'larva')).toBe(false);
    expect(enc.hasItem(p, 'leaf')).toBe(true);
    expect(enc.hasItem(p, 'crumb')).toBe(false);
  });

  test('listCreatures 返回完整列表（含 unlocked 标记）', () => {
    const p = basePlayer();
    enc.addCreature(p, 'larva');
    const list = enc.listCreatures(p);
    expect(list.length).toBeGreaterThanOrEqual(4);
    expect(list.find(c => c.id === 'larva').unlocked).toBe(true);
    expect(list.find(c => c.id === 'egg').unlocked).toBe(false);
  });

  test('listItems 返回 items 数据中所有条目（含 unlocked 标记）', () => {
    const p = basePlayer();
    enc.addItem(p, 'warm_stone');
    const list = enc.listItems(p);
    expect(list.length).toBeGreaterThanOrEqual(20);
    expect(list.find(i => i.id === 'warm_stone').unlocked).toBe(true);
  });
});
