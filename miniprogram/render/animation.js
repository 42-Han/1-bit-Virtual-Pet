/**
 * 给定 sprite（含 frames 数组）和已播放时间 t（毫秒），返回当前帧。
 * 循环播放：t 超过总时长后从头开始。
 */
function frameAt(sprite, t) {
  const frames = sprite.frames;
  if (frames.length === 1) return frames[0];
  let total = 0;
  for (const f of frames) total += f.duration;
  let local = ((t % total) + total) % total;
  for (const f of frames) {
    if (local < f.duration) return f;
    local -= f.duration;
  }
  return frames[0];
}

module.exports = { frameAt };
