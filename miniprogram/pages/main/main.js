const bus = require('../../utils/event-bus');
const { savePet } = require('../../core/store');
const { tryEvolve } = require('../../core/stage');
const { applyDecay } = require('../../core/decay');
const { drawBitmap } = require('../../render/sprite');
const { frameAt } = require('../../render/animation');
const { drawStatusBar, drawNarration, COLOR_PIXEL } = require('../../render/ui');
const eggSprite = require('../../data/sprites/egg.js');
const larvaSprite = require('../../data/sprites/larva.js');

const app = getApp();

const TICK_MS = 30 * 1000;

const SPRITES = {
  egg: eggSprite,
  larva: larvaSprite,
  growth: larvaSprite,
  adult: larvaSprite
};

Page({
  data: {
    pet: null,
    indicators: { hunger: false, sleepy: false, warning: false, message: false },
    ledAlert: false,
    narration: '它静静地呼吸着…',
    screenWidthPx: 280,
    screenHeightPx: 312
  },
  onLoad() {
    const info = wx.getWindowInfo();
    const px = info.windowWidth / 750;
    this.setData({
      screenWidthPx: Math.round(540 * px),
      screenHeightPx: Math.round(620 * px)
    });
    this._syncPetFromApp();
    this._handler = ({ key }) => this._onButton(key);
    bus.on('button:press', this._handler);
    this._tick = setInterval(() => this._onTick(), TICK_MS);
  },
  onReady() {
    this._initCanvas();
  },
  onShow() {
    this._syncPetFromApp();
  },
  _syncPetFromApp() {
    const pet = app.globalData && app.globalData.pet;
    if (pet) {
      this.setData({ pet });
      this._refreshIndicators();
    } else {
      setTimeout(() => this._syncPetFromApp(), 500);
    }
  },
  onUnload() {
    bus.off('button:press', this._handler);
    if (this._tick) clearInterval(this._tick);
    this._stopped = true;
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
      console.log(`[main] canvas init ${cssWidth} x ${cssHeight}`);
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
    console.log('[main] render loop started');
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
    // 清屏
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

    drawNarration(ctx, this.data.narration, { x: 10, y: h - 18, maxWidth: w - 20 });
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
  },
  _onTick() {
    const pet = this.data.pet;
    if (!pet) return;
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
