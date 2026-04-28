/**
 * 把 1-bit bitmap 绘制到 Canvas 2D context。
 * @param {CanvasRenderingContext2D} ctx
 * @param {number[][]} bitmap - 0/1 二维数组
 * @param {{ x: number, y: number, scale: number, color: string }} opts
 */
function drawBitmap(ctx, bitmap, { x, y, scale, color }) {
  ctx.fillStyle = color;
  for (let row = 0; row < bitmap.length; row++) {
    const line = bitmap[row];
    for (let col = 0; col < line.length; col++) {
      if (line[col] === 1) {
        ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
      }
    }
  }
}

module.exports = { drawBitmap };
