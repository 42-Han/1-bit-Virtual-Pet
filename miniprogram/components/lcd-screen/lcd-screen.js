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
      // 清屏（与外壳 .screen-inner 同色保持视觉连续）
      ctx.fillStyle = '#88a08a';
      ctx.fillRect(0, 0, w, h);

      ctx.fillStyle = '#2E3D2A';

      // 顶部状态栏
      ctx.font = 'bold 16px "SF Mono", monospace';
      ctx.fillText('AMBER · 01', 14, 24);
      ctx.font = '12px "SF Mono", monospace';
      ctx.fillText('READY', w - 60, 24);

      // 中央测试方块（更大，更明显）
      const size = 56;
      const x = w / 2 - size / 2;
      const yBase = h / 2 - size / 2;
      const y = yBase + Math.sin(this._frame / 24) * 18;
      ctx.fillRect(x, y, size, size);

      // 底部叙事行
      ctx.font = '13px "SF Mono", monospace';
      ctx.fillText(`> frame ${this._frame}`, 14, h - 14);
    }
  }
});
