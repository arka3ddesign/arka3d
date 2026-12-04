const LEGACY_CACHE_PREFIX = 'arka_cms_cache_v1:';
const CACHE_PREFIX = 'arka_cms_cache_v2:';
const CACHE_DIRTY_EVENT = 'arka:cms-cache-dirty';
const CACHE_SIGNAL_KEY = 'arka_cms_cache_signal_v2';
const DEFAULT_TTL_MS = 5 * 60 * 1000; // 5 minutes

interface CacheEntry<T> {
  data: T;
  expiresAt: number;
}

const memoryCache = new Map<string, CacheEntry<unknown>>();
let cleanedLegacySession = false;

function cleanupLegacySessionCache(): void {
  if (cleanedLegacySession || typeof window === 'undefined') return;
  cleanedLegacySession = true;
  try {
    for (let i = window.sessionStorage.length - 1; i >= 0; i--) {
      const storageKey = window.sessionStorage.key(i);
      if (storageKey?.startsWith(LEGACY_CACHE_PREFIX)) {
        window.sessionStorage.removeItem(storageKey);
      }
    }
  } catch {
    // Ignore sessionStorage cleanup failures
  }
}

export function getCachedData<T>(key: string): T | null {
  cleanupLegacySessionCache();
  const now = Date.now();
  const mem = memoryCache.get(key) as CacheEntry<T> | undefined;
  if (mem) {
    if (mem.expiresAt > now) {
      return mem.data;
    }
    memoryCache.delete(key);
  }

  if (typeof window === 'undefined') return null;

  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${key}`);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CacheEntry<T>;
    if (parsed.expiresAt > now && Array.isArray(parsed.data) && parsed.data.length > 0) {
      memoryCache.set(key, parsed);
      return parsed.data;
    }
    window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
  } catch {
    // Ignore storage read/parse failures (e.g. private browsing)
  }

  return null;
}

export function setCachedData<T>(key: string, data: T, ttlMs = DEFAULT_TTL_MS): void {
  if (Array.isArray(data) && data.length === 0) {
    memoryCache.delete(key);
    if (typeof window !== 'undefined') {
      try {
        window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
      } catch {
        // Ignore storage errors
      }
    }
    return;
  }

  const entry: CacheEntry<T> = {
    data,
    expiresAt: Date.now() + ttlMs,
  };
  memoryCache.set(key, entry);

  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(`${CACHE_PREFIX}${key}`, JSON.stringify(entry));
  } catch {
    // Ignore storage quota errors
  }
}

export function clearCachedEntry(key: string): void {
  memoryCache.delete(key);
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
  } catch {
    // Ignore storage cleanup errors
  }
}

export function invalidateCachedData(key?: string): void {
  if (!key) {
    memoryCache.clear();
    if (typeof window !== 'undefined') {
      try {
        for (let i = window.localStorage.length - 1; i >= 0; i--) {
          const storageKey = window.localStorage.key(i);
          if (storageKey?.startsWith(CACHE_PREFIX)) {
            window.localStorage.removeItem(storageKey);
          }
        }
        window.localStorage.setItem(CACHE_SIGNAL_KEY, String(Date.now()));
      } catch {
        // Ignore storage cleanup errors
      }
      window.dispatchEvent(new CustomEvent(CACHE_DIRTY_EVENT, { detail: '*' }));
    }
    return;
  }

  memoryCache.delete(key);
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.removeItem(`${CACHE_PREFIX}${key}`);
      window.localStorage.setItem(CACHE_SIGNAL_KEY, `${key}:${Date.now()}`);
    } catch {
      // Ignore storage cleanup errors
    }
    window.dispatchEvent(new CustomEvent(CACHE_DIRTY_EVENT, { detail: key }));
  }
}

export function subscribeToCacheInvalidation(key: string, onInvalidate: () => void): () => void {
  if (typeof window === 'undefined') return () => {};

  const onLocalEvent = (event: Event) => {
    const detail = (event as CustomEvent<string>).detail;
    if (detail === '*' || detail === key) {
      memoryCache.delete(key);
      onInvalidate();
    }
  };

  const onStorageEvent = (event: StorageEvent) => {
    if (event.key === CACHE_SIGNAL_KEY || event.key === `${CACHE_PREFIX}${key}`) {
      memoryCache.delete(key);
      onInvalidate();
    }
  };

  window.addEventListener(CACHE_DIRTY_EVENT, onLocalEvent);
  window.addEventListener('storage', onStorageEvent);
  return () => {
    window.removeEventListener(CACHE_DIRTY_EVENT, onLocalEvent);
    window.removeEventListener('storage', onStorageEvent);
  };
}
