const bus = require('../../miniprogram/utils/event-bus');

describe('event-bus', () => {
  beforeEach(() => {
    bus._reset();
  });

  test('on 注册的回调能被 emit 触发', () => {
    const cb = jest.fn();
    bus.on('button:a', cb);
    bus.emit('button:a', { foo: 1 });
    expect(cb).toHaveBeenCalledWith({ foo: 1 });
  });

  test('多个监听器都能收到', () => {
    const a = jest.fn(), b = jest.fn();
    bus.on('button:b', a);
    bus.on('button:b', b);
    bus.emit('button:b');
    expect(a).toHaveBeenCalled();
    expect(b).toHaveBeenCalled();
  });

  test('off 取消单个监听器', () => {
    const cb = jest.fn();
    bus.on('button:c', cb);
    bus.off('button:c', cb);
    bus.emit('button:c');
    expect(cb).not.toHaveBeenCalled();
  });

  test('emit 不存在的事件不抛错', () => {
    expect(() => bus.emit('nonexistent')).not.toThrow();
  });

  test('某个监听器抛错不影响其他监听器', () => {
    const a = jest.fn(() => { throw new Error('boom'); });
    const b = jest.fn();
    bus.on('button:d', a);
    bus.on('button:d', b);
    expect(() => bus.emit('button:d')).not.toThrow();
    expect(b).toHaveBeenCalled();
  });
});
