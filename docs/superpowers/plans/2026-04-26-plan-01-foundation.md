# Plan 1：地基（Foundation）

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 搭建小程序项目骨架、拟物外壳 UI、LCD Canvas 容器、3 按钮交互与震动反馈、4 状态指示槽。完成后用户能在微信开发者工具中看到完整的拟物外壳，按按钮有震动 + 视觉反馈，LCD 屏幕能渲染一个测试色块证明 Canvas 2D + DPR 链路通畅。

**Architecture:** 微信小程序原生（WXML/WXSS + Canvas 2D `type="2d"`）。拟物外壳走 WXSS（圆角、渐变、box-shadow、伪元素贴纸），LCD 屏幕用一个 `<canvas type="2d">` 包在外壳里。组件化：`shell` 负责整个外壳（含按钮、状态灯、贴纸条、状态指示槽），`lcd-screen` 负责 Canvas 屏幕。组件之间通过事件传递（按钮 → 屏幕）。utility 模块（vibrate / storage / event-bus）做 TDD 单元测试。

**Tech Stack:** 微信小程序原生 · Canvas 2D · WXSS · CommonJS · Jest（仅工具模块单元测试）

---

## 文件结构（本计划完成后的最终态）

```
1-bit Virtual Pet/
├── package.json                           # Jest 配置宿主
├── jest.config.js
├── .gitignore
├── project.config.json                    # 微信开发者工具项目配置
├── miniprogram/
│   ├── app.js                             # 入口
│   ├── app.json                           # 路由/全局配置
│   ├── app.wxss                           # 全局拟物色彩 token
│   ├── sitemap.json                       # 索引配置
│   ├── pages/
│   │   └── main/                          # 唯一页面
│   │       ├── main.js
│   │       ├── main.json
│   │       ├── main.wxml
│   │       └── main.wxss
│   ├── components/
│   │   ├── shell/                         # 拟物外壳（外框 / 贴纸 / 按钮 / 灯 / 状态槽）
│   │   │   ├── shell.js
│   │   │   ├── shell.json
│   │   │   ├── shell.wxml
│   │   │   └── shell.wxss
│   │   └── lcd-screen/                    # LCD Canvas 屏幕容器
│   │       ├── lcd-screen.js
│   │       ├── lcd-screen.json
│   │       ├── lcd-screen.wxml
│   │       └── lcd-screen.wxss
│   └── utils/
│       ├── vibrate.js                     # 震动封装（含老版本兜底）
│       ├── storage.js                     # 存储封装（预留云同步接口）
│       └── event-bus.js                   # 简易事件总线（按钮 → 屏幕）
└── tests/
    ├── setup.js                           # Jest 全局：mock wx API
    └── utils/
        ├── vibrate.test.js
        ├── storage.test.js
        └── event-bus.test.js
```

---

## 关键设计 token（写代码时直接引用）

```
外壳主色：    #E8E2D0   (米白卡其)
外壳深色：    #C4BCA8   (按钮按下 / 凹陷)
屏幕底色：    #9BA888   (灰绿 LCD)
像素色：      #2E3D2A   (深灰墨绿)
贴纸文字色：  #6B6258
状态灯色：    #D44C3D   (红)
默认字体：    -apple-system, "PingFang SC", sans-serif
等宽字体：    "SF Mono", "Consolas", monospace
```

---

## Task 1：初始化项目根目录与工具链

**Files:**
- Create: `package.json`
- Create: `jest.config.js`
- Create: `.gitignore`
- Create: `project.config.json`
- Create: `miniprogram/sitemap.json`

- [ ] **Step 1：创建 `package.json`**

```json
{
  "name": "one-bit-virtual-pet",
  "version": "0.1.0",
  "private": true,
  "scripts": {
    "test": "jest"
  },
  "devDependencies": {
    "jest": "^29.7.0"
  }
}
```

- [ ] **Step 2：创建 `jest.config.js`**

```js
module.exports = {
  testEnvironment: 'node',
  setupFiles: ['<rootDir>/tests/setup.js'],
  testMatch: ['<rootDir>/tests/**/*.test.js'],
  moduleFileExtensions: ['js']
};
```

- [ ] **Step 3：创建 `tests/setup.js`（全局 mock wx API）**

```js
global.wx = {
  vibrateShort: jest.fn(),
  getStorageSync: jest.fn(),
  setStorageSync: jest.fn(),
  removeStorageSync: jest.fn(),
  clearStorageSync: jest.fn(),
  getStorageInfoSync: jest.fn(() => ({ keys: [], currentSize: 0, limitSize: 10240 })),
  getWindowInfo: jest.fn(() => ({ pixelRatio: 2, windowWidth: 375, windowHeight: 667 })),
  createSelectorQuery: jest.fn()
};
```

- [ ] **Step 4：创建 `.gitignore`**

```
node_modules/
.DS_Store
*.log
miniprogram_npm/
.cache/
coverage/
```

- [ ] **Step 5：创建 `project.config.json`（微信开发者工具识别）**

