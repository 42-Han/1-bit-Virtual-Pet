# Plan 5：图鉴 + 沉睡 + 封存（Encyclopedia / Sleep / Seal）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 闭合长期循环。实现 4 Tab 图鉴（生物 / 物品 / 封存档案 / 成就）+ 沉睡态完整 UI + 唤醒药水使用 + 封存流程（自然封存 + 用契约主动封存）+ 沉眠遗赠（新蛋 +N 等级）+ 成就系统。完成后用户能：宠物健康归零 → 进入沉睡 → 选择唤醒或封存 → 封存进图鉴留下纪念物 → 新蛋继承等级 +1（最多 +5）。所有探索过的物品 / 经历的形态 / 达成的成就在图鉴里可查。

**Architecture:**
- **新增 core**：`encyclopedia.js`（解锁状态 + 查询）、`achievements.js`（成就触发 + 奖励）、`lifecycle.js`（封存 / 唤醒 / 新蛋继承）。
- **新增 data**：`achievements.js`（约 15 条成就定义）。
- **扩展 player schema**：新增 `encyclopedia.creatures`、`encyclopedia.items`、`encyclopedia.achievements`、`archive`、`inheritance.bonusLevel` 字段。
- **集成**：菜单加 "图鉴" + "状态" 入口；沉睡态主屏显示 "它沉睡了…" + 提示按 B 进唤醒/封存菜单；探索回收时自动解锁物品图鉴；进化时自动解锁生物图鉴。

**Tech Stack:** 沿用 — 微信小程序原生 · CommonJS · Jest TDD · Canvas 2D

---

## 文件结构

```
miniprogram/
├── core/
│   ├── encyclopedia.js     # 图鉴解锁查询
│   ├── achievements.js     # 成就触发 + 奖励
│   └── lifecycle.js        # 封存 / 唤醒 / 新蛋继承
├── data/
│   └── achievements.js     # 15 条成就定义
└── pages/main/main.js      # 改：图鉴/状态菜单 + 沉睡 UI

tests/core/
├── encyclopedia.test.js
├── achievements.test.js
└── lifecycle.test.js
```

---

## Task 1：成就数据 + achievements 模块（TDD）

**Files:**
- Create: `miniprogram/data/achievements.js`
- Create: `tests/core/achievements.test.js`
- Create: `miniprogram/core/achievements.js`

> 成就 = 一次性触发，达成后写入 `player.encyclopedia.achievements: string[]`，发奖励（怪豆 / 道具 / 纪念物）。

- [ ] **Step 1：创建 `miniprogram/data/achievements.js`**

```js
module.exports = [
  // 新手向
  { id: 'first_hatch',     name: '第一次孵化',       desc: '第一次见证生命破壳',           reward: { beans: 30 } },
  { id: 'first_feed',      name: '第一口饭',         desc: '第一次喂食',                   reward: { beans: 10 } },
  { id: 'first_explore',   name: '第一次出门',       desc: '第一次让它出去探索',           reward: { beans: 20 } },
  { id: 'first_evolve',    name: '第一次进化',       desc: '它长大了一些',                 reward: { beans: 50 } },
  { id: 'reach_l5',        name: '初成气候',         desc: '到达 5 级',                    reward: { beans: 100 } },

  // 中期向
  { id: 'all_maps_unlocked',  name: '走遍世界',       desc: '解锁所有地图',                 reward: { beans: 200 } },
  { id: 'collect_20_items',   name: '小小收集家',     desc: '物品图鉴解锁 20 条',           reward: { beans: 200 } },
  { id: 'first_seal',         name: '第一次告别',     desc: '第一次封存一只宠物',           reward: { beans: 80 } },
  { id: 'all_branches',       name: '全部分支',       desc: '末段三个分支全部见过',         reward: { beans: 500 } },

  // 长期向
  { id: 'seal_5',          name: '五次告别',         desc: '封存 5 只宠物',                reward: { beans: 300 } },
  { id: 'seal_10',         name: '十次告别',         desc: '封存 10 只宠物',               reward: { beans: 600 } },
  { id: 'seal_20',         name: '二十次告别',       desc: '封存 20 只宠物',               reward: { beans: 1000 } },
  { id: 'collect_all_ultra', name: '稀世收藏',      desc: '全部极稀有物品收齐',           reward: { beans: 2000 } },
  { id: 'reach_l20',       name: '巅峰',             desc: '单只宠物到达 20 级',           reward: { beans: 800 } },
  { id: 'pet_100_times',   name: '亲密无间',         desc: '累计摸摸 100 次（暂停日上限）',reward: { beans: 200 } }
];
```

