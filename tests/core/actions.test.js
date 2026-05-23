const { applyAction } = require('../../miniprogram/core/actions');
const inv = require('../../miniprogram/core/inventory');

function makeState() {
  return {
    player: {
      currency: { beans: 100 },
      inventory: {
        foods: { basic_meal: 2, energy_block: 1 },
        medicines: { common_med: 1 },
        items: {},
        materials: {},
        mementos: []
      }
    },
    pet: {
      stage: 'larva',
      status: 'alive',
      level: 1,
      exp: 0,
      stats: { hunger: 50, energy: 50, health: 80 },
      cleanliness: 100,
      preferenceVector: { feast: 0, symbiosis: 0, mutation: 0 },
      diseases: [],
      buffs: [],
      daily: { feed: 0, pet: 0, play: 0 },
      eggTaps: 0,
      birthAt: 0,
      lastUpdate: 0
    }
  };
}

describe('applyAction · feed', () => {
  test('喂基础口粮：饱食 +20、库存 -1、经验 +2', () => {
    const s = makeState();
    const r = applyAction(s.player, s.pet, 'feed', { foodId: 'basic_meal' });
    expect(r.success).toBe(true);
    expect(s.pet.stats.hunger).toBe(70);
    expect(inv.count(s.player, 'foods', 'basic_meal')).toBe(1);
    expect(s.pet.exp).toBe(2);
  });

  test('喂高能浓缩块：偏好向量 feast +1', () => {
    const s = makeState();
    applyAction(s.player, s.pet, 'feed', { foodId: 'energy_block' });
    expect(s.pet.preferenceVector.feast).toBe(1);
  });

  test('库存为 0 → 失败', () => {
    const s = makeState();
    s.player.inventory.foods = {};
    const r = applyAction(s.player, s.pet, 'feed', { foodId: 'basic_meal' });
    expect(r.success).toBe(false);
  });

  test('饱食封顶 100', () => {
    const s = makeState();
    s.pet.stats.hunger = 95;
    applyAction(s.player, s.pet, 'feed', { foodId: 'basic_meal' });
    expect(s.pet.stats.hunger).toBe(100);
  });

  test('蛋阶段不能喂', () => {
    const s = makeState();
    s.pet.stage = 'egg';
    const r = applyAction(s.player, s.pet, 'feed', { foodId: 'basic_meal' });
    expect(r.success).toBe(false);
  });
});

describe('applyAction · pet (摸摸)', () => {
  test('能量 -1，经验 +1，零消耗', () => {
    const s = makeState();
    applyAction(s.player, s.pet, 'pet');
    expect(s.pet.stats.energy).toBe(49);
    expect(s.pet.exp).toBe(1);
  });

  test('能量不足时仍可摸（消耗 1 不限制）', () => {
    const s = makeState();
    s.pet.stats.energy = 0;
    const r = applyAction(s.player, s.pet, 'pet');
    expect(r.success).toBe(true);
    expect(s.pet.stats.energy).toBe(0);
  });
});

describe('applyAction · play', () => {
  test('能量 -5，经验 +5', () => {
    const s = makeState();
    applyAction(s.player, s.pet, 'play');
    expect(s.pet.stats.energy).toBe(45);
    expect(s.pet.exp).toBe(5);
  });

  test('能量 < 5 时拒绝', () => {
    const s = makeState();
    s.pet.stats.energy = 3;
    const r = applyAction(s.player, s.pet, 'play');
    expect(r.success).toBe(false);
    expect(s.pet.stats.energy).toBe(3);
  });

  test('铁皮玩具 buff 会让下一次玩耍经验翻倍并被消耗', () => {
    const s = makeState();
    s.pet.buffs.push({ id: 'tin_toy', uses: 1 });
    const r = applyAction(s.player, s.pet, 'play');
    expect(r.success).toBe(true);
    expect(s.pet.exp).toBe(10);
    expect(s.pet.buffs).toEqual([]);
  });
});

describe('applyAction · clean', () => {
  test('清洁度恢复至 100，零消耗', () => {
    const s = makeState();
    s.pet.cleanliness = 30;
    applyAction(s.player, s.pet, 'clean');
    expect(s.pet.cleanliness).toBe(100);
  });
});

describe('applyAction · use_medicine', () => {
  test('使用普通药：库存 -1，健康 +30', () => {
    const s = makeState();
    s.pet.stats.health = 50;
    const r = applyAction(s.player, s.pet, 'use_medicine', { medicineId: 'common_med' });
    expect(r.success).toBe(true);
    expect(s.pet.stats.health).toBe(80);
    expect(inv.count(s.player, 'medicines', 'common_med')).toBe(0);
  });

  test('库存 0 时拒绝', () => {
    const s = makeState();
    s.player.inventory.medicines = {};
    const r = applyAction(s.player, s.pet, 'use_medicine', { medicineId: 'common_med' });
    expect(r.success).toBe(false);
  });
});

describe('applyAction · sleep', () => {
  test('能量恢复至 100，时长按 minutes 推进 lastUpdate', () => {
    const s = makeState();
    s.pet.stats.energy = 20;
    s.pet.lastUpdate = 1000;
    applyAction(s.player, s.pet, 'sleep', { minutes: 60, now: 5000 });
    expect(s.pet.stats.energy).toBe(100);
    expect(s.pet.lastUpdate).toBe(5000);
  });
});

describe('applyAction · 沉睡态', () => {
  test('沉睡中所有 alive-only 动作都拒绝', () => {
    const s = makeState();
    s.pet.status = 'sleeping';
    expect(applyAction(s.player, s.pet, 'feed', { foodId: 'basic_meal' }).success).toBe(false);
    expect(applyAction(s.player, s.pet, 'pet').success).toBe(false);
    expect(applyAction(s.player, s.pet, 'play').success).toBe(false);
  });
});
