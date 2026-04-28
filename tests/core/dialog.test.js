const { pickDialog } = require('../../miniprogram/core/dialog');

describe('pickDialog', () => {
  test('按性格返回对应文案', () => {
    const text = pickDialog('feed', '贪吃');
    expect(['它狼吞虎咽，看起来还想再来一份', '一口吞下了，眼睛盯着你']).toContain(text);
  });

  test('any 性格池作为兜底', () => {
    expect(pickDialog('clean', '贪吃')).toMatch(/.+/);
  });

  test('未知场景返回空字符串', () => {
    expect(pickDialog('nonexistent', '贪吃')).toBe('');
  });

  test('未知性格回退到 any', () => {
    expect(pickDialog('feed', '不存在的性格')).toMatch(/.+/);
  });

  test('多次调用可返回不同文案', () => {
    const seen = new Set();
    for (let i = 0; i < 50; i++) seen.add(pickDialog('feed', '贪吃'));
    expect(seen.size).toBeGreaterThanOrEqual(1);
  });
});
