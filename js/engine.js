/*
 * The Daily Almanac — puzzle engine and date helpers.
 * Pure functions, no DOM access. Deterministic for a given date so a
 * half-finished session can be resumed exactly.
 */
(function (global) {
  'use strict';

  const DAYS = [
    'Sunday',
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday'
  ];

  const MONTHS = [
    'January',
    'February',
    'March',
    'April',
    'May',
    'June',
    'July',
    'August',
    'September',
    'October',
    'November',
    'December'
  ];

  const MONTH_SHORT = [
    'Jan',
    'Feb',
    'Mar',
    'Apr',
    'May',
    'Jun',
    'Jul',
    'Aug',
    'Sep',
    'Oct',
    'Nov',
    'Dec'
  ];

  const ROUNDS = [
    {
      id: 'math',
      number: 1,
      title: 'Quick Math',
      short: 'Math',
      instruction: 'Add, subtract, multiply, or divide. Pick the answer that fits.'
    },
    {
      id: 'stroop',
      number: 2,
      title: 'Color & Word',
      short: 'Stroop',
      instruction: 'Ignore the word. Tap the ink color it is written in.'
    },
    {
      id: 'clock',
      number: 3,
      title: 'Clock Work',
      short: 'Clock',
      instruction: 'Read the analog clock. Choose the matching digital time.'
    },
    {
      id: 'calendar',
      number: 4,
      title: 'Calendar',
      short: 'Calendar',
      instruction: 'Work out the day of the week, or find the date that falls on it.'
    }
  ];

  const STROOP_COLORS = [
    { id: 'red', name: 'Red', hex: '#c24b4b' },
    { id: 'blue', name: 'Blue', hex: '#356b9a' },
    { id: 'green', name: 'Green', hex: '#3f7a4a' },
    { id: 'orange', name: 'Orange', hex: '#c06a2e' }
  ];

  const STROOP_PATTERNS = [
    { id: 'stripes', name: 'Stripes' },
    { id: 'dots', name: 'Dots' },
    { id: 'crosshatch', name: 'Crosshatch' },
    { id: 'checker', name: 'Checker' },
    { id: 'wave', name: 'Wave' },
    { id: 'zigzag', name: 'Zigzag' },
    { id: 'plaid', name: 'Plaid' },
    { id: 'spiral', name: 'Spiral' }
  ];

  const pad2 = (n) => String(n).padStart(2, '0');

  function toDateKey(date) {
    return (
      date.getFullYear() +
      '-' +
      pad2(date.getMonth() + 1) +
      '-' +
      pad2(date.getDate())
    );
  }

  function todayKey() {
    return toDateKey(new Date());
  }

  function fromDateKey(key) {
    const parts = String(key).split('-').map(Number);
    return Date.UTC(parts[0], parts[1] - 1, parts[2]);
  }

  function keyFromUTC(ms) {
    const d = new Date(ms);
    return (
      d.getUTCFullYear() +
      '-' +
      pad2(d.getUTCMonth() + 1) +
      '-' +
      pad2(d.getUTCDate())
    );
  }

  function isValidDateKey(key) {
    if (typeof key !== 'string') return false;
    const parts = key.split('-');
    if (parts.length !== 3) return false;
    const y = Number(parts[0]);
    const m = Number(parts[1]);
    const d = Number(parts[2]);
    if (![y, m, d].every(Number.isInteger)) return false;
    if (m < 1 || m > 12 || d < 1) return false;
    const ms = Date.UTC(y, m - 1, d);
    const dt = new Date(ms);
    return (
      dt.getUTCFullYear() === y &&
      dt.getUTCMonth() === m - 1 &&
      dt.getUTCDate() === d
    );
  }

  function shiftDateKey(key, days) {
    return keyFromUTC(fromDateKey(key) + days * 86400000);
  }

  function utcDate(key) {
    return new Date(fromDateKey(key));
  }

  function weekdayIndex(key) {
    return utcDate(key).getUTCDay();
  }

  function weekdayName(key) {
    return DAYS[weekdayIndex(key)];
  }

  function daysInMonth(year, monthIndex) {
    return new Date(Date.UTC(year, monthIndex + 1, 0)).getUTCDate();
  }

  function formatLongDate(key) {
    const d = utcDate(key);
    return MONTHS[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
  }

  function formatShortDate(key) {
    const d = utcDate(key);
    return MONTH_SHORT[d.getUTCMonth()] + ' ' + d.getUTCDate() + ', ' + d.getUTCFullYear();
  }

  function formatLongToday(date) {
    const options = { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' };
    return date.toLocaleDateString(undefined, options);
  }

  function formatShortToday(date) {
    return date.toLocaleDateString(undefined, {
      weekday: 'short',
      month: 'short',
      day: 'numeric'
    });
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function mulberry32(seed) {
    let a = seed >>> 0;
    return function random() {
      a = (a + 0x6d2b79f5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function randInt(rng, min, max) {
    return min + Math.floor(rng() * (max - min + 1));
  }

  function pick(rng, list) {
    return list[Math.floor(rng() * list.length)];
  }

  function shuffle(rng, list) {
    const arr = list.slice();
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const tmp = arr[i];
      arr[i] = arr[j];
      arr[j] = tmp;
    }
    return arr;
  }

  function uniqueNumericOptions(rng, answer) {
    const candidates = [
      answer + 1,
      answer - 1,
      answer + 2,
      answer - 2,
      answer + 5,
      answer - 5,
      answer + 10,
      answer - 10,
      answer * 2,
      Math.floor(answer / 2)
    ];
    const distractors = new Set();
    for (const c of candidates) {
      if (Number.isInteger(c) && c > 0 && c !== answer) distractors.add(c);
      if (distractors.size === 6) break;
    }
    let pool = shuffle(rng, Array.from(distractors));
    while (pool.length < 3) {
      const extra = answer + (pool.length % 2 === 0 ? 3 : -3);
      if (extra > 0 && extra !== answer) pool.push(extra);
    }
    const values = shuffle(rng, [answer].concat(pool.slice(0, 3)));
    return values.map((value) => ({ label: String(value), value: value }));
  }

  const MATH_KINDS = ['addition', 'subtraction', 'multiplication', 'division', 'missing', 'three-add', 'multiply-ten', 'percent', 'rounding', 'ratio', 'money', 'average', 'sequence', 'order', 'fraction'];

  function makeMathQuestion(rng, slot, rotation) {
    const kind = MATH_KINDS[(slot + rotation) % MATH_KINDS.length];
    let a;
    let b;
    let answer;
    let symbol;
    let prompt;

    if (kind === 'missing') {
      if (rng() < 0.5) {
        b = randInt(rng, 12, 99);
        a = randInt(rng, 12, 99);
        answer = a;
        prompt = '? + ' + b + ' = ' + (a + b);
      } else {
        a = randInt(rng, 50, 99);
        const difference = randInt(rng, 10, Math.min(40, a - 10));
        answer = a - difference;
        prompt = a + ' − ? = ' + difference;
      }
    } else if (kind === 'addition') {
      a = randInt(rng, 12, 99);
      b = randInt(rng, 12, 99);
      answer = a + b;
      symbol = '+';
      prompt = a + ' ' + symbol + ' ' + b + ' = ?';
    } else if (kind === 'subtraction') {
      a = randInt(rng, 50, 99);
      b = randInt(rng, 10, a - 10);
      answer = a - b;
      symbol = '−';
      prompt = a + ' ' + symbol + ' ' + b + ' = ?';
    } else if (kind === 'multiplication') {
      a = randInt(rng, 2, 12);
      b = randInt(rng, 2, 12);
      answer = a * b;
      symbol = '×';
      prompt = a + ' ' + symbol + ' ' + b + ' = ?';
    } else if (kind === 'three-add') {
      a = randInt(rng, 12, 99);
      b = randInt(rng, 12, 99);
      const c = randInt(rng, 12, 99);
      answer = a + b + c;
      symbol = '+';
      prompt = a + ' + ' + b + ' + ' + c + ' = ?';
    } else if (kind === 'multiply-ten') {
      a = randInt(rng, 2, 12);
      answer = a * 10;
      symbol = '×';
      prompt = a + ' ' + symbol + ' 10 = ?';
    } else if (kind === 'percent') {
      const percent = pick(rng, [10, 20, 25, 50]);
      const factor = 100 / percent;
      const base = randInt(rng, 2, 60) * factor;
      answer = base * percent / 100;
      prompt = 'What is ' + percent + '% of ' + base + '?';
    } else if (kind === 'rounding') {
      const place = pick(rng, [10, 100]);
      a = place === 100 ? randInt(rng, 150, 999) : randInt(rng, 12, 99);
      if (a % place === 0) a += 1;
      answer = Math.round(a / place) * place;
      prompt = 'What is ' + a + ' rounded to the nearest ' + place + '?';
    } else if (kind === 'average') {
      let x, y, z, ok = false;
      for (let i = 0; i < 1000; i++) {
        x = randInt(rng, 1, 20);
        y = randInt(rng, 1, 20);
        answer = randInt(rng, 1, 20);
        if (answer === x || answer === y) continue;
        z = 3 * answer - x - y;
        if (z >= 1 && z <= 20 && z !== x && z !== y) {
          ok = true;
          break;
        }
      }
      if (!ok) {
        x = 1;
        y = 2;
        answer = 3;
        z = 6;
      }
      prompt = 'What is the average of ' + x + ', ' + y + ', and ' + z + '?';
    } else if (kind === 'money') {
      const a = randInt(rng, 100, 999);
      const b = randInt(rng, 100, 999);
      answer = a + b;
      prompt = 'What is ' + a + ' cents + ' + b + ' cents?';
    } else if (kind === 'ratio') {
      const cups = randInt(rng, 1, 4);
      const servingsPerBatch = randInt(rng, 2, 8);
      const batches = randInt(rng, 2, 6);
      const targetServings = servingsPerBatch * batches;
      answer = cups * batches;
      prompt = 'A recipe uses ' + cups + ' cups for ' + servingsPerBatch + ' servings. How many cups for ' + targetServings + ' servings?';
    } else if (kind === 'sequence') {
      const start = randInt(rng, 1, 20);
      const step = randInt(rng, 1, 8);
      const terms = [0, 1, 2, 3].map((i) => start + i * step);
      answer = start + 4 * step;
      prompt = 'What comes next in ' + terms.join(', ') + ', ?';
    } else if (kind === 'order') {
      const a = randInt(rng, 2, 9);
      const b = randInt(rng, 2, 9);
      const c = randInt(rng, 2, 9);
      answer = a + b * c;
      prompt = a + ' + ' + b + ' × ' + c + ' = ?';
    } else if (kind === 'fraction') {
      const fraction = pick(rng, [{ n: 1, d: 2 }, { n: 1, d: 4 }, { n: 3, d: 4 }]);
      const base = randInt(rng, 2, 30) * fraction.d;
      answer = (base * fraction.n) / fraction.d;
      prompt = 'What is ' + fraction.n + '/' + fraction.d + ' of ' + base + '?';
    } else {
      b = randInt(rng, 2, 12);
      const quotient = randInt(rng, 2, 12);
      a = b * quotient;
      answer = quotient;
      symbol = '÷';
      prompt = a + ' ' + symbol + ' ' + b + ' = ?';
    }

    const options = uniqueNumericOptions(rng, answer);
    return {
      type: 'math',
      prompt: prompt,
      options: options,
      correctIndex: options.findIndex((o) => o.value === answer)
    };
  }

  function makeStroopQuestion(rng, mode) {
    if (mode === 'pattern') {
      const pattern = pick(rng, STROOP_PATTERNS);
      const word = pick(rng, STROOP_COLORS);
      const options = shuffle(rng, STROOP_PATTERNS.map((p) => ({
        label: p.name,
        value: p.id,
        pattern: p.id
      })));
      return {
        type: 'stroop',
        mode: 'pattern',
        prompt: {
          kind: 'stroop',
          word: word.name.toUpperCase(),
          pattern: pattern.id,
          patternName: pattern.name
        },
        options: options,
        correctIndex: options.findIndex((o) => o.value === pattern.id)
      };
    }

    const ink = pick(rng, STROOP_COLORS);
    const word = pick(rng, STROOP_COLORS.filter((c) => c.id !== ink.id));
    const options = shuffle(rng, STROOP_COLORS.map((c) => ({
      label: c.name,
      value: c.id,
      color: c.hex
    })));
    return {
      type: 'stroop',
      mode: 'color',
      prompt: {
        kind: 'stroop',
        word: word.name.toUpperCase(),
        inkColor: ink.hex
      },
      options: options,
      correctIndex: options.findIndex((o) => o.value === ink.id)
    };
  }

  function format12(hour, minute) {
    return hour + ':' + pad2(minute);
  }

  function format12FromMinutes(total) {
    const normalized = ((total % 720) + 720) % 720;
    const hour12 = Math.floor(normalized / 60) % 12;
    const minute = normalized % 60;
    return (hour12 === 0 ? 12 : hour12) + ':' + pad2(minute);
  }

  function makeClockElapsedQuestion(rng, backward) {
    const hour = randInt(rng, 1, 12);
    const minute = pick(rng, [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
    const base = ((hour % 12) * 60 + minute) % 720;
    const minutes = randInt(rng, 10, 55);
    const targetBase = (backward ? base - minutes : base + minutes) % 720;
    const correct = format12FromMinutes(targetBase);
    const labels = new Set([correct]);
    const offsets = [-30, -20, -15, -10, -5, 5, 10, 15, 20, 30, 45, 60];
    for (const off of offsets) {
      labels.add(format12FromMinutes(targetBase + off));
      if (labels.size === 4) break;
    }
    while (labels.size < 4) {
      labels.add(format12FromMinutes(targetBase + randInt(rng, -45, 45)));
    }
    const options = shuffle(rng, Array.from(labels)).map((label) => ({
      label: label,
      value: label
    }));
    const prompt = backward
      ? 'What time was it ' + minutes + ' minutes before ' + format12(hour, minute) + '?'
      : 'What time will it be ' + minutes + ' minutes after ' + format12(hour, minute) + '?';
    return {
      type: 'clock',
      prompt: prompt,
      options: options,
      correctIndex: options.findIndex((o) => o.label === correct)
    };
  }

  function makeClockHoursQuestion(rng, backward) {
    const hour = randInt(rng, 1, 12);
    const minute = pick(rng, [0, 15, 30, 45]);
    const base = ((hour % 12) * 60 + minute) % 720;
    const hours = randInt(rng, 1, 6);
    const targetBase = (backward ? base - hours * 60 : base + hours * 60) % 720;
    const correct = format12FromMinutes(targetBase);
    const labels = new Set([correct]);
    const offsets = [-30, -20, -15, -10, -5, 5, 10, 15, 20, 30, 45, 60];
    for (const off of offsets) {
      labels.add(format12FromMinutes(targetBase + off));
      if (labels.size === 4) break;
    }
    while (labels.size < 4) {
      labels.add(format12FromMinutes(targetBase + randInt(rng, -45, 45)));
    }
    const options = shuffle(rng, Array.from(labels)).map((label) => ({
      label: label,
      value: label
    }));
    const prompt = backward
      ? 'What time was it ' + hours + ' hours before ' + format12(hour, minute) + '?'
      : 'What time will it be ' + hours + ' hours after ' + format12(hour, minute) + '?';
    return {
      type: 'clock',
      prompt: prompt,
      options: options,
      correctIndex: options.findIndex((o) => o.label === correct)
    };
  }

  function makeClockUnitsQuestion(rng) {
    const kind = pick(rng, [
      { label: 'minutes', per: 60, amount: randInt(rng, 1, 10) },
      { label: 'hours', per: 3600, amount: randInt(rng, 1, 6) }
    ]);
    const answer = kind.amount * kind.per;
    const prompt = 'How many ' + (kind.per === 60 ? 'seconds' : 'minutes') + ' are in ' + kind.amount + ' ' + kind.label + '?';
    const options = uniqueNumericOptions(rng, answer);
    return {
      type: 'clock',
      prompt: prompt,
      options: options,
      correctIndex: options.findIndex((o) => o.value === answer)
    };
  }

  function makeClockSpanQuestion(rng) {
    const duration = randInt(rng, 15, 180);
    const start = randInt(rng, 0, 720 - duration);
    const end = start + duration;
    const startLabel = format12FromMinutes(start);
    const endLabel = format12FromMinutes(end);
    const prompt = 'How many minutes are between ' + startLabel + ' and ' + endLabel + '?';
    const options = uniqueNumericOptions(rng, duration);
    return {
      type: 'clock',
      prompt: prompt,
      options: options,
      correctIndex: options.findIndex((o) => o.value === duration)
    };
  }

  function makeClockQuestion(rng, slot) {
    if (slot === 3) return makeClockElapsedQuestion(rng, false);
    if (slot === 4) {
      const roll = rng();
      if (roll < 0.2) return makeClockUnitsQuestion(rng);
      if (roll < 0.7) return makeClockSpanQuestion(rng);
      return makeClockElapsedQuestion(rng, true);
    }
    if (slot === 2 && rng() < 0.4) return makeClockHoursQuestion(rng, rng() < 0.5);

    const hour = randInt(rng, 1, 12);
    const minute = pick(rng, [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55]);
    const correct = format12(hour, minute);
    const base = ((hour % 12) * 60 + minute) % 720;
    const labels = new Set([correct]);
    const offsets = [-30, -20, -15, -10, -5, 5, 10, 15, 20, 30, 45, 60];
    for (const off of offsets) {
      labels.add(format12FromMinutes(base + off));
      if (labels.size === 4) break;
    }
    while (labels.size < 4) {
      labels.add(format12FromMinutes(base + randInt(rng, -45, 45)));
    }
    const options = shuffle(rng, Array.from(labels)).map((label) => ({
      label: label,
      value: label
    }));
    return {
      type: 'clock',
      prompt: { kind: 'clock', hour: hour, minute: minute },
      options: options,
      correctIndex: options.findIndex((o) => o.label === correct)
    };
  }

  function makeCalendarWeekdayQuestion(rng) {
    const year = randInt(rng, 2024, 2028);
    const month = randInt(rng, 0, 11);
    const day = randInt(rng, 1, daysInMonth(year, month));
    const key = year + '-' + pad2(month + 1) + '-' + pad2(day);
    const answer = weekdayName(key);
    const others = shuffle(rng, DAYS.filter((d) => d !== answer)).slice(0, 3);
    const options = shuffle(rng, [answer].concat(others)).map((d) => ({
      label: d,
      value: d
    }));
    return {
      type: 'calendar',
      prompt: 'What day of the week was ' + formatLongDate(key) + '?',
      options: options,
      correctIndex: options.findIndex((o) => o.value === answer)
    };
  }

  function makeCalendarChoiceQuestion(rng) {
    const target = pick(rng, DAYS);
    const year = randInt(rng, 2025, 2028);
    const month = randInt(rng, 0, 11);
    const day = randInt(rng, 1, daysInMonth(year, month));
    const baseKey = year + '-' + pad2(month + 1) + '-' + pad2(day);
    const baseWD = weekdayName(baseKey);
    let offset = (DAYS.indexOf(target) - DAYS.indexOf(baseWD) + 7) % 7;
    if (offset === 0) offset = 7;
    const targetKey = shiftDateKey(baseKey, offset);

    const dates = new Set([targetKey]);
    let guard = 0;
    while (dates.size < 4 && guard < 500) {
      guard++;
      const y = randInt(rng, 2025, 2028);
      const m = randInt(rng, 0, 11);
      const d = randInt(rng, 1, daysInMonth(y, m));
      const candidate = y + '-' + pad2(m + 1) + '-' + pad2(d);
      // Keep exactly one correct option: no distractor may share the target weekday.
      if (weekdayName(candidate) === target) continue;
      dates.add(candidate);
    }
    const options = shuffle(rng, Array.from(dates)).map((k) => ({
      label: formatShortDate(k),
      value: k
    }));
    return {
      type: 'calendar',
      prompt: 'Which of these dates falls on a ' + target + '?',
      options: options,
      correctIndex: options.findIndex((o) => o.value === targetKey)
    };
  }

  function makeCalendarMonthLengthQuestion(rng) {
    const year = randInt(rng, 2024, 2028);
    const month = randInt(rng, 0, 11);
    const answer = daysInMonth(year, month);
    const options = uniqueNumericOptions(rng, answer);
    return {
      type: 'calendar',
      prompt: 'How many days are in ' + MONTHS[month] + ' ' + year + '?',
      options: options,
      correctIndex: options.findIndex((o) => o.value === answer)
    };
  }

  function makeCalendarArithmeticQuestion(rng, backward) {
    const year = randInt(rng, 2024, 2028);
    const month = randInt(rng, 0, 11);
    const day = randInt(rng, 1, daysInMonth(year, month));
    const baseKey = year + '-' + pad2(month + 1) + '-' + pad2(day);
    const days = randInt(rng, 3, 30);
    const targetKey = shiftDateKey(baseKey, backward ? -days : days);

    const dates = new Set([targetKey]);
    let guard = 0;
    while (dates.size < 4 && guard < 500) {
      guard++;
      const y = randInt(rng, 2024, 2028);
      const m = randInt(rng, 0, 11);
      const d = randInt(rng, 1, daysInMonth(y, m));
      dates.add(y + '-' + pad2(m + 1) + '-' + pad2(d));
    }
    const options = shuffle(rng, Array.from(dates)).map((k) => ({
      label: formatShortDate(k),
      value: k
    }));
    const verb = backward ? 'was' : 'is';
    const preposition = backward ? 'before' : 'after';
    return {
      type: 'calendar',
      prompt: 'What date ' + verb + ' ' + days + ' days ' + preposition + ' ' + formatLongDate(baseKey) + '?',
      options: options,
      correctIndex: options.findIndex((o) => o.value === targetKey)
    };
  }

  function isLeapYear(year) {
    return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
  }

  function daysInYear(year) {
    return isLeapYear(year) ? 366 : 365;
  }

  function makeCalendarDayOfYearQuestion(rng) {
    const year = randInt(rng, 2024, 2028);
    const dayOfYear = randInt(rng, 1, daysInYear(year));
    const targetKey = keyFromUTC(Date.UTC(year, 0, 1) + (dayOfYear - 1) * 86400000);
    const dates = new Set([targetKey]);
    let guard = 0;
    while (dates.size < 4 && guard < 500) {
      guard++;
      const month = randInt(rng, 0, 11);
      const day = randInt(rng, 1, daysInMonth(year, month));
      dates.add(year + '-' + pad2(month + 1) + '-' + pad2(day));
    }
    const options = shuffle(rng, Array.from(dates)).map((k) => ({
      label: formatShortDate(k),
      value: k
    }));
    return {
      type: 'calendar',
      prompt: 'What date is day ' + dayOfYear + ' of ' + year + '?',
      options: options,
      correctIndex: options.findIndex((o) => o.value === targetKey)
    };
  }

  function makeCalendarLeapDayQuestion(rng) {
    const year = pick(rng, [2024, 2028]);
    const targetKey = year + '-02-29';
    const dates = new Set([targetKey]);
    let guard = 0;
    while (dates.size < 4 && guard < 500) {
      guard++;
      const month = randInt(rng, 0, 11);
      const day = randInt(rng, 1, daysInMonth(year, month));
      const candidate = year + '-' + pad2(month + 1) + '-' + pad2(day);
      if (candidate === targetKey) continue;
      dates.add(candidate);
    }
    const options = shuffle(rng, Array.from(dates)).map((k) => ({
      label: formatShortDate(k),
      value: k
    }));
    return {
      type: 'calendar',
      prompt: 'What date is the last day of February ' + year + '?',
      options: options,
      correctIndex: options.findIndex((o) => o.value === targetKey)
    };
  }

  function makeCalendarWeekQuestion(rng) {
    const year = randInt(rng, 2024, 2028);
    const month = randInt(rng, 0, 11);
    const day = randInt(rng, 1, daysInMonth(year, month));
    const baseKey = year + '-' + pad2(month + 1) + '-' + pad2(day);
    const weeks = randInt(rng, 1, 4);
    const targetKey = shiftDateKey(baseKey, weeks * 7);
    const dates = new Set([targetKey]);
    let guard = 0;
    while (dates.size < 4 && guard < 500) {
      guard++;
      const y = randInt(rng, 2024, 2028);
      const m = randInt(rng, 0, 11);
      const d = randInt(rng, 1, daysInMonth(y, m));
      const candidate = y + '-' + pad2(m + 1) + '-' + pad2(d);
      if (candidate === targetKey) continue;
      dates.add(candidate);
    }
    const options = shuffle(rng, Array.from(dates)).map((k) => ({
      label: formatShortDate(k),
      value: k
    }));
    return {
      type: 'calendar',
      prompt: 'What date is ' + weeks + ' weeks after ' + formatLongDate(baseKey) + '?',
      options: options,
      correctIndex: options.findIndex((o) => o.value === targetKey)
    };
  }

  function makeCalendarMonthNameQuestion(rng) {
    const direction = rng() < 0.5 ? 'before' : 'after';
    const current = pick(rng, MONTHS.filter((_, index) => direction === 'before' ? index > 0 : index < MONTHS.length - 1));
    const currentIndex = MONTHS.indexOf(current);
    const answer = direction === 'before'
      ? MONTHS[(currentIndex - 1 + MONTHS.length) % MONTHS.length]
      : MONTHS[(currentIndex + 1) % MONTHS.length];
    const others = shuffle(rng, MONTHS.filter((month) => month !== answer)).slice(0, 3);
    const options = shuffle(rng, [answer].concat(others)).map((month) => ({
      label: month,
      value: month
    }));
    return {
      type: 'calendar',
      prompt: 'Which month comes ' + direction + ' ' + current + '?',
      options: options,
      correctIndex: options.findIndex((option) => option.value === answer)
    };
  }

  function makeCalendarWeekdayQuestion(rng) {
    const year = randInt(rng, 2024, 2028);
    const month = randInt(rng, 0, 11);
    const day = randInt(rng, 1, daysInMonth(year, month));
    const baseKey = year + '-' + pad2(month + 1) + '-' + pad2(day);
    const days = randInt(rng, 1, 30);
    const targetKey = shiftDateKey(baseKey, days);
    const weekdays = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const answer = weekdays[new Date(Date.UTC(year, month, day) + days * 86400000).getUTCDay()];
    const options = shuffle(rng, weekdays.slice()).map((name) => ({
      label: name,
      value: name
    }));
    return {
      type: 'calendar',
      prompt: 'What day of the week is ' + days + ' days after ' + formatLongDate(baseKey) + '?',
      options: options,
      correctIndex: options.findIndex((option) => option.value === answer)
    };
  }

  function makeCalendarSpanQuestion(rng) {
    const startYear = randInt(rng, 2024, 2027);
    const startMonth = randInt(rng, 0, 11);
    const startDay = randInt(rng, 1, daysInMonth(startYear, startMonth));
    const startKey = startYear + '-' + pad2(startMonth + 1) + '-' + pad2(startDay);
    const offset = randInt(rng, 1, 365);
    const targetKey = shiftDateKey(startKey, offset);
    const prompt = 'How many days are between ' + formatLongDate(startKey) + ' and ' + formatLongDate(targetKey) + '?';
    const options = uniqueNumericOptions(rng, offset);
    return {
      type: 'calendar',
      prompt: prompt,
      options: options,
      correctIndex: options.findIndex((o) => o.value === offset)
    };
  }

  function makeCalendarQuestion(rng, slot) {
    if (slot < 2) return makeCalendarWeekdayQuestion(rng);
    if (slot === 2) {
      const roll = rng();
      if (roll < 0.15) return makeCalendarDayOfYearQuestion(rng);
      if (roll < 0.21) return makeCalendarLeapDayQuestion(rng);
      if (roll < 0.27) return makeCalendarWeekQuestion(rng);
      if (roll < 0.33) return makeCalendarMonthNameQuestion(rng);
      if (roll < 0.40) return makeCalendarWeekdayQuestion(rng);
      if (roll < 0.60) return makeCalendarSpanQuestion(rng);
      if (roll < 0.93) return makeCalendarMonthLengthQuestion(rng);
      return makeCalendarChoiceQuestion(rng);
    }
    return makeCalendarArithmeticQuestion(rng, slot === 3);
  }

  function generateQuestions(date, stroopMode) {
    const rng = mulberry32(hashString('daily-almanac:' + date));
    const mathRotation = hashString(date) % MATH_KINDS.length;
    const questions = [];

    ROUNDS.forEach((round, r) => {
      for (let i = 0; i < 5; i++) {
        let q;
        if (r === 0) {
          q = makeMathQuestion(rng, i, mathRotation);
        } else if (r === 1) {
          q = makeStroopQuestion(rng, stroopMode);
        } else if (r === 2) {
          q = makeClockQuestion(rng, i);
        } else {
          q = makeCalendarQuestion(rng, i);
        }
        questions.push({
          type: q.type,
          mode: q.mode || 'color',
          round: r,
          roundIndex: i,
          roundTitle: r === 1
            ? (stroopMode === 'pattern' ? 'Pattern & Word' : 'Color & Word')
            : round.title,
          roundShort: r === 1
            ? (stroopMode === 'pattern' ? 'Pattern' : 'Stroop')
            : round.short,
          prompt: q.prompt,
          options: q.options,
          correctIndex: q.correctIndex
        });
      }
    });

    return questions;
  }

  function generateSession(date, stroopMode) {
    return {
      date: date,
      questions: generateQuestions(date, stroopMode)
    };
  }

  function summarizeSession(session, answers, completedAt) {
    const total = session.questions.length;
    let correctCount = 0;
    let elapsedMs = 0;
    const titles = new Map();
    session.questions.forEach((q) => {
      titles.set(q.round, { title: q.roundTitle, short: q.roundShort });
    });
    const byRound = ROUNDS.map((round, index) => {
      const meta = titles.get(index) || {};
      return {
      round: round.number,
      id: round.id,
      title: meta.title || round.title,
      short: meta.short || round.short,
      total: 0,
      correct: 0,
      ms: 0
    };
  });

    session.questions.forEach((q, i) => {
      const answer = answers[i];
      if (!answer) return;
      if (answer.correct) correctCount++;
      elapsedMs += answer.ms;
      const bucket = byRound[q.round];
      if (bucket) {
        bucket.total++;
        if (answer.correct) bucket.correct++;
        bucket.ms += answer.ms;
      }
    });

    const review = [];
    session.questions.forEach((q, i) => {
      const answer = answers[i];
      if (!answer || answer.correct) return;
      review.push({
        round: q.round,
        roundTitle: q.roundTitle,
        prompt: q.prompt,
        options: q.options,
        choiceIndex: answer.choiceIndex,
        correctIndex: q.correctIndex
      });
    });

    return {
      date: session.date,
      completedAt: completedAt || new Date().toISOString(),
      total: total,
      correct: correctCount,
      accuracy: total ? correctCount / total : 0,
      elapsedMs: elapsedMs,
      byRound: byRound,
      review: review
    };
  }

  function resultNote(summary) {
    if (summary.correct === summary.total) {
      return 'A clean sheet. Every station answered true.';
    }
    if (summary.correct >= summary.total * 0.9) {
      return 'Strong, steady work. A few small wobble, and the day is in the bag.';
    }
    if (summary.correct >= summary.total * 0.75) {
      return 'Solid effort. The calmer path is open.';
    }
    return 'A good start. These three minutes still count.';
  }

  function paceLabel(elapsedMs) {
    const minutes = elapsedMs / 60000;
    if (minutes <= 3) return 'Inside the three-minute mark';
    if (minutes <= 4) return 'A little unhurried';
    return 'A longer page, still finished';
  }

  function formatDuration(ms) {
    const totalSeconds = Math.max(0, Math.round(Number(ms) / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes + ':' + String(seconds).padStart(2, '0');
  }

  function buildAlmanacPage(summary) {
    if (!summary || !summary.date) return null;
    return {
      date: summary.date,
      longDate: formatLongDate(summary.date),
      shortDate: formatShortDate(summary.date),
      weekday: weekdayName(summary.date),
      total: summary.total,
      correct: summary.correct,
      accuracy: summary.accuracy,
      elapsedMs: summary.elapsedMs,
      elapsedLabel: formatDuration(summary.elapsedMs),
      pace: paceLabel(summary.elapsedMs),
      note: resultNote(summary),
      stations: (summary.byRound || []).map((round) => ({
        id: round.id,
        title: round.title,
        short: round.short,
        correct: round.correct,
        total: round.total
      })),
      review: (summary.review || []).map((item) => ({
        round: item.round,
        roundTitle: item.roundTitle,
        prompt: item.prompt,
        options: item.options,
        choiceIndex: item.choiceIndex,
        correctIndex: item.correctIndex
      }))
    };
  }

  function startOfToday() {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d;
  }

  function addDaysISO(dateISO, days) {
    const d = new Date(dateISO + 'T00:00:00');
    d.setDate(d.getDate() + days);
    return d;
  }

  global.AlmanacEngine = {
    DAYS: DAYS,
    MONTHS: MONTHS,
    ROUNDS: ROUNDS,
    STROOP_COLORS: STROOP_COLORS,
    STROOP_PATTERNS: STROOP_PATTERNS,
    todayKey: todayKey,
    formatLongToday: formatLongToday,
    formatShortToday: formatShortToday,
    formatLongDate: formatLongDate,
    formatShortDate: formatShortDate,
    isValidDateKey: isValidDateKey,
    shiftDateKey: shiftDateKey,
    weekdayName: weekdayName,
    generateQuestions: generateQuestions,
    generateSession: generateSession,
    summarizeSession: summarizeSession,
    resultNote: resultNote,
    paceLabel: paceLabel,
    formatDuration: formatDuration,
    buildAlmanacPage: buildAlmanacPage,
    startOfToday: startOfToday,
    addDaysISO: addDaysISO
  };
})(window);