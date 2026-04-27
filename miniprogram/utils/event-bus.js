const listeners = new Map();

function on(event, callback) {
  if (!listeners.has(event)) listeners.set(event, new Set());
  listeners.get(event).add(callback);
}

function off(event, callback) {
  if (!listeners.has(event)) return;
  listeners.get(event).delete(callback);
}

function emit(event, payload) {
  if (!listeners.has(event)) return;
  for (const cb of listeners.get(event)) {
    try {
      cb(payload);
    } catch (e) {
      console.error(`[event-bus] listener for "${event}" threw:`, e);
    }
  }
}

function _reset() {
  listeners.clear();
}

module.exports = { on, off, emit, _reset };
