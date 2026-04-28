# Plan 2：宠物核心（Pet Core）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 实现宠物的全部"内部"机制：状态数据模型 + 时间衰减算法 + 阶段进化逻辑 + 1-bit 像素渲染引擎 + 暖蛋孵化交互 + 离线结算 + 本地持久化。完成后用户能在 LCD 屏看到一只活着的"蛋"，按 B 暖蛋 5 次后孵化成幼体；幼体 idle 动画持续播放；状态值随时间衰减；关掉小程序再打开能恢复上次状态。

**Architecture:**
- **Logic Foundation（核心层，纯 JS）**：`core/pet.js`（数据模型 + 工厂）、`core/decay.js`（衰减算法）、`core/time.js`（离线时长结算）、`core/stage.js`（阶段判定）。全部纯函数，可单元测试。
- **Render Engine（渲染层）**：`render/sprite.js`（1-bit bitmap → Canvas 绘制）、`render/animation.js`（多帧动画切换）、`render/ui.js`（状态条 / 文字）。
- **Static Data（数据层）**：`data/sprites/*.json`（蛋 / 幼体的 0/1 像素帧）、`tools/png-to-bitmap.js`（PNG → JSON 转换脚本）。
- **Integration**：在 `lcd-screen.js` 中接入 pet store + 渲染器；按钮事件驱动状态机；`app.js` 启动时做离线结算 + 持久化。

**Tech Stack:** 微信小程序原生 · CommonJS · Jest（核心层 TDD）· Canvas 2D（沿用 Plan 1）

---

## 文件结构（本计划完成后新增 / 修改）

```
1-bit Virtual Pet/
├── miniprogram/
│   ├── core/                              ← 新增
│   │   ├── pet.js                         # 宠物 factory + schema 默认值
│   │   ├── decay.js                       # 衰减系数 + 在线/离线衰减算法
│   │   ├── time.js                        # 时间结算工具（max 24h）
│   │   └── stage.js                       # 阶段进化判定 + 偏好向量
│   ├── render/                            ← 新增
│   │   ├── sprite.js                      # 1-bit bitmap → Canvas
│   │   ├── animation.js                   # 帧序列驱动
│   │   └── ui.js                          # LCD 状态条 + 叙事文字
│   ├── data/                              ← 新增
│   │   └── sprites/
│   │       ├── egg.json                   # 蛋的 idle / crack 帧
│   │       └── larva.json                 # 幼体的 idle / sleep 帧
│   ├── components/lcd-screen/lcd-screen.js  # 大改：接入 pet store + 渲染器
│   ├── pages/main/main.js                 # 改：启动结算 + 按钮 → 状态机
│   └── app.js                             # 改：onShow 做离线结算
├── tests/
│   ├── core/                              ← 新增
│   │   ├── pet.test.js
│   │   ├── decay.test.js
│   │   ├── time.test.js
│   │   └── stage.test.js
│   └── render/                            ← 新增
│       └── sprite.test.js
└── tools/
    └── png-to-bitmap.js                   ← 新增（开发期工具，不打包）
```

---

## Task 1：宠物数据模型 + 工厂函数（TDD）

**Files:**
- Create: `tests/core/pet.test.js`
- Create: `miniprogram/core/pet.js`

> 这是后续所有逻辑的"地基"。其他模块都操作 pet 对象，所以先把数据形状钉死。

- [ ] **Step 1：写失败的测试**

`tests/core/pet.test.js`：

```js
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
```

- [ ] **Step 2：运行测试验证失败**

Run: `npx jest tests/core/pet.test.js`
Expected: 模块找不到错误

- [ ] **Step 3：实现**

`miniprogram/core/pet.js`：

```js
const PET_VERSION = 1;

const PERSONALITIES = ['贪吃', '嗜睡', '暴躁', '温和', '好奇', '胆小', '神秘', '友好'];

function pickPersonality() {
  return PERSONALITIES[Math.floor(Math.random() * PERSONALITIES.length)];
}

function createPet({ now, name = '无名', inheritedBonus = 0 }) {
  const bonus = Math.min(5, Math.max(0, inheritedBonus));
  return {
    version: PET_VERSION,
    id: `pet_${now}_${Math.floor(Math.random() * 1e6)}`,
    name,
    birthAt: now,
    lastUpdate: now,

    stage: 'egg',
    branch: null,
    personality: pickPersonality(),

    level: 1 + bonus,
    exp: 0,

    stats: { hunger: 80, energy: 80, health: 100 },
    cleanliness: 100,

    preferenceVector: { feast: 0, symbiosis: 0, mutation: 0 },

    status: 'alive',
    sleepingSince: null,

    buffs: [],
    diseases: [],
    achievements: [],

    // 蛋阶段的暖蛋次数（孵化条件：5 次）
    eggTaps: 0
  };
}

module.exports = { createPet, PET_VERSION, PERSONALITIES };
```

- [ ] **Step 4：运行测试验证通过**

Run: `npx jest tests/core/pet.test.js`
Expected: 6 个测试全部 PASS

- [ ] **Step 5：提交**

```bash
git add tests/core/pet.test.js miniprogram/core/pet.js
git commit -m "feat(core): pet factory with default schema and inheritance bonus"
```

---

## Task 2：时间结算工具 + 衰减算法（TDD）

**Files:**
- Create: `tests/core/time.test.js`
- Create: `tests/core/decay.test.js`
- Create: `miniprogram/core/time.js`
- Create: `miniprogram/core/decay.js`

- [ ] **Step 1：写 time 测试**

`tests/core/time.test.js`：

