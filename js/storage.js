/*
 * Persistence for The Daily Almanac.
 * Uses localStorage when available, with an in-memory fallback so the
 * prototype remains playable in private/blocked-storage contexts.
 */
(function (global) {
  'use strict';

  const DATA_KEY = 'daily-almanac:data:v1';
  const SESSION_KEY = 'daily-almanac:session:v1';
  const VERSION = 1;

  const memory = {
    data: null,
    session: null,
    durable: false
  };

  let storage = null;
  try {
    storage = global.localStorage;
    const probe = '__almanac_probe__';
    storage.setItem(probe, '1');
    storage.removeItem(probe);
    memory.durable = true;
  } catch (err) {
    storage = null;
    memory.durable = false;
  }

  function defaultData() {
    return {
      version: VERSION,
      onboarded: false,
      settings: {
        textSize: 'large',
        sound: false,
        reduceMotion: false,
        stroopMode: 'pattern'
      },
      progress: {
        days: {},
        lastCompletedDate: null,
        longestStreak: 0
      },
      almanacUnlocked: false
    };
  }

  function normalizeData(raw) {
    const base = defaultData();
    if (!raw || typeof raw !== 'object') return base;
    const data = Object.assign(base, raw);
    data.settings = Object.assign(base.settings, raw.settings || {});
    if (data.settings.textSize !== 'large' && data.settings.textSize !== 'xlarge') {
      data.settings.textSize = 'large';
    }
    data.settings.sound = Boolean(data.settings.sound);
    data.settings.reduceMotion = Boolean(data.settings.reduceMotion);
    if (data.settings.stroopMode !== 'pattern' && data.settings.stroopMode !== 'color') {
      data.settings.stroopMode = 'pattern';
    }
    data.progress = Object.assign(base.progress, raw.progress || {});
    data.progress.days = raw.progress && raw.progress.days && typeof raw.progress.days === 'object'
      ? raw.progress.days
      : {};
    data.progress.lastCompletedDate = data.progress.lastCompletedDate || null;
    const longest = Number(data.progress.longestStreak);
    data.progress.longestStreak = Number.isFinite(longest) && longest > 0 ? Math.floor(longest) : 0;
    data.almanacUnlocked = Boolean(raw.almanacUnlocked);
    data.onboarded = Boolean(raw.onboarded);
    return data;
  }

  function loadData() {
    if (memory.data) return memory.data;
    if (!storage) {
      memory.data = defaultData();
      return memory.data;
    }
    try {
      const raw = storage.getItem(DATA_KEY);
      memory.data = normalizeData(raw ? JSON.parse(raw) : null);
    } catch (err) {
      memory.data = defaultData();
    }
    return memory.data;
  }

  function saveData(data) {
    memory.data = data;
    if (!storage) return false;
    try {
      storage.setItem(DATA_KEY, JSON.stringify(data));
      return true;
    } catch (err) {
      return false;
    }
  }

  function validQuestion(q) {
    return (
      q &&
      typeof q === 'object' &&
      Array.isArray(q.options) &&
      q.options.length === 4 &&
      Number.isInteger(q.correctIndex) &&
      q.correctIndex >= 0 &&
      q.correctIndex < 4 &&
      (q.prompt === null || typeof q.prompt === 'object' || typeof q.prompt === 'string')
    );
  }

  function loadSession() {
    if (memory.session) return memory.session;
    if (!storage) return null;
    try {
      const raw = storage.getItem(SESSION_KEY);
      if (!raw) return null;
      const s = JSON.parse(raw);
      if (!s || !s.date || !Array.isArray(s.questions) || s.questions.length !== 20) {
        storage.removeItem(SESSION_KEY);
        return null;
      }
      if (!s.questions.every(validQuestion)) {
        storage.removeItem(SESSION_KEY);
        return null;
      }
      if (!Array.isArray(s.answers)) s.answers = [];
      if (!Number.isInteger(s.index) || s.index < 0 || s.index > 20) s.index = 20;
      if (s.answers.length !== s.index) {
        // Resync to the last consistent point.
        s.index = Math.min(s.index, s.answers.length);
      }
      memory.session = s;
      return memory.session;
    } catch (err) {
      try { storage.removeItem(SESSION_KEY); } catch (e) {}
      return null;
    }
  }

  function saveSession(session) {
    memory.session = session;
    if (!storage) return false;
    try {
      storage.setItem(SESSION_KEY, JSON.stringify(session));
      return true;
    } catch (err) {
      return false;
    }
  }

  function clearSession() {
    memory.session = null;
    if (!storage) return;
    try { storage.removeItem(SESSION_KEY); } catch (err) {}
  }

  function clearAll() {
    memory.data = defaultData();
    memory.session = null;
    if (!storage) return;
    try {
      storage.removeItem(DATA_KEY);
      storage.removeItem(SESSION_KEY);
    } catch (err) {}
  }

  global.AlmanacStorage = {
    loadData: loadData,
    saveData: saveData,
    loadSession: loadSession,
    saveSession: saveSession,
    clearSession: clearSession,
    clearAll: clearAll,
    isDurable: function () { return Boolean(storage); }
  };
})(window);