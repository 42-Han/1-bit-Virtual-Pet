const { vibrate } = require('../../utils/vibrate');
const bus = require('../../utils/event-bus');

Component({
  properties: {},
  data: {
    pressedKey: ''
  },
  methods: {
    handlePress(e) {
      const key = e.currentTarget.dataset.key;
      this.setData({ pressedKey: key });
      vibrate('light');
      bus.emit('button:press', { key });
    },
    handleRelease(e) {
      const key = e.currentTarget.dataset.key;
      this.setData({ pressedKey: '' });
      bus.emit('button:release', { key });
    }
  }
});