```js
const { elapsedCapped, MAX_OFFLINE_MS } = require('../../miniprogram/core/time');

describe('elapsedCapped', () => {
  test('返回 now - lastUpdate', () => {
    expect(elapsedCapped(2000, 1000)).toBe(1000);
  });

  test('封顶到 24 小时（MAX_OFFLINE_MS）', () => {
    const lastUpdate = 0;
    const veryFarFuture = 999 * 24 * 60 * 60 * 1000;
    expect(elapsedCapped(veryFarFuture, lastUpdate)).toBe(MAX_OFFLINE_MS);
  });

  test('负值（now < lastUpdate，时钟回拨）返回 0', () => {
    expect(elapsedCapped(500, 1000)).toBe(0);
  });

  test('MAX_OFFLINE_MS 等于 24 小时', () => {
    expect(MAX_OFFLINE_MS).toBe(24 * 60 * 60 * 1000);
  });
});
```

- [ ] **Step 2：实现 time**

`miniprogram/core/time.js`：

```js
const MAX_OFFLINE_MS = 24 * 60 * 60 * 1000;

function elapsedCapped(now, lastUpdate) {
  const diff = now - lastUpdate;
  if (diff < 0) return 0;
  return Math.min(diff, MAX_OFFLINE_MS);
}

module.exports = { elapsedCapped, MAX_OFFLINE_MS };
```

- [ ] **Step 3：跑 time 测试 → PASS**

Run: `npx jest tests/core/time.test.js`
Expected: 4 个测试 PASS

- [ ] **Step 4：写 decay 测试**

`tests/core/decay.test.js`：

```js
const {
  decayMultiplier,
  recoveryMultiplier,
  hungerIntervalMs,
  applyDecay
} = require('../../miniprogram/core/decay');

describe('decayMultiplier', () => {
  test('L1 = 1.0', () => {
    expect(decayMultiplier(1)).toBeCloseTo(1.0);
  });
  test('L10 ≈ 0.73', () => {
    expect(decayMultiplier(10)).toBeCloseTo(0.73, 2);
  });
  test('封底 0.4', () => {
    expect(decayMultiplier(100)).toBe(0.4);
  });
});

describe('recoveryMultiplier', () => {
  test('L1 = 1.0', () => {
    expect(recoveryMultiplier(1)).toBeCloseTo(1.0);
  });
  test('封顶 1.5', () => {
    expect(recoveryMultiplier(100)).toBe(1.5);
  });
});

describe('hungerIntervalMs', () => {
  test('L1 = 15 分钟', () => {
    expect(hungerIntervalMs(1)).toBe(15 * 60 * 1000);
  });
  test('L10 衰减节奏变慢', () => {
    expect(hungerIntervalMs(10)).toBeGreaterThan(hungerIntervalMs(1));
  });
});

describe('applyDecay', () => {
  function basePet(overrides = {}) {
    return {
      stage: 'larva',
      status: 'alive',
      level: 1,
      stats: { hunger: 80, energy: 80, health: 100 },
      buffs: [],
      diseases: [],
      lastUpdate: 0,
      sleepingSince: null,
      ...overrides
    };
  }

  test('15 分钟扣 1 点饱食（L1）', () => {
    const pet = basePet();
    applyDecay(pet, 15 * 60 * 1000);
    expect(pet.stats.hunger).toBe(79);
  });

  test('60 分钟扣 4 点饱食（L1）', () => {
    const pet = basePet();
    applyDecay(pet, 60 * 60 * 1000);
    expect(pet.stats.hunger).toBe(76);
  });

  test('沉睡态完全冻结（不衰减）', () => {
    const pet = basePet({ status: 'sleeping' });
    applyDecay(pet, 24 * 60 * 60 * 1000);
    expect(pet.stats).toEqual({ hunger: 80, energy: 80, health: 100 });
  });

  test('蛋阶段完全不衰减（蛋是孵化仪式，不计时）', () => {
    const pet = basePet({ stage: 'egg' });
    applyDecay(pet, 24 * 60 * 60 * 1000);
    expect(pet.stats).toEqual({ hunger: 80, energy: 80, health: 100 });
  });

  test('饱食归 0 持续 6 小时后健康开始扣', () => {
    const pet = basePet({ stats: { hunger: 0, energy: 80, health: 100 } });
    applyDecay(pet, 7 * 60 * 60 * 1000); // 7 小时
    // 1 小时（6h 后）扣 1 点
    expect(pet.stats.health).toBeLessThan(100);
  });

  test('健康归 0 触发沉睡状态', () => {
    const pet = basePet({ stats: { hunger: 0, energy: 0, health: 1 } });
    pet.lastUpdate = 0;
    applyDecay(pet, 24 * 60 * 60 * 1000);
    expect(pet.stats.health).toBe(0);
    expect(pet.status).toBe('sleeping');
    expect(pet.sleepingSince).not.toBeNull();
  });

  test('静养剂 buff 完全冻结衰减', () => {
    const pet = basePet({
      buffs: [{ id: 'calm_potion', expireAt: 999999999999 }]
    });
    applyDecay(pet, 24 * 60 * 60 * 1000);
    expect(pet.stats).toEqual({ hunger: 80, energy: 80, health: 100 });
  });

  test('数值不会跌破 0', () => {
    const pet = basePet({ stats: { hunger: 1, energy: 1, health: 100 } });
    applyDecay(pet, 999 * 60 * 60 * 1000);
    expect(pet.stats.hunger).toBe(0);
    expect(pet.stats.energy).toBeGreaterThanOrEqual(0);
  });
});
```

- [ ] **Step 5：实现 decay**

`miniprogram/core/decay.js`：

