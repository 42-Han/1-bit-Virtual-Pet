const COLOR_PIXEL = '#2E3D2A';

/**
 * 心形像素 7×6，1-bit 经典 Tamagotchi 风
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
 * 食物碗图标 6×6（饱食条标识，碗 + 升腾蒸汽点）
 */
const FOOD_ICON = [
  [1,0,1,0,1,0],
  [0,0,0,0,0,0],
  [1,1,1,1,1,1],
  [1,1,1,1,1,1],
  [0,1,1,1,1,0],
  [0,0,1,1,0,0]
];

/**
 * 闪电图标 5×7（能量条标识，经典 Z 形折角）
 */
const BOLT_ICON = [
  [0,0,1,1,1],
  [0,1,1,1,0],
  [1,1,1,0,0],
  [1,1,1,1,1],
  [0,0,1,1,1],
  [0,1,1,1,0],
  [0,1,1,0,0]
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
  ctx.font = 'bold 15px sans-serif';
  ctx.textBaseline = 'middle';

  const cy = y + height / 2;
  const heartScale = 2;
  const iconScale = 2.5; // 图标整体放大

  // 等级
  ctx.fillText(`Lv ${pet.level}`, x + 6, cy);

  // 心数
  const heartCount = Math.max(0, Math.min(3, Math.ceil(pet.stats.health / 33.34)));
  for (let i = 0; i < heartCount; i++) {
    drawPixelArt(ctx, HEART_BITMAP, x + 50 + i * 18, y + 8, heartScale, COLOR_PIXEL);
  }

  // 饱食：碗图标 + 进度条（图标 6×6，scale 2.5 = 15×15 px）
  const barH = height - 14;
  const barY = y + 7;
  const foodIconW = 6 * iconScale;
  const foodX = x + width - 130;
  drawPixelArt(ctx, FOOD_ICON, foodX, y + 8, iconScale, COLOR_PIXEL);
  drawBar(ctx, pet.stats.hunger / 100, foodX + foodIconW + 4, barY, 38, barH);

  // 能量：闪电图标 + 进度条（图标 5×7，scale 2.5 = 12.5×17.5 px）
  const boltIconW = 5 * iconScale;
  const boltX = x + width - 64;
  drawPixelArt(ctx, BOLT_ICON, boltX, y + 6, iconScale, COLOR_PIXEL);
  drawBar(ctx, pet.stats.energy / 100, boltX + boltIconW + 4, barY, 38, barH);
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
  ctx.font = '17px sans-serif';
  ctx.textBaseline = 'middle';
  ctx.fillText(`> ${text}`, x, y, maxWidth);
}

module.exports = { drawStatusBar, drawNarration, COLOR_PIXEL };
