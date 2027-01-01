/*
 * The Daily Almanac — UI, session flow, and local persistence.
 * No build step. Vanilla HTML/CSS/JS so the almanac stays light and calm.
 */
(function () {
  'use strict';

  const E = window.AlmanacEngine;
  const Store = window.AlmanacStorage;
  const TOTAL_QUESTIONS = 20;
  const QUESTIONS_PER_STATION = 5;

  const NOTES = [
    'Notice one small thing that went right today.',
    'Take one slow breath before the next station.',
    'Accuracy is practice, not a verdict.',
    'A calm mind is a trained mind.',
    'Let one answer be imperfect. The day still counts.',
    'Read the clock, then look up and see what time it is for real.',
    'Three minutes is enough for a useful pause.'
  ];

  const state = {
    data: Store.loadData(),
    session: null,
    view: 'home',
    returnView: 'home',
    calendarCursor: new Date(new Date().getFullYear(), new Date().getMonth(), 1),
    selectedDay: null,
    result: null,
    resultContext: 'today',
    feedback: null,
    answerLock: false,
    questionShownAt: null,
    toastTimer: null
  };

  const $ = (selector) => document.querySelector(selector);
  const today = () => E.todayKey();

  function pad2(n) {
    return String(n).padStart(2, '0');
  }

  function esc(value) {
    return String(value).replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#39;'
    }[ch]));
  }

  function hashString(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 16777619);
    }
    return h >>> 0;
  }

  function dailyNote(date) {
    return NOTES[hashString('almanac-note:' + date) % NOTES.length];
  }

  function formatDuration(ms) {
    const totalSeconds = Math.max(0, Math.floor(ms / 1000));
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;
    return minutes + ':' + pad2(seconds);
  }

  function haptic(pattern) {
    if (!navigator.vibrate) return;
    try {
      navigator.vibrate(pattern);
    } catch (error) {
      // Haptics are a nice extra, never a requirement.
    }
  }

  function elapsedMs() {
    if (!state.session) return 0;
    return state.session.answers.reduce((sum, answer) => sum + (answer.ms || 0), 0);
  }

  function currentStreak() {
    let day = today();
    if (!state.data.progress.days[day]) day = E.shiftDateKey(day, -1);
    let streak = 0;
    while (state.data.progress.days[day]) {
      streak++;
      day = E.shiftDateKey(day, -1);
    }
    return streak;
  }

  function streakThrough(day) {
    let cursor = day;
    let streak = 0;
    while (state.data.progress.days[cursor]) {
      streak++;
      cursor = E.shiftDateKey(cursor, -1);
    }
    return streak;
  }

  function icon(name) {
    const attrs = 'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"';
    const paths = {
      math: '<rect x="4" y="3" width="16" height="18" rx="2"></rect><path d="M8 7h8M8 11h2M12 11h2M16 11h2M8 15h2M12 15h2M16 15h2M8 19h8"></path>',
      stroop: '<circle cx="8" cy="8" r="3"></circle><circle cx="16" cy="8" r="3"></circle><circle cx="8" cy="16" r="3"></circle><circle cx="16" cy="16" r="3"></circle>',
      clock: '<circle cx="12" cy="12" r="9"></circle><path d="M12 7v5l3 2"></path>',
      calendar: '<rect x="3" y="5" width="18" height="16" rx="2"></rect><path d="M3 10h18M8 3v4M16 3v4"></path>'
    };
    return '<svg ' + attrs + '>' + (paths[name] || '') + '</svg>';
  }

  function clockSVG(hour, minute) {
    const cx = 100;
    const cy = 100;
    const point = (angle, radius) => {
      const rad = ((angle - 90) * Math.PI) / 180;
      return {
        x: cx + Math.cos(rad) * radius,
        y: cy + Math.sin(rad) * radius
      };
    };
    const hourAngle = (hour % 12) * 30 + minute * 0.5;
    const minuteAngle = minute * 6;
    const h = point(hourAngle, 48);
    const m = point(minuteAngle, 70);
    let ticks = '';
    for (let i = 0; i < 12; i++) {
      const a = i * 30;
      const p1 = point(a, 78);
      const p2 = point(a, i % 3 === 0 ? 68 : 73);
      ticks += '<line x1="' + p1.x.toFixed(2) + '" y1="' + p1.y.toFixed(2) + '" x2="' + p2.x.toFixed(2) + '" y2="' + p2.y.toFixed(2) + '"></line>';
    }
    const timeLabel = (hour % 12 === 0 ? 12 : hour % 12) + ':' + pad2(minute);
    return (
      '<svg class="clock-face" viewBox="0 0 200 200" role="img" aria-label="Analog clock showing ' + esc(timeLabel) + '">' +
      '<circle cx="100" cy="100" r="92"></circle>' +
      '<circle cx="100" cy="100" r="82"></circle>' +
      ticks +
      '<text x="100" y="30" text-anchor="middle">12</text>' +
      '<text x="176" y="106" text-anchor="middle">3</text>' +
      '<text x="100" y="186" text-anchor="middle">6</text>' +
      '<text x="24" y="106" text-anchor="middle">9</text>' +
      '<line class="hand hour-hand" x1="100" y1="100" x2="' + h.x.toFixed(2) + '" y2="' + h.y.toFixed(2) + '"></line>' +
      '<line class="hand minute-hand" x1="100" y1="100" x2="' + m.x.toFixed(2) + '" y2="' + m.y.toFixed(2) + '"></line>' +
      '<circle cx="100" cy="100" r="4.5"></circle>' +
      '</svg>'
    );
  }

  const PATTERN_SHAPES = {
    stripes: '<path d="M-8 8 L8 -8 M-8 20 L8 4 M8 12 L16 -4 M8 28 L16 20" stroke="#3b342c" stroke-width="7"></path>',
    dots: '<circle cx="6" cy="6" r="3.4" fill="#3b342c"></circle><circle cx="18" cy="18" r="3.4" fill="#3b342c"></circle>',
    crosshatch: '<path d="M-8 8 L8 -8 M-8 20 L8 4 M8 12 L16 -4 M8 28 L16 20 M-8 20 L8 8 M-8 32 L8 20 M8 20 L16 8 M8 36 L16 24" stroke="#3b342c" stroke-width="4"></path>',
    checker: '<rect width="12" height="12" fill="#3b342c"></rect><rect x="12" y="12" width="12" height="12" fill="#3b342c"></rect>',
    wave: '<path d="M-8 12 Q-2 0 4 12 T16 12 T28 12" fill="none" stroke="#3b342c" stroke-width="5"></path>',
    zigzag: '<path d="M-8 16 L0 4 L8 16 L16 4 L24 16" fill="none" stroke="#3b342c" stroke-width="5"></path>',
    plaid: '<path d="M-4 0 L-4 24 M4 0 L4 24 M12 0 L12 24 M20 0 L20 24 M0 -4 L24 -4 M0 4 L24 4 M0 12 L24 12 M0 20 L24 20" fill="none" stroke="#3b342c" stroke-width="3"></path>',
    spiral: '<path d="M12 20 C6 20 6 8 12 8 C18 8 18 20 12 20 C8 20 8 12 12 12 C16 12 16 16 12 16" fill="none" stroke="#3b342c" stroke-width="4"></path>'
  };

  function patternWordSVG(word, patternId, patternName, roundIndex) {
    const id = 'stroop-pattern-' + patternId + '-' + (roundIndex + 1);
    return (
      '<svg class="stroop-pattern-word" viewBox="0 0 420 180" role="img" aria-label="The word ' + esc(word) + ' written in ' + esc(patternName) + '">' +
      '<defs><pattern id="' + id + '" width="24" height="24" patternUnits="userSpaceOnUse">' +
      '<rect width="24" height="24" fill="#f3ecdd"></rect>' +
      (PATTERN_SHAPES[patternId] || '') +
      '</pattern></defs>' +
      '<text x="210" y="126" text-anchor="middle" font-family="Georgia, Times New Roman, serif" font-size="96" font-weight="700" fill="url(#' + id + ')">' + esc(word) + '</text>' +
      '</svg>'
    );
  }

  function applySettings() {
    document.documentElement.dataset.textSize = state.data.settings.textSize;
    document.body.classList.toggle('reduce-motion', Boolean(state.data.settings.reduceMotion));
  }

  function optionsLayout(q) {
    return q.type === 'calendar' && q.options.some((o) => o.label.includes(','))
      ? 'options list'
      : 'options grid';
  }

  function optionButton(q, option, index, answered, selectedIndex, correctIndex) {
    let classes = 'option';
    if (answered) {
      if (index === correctIndex) classes += ' is-correct';
      else if (index === selectedIndex) classes += ' is-wrong';
    }
    const swatch = q.mode === 'pattern'
      ? '<span class="option-swatch" data-pattern="' + esc(option.pattern) + '" aria-hidden="true"></span>'
      : q.type === 'stroop'
        ? '<span class="option-dot" style="background:' + esc(option.color) + '"></span>'
        : '';
    return (
      '<button class="' + classes + '" data-action="answer" data-index="' + index + '"' +
      (answered ? ' disabled' : '') + '>' +
      swatch +
      '<span class="option-label">' + esc(option.label) + '</span>' +
      '</button>'
    );
  }

  function promptHTML(q) {
    if (q.type === 'math') {
      return '<div class="prompt-wrap"><div class="prompt-math">' + esc(q.prompt) + '</div></div>';
    }
    if (q.type === 'stroop') {
      if (q.mode === 'pattern') {
        return (
          '<div class="prompt-wrap"><div class="stroop-stage">' +
          patternWordSVG(q.prompt.word, q.prompt.pattern, q.prompt.patternName, q.roundIndex) +
          '</div></div>'
        );
      }
      return (
        '<div class="prompt-wrap"><div class="stroop-stage">' +
        '<span class="stroop-word" style="color:' + esc(q.prompt.inkColor) + '">' + esc(q.prompt.word) + '</span>' +
        '</div></div>'
      );
    }
    if (q.type === 'clock') {
      if (q.prompt && q.prompt.kind === 'clock') {
        return '<div class="prompt-wrap"><div class="clock-stage">' + clockSVG(q.prompt.hour, q.prompt.minute) + '</div></div>';
      }
      return '<div class="prompt-wrap"><div class="prompt-text">' + esc(q.prompt) + '</div></div>';
    }
    return '<div class="prompt-wrap"><div class="prompt-text">' + esc(q.prompt) + '</div></div>';
  }

  function sessionHeadHTML(q) {
    const dots = Array.from({ length: QUESTIONS_PER_STATION }, (_, i) => {
      const classes = ['dot'];
      if (i < q.roundIndex) classes.push('is-done');
      if (i === q.roundIndex) classes.push('is-current');
      return '<span class="' + classes.join(' ') + '" aria-hidden="true"></span>';
    }).join('');
    return (
      '<div class="session-head">' +
      '<div class="session-topline">' +
      '<span class="station-pill">Station ' + (q.round + 1) + ' of 4 · ' + esc(q.roundTitle) + '</span>' +
      '<span class="timer" id="timer">' + formatDuration(elapsedMs()) + '</span>' +
      '</div>' +
      '<div class="progress-row">' +
      '<div class="dots" aria-label="Question progress in this station">' + dots + '</div>' +
      '<span class="question-count">Question ' + (q.roundIndex + 1) + ' of ' + QUESTIONS_PER_STATION + ' · ' + (q.roundIndex + 1 + q.round * QUESTIONS_PER_STATION) + ' of ' + TOTAL_QUESTIONS + '</span>' +
      '</div>' +
      '</div>'
    );
  }

  function questionHTML() {
    if (!state.session) {
      state.view = 'home';
      return homeHTML();
    }
    const i = state.session.index;
    if (i >= TOTAL_QUESTIONS) {
      completeSession();
      return resultsHTML();
    }
    const q = state.session.questions[i];
    state.questionShownAt = Date.now();
    return (
      '<section class="page session">' +
      sessionHeadHTML(q) +
      promptHTML(q) +
      '<div class="' + optionsLayout(q) + '">' +
      q.options.map((o, idx) => optionButton(q, o, idx, false, null, null)).join('') +
      '</div>' +
      '<div class="feedback" aria-live="polite"></div>' +
      '<div class="session-foot">' +
      '<button class="btn btn-quiet" data-action="quit-session">Leave</button>' +
      '<span class="save-note">Saved automatically</span>' +
      '</div>' +
      '</section>'
    );
  }

  function feedbackHTML() {
    if (!state.session || !state.feedback) return questionHTML();
    const i = state.feedback.questionIndex;
    const q = state.session.questions[i];
    const selected = state.feedback.selectedIndex;
    const correct = state.feedback.correct;
    const correctOption = q.options[q.correctIndex];
    const next = state.session.index;
    const continueLabel = next >= TOTAL_QUESTIONS
      ? 'See result'
      : (next % QUESTIONS_PER_STATION === 0 ? 'Next station' : 'Continue');
    return (
      '<section class="page session is-answered">' +
      sessionHeadHTML(q) +
      promptHTML(q) +
      '<div class="' + optionsLayout(q) + '">' +
      q.options.map((o, idx) => optionButton(q, o, idx, true, selected, q.correctIndex)).join('') +
      '</div>' +
      '<div class="feedback ' + (correct ? 'is-correct' : 'is-wrong') + '" role="status" aria-live="polite">' +
      '<span class="feedback-mark" aria-hidden="true">' + (correct ? '✓' : '!') + '</span>' +
      '<span>' + (correct
        ? 'Correct.'
        : 'Not quite. The answer is ' + esc(correctOption.label) + '.') + '</span>' +
      '</div>' +
      '<div class="session-foot">' +
      '<button class="btn btn-primary" data-action="continue-answer">' + continueLabel + '</button>' +
      '<span class="save-note">Saved automatically</span>' +
      '</div>' +
      '</section>'
    );
  }

  function transitionHTML() {
    if (!state.session) {
      state.view = 'home';
      return homeHTML();
    }
    const i = state.session.index;
    if (i >= TOTAL_QUESTIONS) {
      completeSession();
      return resultsHTML();
    }
    const q = state.session.questions[i];
    const round = E.ROUNDS[q.round];
    return (
      '<section class="page transition">' +
      '<p class="eyebrow center">Station ' + (q.round + 1) + ' of 4</p>' +
      '<div class="transition-icon">' + icon(q.round) + '</div>' +
      '<h2>' + esc(round.title) + '</h2>' +
      '<p class="lede center">' + esc(round.instruction) + '</p>' +
      '<div class="transition-rule" aria-hidden="true"></div>' +
      '<div class="actions center-actions">' +
      '<button class="btn btn-primary" data-action="next-station">Begin station</button>' +
      '<button class="btn btn-quiet" data-action="quit-session">Leave</button>' +
      '</div>' +
      '</section>'
    );
  }

  function render() {
    applySettings();
    if (state.view === 'session') {
      if (!state.session) state.view = 'home';
      else if (state.session.index >= TOTAL_QUESTIONS && !state.feedback) completeSession();
    }
    const view = $('#view');
    if (state.view === 'onboarding') view.innerHTML = onboardingHTML();
    else if (state.view === 'home') view.innerHTML = homeHTML();
    else if (state.view === 'session') view.innerHTML = sessionContentHTML();
    else if (state.view === 'calendar') view.innerHTML = calendarHTML();
    else if (state.view === 'settings') view.innerHTML = settingsHTML();
    else if (state.view === 'stats') view.innerHTML = statsHTML();
    else if (state.view === 'almanac') {
      const day = state.selectedDay || today();
      if (!state.data.progress.days[day]) {
        state.view = 'calendar';
        view.innerHTML = calendarHTML();
      } else {
        view.innerHTML = almanacHTML(day);
      }
    }
    else if (state.view === 'pages') view.innerHTML = pagesHTML();
    else if (state.view === 'results') view.innerHTML = resultsHTML();
    updateChrome();
  }

  function sessionContentHTML() {
    if (!state.session) {
      state.view = 'home';
      return homeHTML();
    }
    if (state.feedback) return feedbackHTML();
    if (state.session.index >= TOTAL_QUESTIONS) {
      completeSession();
      return resultsHTML();
    }
    if (state.session.index % QUESTIONS_PER_STATION === 0 && state.session.index > 0) {
      return transitionHTML();
    }
    return questionHTML();
  }

  function onboardingHTML() {
    return (
      '<section class="page onboarding">' +
      '<div class="onboarding-mark" aria-hidden="true">❧</div>' +
      '<p class="eyebrow">The Daily Almanac</p>' +
      '<h1>A calmer kind<br>of brain game.</h1>' +
      '<p class="lede">Three minutes a day, four quick stations, one stamp for today. Built for a pleasant pause, not another subscription.</p>' +
      '<ol class="onboarding-list">' +
      '<li><span>1</span><div><strong>Four stations</strong><p>Math, color-and-word, clock reading, and a calendar question. Five each.</p></div></li>' +
      '<li><span>2</span><div><strong>One stamp a day</strong><p>Finish the check-in to mark the date. Your calendar keeps the record.</p></div></li>' +
      '<li><span>3</span><div><strong>No aggressive streaks</strong><p>One check-in a day. A missed day is a missed day; the almanac still keeps your history.</p></div></li>' +
      '</ol>' +
      '<div class="actions">' +
      '<button class="btn btn-primary btn-large" data-action="begin-first">Begin today’s check-in</button>' +
      '<button class="btn btn-ghost" data-action="explore-home">Browse the almanac</button>' +
      '</div>' +
      '<p class="fineprint">About 3 minutes. Works offline after the first visit. Progress stays on this device.</p>' +
      '</section>'
    );
  }

  function stationListHTML() {
    return (
      '<ol class="station-list">' +
      E.ROUNDS.map((round) => (
        '<li class="station-item station-item--' + round.id + '">' +
        '<span class="station-index" aria-hidden="true">' + pad2(round.number) + '</span>' +
        '<span class="station-icon station-icon--' + round.id + '">' + icon(round.id) + '</span>' +
        '<span class="station-copy"><strong>' + esc(round.title) + '</strong><small>' + esc(round.short) + ' · 5 questions</small></span>' +
        '</li>'
      )).join('') +
      '</ol>'
    );
  }

  function homeHTML() {
    const day = E.todayKey();
    const done = state.data.progress.days[day];
    const activeSession = state.session && state.session.date === day ? state.session : null;
    const streak = currentStreak();
    const pageCount = Object.keys(state.data.progress.days).length;
    let statusCard = '';

    if (done) {
      statusCard =
        '<div class="card today-done">' +
        '<div class="today-done-head"><span class="mini-stamp" aria-hidden="true">✓</span><div><p class="eyebrow">Today</p><h2>Today’s check-in is complete.</h2></div></div>' +
        '<p class="today-summary">' + done.correct + '/' + done.total + ' correct · ' + formatDuration(done.elapsedMs) + ' · ' + streak + '-day streak</p>' +
        '<div class="actions">' +
        '<button class="btn btn-primary" data-action="view-result">View result</button>' +
        '<button class="btn btn-ghost" data-action="open-calendar">Calendar</button>' +
        '</div>' +
        '<div class="home-links"><button class="text-link" data-action="open-stats">Stats</button>' + (pageCount ? '<button class="text-link" data-action="open-pages">Pages</button>' : '') + '</div>' +
        '</div>';
    } else if (activeSession) {
      const q = activeSession.questions[Math.min(activeSession.index, TOTAL_QUESTIONS - 1)];
      statusCard =
        '<div class="card in-progress">' +
        '<p class="eyebrow">In progress</p>' +
        '<h2>Pick up where you left off.</h2>' +
        '<p>' + esc(q.roundTitle) + ' · question ' + (Math.min(activeSession.index, TOTAL_QUESTIONS - 1) + 1) + ' of ' + TOTAL_QUESTIONS + '</p>' +
        '<div class="actions"><button class="btn btn-primary" data-action="resume">Resume check-in</button></div>' +
        '</div>';
    } else {
      statusCard =
        '<div class="card start-card">' +
        '<div class="start-date">' + esc(E.formatLongToday(new Date())) + '</div>' +
        '<h2>Today’s check-in</h2>' +
        '<p class="lede">Four quick stations. About three minutes. One stamp for the page.</p>' +
        '<div class="ritual-strip" aria-label="Four stations in today’s check-in">' +
        E.ROUNDS.map((round) => '<span class="ritual-item ritual-item--' + round.id + '"><span class="ritual-dot" aria-hidden="true"></span>' + esc(round.short) + '</span>').join('') +
        '<span class="ritual-stamp">One stamp</span>' +
        '</div>' +
        stationListHTML() +
        '<div class="actions"><button class="btn btn-primary btn-large" data-action="begin">Begin today’s check-in</button></div>' +
        '<div class="home-links">' +
        '<button class="text-link" data-action="how-it-works">How it works</button>' +
        '<button class="text-link" data-action="open-stats">Stats</button>' +
        '<button class="text-link" data-action="open-calendar">Calendar</button>' + (pageCount ? '<button class="text-link" data-action="open-pages">Pages</button>' : '') +
        '</div>' +
        '</div>';
    }

    return (
      '<section class="page home">' +
      '<div class="hero">' +
      '<p class="eyebrow">A three-minute check-in</p>' +
      '<h1>A calmer<br><em>kind of</em><br>brain game.</h1>' +
      '<p class="lede">Four quick stations. One stamp for today. No accounts, no subscription nags — just a small daily ritual.</p>' +
      '</div>' +
      statusCard +
      '<div class="note-card">' +
      '<span class="note-mark" aria-hidden="true">✳</span>' +
      '<div><p class="eyebrow">A note for today</p><p>' + esc(dailyNote(day)) + '</p></div>' +
      '</div>' +
      '<div class="home-foot">' +
      '<span class="streak-pill">' + (streak > 0 ? streak + '-day streak' : 'Start your streak') + '</span>' +
      '<span>' + Object.keys(state.data.progress.days).length + ' stamped day' + (Object.keys(state.data.progress.days).length === 1 ? '' : 's') + '</span>' +
      '</div>' +
      '</section>'
    );
  }

  function resultsHTML() {
    if (!state.result) {
      state.view = 'home';
      return homeHTML();
    }
    const r = state.result;
    const isToday = r.date === today();
    const streak = currentStreak();
    const daysDone = Object.keys(state.data.progress.days).length;
    const accuracy = Math.round(r.accuracy * 100);
    const rows = r.byRound.map((round, index) => {
      const percent = round.total ? Math.round((round.correct / round.total) * 100) : 0;
      return (
        '<div class="breakdown-row breakdown-row--' + (index + 1) + '" data-station-index="' + index + '">' +
        '<div class="breakdown-label"><span>' + esc(round.title) + '</span><span>' + round.correct + '/' + round.total + '</span></div>' +
        '<div class="bar" aria-hidden="true"><span style="width:' + percent + '%"></span></div>' +
        '</div>'
      );
    }).join('');

    const review = r.review || [];
    const reviewHTML = review.length
      ? '<section class="review"><h3>Review missed</h3>' +
        review.map((item) => {
          const chosen = item.options[item.choiceIndex];
          const correct = item.options[item.correctIndex];
          return '<div class="review-item">' +
            '<p class="review-prompt">' + esc(item.prompt) + '</p>' +
            '<p class="review-answers"><span class="is-wrong">Your answer: ' + esc(chosen ? chosen.label : '') + '</span><br>' +
            '<span class="is-correct">Correct: ' + esc(correct ? correct.label : '') + '</span></p>' +
            '</div>';
        }).join('') + '</section>'
      : '<section class="review review-empty"><h3>Review missed</h3><p>Nothing missed this check-in.</p></section>';

    return (
      '<section class="page results">' +
      '<div class="result-head">' +
      '<div class="stamp" aria-hidden="true"><span class="stamp-word">Stamped</span><span class="stamp-date">' + esc(E.formatShortDate(r.date)) + '</span></div>' +
      '<p class="eyebrow center">' + (isToday ? "Today's check-in" : 'Almanac page') + '</p>' +
      '<h2>' + (isToday ? 'Today’s check-in complete.' : 'A day in the almanac.') + '</h2>' +
      '<p class="result-note">' + esc(r.note || E.resultNote(r)) + '</p>' +
      '</div>' +
      '<div class="stat-grid">' +
      '<div class="stat"><strong>' + r.correct + '/' + r.total + '</strong><span>Accuracy</span></div>' +
      '<div class="stat"><strong>' + formatDuration(r.elapsedMs) + '</strong><span>Time</span></div>' +
      '<div class="stat"><strong>' + (isToday ? streak : daysDone) + '</strong><span>' + (isToday ? 'Day streak' : 'Days stamped') + '</span></div>' +
      '</div>' +
      '<div class="breakdown">' +
      '<h3>By station</h3>' +
      rows +
      '</div>' +
      reviewHTML +
      '<div class="actions">' +
      (isToday
        ? '<button class="btn btn-primary" data-action="open-calendar">View calendar</button>' +
          '<button class="btn btn-ghost" data-action="result-home">Back to today</button>'
        : '<button class="btn btn-primary" data-action="calendar-back">Back to calendar</button>') +
      '<button class="btn btn-ghost" data-action="view-page">View page</button>' +
      '<button class="btn btn-ghost" data-action="share-result">Share result</button>' +
      '<button class="btn btn-ghost" data-action="share-card">Share card</button>' +
      '</div>' +
      '<p class="fineprint center">' + esc(E.paceLabel(r.elapsedMs)) + ' · one stamp per day</p>' +
      '</section>'
    );
  }

  function almanacHTML(day) {
    const summary = state.data.progress.days[day];
    if (!summary) {
      state.view = 'calendar';
      return calendarHTML();
    }
    const page = E.buildAlmanacPage(summary);
    if (!page) {
      state.view = 'calendar';
      return calendarHTML();
    }
    const stations = page.stations.map((station, index) => (
      '<div class="page-station page-station--' + (index + 1) + '" data-station-index="' + index + '">' +
      '<span class="page-station-index" aria-hidden="true">' + pad2(index + 1) + '</span>' +
      '<span>' + esc(station.title) + '</span>' +
      '<strong>' + station.correct + '/' + station.total + '</strong>' +
      '</div>'
    )).join('');
    const review = page.review || [];
    const reviewHTML = review.length
      ? '<details class="page-review"><summary>Review missed (' + review.length + ')</summary>' +
        review.map((item) => {
          const chosen = item.options[item.choiceIndex];
          const correct = item.options[item.correctIndex];
          return '<div class="review-item">' +
            '<p class="review-prompt">' + esc(item.prompt) + '</p>' +
            '<p class="review-answers"><span class="is-wrong">Your answer: ' + esc(chosen ? chosen.label : '') + '</span><br>' +
            '<span class="is-correct">Correct: ' + esc(correct ? correct.label : '') + '</span></p>' +
            '</div>';
        }).join('') +
        '</details>'
      : '';
    const isToday = day === today();
    return (
      '<section class="page almanac-page">' +
      '<article class="almanac-sheet">' +
      '<p class="eyebrow center">The Daily Almanac · Almanac page</p>' +
      '<p class="page-date">' + esc(page.weekday) + ', ' + esc(page.longDate) + '</p>' +
      '<p class="page-kicker">' + (isToday ? "Today’s check-in" : 'Almanac page') + '</p>' +
      '<div class="page-score"><strong>' + page.correct + '/' + page.total + '</strong><span>accuracy</span></div>' +
      '<div class="page-stations">' + stations + '</div>' +
      reviewHTML +
      '<p class="page-note">' + esc(page.note) + '</p>' +
      '<div class="page-stamp" role="img" aria-label="Checked in"><span>Checked in</span><small>' + esc(page.shortDate) + '</small></div>' +
      '<p class="fineprint center">' + esc(page.pace) + ' · ' + esc(page.elapsedLabel) + '</p>' +
      '<div class="actions page-actions">' +
      '<button class="btn btn-ghost" data-action="print-page">Print page</button>' +
      '<button class="btn btn-primary" data-action="almanac-back">Back</button>' +
      '</div>' +
      '</article>' +
      '</section>'
    );
  }

  function pagesHTML() {
    const days = completedDayList().sort((a, b) => b.key.localeCompare(a.key));
    const cards = days.map(({ key, summary }) => {
      const page = E.buildAlmanacPage(summary);
      return (
        '<button class="page-card" data-action="open-page" data-day="' + key + '">' +
        '<span class="page-card-date">' + esc(E.formatLongDate(key)) + '</span>' +
        '<span class="page-card-score">' + summary.correct + '/' + summary.total + '</span>' +
        '<span class="page-card-note">' + esc(page ? page.note : '') + '</span>' +
        '<span class="page-card-open">Open page →</span>' +
        '</button>'
      );
    }).join('');
    return (
      '<section class="page pages">' +
      '<div class="subhead">' +
      '<button class="icon-btn" data-action="pages-back" aria-label="Back">←</button>' +
      '<div><p class="eyebrow">The Daily Almanac</p><h1>Almanac pages</h1></div>' +
      '</div>' +
      '<p class="lede">Your stamped days, in one place. Open a page to read or print it.</p>' +
      (days.length
        ? '<div class="pages-grid">' + cards + '</div>'
        : '<div class="card"><h2>No pages yet</h2><p>Finish a check-in to make your first page.</p></div>') +
      '</section>'
    );
  }

  function resultShareText(r) {
    const lines = [
      'The Daily Almanac — ' + E.formatLongDate(r.date),
      r.correct + '/' + r.total + ' correct · ' + formatDuration(r.elapsedMs)
    ];
    if (r.date === today()) lines.push(currentStreak() + '-day streak');
    if (r.correct === r.total) lines.push('A clean sheet. Every station answered true.');
    else if (r.correct >= r.total * 0.9) lines.push('Strong, steady work.');
    else if (r.correct >= r.total * 0.75) lines.push('Solid effort. The calmer path is open.');
    else lines.push('A good start. These three minutes still count.');
    return lines.join('\n');
  }

  function shareResult() {
    const r = state.result;
    if (!r) return;
    const text = resultShareText(r);
    const fallback = () => {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(
          () => showToast('Result copied'),
          () => showToast('Could not copy the result')
        );
      } else {
        showToast('Sharing is not available here');
      }
    };
    if (navigator.share) {
      navigator.share({ text }).catch((error) => {
        if (error && error.name === 'AbortError') return;
        fallback();
      });
    } else {
      fallback();
    }
  }

  function wrapText(ctx, text, x, y, maxWidth, lineHeight) {
    const words = String(text).split(/\s+/);
    let line = '';
    let currentY = y;
    for (const word of words) {
      const test = line ? line + ' ' + word : word;
      if (ctx.measureText(test).width > maxWidth && line) {
        ctx.fillText(line, x, currentY);
        currentY += lineHeight;
        line = word;
      } else {
        line = test;
      }
    }
    if (line) ctx.fillText(line, x, currentY);
  }

  function openShareCard() {
    const r = state.result;
    if (!r) return;
    const page = E.buildAlmanacPage(r);
    if (!page) {
      showToast('Nothing to share yet');
      return;
    }
    const canvas = document.createElement('canvas');
    canvas.width = 1080;
    canvas.height = 1350;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f4ead8';
    ctx.fillRect(0, 0, 1080, 1350);
    ctx.strokeStyle = '#3b342c';
    ctx.lineWidth = 12;
    ctx.strokeRect(48, 48, 984, 1254);

    ctx.fillStyle = '#3b342c';
    ctx.textAlign = 'center';
    ctx.font = 'bold 54px Georgia, serif';
    ctx.fillText('The Daily Almanac', 540, 140);
    ctx.font = '30px Georgia, serif';
    ctx.fillText(E.formatLongDate(r.date), 540, 195);
    ctx.font = 'bold 120px Georgia, serif';
    ctx.fillText(r.correct + '/' + r.total, 540, 370);
    ctx.font = '28px Georgia, serif';
    ctx.fillText('of ' + r.total + ' correct', 540, 430);

    page.stations.forEach((station, index) => {
      const y = 520 + index * 110;
      ctx.fillStyle = '#3b342c';
      ctx.font = '26px Georgia, serif';
      ctx.textAlign = 'left';
      ctx.fillText(station.title, 190, y + 25);
      ctx.textAlign = 'right';
      ctx.font = 'bold 30px Georgia, serif';
      ctx.fillText(station.correct + '/' + station.total, 890, y + 25);
      ctx.textAlign = 'left';
      ctx.fillStyle = '#d8c8b0';
      ctx.fillRect(190, y + 45, 700, 18);
      const percent = station.total ? station.correct / station.total : 0;
      ctx.fillStyle = '#8a6b4f';
      ctx.fillRect(190, y + 45, 700 * percent, 18);
    });

    ctx.fillStyle = '#3b342c';
    ctx.font = '24px Georgia, serif';
    wrapText(ctx, page.note, 190, 1020, 700, 34);
    ctx.textAlign = 'center';
    ctx.font = '24px Georgia, serif';
    ctx.fillText(page.pace + ' · ' + page.elapsedLabel, 540, 1210);

    ctx.strokeStyle = '#9b4f3f';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.arc(850, 1120, 90, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#9b4f3f';
    ctx.font = 'bold 28px Georgia, serif';
    ctx.fillText('Checked in', 850, 1110);
    ctx.font = '22px Georgia, serif';
    ctx.fillText(E.formatShortDate(r.date), 850, 1155);

    const image = canvas.toDataURL('image/png');
    openModal(
      '<div class="modal-head"><h2>Share your day</h2><p>Save this card or download it to send later.</p></div>' +
      '<div class="share-card-modal"><img id="share-card-image" src="' + image + '" alt="Daily Almanac share card for ' + esc(E.formatLongDate(r.date)) + '"></div>' +
      '<div class="modal-actions"><a id="share-card-download" class="btn btn-primary" href="' + image + '" download="daily-almanac-' + esc(r.date) + '.png">Download card</a><button class="btn btn-ghost" data-action="close-modal">Close</button></div>'
    );
  }

  function downloadShareCard() {
    const image = $('#share-card-image');
    if (!image || !image.src) return;
    const r = state.result;
    const link = document.createElement('a');
    link.href = image.src;
    link.download = 'daily-almanac-' + (r ? r.date : 'today') + '.png';
    document.body.appendChild(link);
    link.click();
    link.remove();
    showToast('Card downloaded');
  }

  function calendarHTML() {
    const cursor = state.calendarCursor;
    const year = cursor.getFullYear();
    const month = cursor.getMonth();
    const monthLabel = cursor.toLocaleDateString(undefined, { month: 'long', year: 'numeric' });
    const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
    const todayKey = today();
    const cells = [];

    for (let i = 0; i < firstWeekday; i++) {
      cells.push('<div class="day-cell is-empty" aria-hidden="true"></div>');
    }

    for (let d = 1; d <= daysInMonth; d++) {
      const key = year + '-' + pad2(month + 1) + '-' + pad2(d);
      const completed = Boolean(state.data.progress.days[key]);
      const isToday = key === todayKey;
      const isFuture = key > todayKey;
      const classes = ['day-cell'];
      if (completed) classes.push('is-completed');
      if (isToday) classes.push('is-today');
      if (isFuture) classes.push('is-future');
      const label = E.formatLongDate(key) + (completed ? ', completed' : '') + (isToday ? ', today' : '') + (isFuture ? ', future' : '');
      cells.push(
        '<button class="' + classes.join(' ') + '" data-action="select-day" data-day="' + key + '" aria-label="' + esc(label) + '">' +
        '<span class="day-number">' + d + '</span>' +
        (completed ? '<span class="day-mark" aria-hidden="true">✓</span>' : '') +
        (isToday ? '<span class="today-pip" aria-hidden="true">Today</span>' : '') +
        '</button>'
      );
    }

    while (cells.length % 7 !== 0) cells.push('<div class="day-cell is-empty" aria-hidden="true"></div>');

    return (
      '<section class="page calendar">' +
      '<div class="subhead">' +
      '<button class="icon-btn" data-action="calendar-back" aria-label="Back">←</button>' +
      '<div><p class="eyebrow">Your almanac</p><h2>' + esc(monthLabel) + '</h2></div>' +
      '<div class="month-nav">' +
      '<button class="icon-btn" data-action="prev-month" aria-label="Previous month">‹</button>' +
      '<button class="icon-btn" data-action="next-month" aria-label="Next month">›</button>' +
      '</div>' +
      '</div>' +
      '<div class="calendar-legend"><span><i class="legend-mark is-completed" aria-hidden="true">✓</i> Stamped</span><span><i class="legend-mark is-today" aria-hidden="true"></i> Today</span></div>' +
      '<div class="weekday-row" aria-hidden="true">' +
      ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => '<span>' + d + '</span>').join('') +
      '</div>' +
      '<div class="calendar-grid">' + cells.join('') + '</div>' +
      '<div class="calendar-foot">' +
      calendarFootHTML() +
      (state.selectedDay ? dayDetailHTML() : '<p class="fineprint calendar-hint">Tap a day to see it. Today’s check-in is ready when you are.</p>') +
      '</div>' +
      '</section>'
    );
  }

  function calendarFootHTML() {
    const day = today();
    const done = state.data.progress.days[day];
    return (
      '<div class="today-card">' +
      '<p class="eyebrow">Today</p>' +
      '<h3>' + esc(E.formatLongToday(new Date())) + '</h3>' +
      '<p>' + (done ? 'Today is stamped. Come back tomorrow for a new page.' : 'Three minutes, four stations, one stamp.') + '</p>' +
      '<div class="day-detail-actions">' +
      '<button class="btn btn-primary" data-action="select-day" data-day="' + day + '">' + (done ? 'View today’s result' : 'Begin today’s check-in') + '</button>' +
      (done ? '<button class="btn btn-ghost" data-action="open-page" data-day="' + day + '">View page</button>' : '') +
      '</div>' +
      '</div>'
    );
  }

  function dayDetailHTML() {
    const day = state.selectedDay;
    if (!day) return '';
    const summary = state.data.progress.days[day];
    if (summary) {
      return (
        '<div class="day-card">' +
        '<p class="eyebrow">Almanac page</p>' +
        '<h3>' + esc(E.formatLongDate(day)) + '</h3>' +
        '<p>' + summary.correct + '/' + summary.total + ' correct · ' + formatDuration(summary.elapsedMs) + '</p>' +
        '<div class="day-detail-actions">' +
        '<button class="btn btn-primary" data-action="open-page" data-day="' + day + '">View page</button>' +
        '<button class="btn btn-ghost" data-action="day-result" data-day="' + day + '">View result</button>' +
        '</div>' +
        '</div>'
      );
    }
    if (day === today()) {
      const session = Store.loadSession();
      const inProgress = session && session.date === day;
      return (
        '<div class="day-card">' +
        '<p class="eyebrow">Today</p>' +
        '<h3>' + esc(E.formatLongDate(day)) + '</h3>' +
        '<p>' + (inProgress ? 'You have a check-in in progress.' : 'Today’s check-in is ready.') + '</p>' +
        '<button class="btn btn-primary" data-action="day-start" data-day="' + day + '">' + (inProgress ? 'Resume check-in' : 'Begin today’s check-in') + '</button>' +
        '</div>'
      );
    }
    if (day > today()) {
      return (
        '<div class="day-card">' +
        '<p class="eyebrow">Not yet</p>' +
        '<h3>' + esc(E.formatLongDate(day)) + '</h3>' +
        '<p>This page opens on ' + esc(E.formatLongDate(today())) + '.</p>' +
        '</div>'
      );
    }
    return (
      '<div class="day-card">' +
      '<p class="eyebrow">Closed</p>' +
      '<h3>' + esc(E.formatLongDate(day)) + '</h3>' +
      '<p>This day has passed. The almanac keeps one check-in per day.</p>' +
      '</div>'
    );
  }

  function completedDayList() {
    return Object.keys(state.data.progress.days)
      .map((key) => ({ key, summary: state.data.progress.days[key] }))
      .sort((a, b) => a.key.localeCompare(b.key));
  }

  function lastNDays(count) {
    const keys = [];
    for (let i = count - 1; i >= 0; i--) keys.push(E.shiftDateKey(today(), -i));
    return keys;
  }

  function statsHTML() {
    const days = completedDayList();
    const byKey = Object.fromEntries(days.map((entry) => [entry.key, entry.summary]));
    const totalDays = days.length;
    const streak = currentStreak();
    const longest = state.data.progress.longestStreak || 0;
    const totalCorrect = days.reduce((sum, entry) => sum + entry.summary.correct, 0);
    const totalAnswers = days.reduce((sum, entry) => sum + entry.summary.total, 0);
    const avgAccuracy = totalAnswers ? totalCorrect / totalAnswers : 0;
    const avgTime = totalDays
      ? days.reduce((sum, entry) => sum + entry.summary.elapsedMs, 0) / totalDays
      : 0;

    const last7 = lastNDays(7);
    const last30 = lastNDays(30);
    const last7Summaries = last7.map((key) => byKey[key]).filter(Boolean);
    const last30Summaries = last30.map((key) => byKey[key]).filter(Boolean);
    const last7Correct = last7Summaries.reduce((sum, summary) => sum + summary.correct, 0);
    const last7Answers = last7Summaries.reduce((sum, summary) => sum + summary.total, 0);
    const last7Accuracy = last7Answers ? last7Correct / last7Answers : 0;
    const last7Time = last7Summaries.length
      ? last7Summaries.reduce((sum, summary) => sum + summary.elapsedMs, 0) / last7Summaries.length
      : 0;

    const stations = E.ROUNDS.map((round) => {
      let correct = 0;
      let total = 0;
      days.forEach((entry) => {
        const row = entry.summary.byRound.find((item) => item.id === round.id);
        if (row) {
          correct += row.correct;
          total += row.total;
        }
      });
      return {
        id: round.id,
        short: round.short,
        title: round.title,
        correct,
        total,
        accuracy: total ? correct / total : 0
      };
    });
    const bestStation = stations.filter((station) => station.total > 0)
      .sort((a, b) => b.accuracy - a.accuracy)[0];

    const last14 = lastNDays(14);
    const last14Done = last14.filter((key) => byKey[key]).length;
    const chart = last14.map((key) => {
      const summary = byKey[key];
      const accuracy = summary ? Math.round(summary.accuracy * 100) : 0;
      const height = summary ? 18 + accuracy * 0.82 : 6;
      const classes = ['chart-col'];
      if (summary) classes.push('is-done');
      if (key === today()) classes.push('is-today');
      return '<div class="' + classes.join(' ') + '">' +
        '<div class="chart-track"><span class="chart-fill" style="height:' + height + '%"></span></div>' +
        '<span class="chart-day">' + Number(key.slice(8, 10)) + '</span>' +
        '</div>';
    }).join('');

    const note = totalDays === 0
      ? 'Your first stamp is a small beginning.'
      : streak >= 7
        ? 'A week-long run. The page is filling up.'
        : totalDays >= 30
          ? 'Thirty days stamped. That is a real habit.'
          : 'The calendar remembers every page.';
    const bestText = bestStation
      ? 'Best station so far: ' + bestStation.short + ' at ' + Math.round(bestStation.accuracy * 100) + '%.'
      : 'Finish a few days to see station strengths.';
    const stationRows = stations.map((station) => {
      const percent = station.total ? Math.round(station.accuracy * 100) : 0;
      return '<div class="stats-station">' +
        '<div class="stats-station-head"><span>' + esc(station.short) + '</span><span>' +
        (station.total ? station.correct + '/' + station.total : '—') + '</span></div>' +
        '<div class="bar" aria-hidden="true"><span style="width:' + percent + '%"></span></div>' +
        '</div>';
    }).join('');
    const chartLabel = 'Last 14 days: ' + last14Done + ' stamped days.';
    const weekText = last7Summaries.length
      ? last7Summaries.length + ' of the last 7 days stamped.'
      : 'No stamps in the last 7 days yet.';

    return (
      '<section class="page stats">' +
      '<div class="subhead">' +
      '<button class="icon-btn" data-action="stats-back" aria-label="Back">←</button>' +
      '<div><p class="eyebrow">Your record</p><h2>Stats</h2></div>' +
      '</div>' +
      '<div class="stats-grid">' +
      '<div class="stat"><strong>' + streak + '</strong><span>Day streak</span></div>' +
      '<div class="stat"><strong>' + totalDays + '</strong><span>Days stamped</span></div>' +
      '<div class="stat"><strong>' + Math.round(avgAccuracy * 100) + '%</strong><span>Accuracy</span></div>' +
      '<div class="stat"><strong>' + formatDuration(avgTime) + '</strong><span>Average time</span></div>' +
      '</div>' +
      '<p class="stats-note">' + esc(note) + '</p>' +
      '<section class="card stats-card">' +
      '<div class="stats-card-head"><h3>Last 14 days</h3><span>' + last14Done + ' stamped</span></div>' +
      '<div class="chart" role="img" aria-label="' + esc(chartLabel) + '">' + chart + '</div>' +
      '<div class="chart-legend"><span>Empty</span><span>Some correct</span><span>Strong</span></div>' +
      '</section>' +
      '<section class="card stats-card">' +
      '<h3>By station</h3>' +
      '<div class="stats-breakdown">' + stationRows + '</div>' +
      '<p class="fineprint">' + esc(bestText) + ' Longest run: ' + longest + ' day' + (longest === 1 ? '' : 's') + '.</p>' +
      '</section>' +
      '<section class="card stats-card">' +
      '<h3>This week</h3>' +
      '<div class="week-summary">' +
      '<div><strong>' + last7Summaries.length + '</strong><span>of 7 days</span></div>' +
      '<div><strong>' + Math.round(last7Accuracy * 100) + '%</strong><span>accuracy</span></div>' +
      '<div><strong>' + formatDuration(last7Time) + '</strong><span>avg time</span></div>' +
      '</div>' +
      '<p class="fineprint">' + esc(weekText) + ' Last 30 days: ' + last30Summaries.length + ' stamped.</p>' +
      '</section>' +
      '<div class="actions">' +
      '<button class="btn btn-ghost" data-action="open-calendar">Open calendar</button>' +
      '<button class="btn btn-primary" data-action="stats-home">Back to today</button>' +
      '</div>' +
      '</section>'
    );
  }

  function settingsHTML() {
    const settings = state.data.settings;
    const daysDone = Object.keys(state.data.progress.days).length;
    const durable = Store.isDurable();
    const sizeButton = (value, label) => (
      '<button class="seg' + (settings.textSize === value ? ' is-active' : '') + '" data-action="text-size" data-value="' + value + '" aria-pressed="' + (settings.textSize === value ? 'true' : 'false') + '">' + label + '</button>'
    );
    const stroopButton = (value, label) => (
      '<button class="seg' + (settings.stroopMode === value ? ' is-active' : '') + '" data-action="stroop-mode" data-value="' + value + '" aria-pressed="' + (settings.stroopMode === value ? 'true' : 'false') + '">' + label + '</button>'
    );
    const switchRow = (action, key, title, description) => (
      '<button class="switch-row" data-action="' + action + '" role="switch" aria-checked="' + (settings[key] ? 'true' : 'false') + '">' +
      '<span class="switch-copy"><strong>' + title + '</strong><small>' + description + '</small></span>' +
      '<span class="switch" aria-hidden="true"><span></span></span>' +
      '</button>'
    );
    return (
      '<section class="page settings">' +
      '<div class="subhead">' +
      '<button class="icon-btn" data-action="settings-back" aria-label="Back">←</button>' +
      '<div><p class="eyebrow">Almanac settings</p><h2>Settings</h2></div>' +
      '</div>' +
      '<div class="settings-group">' +
      '<h3>Text size</h3>' +
      '<div class="segmented" role="group" aria-label="Text size">' + sizeButton('large', 'Large') + sizeButton('xlarge', 'Extra large') + '</div>' +
      '<p class="hint">Extra large makes the whole page breathe.</p>' +
      '</div>' +
      '<div class="settings-group">' +
      '<h3>Stroop</h3>' +
      '<div class="segmented" role="group" aria-label="Stroop mode">' + stroopButton('pattern', 'Pattern') + stroopButton('color', 'Color') + '</div>' +
      '<p class="hint">Pattern uses shapes instead of color. Recommended for color-vision differences.</p>' +
      '</div>' +
      '<div class="settings-group">' +
      '<h3>Sound</h3>' +
      switchRow('toggle-sound', 'sound', 'Soft feedback', 'Gentle taps and a stamp when a check-in is complete.') +
      '</div>' +
      '<div class="settings-group">' +
      '<h3>Motion</h3>' +
      switchRow('toggle-motion', 'reduceMotion', 'Reduce motion', 'Calm transitions and no decorative movement.') +
      '</div>' +
      '<div class="settings-group almanac-plus">' +
      '<div class="plus-head"><h3>Almanac+</h3><span class="pill">' + (state.data.almanacUnlocked ? 'Unlocked' : 'One-time unlock') + '</span></div>' +
      (state.data.almanacUnlocked
        ? '<p>Full archive, extra station packs, and printable almanac pages are unlocked on this device.</p>' +
          '<button class="btn btn-ghost" data-action="open-store">Manage store</button>' +
          '<p class="fineprint">Demo unlock is local-only. A real store build would verify receipts and restore entitlements.</p>'
        : '<p>Full archive, extra station packs, and printable almanac pages.</p>' +
          '<button class="btn btn-primary" data-action="open-store">Open store</button>' +
          '<p class="fineprint">Demo only: no payment is taken in this prototype.</p>') +
      '</div>' +
      '<div class="settings-group">' +
      '<h3>Your data</h3>' +
      '<p>' + daysDone + ' stamped day' + (daysDone === 1 ? '' : 's') + ' · longest ' + state.data.progress.longestStreak + '-day streak</p>' +
      (durable ? '' : '<p class="warning">This browser is blocking local storage, so progress will not persist.</p>') +
      '<button class="btn btn-danger" data-action="reset-data">Reset all progress</button>' +
      '</div>' +
      '<div class="settings-group">' +
      '<h3>About</h3>' +
      '<p class="fineprint">The Daily Almanac. One check-in a day. Made for a calmer, sharper pause.</p>' +
      '<a class="btn btn-ghost" href="privacy.html">Privacy policy</a>' +
      '</div>' +
      '</section>'
    );
  }

  function storeHTML() {
    if (state.data.almanacUnlocked) {
      return '<div class="modal-head"><p class="eyebrow">Almanac+</p><h2>Already unlocked</h2><p>This device has the local demo unlock.</p></div>' +
        '<p class="modal-fine">A real store build would verify the receipt and restore the entitlement server-side.</p>' +
        '<div class="modal-actions"><button class="btn btn-ghost" data-action="close-modal">Close</button></div>';
    }
    return '<div class="modal-head"><p class="eyebrow">Almanac+</p><h2>One-time unlock</h2><p>Full archive, extra station packs, and printable almanac pages.</p></div>' +
      '<div class="modal-list">' +
      '<li><strong>Full archive</strong> — every past check-in.</li>' +
      '<li><strong>Extra station packs</strong> — more variety without changing the daily ritual.</li>' +
      '<li><strong>Printable almanac pages</strong> — take the check-in off-screen.</li>' +
      '</div>' +
      '<p class="store-price">$4.99 one-time</p>' +
      '<div class="modal-actions store-actions">' +
      '<button class="btn btn-ghost" data-action="restore-purchases">Restore purchases</button>' +
      '<button class="btn btn-primary" data-action="demo-unlock">Demo unlock</button>' +
      '</div>' +
      '<p class="modal-fine">Demo only. No payment is taken in this prototype. A real launch needs a store provider, receipt validation, and restore handling.</p>';
  }

  function openStore() {
    openModal(storeHTML());
  }

  function demoUnlock() {
    state.data.almanacUnlocked = true;
    Store.saveData(state.data);
    closeModal();
    render();
    showToast('Almanac+ demo unlocked on this device');
  }

  function restorePurchases() {
    if (state.data.almanacUnlocked) {
      openModal('<div class="modal-head"><h2>Almanac+</h2><p>Already unlocked on this device.</p></div>' +
        '<p class="modal-fine">A real store build would verify the receipt and restore the entitlement server-side.</p>' +
        '<div class="modal-actions"><button class="btn btn-ghost" data-action="close-modal">Close</button></div>');
    } else {
      openModal('<div class="modal-head"><h2>Restore purchases</h2><p>No purchase to restore on this device.</p></div>' +
        '<p class="modal-fine">This prototype unlocks locally; a real launch would verify a receipt before restoring.</p>' +
        '<div class="modal-actions"><button class="btn btn-ghost" data-action="close-modal">Close</button></div>');
    }
  }

  let modalSeq = 0;
  let modalReturnFocus = null;

  function openModal(html) {
    const root = $('#modalRoot');
    const titleId = 'modal-title-' + (++modalSeq);
    const titled = html.replace('<h2>', '<h2 id="' + titleId + '">');
    root.innerHTML = '<div class="modal-backdrop" data-action="modal-backdrop"></div><div class="modal" role="dialog" aria-modal="true" aria-labelledby="' + titleId + '">' + titled + '</div>';
    root.hidden = false;
    document.body.classList.add('modal-open');
    modalReturnFocus = document.activeElement;
    root.onkeydown = (event) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        closeModal();
        return;
      }
      if (event.key !== 'Tab') return;
      const focusable = Array.from(root.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'))
        .filter((el) => !el.disabled && el.offsetParent !== null);
      if (!focusable.length) return;
      const first = focusable[0];
      const last = focusable[focusable.length - 1];
      if (event.shiftKey && (document.activeElement === first || !root.contains(document.activeElement))) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && (document.activeElement === last || !root.contains(document.activeElement))) {
        event.preventDefault();
        first.focus();
      }
    };
    const focusable = root.querySelector('button, [href], input, select, textarea');
    if (focusable) focusable.focus();
  }

  function closeModal() {
    const root = $('#modalRoot');
    root.hidden = true;
    root.innerHTML = '';
    root.onkeydown = null;
    document.body.classList.remove('modal-open');
    const target = modalReturnFocus;
    modalReturnFocus = null;
    if (target && document.contains(target) && typeof target.focus === 'function') target.focus();
  }

  function showToast(message) {
    const toast = $('#toast');
    toast.textContent = message;
    toast.classList.add('is-visible');
    window.clearTimeout(state.toastTimer);
    state.toastTimer = window.setTimeout(() => toast.classList.remove('is-visible'), 2400);
  }

  function startSession() {
    const day = today();
    if (state.data.progress.days[day]) {
      state.result = state.data.progress.days[day];
      state.resultContext = 'today';
      state.view = 'results';
      render();
      return;
    }
    const existing = Store.loadSession();
    if (existing && existing.date === day && !state.data.progress.days[day]) {
      state.session = existing;
      state.feedback = null;
      state.view = 'session';
      render();
      return;
    }
    if (existing) Store.clearSession();
    const session = E.generateSession(day, state.data.settings.stroopMode);
    session.index = 0;
    session.answers = [];
    session.startedAt = new Date().toISOString();
    Store.saveSession(session);
    state.session = session;
    state.feedback = null;
    state.view = 'session';
    render();
  }

  function answerQuestion(choiceIndex) {
    if (state.answerLock || !state.session || state.view !== 'session') return;
    if (state.session.index >= TOTAL_QUESTIONS) return;
    const i = state.session.index;
    const q = state.session.questions[i];
    if (choiceIndex < 0 || choiceIndex >= q.options.length) return;
    const correct = choiceIndex === q.correctIndex;
    const shown = state.questionShownAt || Date.now();
    const ms = Math.max(0, Date.now() - shown);
    state.session.answers.push({ choiceIndex: choiceIndex, correct: correct, ms: ms });
    state.session.index = i + 1;
    Store.saveSession(state.session);
    state.answerLock = true;
    state.feedback = { questionIndex: i, selectedIndex: choiceIndex, correct: correct, ms: ms };
    if (correct) Sound.correct(); else Sound.wrong();
    haptic(correct ? 12 : 30);
    render();
    const continueButton = $('#view').querySelector('[data-action="continue-answer"]');
    if (continueButton) continueButton.focus();
  }

  function continueAnswer() {
    if (!state.feedback) return;
    state.feedback = null;
    state.answerLock = false;
    if (state.session.index >= TOTAL_QUESTIONS) {
      completeSession();
      render();
      const viewResult = $('#view').querySelector('[data-action="view-result"]');
      if (viewResult) viewResult.focus();
      return;
    }
    if (state.session.index % QUESTIONS_PER_STATION === 0) {
      state.view = 'session';
      render();
      const nextStation = $('#view').querySelector('[data-action="next-station"]');
      if (nextStation) nextStation.focus();
    } else {
      renderQuestion();
      focusFirstOption();
    }
  }

  function nextStation() {
    if (!state.session) {
      state.view = 'home';
      render();
      return;
    }
    state.feedback = null;
    state.answerLock = false;
    renderQuestion();
    focusFirstOption();
  }

  function focusFirstOption() {
    const option = $('#view').querySelector('.option');
    if (option) option.focus();
  }

  function renderQuestion() {
    state.view = 'session';
    state.feedback = null;
    state.answerLock = false;
    if (!state.session) {
      state.view = 'home';
      render();
      return;
    }
    if (state.session.index >= TOTAL_QUESTIONS) {
      completeSession();
      render();
      return;
    }
    const view = $('#view');
    view.innerHTML = questionHTML();
    updateChrome();
  }

  function completeSession() {
    if (!state.session) return;
    const day = state.session.date;
    if (state.data.progress.days[day]) {
      Store.clearSession();
      state.session = null;
      state.result = state.data.progress.days[day];
      state.resultContext = 'today';
      state.view = 'results';
      return;
    }
    const summary = E.summarizeSession(state.session, state.session.answers, new Date().toISOString());
    summary.perfect = summary.correct === summary.total;
    summary.note = E.resultNote(summary);
    state.data.progress.days[day] = summary;
    const streak = streakThrough(day);
    state.data.progress.lastCompletedDate = day;
    state.data.progress.longestStreak = Math.max(state.data.progress.longestStreak, streak);
    Store.saveData(state.data);
    Store.clearSession();
    state.session = null;
    state.result = summary;
    state.resultContext = 'today';
    state.feedback = null;
    state.answerLock = false;
    state.view = 'results';
    Sound.stamp();
    haptic([20, 40, 60]);
  }

  function updateChrome() {
    $('#topDate').textContent = E.formatLongToday(new Date());
    const daysDone = Object.keys(state.data.progress.days).length;
    const streak = currentStreak();
    const suffix = Store.isDurable() ? 'saved on this device' : 'not saved in this browser';
    $('#footerText').textContent = daysDone
      ? streak + '-day streak · ' + daysDone + ' stamped day' + (daysDone === 1 ? '' : 's') + ' · ' + suffix
      : 'One check-in a day · ' + suffix;
  }

  function openSettings() {
    state.returnView = state.view;
    state.view = 'settings';
    render();
  }

  function openCalendar() {
    state.returnView = state.view;
    const now = new Date();
    state.calendarCursor = new Date(now.getFullYear(), now.getMonth(), 1);
    state.selectedDay = null;
    state.view = 'calendar';
    render();
  }

  function openStats() {
    state.returnView = state.view;
    state.view = 'stats';
    render();
  }

  function selectDay(day) {
    state.selectedDay = day;
    const summary = state.data.progress.days[day];
    if (summary) {
      state.result = summary;
      state.resultContext = 'calendar';
      state.view = 'results';
      render();
      return;
    }
    if (day === today()) {
      const session = Store.loadSession();
      if (session && session.date === day) {
        state.session = session;
        state.view = 'session';
        render();
        return;
      }
    }
    render();
  }

  function openPages() {
    state.returnView = state.view;
    state.view = 'pages';
    render();
  }

  function openPage(day) {
    if (!state.data.progress.days[day]) return;
    state.returnView = state.view;
    state.selectedDay = day;
    state.view = 'almanac';
    render();
    window.scrollTo({ top: 0, behavior: 'auto' });
  }

  function dayStart() {
    const day = state.selectedDay || today();
    if (day !== today()) return;
    if (state.data.progress.days[day]) {
      state.result = state.data.progress.days[day];
      state.resultContext = 'today';
      state.view = 'results';
      render();
      return;
    }
    const session = Store.loadSession();
    if (session && session.date === day && !state.data.progress.days[day]) {
      state.session = session;
      state.view = 'session';
      render();
      return;
    }
    startSession();
  }

  function updateTextSize(value) {
    if (value !== 'large' && value !== 'xlarge') return;
    state.data.settings.textSize = value;
    Store.saveData(state.data);
    applySettings();
    render();
    showToast(value === 'xlarge' ? 'Extra large text on' : 'Large text on');
  }

  function updateStroopMode(value) {
    if (value !== 'pattern' && value !== 'color') return;
    state.data.settings.stroopMode = value;
    Store.saveData(state.data);
    render();
    showToast(value === 'pattern' ? 'Pattern Stroop on' : 'Color Stroop on');
  }

  function toggleSound() {
    state.data.settings.sound = !state.data.settings.sound;
    Store.saveData(state.data);
    applySettings();
    render();
    if (state.data.settings.sound) Sound.correct();
    showToast(state.data.settings.sound ? 'Sound on' : 'Sound off');
  }

  function toggleMotion() {
    state.data.settings.reduceMotion = !state.data.settings.reduceMotion;
    Store.saveData(state.data);
    applySettings();
    render();
    showToast(state.data.settings.reduceMotion ? 'Reduced motion on' : 'Reduced motion off');
  }

  function resetAll() {
    Store.clearAll();
    state.data = Store.loadData();
    state.session = null;
    state.feedback = null;
    state.answerLock = false;
    state.result = null;
    state.selectedDay = null;
    state.view = 'onboarding';
    closeModal();
    render();
    showToast('Progress reset');
  }

  function leaveSession() {
    if (!state.session) {
      state.view = 'home';
      render();
      return;
    }
    openModal(
      '<div class="modal-head"><h2>Leave today’s check-in?</h2><p>Your place will be cleared. You can start a fresh check-in today.</p></div>' +
      '<div class="modal-actions">' +
      '<button class="btn btn-ghost" data-action="close-modal">Keep going</button>' +
      '<button class="btn btn-danger" data-action="confirm-leave">Leave and clear</button>' +
      '</div>'
    );
  }

  function confirmLeave() {
    Store.clearSession();
    state.session = null;
    state.feedback = null;
    state.answerLock = false;
    closeModal();
    state.view = 'home';
    render();
  }

  function howItWorksModal() {
    openModal(
      '<div class="modal-head"><h2>How it works</h2><p>One check-in a day: four stations, five questions each, about three minutes.</p></div>' +
      '<ol class="modal-list">' +
      '<li><strong>Math</strong><p>Quick addition, subtraction, multiplication, and division.</p></li>' +
      '<li><strong>Color &amp; word</strong><p>Ignore the word. Tap the color it is written in.</p></li>' +
      '<li><strong>Clock</strong><p>Read an analog clock and pick the matching digital time.</p></li>' +
      '<li><strong>Calendar</strong><p>Work out the day of the week, or find the date that falls on it.</p></li>' +
      '</ol>' +
      '<p class="modal-fine">Your place saves automatically. A missed day ends the streak but keeps your calendar history.</p>' +
      '<div class="modal-actions"><button class="btn btn-primary" data-action="close-modal">Got it</button></div>'
    );
  }

  const Sound = {
    ctx: null,
    ensure: function () {
      if (!state.data.settings.sound) return null;
      const Ctx = window.AudioContext || window.webkitAudioContext;
      if (!Ctx) return null;
      if (!this.ctx) this.ctx = new Ctx();
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return this.ctx;
    },
    tone: function (freq, duration, type, volume) {
      if (!state.data.settings.sound) return;
      const ctx = this.ensure();
      if (!ctx) return;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type || 'sine';
      osc.frequency.value = freq;
      gain.gain.value = volume || 0.025;
      osc.connect(gain);
      gain.connect(ctx.destination);
      const now = ctx.currentTime;
      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.exponentialRampToValueAtTime(volume || 0.025, now + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);
      osc.start(now);
      osc.stop(now + duration + 0.02);
    },
    correct: function () {
      this.tone(660, 0.07, 'sine', 0.022);
      window.setTimeout(() => this.tone(880, 0.09, 'sine', 0.018), 65);
    },
    wrong: function () {
      this.tone(220, 0.12, 'triangle', 0.018);
    },
    stamp: function () {
      this.tone(180, 0.18, 'sine', 0.028);
      window.setTimeout(() => this.tone(120, 0.24, 'triangle', 0.018), 90);
    }
  };

  function handleClick(event) {
    const target = event.target.closest('[data-action]');
    if (!target) return;
    const action = target.dataset.action;

    if (action === 'answer') {
      answerQuestion(Number(target.dataset.index));
      return;
    }
    if (action === 'modal-backdrop') {
      closeModal();
      return;
    }
    if (action === 'close-modal') {
      closeModal();
      return;
    }
    if (action === 'begin-first') {
      state.data.onboarded = true;
      Store.saveData(state.data);
      startSession();
      return;
    }
    if (action === 'explore-home') {
      state.data.onboarded = true;
      Store.saveData(state.data);
      state.view = 'home';
      render();
      return;
    }
    if (action === 'begin') {
      startSession();
      return;
    }
    if (action === 'resume') {
      const existing = Store.loadSession();
      if (existing && existing.date === today() && !state.data.progress.days[today()]) {
        state.session = existing;
        state.view = 'session';
        render();
      } else {
        startSession();
      }
      return;
    }
    if (action === 'continue-answer') {
      continueAnswer();
      return;
    }
    if (action === 'next-station') {
      nextStation();
      return;
    }
    if (action === 'quit-session') {
      leaveSession();
      return;
    }
    if (action === 'confirm-leave') {
      confirmLeave();
      return;
    }
    if (action === 'open-settings') {
      openSettings();
      return;
    }
    if (action === 'settings-back') {
      state.view = state.returnView || 'home';
      render();
      return;
    }
    if (action === 'open-calendar') {
      openCalendar();
      return;
    }
    if (action === 'open-stats') {
      openStats();
      return;
    }
    if (action === 'stats-back') {
      state.view = state.returnView || 'home';
      render();
      return;
    }
    if (action === 'stats-home') {
      state.view = 'home';
      render();
      return;
    }
    if (action === 'share-result') {
      shareResult();
      return;
    }
    if (action === 'share-card') {
      openShareCard();
      return;
    }
    if (action === 'download-share-card') {
      downloadShareCard();
      return;
    }
    if (action === 'calendar-back') {
      if (state.result && state.result.date !== today()) {
        state.view = 'calendar';
        state.selectedDay = state.result.date;
        render();
      } else {
        state.view = state.returnView || 'home';
        render();
      }
      return;
    }
    if (action === 'prev-month') {
      state.calendarCursor = new Date(state.calendarCursor.getFullYear(), state.calendarCursor.getMonth() - 1, 1);
      state.selectedDay = null;
      render();
      return;
    }
    if (action === 'next-month') {
      state.calendarCursor = new Date(state.calendarCursor.getFullYear(), state.calendarCursor.getMonth() + 1, 1);
      state.selectedDay = null;
      render();
      return;
    }
    if (action === 'select-day') {
      selectDay(target.dataset.day);
      return;
    }
    if (action === 'day-start') {
      dayStart();
      return;
    }
    if (action === 'day-result') {
      const summary = state.data.progress.days[target.dataset.day];
      if (summary) {
        state.result = summary;
        state.resultContext = 'calendar';
        state.view = 'results';
        render();
      }
      return;
    }
    if (action === 'view-result') {
      const summary = state.data.progress.days[today()];
      if (summary) {
        state.result = summary;
        state.resultContext = 'today';
        state.view = 'results';
        render();
      }
      return;
    }
    if (action === 'view-page') {
      openPage(state.result.date);
      return;
    }
    if (action === 'open-page') {
      openPage(target.dataset.day);
      return;
    }
    if (action === 'open-pages') {
      openPages();
      return;
    }
    if (action === 'pages-back') {
      state.view = state.returnView || 'home';
      render();
      return;
    }
    if (action === 'print-page') {
      window.print();
      return;
    }
    if (action === 'almanac-back') {
      state.view = state.returnView || 'results';
      render();
      return;
    }
    if (action === 'result-home') {
      state.view = 'home';
      render();
      return;
    }
    if (action === 'text-size') {
      updateTextSize(target.dataset.value);
      return;
    }
    if (action === 'stroop-mode') {
      updateStroopMode(target.dataset.value);
      return;
    }
    if (action === 'toggle-sound') {
      toggleSound();
      return;
    }
    if (action === 'toggle-motion') {
      toggleMotion();
      return;
    }
    if (action === 'open-store') {
      openStore();
      return;
    }
    if (action === 'demo-unlock') {
      demoUnlock();
      return;
    }
    if (action === 'restore-purchases') {
      restorePurchases();
      return;
    }
    if (action === 'reset-data') {
      openModal(
        '<div class="modal-head"><h2>Reset all progress?</h2><p>This removes every stamped day, your streak, and all settings. It cannot be undone.</p></div>' +
        '<div class="modal-actions">' +
        '<button class="btn btn-ghost" data-action="close-modal">Cancel</button>' +
        '<button class="btn btn-danger" data-action="confirm-reset">Reset everything</button>' +
        '</div>'
      );
      return;
    }
    if (action === 'confirm-reset') {
      resetAll();
      return;
    }
    if (action === 'how-it-works') {
      howItWorksModal();
      return;
    }
  }

  function init() {
    if ('serviceWorker' in navigator && location.protocol !== 'file:') {
      window.addEventListener('load', () => {
        navigator.serviceWorker.register('sw.js').catch(() => {});
      });
    }

    const shell = document.getElementById('app');
    if (!shell) return;
    applySettings();

    const day = today();
    const saved = Store.loadSession();
    if (saved && saved.date === day && !state.data.progress.days[day]) {
      state.session = saved;
      if (saved.index >= TOTAL_QUESTIONS) {
        completeSession();
      } else {
        state.view = 'session';
      }
    } else if (saved) {
      Store.clearSession();
    }

    if (state.view === 'home' && !state.data.onboarded) {
      state.view = 'onboarding';
    }

    render();
    updateChrome();

    document.addEventListener('click', handleClick);
    document.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') closeModal();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.hidden) return;
      const current = today();
      if (state.session && state.session.date !== current) {
        Store.clearSession();
        state.session = null;
        state.feedback = null;
        state.answerLock = false;
        state.view = 'home';
        render();
      }
    });
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();