```js
const HUNGER_BASE_INTERVAL = 15 * 60 * 1000;     // L1：15 分钟扣 1 点
const HEALTH_PUNISH_INTERVAL = 60 * 60 * 1000;   // 状态归 0 后，每小时扣 1 健康
const STARVATION_GRACE_MS = 6 * 60 * 60 * 1000;  // 饱食 0 持续 6 小时才开始扣健康
const ENERGY_PASSIVE_INTERVAL = 30 * 60 * 1000;  // 在线被动能量衰减（动作主消耗在 Plan 3）

function decayMultiplier(level) {
  return Math.max(0.4, 1 - 0.03 * (level - 1));
}

function recoveryMultiplier(level) {
  return Math.min(1.5, 1 + 0.025 * (level - 1));
}

function hungerIntervalMs(level) {
  return HUNGER_BASE_INTERVAL / decayMultiplier(level);
}

function isCalmActive(pet, now = Date.now()) {
  return pet.buffs.some(b => b.id === 'calm_potion' && b.expireAt > now);
}

/**
 * Apply decay to pet stats based on elapsed milliseconds.
 * Mutates pet in place. Caller is responsible for setting pet.lastUpdate after.
 */
function applyDecay(pet, elapsedMs) {
  if (elapsedMs <= 0) return;
  if (pet.status === 'sleeping' || pet.status === 'sealed') return;
  // 蛋阶段是孵化仪式，不计时不衰减
  if (pet.stage === 'egg') return;
  if (isCalmActive(pet)) return;

  const interval = hungerIntervalMs(pet.level);
  const hungerLost = Math.floor(elapsedMs / interval);
  pet.stats.hunger = Math.max(0, pet.stats.hunger - hungerLost);

  const energyLost = Math.floor(elapsedMs / (ENERGY_PASSIVE_INTERVAL / decayMultiplier(pet.level)));
  pet.stats.energy = Math.max(0, pet.stats.energy - energyLost);

  // 饱食 / 能量归 0 长时间后扣健康
  if (pet.stats.hunger === 0 || pet.stats.energy === 0) {
    const punishHours = Math.floor(Math.max(0, elapsedMs - STARVATION_GRACE_MS) / HEALTH_PUNISH_INTERVAL);
    pet.stats.health = Math.max(0, pet.stats.health - punishHours);
  }

  if (pet.stats.health <= 0 && pet.status === 'alive') {
    pet.status = 'sleeping';
    pet.sleepingSince = pet.lastUpdate + elapsedMs;
  }
}

module.exports = {
  decayMultiplier,
  recoveryMultiplier,
  hungerIntervalMs,
  applyDecay,
  HUNGER_BASE_INTERVAL,
  STARVATION_GRACE_MS
};
```

- [ ] **Step 6：跑 decay 测试 → 全 PASS**

Run: `npx jest tests/core/decay.test.js`
Expected: 14 个测试 PASS

- [ ] **Step 7：跑全套测试**

Run: `npx jest`
Expected: 之前 16 + 新增 6（pet）+ 4（time）+ 14（decay）= 40 个测试 PASS

- [ ] **Step 8：提交**

```bash
git add tests/core/ miniprogram/core/
git commit -m "feat(core): time-capped offline elapsed and stat decay with level-scaled rates"
```

---

## Task 3：阶段进化判定（TDD）

**Files:**
- Create: `tests/core/stage.test.js`
- Create: `miniprogram/core/stage.js`

> 阶段判定：蛋 → 幼体（暖蛋 5 次）→ 成长体（L5 + 累计 ≥ 2 天）→ 末段（L12 + 偏好向量主导）

- [ ] **Step 1：写测试**

`tests/core/stage.test.js`：

```js
const { tryEvolve, EGG_HATCH_TAPS } = require('../../miniprogram/core/stage');

function basePet(overrides = {}) {
  return {
    stage: 'egg',
    branch: null,
    level: 1,
    birthAt: 0,
    eggTaps: 0,
    preferenceVector: { feast: 0, symbiosis: 0, mutation: 0 },
    ...overrides
  };
}

describe('tryEvolve', () => {
  test('蛋阶段：暖蛋未满 5 次不孵化', () => {
    const pet = basePet({ eggTaps: 4 });
    const changed = tryEvolve(pet, { now: 1000 });
    expect(changed).toBe(false);
    expect(pet.stage).toBe('egg');
  });

  test('蛋阶段：暖蛋满 5 次孵化为幼体', () => {
    const pet = basePet({ eggTaps: 5 });
    const changed = tryEvolve(pet, { now: 1000 });
    expect(changed).toBe(true);
    expect(pet.stage).toBe('larva');
  });

  test('幼体不会因等级低自动进化', () => {
    const pet = basePet({ stage: 'larva', level: 4, birthAt: 0 });
    const changed = tryEvolve(pet, { now: 999 });
    expect(changed).toBe(false);
    expect(pet.stage).toBe('larva');
  });

  test('幼体 L5 + 存活 ≥ 2 天 → 成长体', () => {
    const pet = basePet({ stage: 'larva', level: 5, birthAt: 0 });
    const twoDaysLater = 2 * 24 * 60 * 60 * 1000;
    const changed = tryEvolve(pet, { now: twoDaysLater });
    expect(changed).toBe(true);
    expect(pet.stage).toBe('growth');
  });

  test('幼体 L5 但存活不足 2 天不进化', () => {
    const pet = basePet({ stage: 'larva', level: 5, birthAt: 0 });
    const oneDay = 24 * 60 * 60 * 1000;
    expect(tryEvolve(pet, { now: oneDay })).toBe(false);
    expect(pet.stage).toBe('larva');
  });

  test('成长体 L12 + 偏好暴食主导 → adult/feast', () => {
    const pet = basePet({
      stage: 'growth',
      level: 12,
      preferenceVector: { feast: 5, symbiosis: 1, mutation: 0 }
    });
    const changed = tryEvolve(pet, { now: 1 });
    expect(changed).toBe(true);
    expect(pet.stage).toBe('adult');
    expect(pet.branch).toBe('feast');
  });

  test('成长体 L12 + 偏好变异主导 → adult/mutation', () => {
    const pet = basePet({
      stage: 'growth',
      level: 12,
      preferenceVector: { feast: 1, symbiosis: 1, mutation: 7 }
    });
    tryEvolve(pet, { now: 1 });
    expect(pet.branch).toBe('mutation');
  });

  test('成长体 L12 + 三向量全为 0 → 兜底 symbiosis', () => {
    const pet = basePet({
      stage: 'growth',
      level: 12,
      preferenceVector: { feast: 0, symbiosis: 0, mutation: 0 }
    });
    tryEvolve(pet, { now: 1 });
    expect(pet.branch).toBe('symbiosis');
  });

  test('成长体 L11 不进化（未达等级）', () => {
    const pet = basePet({
      stage: 'growth',
      level: 11,
      preferenceVector: { feast: 99, symbiosis: 0, mutation: 0 }
    });
    expect(tryEvolve(pet, { now: 1 })).toBe(false);
  });

  test('已是末段不重复进化', () => {
    const pet = basePet({ stage: 'adult', branch: 'feast', level: 20 });
    expect(tryEvolve(pet, { now: 1 })).toBe(false);
  });

  test('EGG_HATCH_TAPS 是 5', () => {
    expect(EGG_HATCH_TAPS).toBe(5);
  });
});
```

