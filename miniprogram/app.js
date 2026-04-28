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
  try { return wx.getStorageSync(KEY_PLAYER) || null; } catch (e) { return null; }
}
function savePlayer(p) {
  try { wx.setStorageSync(KEY_PLAYER, p); } catch (e) {}
}

App({
  globalData: { pet: null, player: null, savePlayer: null },
  onLaunch() { this._loadAndSettle(); },
  onShow() { this._loadAndSettle(); },
  _loadAndSettle() {
    const now = Date.now();
    let pet = loadPet();
    if (!pet) {
      pet = createPet({ now, name: '琥珀' });
    } else {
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
