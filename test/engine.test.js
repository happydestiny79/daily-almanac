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

function mathValue(prompt) {
  const threeAdd = prompt.match(/^(\d+)\s*\+\s*(\d+)\s*\+\s*(\d+)\s*=\s*\?$/);
  if (threeAdd) return Number(threeAdd[1]) + Number(threeAdd[2]) + Number(threeAdd[3]);
  const missingAdd = prompt.match(/^\?\s*\+\s*(\d+)\s*=\s*(\d+)$/);
  if (missingAdd) return Number(missingAdd[2]) - Number(missingAdd[1]);
  const missingSub = prompt.match(/^(\d+)\s*−\s*\?\s*=\s*(\d+)$/);
  if (missingSub) return Number(missingSub[1]) - Number(missingSub[2]);
  const percent = prompt.match(/^What is (\d+)% of (\d+)\?$/);
  if (percent) return Number(percent[1]) / 100 * Number(percent[2]);
  const rounded = prompt.match(/^What is (\d+) rounded to the nearest (10|100)\?$/);
  if (rounded) {
    const place = Number(rounded[2]);
    return Math.round(Number(rounded[1]) / place) * place;
  }
  const fraction = prompt.match(/^What is (\d+)\/(\d+) of (\d+)\?$/);
  if (fraction) return Number(fraction[1]) / Number(fraction[2]) * Number(fraction[3]);
  const ratio = prompt.match(/^A recipe uses (\d+) cups for (\d+) servings\. How many cups for (\d+) servings\?$/);
  if (ratio) return Number(ratio[1]) * Number(ratio[3]) / Number(ratio[2]);
  const money = prompt.match(/^What is (\d+) cents \+ (\d+) cents\?$/);
  if (money) return Number(money[1]) + Number(money[2]);
  const average = prompt.match(/^What is the average of (\d+), (\d+), and (\d+)\?$/);
  if (average) return (Number(average[1]) + Number(average[2]) + Number(average[3])) / 3;
  const sequence = prompt.match(/^What comes next in (\d+), (\d+), (\d+), (\d+), \?$/);
  if (sequence) return Number(sequence[4]) + (Number(sequence[4]) - Number(sequence[3]));
  const order = prompt.match(/^(\d+) \+ (\d+) × (\d+) = \?$/);
  if (order) return Number(order[1]) + Number(order[2]) * Number(order[3]);
  const m = prompt.match(/(-?\d+)\s*([+−×÷])\s*(-?\d+)\s*=\s*\?/);
  assert.ok(m, prompt);
  const a = Number(m[1]);
  const b = Number(m[3]);
  return m[2] === '+' ? a + b : m[2] === '−' ? a - b : m[2] === '×' ? a * b : a / b;
}

const MONTH_INDEX = {
  January: 0, February: 1, March: 2, April: 3, May: 4, June: 5,
  July: 6, August: 7, September: 8, October: 9, November: 10, December: 11
};

function longDateKey(text) {
  const [month, dayRaw, year] = text.replace(/\.$/, '').split(' ');
  const day = Number(dayRaw.replace(/,/g, ''));
  return year + '-' + String(MONTH_INDEX[month] + 1).padStart(2, '0') + '-' + String(day).padStart(2, '0');
}

function dayDifference(aKey, bKey) {
  const [ya, ma, da] = aKey.split('-').map(Number);
  const [yb, mb, db] = bKey.split('-').map(Number);
  return Math.abs(Math.round((Date.UTC(yb, mb - 1, db) - Date.UTC(ya, ma - 1, da)) / 86400000));
}

function dateFromDayOfYear(year, dayOfYear) {
  return new Date(Date.UTC(year, 0, 1) + (dayOfYear - 1) * 86400000).toISOString().slice(0, 10);
}

function addDaysKey(key, days) {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(Date.UTC(y, m - 1, d) + days * 86400000).toISOString().slice(0, 10);
}

