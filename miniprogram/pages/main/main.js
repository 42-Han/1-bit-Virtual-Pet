const bus = require('../../utils/event-bus');
const { savePet } = require('../../core/store');
const { tryEvolve } = require('../../core/stage');
const { applyDecay } = require('../../core/decay');
const { applyAction } = require('../../core/actions');
const { listAvailable: shopList, buy: shopBuy } = require('../../core/shop');
const inv = require('../../core/inventory');
const { pickDialog } = require('../../core/dialog');
const exploration = require('../../core/exploration');
const enc = require('../../core/encyclopedia');
const ach = require('../../core/achievements');
const lc = require('../../core/lifecycle');
const daily = require('../../core/daily');
const { useItem } = require('../../core/useItem');
const { listRecipes, craft } = require('../../core/recipes');
const onboarding = require('../../core/onboarding');
const { drawBitmap } = require('../../render/sprite');
const { frameAt } = require('../../render/animation');
const { drawStatusBar, drawNarration, COLOR_PIXEL } = require('../../render/ui');
const { drawMenu, drawIconList } = require('../../render/menu');
const { drawGridMenu } = require('../../render/icons');
const { drawEvolutionCeremony, drawLevelUp } = require('../../render/fx');
const eggSprite = require('../../data/sprites/egg.js');
const larvaSprite = require('../../data/sprites/larva.js');
const growthSprite = require('../../data/sprites/growth.js');
const adultFeastSprite = require('../../data/sprites/adult_feast.js');
const adultSymbiosisSprite = require('../../data/sprites/adult_symbiosis.js');
const adultMutationSprite = require('../../data/sprites/adult_mutation.js');
const FOODS = require('../../data/foods.js');
const MAPS = require('../../data/maps.js');
const ITEMS = require('../../data/items.js');
const EXPLORATION_LINES = require('../../data/exploration_lines.js');

const app = getApp();
const TICK_MS = 30 * 1000;
const SPRITES = {
  egg: eggSprite,
  larva: larvaSprite,
  growth: growthSprite,
  adult_feast: adultFeastSprite,
  adult_symbiosis: adultSymbiosisSprite,
  adult_mutation: adultMutationSprite
};

function spriteForPet(pet) {
  if (pet.stage === 'adult' && pet.branch) {
    return SPRITES['adult_' + pet.branch] || SPRITES.larva;
  }
  return SPRITES[pet.stage] || SPRITES.egg;
}

