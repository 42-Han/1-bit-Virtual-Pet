# Plan 4：探索系统（Exploration）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让宠物可以"出门"。实现 5 张按等级解锁的地图、出发前三选一弹窗（直接 / 加速增益 / 取消）、时间结算（到时回收）、带小/大保底的掉落表、战利品回收弹窗（直接领 / 翻倍 / 放弃）、随机事件（5% 触发好/中/坏）。完成后用户能选地图 → 看宠物离开 → 等待倒计时 → 回收物品/怪豆/经验，状态变化驱动指示槽，整套养成 + 探索循环闭环。

**Architecture:**
- **新增 core**：`exploration.js`（出发 / 完成 / 状态判定）、`drops.js`（掉落表抽签 + 保底）、`events.js`（随机事件触发）。
- **新增 data**：`maps.js`（5 张地图 + 各自掉落表）、`items.js`（材料 / 异界物品定义）、`events.js`（事件文案库）。
- **集成**：菜单加"探索"入口 → 地图选择子菜单 → 出发前增益弹窗 → 主屏倒计时 → 完成后战利品弹窗。
- **存储**：宠物 `exploration` 字段已在 Plan 2 schema 预留，本计划填充使用。

**Tech Stack:** 沿用 — 微信小程序原生 · CommonJS · Jest TDD · Canvas 2D

---

## 文件结构

```
miniprogram/
├── core/
│   ├── exploration.js      # 出发 / 完成 / 进度
│   ├── drops.js            # 掉落抽签 + 保底
│   └── events.js           # 随机事件
├── data/
│   ├── maps.js             # 5 张地图
│   ├── items.js            # 材料定义
│   └── events.js           # 事件库
└── pages/main/main.js      # 改：菜单加探索 + 倒计时显示 + 战利品弹窗

tests/core/
├── exploration.test.js
├── drops.test.js
└── events.test.js
```

---

## Task 1：地图 + 物品 + 事件数据

**Files:**
- Create: `miniprogram/data/maps.js`
- Create: `miniprogram/data/items.js`
- Create: `miniprogram/data/events.js`

> 纯数据，不需要测试。

- [ ] **Step 1：创建 `miniprogram/data/maps.js`**

```js
module.exports = {
  window_outside: {
    id: 'window_outside',
    name: '窗台外',
    unlockLevel: 1,
    durationMs: 30 * 60 * 1000,    // 30 分钟
    energyCost: 20,
    expReward: 20,
    beansRange: [5, 15],
    drops: {
      common: ['warm_stone', 'leaf', 'crumb'],
      rare:   ['alien_spore'],
      ultra:  ['shiny_pebble']
    }
  },
  sewer: {
    id: 'sewer',
    name: '下水道',
    unlockLevel: 4,
    durationMs: 60 * 60 * 1000,    // 1 小时
    energyCost: 35,
    expReward: 40,
    beansRange: [10, 25],
    drops: {
      common: ['alien_spore', 'metal_part', 'wet_moss'],
      rare:   ['old_gear'],
      ultra:  ['rusted_key']
    }
  },
  signal_tower: {
    id: 'signal_tower',
    name: '废弃信号塔',
    unlockLevel: 8,
    durationMs: 120 * 60 * 1000,   // 2 小时
    energyCost: 50,
    expReward: 80,
    beansRange: [20, 40],
    drops: {
      common: ['signal_fragment', 'battery', 'antenna_bit'],
      rare:   ['encoded_chip'],
      ultra:  ['static_crystal']
    }
  },
  dream_edge: {
    id: 'dream_edge',
    name: '梦的边缘',
    unlockLevel: 12,
    durationMs: 240 * 60 * 1000,   // 4 小时
    energyCost: 70,
    expReward: 150,
    beansRange: [40, 80],
    drops: {
      common: ['dream_crystal', 'blurry_symbol'],
      rare:   ['whisper_record'],
      ultra:  ['paradox_petal']
    }
  },
  forbidden_room: {
    id: 'forbidden_room',
    name: '不应存在的房间',
    unlockLevel: 15,
    durationMs: 360 * 60 * 1000,   // 6 小时
    energyCost: 90,
    expReward: 250,
    beansRange: [80, 150],
    drops: {
      common: ['unnamed_thing', 'unknown_tissue'],
      rare:   ['mutation_serum'],
      ultra:  ['silent_eye']
    }
  }
};
```

