export function installLocalStorageStub() {
  const store = new Map();
  let failWrites = false;
  const stub = {
    getItem(key) {
      return store.has(key) ? store.get(key) : null;
    },
    setItem(key, val) {
      if (failWrites) {
        const err = new Error('QuotaExceededError');
        err.name = 'QuotaExceededError';
        throw err;
      }
      store.set(String(key), String(val));
    },
    removeItem(key) {
      store.delete(String(key));
    },
    clear() {
      store.clear();
    },
    _setFailWrites(flag) {
      failWrites = Boolean(flag);
    },
    _store: store,
  };
  globalThis.localStorage = stub;
  return stub;
}