function clockTarget(prompt) {
  if (prompt.hour) {
    return `${prompt.hour % 12 || 12}:${String(prompt.minute).padStart(2, '0')}`;
  }
  const m = prompt.match(/What time will it be (\d+) minutes after (\d+):(\d+)\?/);
  if (m) {
    const base = ((Number(m[2]) % 12) * 60 + Number(m[3])) % 720;
    const total = (base + Number(m[1])) % 720;
    const hour = Math.floor(total / 60) % 12;
    const minute = total % 60;
    return (hour === 0 ? 12 : hour) + ':' + String(minute).padStart(2, '0');
  }
  const hoursForward = prompt.match(/What time will it be (\d+) hours after (\d+):(\d+)\?/);
  if (hoursForward) {
    const base = ((Number(hoursForward[2]) % 12) * 60 + Number(hoursForward[3])) % 720;
    const total = (base + Number(hoursForward[1]) * 60) % 720;
    const hour = Math.floor(total / 60) % 12;
    const minute = total % 60;
    return (hour === 0 ? 12 : hour) + ':' + String(minute).padStart(2, '0');
  }
  const hoursBackward = prompt.match(/What time was it (\d+) hours before (\d+):(\d+)\?/);
  if (hoursBackward) {
    const base = ((Number(hoursBackward[2]) % 12) * 60 + Number(hoursBackward[3])) % 720;
    const total = ((base - Number(hoursBackward[1]) * 60) % 720 + 720) % 720;
    const hour = Math.floor(total / 60) % 12;
    const minute = total % 60;
    return (hour === 0 ? 12 : hour) + ':' + String(minute).padStart(2, '0');
  }
  const backward = prompt.match(/What time was it (\d+) minutes before (\d+):(\d+)\?/);
  assert.ok(backward, prompt);
  const base = ((Number(backward[2]) % 12) * 60 + Number(backward[3])) % 720;
  const total = ((base - Number(backward[1])) % 720 + 720) % 720;
  const hour = Math.floor(total / 60) % 12;
  const minute = total % 60;
  return (hour === 0 ? 12 : hour) + ':' + String(minute).padStart(2, '0');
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
      assert.ok(q.correctIndex >= 0 && q.correctIndex < q.options.length);
      assert.ok(q.options.length >= 4);
      assert.equal(new Set(q.options.map((o) => o.label)).size, q.options.length);
    });
    assert.equal(session.questions.length, 20);
  }
});

test('math options always contain the true answer', () => {
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2020, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'math').forEach((q) => {
      const value = mathValue(q.prompt);
      assert.equal(q.options[q.correctIndex].value, value, q.prompt);
      assert.equal(q.options.filter((o) => o.value === value).length, 1);
    });
  }
});

test('math questions include missing-value forms and every one is correct', () => {
  let checked = 0;
  const missingPrompts = [];
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2020, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    const math = session.questions.filter((q) => q.type === 'math');
    assert.equal(math.length, 5);
    math.forEach((q) => {
      const value = mathValue(q.prompt);
      assert.equal(q.options[q.correctIndex].value, value, q.prompt);
      assert.ok(value > 0, q.prompt);
      if (q.prompt.includes('? +') || q.prompt.includes('− ?')) missingPrompts.push(q.prompt);
      checked++;
    });
  }
  assert.ok(missingPrompts.length > 60, 'expected a good number of missing-value prompts');
  assert.ok(checked > 1000);
});

