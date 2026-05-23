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
 *   --resize <WxH>           先用 box-average 缩放到 WxH 像素（不指定则按原图尺寸）
 *   --bg-color <auto|RRGGBB> 抠背景色为透明（auto = 取四角平均色）。默认不抠
 *   --bg-tolerance <0-255>   抠背景时的颜色距离阈值（默认 25，越大抠得越狠）
 *   --auto-crop              自动检测主体 bbox（按非背景像素），扩展到目标 aspect 后裁剪
 *   --center-crop            按目标 aspect 中心裁剪（不做主体检测，保留构图）
 *   --crop-padding <N>       --auto-crop 时在主体 bbox 外加多少 % 的留白（默认 8）
 *   --crop-mode <nonbg|dark> --auto-crop 的 bbox 检测方式：
 *                              nonbg（默认）= 与四角背景色不同的像素
 *                              dark         = 亮度 < --crop-luma 的像素（适合白卡+深色主体）
 *   --crop-luma <0-255>      --crop-mode dark 的亮度阈值（默认 100）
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
    output: null,
    resize: null,
    bgColor: null,
    bgTolerance: 25,
    autoCrop: false,
    centerCrop: false,
    cropPadding: 8,
    cropMode: 'nonbg',
    cropLuma: 100
  };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--mode')          opts.mode = argv[++i];
    else if (a === '--threshold') opts.threshold = parseInt(argv[++i], 10);
    else if (a === '--name')      opts.name = argv[++i];
    else if (a === '--duration')  opts.duration = parseInt(argv[++i], 10);
    else if (a === '--output')    opts.output = argv[++i];
    else if (a === '--resize')    opts.resize = argv[++i];
    else if (a === '--bg-color')  opts.bgColor = argv[++i];
    else if (a === '--bg-tolerance') opts.bgTolerance = parseInt(argv[++i], 10);
    else if (a === '--auto-crop')    opts.autoCrop = true;
    else if (a === '--center-crop')  opts.centerCrop = true;
    else if (a === '--crop-padding') opts.cropPadding = parseInt(argv[++i], 10);
    else if (a === '--crop-mode')    opts.cropMode = argv[++i];
    else if (a === '--crop-luma')    opts.cropLuma = parseInt(argv[++i], 10);
    else if (a.startsWith('--')) { console.error('Unknown option ' + a); process.exit(1); }
    else inputs.push(a);
  }
  if (opts.resize) {
    const m = /^(\d+)x(\d+)$/.exec(opts.resize);
    if (!m) { console.error('Invalid --resize value, expected WxH e.g. 32x32'); process.exit(1); }
    opts.resize = { w: parseInt(m[1], 10), h: parseInt(m[2], 10) };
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

/**
 * Box-average 下采样到 targetW × targetH。等大或更大尺寸时按最近邻处理。
 * 输入 / 输出都是 RGBA buffer 形态 { width, height, data }。
 */
function resizeImage(img, targetW, targetH) {
  if (img.width === targetW && img.height === targetH) return img;
  const sw = img.width, sh = img.height, src = img.data;
  const out = Buffer.alloc(targetW * targetH * 4);
  for (let dy = 0; dy < targetH; dy++) {
    const y0 = Math.floor(dy * sh / targetH);
    const y1 = Math.max(y0 + 1, Math.floor((dy + 1) * sh / targetH));
    for (let dx = 0; dx < targetW; dx++) {
      const x0 = Math.floor(dx * sw / targetW);
      const x1 = Math.max(x0 + 1, Math.floor((dx + 1) * sw / targetW));
      let r = 0, g = 0, b = 0, a = 0, n = 0;
      for (let y = y0; y < y1; y++) {
        for (let x = x0; x < x1; x++) {
          const i = (y * sw + x) * 4;
          r += src[i]; g += src[i + 1]; b += src[i + 2]; a += src[i + 3];
          n++;
        }
      }
      const o = (dy * targetW + dx) * 4;
      out[o]     = Math.round(r / n);
      out[o + 1] = Math.round(g / n);
      out[o + 2] = Math.round(b / n);
      out[o + 3] = Math.round(a / n);
    }
  }
  return { width: targetW, height: targetH, data: out };
}

function parseHexColor(s) {
  const m = /^#?([0-9a-f]{6})$/i.exec(s);
  if (!m) return null;
  const n = parseInt(m[1], 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

/**
 * 从图像四角取色，平均得到背景色。
 */
function detectBgColorFromCorners(img) {
  const { width, height, data } = img;
  const corners = [
    [0, 0], [width - 1, 0], [0, height - 1], [width - 1, height - 1]
  ];
  let r = 0, g = 0, b = 0;
  for (const [x, y] of corners) {
    const i = (y * width + x) * 4;
    r += data[i]; g += data[i + 1]; b += data[i + 2];
  }
  return [Math.round(r / 4), Math.round(g / 4), Math.round(b / 4)];
}

/**
 * 把与背景色距离 ≤ tolerance 的像素 alpha 置 0（变透明）。
 * 距离用 RGB 欧氏距离。
 */
/**
 * 找出与背景色"不同"的像素的最小包围盒。
 * 用于自动定位主体。
 */
function findContentBbox(img, bgRGB, tolerance) {
  const { width, height, data } = img;
  const [br, bg, bb] = bgRGB;
  const tol2 = tolerance * tolerance;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      const dr = data[o] - br, dg = data[o + 1] - bg, db = data[o + 2] - bb;
      if (dr * dr + dg * dg + db * db > tol2) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x0, y0, x1, y1 };
}

/**
 * 按亮度找最小包围盒：所有 luminance < threshold 的像素的 bbox。
 * 用于「白卡片 + 深色主体」类素材。
 */
function findDarkBbox(img, lumaThreshold) {
  const { width, height, data } = img;
  let x0 = width, y0 = height, x1 = -1, y1 = -1;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const o = (y * width + x) * 4;
      const lum = pixelLuminance(data[o], data[o + 1], data[o + 2]);
      if (lum < lumaThreshold) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x0, y0, x1, y1 };
}

function cropImage(img, x0, y0, w, h) {
  const out = Buffer.alloc(w * h * 4);
  for (let y = 0; y < h; y++) {
    const sStart = ((y0 + y) * img.width + x0) * 4;
    const dStart = (y * w) * 4;
    img.data.copy(out, dStart, sStart, sStart + w * 4);
  }
  return { width: w, height: h, data: out };
}

/**
 * 把 bbox 扩展到指定 aspect，加 padding，限制在原图边界内。
 * 返回 { x0, y0, w, h }。
 */
function expandBboxToAspect(bbox, srcW, srcH, targetW, targetH, paddingPct) {
  const aspect = targetW / targetH;
  let { x0, y0, x1, y1 } = bbox;
  let w = x1 - x0 + 1;
  let h = y1 - y0 + 1;
  // 加 padding
  const pad = Math.max(w, h) * paddingPct / 100;
  x0 -= pad; y0 -= pad;
  x1 += pad; y1 += pad;
  w = x1 - x0 + 1;
  h = y1 - y0 + 1;
  // 扩到目标 aspect
  const curAspect = w / h;
  if (curAspect < aspect) {
    const need = h * aspect - w;
    x0 -= need / 2; x1 += need / 2;
    w = x1 - x0 + 1;
  } else if (curAspect > aspect) {
    const need = w / aspect - h;
    y0 -= need / 2; y1 += need / 2;
    h = y1 - y0 + 1;
  }
  // clamp 到原图
  x0 = Math.max(0, Math.round(x0));
  y0 = Math.max(0, Math.round(y0));
  x1 = Math.min(srcW - 1, Math.round(x1));
  y1 = Math.min(srcH - 1, Math.round(y1));
  return { x0, y0, w: x1 - x0 + 1, h: y1 - y0 + 1 };
}

function chromaKey(img, bgRGB, tolerance) {
  const { width, height, data } = img;
  const [br, bg, bb] = bgRGB;
  const tol2 = tolerance * tolerance;
  for (let i = 0; i < width * height; i++) {
    const o = i * 4;
    const dr = data[o] - br, dg = data[o + 1] - bg, db = data[o + 2] - bb;
    if (dr * dr + dg * dg + db * db <= tol2) data[o + 3] = 0;
  }
  return img;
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
    let img = readPNG(file);

    // 裁剪（在 resize 之前做，保证主体细节）
    if (opts.autoCrop || opts.centerCrop) {
      if (!opts.resize) {
        console.error('--auto-crop / --center-crop 需要同时指定 --resize WxH 才能确定目标 aspect');
        process.exit(1);
      }
      if (opts.autoCrop) {
        let bbox;
        if (opts.cropMode === 'dark') {
          bbox = findDarkBbox(img, opts.cropLuma);
          if (!bbox) { console.error(`No dark subject found in ${file} (try larger --crop-luma)`); process.exit(1); }
        } else {
          const bgRGB = detectBgColorFromCorners(img);
          bbox = findContentBbox(img, bgRGB, opts.bgTolerance);
          if (!bbox) { console.error(`No subject found in ${file} (try larger --bg-tolerance)`); process.exit(1); }
        }
        const c = expandBboxToAspect(bbox, img.width, img.height, opts.resize.w, opts.resize.h, opts.cropPadding);
        img = cropImage(img, c.x0, c.y0, c.w, c.h);
        console.error(`auto-cropped[${opts.cropMode}] ${file}: bbox(${bbox.x0},${bbox.y0})-(${bbox.x1},${bbox.y1}) → ${c.w}x${c.h}`);
      } else {
        // center-crop
        const aspect = opts.resize.w / opts.resize.h;
        let cw, ch;
        if (img.width / img.height > aspect) {
          ch = img.height; cw = Math.round(ch * aspect);
        } else {
          cw = img.width; ch = Math.round(cw / aspect);
        }
        const cx = Math.floor((img.width - cw) / 2);
        const cy = Math.floor((img.height - ch) / 2);
        img = cropImage(img, cx, cy, cw, ch);
        console.error(`center-cropped ${file} → ${cw}x${ch}`);
      }
    }

    if (opts.resize) img = resizeImage(img, opts.resize.w, opts.resize.h);
    if (opts.bgColor) {
      const bgRGB = opts.bgColor === 'auto'
        ? detectBgColorFromCorners(img)
        : parseHexColor(opts.bgColor);
      if (!bgRGB) { console.error('Invalid --bg-color: ' + opts.bgColor); process.exit(1); }
      img = chromaKey(img, bgRGB, opts.bgTolerance);
      if (opts.bgColor === 'auto') {
        console.error(`auto-detected bg color rgb(${bgRGB.join(',')}) for ${file}`);
      }
    }
    if (firstWidth === null) {
      firstWidth = img.width;
      firstHeight = img.height;
    } else if (img.width !== firstWidth || img.height !== firstHeight) {
      console.error(`Frame size mismatch: ${file} is ${img.width}x${img.height}, expected ${firstWidth}x${firstHeight}`);
      process.exit(1);
    }
    const bitmap = opts.mode === '1bit'
      ? convertThreshold(img, opts.threshold)
      : convertDithered(img);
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
