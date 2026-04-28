const { listAvailable, buy } = require('../../miniprogram/core/shop');
const inv = require('../../miniprogram/core/inventory');

function basePlayer() {
  return {
    currency: { beans: 100 },
    inventory: {
      foods: {}, medicines: {}, items: {}, materials: {}, mementos: []
    },
    flags: {}
  };
}

describe('shop', () => {
  test('listAvailable 默认隐藏需要 flag 的商品', () => {
    const list = listAvailable(basePlayer());
    const ids = list.map(x => x.id);
    expect(ids).toContain('basic_meal');
    expect(ids).not.toContain('seal_contract');
  });

  test('listAvailable 满足 flag 后可见', () => {
    const p = basePlayer();
    p.flags.has_experienced_sleep = true;
    const list = listAvailable(p);
    expect(list.map(x => x.id)).toContain('seal_contract');
  });

  test('buy 余额够 → 扣钱、加库存、返回 true', () => {
    const p = basePlayer();
    const ok = buy(p, 'basic_meal');
    expect(ok).toBe(true);
    expect(p.currency.beans).toBe(95);
    expect(inv.count(p, 'foods', 'basic_meal')).toBe(1);
  });

  test('buy 余额不够 → 不扣不加，返回 false', () => {
    const p = basePlayer();
    p.currency.beans = 3;
    const ok = buy(p, 'basic_meal');
    expect(ok).toBe(false);
    expect(p.currency.beans).toBe(3);
    expect(inv.count(p, 'foods', 'basic_meal')).toBe(0);
  });

  test('buy 未解锁的商品 → 拒绝', () => {
    const p = basePlayer();
    expect(buy(p, 'seal_contract')).toBe(false);
  });

  test('buy 不存在的商品 → 拒绝', () => {
    expect(buy(basePlayer(), 'unknown')).toBe(false);
  });
});