- [ ] **Step 2：写测试**

```js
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

describe('checkAchievements (按状态自动触发)', () => {
  test('宠物刚孵化 → first_hatch', () => {
    const p = basePlayer();
    const pet = { stage: 'larva', level: 1, exp: 0 };
    const unlocked = ach.checkAchievements(p, pet);
    expect(unlocked).toContain('first_hatch');
  });

  test('reach_l5 在 L5 时触发', () => {
    const p = basePlayer();
    const pet = { stage: 'larva', level: 5, exp: 0 };
    const unlocked = ach.checkAchievements(p, pet);
    expect(unlocked).toContain('reach_l5');
  });

  test('封存 5 次后 → seal_5', () => {
    const p = basePlayer();
    p.archive = [1, 2, 3, 4, 5];
    const unlocked = ach.checkAchievements(p, { stage: 'larva', level: 1 });
    expect(unlocked).toContain('seal_5');
  });

  test('物品图鉴 ≥ 20 → collect_20_items', () => {
    const p = basePlayer();
    p.encyclopedia.items = Array.from({ length: 20 }, (_, i) => 'i' + i);
    const unlocked = ach.checkAchievements(p, { stage: 'larva', level: 1 });
    expect(unlocked).toContain('collect_20_items');
  });

  test('已解锁的不重复返回', () => {
    const p = basePlayer();
    p.encyclopedia.achievements = ['first_hatch'];
    const pet = { stage: 'larva', level: 1, exp: 0 };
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
```

- [ ] **Step 3：实现 achievements**

```js
const ACHIEVEMENTS = require('../data/achievements');
const inv = require('./inventory');
const { addBeans } = require('./currency');

const BY_ID = {};
for (const a of ACHIEVEMENTS) BY_ID[a.id] = a;

function unlockAchievement(player, id) {
  const ach = BY_ID[id];
  if (!ach) return false;
  if (player.encyclopedia.achievements.includes(id)) return false;
  player.encyclopedia.achievements.push(id);
  if (ach.reward) {
    if (ach.reward.beans) addBeans(player, ach.reward.beans);
    if (ach.reward.item) inv.add(player, 'items', ach.reward.item, 1);
  }
  return true;
}

/**
 * 检查所有成就的触发条件，返回新解锁的 id 列表。
 * 调用方需要把这些显示给玩家。
 */
function checkAchievements(player, pet) {
  const newly = [];
  const tryUnlock = id => { if (unlockAchievement(player, id)) newly.push(id); };

  // 新手向
  if (pet.stage !== 'egg') tryUnlock('first_hatch');
  // first_feed / first_explore 由动作模块在执行后调用 unlockAchievement 触发
  if (pet.branch) tryUnlock('first_evolve');
  if (pet.level >= 5) tryUnlock('reach_l5');
  if (pet.level >= 20) tryUnlock('reach_l20');

  // 中期
  if (player.encyclopedia.items.length >= 20) tryUnlock('collect_20_items');
  if (player.archive.length >= 1) tryUnlock('first_seal');

  const branches = new Set(player.archive.map(a => a.branch).filter(Boolean));
  if (pet.branch) branches.add(pet.branch);
  if (branches.has('feast') && branches.has('symbiosis') && branches.has('mutation')) {
    tryUnlock('all_branches');
  }

  // 长期
  if (player.archive.length >= 5) tryUnlock('seal_5');
  if (player.archive.length >= 10) tryUnlock('seal_10');
  if (player.archive.length >= 20) tryUnlock('seal_20');

  return newly;
}

function listAll(player) {
  const unlockedSet = new Set(player.encyclopedia.achievements);
  return ACHIEVEMENTS.map(a => ({ ...a, unlocked: unlockedSet.has(a.id) }));
}

module.exports = { unlockAchievement, checkAchievements, listAll };
```

- [ ] **Step 4：跑测试 → PASS**

- [ ] **Step 5：提交**

```bash
git add miniprogram/data/achievements.js tests/core/achievements.test.js miniprogram/core/achievements.js
git commit -m "feat(core): achievements with auto-check + manual unlock + reward grant"
```

---

## Task 2：encyclopedia 图鉴解锁查询（TDD）

**Files:**
- Create: `tests/core/encyclopedia.test.js`
- Create: `miniprogram/core/encyclopedia.js`

