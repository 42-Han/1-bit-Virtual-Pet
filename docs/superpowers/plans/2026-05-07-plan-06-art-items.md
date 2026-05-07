# Plan 6：美术管线 + 物品系统重构（Art Pipeline & Item Utility）

> 旧的 Plan 6（广告接入）冻结至有 DAU 后再做，本计划占用 Plan 6 编号。

**Goal:** 建立"PNG → dithered bitmap 模块"工作流，让用户能用 AI 生成的像素图导入项目；升级 Canvas 渲染器支持任意尺寸 sprite；重构物品系统让 22 件探索掉落物**真正有用**（分类 / 使用 / 合成 / 触发事件）；图鉴改为图像化网格。

**Architecture:**
- **新增工具**：`tools/png-to-bitmap.js` 升级支持 1-bit + Floyd-Steinberg dithering 模式，输出 JS module。
- **新增 core**：`useItem.js`（物品使用统一接口）、`recipes.js`（合成）、`itemEvents.js`（奇物触发事件）。
- **扩展 data**：`items.js` 加 category / effect / desc；新增 `recipes.js` / `item_events.js`。
- **render**：`sprite.js` 支持任意 width/height 与缩放居中；`drawIconList` 已支持图像化（无需改）。
- **UI**：菜单加"道具"项；合成台 + 物品图鉴改 3 列图像网格。

---

## 文件结构

```
miniprogram/
├── core/
│   ├── useItem.js          # 新增
│   ├── recipes.js          # 新增
│   └── itemEvents.js       # 新增
├── data/
│   ├── items.js            # 扩展（加 category / effect）
│   ├── recipes.js          # 新增
│   └── item_events.js      # 新增
└── pages/main/main.js      # 改

tools/
└── png-to-bitmap.js        # 升级
```

---

## Task 列表（精简版）

### Task 1：升级 png-to-bitmap 支持 dithering

- 支持 `--mode 1bit | dithered` 参数
- dithered 模式用 Floyd-Steinberg 算法，把灰度图转成 0/1 dithering pattern
- 输出格式：JS module（`module.exports = { width, height, frames: [...] }`），不再是 JSON
- 写一份用法文档放在脚本注释里

### Task 2：sprite renderer 支持任意尺寸

- `render/sprite.js` 已经按 bitmap 数组遍历，支持任意尺寸
- 在 `pages/main/main.js` 的 sprite 缩放逻辑里，把硬编码的 16 改为读取 `sprite.width/height`
- 已经做了，复查即可

### Task 3：物品分类 + 元数据扩展

把 `data/items.js` 22 件物品都加上：
- `category`: 'food_ingredient' | 'part' | 'curio' | 'key' | 'evolution_material'
- `useEffect`: 使用时的效果描述符
- `desc`: 已有

### Task 4：物品使用 action + UI

- `core/useItem.js` 实现 useItem(player, pet, itemId)
- 路由到不同处理：
  - food_ingredient → 直接喂（小幅饱食）
  - curio → 触发 itemEvents.fire(itemId)
  - key → 解锁地图 flag
  - evolution_material → 偏好向量加成
  - part → 加进合成原料池
- 主菜单加"道具" entry → 列出 inventory.materials → 选物品 → 使用

### Task 5：合成系统

- `core/recipes.js` + `data/recipes.js`
- 5-8 条合成配方（如 leaf + crumb = 营养餐 / metal_part + battery = 玩具 / signal_fragment + antenna_bit = 信号接收器）
- 主菜单加"合成"入口（或并入"道具"子菜单）

### Task 6：奇物事件库

- `data/item_events.js` 每个 curio 对应一段微型剧情 + 奖励
- `core/itemEvents.js` 触发并应用奖励
- 解锁图鉴特殊条目 + 给怪豆 + 偶发解锁地图 / 配方

### Task 7：图鉴图像化

- 物品图鉴改成 3 列网格（用 drawGridMenu 思路），每格一个物品 sprite + 中文名
- 生物图鉴改成进化树（横向布局）
- 封存档案改成卡片式 portrait + 信息

### Task 8：占位升级（先用现有 16×16，验证管线）

- 不画新美术，先验证管线通畅
- 等用户提供 AI 生成的 PNG 后，逐张替换

### Task 9：验收 + tag

---

## 验收标准

- [x] png-to-bitmap.js 支持 dithering 模式 + JS module 输出
- [x] 物品 22 件全部有 category 和 useEffect
- [x] 主菜单"道具"入口可用，能使用物品
- [x] 至少 5 条合成配方
- [x] 至少 5 个奇物有独立事件
- [x] 图鉴 3 列图像网格
- [x] git tag plan-06-done
