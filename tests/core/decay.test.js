const {
  decayMultiplier,
  recoveryMultiplier,
  hungerIntervalMs,
  applyDecay
} = require('../../miniprogram/core/decay');

describe('decayMultiplier', () => {
  test('L1 = 1.0', () => {
    expect(decayMultiplier(1)).toBeCloseTo(1.0);
  });
  test('L10 ≈ 0.73', () => {
    expect(decayMultiplier(10)).toBeCloseTo(0.73, 2);
  });
  test('封底 0.4', () => {
    expect(decayMultiplier(100)).toBe(0.4);
  });
});

describe('recoveryMultiplier', () => {
  test('L1 = 1.0', () => {
    expect(recoveryMultiplier(1)).toBeCloseTo(1.0);
  });
  test('封顶 1.5', () => {
    expect(recoveryMultiplier(100)).toBe(1.5);
  });
});

describe('hungerIntervalMs', () => {
  test('L1 = 15 分钟', () => {
    expect(hungerIntervalMs(1)).toBe(15 * 60 * 1000);
  });
  test('L10 衰减节奏变慢', () => {
    expect(hungerIntervalMs(10)).toBeGreaterThan(hungerIntervalMs(1));
  });
});

describe('applyDecay', () => {
  function basePet(overrides = {}) {
    return {
      stage: 'larva',
      status: 'alive',
      level: 1,
      stats: { hunger: 80, energy: 80, health: 100 },
      cleanliness: 100,
      buffs: [],
      diseases: [],
      lastUpdate: 0,
      sleepingSince: null,
      ...overrides
    };
  }

  test('15 分钟扣 1 点饱食（L1）', () => {
    const pet = basePet();
    applyDecay(pet, 15 * 60 * 1000);
    expect(pet.stats.hunger).toBe(79);
  });

  test('60 分钟扣 4 点饱食（L1）', () => {
    const pet = basePet();
    applyDecay(pet, 60 * 60 * 1000);
    expect(pet.stats.hunger).toBe(76);
  });

  test('沉睡态完全冻结（不衰减）', () => {
    const pet = basePet({ status: 'sleeping' });
    applyDecay(pet, 24 * 60 * 60 * 1000);
    expect(pet.stats).toEqual({ hunger: 80, energy: 80, health: 100 });
    expect(pet.cleanliness).toBe(100);
  });

  test('蛋阶段完全不衰减（蛋是孵化仪式，不计时）', () => {
    const pet = basePet({ stage: 'egg' });
    applyDecay(pet, 24 * 60 * 60 * 1000);
    expect(pet.stats).toEqual({ hunger: 80, energy: 80, health: 100 });
  });

  test('饱食归 0 持续 6 小时后健康开始扣', () => {
    const pet = basePet({ stats: { hunger: 0, energy: 80, health: 100 } });
    applyDecay(pet, 7 * 60 * 60 * 1000); // 7 小时
    // 1 小时（6h 后）扣 1 点
    expect(pet.stats.health).toBeLessThan(100);
  });

  test('健康归 0 触发沉睡状态', () => {
    const pet = basePet({ stats: { hunger: 0, energy: 0, health: 1 } });
    pet.lastUpdate = 0;
    applyDecay(pet, 24 * 60 * 60 * 1000);
    expect(pet.stats.health).toBe(0);
    expect(pet.status).toBe('sleeping');
    expect(pet.sleepingSince).not.toBeNull();
  });

  test('静养剂 buff 完全冻结衰减', () => {
    const pet = basePet({
      buffs: [{ id: 'calm_potion', expireAt: Date.now() + 24 * 60 * 60 * 1000 }]
    });
    applyDecay(pet, 24 * 60 * 60 * 1000);
    expect(pet.stats).toEqual({ hunger: 80, energy: 80, health: 100 });
  });

  test('数值不会跌破 0', () => {
    const pet = basePet({ stats: { hunger: 1, energy: 1, health: 100 } });
    applyDecay(pet, 999 * 60 * 60 * 1000);
    expect(pet.stats.hunger).toBe(0);
    expect(pet.stats.energy).toBeGreaterThanOrEqual(0);
  });

  test('清洁度会慢速下降', () => {
    const pet = basePet();
    applyDecay(pet, 90 * 60 * 1000);
    expect(pet.cleanliness).toBe(99);
  });

  test('清洁度太低会逐步影响健康', () => {
    const pet = basePet({ cleanliness: 10 });
    applyDecay(pet, 3 * 60 * 60 * 1000);
    expect(pet.stats.health).toBe(99);
  });
});