- [ ] **Step 2：运行测试验证失败**

Run: `npx jest tests/core/stage.test.js`
Expected: 模块找不到错误

- [ ] **Step 3：实现**

`miniprogram/core/stage.js`：

```js
const EGG_HATCH_TAPS = 5;
const GROWTH_LEVEL = 5;
const GROWTH_MIN_AGE_MS = 2 * 24 * 60 * 60 * 1000;
const ADULT_LEVEL = 12;

function tryEvolve(pet, { now }) {
  if (pet.stage === 'egg') {
    if (pet.eggTaps >= EGG_HATCH_TAPS) {
      pet.stage = 'larva';
      return true;
    }
    return false;
  }

  if (pet.stage === 'larva') {
    if (pet.level >= GROWTH_LEVEL && (now - pet.birthAt) >= GROWTH_MIN_AGE_MS) {
      pet.stage = 'growth';
      return true;
    }
    return false;
  }

  if (pet.stage === 'growth') {
    if (pet.level >= ADULT_LEVEL) {
      pet.branch = pickBranch(pet.preferenceVector);
      pet.stage = 'adult';
      return true;
    }
    return false;
  }

  return false;
}

function pickBranch(vec) {
  const { feast, symbiosis, mutation } = vec;
  const max = Math.max(feast, symbiosis, mutation);
  if (max === 0) return 'symbiosis'; // 兜底
  if (mutation === max) return 'mutation';
  if (feast === max) return 'feast';
  return 'symbiosis';
}

module.exports = {
  tryEvolve,
  pickBranch,
  EGG_HATCH_TAPS,
  GROWTH_LEVEL,
  GROWTH_MIN_AGE_MS,
  ADULT_LEVEL
};
```

- [ ] **Step 4：运行测试验证通过**

Run: `npx jest tests/core/stage.test.js`
Expected: 11 个测试 PASS

- [ ] **Step 5：提交**

```bash
git add tests/core/stage.test.js miniprogram/core/stage.js
git commit -m "feat(core): stage progression — egg→larva→growth→adult with preference branching"
```

---

## Task 4：PNG → bitmap 工具脚本 + 蛋/幼体像素数据

**Files:**
- Create: `tools/png-to-bitmap.js`
- Create: `miniprogram/data/sprites/egg.json`
- Create: `miniprogram/data/sprites/larva.json`

> 工具脚本是开发期的"像素图编译器"。但 Plan 2 第一版我们直接手写 0/1 数组（无需运行脚本），脚本本身只为后续美术迭代准备。

- [ ] **Step 1：创建 `tools/png-to-bitmap.js`（脚本本体）**

```js
#!/usr/bin/env node
// 用法：node tools/png-to-bitmap.js input.png > output.json
// 把任意 PNG 转为 1-bit 0/1 数组（按亮度阈值二值化）。
// 依赖：npm i pngjs --save-dev（按需）

const fs = require('fs');

function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: node png-to-bitmap.js <input.png>');
    process.exit(1);
  }
  let PNG;
  try {
    PNG = require('pngjs').PNG;
  } catch (e) {
    console.error('Missing dep: npm install --save-dev pngjs');
    process.exit(1);
  }
  const buffer = fs.readFileSync(inputPath);
  const png = PNG.sync.read(buffer);
  const { width, height, data } = png;
  const threshold = 128;
  const bitmap = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const idx = (width * y + x) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2], a = data[idx + 3];
      // 透明 = 0；不透明则按亮度阈值
      if (a < 128) { row.push(0); continue; }
      const brightness = (r + g + b) / 3;
      row.push(brightness < threshold ? 1 : 0);
    }
    bitmap.push(row);
  }
  console.log(JSON.stringify({
    width,
    height,
    frames: [{ name: 'idle_1', duration: 800, bitmap }]
  }, null, 2));
}

main();
```

- [ ] **Step 2：手写 `miniprogram/data/sprites/egg.json`（16×16 蛋形 + 2 帧 idle 抖动）**

