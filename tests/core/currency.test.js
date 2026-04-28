const { addBeans, spendBeans, getBeans } = require('../../miniprogram/core/currency');

function basePlayer(overrides = {}) {
  return { currency: { beans: 100 }, ...overrides };
}

describe('currency', () => {
  test('getBeans 返回当前余额', () => {
    expect(getBeans(basePlayer())).toBe(100);
  });
  test('addBeans 增加余额', () => {
    const p = basePlayer();
    addBeans(p, 30);
    expect(p.currency.beans).toBe(130);
  });
  test('addBeans 不接受负数', () => {
    const p = basePlayer();
    expect(() => addBeans(p, -1)).toThrow();
  });
  test('spendBeans 余额够 → 扣除返回 true', () => {
    const p = basePlayer();
    expect(spendBeans(p, 30)).toBe(true);
    expect(p.currency.beans).toBe(70);
  });
  test('spendBeans 余额不够 → 返回 false 不扣', () => {
    const p = basePlayer({ currency: { beans: 5 } });
    expect(spendBeans(p, 30)).toBe(false);
    expect(p.currency.beans).toBe(5);
  });
  test('spendBeans 不接受负数', () => {
    const p = basePlayer();
    expect(() => spendBeans(p, -1)).toThrow();
  });
});