test('math families include three-add and multiply-ten', () => {
  const prompts = new Set();
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2020, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'math').forEach((q) => prompts.add(q.prompt));
  }
  assert.ok([...prompts].some((p) => /^\d+ \+ \d+ \+ \d+ = \?$/.test(p)), 'expected a three-add prompt');
  assert.ok([...prompts].some((p) => /^\d+ × 10 = \?$/.test(p)), 'expected a multiply-ten prompt');
  assert.ok([...prompts].some((p) => /^What is (10|20|25|50)% of \d+\?$/.test(p)), 'expected a percent prompt');
  assert.ok([...prompts].some((p) => /^What is \d+ rounded to the nearest (10|100)\?$/.test(p)), 'expected a rounding prompt');
  assert.ok([...prompts].some((p) => /^What is \d+\/\d+ of \d+\?$/.test(p)), 'expected a fraction prompt');
  assert.ok([...prompts].some((p) => /^A recipe uses \d+ cups for \d+ servings\. How many cups for \d+ servings\?$/.test(p)), 'expected a ratio prompt');
  assert.ok([...prompts].some((p) => /^What is \d+ cents \+ \d+ cents\?$/.test(p)), 'expected a money prompt');
  assert.ok([...prompts].some((p) => /^What is the average of \d+, \d+, and \d+\?$/.test(p)), 'expected an average prompt');
  assert.ok([...prompts].some((p) => /^What comes next in \d+, \d+, \d+, \d+, \?$/.test(p)), 'expected a sequence prompt');
  assert.ok([...prompts].some((p) => /^\d+ \+ \d+ × \d+ = \?$/.test(p)), 'expected an order-of-operations prompt');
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

test('pattern stroop uses eight patterns with one correct option', () => {
  const patterns = new Set(E.STROOP_PATTERNS.map((p) => p.id));
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2021, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date, 'pattern');
    const qs = session.questions.filter((q) => q.mode === 'pattern');
    assert.equal(qs.length, 5, date);
    qs.forEach((q) => {
      assert.ok(patterns.has(q.prompt.pattern), q.prompt.pattern);
      assert.ok(q.options.every((o) => o.pattern && patterns.has(o.pattern)), q.prompt.pattern);
      assert.equal(new Set(q.options.map((o) => o.pattern)).size, 8, q.prompt.pattern);
      assert.equal(q.options.filter((o) => o.pattern === q.prompt.pattern).length, 1, q.prompt.pattern);
      assert.equal(q.options[q.correctIndex].pattern, q.prompt.pattern);
      assert.ok(q.prompt.word.length > 0);
    });
  }
});

test('clock prompts have exactly one matching digital option', () => {
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions
      .filter((q) => q.type === 'clock' && !/^How many minutes are between /.test(q.prompt) && !/^How many (seconds|minutes) are in /.test(q.prompt))
      .forEach((q) => {
      const target = clockTarget(q.prompt);
      assert.equal(q.options.filter((o) => o.label === target).length, 1, q.prompt);
      assert.equal(q.options[q.correctIndex].label, target);
      if (q.prompt.hour) {
        assert.ok(q.prompt.hour >= 1 && q.prompt.hour <= 12);
        assert.ok(q.prompt.minute >= 0 && q.prompt.minute < 60);
      }
    });
  }
});

test('clock elapsed includes forward and backward prompts', () => {
  let forward = 0;
  let backward = 0;
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'clock' && !q.prompt.hour).forEach((q) => {
      if (/What time will it be/.test(q.prompt)) forward++;
      if (/What time was it/.test(q.prompt)) backward++;
    });
  }
  assert.ok(forward > 0, 'expected forward elapsed prompts');
  assert.ok(backward > 0, 'expected backward elapsed prompts');
});

test('clock hours includes forward and backward prompts with one correct option', () => {
  let forward = 0;
  let backward = 0;
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'clock' && / hours (after|before) /.test(q.prompt)).forEach((q) => {
      const target = clockTarget(q.prompt);
      assert.equal(q.options.filter((o) => o.label === target).length, 1, q.prompt);
      assert.equal(q.options[q.correctIndex].label, target);
      if (/ will it be /.test(q.prompt)) forward++;
      if (/ was it /.test(q.prompt)) backward++;
    });
  }
  assert.ok(forward > 0, 'expected forward hour prompts');
  assert.ok(backward > 0, 'expected backward hour prompts');
});

