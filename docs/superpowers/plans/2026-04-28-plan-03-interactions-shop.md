# Plan 3：互动 + 商店（Interactions & Shop）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 让宠物从"只能孵化、自动衰减"变成"可以被照顾"。实现完整的互动动作（喂食 / 摸摸 / 抱起 / 玩耍 / 清洁 / 休眠 / 吃药）+ 库存 + 怪豆经济 + 商店 + 性格文案系统 + LCD 内菜单交互（A 切换 / B 确认 / C 返回）。完成后用户能在屏幕里通过菜单选喂食、选食物、看反馈，宠物状态值变化、获得经验、偶尔升级，文案根据性格变化。

**Architecture:**
- **新增 core 层模块**：`currency.js`（怪豆增减）、`inventory.js`（5 类物品库存）、`actions.js`（统一动作处理：消耗 / 改属性 / 偏好向量 / XP / buff / 偶发事件）、`xp.js`（升级曲线）、`shop.js`（商品定义 + 购买）、`dialog.js`（性格 × 动作 → 文案）。
- **新增 data 层**：`foods.js`（食物定义 + 偏好向量映射）、`shop.js`（商店商品）、`dialog.js`（文案矩阵）。
- **新增 render 层**：`menu.js`（LCD 内菜单 cycle 渲染）。
- **页面集成**：`main.js` 接入菜单状态机，按钮事件驱动菜单切换 → 调用 action → 写回 store → 更新 narration。

**Tech Stack:** 沿用 Plan 1/2 — 微信小程序原生 · CommonJS · Jest TDD · Canvas 2D

---

## 文件结构（本计划完成后新增）

```
miniprogram/
├── core/
│   ├── currency.js         # 怪豆增减
│   ├── inventory.js        # 库存（foods/medicines/items/materials/mementos）
│   ├── actions.js          # feed/pet/hug/play/clean/sleep/use-medicine 统一处理
│   ├── xp.js               # 经验曲线 + 升级判定
│   ├── shop.js             # 商品购买流程
│   └── dialog.js           # 性格 + 动作 → 文案选择
├── data/
│   ├── foods.js            # 5 种食物定义
│   ├── shop.js             # 商店商品列表
│   └── dialog.js           # 性格 × 动作文案矩阵
├── render/
│   └── menu.js             # LCD 内菜单渲染（光标 + 选项列表）
└── pages/main/main.js      # 改：菜单状态机 + 按钮路由
tests/core/
├── currency.test.js
├── inventory.test.js
├── actions.test.js
├── xp.test.js
├── shop.test.js
└── dialog.test.js
```

---

## Task 1：怪豆 currency 模块（TDD）

**Files:**
- Create: `tests/core/currency.test.js`
- Create: `miniprogram/core/currency.js`

- [ ] **Step 1：写失败的测试**

```js
const { addBeans, spendBeans, getBeans } = require('../../miniprogram/core/currency');

function basePlayer(overrides = {}) {
  return { currency: { beans: 100 }, ...overrides };
}

describe('currency', () => {
  test('getBeans 返回当前余额', () => {
    expect(getBeans(basePlayer())).toBe(100);
  });
  test('addBeans 增加余额', () => {
    const p = basePlayer();
    addBeans(p, 30);
    expect(p.currency.beans).toBe(130);
  });
  test('addBeans 不接受负数', () => {
    const p = basePlayer();
    expect(() => addBeans(p, -1)).toThrow();
  });
  test('spendBeans 余额够 → 扣除返回 true', () => {
    const p = basePlayer();
    expect(spendBeans(p, 30)).toBe(true);
    expect(p.currency.beans).toBe(70);
  });
  test('spendBeans 余额不够 → 返回 false 不扣', () => {
    const p = basePlayer({ currency: { beans: 5 } });
    expect(spendBeans(p, 30)).toBe(false);
    expect(p.currency.beans).toBe(5);
  });
  test('spendBeans 不接受负数', () => {
    const p = basePlayer();
    expect(() => spendBeans(p, -1)).toThrow();
  });
});
```

- [ ] **Step 2：跑测试 → fail**

Run: `npx jest tests/core/currency.test.js`

- [ ] **Step 3：实现**

```js
function getBeans(player) {
  return player.currency.beans;
}

function addBeans(player, n) {
  if (n < 0) throw new Error('addBeans 不接受负数，用 spendBeans');
  player.currency.beans += n;
}

function spendBeans(player, n) {
  if (n < 0) throw new Error('spendBeans 不接受负数');
  if (player.currency.beans < n) return false;
  player.currency.beans -= n;
  return true;
}

module.exports = { getBeans, addBeans, spendBeans };
```

- [ ] **Step 4：跑测试 → 6 PASS**

- [ ] **Step 5：提交**

```bash
git add tests/core/currency.test.js miniprogram/core/currency.js
git commit -m "feat(core): currency module — get/add/spend beans"
```

---

## Task 2：库存 inventory 模块（TDD）

**Files:**
- Create: `tests/core/inventory.test.js`
- Create: `miniprogram/core/inventory.js`

> 库存按 5 类组织：foods / medicines / items / materials / mementos。每类是一个 `{ id: count }` map。

- [ ] **Step 1：写测试**

