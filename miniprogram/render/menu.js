const COLOR_PIXEL = '#2E3D2A';

/**
 * 在 LCD 区域内绘制菜单：
 *   > 选项 1  (高亮)
 *     选项 2
 *
 * 自动以 cursor 为视口中心做滚动，超出 maxHeight 的项被隐藏（带 ↑ ↓ 提示）。
 */
function drawMenu(ctx, items, cursor, { x, y, width, lineHeight = 28, fontSize = 18, maxHeight }) {
  ctx.fillStyle = COLOR_PIXEL;
  ctx.font = `${fontSize}px sans-serif`;
  ctx.textBaseline = 'middle';

  const visibleRows = maxHeight ? Math.max(1, Math.floor(maxHeight / lineHeight)) : items.length;
  // 滚动：cursor 总在可视区中部偏上
  let start = 0;
  if (items.length > visibleRows) {
    start = Math.max(0, Math.min(items.length - visibleRows, cursor - Math.floor(visibleRows / 2)));
  }
  const end = Math.min(items.length, start + visibleRows);

  for (let i = start; i < end; i++) {
    const cy = y + (i - start) * lineHeight + lineHeight / 2;
    const prefix = i === cursor ? '> ' : '  ';
    ctx.fillText(prefix + items[i], x, cy, width);
  }

  // 滚动指示
  if (start > 0) {
    ctx.font = '12px sans-serif';
    ctx.fillText('↑', x + width - 14, y + 8);
    ctx.font = `${fontSize}px sans-serif`;
  }
  if (end < items.length) {
    ctx.font = '12px sans-serif';
    ctx.fillText('↓', x + width - 14, y + (end - start) * lineHeight - 8);
    ctx.font = `${fontSize}px sans-serif`;
  }
}

module.exports = { drawMenu };