```json
{
  "miniprogramRoot": "miniprogram/",
  "projectname": "one-bit-virtual-pet",
  "description": "1-bit Virtual Pet",
  "appid": "touristappid",
  "setting": {
    "es6": true,
    "enhance": true,
    "postcss": true,
    "minified": false,
    "newFeature": true,
    "babelSetting": {
      "ignore": [],
      "disablePlugins": [],
      "outputPath": ""
    }
  },
  "compileType": "miniprogram",
  "libVersion": "3.0.0"
}
```

> 说明：`appid` 用 `touristappid` 是微信开发者工具的"游客模式"，开发期不需要真实 AppID。提审前替换为真实注册 AppID。

- [ ] **Step 6：创建 `miniprogram/sitemap.json`**

```json
{
  "rules": [{
    "action": "allow",
    "page": "*"
  }]
}
```

- [ ] **Step 7：安装依赖并验证 Jest 可启动**

Run: `npm install && npx jest --listTests`
Expected: 无错误（列表为空，因为还没写测试）

- [ ] **Step 8：Git 初始化 + 首次提交**

```bash
git init
git add .
git commit -m "chore: init project skeleton"
```

---

## Task 2：App 骨架（app.js / app.json / app.wxss）

**Files:**
- Create: `miniprogram/app.js`
- Create: `miniprogram/app.json`
- Create: `miniprogram/app.wxss`

- [ ] **Step 1：创建 `miniprogram/app.json`**

```json
{
  "pages": ["pages/main/main"],
  "window": {
    "navigationStyle": "custom",
    "backgroundColor": "#1A1814",
    "backgroundTextStyle": "light"
  },
  "style": "v2"
}
```

> 说明：`navigationStyle: custom` 隐藏微信顶部导航栏（外壳要顶满屏）。`backgroundColor` 设为深色，外壳之外的区域看起来像"放在桌上"的暗色。

- [ ] **Step 2：创建 `miniprogram/app.wxss`（全局 token）**

```css
page {
  background: #1A1814;
  height: 100vh;
  width: 100vw;
  font-family: -apple-system, "PingFang SC", sans-serif;
  -webkit-font-smoothing: antialiased;
}

/* 拟物色彩 token —— 整个项目共用 */
page {
  --shell-main: #E8E2D0;
  --shell-dark: #C4BCA8;
  --shell-deep: #9C9483;
  --screen-bg: #9BA888;
  --pixel-color: #2E3D2A;
  --label-color: #6B6258;
  --led-red: #D44C3D;
}
```

- [ ] **Step 3：创建 `miniprogram/app.js`**

```js
App({
  onLaunch() {
    console.log('[app] onLaunch');
  },
  onShow() {
    console.log('[app] onShow');
  },
  globalData: {}
});
```

- [ ] **Step 4：提交**

```bash
git add miniprogram/app.js miniprogram/app.json miniprogram/app.wxss
git commit -m "feat: app skeleton with custom navigation"
```

---

## Task 3：utils/vibrate.js（TDD）

**Files:**
- Create: `tests/utils/vibrate.test.js`
- Create: `miniprogram/utils/vibrate.js`

- [ ] **Step 1：写失败的测试**

`tests/utils/vibrate.test.js`：

```js
const { vibrate } = require('../../miniprogram/utils/vibrate');

describe('vibrate', () => {
  beforeEach(() => {
    wx.vibrateShort.mockReset();
  });

  test('调用 wx.vibrateShort 并传入 type', () => {
    vibrate('light');
    expect(wx.vibrateShort).toHaveBeenCalledWith({ type: 'light' });
  });

  test('默认 type 为 light', () => {
    vibrate();
    expect(wx.vibrateShort).toHaveBeenCalledWith({ type: 'light' });
  });

  test('当带 type 调用抛错时降级为无参调用', () => {
    wx.vibrateShort
      .mockImplementationOnce(() => { throw new Error('not supported'); })
      .mockImplementationOnce(() => {});
    vibrate('heavy');
    expect(wx.vibrateShort).toHaveBeenCalledTimes(2);
    expect(wx.vibrateShort).toHaveBeenLastCalledWith();
  });

  test('两层都抛错时静默失败，不抛出', () => {
    wx.vibrateShort.mockImplementation(() => { throw new Error('totally broken'); });
    expect(() => vibrate()).not.toThrow();
  });
});
```

- [ ] **Step 2：运行测试验证失败**

Run: `npx jest tests/utils/vibrate.test.js`
Expected: 测试失败，错误为 "Cannot find module '../../miniprogram/utils/vibrate'"

- [ ] **Step 3：实现最小代码使测试通过**

`miniprogram/utils/vibrate.js`：

```js
function vibrate(type = 'light') {
  try {
    wx.vibrateShort({ type });
  } catch (e) {
    try {
      wx.vibrateShort();
    } catch (e2) {
      // 静默失败：振动不可用不影响主流程
    }
  }
}

module.exports = { vibrate };
```

- [ ] **Step 4：运行测试验证通过**

Run: `npx jest tests/utils/vibrate.test.js`
Expected: 4 个测试全部 PASS