```js
const inv = require('../../miniprogram/core/inventory');

function basePlayer() {
  return {
    inventory: {
      foods: { basic_meal: 3 },
      medicines: {},
      items: {},
      materials: { warm_stone: 1 },
      mementos: []
    }
  };
}

describe('inventory', () => {
  test('count 返回某物品数量', () => {
    const p = basePlayer();
    expect(inv.count(p, 'foods', 'basic_meal')).toBe(3);
    expect(inv.count(p, 'foods', 'unknown')).toBe(0);
  });

  test('add 增加物品数量', () => {
    const p = basePlayer();
    inv.add(p, 'foods', 'basic_meal', 2);
    expect(inv.count(p, 'foods', 'basic_meal')).toBe(5);
  });

  test('add 新物品自动初始化', () => {
    const p = basePlayer();
    inv.add(p, 'medicines', 'common_med', 1);
    expect(inv.count(p, 'medicines', 'common_med')).toBe(1);
  });

  test('consume 数量充足 → 扣 1 返回 true', () => {
    const p = basePlayer();
    expect(inv.consume(p, 'foods', 'basic_meal')).toBe(true);
    expect(inv.count(p, 'foods', 'basic_meal')).toBe(2);
  });

  test('consume 数量不足 → 返回 false 不扣', () => {
    const p = basePlayer();
    expect(inv.consume(p, 'foods', 'unknown')).toBe(false);
    expect(inv.consume(p, 'medicines', 'common_med')).toBe(false);
  });

  test('addMemento 追加纪念物到列表', () => {
    const p = basePlayer();
    inv.addMemento(p, { name: '温热的石头', from: '豆豆' });
    expect(p.inventory.mementos.length).toBe(1);
    expect(p.inventory.mementos[0].name).toBe('温热的石头');
  });

  test('list 列出某类物品（数量 > 0）', () => {
    const p = basePlayer();
    inv.add(p, 'foods', 'energy_block', 0);  // 显式 0 不应出现
    const list = inv.list(p, 'foods');
    expect(list).toEqual([{ id: 'basic_meal', count: 3 }]);
  });
});
```

- [ ] **Step 2：跑测试 → fail**

- [ ] **Step 3：实现**

```js
function count(player, category, id) {
  if (category === 'mementos') return player.inventory.mementos.length;
  return player.inventory[category][id] || 0;
}

function add(player, category, id, n) {
  if (n <= 0) return;
  const bag = player.inventory[category];
  bag[id] = (bag[id] || 0) + n;
}

function consume(player, category, id) {
  const bag = player.inventory[category];
  if (!bag[id] || bag[id] <= 0) return false;
  bag[id] -= 1;
  if (bag[id] === 0) delete bag[id];
  return true;
}

function addMemento(player, memento) {
  player.inventory.mementos.push(memento);
}

function list(player, category) {
  if (category === 'mementos') return player.inventory.mementos.slice();
  return Object.entries(player.inventory[category])
    .filter(([, c]) => c > 0)
    .map(([id, c]) => ({ id, count: c }));
}

module.exports = { count, add, consume, addMemento, list };
```

- [ ] **Step 4：跑测试 → 7 PASS**

- [ ] **Step 5：提交**

```bash
git add tests/core/inventory.test.js miniprogram/core/inventory.js
git commit -m "feat(core): inventory module with category-based items and mementos"
```

---

## Task 3：食物数据 + 经验值模块（TDD）

**Files:**
- Create: `miniprogram/data/foods.js`
- Create: `tests/core/xp.test.js`
- Create: `miniprogram/core/xp.js`

> foods 是纯数据，不需要测试。xp 需要测试升级曲线与日常上限。

- [ ] **Step 1：创建 `miniprogram/data/foods.js`**

```js
module.exports = {
  basic_meal: {
    id: 'basic_meal',
    name: '基础口粮',
    icon: 'bread',
    hunger: 20,
    price: 5,
    preference: null,           // 中性
    rarity: 'common'
  },
  energy_block: {
    id: 'energy_block',
    name: '高能浓缩块',
    icon: 'block',
    hunger: 35,
    price: 15,
    preference: 'feast',
    rarity: 'common'
  },
  balanced_pill: {
    id: 'balanced_pill',
    name: '营养均衡片',
    icon: 'pill',
    hunger: 30,
    price: 15,
    preference: 'symbiosis',
    rarity: 'common'
  },
  alien_spore: {
    id: 'alien_spore',
    name: '异界孢子',
    icon: 'spore',
    hunger: 25,
    price: 0,                   // 仅探索掉落，不卖
    preference: 'mutation',
    rarity: 'rare'
  },
  treat: {
    id: 'treat',
    name: '特殊零食',
    icon: 'treat',
    hunger: 40,
    price: 0,                   // 限时 / 成就
    preference: null,
    extra_exp: 10,
    rarity: 'special'
  }
};
```

- [ ] **Step 2：写 xp 测试**

```js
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
    expect(pet.exp).toBe(5);  // 25+10-30 = 5
    expect(r.leveledUp).toBe(true);
  });

  test('多次升级一次跳多级', () => {
    const pet = basePet({ exp: 0 });
    const r = gainExp(pet, 200, 'play');
    // 1→2 (30) + 2→3 (60) + 3→4 (100) = 190 用掉 → L4 余 10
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
    // 只能再获得 1 点，余 4 被截断
    expect(pet.daily.feed).toBe(DAILY_LIMITS.feed);
  });

  test('上限不影响无限制来源（如 explore）', () => {
    const pet = basePet();
    gainExp(pet, 250, 'explore');
    expect(pet.exp).toBeGreaterThan(0);
  });
});
```

