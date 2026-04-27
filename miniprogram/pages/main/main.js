const bus = require('../../utils/event-bus');

Page({
  data: {
    lastButton: ''
  },
  onLoad() {
    this._handler = ({ key }) => {
      this.setData({ lastButton: `按下 ${key}` });
    };
    bus.on('button:press', this._handler);
  },
  onUnload() {
    bus.off('button:press', this._handler);
  }
});
