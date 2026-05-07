const COLOR_PIXEL = '#2E3D2A';

/**
 * 进化仪式过场。返回 true 表示正在进行（应抑制其他绘制）。
 * 阶段（progress 0..1）：
 *   0.00 ~ 0.25 → 白闪渐入
 *   0.25 ~ 0.85 → "它进化了！"大字 + 缩放闪烁
 *   0.85 ~ 1.00 → 渐隐
 */
function drawEvolutionCeremony(ctx, progress, w, h) {
  if (progress < 0.25) {
    const alpha = progress / 0.25;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(0, 0, w, h);
    return true;
  }
  if (progress < 0.85) {
    ctx.fillStyle = '#FFFFFF';
    ctx.fillRect(0, 0, w, h);
    const t = (progress - 0.25) / 0.6;
    const scale = 1 + Math.sin(t * Math.PI) * 0.4;
    const blink = Math.floor(t * 8) % 2 === 0;
    ctx.fillStyle = blink ? COLOR_PIXEL : '#666666';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.font = `bold ${Math.round(28 * scale)}px sans-serif`;
    ctx.fillText('它进化了！', w / 2, h / 2);
    ctx.textAlign = 'left';
    return true;
  }
  const t = (progress - 0.85) / 0.15;
  ctx.fillStyle = `rgba(255,255,255,${1 - t})`;
  ctx.fillRect(0, 0, w, h);
  return true;
}

/**
 * 升级闪光：白闪 + "Lv N ↑" 大字 0.8s
 */
function drawLevelUp(ctx, progress, w, h, newLevel) {
  if (progress < 0.15) {
    const alpha = (progress / 0.15) * 0.7;
    ctx.fillStyle = `rgba(255,255,255,${alpha})`;
    ctx.fillRect(0, 0, w, h);
    return;
  }
  const t = (progress - 0.15) / 0.85;
  const alpha = 1 - t;
  if (alpha <= 0) return;
  ctx.fillStyle = `rgba(255,255,255,${alpha * 0.4})`;
  ctx.fillRect(0, 0, w, h);
  const scale = 1 + Math.sin(t * Math.PI) * 0.3;
  ctx.fillStyle = `rgba(46, 61, 42, ${alpha})`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';
  ctx.font = `bold ${Math.round(32 * scale)}px sans-serif`;
  ctx.fillText(`Lv ${newLevel} ↑`, w / 2, h / 2 - 20);
  ctx.textAlign = 'left';
}

module.exports = { drawEvolutionCeremony, drawLevelUp };