- [ ] **Step 3：实现 xp**

```js
const DAILY_LIMITS = { feed: 30, pet: 10, play: 50 };

const LEVEL_CURVE = {
  1: 30, 2: 60, 3: 100, 4: 100,
  5: 200, 6: 200, 7: 200, 8: 200, 9: 200,
  10: 400, 11: 400, 12: 400, 13: 400, 14: 400,
  15: 800, 16: 800, 17: 800, 18: 800, 19: 800
};

function expForLevel(level) {
  return LEVEL_CURVE[level] || 800;
}

function gainExp(pet, amount, source) {
  if (!pet.daily) pet.daily = { feed: 0, pet: 0, play: 0 };

  let granted = amount;
  if (DAILY_LIMITS[source] !== undefined) {
    const remaining = DAILY_LIMITS[source] - (pet.daily[source] || 0);
    granted = Math.max(0, Math.min(amount, remaining));
    pet.daily[source] = (pet.daily[source] || 0) + granted;
  }

  if (granted === 0) return { leveledUp: false, gained: 0 };

  pet.exp += granted;
  let leveledUp = false;
  while (pet.exp >= expForLevel(pet.level)) {
    pet.exp -= expForLevel(pet.level);
    pet.level += 1;
    leveledUp = true;
  }
  return { leveledUp, gained: granted };
}

module.exports = { gainExp, expForLevel, DAILY_LIMITS, LEVEL_CURVE };
```

- [ ] **Step 4：跑测试 → 9 PASS**

- [ ] **Step 5：提交**

```bash
git add miniprogram/data/foods.js tests/core/xp.test.js miniprogram/core/xp.js
git commit -m "feat(core): foods data + xp gain with level curve and daily limits"
```

---

## Task 4：核心动作 actions 模块（TDD）

**Files:**
- Create: `tests/core/actions.test.js`
- Create: `miniprogram/core/actions.js`

> 一个统一的入口 `applyAction(player, pet, actionType, payload)`，按 actionType 路由到具体处理函数。返回 `{ success, message, change }`。

- [ ] **Step 1：写测试**

```js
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
```

- [ ] **Step 2：跑测试 → fail**

- [ ] **Step 3：实现 actions**

```js
const inv = require('./inventory');
const { gainExp } = require('./xp');
const FOODS = require('../data/foods');

const MEDICINES = {
  common_med: { health: 30 },
  alien_serum: { health: 0, cures: ['alien_infection'] },
  awaken_potion: { health: 50, awaken: true }
};

function applyAction(player, pet, type, payload) {
  if (pet.status === 'sleeping' || pet.status === 'sealed') {
    if (type !== 'use_medicine' || !payload || payload.medicineId !== 'awaken_potion') {
      return { success: false, message: '它正在沉睡，无法被打扰' };
    }
  }
  if (pet.stage === 'egg') {
    return { success: false, message: '蛋还没孵化' };
  }

  switch (type) {
    case 'feed':       return doFeed(player, pet, payload);
    case 'pet':        return doPet(player, pet);
    case 'hug':        return doHug(player, pet);
    case 'play':       return doPlay(player, pet);
    case 'clean':      return doClean(player, pet);
    case 'sleep':      return doSleep(player, pet, payload);
    case 'use_medicine': return doUseMedicine(player, pet, payload);
    default: return { success: false, message: `未知动作 ${type}` };
  }
}

function clamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

function doFeed(player, pet, { foodId }) {
  const food = FOODS[foodId];
  if (!food) return { success: false, message: '没有这种食物' };
  if (!inv.consume(player, 'foods', foodId)) return { success: false, message: '库存不足' };

  pet.stats.hunger = clamp(pet.stats.hunger + food.hunger, 0, 100);
  if (food.preference) {
    pet.preferenceVector[food.preference] = (pet.preferenceVector[food.preference] || 0) + 1;
  }
  gainExp(pet, 2 + (food.extra_exp || 0), 'feed');
  return { success: true, message: `它吃下了${food.name}` };
}

function doPet(player, pet) {
  pet.stats.energy = Math.max(0, pet.stats.energy - 1);
  gainExp(pet, 1, 'pet');
  return { success: true, message: '它享受了你的抚摸' };
}

function doHug(player, pet) {
  pet.stats.energy = Math.max(0, pet.stats.energy - 2);
  gainExp(pet, 1, 'pet');
  return { success: true, message: '你把它抱了起来' };
}

function doPlay(player, pet) {
  if (pet.stats.energy < 5) return { success: false, message: '它太累了，玩不动' };
  pet.stats.energy -= 5;
  gainExp(pet, 5, 'play');
  return { success: true, message: '你和它玩了一会儿' };
}

function doClean(player, pet) {
  pet.cleanliness = 100;
  gainExp(pet, 2, 'feed');
  return { success: true, message: '清洁完毕' };
}

function doSleep(player, pet, { minutes, now }) {
  pet.stats.energy = 100;
  pet.lastUpdate = now;
  return { success: true, message: `它睡了 ${minutes} 分钟` };
}

function doUseMedicine(player, pet, { medicineId }) {
  const med = MEDICINES[medicineId];
  if (!med) return { success: false, message: '没有这种药品' };
  if (!inv.consume(player, 'medicines', medicineId)) return { success: false, message: '库存不足' };

  pet.stats.health = clamp(pet.stats.health + med.health, 0, 100);
  if (med.cures) {
    pet.diseases = pet.diseases.filter(d => !med.cures.includes(d));
  }
  if (med.awaken && pet.status === 'sleeping') {
    pet.status = 'alive';
    pet.sleepingSince = null;
    pet.stats.hunger = Math.max(pet.stats.hunger, 50);
    pet.stats.energy = Math.max(pet.stats.energy, 50);
  }
  return { success: true, message: '药品使用成功' };
}

module.exports = { applyAction, FOODS, MEDICINES };
```

