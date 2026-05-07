#!/usr/bin/env node
/**
 * PNG → 1-bit bitmap 转换工具
 *
 * 用法：
 *   node tools/png-to-bitmap.js <input.png> [options]
 *
 * 选项：
 *   --mode <1bit|dithered>   默认 dithered。1bit 简单阈值二值化；dithered 用 Floyd-Steinberg
 *   --threshold <0-255>      1bit 模式的二值化阈值（默认 128）
 *   --name <id>              sprite 名称（影响输出文件名 + frame name）
 *   --duration <ms>          帧持续时长（默认 600）
 *   --output <path>          输出文件路径（默认打印到 stdout，写入时自动加 .js 后缀）
 *
 * 多帧支持：传多个 PNG 路径会合并为一个 sprite 的多帧动画。
 *   node tools/png-to-bitmap.js a.png b.png --name egg --duration 800 --output miniprogram/data/sprites/egg
 *
 * 依赖：npm install --save-dev pngjs
 *
 * 工作流：
 *   1. 用 Aseprite / Piskel 画 1-bit 像素图（黑底白前景，或反过来；本工具按亮度判定）
 *   2. 导出 PNG
 *   3. 跑此脚本生成 .js sprite 模块
 *   4. 在 miniprogram/data/sprites/ 下 require 即可
 */

const fs = require('fs');
const path = require('path');

function loadPNG() {
  try { return require('pngjs').PNG; }
  catch (e) {
    console.error('Missing dep: npm install --save-dev pngjs');
    process.exit(1);
  }
}

function parseArgs(argv) {
  const inputs = [];
  const opts = {
    mode: 'dithered',
    threshold: 128,
    name: 'sprite',
    duration: 600,
    output: null
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mode')          opts.mode = argv[++i];
    else if (a === '--threshold') opts.threshold = parseInt(argv[++i], 10);
    else if (a === '--name')      opts.name = argv[++i];
    else if (a === '--duration')  opts.duration = parseInt(argv[++i], 10);
    else if (a === '--output')    opts.output = argv[++i];
    else if (a.startsWith('--')) { console.error('Unknown option ' + a); process.exit(1); }
    else inputs.push(a);
  }
  return { inputs, opts };
}

function pixelLuminance(r, g, b) {
  // Rec. 709 luma
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

/**
 * Threshold 1-bit conversion.
 * 透明像素直接为 0；不透明按亮度阈值。
 * 返回 0/1 二维数组（黑色 / 前景 = 1）。
 */
function convertThreshold(png, threshold) {
  const { width, height, data } = png;
  const bitmap = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const idx = (width * y + x) * 4;
      const a = data[idx + 3];
      if (a < 128) { row.push(0); continue; }
      const lum = pixelLuminance(data[idx], data[idx + 1], data[idx + 2]);
      // 暗 = 1（前景），亮 = 0（透明 / 背景）
      row.push(lum < threshold ? 1 : 0);
    }
    bitmap.push(row);
  }
  return bitmap;
}

/**
 * Floyd-Steinberg dithering 1-bit conversion.
 * 把灰度图转成 0/1 dithering 图案，模拟灰阶。
 */
function convertDithered(png) {
  const { width, height, data } = png;
  // 先把图像复制到 0..255 灰度数组（透明 = 255 = 白）
  const gray = new Float32Array(width * height);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const idx = (width * y + x) * 4;
      const a = data[idx + 3];
      const lum = a < 128 ? 255 : pixelLuminance(data[idx], data[idx + 1], data[idx + 2]);
      gray[y * width + x] = lum;
    }
  }
  const bitmap = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const idx = y * width + x;
      const oldVal = gray[idx];
      const newVal = oldVal < 128 ? 0 : 255;
      const error = oldVal - newVal;
      // 1 = 前景（黑像素），0 = 透明
      row.push(newVal === 0 ? 1 : 0);

      // 扩散误差到周围像素
      if (x + 1 < width)              gray[idx + 1]         += error * 7 / 16;
      if (y + 1 < height && x > 0)    gray[idx + width - 1] += error * 3 / 16;
      if (y + 1 < height)              gray[idx + width]     += error * 5 / 16;
      if (y + 1 < height && x + 1 < width) gray[idx + width + 1] += error * 1 / 16;
    }
    bitmap.push(row);
  }
  return bitmap;
}

function readPNG(filePath) {
  const PNG = loadPNG();
  const buffer = fs.readFileSync(filePath);
  return PNG.sync.read(buffer);
}

function bitmapToSpriteJSON(width, height, frames) {
  const lines = [];
  lines.push('module.exports = {');
  lines.push(`  width: ${width},`);
  lines.push(`  height: ${height},`);
  lines.push('  frames: [');
  frames.forEach((f, fi) => {
    lines.push('    {');
    lines.push(`      name: ${JSON.stringify(f.name)},`);
    lines.push(`      duration: ${f.duration},`);
    lines.push('      bitmap: [');
    f.bitmap.forEach((row, ri) => {
      const tail = ri === f.bitmap.length - 1 ? '' : ',';
      lines.push(`        [${row.join(',')}]${tail}`);
    });
    lines.push('      ]');
    lines.push(`    }${fi === frames.length - 1 ? '' : ','}`);
  });
  lines.push('  ]');
  lines.push('};');
  lines.push('');
  return lines.join('\n');
}

function main() {
  const { inputs, opts } = parseArgs(process.argv.slice(2));
  if (inputs.length === 0) {
    console.error('Usage: node png-to-bitmap.js <input.png> [more.png...] [options]');
    console.error('Options: --mode 1bit|dithered  --threshold 128  --name id  --duration 600  --output path');
    process.exit(1);
  }

  const frames = [];
  let firstWidth = null, firstHeight = null;
  inputs.forEach((file, i) => {
    const png = readPNG(file);
    if (firstWidth === null) {
      firstWidth = png.width;
      firstHeight = png.height;
    } else if (png.width !== firstWidth || png.height !== firstHeight) {
      console.error(`Frame size mismatch: ${file} is ${png.width}x${png.height}, expected ${firstWidth}x${firstHeight}`);
      process.exit(1);
    }
    const bitmap = opts.mode === '1bit'
      ? convertThreshold(png, opts.threshold)
      : convertDithered(png);
    frames.push({
      name: `frame_${i + 1}`,
      duration: opts.duration,
      bitmap
    });
  });

  const out = bitmapToSpriteJSON(firstWidth, firstHeight, frames);

  if (opts.output) {
    const outputPath = opts.output.endsWith('.js') ? opts.output : opts.output + '.js';
    fs.writeFileSync(outputPath, out);
    console.error(`Wrote ${frames.length} frame(s) ${firstWidth}x${firstHeight} → ${outputPath}`);
  } else {
    process.stdout.write(out);
  }
}

main();