> 简单的"集合 + 查询"模块。生物图鉴 / 物品图鉴 / 成就图鉴的 add / has / list 接口。

- [ ] **Step 1：写测试**

```js
const enc = require('../../miniprogram/core/encyclopedia');

function basePlayer() {
  return {
    encyclopedia: { creatures: [], items: [], achievements: [] }
  };
}

describe('encyclopedia', () => {
  test('addCreature 首次添加 → 返回 true', () => {
    const p = basePlayer();
    expect(enc.addCreature(p, 'larva')).toBe(true);
    expect(p.encyclopedia.creatures).toEqual(['larva']);
  });

  test('addCreature 重复 → 返回 false', () => {
    const p = basePlayer();
    enc.addCreature(p, 'larva');
    expect(enc.addCreature(p, 'larva')).toBe(false);
  });

  test('addItem 首次 → true', () => {
    const p = basePlayer();
    expect(enc.addItem(p, 'warm_stone')).toBe(true);
  });

  test('addItem 重复 → false', () => {
    const p = basePlayer();
    enc.addItem(p, 'warm_stone');
    expect(enc.addItem(p, 'warm_stone')).toBe(false);
  });

  test('hasCreature / hasItem 查询', () => {
    const p = basePlayer();
    enc.addCreature(p, 'egg');
    enc.addItem(p, 'leaf');
    expect(enc.hasCreature(p, 'egg')).toBe(true);
    expect(enc.hasCreature(p, 'larva')).toBe(false);
    expect(enc.hasItem(p, 'leaf')).toBe(true);
    expect(enc.hasItem(p, 'crumb')).toBe(false);
  });

  test('listCreatures 返回完整列表（含 unlocked 标记）', () => {
    const p = basePlayer();
    enc.addCreature(p, 'larva');
    const list = enc.listCreatures(p);
    expect(list.length).toBeGreaterThanOrEqual(4);  // 至少 egg/larva/growth/adult
    expect(list.find(c => c.id === 'larva').unlocked).toBe(true);
    expect(list.find(c => c.id === 'egg').unlocked).toBe(false);
  });

  test('listItems 返回 items 数据中所有条目（含 unlocked 标记）', () => {
    const p = basePlayer();
    enc.addItem(p, 'warm_stone');
    const list = enc.listItems(p);
    expect(list.length).toBeGreaterThanOrEqual(20);
    expect(list.find(i => i.id === 'warm_stone').unlocked).toBe(true);
  });
});
```

- [ ] **Step 2：实现 encyclopedia**

```js
const ITEMS = require('../data/items');

const ALL_CREATURES = [
  { id: 'egg',           name: '🥚 蛋',        desc: '凝固的可能性' },
  { id: 'larva',         name: '🐛 幼体',      desc: '形态简单可爱' },
  { id: 'growth',        name: '🦎 成长体',    desc: '形态完整，性格倾向显现' },
  { id: 'adult_feast',   name: '👁 暴食型',    desc: '体型大、缓慢、强壮' },
  { id: 'adult_symbiosis', name: '👁 共生型',  desc: '体型适中、灵巧、对称' },
  { id: 'adult_mutation', name: '👁 变异型',   desc: '形态扭曲、有附肢、最稀有' }
];

function addCreature(player, id) {
  if (player.encyclopedia.creatures.includes(id)) return false;
  player.encyclopedia.creatures.push(id);
  return true;
}

function addItem(player, id) {
  if (player.encyclopedia.items.includes(id)) return false;
  player.encyclopedia.items.push(id);
  return true;
}

function hasCreature(player, id) {
  return player.encyclopedia.creatures.includes(id);
}

function hasItem(player, id) {
  return player.encyclopedia.items.includes(id);
}

function listCreatures(player) {
  const unlockedSet = new Set(player.encyclopedia.creatures);
  return ALL_CREATURES.map(c => ({ ...c, unlocked: unlockedSet.has(c.id) }));
}

function listItems(player) {
  const unlockedSet = new Set(player.encyclopedia.items);
  return Object.entries(ITEMS).map(([id, meta]) => ({
    id, ...meta, unlocked: unlockedSet.has(id)
  }));
}

module.exports = { addCreature, addItem, hasCreature, hasItem, listCreatures, listItems, ALL_CREATURES };
```

- [ ] **Step 3：跑测试 → PASS**

- [ ] **Step 4：提交**