```json
{
  "width": 16,
  "height": 16,
  "frames": [
    {
      "name": "idle_1",
      "duration": 800,
      "bitmap": [
        [0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0],
        [0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,1,1,1,1,1,0,0,0,0,1,1,1,1,1,0],
        [0,1,1,1,1,0,0,0,0,0,0,1,1,1,1,0],
        [0,1,1,1,0,0,0,0,0,0,0,0,1,1,1,0],
        [0,1,1,1,0,0,0,0,0,0,0,0,1,1,1,0],
        [0,1,1,1,1,0,0,0,0,0,0,1,1,1,1,0],
        [0,1,1,1,1,1,0,0,0,0,1,1,1,1,1,0],
        [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0]
      ]
    },
    {
      "name": "idle_2",
      "duration": 800,
      "bitmap": [
        [0,0,0,0,0,0,1,1,1,1,0,0,0,0,0,0],
        [0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
        [0,1,1,1,1,1,0,1,1,0,1,1,1,1,1,0],
        [0,1,1,1,1,0,0,1,1,0,0,1,1,1,1,0],
        [0,1,1,1,1,0,0,1,1,0,0,1,1,1,1,0],
        [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
        [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
        [0,1,1,1,1,1,1,1,1,1,1,1,1,1,1,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0]
      ]
    }
  ]
}
```

- [ ] **Step 3：手写 `miniprogram/data/sprites/larva.json`（16×16 幼体 idle 2 帧）**

```json
{
  "width": 16,
  "height": 16,
  "frames": [
    {
      "name": "idle_1",
      "duration": 600,
      "bitmap": [
        [0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0],
        [0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0],
        [0,0,0,1,1,1,0,1,1,0,1,1,1,0,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,1,0,1,1,1,1,1,1,1,1,0,1,0,0],
        [0,0,1,0,0,1,1,1,1,1,1,0,0,1,0,0],
        [0,0,0,0,0,1,1,0,0,1,1,0,0,0,0,0],
        [0,0,0,0,0,1,0,0,0,0,1,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
      ]
    },
    {
      "name": "idle_2",
      "duration": 600,
      "bitmap": [
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,1,1,1,1,1,1,0,0,0,0,0],
        [0,0,0,0,1,1,1,1,1,1,1,1,0,0,0,0],
        [0,0,0,1,1,1,0,1,1,0,1,1,1,0,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,1,1,1,1,1,1,1,1,1,1,1,1,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,0,1,1,1,1,1,1,1,1,1,1,0,0,0],
        [0,0,1,0,1,1,1,1,1,1,1,1,0,1,0,0],
        [0,0,1,0,0,1,1,0,0,1,1,0,0,1,0,0],
        [0,0,0,0,0,1,1,0,0,1,1,0,0,0,0,0],
        [0,0,0,0,0,1,0,0,0,0,1,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0]
      ]
    }
  ]
}
```

- [ ] **Step 4：提交**

```bash
git add tools/png-to-bitmap.js miniprogram/data/sprites/
git commit -m "feat(data): egg + larva 16x16 bitmap sprites and PNG conversion tool"
```

---

## Task 5：Sprite 渲染器 + Animation 系统（TDD 部分）

**Files:**
- Create: `tests/render/sprite.test.js`
- Create: `miniprogram/render/sprite.js`
- Create: `miniprogram/render/animation.js`

> sprite.js 是纯函数（绘制 bitmap 到 ctx），可单元测试。animation.js 处理时间→帧索引的逻辑，也可测。

- [ ] **Step 1：写 sprite 测试**

`tests/render/sprite.test.js`：

```js
const { drawBitmap } = require('../../miniprogram/render/sprite');

function makeMockCtx() {
  return {
    fillStyle: null,
    fillRectCalls: [],
    fillRect(x, y, w, h) {
      this.fillRectCalls.push({ x, y, w, h, color: this.fillStyle });
    }
  };
}

describe('drawBitmap', () => {
  test('只绘制值为 1 的像素', () => {
    const ctx = makeMockCtx();
    const bitmap = [
      [1, 0, 1],
      [0, 1, 0]
    ];
    drawBitmap(ctx, bitmap, { x: 0, y: 0, scale: 1, color: '#000' });
    expect(ctx.fillRectCalls.length).toBe(3);
  });

  test('使用指定 scale 放大', () => {
    const ctx = makeMockCtx();
    const bitmap = [[1]];
    drawBitmap(ctx, bitmap, { x: 0, y: 0, scale: 4, color: '#000' });
    expect(ctx.fillRectCalls[0]).toEqual({ x: 0, y: 0, w: 4, h: 4, color: '#000' });
  });

  test('应用偏移 x/y', () => {
    const ctx = makeMockCtx();
    const bitmap = [[1]];
    drawBitmap(ctx, bitmap, { x: 10, y: 20, scale: 2, color: '#abc' });
    expect(ctx.fillRectCalls[0]).toEqual({ x: 10, y: 20, w: 2, h: 2, color: '#abc' });
  });

  test('空 bitmap 不绘制', () => {
    const ctx = makeMockCtx();
    drawBitmap(ctx, [], { x: 0, y: 0, scale: 1, color: '#000' });
    expect(ctx.fillRectCalls).toEqual([]);
  });
});

const { frameAt } = require('../../miniprogram/render/animation');

describe('frameAt', () => {
  const sprite = {
    frames: [
      { name: 'a', duration: 100 },
      { name: 'b', duration: 200 },
      { name: 'c', duration: 300 }
    ]
  };

  test('t=0 返回第 0 帧', () => {
    expect(frameAt(sprite, 0).name).toBe('a');
  });

  test('t=150 落在第 1 帧（100~300）', () => {
    expect(frameAt(sprite, 150).name).toBe('b');
  });

  test('t=350 落在第 2 帧（300~600）', () => {
    expect(frameAt(sprite, 350).name).toBe('c');
  });

  test('t 超过总时长循环回放', () => {
    expect(frameAt(sprite, 600).name).toBe('a');
    expect(frameAt(sprite, 750).name).toBe('b');
  });

  test('单帧 sprite 始终返回该帧', () => {
    const single = { frames: [{ name: 'only', duration: 100 }] };
    expect(frameAt(single, 99999).name).toBe('only');
  });
});
```

