const { drawBitmap } = require('../../render/sprite');
const { frameAt } = require('../../render/animation');
const { drawStatusBar, drawNarration, COLOR_PIXEL } = require('../../render/ui');
const eggSprite = require('../../data/sprites/egg.js');
const larvaSprite = require('../../data/sprites/larva.js');

const SPRITES = {
  egg: eggSprite,
  larva: larvaSprite,
  growth: larvaSprite,  // Plan 2 占位，后续替换
  adult: larvaSprite    // Plan 2 占位
};

Component({
  properties: {
    pet: {
      type: Object,
      value: null
    },
    narration: {
      type: String,
      value: '它静静地呼吸着…'
    }
  },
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
    _initCanvas(retry = 0) {
      // 同时查询 canvas 和它的祖先节点尺寸用于诊断
      const query = this.createSelectorQuery();
      query.select('#lcd-canvas').fields({ node: true, size: true });
      query.selectViewport().scrollOffset();
      query.exec((res) => {
        const canvasInfo = res[0];
        const viewport = res[1];
        if (!canvasInfo || !canvasInfo.node) {
          console.warn(`[lcd-screen] canvas node missing (retry ${retry})`, canvasInfo);
          if (retry < 8) setTimeout(() => this._initCanvas(retry + 1), 150);
          return;
        }
        let cssWidth = canvasInfo.width;
        let cssHeight = canvasInfo.height;
        console.log(`[lcd-screen] canvas size = ${cssWidth} x ${cssHeight} | viewport ${viewport && viewport.scrollWidth}x${viewport && viewport.scrollHeight}`);

        // Fallback：如果 selectorQuery 拿到 0 但 viewport 有值，估算一个尺寸（按外壳屏幕区比例）
        if ((cssWidth === 0 || cssHeight === 0) && viewport && viewport.scrollWidth > 0) {
          // 设备屏幕宽度，按 750rpx 设计稿，外壳 660rpx，屏幕区域内宽 ≈ 540rpx
          const px = viewport.scrollWidth / 750;
          cssWidth = 540 * px;
          cssHeight = 600 * px;
          console.warn(`[lcd-screen] selectorQuery 0×0，回退估算 ${cssWidth.toFixed(0)} x ${cssHeight.toFixed(0)}`);
        }
        if (cssWidth === 0 || cssHeight === 0) {
          if (retry < 8) setTimeout(() => this._initCanvas(retry + 1), 150);
          return;
        }
        const canvas = canvasInfo.node;
        const ctx = canvas.getContext('2d');
        const dpr = wx.getWindowInfo().pixelRatio;
        canvas.width = cssWidth * dpr;
        canvas.height = cssHeight * dpr;
        ctx.scale(dpr, dpr);

        this._canvas = canvas;
        this._ctx = ctx;
        this._w = cssWidth;
        this._h = cssHeight;
        this._startTime = Date.now();
        this._startLoop();
      });
    },
    _startLoop() {
      const draw = () => {
        if (this._stopped) return;
        this._render();
        this._canvas.requestAnimationFrame(draw);
      };
      this._canvas.requestAnimationFrame(draw);
    },
    _render() {
      const ctx = this._ctx;
      const w = this._w;
      const h = this._h;
      // 清屏（与外壳 .screen-inner 同色）
      ctx.fillStyle = '#88a08a';
      ctx.fillRect(0, 0, w, h);

      const pet = this.properties.pet;
      if (!pet) {
        // 没有 pet 数据时显示一个最小可见证明 Canvas 自身工作正常
        ctx.fillStyle = COLOR_PIXEL;
        ctx.font = '14px sans-serif';
        ctx.textBaseline = 'middle';
        ctx.fillText('加载中…', w / 2 - 30, h / 2);
        return;
      }

      // 顶部状态条
      drawStatusBar(ctx, pet, { x: 0, y: 0, width: w, height: 22 });

      // 中央 sprite
      const sprite = SPRITES[pet.stage] || eggSprite;
      const t = Date.now() - this._startTime;
      const frame = frameAt(sprite, t);
      const scale = Math.min(
        Math.floor((w * 0.6) / sprite.width),
        Math.floor((h * 0.55) / sprite.height)
      );
      const px = (w - sprite.width * scale) / 2;
      const py = (h - sprite.height * scale) / 2;
      drawBitmap(ctx, frame.bitmap, { x: px, y: py, scale, color: COLOR_PIXEL });

      // 蛋阶段：右下角显示已暖蛋次数
      if (pet.stage === 'egg') {
        ctx.font = '11px sans-serif';
        ctx.fillStyle = COLOR_PIXEL;
        ctx.textBaseline = 'bottom';
        ctx.fillText(`暖蛋 ${pet.eggTaps}/5`, w - 70, h - 30);
      }

      // 底部叙事
      drawNarration(ctx, this.properties.narration, { x: 8, y: h - 14, maxWidth: w - 16 });
    }
  }
});