```bash
git add tests/core/encyclopedia.test.js miniprogram/core/encyclopedia.js
git commit -m "feat(core): encyclopedia — creature / item unlock tracking with full list query"
```

---

## Task 3：lifecycle 沉睡 / 唤醒 / 封存（TDD）

**Files:**
- Create: `tests/core/lifecycle.test.js`
- Create: `miniprogram/core/lifecycle.js`

> 三个核心流程：
> - `awaken(player, pet)` — 用唤醒药水把沉睡态 pet 救回
> - `seal(player, pet, reason)` — 把当前 pet（活体或沉睡）永久封存进 archive
> - `createSuccessor(player, now, name)` — 用沉眠遗赠创建新蛋

- [ ] **Step 1：写测试**

```js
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
    expect(pet.level).toBe(4);  // 1 + 3
    expect(pet.name).toBe('新蛋');
    expect(pet.birthAt).toBe(9999);
  });
});
```

- [ ] **Step 2：实现 lifecycle**

```js
const inv = require('./inventory');
const { createPet } = require('./pet');

const MAX_INHERITANCE_BONUS = 5;

function awaken(player, pet) {
  if (pet.status !== 'sleeping') return { success: false, message: '它没在沉睡' };
  if (!inv.consume(player, 'medicines', 'awaken_potion')) return { success: false, message: '没有唤醒药水' };
  pet.status = 'alive';
  pet.sleepingSince = null;
  pet.stats.health = 50;
  pet.stats.hunger = 50;
  pet.stats.energy = 50;
  return { success: true, message: '它醒了过来' };
}

const MEMENTO_POOL = [
  '一缕呼吸过的空气', '它最爱的角落的影子', '一片它曾经踩过的叶子',
  '它最后看到的颜色', '它叫过的最后一声'
];

function seal(player, pet, { now }) {
  if (pet.status === 'sealed') return { success: false, message: '它已经被封存了' };

  const card = {
    petId: pet.id,
    name: pet.name,
    personality: pet.personality,
    finalStage: pet.stage,
    branch: pet.branch,
    maxLevel: pet.level,
    birthAt: pet.birthAt,
    sealedAt: now,
    achievements: (pet.achievements || []).slice()
  };
  player.archive.push(card);

  const memento = MEMENTO_POOL[Math.floor(Math.random() * MEMENTO_POOL.length)];
  inv.addMemento(player, { name: memento, from: pet.name, sealedAt: now });

  player.inheritance.bonusLevel = Math.min(MAX_INHERITANCE_BONUS, (player.inheritance.bonusLevel || 0) + 1);
  player.flags.has_experienced_sleep = true;

  pet.status = 'sealed';
  return { success: true, message: '它被永远封存了' };
}

function createSuccessor(player, now, name = '新蛋') {
  const bonus = player.inheritance.bonusLevel || 0;
  return createPet({ now, name, inheritedBonus: bonus });
}

module.exports = { awaken, seal, createSuccessor, MAX_INHERITANCE_BONUS };
```

- [ ] **Step 3：跑测试 → PASS**

- [ ] **Step 4：提交**

```bash
git add tests/core/lifecycle.test.js miniprogram/core/lifecycle.js
git commit -m "feat(core): lifecycle — awaken / seal / successor with mementos and inheritance"
```

---

## Task 4：UI 集成 — 图鉴菜单 + 沉睡 UI + 封存确认 + 自动解锁

**Files:**
- Modify: `miniprogram/app.js` (player schema 加 encyclopedia + archive + inheritance 字段)
- Modify: `miniprogram/pages/main/main.js`

- [ ] **Step 1：更新 `app.js` 的 defaultPlayer + 兼容老存档**

```js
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
    encyclopedia: { creatures: [], items: [], achievements: [] },
    archive: [],
    inheritance: { bonusLevel: 0 },
    flags: {},
    daily: { lastReset: 0 }
  };
}

function migratePlayer(p) {
  if (!p.encyclopedia) p.encyclopedia = { creatures: [], items: [], achievements: [] };
  if (!p.archive) p.archive = [];
  if (!p.inheritance) p.inheritance = { bonusLevel: 0 };
  if (!p.flags) p.flags = {};
}
```

在 `_loadAndSettle` 中：

```js
let player = loadPlayer();
if (!player) player = defaultPlayer();
else migratePlayer(player);
savePlayer(player);
```

- [ ] **Step 2：在 `main.js` 加图鉴 / 状态 / 唤醒封存菜单入口**