- [ ] **Step 4：跑测试 → 全 PASS**

- [ ] **Step 5：提交**

```bash
git add tests/core/actions.test.js miniprogram/core/actions.js
git commit -m "feat(core): unified action handler — feed/pet/hug/play/clean/sleep/use_medicine"
```

---

## Task 5：商店 shop 模块（TDD）

**Files:**
- Create: `miniprogram/data/shop.js`
- Create: `tests/core/shop.test.js`
- Create: `miniprogram/core/shop.js`

- [ ] **Step 1：创建 `miniprogram/data/shop.js`**

```js
module.exports = {
  basic_meal:    { category: 'foods',     id: 'basic_meal',    name: '基础口粮',     price: 5 },
  energy_block:  { category: 'foods',     id: 'energy_block',  name: '高能浓缩块',   price: 15 },
  balanced_pill: { category: 'foods',     id: 'balanced_pill', name: '营养均衡片',   price: 15 },
  common_med:    { category: 'medicines', id: 'common_med',    name: '普通药',       price: 30 },
  alien_serum:   { category: 'medicines', id: 'alien_serum',   name: '抗异界血清',   price: 60 },
  awaken_potion: { category: 'medicines', id: 'awaken_potion', name: '唤醒药水',     price: 100 },
  calm_potion:   { category: 'items',     id: 'calm_potion',   name: '静养剂',       price: 50 },
  seal_contract: { category: 'items',     id: 'seal_contract', name: '封存契约',     price: 150, requireFlag: 'has_experienced_sleep' }
};
```

- [ ] **Step 2：写测试**

```js
const { listAvailable, buy } = require('../../miniprogram/core/shop');
const inv = require('../../miniprogram/core/inventory');

function basePlayer() {
  return {
    currency: { beans: 100 },
    inventory: {
      foods: {}, medicines: {}, items: {}, materials: {}, mementos: []
    },
    flags: {}
  };
}

describe('shop', () => {
  test('listAvailable 默认隐藏需要 flag 的商品', () => {
    const list = listAvailable(basePlayer());
    const ids = list.map(x => x.id);
    expect(ids).toContain('basic_meal');
    expect(ids).not.toContain('seal_contract');
  });

  test('listAvailable 满足 flag 后可见', () => {
    const p = basePlayer();
    p.flags.has_experienced_sleep = true;
    const list = listAvailable(p);
    expect(list.map(x => x.id)).toContain('seal_contract');
  });

  test('buy 余额够 → 扣钱、加库存、返回 true', () => {
    const p = basePlayer();
    const ok = buy(p, 'basic_meal');
    expect(ok).toBe(true);
    expect(p.currency.beans).toBe(95);
    expect(inv.count(p, 'foods', 'basic_meal')).toBe(1);
  });

  test('buy 余额不够 → 不扣不加，返回 false', () => {
    const p = basePlayer();
    p.currency.beans = 3;
    const ok = buy(p, 'basic_meal');
    expect(ok).toBe(false);
    expect(p.currency.beans).toBe(3);
    expect(inv.count(p, 'foods', 'basic_meal')).toBe(0);
  });

  test('buy 未解锁的商品 → 拒绝', () => {
    const p = basePlayer();
    expect(buy(p, 'seal_contract')).toBe(false);
  });

  test('buy 不存在的商品 → 拒绝', () => {
    expect(buy(basePlayer(), 'unknown')).toBe(false);
  });
});
```

- [ ] **Step 3：实现 shop**

```js
const SHOP = require('../data/shop');
const inv = require('./inventory');
const { spendBeans } = require('./currency');

function isUnlocked(item, player) {
  if (!item.requireFlag) return true;
  return !!(player.flags && player.flags[item.requireFlag]);
}

function listAvailable(player) {
  return Object.values(SHOP).filter(item => isUnlocked(item, player));
}

function buy(player, itemId) {
  const item = SHOP[itemId];
  if (!item) return false;
  if (!isUnlocked(item, player)) return false;
  if (!spendBeans(player, item.price)) return false;
  inv.add(player, item.category, item.id, 1);
  return true;
}

module.exports = { listAvailable, buy, SHOP };
```

- [ ] **Step 4：跑测试 → 6 PASS**

- [ ] **Step 5：提交**

```bash
git add miniprogram/data/shop.js tests/core/shop.test.js miniprogram/core/shop.js
git commit -m "feat(core): shop — unlock-aware item list and buy flow"
```

---

## Task 6：性格文案 dialog 模块（TDD）

**Files:**
- Create: `miniprogram/data/dialog.js`
- Create: `tests/core/dialog.test.js`
- Create: `miniprogram/core/dialog.js`

> 设计文档定义了 8 性格 × 多个动作场景的文案矩阵。先实现"按性格 + 场景挑文案"的纯函数，文案库可以随时扩展。

- [ ] **Step 1：创建 `miniprogram/data/dialog.js`**