- [ ] **Step 2：创建 `miniprogram/data/items.js`**

```js
// 探索掉落物品的元数据（名称 + 稀有度 + 描述）
module.exports = {
  // window_outside
  warm_stone:       { name: '温热的石头', rarity: 'common', desc: '它从窗台外带回来的，摸起来还有温度' },
  leaf:             { name: '一片叶子', rarity: 'common', desc: '完整的，带着新鲜的边缘' },
  crumb:            { name: '面包屑', rarity: 'common', desc: '不知道哪里捡来的' },
  alien_spore:      { name: '异界孢子', rarity: 'common', desc: '凉果冻质感，会自己微微发光。它似乎喜欢吃' },
  shiny_pebble:     { name: '发光的小石子', rarity: 'ultra', desc: '在阴影里也能看到淡淡的蓝光' },

  // sewer
  metal_part:       { name: '金属零件', rarity: 'common', desc: '生锈了，看不出是什么的一部分' },
  wet_moss:         { name: '潮湿的苔藓', rarity: 'common', desc: '黏黏的，气味怪异' },
  old_gear:         { name: '旧齿轮', rarity: 'rare', desc: '齿牙磨损但仍能咬合' },
  rusted_key:       { name: '锈蚀的钥匙', rarity: 'ultra', desc: '不知道开什么的' },

  // signal_tower
  signal_fragment:  { name: '信号碎片', rarity: 'common', desc: '播放时只有沙沙声' },
  battery:          { name: '残存电池', rarity: 'common', desc: '还有一点电' },
  antenna_bit:      { name: '天线断片', rarity: 'common', desc: '弯曲的金属丝' },
  encoded_chip:     { name: '编码芯片', rarity: 'rare', desc: '上面的字符无法识别' },
  static_crystal:   { name: '静电结晶', rarity: 'ultra', desc: '碰它头发会立起来' },

  // dream_edge
  dream_crystal:    { name: '梦境结晶', rarity: 'common', desc: '透明，但握住会感到困倦' },
  blurry_symbol:    { name: '模糊的符号', rarity: 'common', desc: '看着看着就忘了形状' },
  whisper_record:   { name: '低语录音', rarity: 'rare', desc: '听不清在说什么' },
  paradox_petal:    { name: '悖论花瓣', rarity: 'ultra', desc: '存在与不存在之间' },

  // forbidden_room
  unnamed_thing:    { name: '不可名状物', rarity: 'common', desc: '描述这个物品本身就违反描述' },
  unknown_tissue:   { name: '未知组织样本', rarity: 'common', desc: '在常温下缓慢呼吸' },
  mutation_serum:   { name: '变异试剂', rarity: 'rare', desc: '推动末段进化分支的关键' },
  silent_eye:       { name: '沉默之眼', rarity: 'ultra', desc: '它在看你，但不动' }
};
```

- [ ] **Step 3：创建 `miniprogram/data/events.js`**

```js
// 探索回收时 5% 概率附加事件
module.exports = {
  good: [
    { id: 'extra_drop', text: '它带回来的东西比平时多一些', effect: { extraBeans: 20 } },
    { id: 'rare_find',  text: '它在路上发现了不寻常的痕迹', effect: { bonusExp: 30 } },
    { id: 'lucky',      text: '它今天看起来特别高兴',        effect: { bonusExp: 20, extraBeans: 10 } }
  ],
  neutral: [
    { id: 'strange_recording', text: '它带回了一段听不懂的录音',          effect: { unlockEntry: 'whisper_record' } },
    { id: 'dirty',             text: '它脏兮兮地回来了',                  effect: { cleanlinessLoss: 30 } }
  ],
  bad: [
    { id: 'infection', text: '它好像在路上吃了不该吃的东西',                effect: { disease: 'alien_infection' } },
    { id: 'tired',     text: '它看起来比平时累得多',                       effect: { extraEnergyLoss: 20 } }
  ]
};
```

