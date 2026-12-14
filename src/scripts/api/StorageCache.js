export class StorageCache {
  constructor(namespace = 'forkcraft:api:', ttlMs = 60000) {
    this.namespace = namespace;
    this.ttlMs = ttlMs;
    this.fallbackBox = {};
  }

  buildKey(rawKey) {
    return `${this.namespace}${rawKey}`;
  }

  read(rawKey) {
    const fullKey = this.buildKey(rawKey);
    try {
      const serialized = window.localStorage.getItem(fullKey) || this.fallbackBox[fullKey];
      if (!serialized) {
        return null;
      }
      const parsed = JSON.parse(serialized);
      if (Date.now() - parsed.savedAt > this.ttlMs) {
        this.remove(rawKey);
        return null;
      }
      return parsed.payload;
    } catch {
      return null;
    }
  }

  write(rawKey, payload) {
    const fullKey = this.buildKey(rawKey);
    const record = JSON.stringify({
      savedAt: Date.now(),
      payload,
    });
    try {
      window.localStorage.setItem(fullKey, record);
    } catch {
      this.fallbackBox[fullKey] = record;
    }
  }

  remove(rawKey) {
    const fullKey = this.buildKey(rawKey);
    delete this.fallbackBox[fullKey];
    try {
      window.localStorage.removeItem(fullKey);
    } catch {
      // Ignore storage access errors in restricted modes
    }
  }

  purgeAll() {
    this.fallbackBox = {};
    try {
      const keysToDelete = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith(this.namespace)) {
          keysToDelete.push(key);
        }
      }
      keysToDelete.forEach((key) => window.localStorage.removeItem(key));
    } catch {
      // Ignore storage cleanup errors
    }
  }
}
