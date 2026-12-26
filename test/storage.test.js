const test = require('node:test');
const assert = require('node:assert/strict');

global.window = global;

const DATA_KEY = 'daily-almanac:data:v1';
const SESSION_KEY = 'daily-almanac:session:v1';

function installStore(initial) {
  const store = new Map(Object.entries(initial || {}));
  global.localStorage = {
    getItem: (key) => (store.has(key) ? store.get(key) : null),
    setItem: (key, value) => store.set(key, String(value)),
    removeItem: (key) => store.delete(key)
  };
  delete require.cache[require.resolve('../js/storage.js')];
  require('../js/storage.js');
  return { Store: global.AlmanacStorage, store };
}

function validQuestion(index) {
  return {
    type: 'math',
    prompt: '1 + 1 = ?',
    options: [
      { label: '2', value: 2 },
      { label: '3', value: 3 },
      { label: '4', value: 4 },
      { label: '5', value: 5 }
    ],
    correctIndex: index % 4
  };
}

function validSession(index = 3) {
  return {
    date: '2026-12-25',
    questions: Array.from({ length: 20 }, (_, i) => validQuestion(i)),
    index,
    answers: Array.from({ length: index }, (_, i) => ({
      choiceIndex: i % 4,
      correct: i % 4 === 0,
      ms: 1000 + i
    }))
  };
}

test('storage returns defaults when nothing is saved', () => {
  const { Store } = installStore();
  const data = Store.loadData();
  assert.equal(data.version, 1);
  assert.equal(data.onboarded, false);
  assert.equal(data.settings.textSize, 'large');
  assert.equal(data.settings.sound, false);
  assert.equal(data.settings.stroopMode, 'pattern');
  assert.deepEqual(data.progress.days, {});
  assert.equal(data.progress.lastCompletedDate, null);
  assert.equal(data.progress.longestStreak, 0);
  assert.equal(data.almanacUnlocked, false);
});

test('storage preserves almanacUnlocked', () => {
  const { Store } = installStore({
    [DATA_KEY]: JSON.stringify({ almanacUnlocked: true, settings: {}, progress: {} })
  });
  const data = Store.loadData();
  assert.equal(data.almanacUnlocked, true);
});

test('storage saves and loads data, including settings and history', () => {
  const { Store, store } = installStore();
  const data = Store.loadData();
  data.onboarded = true;
  data.settings.textSize = 'xlarge';
  data.progress.days['2026-12-25'] = {
    date: '2026-12-25',
    total: 20,
    correct: 18,
    accuracy: 0.9,
    elapsedMs: 120000,
    byRound: []
  };
  data.progress.lastCompletedDate = '2026-12-25';
  data.progress.longestStreak = 2;
  assert.equal(Store.saveData(data), true);
  assert.ok(store.has(DATA_KEY));

  const loaded = Store.loadData();
  assert.equal(loaded.onboarded, true);
  assert.equal(loaded.settings.textSize, 'xlarge');
  assert.equal(loaded.progress.days['2026-12-25'].correct, 18);
  assert.equal(loaded.progress.lastCompletedDate, '2026-12-25');
  assert.equal(loaded.progress.longestStreak, 2);
});

test('storage normalizes invalid settings and survives corrupted JSON', () => {
  const { Store } = installStore({
    [DATA_KEY]: JSON.stringify({
      settings: { textSize: 'huge', sound: 'yes', reduceMotion: 1, stroopMode: 'rainbow' },
      progress: { days: null, lastCompletedDate: null, longestStreak: '4' }
    })
  });
  const data = Store.loadData();
  assert.equal(data.settings.textSize, 'large');
  assert.equal(data.settings.sound, true);
  assert.equal(data.settings.reduceMotion, true);
  assert.equal(data.settings.stroopMode, 'pattern');
  assert.deepEqual(data.progress.days, {});
  assert.equal(data.progress.longestStreak, 4);
});

test('storage falls back to defaults when saved JSON is corrupt', () => {
  const { Store } = installStore({ [DATA_KEY]: '{not json' });
  const data = Store.loadData();
  assert.equal(data.onboarded, false);
  assert.deepEqual(data.progress.days, {});
});

test('storage saves, loads, and clears sessions', () => {
  const { Store, store } = installStore();
  const session = validSession(5);
  assert.equal(Store.saveSession(session), true);
  const loaded = Store.loadSession();
  assert.ok(loaded);
  assert.equal(loaded.date, '2026-12-25');
  assert.equal(loaded.index, 5);
  assert.equal(loaded.answers.length, 5);

  Store.clearSession();
  assert.equal(Store.loadSession(), null);
  assert.equal(store.has(SESSION_KEY), false);
});

test('storage removes an invalid or corrupt session', () => {
  const { Store, store } = installStore({
    [SESSION_KEY]: JSON.stringify({ date: '2026-12-25', questions: [], index: 0, answers: [] })
  });
  assert.equal(Store.loadSession(), null);
  assert.equal(store.has(SESSION_KEY), false);

  const { Store: Store2, store: store2 } = installStore({
    [SESSION_KEY]: '{bad json'
  });
  assert.equal(Store2.loadSession(), null);
  assert.equal(store2.has(SESSION_KEY), false);
});

test('clearAll resets data and session', () => {
  const { Store, store } = installStore();
  const data = Store.loadData();
  data.onboarded = true;
  data.progress.days['2026-12-25'] = { date: '2026-12-25', total: 20, correct: 20 };
  Store.saveData(data);
  Store.saveSession(validSession(20));
  Store.clearAll();

  const fresh = Store.loadData();
  assert.equal(fresh.onboarded, false);
  assert.deepEqual(fresh.progress.days, {});
  assert.equal(Store.loadSession(), null);
  assert.equal(store.has(DATA_KEY), false);
  assert.equal(store.has(SESSION_KEY), false);
});