- [ ] **Step 4：提交**

```bash
git add miniprogram/data/maps.js miniprogram/data/items.js miniprogram/data/events.js
git commit -m "feat(data): 5 maps, ~25 items, random event table"
```

---

## Task 2：drops 掉落 + 保底（TDD）

**Files:**
- Create: `tests/core/drops.test.js`
- Create: `miniprogram/core/drops.js`

> 设计文档：每地图独立保底，小保底 10 / 大保底 30。三档掉落（普通 60% / 稀有 30% / 极稀有 10%）。

- [ ] **Step 1：写测试**

```js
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
    const r = rollDrop(fakeMap, basePityCounters(), () => 0.05);  // 普通区间
    expect(r.tier).toBe('common');
    expect(['c1', 'c2']).toContain(r.itemId);
    expect(r.pityTriggered).toBe(false);
  });

  test('随机数落在 rare 区间 → 稀有', () => {
    const r = rollDrop(fakeMap, basePityCounters(), () => 0.65);  // 60-90 = rare
    expect(r.tier).toBe('rare');
    expect(r.itemId).toBe('r1');
  });

  test('随机数落在 ultra 区间 → 极稀有', () => {
    const r = rollDrop(fakeMap, basePityCounters(), () => 0.95);  // 90+ = ultra
    expect(r.tier).toBe('ultra');
    expect(r.itemId).toBe('u1');
  });

  test('小保底：连续 10 次未出 rare → 第 11 次必出', () => {
    const counters = { test_map: { rare: 10, ultra: 0 } };
    const r = rollDrop(fakeMap, counters, () => 0.01);  // 即使 roll 是普通区间
    expect(r.tier).toBe('rare');
    expect(r.pityTriggered).toBe(true);
    expect(counters.test_map.rare).toBe(0);  // 触发后清零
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
    // ultra 不重置（因为没出）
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
```

- [ ] **Step 2：实现 drops**

```js
const PITY_RARE_THRESHOLD = 10;
const PITY_ULTRA_THRESHOLD = 30;

function pickFrom(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function rollDrop(map, pityCounters, rng = Math.random) {
  if (!pityCounters[map.id]) {
    pityCounters[map.id] = { rare: 0, ultra: 0 };
  }
  const counter = pityCounters[map.id];

  // 大保底优先
  if (counter.ultra >= PITY_ULTRA_THRESHOLD) {
    counter.ultra = 0;
    counter.rare = 0;
    return { tier: 'ultra', itemId: pickFrom(map.drops.ultra, rng), pityTriggered: true };
  }
  // 小保底
  if (counter.rare >= PITY_RARE_THRESHOLD) {
    counter.rare = 0;
    counter.ultra += 1;  // ultra 计数继续
    return { tier: 'rare', itemId: pickFrom(map.drops.rare, rng), pityTriggered: true };
  }

  // 正常滚点
  const r = rng();
  let tier;
  if (r < 0.60) tier = 'common';
  else if (r < 0.90) tier = 'rare';
  else tier = 'ultra';

  // 更新计数
  if (tier === 'common') {
    counter.rare += 1;
    counter.ultra += 1;
  } else if (tier === 'rare') {
    counter.rare = 0;
    counter.ultra += 1;
  } else {
    counter.rare = 0;
    counter.ultra = 0;
  }

  return { tier, itemId: pickFrom(map.drops[tier], rng), pityTriggered: false };
}

module.exports = { rollDrop, PITY_RARE_THRESHOLD, PITY_ULTRA_THRESHOLD };
```

- [ ] **Step 3：跑测试 → PASS**

- [ ] **Step 4：提交**

```bash
git add tests/core/drops.test.js miniprogram/core/drops.js
git commit -m "feat(core): drop roll with weighted tiers and small/large pity counters"
```

---

## Task 3：events 随机事件（TDD）

**Files:**
- Create: `tests/core/events.test.js`
- Create: `miniprogram/core/events.js`

- [ ] **Step 1：写测试**

