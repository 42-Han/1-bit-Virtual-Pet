#!/usr/bin/env node
// 用法：node tools/png-to-bitmap.js input.png > output.json
// 把任意 PNG 转为 1-bit 0/1 数组（按亮度阈值二值化）。
// 依赖：npm i pngjs --save-dev（按需）

const fs = require('fs');

function main() {
  const inputPath = process.argv[2];
  if (!inputPath) {
    console.error('Usage: node png-to-bitmap.js <input.png>');
    process.exit(1);
  }
  let PNG;
  try {
    PNG = require('pngjs').PNG;
  } catch (e) {
    console.error('Missing dep: npm install --save-dev pngjs');
    process.exit(1);
  }
  const buffer = fs.readFileSync(inputPath);
  const png = PNG.sync.read(buffer);
  const { width, height, data } = png;
  const threshold = 128;
  const bitmap = [];
  for (let y = 0; y < height; y++) {
    const row = [];
    for (let x = 0; x < width; x++) {
      const idx = (width * y + x) * 4;
      const r = data[idx], g = data[idx + 1], b = data[idx + 2], a = data[idx + 3];
      // 透明 = 0；不透明则按亮度阈值
      if (a < 128) { row.push(0); continue; }
      const brightness = (r + g + b) / 3;
      row.push(brightness < threshold ? 1 : 0);
    }
    bitmap.push(row);
  }
  console.log(JSON.stringify({
    width,
    height,
    frames: [{ name: 'idle_1', duration: 800, bitmap }]
  }, null, 2));
}

main();
