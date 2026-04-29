const COLOR_PIXEL = '#2E3D2A';

/**
 * 在 LCD 区域内绘制菜单：
 *   > 选项 1  (高亮)
 *     选项 2
 *     选项 3
 *
 * @param {object} ctx - Canvas 2D context
 * @param {string[]} items - 选项标签
 * @param {number} cursor - 当前选中索引
 * @param {object} layout - { x, y, width, lineHeight }
 */
function drawMenu(ctx, items, cursor, { x, y, width, lineHeight = 28, fontSize = 18 }) {
  ctx.fillStyle = COLOR_PIXEL;
  ctx.font = `${fontSize}px sans-serif`;
  ctx.textBaseline = 'middle';

  for (let i = 0; i < items.length; i++) {
    const cy = y + i * lineHeight + lineHeight / 2;
    const prefix = i === cursor ? '> ' : '  ';
    ctx.fillText(prefix + items[i], x, cy, width);
  }
}

module.exports = { drawMenu };
