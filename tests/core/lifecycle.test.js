const lc = require('../../miniprogram/core/lifecycle');
const inv = require('../../miniprogram/core/inventory');

function basePlayer() {
  return {
    currency: { beans: 0 },
    inventory: {
      foods: {},
      medicines: { awaken_potion: 1 },
      items: {},
      materials: {},
      mementos: []
    },
    archive: [],
    encyclopedia: { creatures: [], items: [], achievements: [] },
    flags: {},
    inheritance: { bonusLevel: 0 }
  };
}

function basePet(overrides = {}) {
  return {
    id: 'pet_1',
    name: '豆豆',
    stage: 'larva',
    branch: null,
    personality: '友好',
    level: 5,
    exp: 0,
    stats: { hunger: 80, energy: 80, health: 100 },
    cleanliness: 100,
    preferenceVector: { feast: 0, symbiosis: 0, mutation: 0 },
    diseases: [],
    buffs: [],
    achievements: [],
    status: 'alive',
    sleepingSince: null,
    birthAt: 1000,
    lastUpdate: 1000,
    ...overrides
  };
}

describe('awaken', () => {
  test('沉睡态 + 有药水 → 唤醒，恢复至 50/50/50，扣药水', () => {
    const p = basePlayer();
    const pet = basePet({
      status: 'sleeping',
      sleepingSince: 100,
      stats: { hunger: 0, energy: 0, health: 0 }
    });
    const r = lc.awaken(p, pet);
    expect(r.success).toBe(true);
    expect(pet.status).toBe('alive');
    expect(pet.sleepingSince).toBeNull();
    expect(pet.stats.health).toBe(50);
    expect(pet.stats.hunger).toBe(50);
    expect(pet.stats.energy).toBe(50);
    expect(inv.count(p, 'medicines', 'awaken_potion')).toBe(0);
  });

  test('非沉睡态 → 拒绝', () => {
    const p = basePlayer();
    const pet = basePet();
    const r = lc.awaken(p, pet);
    expect(r.success).toBe(false);
  });

  test('无药水 → 拒绝', () => {
    const p = basePlayer();
    p.inventory.medicines = {};
    const pet = basePet({ status: 'sleeping' });
    const r = lc.awaken(p, pet);
    expect(r.success).toBe(false);
  });
});

describe('seal', () => {
  test('封存活体宠物 → 加入 archive，加纪念物，沉眠遗赠 +1', () => {
    const p = basePlayer();
    const pet = basePet({ stage: 'growth', level: 8 });
    const r = lc.seal(p, pet, { now: 5000 });
    expect(r.success).toBe(true);
    expect(p.archive.length).toBe(1);
    const card = p.archive[0];
    expect(card.name).toBe('豆豆');
    expect(card.maxLevel).toBe(8);
    expect(card.finalStage).toBe('growth');
    expect(card.birthAt).toBe(1000);
    expect(card.sealedAt).toBe(5000);
    expect(p.inheritance.bonusLevel).toBe(1);
    expect(p.inventory.mementos.length).toBe(1);
    expect(p.flags.has_experienced_sleep).toBe(true);
  });

  test('封存沉睡态宠物 → 同样可行', () => {
    const p = basePlayer();
    const pet = basePet({ status: 'sleeping' });
    const r = lc.seal(p, pet, { now: 5000 });
    expect(r.success).toBe(true);
  });

  test('已封存的不能再封存', () => {
    const p = basePlayer();
    const pet = basePet({ status: 'sealed' });
    expect(lc.seal(p, pet, { now: 1 }).success).toBe(false);
  });

  test('沉眠遗赠累加但封顶 5', () => {
    const p = basePlayer();
    p.inheritance.bonusLevel = 5;
    const pet = basePet();
    lc.seal(p, pet, { now: 1 });
    expect(p.inheritance.bonusLevel).toBe(5);
  });
});

describe('createSuccessor', () => {
  test('使用沉眠遗赠 +N 创建新蛋', () => {
    const p = basePlayer();
    p.inheritance.bonusLevel = 3;
    const pet = lc.createSuccessor(p, 9999, '新蛋');
    expect(pet.stage).toBe('egg');
    expect(pet.level).toBe(4);
    expect(pet.name).toBe('新蛋');
    expect(pet.birthAt).toBe(9999);
  });
});
