const { drawIcon, getIconSize } = require('./icons');

const COLOR_PIXEL = '#2E3D2A';

/**
 * 文字列表菜单。items 是字符串数组。
 * 支持 maxHeight 自动滚动 + 翻页指示。
 */
function drawMenu(ctx, items, cursor, { x, y, width, lineHeight = 26, fontSize = 16, maxHeight }) {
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
function drawIconList(ctx, items, cursor, { x, y, width, lineHeight = 34, fontSize = 14, maxHeight, iconScale = 1, iconBox = 32 }) {
  const effectiveLineHeight = Math.max(lineHeight, iconBox + 4);

  const visibleRows = maxHeight ? Math.max(1, Math.floor(maxHeight / effectiveLineHeight)) : items.length;
  let start = 0;
  if (items.length > visibleRows) {
    start = Math.max(0, Math.min(items.length - visibleRows, cursor - Math.floor(visibleRows / 2)));
  }
  const end = Math.min(items.length, start + visibleRows);

  ctx.font = `${fontSize}px sans-serif`;
  ctx.textBaseline = 'middle';

  const gap = 7;
  const textX = x + 12 + iconBox + gap;

  for (let i = start; i < end; i++) {
    const rowY = y + (i - start) * effectiveLineHeight;
    const cy = rowY + effectiveLineHeight / 2;
    const it = items[i];

    // 光标
    if (i === cursor) {
      ctx.fillStyle = COLOR_PIXEL;
      ctx.fillText('>', x, cy);
    }

    // icon（未解锁的暗淡），固定图标盒保证不同来源的图标仍然对齐
    const iconColor = it.dim ? 'rgba(46, 61, 42, 0.35)' : COLOR_PIXEL;
    const iconId = it.icon || 'star';
    const sz = getIconSize(iconId);
    const fitScale = Math.max(1, Math.min(iconScale, Math.floor(iconBox / Math.max(sz.w, sz.h)) || 1));
    const iconW = sz.w * fitScale;
    const iconH = sz.h * fitScale;
    drawIcon(ctx, iconId, x + 12 + (iconBox - iconW) / 2, cy - iconH / 2, fitScale, iconColor);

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
    ctx.fillText('↓', x + width - 14, y + (end - start) * effectiveLineHeight - 8);
    ctx.font = `${fontSize}px sans-serif`;
  }
}

module.exports = { drawMenu, drawIconList };
