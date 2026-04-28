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
