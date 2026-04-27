Component({
  properties: {},
  data: {},
  lifetimes: {
    ready() {
      this._initCanvas();
    },
    detached() {
      this._stopped = true;
    }
  },
  methods: {
    _initCanvas() {
      const query = this.createSelectorQuery();
      query.select('#lcd-canvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res || !res[0]) {
            console.error('[lcd-screen] canvas node not found');
            return;
          }
          const canvas = res[0].node;
          const cssWidth = res[0].width;
          const cssHeight = res[0].height;
          const ctx = canvas.getContext('2d');
          const dpr = wx.getWindowInfo().pixelRatio;
          canvas.width = cssWidth * dpr;
          canvas.height = cssHeight * dpr;
          ctx.scale(dpr, dpr);

          this._canvas = canvas;
          this._ctx = ctx;
          this._cssWidth = cssWidth;
          this._cssHeight = cssHeight;
          this._frame = 0;
          this._startLoop();
        });
    },
    _startLoop() {
      const draw = () => {
        if (this._stopped) return;
        this._render();
        this._frame++;
        this._canvas.requestAnimationFrame(draw);
      };
      this._canvas.requestAnimationFrame(draw);
    },
    _render() {
      const ctx = this._ctx;
      const w = this._cssWidth;
      const h = this._cssHeight;
      // 清屏（用 LCD 底色）
      ctx.fillStyle = '#9BA888';
      ctx.fillRect(0, 0, w, h);

      // 测试色块：方块在中间上下跳动
      ctx.fillStyle = '#2E3D2A';
      const size = 20;
      const x = w / 2 - size / 2;
      const yBase = h / 2 - size / 2;
      const y = yBase + Math.sin(this._frame / 20) * 20;
      ctx.fillRect(x, y, size, size);

      // 标识画面活着
      ctx.font = '10px monospace';
      ctx.fillText(`frame: ${this._frame}`, 8, 16);
    }
  }
});