加 require：
```js
const enc = require('../../core/encyclopedia');
const ach = require('../../core/achievements');
const lc = require('../../core/lifecycle');
const ITEMS = require('../../data/items.js');
```

把 MAIN_MENU 加入 "图鉴" 项：
```js
const MAIN_MENU = [
  { id: 'feed', label: '喂食' },
  { id: 'pet', label: '摸摸' },
  { id: 'play', label: '玩耍' },
  { id: 'clean', label: '清洁' },
  { id: 'sleep', label: '休眠' },
  { id: 'medicine', label: '药品' },
  { id: 'explore', label: '探索' },
  { id: 'shop', label: '商店' },
  { id: 'encyclopedia', label: '图鉴' }
];
```

在 `_selectMenu` 中处理 `encyclopedia`：
```js
if (item.id === 'encyclopedia') {
  return this.setData({
    view: 'encyc_menu', cursor: 0,
    submenu: [
      { id: 'enc:creatures', label: '生物图鉴' },
      { id: 'enc:items',     label: '物品图鉴' },
      { id: 'enc:archive',   label: '封存档案' },
      { id: 'enc:ach',       label: '成就' }
    ]
  });
}

if (item.id.startsWith('enc:')) {
  const tab = item.id.slice(4);
  const player = this.data.player;
  let entries = [];
  if (tab === 'creatures') {
    entries = enc.listCreatures(player).map(c => ({
      id: 'detail', label: c.unlocked ? c.name : `??? (${c.id})`
    }));
  } else if (tab === 'items') {
    entries = enc.listItems(player).map(i => ({
      id: 'detail', label: i.unlocked ? i.name : '???'
    }));
  } else if (tab === 'archive') {
    entries = (player.archive || []).map(a => ({
      id: 'detail',
      label: `${a.name} L${a.maxLevel} (${a.finalStage})`
    }));
    if (entries.length === 0) entries = [{ id: 'noop', label: '（暂无封存档案）' }];
  } else if (tab === 'ach') {
    entries = ach.listAll(player).map(a => ({
      id: 'detail', label: `${a.unlocked ? '✓' : '·'} ${a.name}`
    }));
  }
  return this.setData({ view: 'encyc_list', cursor: 0, submenu: entries });
}
```

- [ ] **Step 3：探索回收时自动解锁物品图鉴 + 触发成就**

修改 `_openLootModal`：

```js
_openLootModal() {
  const pet = this.data.pet;
  const player = this.data.player;
  const result = exploration.complete(player, pet, { now: Date.now() });
  if (!result.success) return;

  for (const d of result.drops) {
    enc.addItem(player, d.itemId);
  }
  enc.addCreature(player, pet.stage);
  if (pet.branch) enc.addCreature(player, 'adult_' + pet.branch);

  const newAch = ach.checkAchievements(player, pet);

  const lines = [];
  for (const d of result.drops) {
    const meta = ITEMS[d.itemId];
    lines.push(`${meta ? meta.name : d.itemId}${d.pityTriggered ? '·保底' : ''}`);
  }
  lines.push(`怪豆+${result.beans}`);
  if (result.event) lines.push(`★ ${result.event.text}`);
  if (newAch.length > 0) lines.push(`🏆 ${newAch.length} 项新成就`);

  const submenu = [{ id: 'loot:ok', label: '收下（按 B）' }];
  this.setData({ view: 'loot_modal', cursor: 0, submenu, narration: lines.join(' · ') });
  this._lootShown = true;
  this._persist();
}
```

- [ ] **Step 4：沉睡态 UI 显示 + 唤醒/封存菜单**

在 `_render` 主屏渲染分支加沉睡态判断（在 exploring/explorationDone 检测之后）：

```js
if (pet.status === 'sleeping') {
  ctx.fillStyle = COLOR_PIXEL;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = 'bold 18px sans-serif';
  ctx.fillText('它沉睡了', w / 2, h / 2 - 14);
  ctx.font = '14px sans-serif';
  ctx.fillText('按 A 选择 · 唤醒 / 封存', w / 2, h / 2 + 14);
  ctx.textAlign = 'left';
  // 跳过 sprite 绘制
} else if (...) { /* 原有的 exploring / done / sprite */ }
```

在 `_onButton` 沉睡态拦截：

