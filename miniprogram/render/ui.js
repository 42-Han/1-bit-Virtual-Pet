const COLOR_PIXEL = '#2E3D2A';

/**
 * 顶部状态条：Lv | 心 | 饱食条 | 能量条
 */
function drawStatusBar(ctx, pet, { x, y, width, height }) {
  ctx.fillStyle = COLOR_PIXEL;

  // 等级
  ctx.font = 'bold 12px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`Lv ${pet.level}`, x + 4, y + height / 2);

  // 心数（health 100 = 3 颗，每 33% 一颗）
  const hearts = Math.max(0, Math.min(3, Math.floor(pet.stats.health / 33) + (pet.stats.health % 33 > 0 ? 1 : 0)));
  drawHearts(ctx, hearts, x + 56, y + height / 2 - 4, 8);

  // 饱食条
  drawBar(ctx, pet.stats.hunger / 100, x + width - 96, y + 4, 44, height - 8);
  // 能量条
  drawBar(ctx, pet.stats.energy / 100, x + width - 48, y + 4, 44, height - 8);
}

function drawHearts(ctx, count, x, y, size) {
  for (let i = 0; i < count; i++) {
    ctx.fillRect(x + i * (size + 2), y, size, size);
  }
}

function drawBar(ctx, ratio, x, y, w, h) {
  // 边框
  ctx.fillStyle = COLOR_PIXEL;
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  // 填充
  const fillW = Math.max(0, Math.floor((w - 4) * ratio));
  ctx.fillRect(x + 2, y + 2, fillW, h - 4);
}

/**
 * 底部叙事文字
 */
function drawNarration(ctx, text, { x, y, maxWidth }) {
  ctx.fillStyle = COLOR_PIXEL;
  ctx.font = '13px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`> ${text}`, x, y, maxWidth);
}

module.exports = { drawStatusBar, drawNarration, COLOR_PIXEL };
