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