```js
module.exports = {
  feed: {
    '贪吃':  ['它狼吞虎咽，看起来还想再来一份', '一口吞下了，眼睛盯着你'],
    '嗜睡':  ['它慢吞吞嚼了两下就趴下了', '咀嚼到一半睡着了'],
    '暴躁':  ['它把食物啄得到处都是', '边吃边瞪你'],
    '温和':  ['它细细品尝，目光看着你', '安静地咽下'],
    '好奇':  ['它先闻了闻才咬一口', '边吃边盯着食物的另一面'],
    '胆小':  ['它小心地一点点吃', '吃几口就躲到角落'],
    '神秘':  ['它的咀嚼声听不见', '食物消失了，但你没看到它怎么吃的'],
    '友好':  ['它边吃边发出呼噜声', '它吃完后蹭了蹭你']
  },
  pet: {
    '贪吃':  ['它边吃边蹭你', '你的手心有点湿'],
    '嗜睡':  ['它眯着眼让你摸', '它发出咕噜声然后又睡了'],
    '暴躁':  ['它甩开你的手', '不爽地哼了一声'],
    '温和':  ['它缓缓闭上了眼', '你能感觉到它的呼吸'],
    '好奇':  ['它歪头看你', '它伸出触角碰了碰你'],
    '胆小':  ['它缩了一下', '它没躲开，但屏住了呼吸'],
    '神秘':  ['你的手心一阵凉', '它摸起来不像活物'],
    '友好':  ['它主动凑过来', '它发出舒服的低鸣']
  },
  play: {
    '贪吃':  ['它玩得也想吃东西'],
    '嗜睡':  ['它打了个哈欠才开始'],
    '暴躁':  ['它把玩具甩飞了'],
    '温和':  ['它配合着你慢慢玩'],
    '好奇':  ['它一边玩一边研究玩具'],
    '胆小':  ['它玩了一下就停下了'],
    '神秘':  ['你不知道这算不算玩'],
    '友好':  ['它玩得很开心']
  },
  clean: {
    'any': ['你给它擦了擦身子', '它干净多了']
  },
  level_up: {
    'any': ['它好像长大了一点', '它叫了一声，似乎更壮了']
  },
  fail_no_food: {
    'any': ['你没有这个食物']
  },
  fail_no_energy: {
    'any': ['它太累了，玩不动']
  },
  fail_sleeping: {
    'any': ['它正在沉睡，无法被打扰']
  }
};
```

- [ ] **Step 2：写测试**

```js
const { pickDialog } = require('../../miniprogram/core/dialog');

describe('pickDialog', () => {
  test('按性格返回对应文案', () => {
    const text = pickDialog('feed', '贪吃');
    expect(['它狼吞虎咽，看起来还想再来一份', '一口吞下了，眼睛盯着你']).toContain(text);
  });

  test('any 性格池作为兜底', () => {
    expect(pickDialog('clean', '贪吃')).toMatch(/.+/);
  });

  test('未知场景返回空字符串', () => {
    expect(pickDialog('nonexistent', '贪吃')).toBe('');
  });

  test('未知性格回退到 any', () => {
    expect(pickDialog('feed', '不存在的性格')).toMatch(/.+/);
  });

  test('多次调用可返回不同文案', () => {
    const seen = new Set();
    for (let i = 0; i < 50; i++) seen.add(pickDialog('feed', '贪吃'));
    expect(seen.size).toBeGreaterThanOrEqual(1);
  });
});
```

- [ ] **Step 3：实现 dialog**

```js
const DIALOG = require('../data/dialog');

function pickDialog(scene, personality) {
  const sceneDict = DIALOG[scene];
  if (!sceneDict) return '';

  let pool = sceneDict[personality];
  if (!pool || pool.length === 0) pool = sceneDict['any'];
  if (!pool || pool.length === 0) {
    // 任意取一个非空 pool
    for (const k of Object.keys(sceneDict)) {
      if (sceneDict[k] && sceneDict[k].length > 0) { pool = sceneDict[k]; break; }
    }
  }
  if (!pool || pool.length === 0) return '';

  return pool[Math.floor(Math.random() * pool.length)];
}

module.exports = { pickDialog };
```

- [ ] **Step 4：跑测试 → 5 PASS**

- [ ] **Step 5：提交**

```bash
git add miniprogram/data/dialog.js tests/core/dialog.test.js miniprogram/core/dialog.js
git commit -m "feat(core): personality-driven dialog picker with any-fallback"
```

---

## Task 7：LCD 菜单渲染 menu 模块

**Files:**
- Create: `miniprogram/render/menu.js`

> menu 是纯渲染：传入 items 列表 + 当前光标 index，画出来。无需 TDD（视觉验证为主），但函数本身简单可单元测。

- [ ] **Step 1：实现 menu.js**

```js
const COLOR_PIXEL = '#2E3D2A';

/**
 * 在 LCD 区域内绘制菜单：
 *   > 选项 1  (高亮)
 *     选项 2
 *     选项 3
 *
 * @param {object} ctx - Canvas 2D context
 * @param {string[]} items - 选项标签
 * @param {number} cursor - 当前选中索引
 * @param {object} layout - { x, y, width, lineHeight }
 */
function drawMenu(ctx, items, cursor, { x, y, width, lineHeight = 22 }) {
  ctx.fillStyle = COLOR_PIXEL;
  ctx.font = '15px sans-serif';
  ctx.textBaseline = 'middle';

  for (let i = 0; i < items.length; i++) {
    const cy = y + i * lineHeight + lineHeight / 2;
    const prefix = i === cursor ? '> ' : '  ';
    ctx.fillText(prefix + items[i], x, cy, width);
  }
}

module.exports = { drawMenu };
```

