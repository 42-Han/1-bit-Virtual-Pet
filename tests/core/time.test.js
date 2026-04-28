const { elapsedCapped, MAX_OFFLINE_MS } = require('../../miniprogram/core/time');

describe('elapsedCapped', () => {
  test('返回 now - lastUpdate', () => {
    expect(elapsedCapped(2000, 1000)).toBe(1000);
  });

  test('封顶到 24 小时（MAX_OFFLINE_MS）', () => {
    const lastUpdate = 0;
    const veryFarFuture = 999 * 24 * 60 * 60 * 1000;
    expect(elapsedCapped(veryFarFuture, lastUpdate)).toBe(MAX_OFFLINE_MS);
  });

  test('负值（now < lastUpdate，时钟回拨）返回 0', () => {
    expect(elapsedCapped(500, 1000)).toBe(0);
  });

  test('MAX_OFFLINE_MS 等于 24 小时', () => {
    expect(MAX_OFFLINE_MS).toBe(24 * 60 * 60 * 1000);
  });
});
