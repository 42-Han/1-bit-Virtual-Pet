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
  { id: 'feed',     label: '喂食' },
  { id: 'pet',      label: '摸摸' },
  { id: 'play',     label: '玩耍' },
  { id: 'clean',    label: '清洁' },
  { id: 'sleep',    label: '休眠' },
  { id: 'medicine', label: '药品' },
  { id: 'shop',     label: '商店' }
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
    view: 'idle',     // idle | main_menu | food_menu | medicine_menu | shop_menu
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

    if (pet.stage === 'egg') {
      if (key === 'B') this._onEggTap();
      return;
    }

    if (view === 'idle') {
      if (key === 'A') this.setData({ view: 'main_menu', cursor: 0 });
      return;
    }

    const items = this._currentItems();
    if (items.length === 0) {
      if (key === 'C') this._back();
      return;
    }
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
    const { player } = this.data;

    if (item.id === 'feed') {
      const list = inv.list(player, 'foods').map(({ id, count }) => ({
        id: 'food:' + id,
        label: `${FOODS[id] ? FOODS[id].name : id} ×${count}`
      }));
      if (list.length === 0) return this._setNarr('没有可喂的食物，去商店看看');
      return this.setData({ view: 'food_menu', cursor: 0, submenu: list });
    }
    if (item.id === 'pet' || item.id === 'play' || item.id === 'clean') {
      return this._runAction(item.id);
    }
    if (item.id === 'sleep') {
      return this._runAction('sleep', { minutes: 60, now: Date.now() });
    }
    if (item.id === 'medicine') {
      const list = inv.list(player, 'medicines').map(({ id, count }) => ({
        id: 'med:' + id,
        label: `${id} ×${count}`
      }));
      if (list.length === 0) return this._setNarr('没有药品');
      return this.setData({ view: 'medicine_menu', cursor: 0, submenu: list });
    }
    if (item.id === 'shop') {
      const list = shopList(player).map(s => ({
        id: 'shop:' + s.id,
        label: `${s.name} ${s.price}豆`
      }));
      return this.setData({ view: 'shop_menu', cursor: 0, submenu: list });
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
      // 重新拉商店列表（库存可能变了）
      const list = shopList(player).map(s => ({
        id: 'shop:' + s.id,
        label: `${s.name} ${s.price}豆`
      }));
      this.setData({ submenu: list });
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

  _setNarr(text) { this.setData({ narration: text }); },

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
        warning: pet.stats.health < 30 || (pet.diseases || []).length > 0,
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

    // 怪豆余额（状态条下方右侧）
    const beans = this.data.player ? this.data.player.currency.beans : 0;
    ctx.fillStyle = COLOR_PIXEL;
    ctx.font = 'bold 14px sans-serif';
    ctx.textBaseline = 'top';
    ctx.textAlign = 'right';
    ctx.fillText(`怪豆 ${beans}`, w - 8, 36);
    ctx.textAlign = 'left';  // 重置，避免影响后续绘制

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
      // 菜单视图（菜单从怪豆下方开始）
      const items = this._currentItems().map(it => it.label);
      drawMenu(ctx, items, this.data.cursor, { x: 12, y: 60, width: w - 24, lineHeight: 26, fontSize: 17 });
    }

    drawNarration(ctx, this.data.narration, { x: 10, y: h - 18, maxWidth: w - 20 });
  }
});