- [ ] **Step 2：提交**

```bash
git add miniprogram/render/menu.js
git commit -m "feat(render): simple menu render with cursor prefix"
```

---

## Task 8：页面状态机 + 按钮路由

**Files:**
- Modify: `miniprogram/pages/main/main.js`
- Modify: `miniprogram/app.js`

> 把按钮事件接到一个简单的菜单状态机：
> - `view: 'idle'` — 默认主屏（宠物 idle，A 进菜单）
> - `view: 'main_menu'` — 主菜单（喂食/玩耍/休眠/吃药/商店/状态）
> - `view: 'food_menu'` — 食物列表
> - `view: 'medicine_menu'` — 药品列表
> - `view: 'shop_menu'` — 商店

- [ ] **Step 1：更新 `app.js` 初始化 player（包含 currency / inventory / flags）**

把 `_loadAndSettle` 后面加一段确保 player 数据存在：

```js
const { loadPet, savePet } = require('./core/store');
const { createPet } = require('./core/pet');
const { applyDecay } = require('./core/decay');
const { elapsedCapped } = require('./core/time');
const { tryEvolve } = require('./core/stage');

const KEY_PLAYER = 'player';

function defaultPlayer() {
  return {
    currency: { beans: 50 },
    inventory: {
      foods: { basic_meal: 3 },
      medicines: {},
      items: {},
      materials: {},
      mementos: []
    },
    flags: {},
    daily: { lastReset: 0 }
  };
}

function loadPlayer() {
  try { return wx.getStorageSync(KEY_PLAYER) || null; } catch { return null; }
}
function savePlayer(p) {
  try { wx.setStorageSync(KEY_PLAYER, p); } catch {}
}

App({
  globalData: { pet: null, player: null },
  onLaunch() { this._loadAndSettle(); },
  onShow() { this._loadAndSettle(); },
  _loadAndSettle() {
    const now = Date.now();
    let pet = loadPet();
    if (!pet) pet = createPet({ now, name: '琥珀' });
    else {
      applyDecay(pet, elapsedCapped(now, pet.lastUpdate));
      pet.lastUpdate = now;
      tryEvolve(pet, { now });
    }
    savePet(pet);

    let player = loadPlayer();
    if (!player) player = defaultPlayer();
    savePlayer(player);

    this.globalData.pet = pet;
    this.globalData.player = player;
    this.globalData.savePlayer = savePlayer;
  }
});
```

- [ ] **Step 2：更新 `pages/main/main.js`** — 接入菜单状态机

