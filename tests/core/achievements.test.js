const ach = require('../../miniprogram/core/achievements');

function basePlayer() {
  return {
    currency: { beans: 0 },
    inventory: { foods: {}, medicines: {}, items: {}, materials: {}, mementos: [] },
    encyclopedia: { creatures: [], items: [], achievements: [] },
    archive: [],
    flags: {}
  };
}

describe('unlockAchievement', () => {
  test('首次解锁 → 加入列表 + 发奖励 + 返回 true', () => {
    const p = basePlayer();
    const r = ach.unlockAchievement(p, 'first_hatch');
    expect(r).toBe(true);
    expect(p.encyclopedia.achievements).toContain('first_hatch');
    expect(p.currency.beans).toBe(30);
  });

  test('重复解锁 → 不发奖励，返回 false', () => {
    const p = basePlayer();
    ach.unlockAchievement(p, 'first_hatch');
    const r = ach.unlockAchievement(p, 'first_hatch');
    expect(r).toBe(false);
    expect(p.currency.beans).toBe(30);
  });

  test('未知 id → 返回 false', () => {
    const p = basePlayer();
    expect(ach.unlockAchievement(p, 'nonexistent')).toBe(false);
  });
});

describe('checkAchievements', () => {
  test('宠物刚孵化 → first_hatch', () => {
    const p = basePlayer();
    const pet = { stage: 'larva', level: 1, exp: 0, branch: null };
    const unlocked = ach.checkAchievements(p, pet);
    expect(unlocked).toContain('first_hatch');
  });

  test('reach_l5 在 L5 时触发', () => {
    const p = basePlayer();
    const pet = { stage: 'larva', level: 5, exp: 0, branch: null };
    const unlocked = ach.checkAchievements(p, pet);
    expect(unlocked).toContain('reach_l5');
  });

  test('封存 5 次后 → seal_5', () => {
    const p = basePlayer();
    p.archive = [1, 2, 3, 4, 5];
    const unlocked = ach.checkAchievements(p, { stage: 'larva', level: 1, branch: null });
    expect(unlocked).toContain('seal_5');
  });

  test('物品图鉴 ≥ 20 → collect_20_items', () => {
    const p = basePlayer();
    p.encyclopedia.items = Array.from({ length: 20 }, (_, i) => 'i' + i);
    const unlocked = ach.checkAchievements(p, { stage: 'larva', level: 1, branch: null });
    expect(unlocked).toContain('collect_20_items');
  });

  test('已解锁的不重复返回', () => {
    const p = basePlayer();
    p.encyclopedia.achievements = ['first_hatch'];
    const pet = { stage: 'larva', level: 1, exp: 0, branch: null };
    const unlocked = ach.checkAchievements(p, pet);
    expect(unlocked).not.toContain('first_hatch');
  });
});

describe('listAll', () => {
  test('返回所有成就（含解锁状态）', () => {
    const p = basePlayer();
    p.encyclopedia.achievements = ['first_hatch'];
    const list = ach.listAll(p);
    expect(list.length).toBeGreaterThanOrEqual(15);
    const first = list.find(a => a.id === 'first_hatch');
    expect(first.unlocked).toBe(true);
    const last = list.find(a => a.id === 'reach_l20');
    expect(last.unlocked).toBe(false);
  });
});