- [ ] **Step 2：实现 sprite.js**

`miniprogram/render/sprite.js`：

```js
/**
 * 把 1-bit bitmap 绘制到 Canvas 2D context。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number[][]} bitmap - 0/1 二维数组
 * @param {{ x: number, y: number, scale: number, color: string }} opts
 */
function drawBitmap(ctx, bitmap, { x, y, scale, color }) {
  ctx.fillStyle = color;
  for (let row = 0; row < bitmap.length; row++) {
    const line = bitmap[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === 1) {
        ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
      }
    }
  }
}

module.exports = { drawBitmap };
```

- [ ] **Step 3：实现 animation.js**

`miniprogram/render/animation.js`：

```js
/**
 * 给定 sprite（含 frames 数组）和已播放时间 t（毫秒），返回当前帧。
 * 循环播放：t 超过总时长后从头开始。
 */
function frameAt(sprite, t) {
  const frames = sprite.frames;
  if (frames.length === 1) return frames[0];
  let total = 0;
  for (const f of frames) total += f.duration;
  let local = ((t % total) + total) % total;
  for (const f of frames) {
    if (local < f.duration) return f;
    local -= f.duration;
  }
  return frames[0];
}

module.exports = { frameAt };
```

- [ ] **Step 4：跑测试 → PASS**

Run: `npx jest tests/render/sprite.test.js`
Expected: 9 个测试 PASS

- [ ] **Step 5：跑全套**

Run: `npx jest`
Expected: 之前 40 + stage 11 + sprite/animation 9 = 60 个测试 PASS

- [ ] **Step 6：提交**

```bash
git add tests/render/ miniprogram/render/
git commit -m "feat(render): bitmap drawer and frame timing for sprite animation"
```

---

## Task 6：LCD 状态条 UI 渲染

**Files:**
- Create: `miniprogram/render/ui.js`
- Modify: `miniprogram/components/lcd-screen/lcd-screen.js`

> LCD 屏幕顶部状态条：Lv N · 心 × 3 · 饱食条 · 能量条；底部叙事区。

- [ ] **Step 1：实现 `miniprogram/render/ui.js`**

```js
const COLOR_PIXEL = '#2E3D2A';

/**
 * 顶部状态条：Lv | 心 | 饱食条 | 能量条
 */
function drawStatusBar(ctx, pet, { x, y, width, height }) {
  ctx.fillStyle = COLOR_PIXEL;

  // 等级
  ctx.font = 'bold 12px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Lv ${pet.level}`, x + 4, y + height / 2);

  // 心数（health 100 = 3 颗，每 33% 一颗）
  const hearts = Math.max(0, Math.min(3, Math.floor(pet.stats.health / 33) + (pet.stats.health % 33 > 0 ? 1 : 0)));
  drawHearts(ctx, hearts, x + 56, y + height / 2 - 4, 8);

  // 饱食条
  drawBar(ctx, pet.stats.hunger / 100, x + width - 96, y + 4, 44, height - 8);
  // 能量条
  drawBar(ctx, pet.stats.energy / 100, x + width - 48, y + 4, 44, height - 8);
}

function drawHearts(ctx, count, x, y, size) {
  for (let i = 0; i < count; i++) {
    ctx.fillRect(x + i * (size + 2), y, size, size);
    // 简易心形：实际上用方块代替（1-bit 风格保持简洁）
  }
}

function drawBar(ctx, ratio, x, y, w, h) {
  // 边框
  ctx.fillStyle = COLOR_PIXEL;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  // 填充
  const fillW = Math.max(0, Math.floor((w - 4) * ratio));
  ctx.fillRect(x + 2, y + 2, fillW, h - 4);
}

/**
 * 底部叙事文字
 */
function drawNarration(ctx, text, { x, y, maxWidth }) {
  ctx.fillStyle = COLOR_PIXEL;
  ctx.font = '13px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`> ${text}`, x, y, maxWidth);
}

module.exports = { drawStatusBar, drawNarration, COLOR_PIXEL };
```

- [ ] **Step 2：改 `lcd-screen.js` 接入 pet store + sprite + UI**

完整替换 `miniprogram/components/lcd-screen/lcd-screen.js`：

```js
const { drawBitmap } = require('../../render/sprite');
const { frameAt } = require('../../render/animation');
const { drawStatusBar, drawNarration, COLOR_PIXEL } = require('../../render/ui');
const eggSprite = require('../../data/sprites/egg.json');
const larvaSprite = require('../../data/sprites/larva.json');

const SPRITES = {
  egg: eggSprite,
  larva: larvaSprite,
  growth: larvaSprite,  // Plan 2 占位，未来替换
  adult: larvaSprite    // Plan 2 占位
};

