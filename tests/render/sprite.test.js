const { drawBitmap } = require('../../miniprogram/render/sprite');

function makeMockCtx() {
  return {
    fillStyle: null,
    fillRectCalls: [],
    fillRect(x, y, w, h) {
      this.fillRectCalls.push({ x, y, w, h, color: this.fillStyle });
    }
  };
}

describe('drawBitmap', () => {
  test('只绘制值为 1 的像素', () => {
    const ctx = makeMockCtx();
    const bitmap = [
      [1, 0, 1],
      [0, 1, 0]
    ];
    drawBitmap(ctx, bitmap, { x: 0, y: 0, scale: 1, color: '#000' });
    expect(ctx.fillRectCalls.length).toBe(3);
  });

  test('使用指定 scale 放大', () => {
    const ctx = makeMockCtx();
    const bitmap = [[1]];
    drawBitmap(ctx, bitmap, { x: 0, y: 0, scale: 4, color: '#000' });
    expect(ctx.fillRectCalls[0]).toEqual({ x: 0, y: 0, w: 4, h: 4, color: '#000' });
  });

  test('应用偏移 x/y', () => {
    const ctx = makeMockCtx();
    const bitmap = [[1]];
    drawBitmap(ctx, bitmap, { x: 10, y: 20, scale: 2, color: '#abc' });
    expect(ctx.fillRectCalls[0]).toEqual({ x: 10, y: 20, w: 2, h: 2, color: '#abc' });
  });

  test('空 bitmap 不绘制', () => {
    const ctx = makeMockCtx();
    drawBitmap(ctx, [], { x: 0, y: 0, scale: 1, color: '#000' });
    expect(ctx.fillRectCalls).toEqual([]);
  });
});

const { frameAt } = require('../../miniprogram/render/animation');

describe('frameAt', () => {
  const sprite = {
    frames: [
      { name: 'a', duration: 100 },
      { name: 'b', duration: 200 },
      { name: 'c', duration: 300 }
    ]
  };

  test('t=0 返回第 0 帧', () => {
    expect(frameAt(sprite, 0).name).toBe('a');
  });

  test('t=150 落在第 1 帧（100~300）', () => {
    expect(frameAt(sprite, 150).name).toBe('b');
  });

  test('t=350 落在第 2 帧（300~600）', () => {
    expect(frameAt(sprite, 350).name).toBe('c');
  });

  test('t 超过总时长循环回放', () => {
    expect(frameAt(sprite, 600).name).toBe('a');
    expect(frameAt(sprite, 750).name).toBe('b');
  });

  test('单帧 sprite 始终返回该帧', () => {
    const single = { frames: [{ name: 'only', duration: 100 }] };
    expect(frameAt(single, 99999).name).toBe('only');
  });
});
