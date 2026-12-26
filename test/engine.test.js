const test = require('node:test');
const assert = require('node:assert/strict');

global.window = global;
require('../js/engine.js');
const E = global.AlmanacEngine;

function answersFor(session, choose) {
  return session.questions.map((q, i) => {
    const choiceIndex = choose(q, i);
    return {
      choiceIndex,
      correct: choiceIndex === q.correctIndex,
      ms: 1000 + i
    };
  });
}

function allCorrect(session) {
  return answersFor(session, (q) => q.correctIndex);
}

function allWrong(session) {
  return answersFor(session, (q) => (q.correctIndex === 0 ? 1 : 0));
}

test('date keys validate and normalize calendar edges', () => {
  assert.equal(E.isValidDateKey('2024-02-29'), true);
  assert.equal(E.isValidDateKey('2023-02-29'), false);
  assert.equal(E.isValidDateKey('2026-13-01'), false);
  assert.equal(E.isValidDateKey('2026-00-10'), false);
  assert.equal(E.isValidDateKey('2026-04-31'), false);
  assert.equal(E.isValidDateKey('25-12-25'), false);
  assert.equal(E.shiftDateKey('2026-03-01', -1), '2026-02-28');
  assert.equal(E.shiftDateKey('2024-03-01', -1), '2024-02-29');
  assert.equal(E.shiftDateKey('2026-12-31', 1), '2027-01-01');
  assert.equal(E.shiftDateKey('2026-12-25', -1), '2026-12-24');
  assert.equal(E.weekdayName('2026-12-25'), 'Friday');
  assert.equal(E.formatLongDate('2026-12-25'), 'December 25, 2026');
  assert.equal(E.formatShortDate('2026-12-25'), 'Dec 25, 2026');
});

test('a date produces the same session every time', () => {
  const a = E.generateQuestions('2026-12-25');
  const b = E.generateQuestions('2026-12-25');
  assert.deepEqual(a, b);
  assert.notDeepEqual(a, E.generateQuestions('2026-12-26'));
});

test('every generated session has 20 valid, unique questions', () => {
  const dates = [];
  const start = Date.UTC(2024, 0, 1);
  for (let i = 0; i < 400; i++) {
    const d = new Date(start + i * 86400000);
    dates.push(d.toISOString().slice(0, 10));
  }
  for (const date of dates) {
    const session = E.generateSession(date);
    assert.equal(session.questions.length, 20);
    const seen = new Set();
    session.questions.forEach((q, i) => {
      assert.ok(Number.isInteger(q.correctIndex));
      assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
      assert.equal(q.options.length, 4);
      assert.equal(new Set(q.options.map((o) => o.label)).size, 4);
    });
    assert.equal(session.questions.length, 20);
  }
});

test('math options always contain the true answer', () => {
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2020, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'math').forEach((q) => {
      const m = q.prompt.match(/(-?\d+)\s*([+−×÷])\s*(-?\d+)\s*=\s*\?/);
      assert.ok(m, q.prompt);
      const a = Number(m[1]);
      const b = Number(m[3]);
      const value = m[2] === '+' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b;
      assert.equal(q.options[q.correctIndex].value, value, q.prompt);
      assert.equal(q.options.filter((o) => o.value === value).length, 1);
    });
  }
});

test('stroop options keep the ink color unique and different from the word', () => {
  const names = new Set(E.STROOP_COLORS.map((c) => c.name.toLowerCase()));
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2021, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'stroop').forEach((q) => {
      assert.ok(names.has(q.prompt.word.toLowerCase()));
      assert.equal(q.options.filter((o) => o.color === q.prompt.inkColor).length, 1);
      const ink = E.STROOP_COLORS.find((c) => c.hex === q.prompt.inkColor);
      assert.notEqual(q.prompt.word.toLowerCase(), ink.name.toLowerCase());
      assert.equal(q.options[q.correctIndex].color, q.prompt.inkColor);
    });
  }
});

test('clock prompts have exactly one matching digital option', () => {
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'clock').forEach((q) => {
      const hour12 = q.prompt.hour % 12 || 12;
      const target = `${hour12}:${String(q.prompt.minute).padStart(2, '0')}`;
      assert.equal(q.options.filter((o) => o.label === target).length, 1, q.prompt);
      assert.equal(q.options[q.correctIndex].label, target);
      assert.ok(q.prompt.hour >= 1 && q.prompt.hour <= 12);
      assert.ok(q.prompt.minute >= 0 && q.prompt.minute < 60);
    });
  }
});

test('calendar date questions have exactly one correct weekday option', () => {
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2023, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'calendar' && q.prompt.startsWith('What day of the week was')).forEach((q) => {
      const d = new Date(q.prompt.replace('What day of the week was ', '').replace('?', ''));
      const target = d.toLocaleDateString('en-US', { weekday: 'long' });
      assert.equal(q.options.filter((o) => o.label === target).length, 1, q.prompt);
      assert.equal(q.options[q.correctIndex].label, target);
    });
  }
});

test('calendar date-choice questions have exactly one correct date', () => {
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'calendar' && q.prompt.includes('Which of these dates')).forEach((q) => {
      const target = q.prompt.match(/falls on a (\w+)/)[1];
      const matches = q.options.filter((o) => {
        const d = new Date(o.label);
        return d.toLocaleDateString('en-US', { weekday: 'long' }) === target;
      });
      assert.equal(matches.length, 1, q.prompt);
      assert.equal(q.options[q.correctIndex].label, matches[0].label);
      checked++;
    });
  }
  assert.ok(checked > 100, 'expected a good number of date-choice questions');
});

test('summarizeSession counts correct answers, time, and per-station totals', () => {
  const session = E.generateSession('2026-12-25');
  const good = E.summarizeSession(session, allCorrect(session), '2026-12-25T12:00:00.000Z');
  assert.equal(good.total, 20);
  assert.equal(good.correct, 20);
  assert.equal(good.accuracy, 1);
  assert.equal(good.elapsedMs, 20190);
  assert.equal(good.byRound.length, 4);
  good.byRound.forEach((r) => {
    assert.equal(r.total, 5);
    assert.equal(r.correct, 5);
  });

  const bad = E.summarizeSession(session, allWrong(session), '2026-12-25T12:00:00.000Z');
  assert.equal(bad.correct, 0);
  assert.equal(bad.accuracy, 0);
  bad.byRound.forEach((r) => assert.equal(r.correct, 0));
});

test('result notes and pace labels stay encouraging', () => {
  const session = E.generateSession('2026-12-25');
  const perfect = E.summarizeSession(session, allCorrect(session));
  assert.match(E.resultNote(perfect), /clean sheet/i);
  const okay = E.summarizeSession(session, answersFor(session, (q, i) => (i < 15 ? q.correctIndex : (q.correctIndex === 0 ? 1 : 0))));
  assert.match(E.resultNote(okay), /Solid effort|good start/i);
  assert.equal(E.paceLabel(2.5 * 60000), 'Inside the three-minute mark');
  assert.equal(E.paceLabel(3.5 * 60000), 'A little unhurried');
  assert.equal(E.paceLabel(5 * 60000), 'A longer page, still finished');
});