- [ ] **Step 5：提交**

```bash
git add tests/utils/vibrate.test.js miniprogram/utils/vibrate.js
git commit -m "feat(utils): vibrate with version fallback"
```

---

## Task 4：utils/storage.js（TDD）

**Files:**
- Create: `tests/utils/storage.test.js`
- Create: `miniprogram/utils/storage.js`

- [ ] **Step 1：写失败的测试**

`tests/utils/storage.test.js`：

```js
const storage = require('../../miniprogram/utils/storage');

describe('storage', () => {
  beforeEach(() => {
    wx.getStorageSync.mockReset();
    wx.setStorageSync.mockReset();
    wx.removeStorageSync.mockReset();
  });

  test('get 返回存储值', () => {
    wx.getStorageSync.mockReturnValue({ a: 1 });
    expect(storage.get('foo')).toEqual({ a: 1 });
    expect(wx.getStorageSync).toHaveBeenCalledWith('foo');
  });

  test('get 在 key 不存在时返回 null', () => {
    wx.getStorageSync.mockReturnValue('');
    expect(storage.get('missing')).toBeNull();
  });

  test('get 在 key 不存在时支持自定义默认值', () => {
    wx.getStorageSync.mockReturnValue('');
    expect(storage.get('missing', { default: true })).toEqual({ default: true });
  });

  test('get 在 wx 抛错时返回默认值', () => {
    wx.getStorageSync.mockImplementation(() => { throw new Error('fail'); });
    expect(storage.get('foo', 'fallback')).toBe('fallback');
  });

  test('set 调用 wx.setStorageSync 并返回 true', () => {
    expect(storage.set('foo', { a: 1 })).toBe(true);
    expect(wx.setStorageSync).toHaveBeenCalledWith('foo', { a: 1 });
  });

  test('set 在 wx 抛错时返回 false', () => {
    wx.setStorageSync.mockImplementation(() => { throw new Error('quota'); });
    expect(storage.set('foo', 'bar')).toBe(false);
  });

  test('remove 调用 wx.removeStorageSync', () => {
    storage.remove('foo');
    expect(wx.removeStorageSync).toHaveBeenCalledWith('foo');
  });
});
```

- [ ] **Step 2：运行测试验证失败**

Run: `npx jest tests/utils/storage.test.js`
Expected: 模块找不到错误

- [ ] **Step 3：实现**

`miniprogram/utils/storage.js`：

```js
function get(key, defaultValue = null) {
  try {
    const value = wx.getStorageSync(key);
    if (value === '' || value === undefined || value === null) return defaultValue;
    return value;
  } catch (e) {
    return defaultValue;
  }
}

function set(key, value) {
  try {
    wx.setStorageSync(key, value);
    return true;
  } catch (e) {
    return false;
  }
}

function remove(key) {
  try {
    wx.removeStorageSync(key);
    return true;
  } catch (e) {
    return false;
  }
}

module.exports = { get, set, remove };
```

- [ ] **Step 4：运行测试验证通过**

Run: `npx jest tests/utils/storage.test.js`
Expected: 7 个测试全部 PASS

- [ ] **Step 5：提交**

```bash
git add tests/utils/storage.test.js miniprogram/utils/storage.js
git commit -m "feat(utils): storage wrapper with safe fallbacks"
```

---

## Task 5：utils/event-bus.js（TDD）

**Files:**
- Create: `tests/utils/event-bus.test.js`
- Create: `miniprogram/utils/event-bus.js`

> 设计目的：按钮按下事件发生在 `shell` 组件，需要传到 `lcd-screen` 组件做菜单切换。组件间走事件总线最简单。

- [ ] **Step 1：写失败的测试**

`tests/utils/event-bus.test.js`：

```js
const bus = require('../../miniprogram/utils/event-bus');

describe('event-bus', () => {
  beforeEach(() => {
    bus._reset();
  });

  test('on 注册的回调能被 emit 触发', () => {
    const cb = jest.fn();
    bus.on('button:a', cb);
    bus.emit('button:a', { foo: 1 });
    expect(cb).toHaveBeenCalledWith({ foo: 1 });
  });

  test('多个监听器都能收到', () => {
    const a = jest.fn(), b = jest.fn();
    bus.on('button:b', a);
    bus.on('button:b', b);
    bus.emit('button:b');
    expect(a).toHaveBeenCalled();
    expect(b).toHaveBeenCalled();
  });

  test('off 取消单个监听器', () => {
    const cb = jest.fn();
    bus.on('button:c', cb);
    bus.off('button:c', cb);
    bus.emit('button:c');
    expect(cb).not.toHaveBeenCalled();
  });

  test('emit 不存在的事件不抛错', () => {
    expect(() => bus.emit('nonexistent')).not.toThrow();
  });

  test('某个监听器抛错不影响其他监听器', () => {
    const a = jest.fn(() => { throw new Error('boom'); });
    const b = jest.fn();
    bus.on('button:d', a);
    bus.on('button:d', b);
    expect(() => bus.emit('button:d')).not.toThrow();
    expect(b).toHaveBeenCalled();
  });
});
```