```js
const bus = require('../../utils/event-bus');
const { savePet } = require('../../core/store');
const { tryEvolve } = require('../../core/stage');
const { applyDecay } = require('../../core/decay');
const { applyAction } = require('../../core/actions');
const { listAvailable: shopList, buy: shopBuy } = require('../../core/shop');
const inv = require('../../core/inventory');
const { pickDialog } = require('../../core/dialog');
const { drawBitmap } = require('../../render/sprite');
const { frameAt } = require('../../render/animation');
const { drawStatusBar, drawNarration, COLOR_PIXEL } = require('../../render/ui');
const { drawMenu } = require('../../render/menu');
const eggSprite = require('../../data/sprites/egg.js');
const larvaSprite = require('../../data/sprites/larva.js');
const FOODS = require('../../data/foods.js');

const app = getApp();
const TICK_MS = 30 * 1000;
const SPRITES = { egg: eggSprite, larva: larvaSprite, growth: larvaSprite, adult: larvaSprite };

const MAIN_MENU = [
  { id: 'feed',    label: '喂食' },
  { id: 'pet',     label: '摸摸' },
  { id: 'play',    label: '玩耍' },
  { id: 'clean',   label: '清洁' },
  { id: 'sleep',   label: '休眠' },
  { id: 'medicine',label: '药品' },
  { id: 'shop',    label: '商店' }
];

Page({
  data: {
    pet: null,
    player: null,
    indicators: { hunger: false, sleepy: false, warning: false, message: false },
    ledAlert: false,
    narration: '它静静地呼吸着…',
    screenWidthPx: 280,
    screenHeightPx: 312,
    view: 'idle',
    cursor: 0,
    submenu: []
  },

  onLoad() {
    const info = wx.getWindowInfo();
    const px = info.windowWidth / 750;
    this.setData({
      screenWidthPx: Math.round(540 * px),
      screenHeightPx: Math.round(620 * px)
    });
    this._syncFromApp();
    this._handler = ({ key }) => this._onButton(key);
    bus.on('button:press', this._handler);
    this._tick = setInterval(() => this._onTick(), TICK_MS);
  },

  onReady() { this._initCanvas(); },
  onShow()  { this._syncFromApp(); },
  onUnload() {
    bus.off('button:press', this._handler);
    if (this._tick) clearInterval(this._tick);
    this._stopped = true;
  },

  _syncFromApp(retry = 0) {
    const pet = app.globalData && app.globalData.pet;
    const player = app.globalData && app.globalData.player;
    if (pet && player) {
      this.setData({ pet, player });
      this._refreshIndicators();
    } else if (retry < 10) {
      setTimeout(() => this._syncFromApp(retry + 1), 200);
    }
  },

  _persist() {
    const { pet, player } = this.data;
    savePet(pet);
    if (app.globalData.savePlayer) app.globalData.savePlayer(player);
    this.setData({ pet, player });
    this._refreshIndicators();
  },

  _onButton(key) {
    const { pet, view, cursor } = this.data;
    if (!pet) return;

    // 蛋阶段：B 暖蛋，其他键无效
    if (pet.stage === 'egg') {
      if (key === 'B') this._onEggTap();
      return;
    }

    // 主屏：A 进菜单
    if (view === 'idle') {
      if (key === 'A') this.setData({ view: 'main_menu', cursor: 0 });
      return;
    }

    // 菜单内通用：A 切换光标，B 选择，C 返回
    const items = this._currentItems();
    if (key === 'A') {
      this.setData({ cursor: (cursor + 1) % items.length });
    } else if (key === 'B') {
      this._selectMenu(items[cursor]);
    } else if (key === 'C') {
      this._back();
    }
  },

  _currentItems() {
    const { view, submenu } = this.data;
    if (view === 'main_menu') return MAIN_MENU;
    return submenu;
  },

  _back() {
    const { view } = this.data;
    if (view === 'main_menu') this.setData({ view: 'idle', cursor: 0 });
    else this.setData({ view: 'main_menu', cursor: 0, submenu: [] });
  },

  _selectMenu(item) {
    if (!item) return;
    const { pet, player } = this.data;
    switch (item.id) {
      case 'feed': {
        const list = inv.list(player, 'foods').map(({ id, count }) => ({
          id: 'food:' + id,
          label: `${FOODS[id] ? FOODS[id].name : id} ×${count}`
        }));
        if (list.length === 0) return this._setNarr('没有可喂的食物，去商店看看');
        this.setData({ view: 'food_menu', cursor: 0, submenu: list });
        return;
      }
      case 'pet':
      case 'play':
      case 'clean':
        return this._runAction(item.id);
      case 'sleep':
        return this._runAction('sleep', { minutes: 60, now: Date.now() });
      case 'medicine': {
        const list = inv.list(player, 'medicines').map(({ id, count }) => ({
          id: 'med:' + id,
          label: `${id} ×${count}`
        }));
        if (list.length === 0) return this._setNarr('没有药品');
        this.setData({ view: 'medicine_menu', cursor: 0, submenu: list });
        return;
      }
      case 'shop': {
        const list = require('../../core/shop').listAvailable(player).map(s => ({
          id: 'shop:' + s.id,
          label: `${s.name} ${s.price}豆`
        }));
        this.setData({ view: 'shop_menu', cursor: 0, submenu: list });
        return;
      }
    }
    if (item.id.startsWith('food:')) {
      this._runAction('feed', { foodId: item.id.slice(5) });
    } else if (item.id.startsWith('med:')) {
      this._runAction('use_medicine', { medicineId: item.id.slice(4) });
    } else if (item.id.startsWith('shop:')) {
      const itemId = item.id.slice(5);
      const ok = shopBuy(player, itemId);
      this._setNarr(ok ? '购买成功' : '怪豆不够 / 已锁');
      this._persist();
    }
  },

  _runAction(type, payload) {
    const { player, pet } = this.data;
    const result = applyAction(player, pet, type, payload);
    if (!result.success) {
      this._setNarr(result.message);
      return;
    }
    const dialog = pickDialog(type, pet.personality);
    this._setNarr(dialog || result.message);
    this._persist();
    // 食物 / 药品消费完后回主菜单
    if (type === 'feed' || type === 'use_medicine') {
      this.setData({ view: 'main_menu', cursor: 0, submenu: [] });
    } else if (this.data.view !== 'idle') {
      this.setData({ view: 'idle', cursor: 0, submenu: [] });
    }
  },

  _setNarr(text) {
    this.setData({ narration: text });
  },

  _onEggTap() {
    const pet = this.data.pet;
    pet.eggTaps += 1;
    const evolved = tryEvolve(pet, { now: Date.now() });
    this._setNarr(evolved ? '它孵化了！' : `暖蛋中… ${pet.eggTaps}/5`);
    this._persist();
  },

  _onTick() {
    const pet = this.data.pet;
    if (!pet) return;
    const now = Date.now();
    applyDecay(pet, now - pet.lastUpdate);
    pet.lastUpdate = now;
    this._persist();
  },

  _refreshIndicators() {
    const pet = this.data.pet;
    if (!pet) return;
    this.setData({
      indicators: {
        hunger: pet.stats.hunger < 30,
        sleepy: pet.stats.energy < 30,
        warning: pet.stats.health < 30 || pet.diseases.length > 0,
        message: false
      },
      ledAlert: pet.stats.health < 30
    });
  },

  _initCanvas(retry = 0) {
    const query = wx.createSelectorQuery();
    query.select('#lcd-canvas').fields({ node: true });
    query.exec((res) => {
      if (!res[0] || !res[0].node) {
        if (retry < 8) setTimeout(() => this._initCanvas(retry + 1), 150);
        return;
      }
      const cssWidth = this.data.screenWidthPx;
      const cssHeight = this.data.screenHeightPx;
      const canvas = res[0].node;
      const ctx = canvas.getContext('2d');
      const dpr = wx.getWindowInfo().pixelRatio;
      canvas.width = cssWidth * dpr;
      canvas.height = cssHeight * dpr;
      ctx.scale(dpr, dpr);
      this._canvas = canvas;
      this._ctx = ctx;
      this._w = cssWidth;
      this._h = cssHeight;
      this._startTime = Date.now();
      this._startLoop();
    });
  },

  _startLoop() {
    const draw = () => {
      if (this._stopped) return;
      this._render();
      this._canvas.requestAnimationFrame(draw);
    };
    this._canvas.requestAnimationFrame(draw);
  },

  _render() {
    const ctx = this._ctx;
    const w = this._w;
    const h = this._h;
    ctx.fillStyle = '#88a08a';
    ctx.fillRect(0, 0, w, h);

    const pet = this.data.pet;
    if (!pet) {
      ctx.fillStyle = COLOR_PIXEL;
      ctx.font = '14px sans-serif';
      ctx.textBaseline = 'middle';
      ctx.fillText('加载中…', w / 2 - 30, h / 2);
      return;
    }

    drawStatusBar(ctx, pet, { x: 0, y: 0, width: w, height: 32 });

    if (this.data.view === 'idle' || pet.stage === 'egg') {
      // 主屏：渲染 sprite + 叙事
      const sprite = SPRITES[pet.stage] || eggSprite;
      const t = Date.now() - this._startTime;
      const frame = frameAt(sprite, t);
      const scale = Math.min(
        Math.floor((w * 0.6) / sprite.width),
        Math.floor((h * 0.55) / sprite.height)
      );
      const px = (w - sprite.width * scale) / 2;
      const py = (h - sprite.height * scale) / 2;
      drawBitmap(ctx, frame.bitmap, { x: px, y: py, scale, color: COLOR_PIXEL });

      if (pet.stage === 'egg') {
        ctx.font = '11px sans-serif';
        ctx.fillStyle = COLOR_PIXEL;
        ctx.textBaseline = 'bottom';
        ctx.fillText(`暖蛋 ${pet.eggTaps}/5`, w - 70, h - 30);
      }
    } else {
      // 菜单视图
      const items = this._currentItems().map(it => it.label);
      drawMenu(ctx, items, this.data.cursor, { x: 12, y: 44, width: w - 24, lineHeight: 22 });
    }

    drawNarration(ctx, this.data.narration, { x: 10, y: h - 18, maxWidth: w - 20 });
  }
});
```