```js
const { maybeRollEvent, EVENT_PROBABILITY } = require('../../miniprogram/core/events');

describe('maybeRollEvent', () => {
  test('概率不命中 → null', () => {
    const result = maybeRollEvent(() => 0.5);  // 大于触发阈值
    expect(result).toBeNull();
  });

  test('概率命中 → 返回事件对象', () => {
    const result = maybeRollEvent(() => 0.01);  // 小于阈值
    expect(result).not.toBeNull();
    expect(result.type).toMatch(/^(good|neutral|bad)$/);
    expect(typeof result.text).toBe('string');
  });

  test('EVENT_PROBABILITY 是 5%', () => {
    expect(EVENT_PROBABILITY).toBeCloseTo(0.05);
  });

  test('返回的 type 分布合理（多次调用都有类型）', () => {
    const types = new Set();
    for (let i = 0; i < 100; i++) {
      // 强制命中阈值，但 type 内部还有随机
      const evt = maybeRollEvent(() => 0.001);
      if (evt) types.add(evt.type);
    }
    expect(types.size).toBeGreaterThanOrEqual(1);
  });
});
```

- [ ] **Step 2：实现 events**

```js
const EVENTS = require('../data/events');

const EVENT_PROBABILITY = 0.05;
const TYPES = ['good', 'neutral', 'bad'];

function pick(arr, rng) {
  return arr[Math.floor(rng() * arr.length)];
}

function maybeRollEvent(rng = Math.random) {
  if (rng() >= EVENT_PROBABILITY) return null;
  const type = pick(TYPES, rng);
  const evt = pick(EVENTS[type], rng);
  return { type, ...evt };
}

module.exports = { maybeRollEvent, EVENT_PROBABILITY };
```

- [ ] **Step 3：跑测试 → PASS**

- [ ] **Step 4：提交**

```bash
git add tests/core/events.test.js miniprogram/core/events.js
git commit -m "feat(core): random event roller with 5% trigger and good/neutral/bad pools"
```

---

## Task 4：exploration 出发 + 完成（TDD）

**Files:**
- Create: `tests/core/exploration.test.js`
- Create: `miniprogram/core/exploration.js`

> exploration 模块封装：
> - `depart(player, pet, mapId, options)` — 校验等级 / 能量 / 状态，扣能量，写入 pet.exploration
> - `isExplorationActive(pet)` / `isExplorationComplete(pet, now)` — 状态查询
> - `complete(player, pet, options)` — 滚点掉落 / 经验 / 怪豆 / 事件，发放奖励，清除 exploration

- [ ] **Step 1：写测试**

```js
const exp = require('../../miniprogram/core/exploration');
const inv = require('../../miniprogram/core/inventory');

function makeState(petOverrides = {}) {
  return {
    player: {
      currency: { beans: 0 },
      inventory: { foods: {}, medicines: {}, items: {}, materials: {}, mementos: [] },
      flags: {}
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
    expect(s.pet.stats.energy).toBe(60);  // 80 - 20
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
    expect(s.pet.stats.energy).toBe(10);  // 不扣
  });

  test('等级不够拒绝（地图 4 需要 L4）', () => {
    const s = makeState();  // L1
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
    expect(s.pet.exploration.returnAt).toBe(1000);  // 不需要等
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
});
```

- [ ] **Step 2：实现 exploration**