- [ ] **Step 2：运行测试验证失败**

Run: `npx jest tests/utils/event-bus.test.js`
Expected: 模块找不到错误

- [ ] **Step 3：实现**

`miniprogram/utils/event-bus.js`：

```js
const listeners = new Map();

function on(event, callback) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(callback);
}

function off(event, callback) {
  if (!listeners.has(event)) return;
  listeners.get(event).delete(callback);
}

function emit(event, payload) {
  if (!listeners.has(event)) return;
  for (const cb of listeners.get(event)) {
    try {
      cb(payload);
    } catch (e) {
      console.error(`[event-bus] listener for "${event}" threw:`, e);
    }
  }
}

function _reset() {
  listeners.clear();
}

module.exports = { on, off, emit, _reset };
```

- [ ] **Step 4：运行测试验证通过**

Run: `npx jest`
Expected: 全部 16 个测试 PASS（vibrate 4 + storage 7 + event-bus 5）

- [ ] **Step 5：提交**

```bash
git add tests/utils/event-bus.test.js miniprogram/utils/event-bus.js
git commit -m "feat(utils): minimal event bus for cross-component communication"
```

---

## Task 6：主页面骨架（pages/main）

**Files:**
- Create: `miniprogram/pages/main/main.js`
- Create: `miniprogram/pages/main/main.json`
- Create: `miniprogram/pages/main/main.wxml`
- Create: `miniprogram/pages/main/main.wxss`

- [ ] **Step 1：创建 `miniprogram/pages/main/main.json`**

```json
{
  "navigationStyle": "custom",
  "disableScroll": true,
  "usingComponents": {}
}
```

- [ ] **Step 2：创建 `miniprogram/pages/main/main.js`**

```js
Page({
  data: {},
  onLoad() {
    console.log('[main] onLoad');
  },
  onShow() {
    console.log('[main] onShow');
  }
});
```

- [ ] **Step 3：创建 `miniprogram/pages/main/main.wxml`**

```xml
<view class="page">
  <view class="placeholder">外壳即将出现在这里</view>
</view>
```

- [ ] **Step 4：创建 `miniprogram/pages/main/main.wxss`**

```css
.page {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.placeholder {
  color: #999;
  font-size: 28rpx;
}
```

- [ ] **Step 5：在微信开发者工具中打开项目验证**

操作：
1. 打开微信开发者工具
2. 导入项目，选择 `1-bit Virtual Pet/` 目录（不是 miniprogram 子目录）
3. 模拟器中应显示深色背景 + 居中"外壳即将出现在这里"灰色文字

Expected：模拟器正常加载，无报错。

- [ ] **Step 6：提交**

```bash
git add miniprogram/pages/main/
git commit -m "feat(pages): main page skeleton with placeholder"
```

---

## Task 7：拟物外壳组件骨架（结构 + 样式）

**Files:**
- Create: `miniprogram/components/shell/shell.json`
- Create: `miniprogram/components/shell/shell.wxml`
- Create: `miniprogram/components/shell/shell.wxss`
- Create: `miniprogram/components/shell/shell.js`

> 这一步先把外壳的"骨头"画出来，按钮事件 / 状态指示槽留到下一步。

- [ ] **Step 1：创建 `miniprogram/components/shell/shell.json`**

```json
{
  "component": true,
  "usingComponents": {}
}
```

- [ ] **Step 2：创建 `miniprogram/components/shell/shell.js`**

```js
Component({
  properties: {},
  data: {},
  methods: {}
});
```

- [ ] **Step 3：创建 `miniprogram/components/shell/shell.wxml`**

```xml
<view class="shell">
  <view class="sticker-bar">
    <text class="sticker-text">SAMPLE-047  ·  BATCH #B-12</text>
    <text class="sticker-text-warn">⚠ BIOHAZARD</text>
  </view>

  <view class="screen-area">
    <view class="led" />
    <slot name="screen" />
  </view>

  <view class="button-row">
    <view class="btn" data-key="A">
      <view class="btn-cap" />
      <text class="btn-label">A · 选择</text>
    </view>
    <view class="btn" data-key="B">
      <view class="btn-cap" />
      <text class="btn-label">B · 确认</text>
    </view>
    <view class="btn" data-key="C">
      <view class="btn-cap" />
      <text class="btn-label">C · 返回</text>
    </view>
  </view>
</view>
```

- [ ] **Step 4：创建 `miniprogram/components/shell/shell.wxss`**

