const COLOR_PIXEL = '#2E3D2A';

/**
 * 心形像素 7×6，1-bit 经典 Tamagotchi 风（PNG → 1bit 转换结果，与手绘版本一致）
 */
const HEART_BITMAP = [
  [0,1,1,0,1,1,0],
  [1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1],
  [0,1,1,1,1,1,0],
  [0,0,1,1,1,0,0],
  [0,0,0,1,0,0,0]
];

/**
 * 食物碗图标 7×6（饱食条标识，碗 + 升腾蒸汽点）— 与心形同尺寸
 */
const FOOD_ICON = [
  [1,0,1,0,1,0,1],
  [0,0,0,0,0,0,0],
  [1,1,1,1,1,1,1],
  [1,1,1,1,1,1,1],
  [0,1,1,1,1,1,0],
  [0,0,1,1,1,0,0]
];

/**
 * 闪电图标 5×6（能量条标识，经典 Z 形折角，上半向左下走 → 中段贯通 → 下半继续向左下）
 */
const BOLT_ICON = [
  [0,1,1,1,0],
  [1,1,1,0,0],
  [1,1,1,1,1],
  [0,0,1,1,1],
  [0,1,1,0,0],
  [1,1,0,0,0]
];

function drawPixelArt(ctx, bitmap, x, y, scale, color) {
  ctx.fillStyle = color;
  for (let row = 0; row < bitmap.length; row++) {
    for (let col = 0; col < bitmap[row].length; col++) {
      if (bitmap[row][col] === 1) {
        ctx.fillRect(x + col * scale, y + row * scale, scale, scale);
      }
    }
  }
}

/**
 * 顶部状态条布局：
 *   Lv N | ♥♥♥（健康）| [碗] █████░（饱食）| [闪电] ███░░（能量）
 *
 * 健康 = 3 颗心，每 33% 一颗（满 100=3，小于 33=0）
 */
function drawStatusBar(ctx, pet, { x, y, width, height }) {
  ctx.fillStyle = COLOR_PIXEL;
  ctx.font = 'bold 14px sans-serif';
  ctx.textBaseline = 'middle';

  const topY = y + 7;
  const barY = y + 26;
  const SCALE = 2;
  const ICON_H = 6 * SCALE;
  const iconTopY = topY - ICON_H / 2;

  ctx.fillText(`Lv ${pet.level}`, x + 6, topY);

  const heartW = 7 * SCALE;
  const heartGap = 3;
  const heartCount = Math.max(0, Math.min(3, Math.ceil(pet.stats.health / 33.34)));
  for (let i = 0; i < heartCount; i++) {
    drawPixelArt(ctx, HEART_BITMAP, x + 44 + i * (heartW + heartGap), iconTopY, SCALE, COLOR_PIXEL);
  }

  const barH = 9;
  const labelY = barY + barH / 2;
  ctx.font = '10px sans-serif';

  const foodIconW = 7 * SCALE;
  const foodX = x + 6;
  drawPixelArt(ctx, FOOD_ICON, foodX, barY - 1, SCALE, COLOR_PIXEL);
  drawBar(ctx, pet.stats.hunger / 100, foodX + foodIconW + 3, barY, 42, barH);

  const boltIconW = 5 * SCALE;
  const boltX = x + 76;
  drawPixelArt(ctx, BOLT_ICON, boltX, barY - 1, SCALE, COLOR_PIXEL);
  drawBar(ctx, pet.stats.energy / 100, boltX + boltIconW + 3, barY, 42, barH);

  const clean = typeof pet.cleanliness === 'number' ? pet.cleanliness : 100;
  ctx.fillText('清', x + 146, labelY);
  drawBar(ctx, clean / 100, x + 160, barY, 42, barH);
}

function drawBar(ctx, ratio, x, y, w, h) {
  ctx.fillStyle = COLOR_PIXEL;
  // 边框
  ctx.fillRect(x, y, w, 1);
  ctx.fillRect(x, y + h - 1, w, 1);
  ctx.fillRect(x, y, 1, h);
  ctx.fillRect(x + w - 1, y, 1, h);
  // 填充
  const fillW = Math.max(0, Math.floor((w - 4) * ratio));
  ctx.fillRect(x + 2, y + 2, fillW, h - 4);
}

function drawNarration(ctx, text, { x, y, maxWidth }) {
  ctx.fillStyle = COLOR_PIXEL;
  ctx.font = '15px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`> ${text}`, x, y, maxWidth);
}

module.exports = { drawStatusBar, drawNarration, COLOR_PIXEL };
