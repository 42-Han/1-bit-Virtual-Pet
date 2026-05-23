#!/usr/bin/env node
/**
 * 从 /tmp/batch/ 下的 sprite 模块中提取 bitmap，重新生成：
 *   - miniprogram/render/icons.js（ICONS body 部分）
 *   - miniprogram/render/ui.js（HEART_BITMAP / FOOD_ICON / BOLT_ICON）
 *
 * 用法：node tools/build-icons-from-batch.js
 */

const fs = require('fs');
const path = require('path');

const BATCH = '/tmp/batch';

const MENU_IDS = ['feed','pet','play','clean','sleep','medicine','explore','shop','encyclopedia','trophy','star','egg_icon'];
const MENU_LABELS = {
  feed: '喂食', pet: '摸摸', play: '玩耍', clean: '清洁', sleep: '休眠',
  medicine: '药品', explore: '探索', shop: '商店', encyclopedia: '图鉴',
  trophy: '成就', star: '今日 / 任务', egg_icon: '孵化'
};

const ITEM_IDS = ['warm_stone','leaf','crumb','alien_spore','shiny_pebble','metal_part','wet_moss','old_gear','rusted_key','signal_fragment','battery','antenna_bit','encoded_chip','static_crystal','dream_crystal','blurry_symbol','whisper_record','paradox_petal','unnamed_thing','unknown_tissue','mutation_serum','silent_eye'];
const ITEM_LABELS = {
  warm_stone: '温热的石头', leaf: '一片叶子', crumb: '面包屑', alien_spore: '异界孢子',
  shiny_pebble: '发光的小石子', metal_part: '金属零件', wet_moss: '潮湿的苔藓', old_gear: '旧齿轮',
  rusted_key: '锈蚀的钥匙', signal_fragment: '信号碎片', battery: '残存电池', antenna_bit: '天线断片',
  encoded_chip: '编码芯片', static_crystal: '静电结晶', dream_crystal: '梦境结晶',
  blurry_symbol: '模糊的符号', whisper_record: '低语录音', paradox_petal: '悖论花瓣',
  unnamed_thing: '不可名状物', unknown_tissue: '未知组织样本', mutation_serum: '变异试剂', silent_eye: '沉默之眼'
};

function loadBitmap(dir, id) {
  const mod = require(path.join(BATCH, dir, id));
  return mod.frames[0].bitmap;
}

function formatBitmapBody(bitmap, indent) {
  const ind = ' '.repeat(indent);
  return bitmap.map(row => `${ind}[${row.join(',')}]`).join(',\n');
}

