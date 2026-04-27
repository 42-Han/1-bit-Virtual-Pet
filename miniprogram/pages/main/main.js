const bus = require('../../utils/event-bus');

Page({
  data: {
    lastButton: '',
    indicators: { hunger: false, sleepy: false, warning: false, message: false },
    ledAlert: false
  },
  onLoad() {
    this._handler = ({ key }) => {
      this.setData({ lastButton: `按下 ${key}` });
      // 临时验证：A 切饥饿 / B 切告警 / C 切信件
      if (key === 'A') {
        this.setData({ 'indicators.hunger': !this.data.indicators.hunger });
      } else if (key === 'B') {
        this.setData({
          'indicators.warning': !this.data.indicators.warning,
          ledAlert: !this.data.ledAlert
        });
      } else if (key === 'C') {
        this.setData({ 'indicators.message': !this.data.indicators.message });
      }
    };
    bus.on('button:press', this._handler);
  },
  onUnload() {
    bus.off('button:press', this._handler);
  }
});