Component({
  properties: {
    pet: {
      type: Object,
      value: null
    },
    narration: {
      type: String,
      value: '它静静地呼吸着…'
    }
  },
  data: {},
  lifetimes: {
    ready() {
      this._initCanvas();
    },
    detached() {
      this._stopped = true;
    }
  },
  methods: {
    _initCanvas() {
      const query = this.createSelectorQuery();
      query.select('#lcd-canvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res || !res[0]) return;
          const canvas = res[0].node;
          const cssWidth = res[0].width;
          const cssHeight = res[0].height;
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
      // 清屏（与外壳 .screen-inner 同色）
      ctx.fillStyle = '#88a08a';
      ctx.fillRect(0, 0, w, h);

      const pet = this.properties.pet;
      if (!pet) return;

      // 顶部状态条
      drawStatusBar(ctx, pet, { x: 0, y: 0, width: w, height: 22 });

      // 中央 sprite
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

      // 蛋阶段：右下角显示已暖蛋次数
      if (pet.stage === 'egg') {
        ctx.font = '11px sans-serif';
        ctx.fillStyle = COLOR_PIXEL;
        ctx.textBaseline = 'bottom';
        ctx.fillText(`暖蛋 ${pet.eggTaps}/5`, w - 70, h - 30);
      }

      // 底部叙事
      drawNarration(ctx, this.properties.narration, { x: 8, y: h - 14, maxWidth: w - 16 });
    }
  }
});
```

- [ ] **Step 3：在微信开发者工具中验证（视觉）**

(此时还没传入 pet 数据，屏幕只有底色 + "它静静地呼吸着…")

- [ ] **Step 4：提交**

```bash
git add miniprogram/render/ui.js miniprogram/components/lcd-screen/lcd-screen.js
git commit -m "feat(render): LCD status bar, sprite render, narration line"
```

---

## Task 7：本地存档持久化（TDD + 集成）

**Files:**
- Create: `miniprogram/core/store.js`
- Create: `tests/core/store.test.js`

> 把 pet + 全局存档读写封装到一处，用 storage 工具底层。

- [ ] **Step 1：写测试**

`tests/core/store.test.js`：

```js
const store = require('../../miniprogram/core/store');
const storage = require('../../miniprogram/utils/storage');

jest.mock('../../miniprogram/utils/storage');

describe('store', () => {
  beforeEach(() => {
    storage.get.mockReset();
    storage.set.mockReset();
  });

  test('loadPet 返回存储中的宠物', () => {
    const pet = { id: 'x', stage: 'egg' };
    storage.get.mockReturnValue(pet);
    expect(store.loadPet()).toEqual(pet);
    expect(storage.get).toHaveBeenCalledWith('pet', null);
  });

  test('loadPet 在无存档时返回 null', () => {
    storage.get.mockReturnValue(null);
    expect(store.loadPet()).toBeNull();
  });

  test('savePet 调用 storage.set', () => {
    const pet = { id: 'x' };
    store.savePet(pet);
    expect(storage.set).toHaveBeenCalledWith('pet', pet);
  });

  test('clearPet 调用 storage.set null', () => {
    store.clearPet();
    expect(storage.set).toHaveBeenCalledWith('pet', null);
  });
});
```

- [ ] **Step 2：实现 store**

`miniprogram/core/store.js`：

```js
const storage = require('../utils/storage');

const KEY_PET = 'pet';

function loadPet() {
  return storage.get(KEY_PET, null);
}

function savePet(pet) {
  return storage.set(KEY_PET, pet);
}

function clearPet() {
  return storage.set(KEY_PET, null);
}

module.exports = { loadPet, savePet, clearPet };
```

- [ ] **Step 3：跑测试 → PASS**

Run: `npx jest tests/core/store.test.js`
Expected: 4 PASS

- [ ] **Step 4：跑全套**

Run: `npx jest`
Expected: 60 + 4 = 64 个测试 PASS

- [ ] **Step 5：提交**

```bash
git add tests/core/store.test.js miniprogram/core/store.js
git commit -m "feat(core): pet store with load/save/clear over storage util"
```

---

## Task 8：app 启动结算 + page 状态机集成

**Files:**
- Modify: `miniprogram/app.js`
- Modify: `miniprogram/pages/main/main.js`
- Modify: `miniprogram/pages/main/main.wxml`

> 启动时：读存档 → 没有就建新蛋 → 离线结算 → 进化判定 → 写回。
> 按按钮 B：蛋阶段 += eggTaps；其他阶段暂不绑动作（后续 Plan 3 接喂食/玩耍/休眠）。

- [ ] **Step 1：改 `miniprogram/app.js`**

```js
const { loadPet, savePet } = require('./core/store');
const { createPet } = require('./core/pet');
const { applyDecay } = require('./core/decay');
const { elapsedCapped } = require('./core/time');
const { tryEvolve } = require('./core/stage');

App({
  globalData: {
    pet: null
  },
  onLaunch() {
    this._loadAndSettle();
  },
  onShow() {
    this._loadAndSettle();
  },
  _loadAndSettle() {
    const now = Date.now();
    let pet = loadPet();
    if (!pet) {
      pet = createPet({ now, name: '琥珀' });
    } else {
      const elapsed = elapsedCapped(now, pet.lastUpdate);
      applyDecay(pet, elapsed);
      pet.lastUpdate = now;
      tryEvolve(pet, { now });
    }
    savePet(pet);
    this.globalData.pet = pet;
  }
});
```

- [ ] **Step 2：改 `miniprogram/pages/main/main.js`**

```js
const bus = require('../../utils/event-bus');
const { savePet } = require('../../core/store');
const { tryEvolve } = require('../../core/stage');

const app = getApp();

const TICK_MS = 30 * 1000;

Page({
  data: {
    pet: null,
    indicators: { hunger: false, sleepy: false, warning: false, message: false },
    ledAlert: false,
    narration: '它静静地呼吸着…'
  },
  onLoad() {
    this.setData({ pet: app.globalData.pet });
    this._refreshIndicators();
    this._handler = ({ key }) => this._onButton(key);
    bus.on('button:press', this._handler);
    this._tick = setInterval(() => this._onTick(), TICK_MS);
  },
  onUnload() {
    bus.off('button:press', this._handler);
    if (this._tick) clearInterval(this._tick);
  },
  _onButton(key) {
    const pet = this.data.pet;
    if (!pet) return;

    if (pet.stage === 'egg' && key === 'B') {
      pet.eggTaps += 1;
      const evolved = tryEvolve(pet, { now: Date.now() });
      if (evolved) {
        this.setData({ narration: '它孵化了！' });
      } else {
        this.setData({ narration: `暖蛋中… ${pet.eggTaps}/5` });
      }
      savePet(pet);
      this.setData({ pet });
    }
    // 其他阶段的按钮交互在 Plan 3 接入
  },
  _onTick() {
    // 在线 tick：用 app.js 同样的结算逻辑（轻量版）
    const pet = this.data.pet;
    if (!pet) return;
    const { applyDecay } = require('../../core/decay');
    const now = Date.now();
    applyDecay(pet, now - pet.lastUpdate);
    pet.lastUpdate = now;
    savePet(pet);
    this.setData({ pet });
    this._refreshIndicators();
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
  }
});
```

- [ ] **Step 3：改 `miniprogram/pages/main/main.wxml` 把 pet 传给 lcd-screen**

```xml
<view class="page">
  <shell indicators="{{indicators}}" ledAlert="{{ledAlert}}">
    <lcd-screen slot="screen" pet="{{pet}}" narration="{{narration}}" />
  </shell>
</view>
```

- [ ] **Step 4：在微信开发者工具中验证**

应看到：
- 屏幕中央有蛋的像素图，按 B 按钮"暖蛋 N/5"递增
- 第 5 次按 B 后蛋消失，幼体出现，叙事 "它孵化了！"
- 顶部状态条显示 Lv 1 + 心 × 3 + 饱食/能量进度条
- 关掉小程序重新打开，状态保持

(Skip — 视觉验收交给人工。)

- [ ] **Step 5：跑全套测试**

Run: `npx jest`
Expected: 64 个测试仍 PASS（没有破坏任何东西）

- [ ] **Step 6：提交**

```bash
git add miniprogram/app.js miniprogram/pages/main/
git commit -m "feat(integration): app lifecycle settlement + page tick + egg incubation interaction"
```

---

## Task 9：最终验收 + tag

**Files:**
- Modify: `docs/superpowers/plans/2026-04-26-roadmap.md`

- [ ] **Step 1：跑全套测试**

Run: `npx jest`
Expected: 64 PASS

- [ ] **Step 2：在微信开发者工具中完整验收**

Checklist：
- [ ] 首次打开 → 显示蛋像素图 + 状态条 + "暖蛋 0/5"
- [ ] 连按 B 5 次 → 蛋孵化为幼体（idle 动画切换）
- [ ] 顶部状态条 Lv 1 + 心 ×3 + 两个进度条全满
- [ ] 关闭小程序 → 重新打开 → 状态保持（幼体仍在）
- [ ] 等待几分钟 → 顶部饱食条略微下降（衰减生效）
- [ ] 状态指示槽和 LED 仍按 Plan 1 的临时按键切换（A/B/C 仍能切饥饿/告警/信件）
- [ ] 单元测试 64 PASS

- [ ] **Step 3：打 Plan 2 完成 tag**

```bash
git tag plan-02-done -m "Plan 2 (Pet Core) complete"
```

- [ ] **Step 4：更新 roadmap**

修改 `docs/superpowers/plans/2026-04-26-roadmap.md` 末尾"当前进度"段：

```markdown
## 当前进度

- [x] 设计文档完成（v1.0，2026-04-26）
- [x] 总体路线图（本文）
- [x] **Plan 1 完成**（2026-04-27）— 外壳 + LCD Canvas + 按钮交互（git tag `plan-01-done`）
- [x] **Plan 2 完成**（2026-04-28）— 宠物核心：状态机 + 衰减 + 离线结算 + 像素渲染 + 暖蛋孵化（git tag `plan-02-done`）
- [ ] Plan 3 待启动（互动 + 商店）
- [ ] Plan 4-6 待启动
```

- [ ] **Step 5：提交 roadmap**

```bash
git add docs/superpowers/plans/2026-04-26-roadmap.md
git commit -m "docs: mark plan 2 complete in roadmap"
```

---

## Plan 2 验收标准

- [x] core 层 4 个模块（pet/time/decay/stage）+ store 全部 TDD，64 测试通过
- [x] render 层 sprite/animation/ui 三个模块就位
- [x] 蛋 + 幼体 16×16 1-bit 像素图就位
- [x] 暖蛋孵化交互可玩（连按 B 5 次孵化）
- [x] 在线 tick（30s 一次）+ 启动离线结算（max 24h）都生效
- [x] 状态变化驱动 shell 指示槽和 LED
- [x] 本地持久化：关闭小程序 → 重开 → 状态保持
- [x] git tag `plan-02-done` 已打

---

## Plan 2 完成后的状态（交接给 Plan 3）

- 宠物状态机完整可工作，Plan 3 只需在 `_onButton` 里接入"喂食 / 玩耍 / 休眠 / 清洁 / 吃药"等动作 → 改 `pet.stats` → 触发 setData
- LCD 渲染器已支持任意 stage 的 sprite，Plan 3 加上互动反馈动画时只需在 sprite JSON 加更多帧名
- 经验/等级目前只有数据 schema，Plan 3 需补"经验来源 → exp += N → 升级"逻辑
- 离线结算逻辑通用，Plan 3 加任何新状态值都按 `applyDecay` 模式补就行