```css
.shell {
  width: 640rpx;
  height: 1100rpx;
  background: linear-gradient(180deg, #EFE8D6 0%, #DCD4C0 100%);
  border-radius: 60rpx;
  box-shadow:
    0 20rpx 40rpx rgba(0,0,0,0.4),
    inset 0 4rpx 0 rgba(255,255,255,0.6),
    inset 0 -4rpx 0 rgba(0,0,0,0.1);
  padding: 40rpx;
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  position: relative;
}

/* 顶部贴纸条 */
.sticker-bar {
  height: 60rpx;
  background: rgba(255,255,255,0.4);
  border-radius: 8rpx;
  padding: 0 20rpx;
  display: flex;
  align-items: center;
  justify-content: space-between;
  font-family: "SF Mono", "Consolas", monospace;
  font-size: 20rpx;
  color: #6B6258;
  border: 1rpx dashed rgba(107, 98, 88, 0.3);
}

.sticker-text-warn {
  color: #D44C3D;
}

/* 屏幕区域（含状态灯 + slot 给 lcd-screen） */
.screen-area {
  margin-top: 30rpx;
  flex: 1;
  background: #6F6856;
  border-radius: 30rpx;
  padding: 24rpx;
  position: relative;
  box-shadow:
    inset 0 4rpx 12rpx rgba(0,0,0,0.5),
    0 2rpx 0 rgba(255,255,255,0.4);
  min-height: 700rpx;
}

.led {
  position: absolute;
  top: 18rpx;
  right: 18rpx;
  width: 16rpx;
  height: 16rpx;
  background: #5A5145;
  border-radius: 50%;
  box-shadow: inset 0 2rpx 2rpx rgba(0,0,0,0.5);
}

/* 按钮行 */
.button-row {
  margin-top: 40rpx;
  display: flex;
  justify-content: space-around;
  align-items: center;
}

.btn {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12rpx;
}

.btn-cap {
  width: 100rpx;
  height: 100rpx;
  border-radius: 50%;
  background: linear-gradient(180deg, #DCD4C0 0%, #B8B099 100%);
  box-shadow:
    0 6rpx 0 #9C9483,
    0 8rpx 12rpx rgba(0,0,0,0.2),
    inset 0 2rpx 0 rgba(255,255,255,0.6);
  transition: transform 80ms, box-shadow 80ms;
}

.btn-label {
  font-size: 20rpx;
  color: #6B6258;
  font-family: "SF Mono", "Consolas", monospace;
}
```

- [ ] **Step 5：在 `pages/main/main.json` 中注册 shell 组件**

将 `miniprogram/pages/main/main.json` 修改为：

```json
{
  "navigationStyle": "custom",
  "disableScroll": true,
  "usingComponents": {
    "shell": "/components/shell/shell"
  }
}
```

- [ ] **Step 6：在 `main.wxml` 中使用 shell 组件**

将 `miniprogram/pages/main/main.wxml` 替换为：

```xml
<view class="page">
  <shell>
    <view slot="screen" class="screen-placeholder">LCD 屏幕占位</view>
  </shell>
</view>
```

- [ ] **Step 7：补充 main.wxss 占位样式**

将 `miniprogram/pages/main/main.wxss` 替换为：

```css
.page {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}

.screen-placeholder {
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #9BA888;
  color: #2E3D2A;
  font-size: 24rpx;
  border-radius: 12rpx;
}
```

- [ ] **Step 8：在微信开发者工具中验证**

Expected：
- 看到一个米白色卡其色塑料质感的外壳
- 顶部有一条丝印贴纸条，左侧 SAMPLE-047 / BATCH #B-12，右侧红色 BIOHAZARD
- 中间是灰绿色 LCD 屏占位区
- 屏幕右上角有一颗小暗红 LED
- 底部 3 个圆形塑料按钮，下方各有 A/B/C 标签
- 整体悬浮感（外阴影）

- [ ] **Step 9：提交**

```bash
git add miniprogram/components/shell/ miniprogram/pages/main/
git commit -m "feat(shell): retro device shell with stickers, screen area, buttons"
```

---

## Task 8：按钮事件 + 震动反馈

**Files:**
- Modify: `miniprogram/components/shell/shell.js`
- Modify: `miniprogram/components/shell/shell.wxml`
- Modify: `miniprogram/components/shell/shell.wxss`

- [ ] **Step 1：在 `shell.wxml` 中给按钮加 touch 事件 + 按下态 class**

将 `<view class="btn">...</view>` 三个按钮替换为：

```xml
<view class="btn {{pressedKey === 'A' ? 'btn-pressed' : ''}}"
      data-key="A"
      bindtouchstart="handlePress"
      bindtouchend="handleRelease"
      bindtouchcancel="handleRelease">
  <view class="btn-cap" />
  <text class="btn-label">A · 选择</text>
</view>
<view class="btn {{pressedKey === 'B' ? 'btn-pressed' : ''}}"
      data-key="B"
      bindtouchstart="handlePress"
      bindtouchend="handleRelease"
      bindtouchcancel="handleRelease">
  <view class="btn-cap" />
  <text class="btn-label">B · 确认</text>
</view>
<view class="btn {{pressedKey === 'C' ? 'btn-pressed' : ''}}"
      data-key="C"
      bindtouchstart="handlePress"
      bindtouchend="handleRelease"
      bindtouchcancel="handleRelease">
  <view class="btn-cap" />
  <text class="btn-label">C · 返回</text>
</view>
```

- [ ] **Step 2：在 `shell.js` 中实现按下逻辑**

