jest.mock('../../miniprogram/utils/storage');

const store = require('../../miniprogram/core/store');
const storage = require('../../miniprogram/utils/storage');

describe('store', () => {
  beforeEach(() => {
    storage.get.mockReset();
    storage.set.mockReset();
  });

  test('loadPet 返回存储中的宠物', () => {
    const pet = { id: 'x', stage: 'egg' };
    storage.get.mockReturnValue(pet);
    expect(store.loadPet()).toEqual(pet);
    expect(storage.get).toHaveBeenCalledWith('pet', null);
  });

  test('loadPet 在无存档时返回 null', () => {
    storage.get.mockReturnValue(null);
    expect(store.loadPet()).toBeNull();
  });

  test('savePet 调用 storage.set', () => {
    const pet = { id: 'x' };
    store.savePet(pet);
    expect(storage.set).toHaveBeenCalledWith('pet', pet);
  });

  test('clearPet 调用 storage.set null', () => {
    store.clearPet();
    expect(storage.set).toHaveBeenCalledWith('pet', null);
  });
});