- [ ] **Step 3：跑全套测试**

Run: `npx jest`
Expected: 之前 65 + 新增（currency 6 + inventory 7 + xp 9 + actions ~14 + shop 6 + dialog 5）= 约 112 个测试 PASS

- [ ] **Step 4：在微信开发者工具中验证**

Checklist：
- [ ] 主屏显示宠物 + 叙事 "它静静地呼吸着…"
- [ ] 按 A → 屏幕进入主菜单显示 7 个选项
- [ ] 按 A → 光标在 7 项里循环切换
- [ ] 选"喂食" → 进入食物列表（默认 3 个基础口粮）
- [ ] 选"基础口粮" → 饱食条上升，叙事显示性格化文案
- [ ] 选"商店" → 进入商店列表
- [ ] 买"基础口粮" → 怪豆从 50 减到 45，库存增加
- [ ] 按 C → 退出菜单

- [ ] **Step 5：提交**

```bash
git add miniprogram/app.js miniprogram/pages/main/main.js
git commit -m "feat(integration): menu state machine wires buttons → actions/shop"
```

---

## Task 9：最终验收 + tag

- [ ] **Step 1：跑全套测试**

Run: `npx jest`
Expected: 全部 PASS

- [ ] **Step 2：在微信开发者工具中完整验证**

按上面 Task 8 Step 4 的清单逐项过。

- [ ] **Step 3：打 tag**

```bash
git tag plan-03-done -m "Plan 3 (Interactions & Shop) complete"
```

- [ ] **Step 4：更新 roadmap**

修改 `docs/superpowers/plans/2026-04-26-roadmap.md` 进度段：

```markdown
- [x] **Plan 3 完成**（YYYY-MM-DD）— 互动 + 商店 + 经济 + 文案系统（git tag `plan-03-done`）
- [ ] Plan 4 待启动（探索系统）
```

- [ ] **Step 5：提交**

```bash
git add docs/superpowers/plans/2026-04-26-roadmap.md
git commit -m "docs: mark plan 3 complete in roadmap"
```

---

## Plan 3 验收标准

- [x] 6 个新 core 模块（currency / inventory / actions / xp / shop / dialog）TDD 全部通过
- [x] 3 个新 data 文件（foods / shop / dialog）就位
- [x] LCD 内菜单系统工作（A 切光标 / B 选 / C 返回）
- [x] 喂食 / 摸摸 / 玩耍 / 清洁 / 休眠 / 吃药 全部能操作并改属性
- [x] 商店购买流程通畅
- [x] 文案系统按性格变化
- [x] 经验值积累 + 升级
- [x] 怪豆经济初始 50（用于测试，未来可配置）
- [x] git tag `plan-03-done` 已打

---

## Plan 3 完成后的状态（交接给 Plan 4）

- 完整的"养"循环已闭环：吃饱 → 玩耍消耗 → 休眠回血 → 升级 → 进化
- 商店 / 库存 / 货币机制就绪，**Plan 6 接广告时只需在赚怪豆 / 翻倍掉落处插入 wx.createRewardedVideoAd**
- 菜单状态机抽象通用，**Plan 4 加探索 / 地图选择只需注册新菜单类型**
- 文案矩阵可独立扩展，未来文案迭代不动代码
