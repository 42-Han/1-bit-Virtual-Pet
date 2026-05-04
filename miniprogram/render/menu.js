const { drawIcon } = require('./icons');

const COLOR_PIXEL = '#2E3D2A';

/**
 * 文字列表菜单。items 是字符串数组。
 * 支持 maxHeight 自动滚动 + 翻页指示。
 */
function drawMenu(ctx, items, cursor, { x, y, width, lineHeight = 28, fontSize = 18, maxHeight }) {
  ctx.fillStyle = COLOR_PIXEL;
  ctx.font = `${fontSize}px sans-serif`;
  ctx.textBaseline = 'middle';

  const visibleRows = maxHeight ? Math.max(1, Math.floor(maxHeight / lineHeight)) : items.length;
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

/**
 * Icon + 标签列表菜单（用于成就 / 物品图鉴这类需要图像的列表）。
 * items: [{ icon, label, dim?: boolean }]
 */
function drawIconList(ctx, items, cursor, { x, y, width, lineHeight = 30, fontSize = 16, maxHeight, iconScale = 2 }) {
  const visibleRows = maxHeight ? Math.max(1, Math.floor(maxHeight / lineHeight)) : items.length;
  let start = 0;
  if (items.length > visibleRows) {
    start = Math.max(0, Math.min(items.length - visibleRows, cursor - Math.floor(visibleRows / 2)));
  }
  const end = Math.min(items.length, start + visibleRows);

  ctx.font = `${fontSize}px sans-serif`;
  ctx.textBaseline = 'middle';

  const iconSize = 12 * iconScale;
  const gap = 8;
  const textX = x + iconSize + gap + 14;  // 14 = 光标 "> " 宽度

  for (let i = start; i < end; i++) {
    const rowY = y + (i - start) * lineHeight;
    const cy = rowY + lineHeight / 2;
    const it = items[i];

    // 光标
    if (i === cursor) {
      ctx.fillStyle = COLOR_PIXEL;
      ctx.fillText('>', x, cy);
    }

    // icon（未解锁的暗淡）
    const iconColor = it.dim ? 'rgba(46, 61, 42, 0.35)' : COLOR_PIXEL;
    drawIcon(ctx, it.icon, x + 14, cy - iconSize / 2, iconScale, iconColor);

    // 标签
    ctx.fillStyle = it.dim ? 'rgba(46, 61, 42, 0.55)' : COLOR_PIXEL;
    ctx.fillText(it.label, textX, cy, width - (textX - x));
  }

  if (start > 0) {
    ctx.font = '12px sans-serif';
    ctx.fillStyle = COLOR_PIXEL;
    ctx.fillText('↑', x + width - 14, y + 8);
    ctx.font = `${fontSize}px sans-serif`;
  }
  if (end < items.length) {
    ctx.font = '12px sans-serif';
    ctx.fillStyle = COLOR_PIXEL;
    ctx.fillText('↓', x + width - 14, y + (end - start) * lineHeight - 8);
    ctx.font = `${fontSize}px sans-serif`;
  }
}

module.exports = { drawMenu, drawIconList };