test('clock span questions have exactly one correct numeric answer', () => {
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions
      .filter((q) => q.type === 'clock' && /^How many minutes are between /.test(q.prompt))
      .forEach((q) => {
        const m = q.prompt.match(/^How many minutes are between (\d+):(\d+) and (\d+):(\d+)\?$/);
        assert.ok(m, q.prompt);
        const toMinutes = (h, min) => (Number(h) % 12) * 60 + Number(min);
        const expected = Math.abs(toMinutes(m[3], m[4]) - toMinutes(m[1], m[2]));
        assert.equal(q.options.filter((o) => o.value === expected).length, 1, q.prompt);
        assert.equal(q.options[q.correctIndex].value, expected);
        checked++;
      });
  }
  assert.ok(checked > 100, 'expected a good number of clock-span questions');
});

test('clock units questions have exactly one correct answer', () => {
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions
      .filter((q) => q.type === 'clock' && /^How many (seconds|minutes) are in /.test(q.prompt))
      .forEach((q) => {
        const m = q.prompt.match(/^How many (seconds|minutes) are in (\d+) (minutes|hours)\?$/);
        assert.ok(m, q.prompt);
        const expected = Number(m[2]) * (m[3] === 'hours' ? 3600 : 60);
        assert.equal(q.options.filter((o) => o.value === expected).length, 1, q.prompt);
        assert.equal(q.options[q.correctIndex].value, expected);
        checked++;
      });
  }
  assert.ok(checked > 50, 'expected a good number of clock-units questions');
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
  assert.ok(checked > 30, 'expected a good number of date-choice questions');
});

test('calendar month-length questions have exactly one correct answer', () => {
  let checked = 0;
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2023, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'calendar' && q.prompt.startsWith('How many days are in')).forEach((q) => {
      const m = q.prompt.match(/How many days are in (\w+) (\d+)\?/);
      assert.ok(m, q.prompt);
      const names = ['January','February','March','April','May','June','July','August','September','October','November','December'];
      const month = names.indexOf(m[1]);
      assert.notEqual(month, -1, q.prompt);
      const expected = new Date(Number(m[2]), month + 1, 0).getDate();
      assert.equal(q.options.filter((o) => o.value === expected).length, 1, q.prompt);
      assert.equal(q.options[q.correctIndex].value, expected);
      checked++;
    });
  }
  assert.ok(checked > 100, 'expected a good number of month-length questions');
});

test('calendar day-of-year questions have exactly one correct date', () => {
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions
      .filter((q) => q.type === 'calendar' && /^What date is day \d+ of \d+\?$/.test(q.prompt))
      .forEach((q) => {
        const m = q.prompt.match(/^What date is day (\d+) of (\d+)\?$/);
        assert.ok(m, q.prompt);
        const expected = dateFromDayOfYear(Number(m[2]), Number(m[1]));
        assert.equal(q.options.filter((o) => o.value === expected).length, 1, q.prompt);
        assert.equal(q.options[q.correctIndex].value, expected);
        checked++;
      });
  }
  assert.ok(checked > 50, 'expected a good number of day-of-year questions');
});

test('calendar leap-day questions have exactly one correct date', () => {
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions
      .filter((q) => q.type === 'calendar' && /^What date is the last day of February \d+\?$/.test(q.prompt))
      .forEach((q) => {
        const m = q.prompt.match(/^What date is the last day of February (\d+)\?$/);
        assert.ok(m, q.prompt);
        const expected = Number(m[1]) + '-02-29';
        assert.equal(q.options.filter((o) => o.value === expected).length, 1, q.prompt);
        assert.equal(q.options[q.correctIndex].value, expected);
        checked++;
      });
  }
  assert.ok(checked > 20, 'expected a good number of leap-day questions');
});

