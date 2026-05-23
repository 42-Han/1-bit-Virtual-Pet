const daily = require('../../miniprogram/core/daily');

function basePlayer() {
  return {
    currency: { beans: 0 },
    inventory: { foods: {}, medicines: {}, items: {}, materials: {}, mementos: [] },
    daily: { dateStr: '', tasks: {}, claimed: false, rewardClaimed: false }
  };
}

describe('checkAndReset', () => {
  test('日期变化 → 重置任务 + 标记未领取', () => {
    const p = basePlayer();
    p.daily = { dateStr: '2026-01-01', tasks: { feed: 1, pet: 1 }, claimed: true, rewardClaimed: true };
    const r = daily.checkAndReset(p, '2026-01-02');
    expect(r.reset).toBe(true);
    expect(p.daily.dateStr).toBe('2026-01-02');
    expect(p.daily.tasks).toEqual({});
    expect(p.daily.claimed).toBe(false);
    expect(p.daily.rewardClaimed).toBe(false);
  });

  test('日期变化时同步重置宠物经验日上限', () => {
    const p = basePlayer();
    const pet = { daily: { feed: 30, pet: 10, play: 50 } };
    daily.checkAndReset(p, '2026-01-02', pet);
    expect(pet.daily).toEqual({ feed: 0, pet: 0, play: 0 });
  });

  test('同一天再次调用 → 不重置', () => {
    const p = basePlayer();
    p.daily = { dateStr: '2026-01-02', tasks: { feed: 1 }, claimed: true, rewardClaimed: false };
    const r = daily.checkAndReset(p, '2026-01-02');
    expect(r.reset).toBe(false);
    expect(p.daily.tasks).toEqual({ feed: 1 });
  });
});

describe('claimDailyGift', () => {
  test('未领取 → 发放奖励 + 标记已领', () => {
    const p = basePlayer();
    p.daily = { dateStr: '2026-01-01', tasks: {}, claimed: false, rewardClaimed: false };
    const r = daily.claimDailyGift(p);
    expect(r.success).toBe(true);
    expect(p.currency.beans).toBe(10);
    expect(p.inventory.foods.basic_meal).toBe(1);
    expect(p.daily.claimed).toBe(true);
  });

  test('已领过 → 拒绝', () => {
    const p = basePlayer();
    p.daily = { dateStr: '2026-01-01', tasks: {}, claimed: true, rewardClaimed: false };
    const r = daily.claimDailyGift(p);
    expect(r.success).toBe(false);
  });
});

describe('progressTask + tryClaimReward', () => {
  test('progressTask 增加任务进度', () => {
    const p = basePlayer();
    daily.progressTask(p, 'feed');
    expect(p.daily.tasks.feed).toBe(1);
    daily.progressTask(p, 'feed');
    expect(p.daily.tasks.feed).toBe(2);
  });

  test('tryClaimReward 任务全部完成 → 发奖励 + 设标记', () => {
    const p = basePlayer();
    p.daily.tasks = { feed: 1, pet: 1, explore: 1 };
    const r = daily.tryClaimReward(p);
    expect(r.success).toBe(true);
    expect(p.currency.beans).toBe(30);
  });

  test('未全部完成 → 拒绝', () => {
    const p = basePlayer();
    p.daily.tasks = { feed: 1, pet: 1 };
    expect(daily.tryClaimReward(p).success).toBe(false);
  });

  test('已领过当日奖励 → 拒绝', () => {
    const p = basePlayer();
    p.daily.tasks = { feed: 1, pet: 1, explore: 1 };
    p.daily.rewardClaimed = true;
    expect(daily.tryClaimReward(p).success).toBe(false);
  });
});

describe('listTasks', () => {
  test('返回 3 项任务及完成状态', () => {
    const p = basePlayer();
    p.daily.tasks = { feed: 1 };
    const list = daily.listTasks(p);
    expect(list.length).toBe(3);
    const feed = list.find(t => t.id === 'feed');
    expect(feed.done).toBe(true);
  });
});
