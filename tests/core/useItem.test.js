const { useItem } = require('../../miniprogram/core/useItem');
const inv = require('../../miniprogram/core/inventory');

function makeState(overrides = {}) {
  return {
    player: {
      currency: { beans: 0 },
      inventory: {
        foods: {}, medicines: {}, items: {},
        materials: { warm_stone: 1, leaf: 2, alien_spore: 1, rusted_key: 1, mutation_serum: 1 },
        mementos: []
      },
      flags: {},
      encyclopedia: { creatures: [], items: [], achievements: [] }
    },
    pet: {
      stage: 'larva',
      status: 'alive',
      level: 1,
      exp: 0,
      stats: { hunger: 50, energy: 50, health: 80 },
      cleanliness: 100,
      preferenceVector: { feast: 0, symbiosis: 0, mutation: 0 },
      diseases: [], buffs: [], daily: { feed: 0, pet: 0, play: 0 },
      ...overrides
    }
  };
}

describe('useItem · food_ingredient', () => {
  test('叶子直接喂 → 饱食 +5、库存 -1', () => {
    const s = makeState();
    const r = useItem(s.player, s.pet, 'leaf');
    expect(r.success).toBe(true);
    expect(s.pet.stats.hunger).toBe(55);
    expect(inv.count(s.player, 'materials', 'leaf')).toBe(1);
  });
});

describe('useItem · evolution_material', () => {
  test('异界孢子 → 偏好向量 mutation +1、饱食 +8、库存 -1', () => {
    const s = makeState();
    const r = useItem(s.player, s.pet, 'alien_spore');
    expect(r.success).toBe(true);
    expect(s.pet.preferenceVector.mutation).toBe(1);
    expect(s.pet.stats.hunger).toBe(58);
  });

  test('变异试剂 → mutation +5', () => {
    const s = makeState();
    useItem(s.player, s.pet, 'mutation_serum');
    expect(s.pet.preferenceVector.mutation).toBe(5);
  });
});

describe('useItem · key', () => {
  test('锈蚀的钥匙 → flag 解锁、库存 -1', () => {
    const s = makeState();
    const r = useItem(s.player, s.pet, 'rusted_key');
    expect(r.success).toBe(true);
    expect(s.player.flags.unlocked_secret_room).toBe(true);
    expect(inv.count(s.player, 'materials', 'rusted_key')).toBe(0);
  });
});

describe('useItem · curio', () => {
  test('温热的石头 → 触发事件，给奖励，进图鉴', () => {
    const s = makeState();
    const r = useItem(s.player, s.pet, 'warm_stone');
    expect(r.success).toBe(true);
    expect(r.event).toBeDefined();
    expect(s.player.encyclopedia.items).toContain('warm_stone');
  });
});

describe('useItem · crafted tools', () => {
  test('铁皮玩具 → 消耗道具并添加一次性玩耍 buff', () => {
    const s = makeState();
    s.player.inventory.items.tin_toy = 1;
    const r = useItem(s.player, s.pet, 'tin_toy');
    expect(r.success).toBe(true);
    expect(inv.count(s.player, 'items', 'tin_toy')).toBe(0);
    expect(s.pet.buffs).toContainEqual({ id: 'tin_toy', uses: 1 });
  });

  test('信号接收器 → 触发消息事件并解锁图鉴线索', () => {
    const s = makeState();
    s.player.inventory.items.signal_receiver = 1;
    const r = useItem(s.player, s.pet, 'signal_receiver');
    expect(r.success).toBe(true);
    expect(s.player.flags.heard_first_signal).toBe(true);
    expect(s.player.encyclopedia.items).toContain('whisper_record');
  });
});

describe('useItem · part', () => {
  test('零件单独使用 → 拒绝，提示去合成', () => {
    const s = makeState();
    s.player.inventory.materials.metal_part = 1;
    const r = useItem(s.player, s.pet, 'metal_part');
    expect(r.success).toBe(false);
    expect(r.message).toMatch(/合成/);
  });
});

describe('useItem · 库存校验', () => {
  test('没有该物品 → 拒绝', () => {
    const s = makeState();
    const r = useItem(s.player, s.pet, 'unknown_id');
    expect(r.success).toBe(false);
  });

  test('库存为 0 → 拒绝', () => {
    const s = makeState();
    s.player.inventory.materials = {};
    const r = useItem(s.player, s.pet, 'leaf');
    expect(r.success).toBe(false);
  });
});

describe('useItem · 沉睡 / 蛋阶段拦截', () => {
  test('沉睡态拒绝（除唤醒物品外）', () => {
    const s = makeState({ status: 'sleeping' });
    expect(useItem(s.player, s.pet, 'leaf').success).toBe(false);
  });

  test('蛋阶段拒绝', () => {
    const s = makeState({ stage: 'egg' });
    expect(useItem(s.player, s.pet, 'leaf').success).toBe(false);
  });
});