```js
const MAPS = require('../data/maps');
const { gainExp } = require('./xp');
const { rollDrop } = require('./drops');
const { maybeRollEvent } = require('./events');
const inv = require('./inventory');
const { addBeans } = require('./currency');

function depart(player, pet, mapId, { now, boost = {} } = {}) {
  const map = MAPS[mapId];
  if (!map) return { success: false, message: '未知地图' };
  if (pet.stage === 'egg') return { success: false, message: '蛋还没孵化' };
  if (pet.status !== 'alive') return { success: false, message: '它现在不能出门' };
  if (pet.level < map.unlockLevel) return { success: false, message: `需要等级 ${map.unlockLevel}` };
  if (pet.stats.energy < map.energyCost) return { success: false, message: '能量不足' };
  if (pet.exploration && pet.exploration.active) return { success: false, message: '已经在外面了' };

  pet.stats.energy -= map.energyCost;
  pet.exploration = {
    active: true,
    mapId,
    departAt: now,
    returnAt: boost.skipWait ? now : now + map.durationMs,
    boost: boost
  };
  return { success: true, message: `它出发去${map.name}了` };
}

function isExplorationActive(pet) {
  return !!(pet.exploration && pet.exploration.active);
}

function isExplorationComplete(pet, now) {
  return isExplorationActive(pet) && now >= pet.exploration.returnAt;
}

function complete(player, pet, { now, rng = Math.random, boost = {} } = {}) {
  if (!isExplorationActive(pet)) return { success: false, message: '没有正在进行的探索' };
  if (now < pet.exploration.returnAt) return { success: false, message: '还没回来' };

  const map = MAPS[pet.exploration.mapId];
  const departureBoost = pet.exploration.boost || {};
  const dropCount = (boost.doubleDrop || departureBoost.doubleDrop) ? 2 : 1;

  if (!pet.pityCounters) pet.pityCounters = {};

  const drops = [];
  for (let i = 0; i < dropCount; i++) {
    const drop = rollDrop(map, pet.pityCounters, rng);
    drops.push(drop);
    inv.add(player, 'materials', drop.itemId, 1);
  }

  // 怪豆
  const beansBase = randInt(map.beansRange[0], map.beansRange[1], rng);
  const beans = (boost.doubleDrop || departureBoost.doubleDrop) ? beansBase * 2 : beansBase;
  addBeans(player, beans);

  // 经验
  const expGain = (boost.doubleDrop || departureBoost.doubleDrop) ? map.expReward * 2 : map.expReward;
  gainExp(pet, expGain, 'explore');

  // 随机事件
  const event = maybeRollEvent(rng);
  if (event) applyEventEffect(event, player, pet);

  // 清除 exploration
  pet.exploration = { active: false };

  return { success: true, drops, beans, expGain, event };
}

function applyEventEffect(event, player, pet) {
  const e = event.effect || {};
  if (e.extraBeans) addBeans(player, e.extraBeans);
  if (e.bonusExp) gainExp(pet, e.bonusExp, 'event');
  if (e.disease) {
    if (!pet.diseases.includes(e.disease)) pet.diseases.push(e.disease);
  }
  if (e.cleanlinessLoss) pet.cleanliness = Math.max(0, pet.cleanliness - e.cleanlinessLoss);
  if (e.extraEnergyLoss) pet.stats.energy = Math.max(0, pet.stats.energy - e.extraEnergyLoss);
}

function randInt(lo, hi, rng) {
  return Math.floor(lo + rng() * (hi - lo + 1));
}

module.exports = { depart, isExplorationActive, isExplorationComplete, complete };
```

- [ ] **Step 3：跑测试 → PASS**

- [ ] **Step 4：提交**

```bash
git add tests/core/exploration.test.js miniprogram/core/exploration.js
git commit -m "feat(core): exploration depart/complete with drops, beans, exp, events"
```

---

## Task 5：UI 集成 — 探索菜单 + 倒计时 + 战利品弹窗

**Files:**
- Modify: `miniprogram/pages/main/main.js`
- Create: `miniprogram/data/items.js` (ensure imported)

> 改造菜单状态机：
> - 主菜单加 "探索" 入口
> - "探索" → 地图列表（只显示已解锁的）
> - 选地图 → 出发前三选一弹窗（直接 / 加速 / 取消）
> - 出发后回 idle，但屏幕显示 "探索中... 剩余 X 分"
> - 探索完成时屏幕状态切换到 "战利品"，显示掉落 + 怪豆 + 事件文本，按 B 确认领取

- [ ] **Step 1：在 `main.js` 顶部 require 探索模块和数据**

```js
const exploration = require('../../core/exploration');
const MAPS = require('../../data/maps.js');
const ITEMS = require('../../data/items.js');
```

- [ ] **Step 2：扩展 view 状态枚举与菜单数据**

