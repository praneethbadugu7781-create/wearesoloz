// Lightweight in-memory TTL cache for high-traffic public GET endpoints
const store = new Map();

function getCache(key) {
  const entry = store.get(key);
  if (!entry) return null;
  if (Date.now() > entry.expiresAt) {
    store.delete(key);
    return null;
  }
  return entry.data;
}

function setCache(key, data, ttlMs = 30000) {
  store.set(key, { data, expiresAt: Date.now() + ttlMs });
}

function clearCache() {
  store.clear();
}

module.exports = { getCache, setCache, clearCache };
