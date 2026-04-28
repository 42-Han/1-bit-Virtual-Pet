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
      const query = this.createSelectorQuery();
      query.select('#lcd-canvas')
        .fields({ node: true, size: true })
        .exec((res) => {
          if (!res || !res[0] || !res[0].node) {
            console.warn(`[lcd-screen] canvas not ready (retry ${retry})`, res);
            if (retry < 5) setTimeout(() => this._initCanvas(retry + 1), 100);
            return;
          }
          const canvas = res[0].node;
          const cssWidth = res[0].width;
          const cssHeight = res[0].height;
          console.log(`[lcd-screen] canvas size = ${cssWidth} x ${cssHeight}`);
          if (cssWidth === 0 || cssHeight === 0) {
            console.warn(`[lcd-screen] zero size (retry ${retry})`);
            if (retry < 5) setTimeout(() => this._initCanvas(retry + 1), 100);
            return;
          }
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
