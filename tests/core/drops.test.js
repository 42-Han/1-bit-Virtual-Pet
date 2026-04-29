const { rollDrop, PITY_RARE_THRESHOLD, PITY_ULTRA_THRESHOLD } = require('../../miniprogram/core/drops');

const fakeMap = {
  id: 'test_map',
  drops: {
    common: ['c1', 'c2'],
    rare:   ['r1'],
    ultra:  ['u1']
  }
};

function basePityCounters() {
  return { test_map: { rare: 0, ultra: 0 } };
}

describe('rollDrop', () => {
  test('返回 { tier, itemId, pityTriggered }', () => {
    const r = rollDrop(fakeMap, basePityCounters(), () => 0.05);
    expect(r.tier).toBe('common');
    expect(['c1', 'c2']).toContain(r.itemId);
    expect(r.pityTriggered).toBe(false);
  });

  test('随机数落在 rare 区间 → 稀有', () => {
    const r = rollDrop(fakeMap, basePityCounters(), () => 0.65);
    expect(r.tier).toBe('rare');
    expect(r.itemId).toBe('r1');
  });

  test('随机数落在 ultra 区间 → 极稀有', () => {
    const r = rollDrop(fakeMap, basePityCounters(), () => 0.95);
    expect(r.tier).toBe('ultra');
    expect(r.itemId).toBe('u1');
  });

  test('小保底：连续 10 次未出 rare → 第 11 次必出', () => {
    const counters = { test_map: { rare: 10, ultra: 0 } };
    const r = rollDrop(fakeMap, counters, () => 0.01);
    expect(r.tier).toBe('rare');
    expect(r.pityTriggered).toBe(true);
    expect(counters.test_map.rare).toBe(0);
  });

  test('大保底：连续 30 次未出 ultra → 必出', () => {
    const counters = { test_map: { rare: 0, ultra: 30 } };
    const r = rollDrop(fakeMap, counters, () => 0.01);
    expect(r.tier).toBe('ultra');
    expect(r.pityTriggered).toBe(true);
    expect(counters.test_map.ultra).toBe(0);
  });

  test('出 rare 后小保底重置', () => {
    const counters = { test_map: { rare: 5, ultra: 5 } };
    rollDrop(fakeMap, counters, () => 0.65);
    expect(counters.test_map.rare).toBe(0);
    expect(counters.test_map.ultra).toBe(6);
  });

  test('出 ultra 后两个保底都重置', () => {
    const counters = { test_map: { rare: 5, ultra: 5 } };
    rollDrop(fakeMap, counters, () => 0.95);
    expect(counters.test_map.rare).toBe(0);
    expect(counters.test_map.ultra).toBe(0);
  });

  test('出普通时两个保底都 +1', () => {
    const counters = { test_map: { rare: 0, ultra: 0 } };
    rollDrop(fakeMap, counters, () => 0.05);
    expect(counters.test_map.rare).toBe(1);
    expect(counters.test_map.ultra).toBe(1);
  });

  test('未初始化的 map 自动初始化保底计数', () => {
    const counters = {};
    rollDrop(fakeMap, counters, () => 0.05);
    expect(counters.test_map).toBeDefined();
  });

  test('阈值常量正确', () => {
    expect(PITY_RARE_THRESHOLD).toBe(10);
    expect(PITY_ULTRA_THRESHOLD).toBe(30);
  });
});
