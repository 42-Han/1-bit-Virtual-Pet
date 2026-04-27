const { vibrate } = require('../../miniprogram/utils/vibrate');

describe('vibrate', () => {
  beforeEach(() => {
    wx.vibrateShort.mockReset();
  });

  test('调用 wx.vibrateShort 并传入 type', () => {
    vibrate('light');
    expect(wx.vibrateShort).toHaveBeenCalledWith({ type: 'light' });
  });

  test('默认 type 为 light', () => {
    vibrate();
    expect(wx.vibrateShort).toHaveBeenCalledWith({ type: 'light' });
  });

  test('当带 type 调用抛错时降级为无参调用', () => {
    wx.vibrateShort
      .mockImplementationOnce(() => { throw new Error('not supported'); })
      .mockImplementationOnce(() => {});
    vibrate('heavy');
    expect(wx.vibrateShort).toHaveBeenCalledTimes(2);
    expect(wx.vibrateShort).toHaveBeenLastCalledWith();
  });

  test('两层都抛错时静默失败，不抛出', () => {
    wx.vibrateShort.mockImplementation(() => { throw new Error('totally broken'); });
    expect(() => vibrate()).not.toThrow();
  });
});
