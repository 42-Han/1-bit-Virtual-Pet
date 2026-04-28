const { gainExp, expForLevel, DAILY_LIMITS } = require('../../miniprogram/core/xp');

function basePet(overrides = {}) {
  return {
    level: 1, exp: 0,
    daily: { feed: 0, pet: 0, play: 0 },
    ...overrides
  };
}

describe('expForLevel', () => {
  test('1→2 需要 30', () => expect(expForLevel(1)).toBe(30));
  test('2→3 需要 60', () => expect(expForLevel(2)).toBe(60));
  test('5→6 需要 200', () => expect(expForLevel(5)).toBe(200));
});

describe('gainExp', () => {
  test('累计经验 < 阈值 → 不升级', () => {
    const pet = basePet();
    const r = gainExp(pet, 10, 'feed');
    expect(pet.exp).toBe(10);
    expect(pet.level).toBe(1);
    expect(r.leveledUp).toBe(false);
  });

  test('累计 >= 阈值 → 自动升级，溢出转下一级', () => {
    const pet = basePet({ exp: 25 });
    const r = gainExp(pet, 10, 'feed');
    expect(pet.level).toBe(2);
    expect(pet.exp).toBe(5);
    expect(r.leveledUp).toBe(true);
  });

  test('多次升级一次跳多级', () => {
    const pet = basePet({ exp: 0 });
    const r = gainExp(pet, 200, 'explore');  // explore 无日上限
    expect(pet.level).toBe(4);
    expect(pet.exp).toBe(10);
    expect(r.leveledUp).toBe(true);
  });

  test('每日上限内的来源 → 累计上限被记账', () => {
    const pet = basePet();
    gainExp(pet, 2, 'feed');
    expect(pet.daily.feed).toBe(2);
  });

  test('每日上限超限 → 后续同源经验被截断', () => {
    const pet = basePet();
    pet.daily.feed = DAILY_LIMITS.feed - 1;
    gainExp(pet, 5, 'feed');
    expect(pet.daily.feed).toBe(DAILY_LIMITS.feed);
  });

  test('上限不影响无限制来源（如 explore）', () => {
    const pet = basePet();
    gainExp(pet, 250, 'explore');
    expect(pet.exp).toBeGreaterThan(0);
  });
});
