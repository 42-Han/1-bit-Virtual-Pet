const { maybeRollEvent, EVENT_PROBABILITY } = require('../../miniprogram/core/events');

describe('maybeRollEvent', () => {
  test('概率不命中 → null', () => {
    const result = maybeRollEvent(() => 0.5);
    expect(result).toBeNull();
  });

  test('概率命中 → 返回事件对象', () => {
    const result = maybeRollEvent(() => 0.01);
    expect(result).not.toBeNull();
    expect(result.type).toMatch(/^(good|neutral|bad)$/);
    expect(typeof result.text).toBe('string');
  });

  test('EVENT_PROBABILITY 是 5%', () => {
    expect(EVENT_PROBABILITY).toBeCloseTo(0.05);
  });

  test('返回的 type 分布合理（多次调用都有类型）', () => {
    const types = new Set();
    for (let i = 0; i < 100; i++) {
      const evt = maybeRollEvent(() => 0.001);
      if (evt) types.add(evt.type);
    }
    expect(types.size).toBeGreaterThanOrEqual(1);
  });
});