```js
if (pet.status === 'sleeping' && view === 'idle') {
  if (key === 'A') {
    this.setData({
      view: 'sleep_menu', cursor: 0,
      submenu: [
        { id: 'awaken', label: '唤醒（用药水）' },
        { id: 'seal',   label: '封存（不可逆）' }
      ]
    });
  }
  return;
}
```

在 `_selectMenu` 加 `awaken` / `seal` / 二次确认：

```js
if (item.id === 'awaken') {
  const r = lc.awaken(this.data.player, this.data.pet);
  this._setNarr(r.message);
  this._persist();
  this.setData({ view: 'idle', cursor: 0, submenu: [] });
  return;
}
if (item.id === 'seal') {
  return this.setData({
    view: 'seal_confirm', cursor: 0,
    submenu: [
      { id: 'seal:no', label: '取消' },
      { id: 'seal:yes', label: '确认封存（不可逆）' }
    ]
  });
}
if (item.id === 'seal:no') return this._back();
if (item.id === 'seal:yes') {
  const r = lc.seal(this.data.player, this.data.pet, { now: Date.now() });
  this._setNarr(r.message);
  // 立刻领养新蛋（succession）
  const newPet = lc.createSuccessor(this.data.player, Date.now(), '琥珀');
  this.setData({ pet: newPet, view: 'idle', cursor: 0, submenu: [] });
  this._persist();
  return;
}
```

- [ ] **Step 5：跑测试**

Run: `npx jest`
Expected: 之前 141 + 新增（achievements ~9 + encyclopedia ~7 + lifecycle ~8）= 约 165 PASS

- [ ] **Step 6：在微信开发者工具中验证**

- [ ] 主菜单出现"图鉴"
- [ ] 进图鉴 → 4 个 Tab 全部可进入
- [ ] 物品图鉴里没解锁的显示 `???`，已解锁的显示中文名
- [ ] 探索回收后图鉴自动加入对应物品
- [ ] 进化 / 升 5 级时成就解锁，弹窗带成就提示
- [ ] 模拟健康归零（在调试器把 pet.stats.health 改 0 + applyDecay）→ 主屏显示 "它沉睡了"
- [ ] 按 A → 唤醒 / 封存菜单
- [ ] 选封存 → 二次确认 → 选确认 → archive 加 1，新蛋出现
- [ ] 商店此时出现"封存契约"（has_experienced_sleep flag 解锁）

- [ ] **Step 7：提交**

```bash
git add miniprogram/app.js miniprogram/pages/main/main.js
git commit -m "feat(integration): encyclopedia menu, sleep state UI, seal confirmation, succession"
```

---

## Task 5：最终验收 + tag

- [ ] **Step 1：跑全套测试 → PASS**

- [ ] **Step 2：视觉验收**（按 Task 4 Step 6 清单）

- [ ] **Step 3：打 tag**

```bash
git tag plan-05-done -m "Plan 5 (Encyclopedia / Sleep / Seal) complete"
```

- [ ] **Step 4：更新 roadmap**

```markdown
- [x] **Plan 5 完成**（YYYY-MM-DD）— 图鉴 + 沉睡 + 封存 + 沉眠遗赠 + 成就（git tag `plan-05-done`）
- [ ] Plan 6 待启动（广告 + 提审）
```

- [ ] **Step 5：提交 roadmap**

```bash
git add docs/superpowers/plans/2026-04-26-roadmap.md
git commit -m "docs: mark plan 5 complete in roadmap"
```

---

## Plan 5 验收标准

- [x] 3 个新 core 模块（achievements / encyclopedia / lifecycle）TDD 通过
- [x] 1 个新 data 文件（achievements，15+ 条目）
- [x] 4 Tab 图鉴可视
- [x] 探索回收自动解锁物品图鉴 + 检查成就
- [x] 沉睡态 UI 显示 + 唤醒 / 封存可选
- [x] 封存 → 进 archive + 出纪念物 + 沉眠遗赠 +1（封顶 5）
- [x] 封存后立刻领养新蛋（继承等级 +N）
- [x] 商店"封存契约"在首次沉睡后解锁
- [x] git tag `plan-05-done` 已打

---

## Plan 5 完成后的状态（交接给 Plan 6）

- 完整长期循环闭环：养 → 沉睡 → 封存 → 新蛋继承 → 再养
- 6 个广告位的"看视频"占位都已留好（Plan 6 只需替换为真实 wx.createRewardedVideoAd）
- 图鉴 / 成就为后续美术 / 文案迭代提供了固定的展示框架