```js
const { vibrate } = require('../../utils/vibrate');
const bus = require('../../utils/event-bus');

Component({
  properties: {},
  data: {
    pressedKey: ''
  },
  methods: {
    handlePress(e) {
      const key = e.currentTarget.dataset.key;
      this.setData({ pressedKey: key });
      vibrate('light');
      bus.emit('button:press', { key });
    },
    handleRelease(e) {
      const key = e.currentTarget.dataset.key;
      this.setData({ pressedKey: '' });
      bus.emit('button:release', { key });
    }
  }
});
```

- [ ] **Step 3：在 `shell.wxss` 中加按下态样式**

在文件末尾追加：

```css
.btn-pressed .btn-cap {
  transform: translateY(6rpx);
  box-shadow:
    0 0 0 #9C9483,
    0 2rpx 4rpx rgba(0,0,0,0.3),
    inset 0 2rpx 6rpx rgba(0,0,0,0.2);
  background: linear-gradient(180deg, #C4BCA8 0%, #A89F89 100%);
}
```

- [ ] **Step 4：在 `pages/main/main.js` 中订阅事件用于验证**

将 `main.js` 改为：

```js
const bus = require('../../utils/event-bus');

Page({
  data: {
    lastButton: ''
  },
  onLoad() {
    this._handler = ({ key }) => {
      this.setData({ lastButton: `按下 ${key}` });
    };
    bus.on('button:press', this._handler);
  },
  onUnload() {
    bus.off('button:press', this._handler);
  }
});
```

- [ ] **Step 5：在 `main.wxml` 中显示当前按下的键**

将屏幕占位替换为：

```xml
<view class="page">
  <shell>
    <view slot="screen" class="screen-placeholder">{{lastButton || 'LCD 屏幕占位'}}</view>
  </shell>
</view>
```

- [ ] **Step 6：在微信开发者工具中验证**

Expected：
- 点击 A/B/C 按钮，按钮有视觉下沉动画
- 屏幕区显示"按下 A / 按下 B / 按下 C"
- 真机预览：按下时手机有轻微震动（模拟器无震动）

- [ ] **Step 7：提交**

```bash
git add miniprogram/components/shell/ miniprogram/pages/main/
git commit -m "feat(shell): button press handlers with vibrate and event emission"
```

---

## Task 9：状态指示槽（4 个图标 + 状态灯）

**Files:**
- Modify: `miniprogram/components/shell/shell.wxml`
- Modify: `miniprogram/components/shell/shell.wxss`
- Modify: `miniprogram/components/shell/shell.js`

> 设计文档定义 4 个状态槽：🍖 / 💤 / ⚠ / ✉，平时灰，触发时亮起或闪烁。状态灯（LED）告警时呼吸闪。

- [ ] **Step 1：在 `shell.js` 中添加 properties**

将 `Component({ ... })` 替换为：

```js
const { vibrate } = require('../../utils/vibrate');
const bus = require('../../utils/event-bus');

Component({
  properties: {
    indicators: {
      type: Object,
      value: {
        hunger: false,
        sleepy: false,
        warning: false,
        message: false
      }
    },
    ledAlert: {
      type: Boolean,
      value: false
    }
  },
  data: {
    pressedKey: ''
  },
  methods: {
    handlePress(e) {
      const key = e.currentTarget.dataset.key;
      this.setData({ pressedKey: key });
      vibrate('light');
      bus.emit('button:press', { key });
    },
    handleRelease(e) {
      const key = e.currentTarget.dataset.key;
      this.setData({ pressedKey: '' });
      bus.emit('button:release', { key });
    }
  }
});
```

- [ ] **Step 2：在 `shell.wxml` 的 `.screen-area` 内、`<slot>` 之前加状态指示槽**

修改 `<view class="screen-area">` 为：

```xml
<view class="screen-area">
  <view class="led {{ledAlert ? 'led-alert' : ''}}" />
  <view class="indicators">
    <view class="ind {{indicators.hunger ? 'ind-on' : ''}}">🍖</view>
    <view class="ind {{indicators.sleepy ? 'ind-on' : ''}}">💤</view>
    <view class="ind {{indicators.warning ? 'ind-warn' : ''}}">⚠</view>
    <view class="ind {{indicators.message ? 'ind-on' : ''}}">✉</view>
  </view>
  <slot name="screen" />
</view>
```

- [ ] **Step 3：在 `shell.wxss` 末尾追加样式**

```css
.indicators {
  position: absolute;
  top: 14rpx;
  left: 24rpx;
  right: 60rpx;
  display: flex;
  justify-content: space-around;
  gap: 24rpx;
  z-index: 2;
}

.ind {
  font-size: 24rpx;
  opacity: 0.18;
  filter: grayscale(100%);
  transition: opacity 200ms, filter 200ms;
}

.ind-on {
  opacity: 1;
  filter: none;
}

.ind-warn {
  opacity: 1;
  filter: none;
  animation: ind-blink 1s infinite;
}

@keyframes ind-blink {
  0%, 50%, 100% { opacity: 1; }
  25%, 75% { opacity: 0.3; }
}

.led-alert {
  background: #D44C3D;
  box-shadow:
    0 0 12rpx 4rpx rgba(212, 76, 61, 0.6),
    inset 0 2rpx 2rpx rgba(0,0,0,0.3);
  animation: led-breathe 1.4s ease-in-out infinite;
}

@keyframes led-breathe {
  0%, 100% { box-shadow: 0 0 6rpx 2rpx rgba(212, 76, 61, 0.4), inset 0 2rpx 2rpx rgba(0,0,0,0.3); }
  50% { box-shadow: 0 0 18rpx 6rpx rgba(212, 76, 61, 0.9), inset 0 2rpx 2rpx rgba(0,0,0,0.3); }
}
```

