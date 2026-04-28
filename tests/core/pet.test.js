const { createPet, PET_VERSION } = require('../../miniprogram/core/pet');

describe('createPet', () => {
  test('返回带正确默认值的新宠物对象', () => {
    const now = 1745628000000;
    const pet = createPet({ now, name: '豆豆' });
    expect(pet.name).toBe('豆豆');
    expect(pet.birthAt).toBe(now);
    expect(pet.lastUpdate).toBe(now);
    expect(pet.stage).toBe('egg');
    expect(pet.branch).toBeNull();
    expect(pet.level).toBe(1);
    expect(pet.exp).toBe(0);
    expect(pet.stats).toEqual({ hunger: 80, energy: 80, health: 100 });
    expect(pet.status).toBe('alive');
    expect(pet.sleepingSince).toBeNull();
    expect(pet.preferenceVector).toEqual({ feast: 0, symbiosis: 0, mutation: 0 });
    expect(pet.cleanliness).toBe(100);
    expect(pet.diseases).toEqual([]);
    expect(pet.buffs).toEqual([]);
    expect(pet.achievements).toEqual([]);
    expect(pet.eggTaps).toBe(0);
  });

  test('id 是字符串且包含时间戳', () => {
    const pet = createPet({ now: 1745628000000 });
    expect(typeof pet.id).toBe('string');
    expect(pet.id).toContain('1745628000000');
  });

  test('支持继承"沉眠遗赠"提升初始等级', () => {
    const pet = createPet({ now: 1, name: 'X', inheritedBonus: 3 });
    expect(pet.level).toBe(4);
  });

  test('inheritedBonus 上限为 5', () => {
    const pet = createPet({ now: 1, inheritedBonus: 99 });
    expect(pet.level).toBe(6);
  });

  test('personality 在 8 个预设里随机分配一个', () => {
    const valid = ['贪吃', '嗜睡', '暴躁', '温和', '好奇', '胆小', '神秘', '友好'];
    for (let i = 0; i < 30; i++) {
      const pet = createPet({ now: i });
      expect(valid).toContain(pet.personality);
    }
  });

  test('PET_VERSION 是数字（用于未来 schema 迁移）', () => {
    expect(typeof PET_VERSION).toBe('number');
    expect(PET_VERSION).toBeGreaterThanOrEqual(1);
  });
});