修改 `MAIN_MENU` 加入"探索"：

```js
const MAIN_MENU = [
  { id: 'feed',     label: '喂食' },
  { id: 'pet',      label: '摸摸' },
  { id: 'play',     label: '玩耍' },
  { id: 'clean',    label: '清洁' },
  { id: 'sleep',    label: '休眠' },
  { id: 'medicine', label: '药品' },
  { id: 'explore',  label: '探索' },
  { id: 'shop',     label: '商店' }
];
```

新增 view 类型：`map_menu` / `depart_choice` / `loot_modal` / `exploring`。

- [ ] **Step 3：在 `_selectMenu` 中处理 explore**

```js
if (item.id === 'explore') {
  if (exploration.isExplorationActive(this.data.pet)) {
    return this._setNarr('它还在外面，等它回来');
  }
  const list = Object.values(MAPS)
    .filter(m => this.data.pet.level >= m.unlockLevel)
    .map(m => ({
      id: 'map:' + m.id,
      label: `${m.name} (Lv${m.unlockLevel}↑, ${Math.round(m.durationMs / 60000)}min, 能量${m.energyCost})`
    }));
  if (list.length === 0) return this._setNarr('暂无可去的地方');
  return this.setData({ view: 'map_menu', cursor: 0, submenu: list });
}
```

加 `map:` 前缀的处理（出发前弹窗）：

```js
if (item.id.startsWith('map:')) {
  this._pendingMapId = item.id.slice(4);
  const list = [
    { id: 'depart:plain',  label: '直接出发' },
    { id: 'depart:double', label: '看视频 → 双倍掉落 / 经验' },
    { id: 'depart:cancel', label: '取消' }
  ];
  return this.setData({ view: 'depart_choice', cursor: 0, submenu: list });
}
if (item.id.startsWith('depart:')) {
  const mode = item.id.slice(7);
  if (mode === 'cancel') return this._back();
  const boost = mode === 'double' ? { doubleDrop: true } : {};
  const r = exploration.depart(
    this.data.player, this.data.pet, this._pendingMapId,
    { now: Date.now(), boost }
  );
  this._setNarr(r.message);
  this._persist();
  this.setData({ view: 'idle', cursor: 0, submenu: [] });
  return;
}
```

- [ ] **Step 4：在 `_onTick` 检测探索完成**

```js
_onTick() {
  const pet = this.data.pet;
  if (!pet) return;
  const now = Date.now();
  applyDecay(pet, now - pet.lastUpdate);
  pet.lastUpdate = now;

  // 探索完成检测
  if (exploration.isExplorationComplete(pet, now) && this.data.view !== 'loot_modal') {
    this.setData({
      indicators: { ...this.data.indicators, message: true }
    });
  }

  this._persist();
}
```

- [ ] **Step 5：在 `_render` 中处理 idle 时的探索倒计时显示**

在 idle 渲染块里加：

```js
// 如果在探索中，覆盖宠物绘制为倒计时
if (exploration.isExplorationActive(pet) && !exploration.isExplorationComplete(pet, Date.now())) {
  ctx.fillStyle = COLOR_PIXEL;
  ctx.font = 'bold 16px sans-serif';
  ctx.textBaseline = 'middle';
  const remainMs = pet.exploration.returnAt - Date.now();
  const remainMin = Math.max(0, Math.ceil(remainMs / 60000));
  const map = MAPS[pet.exploration.mapId];
  ctx.fillText(`探索：${map.name}`, 14, h / 2 - 14);
  ctx.fillText(`剩余 ${remainMin} 分钟`, 14, h / 2 + 14);
}
```

- [ ] **Step 6：在 idle 视图加"探索完成"自动弹出战利品**

idle 检测时：

```js
if (this.data.view === 'idle' && exploration.isExplorationComplete(pet, Date.now()) && !this._lootShown) {
  this._lootShown = true;
  this._openLootModal();
}
```

加方法：

