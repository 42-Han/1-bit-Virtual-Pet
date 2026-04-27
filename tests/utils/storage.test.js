const storage = require('../../miniprogram/utils/storage');

describe('storage', () => {
  beforeEach(() => {
    wx.getStorageSync.mockReset();
    wx.setStorageSync.mockReset();
    wx.removeStorageSync.mockReset();
  });

  test('get 返回存储值', () => {
    wx.getStorageSync.mockReturnValue({ a: 1 });
    expect(storage.get('foo')).toEqual({ a: 1 });
    expect(wx.getStorageSync).toHaveBeenCalledWith('foo');
  });

  test('get 在 key 不存在时返回 null', () => {
    wx.getStorageSync.mockReturnValue('');
    expect(storage.get('missing')).toBeNull();
  });

  test('get 在 key 不存在时支持自定义默认值', () => {
    wx.getStorageSync.mockReturnValue('');
    expect(storage.get('missing', { default: true })).toEqual({ default: true });
  });

  test('get 在 wx 抛错时返回默认值', () => {
    wx.getStorageSync.mockImplementation(() => { throw new Error('fail'); });
    expect(storage.get('foo', 'fallback')).toBe('fallback');
  });

  test('set 调用 wx.setStorageSync 并返回 true', () => {
    expect(storage.set('foo', { a: 1 })).toBe(true);
    expect(wx.setStorageSync).toHaveBeenCalledWith('foo', { a: 1 });
  });

  test('set 在 wx 抛错时返回 false', () => {
    wx.setStorageSync.mockImplementation(() => { throw new Error('quota'); });
    expect(storage.set('foo', 'bar')).toBe(false);
  });

  test('remove 调用 wx.removeStorageSync', () => {
    storage.remove('foo');
    expect(wx.removeStorageSync).toHaveBeenCalledWith('foo');
  });
});