const MAIN_MENU = [
  { id: 'daily',        label: '今日',  icon: 'star' },
  { id: 'feed',         label: '喂食',  icon: 'feed' },
  { id: 'pet',          label: '摸摸',  icon: 'pet' },
  { id: 'play',         label: '玩耍',  icon: 'play' },
  { id: 'clean',        label: '清洁',  icon: 'clean' },
  { id: 'sleep',        label: '休眠',  icon: 'sleep' },
  { id: 'item',         label: '道具',  icon: 'medicine' },
  { id: 'craft',        label: '合成',  icon: 'shop' },
  { id: 'explore',      label: '探索',  icon: 'explore' },
  { id: 'shop',         label: '商店',  icon: 'shop' },
  { id: 'encyclopedia', label: '图鉴',  icon: 'encyclopedia' }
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
    this._ambientTick = setInterval(() => this._maybeSayAmbient(), 10000);
    this._lastAmbient = Date.now();
  },

  onReady() { this._initCanvas(); },
  onShow()  { this._syncFromApp(); },
  onUnload() {
    bus.off('button:press', this._handler);
    if (this._tick) clearInterval(this._tick);
    if (this._ambientTick) clearInterval(this._ambientTick);
    this._stopped = true;
  },

  _maybeSayAmbient() {
    const pet = this.data.pet;
    if (!pet || pet.stage === 'egg') return;
    if (pet.status !== 'alive') return;
    if (this.data.view !== 'idle') return;
    // 距上次至少 30s
    const now = Date.now();
    if (now - this._lastAmbient < 30000) return;
    // 60% 概率（每 10s 一次 check，等价 30-90s 出现一次）
    if (Math.random() > 0.4) return;
    this._lastAmbient = now;
    const text = pickDialog('ambient', pet.personality);
    if (text) this._setNarr(text);
  },

  _syncFromApp(retry = 0) {
    const pet = app.globalData && app.globalData.pet;
    const player = app.globalData && app.globalData.player;
    if (pet && player) {
      onboarding.ensureOnboarding(player);
      const firstRun = !onboarding.isDone(player);
      this.setData({ pet, player });
      this._refreshIndicators();
      const newly = ach.checkAchievements(player, pet);
      // 登入礼
      const giftResult = firstRun ? { success: false } : daily.claimDailyGift(player);
      if (firstRun) {
        const step = onboarding.currentStep(player);
        this.setData({ view: 'onboarding', cursor: 0, submenu: [] });
        this._setNarr(step.hint);
      } else if (giftResult.success) {
        this._setNarr(giftResult.message);
      }
      if (newly.length || giftResult.success || firstRun) this._persist();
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

    if (view === 'play_game') {
      if (key === 'B') this._onPlayHit();
      else if (key === 'C') this._endPlayGame(true);
      return;
    }

    if (view === 'onboarding') {
      if (key === 'B') this._advanceOnboarding();
      return;
    }

    if (pet.stage === 'egg') {
      if (key === 'B') this._onEggTap();
      return;
    }

    // 沉睡态拦截：A 进唤醒/封存菜单
    if (pet.status === 'sleeping' && view === 'idle') {
      if (key === 'A') {
        this.setData({
          view: 'sleep_menu', cursor: 0,
          submenu: [
            { id: 'awaken', label: '唤醒（用唤醒药水）' },
            { id: 'seal',   label: '封存（不可逆）' }
          ]
        });
      }
      return;
    }

    if (view === 'idle' && exploration.isExplorationComplete(pet, Date.now())) {
      this._openLootModal();
      return;
    }

    // 探索中：完全锁定其他互动
    if (exploration.isExplorationActive(pet) && !exploration.isExplorationComplete(pet, Date.now())) {
      this._setNarr('它正在外面，回来后再说');
      return;
    }

    if (view === 'idle') {
      if (key === 'A') {
        this.setData({ view: 'main_menu', cursor: 0 });
        this._setNarr('· ' + MAIN_MENU[0].label);
      }
      return;
    }

    const items = this._currentItems();
    if (items.length === 0) {
      if (key === 'C') this._back();
      return;
    }
    if (key === 'A') {
      const next = (cursor + 1) % items.length;
      this.setData({ cursor: next });
      // 主菜单时同步更新叙事区为光标项的中文名
      if (view === 'main_menu') {
        this._setNarr('· ' + MAIN_MENU[next].label);
      }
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
    if (view === 'main_menu') {
      this.setData({ view: 'idle', cursor: 0 });
    } else if (view === 'encyc_list' || view === 'encyc_ach_list') {
      this.setData({
        view: 'encyc_menu', cursor: 0,
        submenu: [
          { id: 'enc:creatures', label: '生物图鉴' },
          { id: 'enc:items',     label: '物品图鉴' },
          { id: 'enc:archive',   label: '封存档案' },
          { id: 'enc:ach',       label: '成就' }
        ]
      });
    } else {
      this.setData({ view: 'main_menu', cursor: 0, submenu: [] });
    }
  },

  _selectMenu(item) {
    if (!item) return;
    const { player, pet } = this.data;

    if (item.id === 'feed') {
      const list = inv.list(player, 'foods').map(({ id, count }) => ({
        id: 'food:' + id,
        label: `${FOODS[id] ? FOODS[id].name : id} ×${count}`
      }));
      if (list.length === 0) return this._setNarr('没有可喂的食物，去商店看看');
      return this.setData({ view: 'food_menu', cursor: 0, submenu: list });
    }
    if (item.id === 'pet' || item.id === 'clean') {
      return this._runAction(item.id);
    }
    if (item.id === 'play') {
      if (this.data.pet.stats.energy < 5) return this._setNarr('它太累了，玩不动');
      return this._startPlayGame();
    }
    if (item.id === 'sleep') {
      return this._runAction('sleep', { minutes: 60, now: Date.now() });
    }
    if (item.id === 'item') {
      // 道具菜单：医药 + 材料 + 合成产物（items 类）
      const meds = inv.list(player, 'medicines').map(({ id, count }) => ({
        id: 'med:' + id, icon: 'medicine', label: `${id} ×${count}（药品）`
      }));
      const mats = inv.list(player, 'materials').map(({ id, count }) => ({
        id: 'mat:' + id, icon: id, label: `${ITEMS[id] ? ITEMS[id].name : id} ×${count}`
      }));
      const useables = inv.list(player, 'items').map(({ id, count }) => ({
        id: 'usable:' + id, icon: id, label: `${ITEMS[id] ? ITEMS[id].name : id} ×${count}`
      }));
      const list = [...meds, ...mats, ...useables];
      if (list.length === 0) return this._setNarr('道具栏空空如也');
      return this.setData({ view: 'item_menu', cursor: 0, submenu: list });
    }
    if (item.id === 'craft') {
      const list = listRecipes(player).map(r => {
        const inputs = r.inputs.map(i => `${ITEMS[i.id] ? ITEMS[i.id].name : i.id}×${i.count}`).join('+');
        return {
          id: 'craft:' + r.id,
          label: `${r.canCraft ? '○' : '·'} ${r.name}（需 ${inputs}）`,
          dim: !r.canCraft
        };
      });
      return this.setData({ view: 'craft_menu', cursor: 0, submenu: list });
    }
    if (item.id === 'shop') {
      const list = shopList(player).map(s => ({
        id: 'shop:' + s.id,
        icon: s.category === 'medicines' ? 'medicine' : s.id,
        label: `${s.name} ${s.price}豆`
      }));
      return this.setData({ view: 'shop_menu', cursor: 0, submenu: list });
    }
    if (item.id === 'explore') {
      if (exploration.isExplorationActive(pet)) {
        return this._setNarr('它还在外面，等它回来');
      }
      const list = Object.values(MAPS)
        .filter(m => pet.level >= m.unlockLevel)
        .map(m => ({
          id: 'map:' + m.id,
          icon: 'explore',
          mapId: m.id,
          label: `${m.name} (Lv${m.unlockLevel}↑, ${Math.round(m.durationMs / 60000)}min, 能量${m.energyCost})`
        }));
      if (list.length === 0) return this._setNarr('暂无可去的地方');
      return this.setData({ view: 'map_menu', cursor: 0, submenu: list });
    }
    if (item.id === 'daily') {
      const tasks = daily.listTasks(player);
      const items = tasks.map(t => ({
        icon: t.done ? 'star' : 'sleep',
        label: `${t.done ? '✓' : '·'} ${t.label} (${t.progress}/${t.count})`,
        dim: !t.done
      }));
      items.push({
        icon: 'shop',
        label: player.daily.rewardClaimed ? '今日奖励已领' : '领取奖励 +30 豆',
        dim: player.daily.rewardClaimed,
        id: 'daily:claim'
      });
      this._dailyClaimIdx = items.length - 1;
      return this.setData({ view: 'daily_list', cursor: 0, submenu: items });
    }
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
      let entries = [];
      if (tab === 'creatures') {
        entries = enc.listCreatures(player).map(c => ({
          id: 'noop', label: c.unlocked ? `✓ ${c.name}` : '·  ???'
        }));
      } else if (tab === 'items') {
        entries = enc.listItems(player).map(i => ({
          id: 'noop', label: i.unlocked ? `✓ ${i.name}` : '·  ???'
        }));
      } else if (tab === 'archive') {
        entries = (player.archive || []).map(a => ({
          id: 'noop',
          label: `${a.name} L${a.maxLevel} · ${a.finalStage}${a.branch ? '·' + a.branch : ''}`
        }));
        if (entries.length === 0) entries = [{ id: 'noop', label: '（暂无封存档案）' }];
      } else if (tab === 'ach') {
        entries = ach.listAll(player).map(a => ({
          id: 'noop', label: a.name, icon: a.icon || 'trophy', dim: !a.unlocked
        }));
        return this.setData({ view: 'encyc_ach_list', cursor: 0, submenu: entries });
      }
      return this.setData({ view: 'encyc_list', cursor: 0, submenu: entries });
    }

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
      this._setNarr(r.message + '。新的蛋已经领养。');
      const newPet = lc.createSuccessor(this.data.player, Date.now(), '琥珀');
      app.globalData.pet = newPet;
      this.setData({ pet: newPet, view: 'idle', cursor: 0, submenu: [] });
      this._persist();
      return;
    }

    if (item.id.startsWith('food:')) {
      this._runAction('feed', { foodId: item.id.slice(5) });
    } else if (item.id.startsWith('med:')) {
      this._runAction('use_medicine', { medicineId: item.id.slice(4) });
    } else if (item.id.startsWith('mat:')) {
      const matId = item.id.slice(4);
      const r = useItem(player, this.data.pet, matId);
      this._setNarr(r.message);
      this._persist();
      // 重拉道具列表
      return this._selectMenu({ id: 'item' });
    } else if (item.id.startsWith('usable:')) {
      const usableId = item.id.slice(7);
      const r = useItem(player, this.data.pet, usableId);
      this._setNarr(r.message);
      this._persist();
      return this._selectMenu({ id: 'item' });
    } else if (item.id.startsWith('craft:')) {
      const recipeId = item.id.slice(6);
      const r = craft(player, recipeId);
      this._setNarr(r.message);
      this._persist();
      return this._selectMenu({ id: 'craft' });
    } else if (item.id.startsWith('shop:')) {
      const itemId = item.id.slice(5);
      const ok = shopBuy(player, itemId);
      this._setNarr(ok ? '购买成功' : '怪豆不够 / 已锁');
      this._persist();
      const list = shopList(player).map(s => ({
        id: 'shop:' + s.id,
        label: `${s.name} ${s.price}豆`
      }));
      this.setData({ submenu: list });
    } else if (item.id.startsWith('map:')) {
      this._pendingMapId = item.id.slice(4);
      const list = [
        { id: 'depart:plain',  label: '直接出发' },
        { id: 'depart:double', label: '看视频 → 双倍掉落 / 经验' },
        { id: 'depart:cancel', label: '取消' }
      ];
      return this.setData({ view: 'depart_choice', cursor: 0, submenu: list });
    } else if (item.id.startsWith('depart:')) {
      const mode = item.id.slice(7);
      if (mode === 'cancel') return this._back();
      const boost = mode === 'double' ? { doubleDrop: true } : {};
      const r = exploration.depart(player, pet, this._pendingMapId, { now: Date.now(), boost });
      this._setNarr(r.message);
      if (r.success) {
        ach.unlockAchievement(player, 'first_explore');
        daily.progressTask(player, 'explore');
      }
      this._persist();
      this.setData({ view: 'idle', cursor: 0, submenu: [] });
    } else if (item.id === 'loot:ok') {
      this.setData({ view: 'idle', cursor: 0, submenu: [], narration: '它静静地呼吸着…' });
    }

    // daily list 中的"领取奖励"项
    if (this.data.view === 'daily_list' && this.data.cursor === this._dailyClaimIdx) {
      const r = daily.tryClaimReward(this.data.player);
      this._setNarr(r.message);
      this._persist();
      // 重拉列表
      return this._selectMenu({ id: 'daily' });
    }
  },

  _runAction(type, payload) {
    const { player, pet } = this.data;
    const beforeLevel = pet.level;
    const beforeStage = pet.stage;
    const beforeBranch = pet.branch;
    const result = applyAction(player, pet, type, payload);
    if (!result.success) {
      this._setNarr(result.message);
      return;
    }
    const dialog = pickDialog(type, pet.personality);
    this._setNarr(dialog || result.message);
    this._triggerAnim(type);
    if (type === 'feed') {
      this._foodFlyAnim = { start: Date.now(), duration: 600 };
    }
    if (type === 'feed') {
      ach.unlockAchievement(player, 'first_feed');
      daily.progressTask(player, 'feed');
    }
    if (type === 'pet') {
      daily.progressTask(player, 'pet');
    }
    // 升级或进化
    if (pet.level > beforeLevel) this._triggerLevelUp(pet.level);
    const evolvedNow = tryEvolve(pet, { now: Date.now() });
    if (evolvedNow || pet.stage !== beforeStage || pet.branch !== beforeBranch) {
      this._triggerEvolution();
    }
    ach.checkAchievements(player, pet);
    this._persist();
    this.setData({ view: 'idle', cursor: 0, submenu: [] });
  },

  _triggerAnim(actionType) {
    // 不同动作映射不同动画
    const animMap = {
      feed:  { type: 'bounce', duration: 700 },
      pet:   { type: 'pulse',  duration: 500 },
      hug:   { type: 'pulse',  duration: 500 },
      play:  { type: 'shake',  duration: 800 },
      clean: { type: 'glow',   duration: 800 },
      sleep: { type: 'fade',   duration: 1000 },
      use_medicine: { type: 'glow', duration: 800 }
    };
    const anim = animMap[actionType];
    if (anim) {
      this._anim = { ...anim, start: Date.now() };
    }
  },

  _getAnimOffset() {
    if (!this._anim) return { x: 0, y: 0, scale: 1, alpha: 1 };
    const elapsed = Date.now() - this._anim.start;
    if (elapsed >= this._anim.duration) {
      this._anim = null;
      return { x: 0, y: 0, scale: 1, alpha: 1 };
    }
    const progress = elapsed / this._anim.duration;  // 0..1
    switch (this._anim.type) {
      case 'bounce':
        return { x: 0, y: -Math.sin(progress * Math.PI) * 10, scale: 1, alpha: 1 };
      case 'pulse':
        return { x: 0, y: 0, scale: 1 + Math.sin(progress * Math.PI) * 0.15, alpha: 1 };
      case 'shake':
        return { x: Math.sin(progress * Math.PI * 6) * 6, y: 0, scale: 1, alpha: 1 };
      case 'glow':
        return { x: 0, y: 0, scale: 1, alpha: 0.5 + Math.abs(Math.sin(progress * Math.PI * 2)) * 0.5 };
      case 'fade':
        return { x: 0, y: 0, scale: 1, alpha: 1 - progress * 0.5 };
      default:
        return { x: 0, y: 0, scale: 1, alpha: 1 };
    }
  },

  _startPlayGame() {
    const now = Date.now();
    const targets = [];
    const total = 6;
    for (let i = 0; i < total; i++) {
      targets.push({ id: i, enterAt: now + 1000 + i * 800, hit: null });
    }
    this._playGame = {
      startedAt: now,
      duration: 1000 + total * 800 + 500,  // 6.3s
      targets,
      hits: { perfect: 0, good: 0, miss: 0 }
    };
    this.setData({ view: 'play_game' });
  },

  _onPlayHit() {
    const game = this._playGame;
    if (!game) return;
    const now = Date.now();
    let best = null;
    let bestDelta = Infinity;
    for (const t of game.targets) {
      if (t.hit !== null) continue;
      const delta = Math.abs(now - t.enterAt);
      if (delta < bestDelta && delta < 400) {
        best = t;
        bestDelta = delta;
      }
    }
    if (!best) return;
    if (bestDelta < 100) {
      best.hit = 'perfect';
      game.hits.perfect++;
    } else if (bestDelta < 250) {
      best.hit = 'good';
      game.hits.good++;
    } else {
      best.hit = 'miss';
      game.hits.miss++;
    }
  },

  _endPlayGame(canceled = false) {
    const game = this._playGame;
    if (!game) return;
    for (const t of game.targets) {
      if (t.hit === null) {
        t.hit = 'miss';
        game.hits.miss++;
      }
    }
    const { player, pet } = this.data;
    if (!canceled) {
      pet.stats.energy = Math.max(0, pet.stats.energy - 5);
      const baseExp = 5;
      const bonus = game.hits.perfect * 2 + game.hits.good * 1;
      const toyBuff = this._consumeBuff('tin_toy');
      const multiplier = toyBuff ? 2 : 1;
      const { gainExp } = require('../../core/xp');
      const expGain = (baseExp + bonus) * multiplier;
      gainExp(pet, expGain, 'play');
      this._setNarr(`完美 ${game.hits.perfect} · 良好 ${game.hits.good} · 失误 ${game.hits.miss}（经验 +${expGain}${toyBuff ? '·玩具' : ''}）`);
      this._triggerAnim('play');
    } else {
      this._setNarr('结束游戏');
    }
    this._playGame = null;
    this.setData({ view: 'idle' });
    this._persist();
  },

  _renderPlayGame(ctx, w, h, top, bottom) {
    const game = this._playGame;
    if (!game) return;
    const elapsed = Date.now() - game.startedAt;
    const remain = game.duration - elapsed;
    if (remain <= 0) {
      setTimeout(() => this._endPlayGame(false), 0);
      return;
    }

    ctx.fillStyle = COLOR_PIXEL;
    ctx.textBaseline = 'top';
    ctx.textAlign = 'center';
    ctx.font = 'bold 16px sans-serif';
    ctx.fillText('节奏游戏', w / 2, top + 4);
    ctx.font = '13px sans-serif';
    ctx.fillText(`剩余 ${Math.ceil(remain / 1000)} 秒 · 按 B 命中`, w / 2, top + 24);

    // 判定区
    const trackY = top + Math.floor((bottom - top) * 0.55);
    const judgeX = w / 2;
    const judgeW = 16;
    ctx.fillRect(judgeX - judgeW / 2, trackY - 2, judgeW, 4);
    ctx.fillRect(judgeX - 1, trackY - 16, 2, 32);

    // 目标
    const SLIDE_MS = 2200;
    const trackHalfW = (w - 30) / 2;
    for (const t of game.targets) {
      const dx = (t.enterAt - Date.now()) / SLIDE_MS;
      if (dx > 1.2 || dx < -0.4) continue;
      const x = judgeX + dx * trackHalfW;
      let color = COLOR_PIXEL;
      let size = 14;
      if (t.hit === 'perfect') { color = '#3aa84b'; size = 18; }
      else if (t.hit === 'good') { color = '#7ba83a'; size = 16; }
      else if (t.hit === 'miss') { color = '#a83a3a'; size = 12; }
      ctx.fillStyle = color;
      ctx.fillRect(x - size / 2, trackY - size / 2, size, size);
    }

    // 战绩
    ctx.textAlign = 'left';
    ctx.fillStyle = COLOR_PIXEL;
    ctx.font = '13px sans-serif';
    ctx.fillText(`完美 ${game.hits.perfect}  良好 ${game.hits.good}  失误 ${game.hits.miss}`, 8, bottom - 22);
  },

  _openLootModal() {
    const pet = this.data.pet;
    const player = this.data.player;
    const result = exploration.complete(player, pet, { now: Date.now() });
    if (!result.success) return;

    // 自动解锁物品图鉴 + 生物图鉴
    for (const d of result.drops) enc.addItem(player, d.itemId);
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
    if (newAch.length > 0) lines.push(`🏆 新成就 ×${newAch.length}`);

    const submenu = [{ id: 'loot:ok', label: '收下（按 B）' }];
    this.setData({ view: 'loot_modal', cursor: 0, submenu, narration: lines.join(' · ') });
    this._persist();
  },

  _setNarr(text) { this.setData({ narration: text }); },

  _advanceOnboarding() {
    const { player, pet } = this.data;
    const step = onboarding.currentStep(player);

    if (step.id === 'egg') {
      this._onEggTap();
      if (pet.stage !== 'egg') onboarding.advance(player);
      else {
        this.setData({ view: 'onboarding' });
        this._persist();
        return;
      }
    } else if (step.id === 'feed') {
      const r = applyAction(player, pet, 'feed', { foodId: 'basic_meal' });
      if (!r.success) {
        inv.add(player, 'foods', 'basic_meal', 1);
        applyAction(player, pet, 'feed', { foodId: 'basic_meal' });
      }
      this._triggerAnim('feed');
      onboarding.advance(player);
    } else if (step.id === 'pet') {
      applyAction(player, pet, 'pet');
      this._triggerAnim('pet');
      onboarding.advance(player);
    } else if (step.id === 'explore') {
      onboarding.complete(player);
      this.setData({ view: 'idle', cursor: 0, submenu: [] });
      this._setNarr('它在屏幕里等你。按 A 打开菜单');
      this._persist();
      return;
    } else {
      onboarding.advance(player);
    }

    const next = onboarding.currentStep(player);
    this.setData({ player, pet, view: onboarding.isDone(player) ? 'idle' : 'onboarding', cursor: 0, submenu: [] });
    this._setNarr(next.hint);
    this._persist();
  },

  _onEggTap() {
    const pet = this.data.pet;
    pet.eggTaps += 1;
    const evolved = tryEvolve(pet, { now: Date.now() });
    if (evolved) {
      this._triggerEvolution();
      this._setNarr('它孵化了！');
      ach.checkAchievements(this.data.player, pet);
    } else {
      this._setNarr(`暖蛋中… ${pet.eggTaps}/5`);
    }
    this._persist();
  },

  _triggerEvolution() {
    this._evolutionAnim = { start: Date.now(), duration: 2400 };
  },

  _triggerLevelUp(newLevel) {
    this._levelUpAnim = { start: Date.now(), duration: 1200, level: newLevel };
  },

  _onTick() {
    const pet = this.data.pet;
    if (!pet) return;
    const now = Date.now();
    applyDecay(pet, now - pet.lastUpdate);
    pet.lastUpdate = now;

    if (exploration.isExplorationComplete(pet, now)) {
      this.setData({ indicators: { ...this.data.indicators, message: true } });
    }
    this._maybeExplorationLine();

    this._persist();
  },

  _maybeExplorationLine() {
    const pet = this.data.pet;
    if (!exploration.isExplorationActive(pet)) return;
    if (exploration.isExplorationComplete(pet, Date.now())) return;
    const total = pet.exploration.returnAt - pet.exploration.departAt;
    if (total <= 0) return;
    const elapsed = Date.now() - pet.exploration.departAt;
    const ratio = elapsed / total;
    const lines = EXPLORATION_LINES[pet.exploration.mapId] || [];
    if (!pet.exploration._line1Shown && ratio > 0.33) {
      pet.exploration._line1Shown = true;
      const pool = lines[0] || [];
      if (pool.length) this._setNarr(pool[Math.floor(Math.random() * pool.length)]);
    }
    if (!pet.exploration._line2Shown && ratio > 0.66) {
      pet.exploration._line2Shown = true;
      const pool = lines[1] || [];
      if (pool.length) this._setNarr(pool[Math.floor(Math.random() * pool.length)]);
    }
  },

  _refreshIndicators() {
    const pet = this.data.pet;
    if (!pet) return;
    const messageActive = exploration.isExplorationComplete(pet, Date.now());
    this.setData({
      indicators: {
        hunger: pet.stats.hunger < 30,
        sleepy: pet.stats.energy < 30,
        warning: pet.stats.health < 30 || pet.cleanliness < 20 || (pet.diseases || []).length > 0 || pet.status === 'sleeping',
        message: messageActive
      },
      ledAlert: pet.stats.health < 30 || pet.cleanliness < 20 || pet.status === 'sleeping'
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

  _updateDisplayStats() {
    const pet = this.data.pet;
    if (!pet) return;
    if (!this._displayStats) {
      this._displayStats = { ...pet.stats };
      return;
    }
    for (const k of ['hunger', 'energy', 'health']) {
      const target = pet.stats[k];
      const cur = this._displayStats[k];
      if (cur === target) continue;
      const delta = target - cur;
      const step = Math.sign(delta) * Math.min(Math.abs(delta), 1.2);
      this._displayStats[k] = Math.abs(delta) < 0.2 ? target : cur + step;
    }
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

    const NARR_H = 36;
    const contentTop = 64;
    const contentBottom = h - NARR_H;
    const contentH = contentBottom - contentTop;

    // 状态条用平滑值
    this._updateDisplayStats();
    const renderPet = { ...pet, stats: this._displayStats || pet.stats };
    drawStatusBar(ctx, renderPet, { x: 0, y: 0, width: w, height: 40 });

    const beans = this.data.player ? this.data.player.currency.beans : 0;
    ctx.fillStyle = COLOR_PIXEL;
    ctx.font = 'bold 13px sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'right';
    ctx.fillText(`怪豆 ${beans}`, w - 8, 45);
    ctx.textAlign = 'left';

    const view = this.data.view;
    const exploring = exploration.isExplorationActive(pet) && !exploration.isExplorationComplete(pet, Date.now());
    const explorationDone = exploration.isExplorationComplete(pet, Date.now());

    if (view === 'onboarding') {
      this._renderOnboarding(ctx, w, contentTop, contentBottom);
    } else if (view === 'idle' || pet.stage === 'egg') {
      const cy = contentTop + contentH / 2;
      if (pet.status === 'sleeping') {
        ctx.fillStyle = COLOR_PIXEL;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.font = 'bold 22px sans-serif';
        ctx.fillText('它沉睡了', w / 2, cy - 18);
        ctx.font = '14px sans-serif';
        ctx.fillText('按 A 选择 · 唤醒 / 封存', w / 2, cy + 14);
        ctx.textAlign = 'left';
      } else if (exploring) {
        ctx.fillStyle = COLOR_PIXEL;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.font = 'bold 18px sans-serif';
        const map = MAPS[pet.exploration.mapId];
        ctx.fillText(`探索：${map.name}`, w / 2, cy - 16);
        const remainMs = pet.exploration.returnAt - Date.now();
        const remainMin = Math.max(0, Math.ceil(remainMs / 60000));
        ctx.font = '16px sans-serif';
        ctx.fillText(`剩余 ${remainMin} 分钟`, w / 2, cy + 14);
        ctx.textAlign = 'left';
      } else if (explorationDone) {
        ctx.fillStyle = COLOR_PIXEL;
        ctx.textBaseline = 'middle';
        ctx.textAlign = 'center';
        ctx.font = 'bold 18px sans-serif';
        ctx.fillText('它回来了！', w / 2, cy - 10);
        ctx.font = '14px sans-serif';
        ctx.fillText('按任意键查看', w / 2, cy + 14);
        ctx.textAlign = 'left';
      } else {
        const sprite = spriteForPet(pet);
        const t = Date.now() - this._startTime;
        const frame = frameAt(sprite, t);
        const anim = this._getAnimOffset();
        const scale = Math.max(1, Math.round(this._spriteScale(sprite, w, contentH) * anim.scale));
        const px = (w - sprite.width * scale) / 2 + anim.x;
        const py = contentTop + (contentH - sprite.height * scale) / 2 + anim.y;

        if (anim.alpha < 1) ctx.globalAlpha = anim.alpha;
        drawBitmap(ctx, frame.bitmap, { x: px, y: py, scale, color: COLOR_PIXEL });
        if (anim.alpha < 1) ctx.globalAlpha = 1;

        if (pet.stage === 'egg') {
          ctx.font = '11px sans-serif';
          ctx.fillStyle = COLOR_PIXEL;
          ctx.textBaseline = 'bottom';
          ctx.fillText(`暖蛋 ${pet.eggTaps}/5`, w - 70, contentBottom - 6);
        }
      }
    } else if (view === 'main_menu') {
      drawGridMenu(ctx, MAIN_MENU, this.data.cursor, {
        x: 8, y: contentTop + 2, width: w - 16, height: contentH - 4,
        cols: 3, iconScale: 2
      });
    } else if (view === 'play_game') {
      this._renderPlayGame(ctx, w, h, contentTop, contentBottom);
    } else if (view === 'encyc_ach_list' || view === 'daily_list' || view === 'craft_menu' ||
               view === 'item_menu' || view === 'shop_menu') {
      // 给缺失 icon 的项填占位
      const items = this.data.submenu.map(it => ({
        ...it,
        icon: it.icon || (it.id && it.id.startsWith('craft:') ? 'shop' : 'star')
      }));
      drawIconList(ctx, items, this.data.cursor, {
        x: 12, y: contentTop + 4,
        width: w - 24, lineHeight: 36, fontSize: 14,
        maxHeight: contentH - 8, iconScale: 1, iconBox: 32
      });
    } else if (view === 'map_menu') {
      // map_menu：上方场景预览，下方地图列表；避免横向挤压导致文字变糊
      const items = this.data.submenu;
      const previewH = Math.min(86, Math.floor(contentH * 0.42));
      const sel = items[this.data.cursor];
      if (sel && sel.mapId) {
        try {
          const art = require('../../data/map_arts/' + sel.mapId);
          const scale = Math.min(Math.floor((w - 28) / art.width), Math.floor(previewH / art.height));
          const eff = Math.max(1, scale);
          const ax = Math.floor((w - art.width * eff) / 2);
          const ay = contentTop + Math.floor((previewH - art.height * eff) / 2);
          const drawBitmap = require('../../render/sprite').drawBitmap;
          drawBitmap(ctx, art.frames[0].bitmap, { x: ax, y: ay, scale: eff, color: COLOR_PIXEL });
        } catch (e) { /* art missing, skip */ }
      }
      drawIconList(ctx, items, this.data.cursor, {
        x: 12, y: contentTop + previewH + 6,
        width: w - 24, lineHeight: 28, fontSize: 13,
        maxHeight: contentH - previewH - 8, iconScale: 1, iconBox: 22
      });
    } else {
      const items = this._currentItems().map(it => it.label);
      drawMenu(ctx, items, this.data.cursor, {
        x: 12, y: contentTop + 4,
        width: w - 24, lineHeight: 26, fontSize: 17,
        maxHeight: contentH - 8
      });
    }

    // 食物飞入特效
    if (this._foodFlyAnim) {
      const elapsed = Date.now() - this._foodFlyAnim.start;
      const t = elapsed / this._foodFlyAnim.duration;
      if (t >= 1) {
        this._foodFlyAnim = null;
      } else {
        const startX = w - 30, startY = 60;
        const endX = w / 2, endY = contentTop + contentH / 2;
        const x = startX + (endX - startX) * t;
        const y = startY + (endY - startY) * t;
        const { drawIcon } = require('../../render/icons');
        drawIcon(ctx, 'feed', x - 12, y - 12, 2, COLOR_PIXEL);
      }
    }

    // 叙事区文字（无分隔线）
    if (pet.cleanliness < 35) this._renderDirt(ctx, w, contentTop, contentBottom, pet.cleanliness);
    drawNarration(ctx, this.data.narration, { x: 10, y: contentBottom + NARR_H / 2, maxWidth: w - 20 });

    // 进化仪式（覆盖一切）
    if (this._evolutionAnim) {
      const elapsed = Date.now() - this._evolutionAnim.start;
      const progress = elapsed / this._evolutionAnim.duration;
      if (progress >= 1) {
        this._evolutionAnim = null;
      } else {
        drawEvolutionCeremony(ctx, progress, w, h);
      }
    }

    // 升级闪光（叠加）
    if (this._levelUpAnim) {
      const elapsed = Date.now() - this._levelUpAnim.start;
      const progress = elapsed / this._levelUpAnim.duration;
      if (progress >= 1) {
        this._levelUpAnim = null;
      } else {
        drawLevelUp(ctx, progress, w, h, this._levelUpAnim.level);
      }
    }
  },

  _renderOnboarding(ctx, w, top, bottom) {
    const step = onboarding.currentStep(this.data.player);
    ctx.fillStyle = COLOR_PIXEL;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'top';
    ctx.font = 'bold 18px sans-serif';
    ctx.fillText(step.title, w / 2, top + 10);

    ctx.font = '15px sans-serif';
    const lines = wrapCanvasText(ctx, step.text, w - 34);
    let y = top + 44;
    for (const line of lines) {
      ctx.fillText(line, w / 2, y);
      y += 23;
    }

    const pet = this.data.pet;
    if (pet && (step.id === 'egg' || step.id === 'feed' || step.id === 'pet' || step.id === 'explore')) {
      const sprite = spriteForPet(pet);
      const frame = frameAt(sprite, Date.now() - this._startTime);
      const scale = this._spriteScale(sprite, w, bottom - top, true);
      const px = (w - sprite.width * scale) / 2;
      const py = Math.min(bottom - sprite.height * scale - 18, top + 112);
      drawBitmap(ctx, frame.bitmap, { x: px, y: py, scale, color: COLOR_PIXEL });
    }

    ctx.font = '13px sans-serif';
    ctx.fillText(step.hint, w / 2, bottom - 22);
    ctx.textAlign = 'left';
  },

  _spriteScale(sprite, w, contentH, compact = false) {
    const maxW = compact ? w * 0.42 : w * 0.62;
    const maxH = compact ? contentH * 0.42 : contentH * 0.66;
    const scale = Math.min(Math.floor(maxW / sprite.width), Math.floor(maxH / sprite.height));
    return Math.max(compact ? 1 : 2, scale);
  },

  _consumeBuff(id) {
    const pet = this.data.pet;
    if (!pet.buffs) pet.buffs = [];
    const idx = pet.buffs.findIndex(b => b.id === id);
    if (idx === -1) return false;
    const buff = pet.buffs[idx];
    buff.uses = (buff.uses || 1) - 1;
    if (buff.uses <= 0) pet.buffs.splice(idx, 1);
    return true;
  },

  _renderDirt(ctx, w, top, bottom, cleanliness) {
    const strength = Math.max(0, 35 - cleanliness);
    ctx.fillStyle = 'rgba(46, 61, 42, 0.22)';
    for (let i = 0; i < strength; i += 4) {
      const x = (17 + i * 37) % (w - 18) + 6;
      const y = top + ((i * 23) % Math.max(1, bottom - top - 12)) + 4;
      const s = i % 3 === 0 ? 3 : 2;
      ctx.fillRect(x, y, s, s);
    }
  }
});

function wrapCanvasText(ctx, text, maxWidth) {
  const chars = String(text).split('');
  const lines = [];
  let line = '';
  for (const ch of chars) {
    const next = line + ch;
    if (ctx.measureText(next).width > maxWidth && line) {
      lines.push(line);
      line = ch;
    } else {
      line = next;
    }
  }
  if (line) lines.push(line);
  return lines;
}