> 注意：屏幕区原 padding 是 24rpx，状态槽在屏幕之上，所以 slot 内容仍然占满，不需要为指示槽留位（指示槽 `position: absolute`）。如果显得拥挤，调 `top` 值。

- [ ] **Step 4：在 `main.js` 中加测试用的属性切换，并在 `main.wxml` 中传递**

修改 `main.js`：

```js
const bus = require('../../utils/event-bus');

Page({
  data: {
    lastButton: '',
    indicators: { hunger: false, sleepy: false, warning: false, message: false },
    ledAlert: false
  },
  onLoad() {
    this._handler = ({ key }) => {
      this.setData({ lastButton: `按下 ${key}` });
      // 临时验证：A 切饥饿 / B 切告警 / C 切信件
      if (key === 'A') {
        this.setData({ 'indicators.hunger': !this.data.indicators.hunger });
      } else if (key === 'B') {
        this.setData({
          'indicators.warning': !this.data.indicators.warning,
          ledAlert: !this.data.ledAlert
        });
      } else if (key === 'C') {
        this.setData({ 'indicators.message': !this.data.indicators.message });
      }
    };
    bus.on('button:press', this._handler);
  },
  onUnload() {
    bus.off('button:press', this._handler);
  }
});
```

修改 `main.wxml` 把属性传给 shell：

```xml
<view class="page">
  <shell indicators="{{indicators}}" ledAlert="{{ledAlert}}">
    <view slot="screen" class="screen-placeholder">{{lastButton || 'LCD 屏幕占位'}}</view>
  </shell>
</view>
```

- [ ] **Step 5：在微信开发者工具中验证**

Expected：
- 默认状态下 4 个图标都是浅灰的（接近隐形）
- 按 A：🍖 亮起（彩色显示）；再按一次熄灭
- 按 B：⚠ 开始闪烁，同时右上 LED 亮红色并呼吸闪
- 按 C：✉ 亮起

- [ ] **Step 6：提交**

```bash
git add miniprogram/components/shell/ miniprogram/pages/main/
git commit -m "feat(shell): status indicator slots and LED alert breathing"
```

---

## Task 10：LCD Canvas 屏幕组件

**Files:**
- Create: `miniprogram/components/lcd-screen/lcd-screen.json`
- Create: `miniprogram/components/lcd-screen/lcd-screen.wxml`
- Create: `miniprogram/components/lcd-screen/lcd-screen.wxss`
- Create: `miniprogram/components/lcd-screen/lcd-screen.js`

> 这一步只验证"Canvas + DPR + RAF"链路通畅，画一个跳动的方块作为 sanity check。真正的像素动画引擎在 Plan 2 实现。

- [ ] **Step 1：创建 `miniprogram/components/lcd-screen/lcd-screen.json`**

```json
{
  "component": true,
  "usingComponents": {}
}
```

- [ ] **Step 2：创建 `miniprogram/components/lcd-screen/lcd-screen.wxml`**

```xml
<view class="lcd">
  <canvas
    class="lcd-canvas"
    type="2d"
    id="lcd-canvas"
    disable-scroll="true" />
</view>
```

- [ ] **Step 3：创建 `miniprogram/components/lcd-screen/lcd-screen.wxss`**

```css
.lcd {
  width: 100%;
  height: 100%;
  background: #9BA888;
  border-radius: 8rpx;
  overflow: hidden;
  position: relative;
  /* 屏幕底色噪点感（轻微） */
  box-shadow: inset 0 0 0 2rpx rgba(46, 61, 42, 0.1);
}

.lcd-canvas {
  width: 100%;
  height: 100%;
  display: block;
}
```

- [ ] **Step 4：创建 `miniprogram/components/lcd-screen/lcd-screen.js`**

```js
Component({
  properties: {},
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
          if (!res || !res[0]) {
            console.error('[lcd-screen] canvas node not found');
            return;
          }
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
          this._cssWidth = cssWidth;
          this._cssHeight = cssHeight;
          this._frame = 0;
          this._startLoop();
        });
    },
    _startLoop() {
      const draw = () => {
        if (this._stopped) return;
        this._render();
        this._frame++;
        this._canvas.requestAnimationFrame(draw);
      };
      this._canvas.requestAnimationFrame(draw);
    },
    _render() {
      const ctx = this._ctx;
      const w = this._cssWidth;
      const h = this._cssHeight;
      // 清屏（用 LCD 底色）
      ctx.fillStyle = '#9BA888';
      ctx.fillRect(0, 0, w, h);

      // 测试色块：方块在中间上下跳动
      ctx.fillStyle = '#2E3D2A';
      const size = 20;
      const x = w / 2 - size / 2;
      const yBase = h / 2 - size / 2;
      const y = yBase + Math.sin(this._frame / 20) * 20;
      ctx.fillRect(x, y, size, size);

      // 标识画面活着
      ctx.font = '10px monospace';
      ctx.fillText(`frame: ${this._frame}`, 8, 16);
    }
  }
});
```

