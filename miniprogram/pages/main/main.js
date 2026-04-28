const bus = require('../../utils/event-bus');
const { savePet } = require('../../core/store');
const { tryEvolve } = require('../../core/stage');
const { applyDecay } = require('../../core/decay');

const app = getApp();

const TICK_MS = 30 * 1000;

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
    // 按 viewport 计算 LCD 屏幕区域的真实像素尺寸（外壳 660rpx，屏内可视区约 540×620rpx）
    const info = wx.getWindowInfo();
    const px = info.windowWidth / 750;  // 750rpx 设计稿
    this.setData({
      screenWidthPx: Math.round(540 * px),
      screenHeightPx: Math.round(620 * px)
    });
    this._syncPetFromApp();
    this._handler = ({ key }) => this._onButton(key);
    bus.on('button:press', this._handler);
    this._tick = setInterval(() => this._onTick(), TICK_MS);
  },
  onShow() {
    // 从后台回到前台时重新同步（app.onShow 已经做了离线结算）
    this._syncPetFromApp();
  },
  _syncPetFromApp() {
    const pet = app.globalData && app.globalData.pet;
    if (pet) {
      this.setData({ pet });
      this._refreshIndicators();
    } else {
      console.warn('[main] app.globalData.pet 为空，500ms 后重试');
      setTimeout(() => this._syncPetFromApp(), 500);
    }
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