function buildIconsFile() {
  const out = [];
  out.push('// 自动生成（tools/build-icons-from-batch.js）— 来源：tools/png-to-bitmap.js 转换的 PNG');
  out.push('// 菜单 icon 12×12，物品 icon 24×24，均为 1-bit 阈值二值化结果');
  out.push('const ICONS = {');

  out.push('  // ---------------- 菜单 icon（12×12） ----------------');
  for (const id of MENU_IDS) {
    const bm = loadBitmap('menu', id);
    out.push(`  // ${id}：${MENU_LABELS[id]}`);
    out.push(`  ${id}: [`);
    out.push(formatBitmapBody(bm, 4));
    out.push('  ],');
  }
  out.push('');
  out.push('  // ---------------- 物品 icon（24×24） ----------------');
  for (const id of ITEM_IDS) {
    const bm = loadBitmap('items', id);
    out.push(`  // ${id}：${ITEM_LABELS[id]}`);
    out.push(`  ${id}: [`);
    out.push(formatBitmapBody(bm, 4));
    out.push('  ],');
  }
  out.push('};');
  out.push('');
  out.push("const COLOR_PIXEL = '#2E3D2A';");
  out.push('');
  out.push('function drawIcon(ctx, iconId, x, y, scale, color = COLOR_PIXEL) {');
  out.push('  const bitmap = ICONS[iconId];');
  out.push('  if (!bitmap) return;');
  out.push('  ctx.fillStyle = color;');
  out.push('  for (let row = 0; row < bitmap.length; row++) {');
  out.push('    for (let col = 0; col < bitmap[row].length; col++) {');
  out.push('      if (bitmap[row][col] === 1) {');
  out.push('        ctx.fillRect(x + col * scale, y + row * scale, scale, scale);');
  out.push('      }');
  out.push('    }');
  out.push('  }');
  out.push('}');
  out.push('');
  out.push('function getIconSize(iconId) {');
  out.push('  const bitmap = ICONS[iconId];');
  out.push('  if (!bitmap) return { w: 12, h: 12 };');
  out.push('  return { w: bitmap[0].length, h: bitmap.length };');
  out.push('}');
  out.push('');
  out.push('// 圆角矩形辅助：分填充和描边两种');
  out.push('function roundRectPath(ctx, x, y, w, h, r) {');
  out.push('  const rr = Math.min(r, w / 2, h / 2);');
  out.push('  ctx.beginPath();');
  out.push('  ctx.moveTo(x + rr, y);');
  out.push('  ctx.lineTo(x + w - rr, y);');
  out.push('  ctx.quadraticCurveTo(x + w, y, x + w, y + rr);');
  out.push('  ctx.lineTo(x + w, y + h - rr);');
  out.push('  ctx.quadraticCurveTo(x + w, y + h, x + w - rr, y + h);');
  out.push('  ctx.lineTo(x + rr, y + h);');
  out.push('  ctx.quadraticCurveTo(x, y + h, x, y + h - rr);');
  out.push('  ctx.lineTo(x, y + rr);');
  out.push('  ctx.quadraticCurveTo(x, y, x + rr, y);');
  out.push('  ctx.closePath();');
  out.push('}');
  out.push('');
  out.push('function drawGridMenu(ctx, items, cursor, { x, y, width, height, cols = 3, iconScale = 3 }) {');
  out.push('  const cellW = width / cols;');
  out.push('  const rows = Math.ceil(items.length / cols);');
  out.push('  const cellH = Math.min(height / rows, cellW);');
  out.push('');
  out.push('  for (let i = 0; i < items.length; i++) {');
  out.push('    const r = Math.floor(i / cols);');
  out.push('    const c = i % cols;');
  out.push('    const cellX = x + c * cellW;');
  out.push('    const cellY = y + r * cellH;');
  out.push('    const cx = cellX + cellW / 2;');
  out.push('    const cy = cellY + cellH / 2;');
  out.push('');
  out.push('    const padX = 5;');
  out.push('    const padY = 3;');
  out.push('    const radius = 6;');
  out.push('');
  out.push('    if (i === cursor) {');
  out.push('      ctx.fillStyle = COLOR_PIXEL;');
  out.push('      roundRectPath(ctx, cellX + padX, cellY + padY, cellW - padX * 2, cellH - padY * 2, radius);');
  out.push('      ctx.fill();');
  out.push('    } else {');
  out.push('      ctx.strokeStyle = COLOR_PIXEL;');
  out.push('      ctx.lineWidth = 1.2;');
  out.push('      roundRectPath(ctx, cellX + padX, cellY + padY, cellW - padX * 2, cellH - padY * 2, radius);');
  out.push('      ctx.stroke();');
  out.push('    }');
  out.push('');
  out.push('    const iconId = items[i].icon || items[i].id;');
  out.push('    const sz = getIconSize(iconId);');
  out.push('    // 自动 clamp iconScale，避免 icon 超出格子被截');
  out.push('    const innerW = cellW - padX * 2 - 8;');
  out.push('    const innerH = cellH - padY * 2 - 8;');
  out.push('    const fitScale = Math.max(1, Math.min(Math.floor(innerW / sz.w), Math.floor(innerH / sz.h)));');
  out.push('    const effScale = Math.min(iconScale, fitScale);');
  out.push('    const iconW = sz.w * effScale;');
  out.push('    const iconH = sz.h * effScale;');
  out.push("    const iconColor = (i === cursor) ? '#88a08a' : COLOR_PIXEL;");
  out.push('    drawIcon(ctx, iconId, cx - iconW / 2, cy - iconH / 2, effScale, iconColor);');
  out.push('  }');
  out.push('}');
  out.push('');
  out.push('module.exports = { ICONS, drawIcon, getIconSize, drawGridMenu, COLOR_PIXEL, roundRectPath };');
  out.push('');
  return out.join('\n');
}

function buildUiSnippets() {
  const heart = loadBitmap('status', 'heart');
  const food = loadBitmap('status', 'food_status');
  const bolt = loadBitmap('status', 'bolt');
  return { heart, food, bolt };
}

const iconsContent = buildIconsFile();
fs.writeFileSync(path.join(__dirname, '..', 'miniprogram', 'render', 'icons.js'), iconsContent);
console.log('Wrote icons.js (' + iconsContent.length + ' bytes)');

const ui = buildUiSnippets();
console.log('UI snippets ready: heart ' + ui.heart.length + 'x' + ui.heart[0].length +
            ', food ' + ui.food.length + 'x' + ui.food[0].length +
            ', bolt ' + ui.bolt.length + 'x' + ui.bolt[0].length);
fs.writeFileSync('/tmp/batch/ui_snippets.json', JSON.stringify(ui, null, 2));
console.log('UI snippets json: /tmp/batch/ui_snippets.json');
