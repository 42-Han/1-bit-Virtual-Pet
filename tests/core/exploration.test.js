const exp = require('../../miniprogram/core/exploration');

function makeState(petOverrides = {}) {
  return {
    player: {
      currency: { beans: 0 },
      inventory: { foods: {}, medicines: {}, items: {}, materials: {}, mementos: [] },
      flags: {},
      encyclopedia: { creatures: [], items: [], achievements: [] }
    },
    pet: {
      stage: 'larva',
      status: 'alive',
      level: 1,
      exp: 0,
      stats: { hunger: 80, energy: 80, health: 100 },
      cleanliness: 100,
      preferenceVector: { feast: 0, symbiosis: 0, mutation: 0 },
      diseases: [],
      buffs: [],
      daily: { feed: 0, pet: 0, play: 0 },
      exploration: { active: false },
      pityCounters: {},
      birthAt: 0,
      lastUpdate: 0,
      ...petOverrides
    }
  };
}

describe('depart', () => {
  test('成功出发：扣能量、写入 exploration 状态', () => {
    const s = makeState();
    const r = exp.depart(s.player, s.pet, 'window_outside', { now: 1000 });
    expect(r.success).toBe(true);
    expect(s.pet.stats.energy).toBe(60);
    expect(s.pet.exploration.active).toBe(true);
    expect(s.pet.exploration.mapId).toBe('window_outside');
    expect(s.pet.exploration.departAt).toBe(1000);
    expect(s.pet.exploration.returnAt).toBe(1000 + 30 * 60 * 1000);
  });

  test('蛋阶段拒绝出发', () => {
    const s = makeState({ stage: 'egg' });
    const r = exp.depart(s.player, s.pet, 'window_outside', { now: 1 });
    expect(r.success).toBe(false);
  });

  test('沉睡态拒绝出发', () => {
    const s = makeState({ status: 'sleeping' });
    const r = exp.depart(s.player, s.pet, 'window_outside', { now: 1 });
    expect(r.success).toBe(false);
  });

  test('能量不够拒绝', () => {
    const s = makeState({ stats: { hunger: 80, energy: 10, health: 100 } });
    const r = exp.depart(s.player, s.pet, 'window_outside', { now: 1 });
    expect(r.success).toBe(false);
    expect(s.pet.stats.energy).toBe(10);
  });

  test('等级不够拒绝（地图 4 需要 L4）', () => {
    const s = makeState();
    const r = exp.depart(s.player, s.pet, 'sewer', { now: 1 });
    expect(r.success).toBe(false);
  });

  test('已在探索中不能再出发', () => {
    const s = makeState();
    s.pet.exploration = { active: true, mapId: 'window_outside', departAt: 0, returnAt: 999 };
    const r = exp.depart(s.player, s.pet, 'window_outside', { now: 1 });
    expect(r.success).toBe(false);
  });

  test('boost.skipWait 立即完成', () => {
    const s = makeState();
    exp.depart(s.player, s.pet, 'window_outside', { now: 1000, boost: { skipWait: true } });
    expect(s.pet.exploration.returnAt).toBe(1000);
  });
});

describe('isExplorationActive / isExplorationComplete', () => {
  test('未出发 → 都 false', () => {
    const s = makeState();
    expect(exp.isExplorationActive(s.pet)).toBe(false);
    expect(exp.isExplorationComplete(s.pet, 999)).toBe(false);
  });
  test('出发后 → active true、未到时不 complete', () => {
    const s = makeState();
    exp.depart(s.player, s.pet, 'window_outside', { now: 1000 });
    expect(exp.isExplorationActive(s.pet)).toBe(true);
    expect(exp.isExplorationComplete(s.pet, 2000)).toBe(false);
  });
  test('到时 complete = true', () => {
    const s = makeState();
    exp.depart(s.player, s.pet, 'window_outside', { now: 1000 });
    expect(exp.isExplorationComplete(s.pet, 1000 + 30 * 60 * 1000)).toBe(true);
  });
});

describe('complete', () => {
  test('回收：发放怪豆 + 经验 + 物品 + 清除 exploration', () => {
    const s = makeState();
    exp.depart(s.player, s.pet, 'window_outside', { now: 1000 });
    const r = exp.complete(s.player, s.pet, { now: 1000 + 30 * 60 * 1000, rng: () => 0.05 });
    expect(r.success).toBe(true);
    expect(s.pet.exploration.active).toBe(false);
    expect(s.player.currency.beans).toBeGreaterThan(0);
    expect(s.pet.exp).toBeGreaterThan(0);
    expect(r.drops.length).toBeGreaterThanOrEqual(1);
  });

  test('未到时不能 complete', () => {
    const s = makeState();
    exp.depart(s.player, s.pet, 'window_outside', { now: 1000 });
    const r = exp.complete(s.player, s.pet, { now: 1500 });
    expect(r.success).toBe(false);
  });

  test('未在探索中不能 complete', () => {
    const s = makeState();
    expect(exp.complete(s.player, s.pet, { now: 1 }).success).toBe(false);
  });

  test('boost.doubleDrop 翻倍奖励', () => {
    const s = makeState();
    exp.depart(s.player, s.pet, 'window_outside', { now: 1000 });
    const r = exp.complete(s.player, s.pet, {
      now: 1000 + 30 * 60 * 1000,
      rng: () => 0.05,
      boost: { doubleDrop: true }
    });
    expect(r.drops.length).toBeGreaterThanOrEqual(2);
  });

  test('物品发放到 materials 库存', () => {
    const s = makeState();
    exp.depart(s.player, s.pet, 'window_outside', { now: 1000 });
    exp.complete(s.player, s.pet, { now: 1000 + 30 * 60 * 1000, rng: () => 0.05 });
    const totalMaterials = Object.values(s.player.inventory.materials).reduce((a, b) => a + b, 0);
    expect(totalMaterials).toBeGreaterThan(0);
  });

  test('中立探索事件可解锁物品图鉴线索', () => {
    const s = makeState();
    exp.depart(s.player, s.pet, 'window_outside', { now: 1000 });
    const rngValues = [0.05, 0.5, 0.01, 0.01, 0.4, 0.01];
    const rng = () => rngValues.shift() ?? 0;
    exp.complete(s.player, s.pet, { now: 1000 + 30 * 60 * 1000, rng });
    expect(s.player.encyclopedia.items).toContain('whisper_record');
  });
});