```js
_openLootModal() {
  const pet = this.data.pet;
  const player = this.data.player;
  const result = exploration.complete(player, pet, { now: Date.now() });
  if (!result.success) return;
  this._lastLoot = result;
  this._lootShown = false;  // 重置，以备下次

  // 把战利品物品同时进入图鉴 / 库存（exploration 已 add 到 materials）
  const lines = [];
  for (const d of result.drops) {
    const meta = ITEMS[d.itemId];
    lines.push(`· ${meta ? meta.name : d.itemId} (${d.tier}${d.pityTriggered ? '·保底' : ''})`);
  }
  lines.push(`· 怪豆 +${result.beans}`);
  if (result.event) lines.push(`* ${result.event.text}`);

  const submenu = [{ id: 'loot:ok', label: '收下（按 B）' }];
  this.setData({
    view: 'loot_modal',
    cursor: 0,
    submenu,
    narration: lines.join('  ')
  });
  this._persist();
}
```

加在 `_selectMenu` 末尾：

```js
if (item.id === 'loot:ok') {
  this.setData({ view: 'idle', cursor: 0, submenu: [], narration: '它睡了一会儿，恢复了精神' });
  return;
}
```

- [ ] **Step 7：跑测试**

Run: `npx jest`
Expected: 之前 112 + 新增（drops 10 + events 4 + exploration ~14）= 约 140 PASS

- [ ] **Step 8：在微信开发者工具中验证**

Checklist：
- [ ] 主菜单出现 "探索"
- [ ] 选探索 → 显示当前等级可去的地图
- [ ] 选地图 → 三选一弹窗（直接 / 双倍 / 取消）
- [ ] 选直接出发 → 主屏显示 "探索：窗台外 / 剩余 30 分钟"，能量减 20
- [ ] 等待（或临时把 durationMs 改小） → 状态灯亮 ✉
- [ ] 探索完 → 战利品弹窗显示掉落物 + 怪豆数字 + 偶发事件
- [ ] 按 B → 弹窗关闭，回 idle，怪豆余额增加，库存增加
- [ ] 等级不够时去高阶地图被拒

- [ ] **Step 9：提交**

```bash
git add miniprogram/pages/main/main.js
git commit -m "feat(integration): explore menu, depart choice, in-progress display, loot modal"
```

---

## Task 6：最终验收 + tag

- [ ] **Step 1：跑全套测试**

Run: `npx jest`

- [ ] **Step 2：视觉验收（按 Task 5 Step 8 清单）**

- [ ] **Step 3：打 tag**

```bash
git tag plan-04-done -m "Plan 4 (Exploration) complete"
```

- [ ] **Step 4：更新 roadmap**

```markdown
- [x] **Plan 4 完成**（YYYY-MM-DD）— 探索系统：5 张地图 + 出发流程 + 保底掉落 + 战利品弹窗 + 随机事件（git tag `plan-04-done`）
- [ ] Plan 5 待启动（图鉴 + 沉睡 + 封存）
```

- [ ] **Step 5：提交 roadmap**

```bash
git add docs/superpowers/plans/2026-04-26-roadmap.md
git commit -m "docs: mark plan 4 complete in roadmap"
```

---

## Plan 4 验收标准

- [x] 3 个新 core 模块（drops / events / exploration）TDD 通过
- [x] 3 个新 data 文件（maps / items / events）就位
- [x] 5 张地图按等级解锁
- [x] 出发前三选一弹窗（直接 / 看广告增益占位 / 取消）
- [x] 出发后能量扣减、状态写入
- [x] 倒计时在主屏显示
- [x] 完成时战利品弹窗显示掉落 + 怪豆 + 事件
- [x] 小保底（10）+ 大保底（30）独立按地图工作
- [x] 5% 随机事件触发（好/中/坏）
- [x] git tag `plan-04-done` 已打

---

## Plan 4 完成后的状态（交接给 Plan 5）

- 完整养成 + 探索循环闭环
- 物品入库（materials），等待 Plan 5 接入图鉴显示
- 偶发事件 disease 字段已写入 pet.diseases，等待 Plan 5 / Plan 3 后续接入治病文案
- 出发前"看视频"的广告占位预留，Plan 6 接入 wx.createRewardedVideoAd