- [ ] **Step 5：在 `pages/main/main.json` 中注册 lcd-screen**

```json
{
  "navigationStyle": "custom",
  "disableScroll": true,
  "usingComponents": {
    "shell": "/components/shell/shell",
    "lcd-screen": "/components/lcd-screen/lcd-screen"
  }
}
```

- [ ] **Step 6：替换 `pages/main/main.wxml` 中的占位为 lcd-screen**

```xml
<view class="page">
  <shell indicators="{{indicators}}" ledAlert="{{ledAlert}}">
    <lcd-screen slot="screen" />
  </shell>
</view>
```

> 注意：`pages/main/main.wxss` 中的 `.screen-placeholder` 可以删除（不再使用）。

- [ ] **Step 7：在微信开发者工具中验证**

Expected：
- LCD 屏幕区域显示灰绿色背景
- 中央有一个深色小方块在上下跳动
- 左上角实时显示 `frame: 数字` 不断递增
- 数字显示清晰不模糊（证明 DPR 生效）

- [ ] **Step 8：提交**

```bash
git add miniprogram/components/lcd-screen/ miniprogram/pages/main/
git commit -m "feat(lcd-screen): canvas 2d with DPR and RAF render loop"
```

---

## Task 11：最终集成 + 验收

**Files:**
- Modify: `miniprogram/pages/main/main.wxss` （清理无用占位样式）
- Modify: `miniprogram/pages/main/main.js` （清理临时按钮验证代码或保留作为 Plan 2 起点）

- [ ] **Step 1：清理 main.wxss**

将 `miniprogram/pages/main/main.wxss` 简化为：

```css
.page {
  width: 100vw;
  height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
}
```

- [ ] **Step 2：保留 main.js 中的按钮 → 状态指示槽切换作为 Plan 2 起点**

不修改 `main.js`，留作下一份计划接续。

- [ ] **Step 3：跑一遍所有测试**

Run: `npx jest`
Expected: 16 个测试全部 PASS

- [ ] **Step 4：在微信开发者工具中完整验证**

Checklist：
- [ ] 外壳渲染正常：米白塑料质感、顶部贴纸、屏幕嵌入感、3 圆按钮
- [ ] LCD 屏幕显示灰绿底 + 跳动方块 + frame 计数（DPR 清晰）
- [ ] 按 A 按钮：按下动画、震动（真机）、🍖 图标切换
- [ ] 按 B 按钮：⚠ 闪烁 + LED 红灯呼吸闪
- [ ] 按 C 按钮：✉ 切换
- [ ] 模拟器无任何报错
- [ ] 真机预览正常（至少 1 台手机）

- [ ] **Step 5：打 Plan 1 完成 tag**

```bash
git tag plan-01-done -m "Plan 1 (Foundation) complete"
```

- [ ] **Step 6：更新 roadmap 进度**

修改 `docs/superpowers/plans/2026-04-26-roadmap.md` 末尾"当前进度"段：

```markdown
## 当前进度

- [x] 设计文档完成（v1.0，2026-04-26）
- [x] 总体路线图（本文）
- [x] **Plan 1 完成** — 外壳 + LCD Canvas + 按钮交互
- [ ] Plan 2 待启动（宠物核心）
```

- [ ] **Step 7：提交 roadmap 更新**

```bash
git add docs/superpowers/plans/2026-04-26-roadmap.md
git commit -m "docs: mark plan 1 complete in roadmap"
```

---

## Plan 1 验收标准

- [x] 项目可在微信开发者工具中加载无报错
- [x] 拟物外壳完整呈现（外壳 + 贴纸 + 屏幕嵌入 + LED + 3 按钮 + 4 状态槽）
- [x] Canvas 2D `type="2d"` + DPR + RAF 渲染链路通畅
- [x] 按钮按下：视觉反馈 + 震动 + 事件总线 emit
- [x] 状态指示槽 / LED 由 properties 驱动可切换
- [x] 16 个工具模块单元测试通过
- [x] Git tag `plan-01-done` 已打

---

## Plan 1 完成后的状态（交接给 Plan 2）

- 所有 UI 容器就位，下一步只需在 `lcd-screen.js` 的 `_render` 中接入像素引擎
- 按钮事件已通过事件总线广播，下一步在 `lcd-screen.js` 监听 `button:press` 做菜单切换
- `utils/storage.js` 已就绪，下一步可直接持久化宠物状态
- `app.js` 的 `onLaunch` / `onShow` 已留出，下一步插入离线结算逻辑
