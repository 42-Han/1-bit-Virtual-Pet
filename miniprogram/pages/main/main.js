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