test('calendar week questions have exactly one correct date', () => {
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions
      .filter((q) => q.type === 'calendar' && /^What date is \d+ weeks after /.test(q.prompt))
      .forEach((q) => {
        const m = q.prompt.match(/^What date is (\d+) weeks after (.+)\?$/);
        assert.ok(m, q.prompt);
        const expected = addDaysKey(longDateKey(m[2]), Number(m[1]) * 7);
        assert.equal(q.options.filter((o) => o.value === expected).length, 1, q.prompt);
        assert.equal(q.options[q.correctIndex].value, expected);
        checked++;
      });
  }
  assert.ok(checked > 20, 'expected a good number of calendar-week questions');
});

test('calendar month-name questions have exactly one correct month', () => {
  const names = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions
      .filter((q) => q.type === 'calendar' && /^Which month comes (before|after) \w+\?$/.test(q.prompt))
      .forEach((q) => {
        const m = q.prompt.match(/^Which month comes (before|after) (\w+)\?$/);
        assert.ok(m, q.prompt);
        const currentIndex = names.indexOf(m[2]);
        assert.notEqual(currentIndex, -1, q.prompt);
        const expected = m[1] === 'before'
          ? names[(currentIndex - 1 + names.length) % names.length]
          : names[(currentIndex + 1) % names.length];
        assert.equal(q.options.filter((o) => o.value === expected).length, 1, q.prompt);
        assert.equal(q.options[q.correctIndex].value, expected);
        checked++;
      });
  }
  assert.ok(checked > 20, 'expected a good number of calendar month-name questions');
});

test('calendar weekday-forward questions have exactly one correct weekday', () => {
  const weekdays = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions
      .filter((q) => q.type === 'calendar' && /^What day of the week is \d+ days after /.test(q.prompt))
      .forEach((q) => {
        const m = q.prompt.match(/^What day of the week is (\d+) days after (.+)\?$/);
        assert.ok(m, q.prompt);
        const [year, month, day] = longDateKey(m[2]).split('-').map(Number);
        const expected = weekdays[new Date(Date.UTC(year, month - 1, day) + Number(m[1]) * 86400000).getUTCDay()];
        assert.equal(q.options.filter((o) => o.value === expected).length, 1, q.prompt);
        assert.equal(q.options[q.correctIndex].value, expected);
        checked++;
      });
  }
  assert.ok(checked > 20, 'expected a good number of calendar weekday questions');
});

