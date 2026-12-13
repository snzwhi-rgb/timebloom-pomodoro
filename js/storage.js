/**
 * 蒔光番茄 — 資料存取層 (Repository Pattern)
 * 目前採用 LocalStorageAdapter 本機儲存，並預留統一的非同步介面，
 * 未來可直接替換或串接 CloudSyncAdapter（如 Supabase / Firebase）。
 */
(function (global) {
  'use strict';

  const STORAGE_KEY = 'timebloom_pomodoro_v1';

  const DEFAULT_SETTINGS = {
    focusMinutes: 25,
    shortBreakMinutes: 5,
    longBreakMinutes: 15,
    longBreakInterval: 4,
    autoStartBreak: false,
    autoStartFocus: false,
    chimeId: 'warm-bell',
    chimeVolume: 0.7,
    ambientId: 'none',
    ambientVolume: 0.35,
    notificationsEnabled: false,
    theme: 'light'
  };

  function createDefaultState() {
    return {
      version: 1,
      settings: { ...DEFAULT_SETTINGS },
      tasks: [],
      activeTaskId: null,
      sessions: [],
      garden: [],
      discoveredPlants: {},
      cycleCount: 0
    };
  }

  function sanitizeState(raw) {
    const base = createDefaultState();
    if (!raw || typeof raw !== 'object') return base;

    const s = raw.settings && typeof raw.settings === 'object' ? raw.settings : {};
    base.settings = {
      focusMinutes: clampInt(s.focusMinutes, 1, 120, DEFAULT_SETTINGS.focusMinutes),
      shortBreakMinutes: clampInt(s.shortBreakMinutes, 1, 30, DEFAULT_SETTINGS.shortBreakMinutes),
      longBreakMinutes: clampInt(s.longBreakMinutes, 1, 60, DEFAULT_SETTINGS.longBreakMinutes),
      longBreakInterval: clampInt(s.longBreakInterval, 2, 8, DEFAULT_SETTINGS.longBreakInterval),
      autoStartBreak: Boolean(s.autoStartBreak),
      autoStartFocus: Boolean(s.autoStartFocus),
      chimeId: typeof s.chimeId === 'string' ? s.chimeId : DEFAULT_SETTINGS.chimeId,
      chimeVolume: clampFloat(s.chimeVolume, 0, 1, DEFAULT_SETTINGS.chimeVolume),
      ambientId: typeof s.ambientId === 'string' ? s.ambientId : DEFAULT_SETTINGS.ambientId,
      ambientVolume: clampFloat(s.ambientVolume, 0, 1, DEFAULT_SETTINGS.ambientVolume),
      notificationsEnabled: Boolean(s.notificationsEnabled),
      theme: s.theme === 'dark' ? 'dark' : 'light'
    };

    base.tasks = Array.isArray(raw.tasks) ? raw.tasks : [];
    base.activeTaskId = typeof raw.activeTaskId === 'string' ? raw.activeTaskId : null;
    base.sessions = Array.isArray(raw.sessions) ? raw.sessions : [];
    base.garden = Array.isArray(raw.garden) ? raw.garden : [];
    base.discoveredPlants =
      raw.discoveredPlants && typeof raw.discoveredPlants === 'object'
        ? raw.discoveredPlants
        : {};
    base.cycleCount = clampInt(raw.cycleCount, 0, 9999, 0);

    return base;
  }

  function clampInt(val, min, max, fallback) {
    const n = parseInt(val, 10);
    if (Number.isNaN(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  function clampFloat(val, min, max, fallback) {
    const n = parseFloat(val);
    if (Number.isNaN(n)) return fallback;
    return Math.min(max, Math.max(min, n));
  }

  /**
   * 本機儲存適配器（實作 StorageAdapter 介面）
   */
  class LocalStorageAdapter {
    constructor(key) {
      this.key = key;
    }

    async load() {
      try {
        const raw = global.localStorage.getItem(this.key);
        if (!raw) return createDefaultState();
        return sanitizeState(JSON.parse(raw));
      } catch (err) {
        console.warn('[Storage] 無法讀取本機資料，將使用預設狀態：', err);
        return createDefaultState();
      }
    }

    async save(state) {
      try {
        global.localStorage.setItem(this.key, JSON.stringify(state));
        return true;
      } catch (err) {
        console.error('[Storage] 儲存失敗：', err);
        return false;
      }
    }

    async clear() {
      try {
        global.localStorage.removeItem(this.key);
      } catch (err) {
        console.warn('[Storage] 清除失敗：', err);
      }
      return createDefaultState();
    }
  }

  /**
   * 統一資料倉儲介面（未來可透過 setAdapter 抽換為雲端同步）
   */
  class StorageRepository {
    constructor(adapter) {
      this.adapter = adapter;
    }

    setAdapter(nextAdapter) {
      this.adapter = nextAdapter;
    }

    async loadState() {
      return this.adapter.load();
    }

    async saveState(state) {
      return this.adapter.save(state);
    }

    async resetState() {
      return this.adapter.clear();
    }

    exportJSON(state) {
      const payload = {
        app: 'TimeBloomPomodoro',
        exportedAt: new Date().toISOString(),
        data: state
      };
      return JSON.stringify(payload, null, 2);
    }

    parseImportJSON(text) {
      const parsed = JSON.parse(text);
      const candidate = parsed && parsed.data ? parsed.data : parsed;
      if (!candidate || typeof candidate !== 'object') {
        throw new Error('備份檔案格式不正確');
      }
      return sanitizeState(candidate);
    }
  }

  function getLocalDateKey(dateObj) {
    const d = dateObj || new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  global.TimeBloom = global.TimeBloom || {};
  global.TimeBloom.Storage = {
    DEFAULT_SETTINGS,
    createDefaultState,
    LocalStorageAdapter,
    StorageRepository,
    repository: new StorageRepository(new LocalStorageAdapter(STORAGE_KEY)),
    getLocalDateKey
  };
})(window);
