function vibrate(type = 'light') {
  try {
    wx.vibrateShort({ type });
  } catch (e) {
    try {
      wx.vibrateShort();
    } catch (e2) {
      // 静默失败：振动不可用不影响主流程
    }
  }
}

module.exports = { vibrate };