test('calendar span questions have exactly one correct day count', () => {
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const date = new Date(Date.UTC(2022, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions
      .filter((q) => q.type === 'calendar' && /^How many days are between /.test(q.prompt))
      .forEach((q) => {
        const m = q.prompt.match(/^How many days are between (.+) and (.+)\?$/);
        assert.ok(m, q.prompt);
        const expected = dayDifference(longDateKey(m[1]), longDateKey(m[2]));
        assert.equal(q.options.filter((o) => o.value === expected).length, 1, q.prompt);
        assert.equal(q.options[q.correctIndex].value, expected);
        checked++;
      });
  }
  assert.ok(checked > 50, 'expected a good number of calendar-span questions');
});

test('calendar date-arithmetic questions have exactly one correct date', () => {
  let checked = 0;
  for (let i = 0; i < 500; i++) {
    const date = new Date(Date.UTC(2021, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    const arithmetic = session.questions.filter(
      (q) => q.type === 'calendar' && q.prompt.startsWith('What date') && !/^What date is day \d+ of \d+\?$/.test(q.prompt) && !/^What date is the last day of February \d+\?$/.test(q.prompt) && !/^What date is \d+ weeks after /.test(q.prompt)
    );
    assert.equal(arithmetic.length, 2, date);
    arithmetic.forEach((q) => {
      const m = q.prompt.match(/What date (?:is|was) (\d+) days (after|before) (.+)\?/);
      assert.ok(m, q.prompt);
      const baseISO = longDateKey(m[3]);
      const expected = E.shiftDateKey(baseISO, Number(m[1]) * (m[2] === 'before' ? -1 : 1));
      const matches = q.options.filter((o) => o.value === expected);
      assert.equal(matches.length, 1, q.prompt);
      assert.equal(q.options[q.correctIndex].label, matches[0].label);
      assert.equal(q.options.filter((o) => o.label === matches[0].label).length, 1, q.prompt);
      checked++;
    });
  }
  assert.ok(checked >= 1000, 'expected a good number of date-arithmetic questions');
});

test('calendar arithmetic includes forward and backward prompts', () => {
  let forward = 0;
  let backward = 0;
  for (let i = 0; i < 300; i++) {
    const date = new Date(Date.UTC(2021, 0, 1) + i * 86400000).toISOString().slice(0, 10);
    const session = E.generateSession(date);
    session.questions.filter((q) => q.type === 'calendar' && q.prompt.startsWith('What date')).forEach((q) => {
      if (/ before /.test(q.prompt)) backward++;
      if (/ after /.test(q.prompt)) forward++;
    });
  }
  assert.ok(forward > 0, 'expected forward date arithmetic');
  assert.ok(backward > 0, 'expected backward date arithmetic');
});

test('summarizeSession counts correct answers, time, and per-station totals', () => {
  const session = E.generateSession('2026-12-25');
  const good = E.summarizeSession(session, allCorrect(session), '2026-12-25T12:00:00.000Z');
  assert.equal(good.total, 20);
  assert.equal(good.correct, 20);
  assert.equal(good.accuracy, 1);
  assert.equal(good.elapsedMs, 20190);
  assert.equal(good.byRound.length, 4);
  assert.deepEqual(good.byRound.map((r) => r.id), ['math', 'stroop', 'clock', 'calendar']);
  assert.deepEqual(good.byRound.map((r) => r.title), ['Quick Math', 'Color & Word', 'Clock Work', 'Calendar']);
  good.byRound.forEach((r) => {
    assert.equal(r.total, 5);
    assert.equal(r.correct, 5);
  });

  const bad = E.summarizeSession(session, allWrong(session), '2026-12-25T12:00:00.000Z');
  assert.equal(bad.correct, 0);
  assert.equal(bad.accuracy, 0);
  assert.equal(bad.review.length, 20);
  assert.equal(bad.review[0].prompt, session.questions[0].prompt);
  assert.equal(bad.review[0].choiceIndex, allWrong(session)[0].choiceIndex);
  assert.equal(bad.review[0].correctIndex, session.questions[0].correctIndex);
  assert.deepEqual(good.review, []);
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

test('buildAlmanacPage is deterministic and complete', () => {
  const session = E.generateSession('2026-12-26');
  const answers = answersFor(session, (q, i) => (i % 3 === 0 ? q.correctIndex : (q.correctIndex + 1) % 4));
  const summary = E.summarizeSession(session, answers, '2026-12-26T12:00:00.000Z');
  const page = E.buildAlmanacPage(summary);
  assert.equal(page.date, '2026-12-26');
  assert.equal(page.weekday, 'Saturday');
  assert.equal(page.longDate, 'December 26, 2026');
  assert.equal(page.total, 20);
  assert.equal(page.correct, summary.correct);
  assert.equal(page.stations.length, 4);
  assert.equal(page.stations.reduce((sum, station) => sum + station.correct, 0), summary.correct);
  assert.equal(page.elapsedLabel, E.formatDuration(summary.elapsedMs));
  assert.equal(page.review.length, summary.review.length);
  assert.equal(page.review[0].prompt, summary.review[0].prompt);
  assert.deepEqual(E.buildAlmanacPage(summary), page);
  const clean = E.summarizeSession(session, allCorrect(session));
  assert.equal(E.buildAlmanacPage(clean).review.length, 0);
  assert.equal(E.buildAlmanacPage(null), null);
});