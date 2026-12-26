(function () {
  'use strict';
  const TR = window.TR;
  const $ = (sel, root) => (root || document).querySelector(sel);
  const $$ = (sel, root) => Array.from((root || document).querySelectorAll(sel));

  const DIFF_LABEL = { easy: 'Easy', medium: 'Medium', hard: 'Hard', custom: 'Custom' };
  const VIEWS = ['home', 'test', 'results', 'stats'];

  let settings = TR.storage.getSettings();
  let history = TR.storage.getHistory();
  let currentView = null;
  let pendingIntent = null;
  let lastResult = null;
  let lastPrevBest;
  let statsFilter = 'all';
  let statsRows = 15;

  const esc = (s) =>
    String(s).replace(
      /[&<>"']/g,
      (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]
    );
  const fmtPct = (v) => String(Math.round(v * 10) / 10);
  const fmtWpm = (v) => String(Math.round(v));
  const dateFmt = new Intl.DateTimeFormat(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  });
  const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric' });
  const fmtDate = (iso) => {
    try {
      return dateFmt.format(new Date(iso));
    } catch (e) {
      return '';
    }
  };
  function fmtDuration(sec) {
    sec = Math.round(sec);
    if (sec < 60) return sec + 's';
    const h = Math.floor(sec / 3600),
      m = Math.floor((sec % 3600) / 60),
      s = sec % 60;
    return h ? h + 'h ' + m + 'm' : m + 'm ' + (s < 10 ? '0' : '') + s + 's';
  }
  function relDay(iso) {
    const d = new Date(iso);
    const start = (x) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
    const days = Math.round((start(new Date()) - start(d)) / 86400000);
    if (days <= 0) return 'today';
    if (days === 1) return 'yesterday';
    if (days < 7) return days + ' days ago';
    return 'on ' + shortDate.format(d);
  }

  function normTyped(v) {
    return v
      .replace(/[\r\n\t\u00A0]/g, ' ')
      .replace(/[\u2018\u2019\u201A\u2032]/g, "'")
      .replace(/[\u201C\u201D\u201E\u2033]/g, '"')
      .replace(/[\u2013\u2014\u2212]/g, '-')
      .replace(/\u2026/g, '...');
  }
  let toastTimer;
  function toast(msg) {
    const t = $('#toast');
    t.textContent = msg;
    t.classList.add('show');
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => t.classList.remove('show'), 2200);
  }
  function countUp(el, value, decimals, suffixHTML) {
    const dur = 700,
      t0 = performance.now();
    const p = Math.pow(10, decimals || 0);
    function frame(now) {
      const k = Math.min(1, (now - t0) / dur);
      const eased = 1 - Math.pow(1 - k, 3);
      el.innerHTML = String(Math.round(value * eased * p) / p) + (suffixHTML || '');
      if (k < 1) requestAnimationFrame(frame);
    }
    requestAnimationFrame(frame);
  }

  function go(name) {
    const hash = name === 'home' ? '#/' : '#/' + name;
    if (
      location.hash === hash ||
      (name === 'home' && (location.hash === '' || location.hash === '#'))
    )
      route();
    else location.hash = hash;
  }

  function route() {
    let name = location.hash.replace(/^#\/?/, '') || 'home';
    if (VIEWS.indexOf(name) === -1) name = 'home';
    if (name === 'results' && !lastResult) {
      lastResult = history[0] || null;
      lastPrevBest = undefined;
      if (!lastResult) {
        window.history.replaceState(null, '', '#/');
        name = 'home';
      }
    }
    if (currentView === 'test' && name !== 'test') abortTest();
    currentView = name;

    $$('.view').forEach((v) => v.classList.toggle('is-active', v.dataset.view === name));
    $$('[data-nav]').forEach((a) => {
      const active = a.dataset.nav === name || (name === 'results' && a.dataset.nav === 'test');
      a.classList.toggle('active', active);
      if (active) a.setAttribute('aria-current', 'page');
      else a.removeAttribute('aria-current');
    });
    window.scrollTo(0, 0);

    if (name === 'home') renderHome();
    if (name === 'test') {
      const intent = pendingIntent || { fresh: true, auto: false };
      pendingIntent = null;
      prepare(intent);
    }
    if (name === 'results') renderResults();
    if (name === 'stats') renderStats();
  }

  function renderHome() {
    const sum = TR.metrics.summarize(history);
    $('#homeTestsPill').textContent =
      (sum ? sum.count : 0) + (sum && sum.count === 1 ? ' test' : ' tests');
    const box = $('#homeRecord');
    if (!sum) {
      box.innerHTML =
        '<div class="record-empty"><div class="ghost-num">— —</div>' +
        '<p>No tests yet. Your best WPM and accuracy will appear here after your first run.</p></div>';
      return;
    }
    const b = sum.best;
    box.innerHTML =
      '<div class="record-best"><b>' +
      fmtWpm(b.wpm) +
      '</b><span>WPM</span></div>' +
      '<p class="record-sub">Personal best · ' +
      esc(DIFF_LABEL[b.difficulty] || b.difficulty) +
      ' · ' +
      esc(b.duration) +
      's · set ' +
      relDay(b.date) +
      '</p>' +
      '<div class="record-grid">' +
      '<div><span>Best-run accuracy</span><b>' +
      fmtPct(b.accuracy) +
      '%</b></div>' +
      '<div><span>Avg accuracy</span><b>' +
      fmtPct(sum.avgAccuracy) +
      '%</b></div>' +
      '<div><span>Avg speed</span><b>' +
      Math.round(sum.avgWpm * 10) / 10 +
      '</b></div>' +
      '<div><span>Last test</span><b>' +
      fmtWpm(sum.last.wpm) +
      ' <small class="muted">WPM</small></b></div>' +
      '</div>';
  }

  const box = $('#typingBox');
  const textEl = $('#typingText');
  const caret = $('#caret');
  const input = $('#typingInput');

  const T = {
    phase: 'idle',
    target: '',
    typed: '',
    chars: [],
    difficulty: settings.difficulty,
    duration: settings.duration,
    startAt: 0,
    keys: 0,
    correctKeys: 0,
    errorKeys: 0,
    samples: [],
    nextSample: 1,
    sampleErrBase: 0,
    timer: null,
    cd: [],
    shift: -1
  };

  function elapsed() {
    return T.phase === 'running' ? (performance.now() - T.startAt) / 1000 : 0;
  }

  function setPhase(p) {
    T.phase = p;
    box.dataset.phase = p;
    const hint = $('#typeHint');
    if (p === 'idle')
      hint.textContent = 'Press Start or any key — a 3-second countdown runs first.';
    else if (p === 'countdown') hint.textContent = 'Get ready…';
    else if (p === 'ready')
      hint.textContent = 'Start typing — the timer begins on your first keystroke.';
  }

  function loadText(fresh) {
    if (!fresh && T.target) return true;
    if (T.difficulty === 'custom') {
      const txt = TR.texts.normalize(settings.customText);
      if (txt.length < 10) {
        openCustomDialog();
        return false;
      }
      T.target = txt;
    } else {
      T.target = TR.texts.generate(T.difficulty);
    }
    return true;
  }

  function buildSpans(text) {
    const frag = document.createDocumentFragment();
    let word = null;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (!word) {
        word = document.createElement('span');
        word.className = 'word';
      }
      const s = document.createElement('span');
      s.className = ch === ' ' ? 'ch sp' : 'ch';
      s.textContent = ch;
      word.appendChild(s);
      T.chars.push(s);
      if (ch === ' ') {
        frag.appendChild(word);
        word = null;
      }
    }
    if (word) frag.appendChild(word);
    return frag;
  }

  function renderText() {
    T.chars = [];
    textEl.textContent = '';
    textEl.appendChild(buildSpans(T.target));
    T.shift = -1;
    paint(0, 1);
    placeCaret();
  }

  function extendText() {
    const chunk = TR.texts.generate(T.difficulty, T.difficulty === 'easy' ? 160 : 1);
    const add = ' ' + chunk;
    T.target += add;
    textEl.appendChild(buildSpans(add));
  }

  function paintOne(i) {
    const s = T.chars[i];
    if (!s) return;
    let c = T.target[i] === ' ' ? 'ch sp' : 'ch';
    if (i < T.typed.length) c += T.typed[i] === T.target[i] ? ' ok' : ' bad';
    else if (i === T.typed.length) c += ' cur';
    if (s.className !== c) s.className = c;
  }
  function paint(from, to) {
    for (let i = from; i <= to && i < T.chars.length; i++) paintOne(i);
  }

  function placeCaret() {
    if (!T.chars.length) return;
    const cs = getComputedStyle(textEl);
    const lh = parseFloat(cs.lineHeight) || parseFloat(cs.fontSize) * 1.8 || 40;
    const i = T.typed.length;
    let s = T.chars[i],
      x,
      y,
      hgt;
    if (s) {
      x = s.offsetLeft;
      y = s.offsetTop;
      hgt = s.offsetHeight;
    } else {
      const last = T.chars[T.chars.length - 1];
      x = last.offsetLeft + last.offsetWidth;
      y = last.offsetTop;
      hgt = last.offsetHeight;
    }
    const line = Math.floor((y + hgt / 2) / lh);
    const shift = Math.max(0, line - 1) * lh;
    if (shift !== T.shift) {
      T.shift = shift;
      textEl.style.transform = 'translateY(' + -shift + 'px)';
    }
    const ch = caret.offsetHeight || hgt;
    caret.style.transform = 'translate(' + (x - 1) + 'px,' + (y - shift + (hgt - ch) / 2) + 'px)';
    keyboardHint();
  }

  function resetCounters() {
    T.typed = '';
    T.keys = T.correctKeys = T.errorKeys = 0;
    T.samples = [];
    T.nextSample = 1;
    T.sampleErrBase = 0;
    input.value = '';
  }

  function clearTimers() {
    clearInterval(T.timer);
    T.timer = null;
    T.cd.forEach(clearTimeout);
    T.cd = [];
  }

  function abortTest() {
    clearTimers();
    if (T.phase !== 'finished') setPhase('idle');
    input.blur();
  }

  function prepare(intent) {
    clearTimers();
    T.difficulty = settings.difficulty;
    T.duration = settings.duration;
    syncControls();
    if (!loadText(intent.fresh)) {
      setPhase('idle');
      return;
    }
    resetCounters();
    renderText();
    updateHud();
    if (!settings.countdown) {
      setPhase('ready');
      focusInput();
    } else if (intent.auto) startCountdown();
    else setPhase('idle');
  }

  function startCountdown() {
    clearTimers();
    if (!settings.countdown) {
      input.value = '';
      setPhase('ready');
      focusInput();
      return;
    }
    setPhase('countdown');
    focusInput();
    const num = $('#countNum');
    const steps = ['3', '2', '1', 'GO'];
    steps.forEach((label, k) => {
      T.cd.push(
        setTimeout(() => {
          num.textContent = label;
          num.classList.remove('pop');
          void num.offsetWidth;
          num.classList.add('pop');
          if (label === 'GO') TR.sound.go();
          else TR.sound.tick();
        }, k * 800)
      );
    });
    T.cd.push(
      setTimeout(
        () => {
          input.value = '';
          setPhase('ready');
          focusInput();
        },
        steps.length * 800 - 250
      )
    );
  }

  function focusInput() {
    if (currentView !== 'test') return;
    try {
      input.focus({ preventScroll: true });
    } catch (e) {
      input.focus();
    }
  }

  function startRunning() {
    setPhase('running');
    T.startAt = performance.now();
    T.timer = setInterval(tick, 100);
  }

  function catchUpSamples(e) {
    const limit = Math.min(e, T.duration);
    while (T.nextSample <= limit) {
      pushSample(T.nextSample);
      T.nextSample++;
    }
  }
  function pushSample(t) {
    const c = TR.metrics.charCounts(T.target, T.typed);
    T.samples.push({
      t: t,
      wpm: TR.metrics.wpm(c.correct, t),
      raw: TR.metrics.wpm(c.total, t),
      err: T.errorKeys - T.sampleErrBase
    });
    T.sampleErrBase = T.errorKeys;
  }

  function tick() {
    if (T.phase !== 'running') return;
    const e = elapsed();
    catchUpSamples(e);
    if (e >= T.duration) {
      finish();
      return;
    }
    updateHud();
  }

  function onInput() {
    if (T.phase === 'idle') {
      input.value = '';
      if (settings.countdown) startCountdown();
      return;
    }
    if (T.phase !== 'ready' && T.phase !== 'running') {
      input.value = T.typed;
      return;
    }
    if (T.phase === 'running') {
      const e = elapsed();
      catchUpSamples(e);
      if (e >= T.duration) {
        input.value = T.typed;
        finish();
        return;
      }
    }

    let val = normTyped(input.value);
    if (val.length > T.target.length) val = val.slice(0, T.target.length);
    const old = T.typed;
    const m = Math.min(old.length, val.length);
    let p = 0;
    while (p < m && old[p] === val[p]) p++;
    if (p === old.length && p === val.length) {
      if (input.value !== val) input.value = val;
      return;
    }

    if (T.phase === 'ready') startRunning();

    const added = val.slice(p);
    let lastOk = true;
    for (let k = 0; k < added.length; k++) {
      const ok = added[k] === T.target[p + k];
      T.keys++;
      if (ok) T.correctKeys++;
      else T.errorKeys++;
      lastOk = ok;
      flashKey(added[k], ok);
    }
    if (added.length) {
      if (lastOk) TR.sound.key();
      else TR.sound.error();
    } else TR.sound.key();

    T.typed = val;
    if (input.value !== val) input.value = val;

    if (T.difficulty !== 'custom' && T.target.length - val.length < 120) extendText();
    paint(p, Math.max(old.length, val.length) + 1);
    placeCaret();
    updateHud();

    if (val.length >= T.target.length) finish();
  }

  function updateHud() {
    const running = T.phase === 'running';
    const e = elapsed();
    const left = running ? Math.max(0, T.duration - e) : T.duration;
    $('#hudTime').textContent = String(Math.ceil(left - 1e-6));
    $('.hud-time').classList.toggle('low', running && left <= 5);
    $('#timebar').style.transform = 'scaleX(' + left / T.duration + ')';

    const c = TR.metrics.charCounts(T.target, T.typed);
    $('#hudWpm').textContent = running ? fmtWpm(TR.metrics.wpm(c.correct, Math.max(e, 1))) : '0';
    $('#hudAcc').textContent = T.keys
      ? fmtPct(TR.metrics.accuracy(T.correctKeys, T.keys)) + '%'
      : '–';
    $('#hudErr').textContent = String(T.errorKeys);
    if (T.difficulty === 'custom') {
      $('#hudProgLabel').textContent = 'Progress';
      $('#hudProg').textContent = Math.floor((T.typed.length / T.target.length) * 100) + '%';
    } else {
      $('#hudProgLabel').textContent = 'Characters';
      $('#hudProg').textContent = String(T.typed.length);
    }
  }

  function finish() {
    if (T.phase !== 'running') return;
    const e = Math.min(elapsed(), T.duration);
    clearTimers();
    catchUpSamples(e);
    const lastT = T.samples.length ? T.samples[T.samples.length - 1].t : 0;
    if (e - lastT >= 0.25 || !T.samples.length) pushSample(Math.max(0.1, Math.round(e * 10) / 10));
    setPhase('finished');
    input.blur();

    const secs = Math.max(e, 0.1);
    const c = TR.metrics.charCounts(T.target, T.typed);
    const R = TR.metrics.round;
    const result = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      date: new Date().toISOString(),
      difficulty: T.difficulty,
      duration: T.duration,
      elapsed: R(secs, 2),
      wpm: R(TR.metrics.wpm(c.correct, secs), 2),
      raw: R(TR.metrics.wpm(c.total, secs), 2),
      accuracy: R(TR.metrics.accuracy(T.correctKeys, T.keys), 2),
      correct: c.correct,
      incorrect: c.incorrect,
      total: c.total,
      keystrokes: T.keys,
      errors: T.errorKeys,
      completed: T.typed.length >= T.target.length,
      samples: T.samples.map((s) => [s.t, R(s.wpm, 1), R(s.raw, 1), s.err])
    };
    const prev = TR.metrics.summarize(history);
    lastPrevBest = prev ? prev.bestWpm : null;
    history = TR.storage.addResult(result);
    lastResult = result;
    TR.sound.finish();
    go('results');
  }

  const KB_ROWS = [
    ['`', '1', '2', '3', '4', '5', '6', '7', '8', '9', '0', '-', '='],
    ['q', 'w', 'e', 'r', 't', 'y', 'u', 'i', 'o', 'p', '[', ']', '\\'],
    ['a', 's', 'd', 'f', 'g', 'h', 'j', 'k', 'l', ';', "'"],
    ['shift', 'z', 'x', 'c', 'v', 'b', 'n', 'm', ',', '.', '/', 'shift'],
    [' ']
  ];
  const SHIFTED = {
    '~': '`',
    '!': '1',
    '@': '2',
    '#': '3',
    $: '4',
    '%': '5',
    '^': '6',
    '&': '7',
    '*': '8',
    '(': '9',
    ')': '0',
    _: '-',
    '+': '=',
    '{': '[',
    '}': ']',
    '|': '\\',
    ':': ';',
    '"': "'",
    '<': ',',
    '>': '.',
    '?': '/'
  };
  const keyEls = {};
  const shiftEls = [];
  const flashTimers = new Map();
  function buildKeyboard() {
    const kb = $('#keyboard');
    KB_ROWS.forEach((row) => {
      const r = document.createElement('div');
      r.className = 'kb-row';
      row.forEach((k) => {
        const el = document.createElement('div');
        el.className = 'key' + (k === 'shift' ? ' wide' : k === ' ' ? ' space' : '');
        el.textContent = k === ' ' ? 'space' : k;
        if (k === 'shift') shiftEls.push(el);
        else keyEls[k] = el;
        r.appendChild(el);
      });
      kb.appendChild(r);
    });
  }
  function keyFor(ch) {
    if (!ch) return { key: null, shift: false };
    if (SHIFTED[ch]) return { key: SHIFTED[ch], shift: true };
    const lower = ch.toLowerCase();
    return { key: lower, shift: ch !== lower };
  }
  function flash(el, cls) {
    if (!el) return;
    el.classList.remove('hit', 'miss');
    void el.offsetWidth;
    el.classList.add(cls);
    clearTimeout(flashTimers.get(el));
    flashTimers.set(
      el,
      setTimeout(() => el.classList.remove(cls), 140)
    );
  }
  function flashKey(ch, ok) {
    const k = keyFor(ch);
    flash(keyEls[k.key], ok ? 'hit' : 'miss');
    if (k.shift) shiftEls.forEach((el) => flash(el, ok ? 'hit' : 'miss'));
  }
  let hinted = [];
  function keyboardHint() {
    hinted.forEach((el) => el.classList.remove('next'));
    hinted = [];
    if (T.phase === 'finished') return;
    const k = keyFor(T.target[T.typed.length]);
    if (keyEls[k.key]) hinted.push(keyEls[k.key]);
    if (k.shift) hinted = hinted.concat(shiftEls);
    hinted.forEach((el) => el.classList.add('next'));
  }

  function renderResults() {
    const r = lastResult;
    if (!r) return;
    $('#resultsMode').textContent =
      (DIFF_LABEL[r.difficulty] || r.difficulty) +
      ' · ' +
      r.duration +
      's limit · ' +
      fmtDate(r.date) +
      (r.completed ? ' · text completed' : '');
    countUp($('#rWpm'), Math.round(r.wpm), 0);
    $('#rRaw').textContent = 'Raw ' + fmtWpm(r.raw) + ' WPM';
    countUp($('#rAcc'), Math.round(r.accuracy * 10) / 10, 1, '<small>%</small>');
    $('#rKeys').textContent =
      r.keystrokes + ' keystrokes · ' + r.errors + (r.errors === 1 ? ' error' : ' errors');
    $('#rCorrect').textContent = r.correct;
    $('#rIncorrect').textContent = r.incorrect;
    $('#rTotal').textContent = r.total;
    $('#rDuration').textContent = r.elapsed.toFixed(1) + 's';

    const badge = $('#pbBadge');
    badge.classList.remove('info');
    if (lastPrevBest === undefined) badge.hidden = true;
    else if (lastPrevBest === null) {
      badge.hidden = false;
      badge.classList.add('info');
      $('#pbText').textContent = 'First test recorded';
    } else if (r.wpm > lastPrevBest) {
      badge.hidden = false;
      $('#pbText').textContent =
        'New personal best! +' + Math.round((r.wpm - lastPrevBest) * 10) / 10 + ' WPM';
    } else badge.hidden = true;

    const samples = (r.samples || []).map((s) => ({ t: s[0], wpm: s[1], raw: s[2], err: s[3] }));
    TR.charts.line($('#resultChart'), {
      ariaLabel: 'Words per minute over the course of the test',
      empty: 'No per-second data was saved for this test.',
      series: samples.length
        ? [
            { name: 'WPM', colorVar: '--chart-1', data: samples.map((s) => s.wpm) },
            {
              name: 'Raw WPM',
              colorVar: '--chart-2',
              dashed: true,
              data: samples.map((s) => s.raw)
            }
          ]
        : [],
      xLabel: (i) => samples[i].t + 's',
      extra: (i) =>
        samples[i].err + (samples[i].err === 1 ? ' error' : ' errors') + ' in this interval'
    });
  }

  function renderStats() {
    $$('#statsFilter button').forEach((b) =>
      b.setAttribute('aria-checked', String(b.dataset.filter === statsFilter))
    );
    const body = $('#statsBody');
    if (!history.length) {
      $('#statsFilter').hidden = true;
      body.innerHTML =
        '<div class="stats-empty"><svg viewBox="0 0 24 24"><path d="M3 20h18M6 16v-4M11 16V8M16 16v-6M21 4l-5 5-4-3-6 6"/></svg>' +
        '<h2>No results yet</h2><p>Complete your first typing test and your speed, accuracy and progress charts will show up here.</p>' +
        '<button class="btn btn-primary" type="button" data-action="start">Start Typing Test</button></div>';
      return;
    }
    $('#statsFilter').hidden = false;
    const list =
      statsFilter === 'all' ? history : history.filter((r) => r.difficulty === statsFilter);
    if (!list.length) {
      body.innerHTML =
        '<div class="stats-empty"><h2>No ' +
        esc(DIFF_LABEL[statsFilter]) +
        ' tests yet</h2>' +
        '<p>Switch the filter or take a ' +
        esc(DIFF_LABEL[statsFilter]) +
        ' test to see stats for it.</p>' +
        '<button class="btn btn-primary" type="button" data-action="start-filter">Take a ' +
        esc(DIFF_LABEL[statsFilter]) +
        ' test</button></div>';
      return;
    }
    const sum = TR.metrics.summarize(list);
    const tile = (label, value, d, hl) =>
      '<div class="tile' +
      (hl ? ' hl' : '') +
      '" style="--d:' +
      d +
      '"><span>' +
      label +
      '</span><b>' +
      value +
      '</b></div>';
    const chrono = list.slice(0, 50).reverse();
    const offset = list.length - chrono.length;

    let html =
      '<div class="tiles">' +
      tile('Personal best', fmtWpm(sum.bestWpm) + '<small>WPM</small>', 0, true) +
      tile('Average speed', Math.round(sum.avgWpm * 10) / 10 + '<small>WPM</small>', 1) +
      tile('Avg accuracy', fmtPct(sum.avgAccuracy) + '<small>%</small>', 2) +
      tile('Best accuracy', fmtPct(sum.bestAccuracy) + '<small>%</small>', 3) +
      tile('Tests taken', sum.count, 4) +
      tile('Time typing', fmtDuration(sum.totalTime), 5) +
      '</div>' +
      '<div class="chart-pair">' +
      '<div class="panel"><div class="panel-head"><h2>Progress</h2><span class="muted small">WPM per test' +
      (list.length > 50 ? ', last 50' : '') +
      '</span></div><div class="chart-host" id="progressChart"></div></div>' +
      '<div class="panel"><div class="panel-head"><h2>Accuracy history</h2><span class="muted small">Accuracy per test' +
      (list.length > 50 ? ', last 50' : '') +
      '</span></div><div class="chart-host" id="accuracyChart"></div></div>' +
      '</div>' +
      '<div class="panel"><div class="panel-head"><h2>Previous results</h2><span class="muted small">' +
      list.length +
      (list.length === 1 ? ' test' : ' tests') +
      ', newest first</span></div>' +
      '<div class="table-wrap"><table><thead><tr><th>Date</th><th>Mode</th><th class="num">WPM</th><th class="num">Raw</th><th class="num">Accuracy</th><th class="num">Correct</th><th class="num">Incorrect</th><th class="num">Duration</th></tr></thead><tbody>';
    list.slice(0, statsRows).forEach((r) => {
      const best = r === sum.best;
      html +=
        '<tr><td>' +
        esc(fmtDate(r.date)) +
        '</td><td>' +
        esc(DIFF_LABEL[r.difficulty] || r.difficulty) +
        ' · ' +
        esc(r.duration) +
        's</td>' +
        '<td class="num"><b>' +
        fmtWpm(r.wpm) +
        '</b>' +
        (best ? '<span class="best-star" title="Personal best">★</span>' : '') +
        '</td>' +
        '<td class="num">' +
        fmtWpm(r.raw) +
        '</td><td class="num">' +
        fmtPct(r.accuracy) +
        '%</td>' +
        '<td class="num">' +
        esc(r.correct) +
        '</td><td class="num">' +
        esc(r.incorrect) +
        '</td><td class="num">' +
        Number(r.elapsed).toFixed(1) +
        's</td></tr>';
    });
    html +=
      '</tbody></table></div><div class="table-foot">' +
      (list.length > statsRows
        ? '<button class="btn btn-ghost" type="button" data-action="more">Show more</button>'
        : '<span class="muted small">Showing all results</span>') +
      '<button class="btn btn-danger" type="button" data-action="clear">Clear history</button></div></div>';
    body.innerHTML = html;

    const label = (i, isTick) => {
      const r = chrono[i];
      return isTick
        ? '#' + (offset + i + 1)
        : 'Test #' + (offset + i + 1) + ' · ' + shortDate.format(new Date(r.date));
    };
    const extra = (i) =>
      esc(DIFF_LABEL[chrono[i].difficulty] || '') + ' · ' + chrono[i].duration + 's';
    TR.charts.line($('#progressChart'), {
      ariaLabel: 'Words per minute for each test',
      series: [
        { name: 'WPM', colorVar: '--chart-1', data: chrono.map((r) => r.wpm) },
        { name: 'Raw WPM', colorVar: '--chart-2', dashed: true, data: chrono.map((r) => r.raw) }
      ],
      xLabel: label,
      extra: extra
    });
    TR.charts.line($('#accuracyChart'), {
      ariaLabel: 'Accuracy for each test',
      series: [{ name: 'Accuracy', colorVar: '--chart-1', data: chrono.map((r) => r.accuracy) }],
      yMin: (min) => Math.max(0, Math.floor((min - 5) / 10) * 10),
      yMax: 100,
      unit: '%',
      decimals: 1,
      xLabel: label,
      extra: extra
    });
  }

  function syncControls() {
    $$('#difficultySeg button').forEach((b) =>
      b.setAttribute('aria-checked', String(b.dataset.difficulty === settings.difficulty))
    );
    $$('#durationSeg button').forEach((b) =>
      b.setAttribute('aria-checked', String(Number(b.dataset.duration) === settings.duration))
    );
    $('#countdownToggle').checked = !!settings.countdown;
    $('#newTextLabel').textContent =
      settings.difficulty === 'custom' ? 'Edit custom text' : 'New paragraph';
  }

  function startTest(intent) {
    pendingIntent = intent || { fresh: true, auto: true };
    go('test');
  }

  function newParagraph() {
    if (settings.difficulty === 'custom') openCustomDialog();
    else prepare({ fresh: true, auto: true });
  }

  const customDialog = $('#customDialog');
  const customText = $('#customText');
  function openCustomDialog() {
    clearTimers();
    if (T.phase === 'running' || T.phase === 'countdown') setPhase('idle');
    customText.value = settings.customText || '';
    customText.classList.remove('invalid');
    $('#customError').textContent = '';
    updateCustomCount();
    if (!customDialog.open) customDialog.showModal();
    customText.focus();
  }
  function updateCustomCount() {
    $('#customCount').textContent = customText.value.length + ' / 5000';
  }

  function applyTheme(theme) {
    document.documentElement.setAttribute('data-theme', theme);
    $('meta[name="theme-color"]').setAttribute(
      'content',
      theme === 'light' ? '#eef0f7' : '#06070b'
    );
    requestAnimationFrame(() => {
      TR.charts.refreshAll();
    });
  }

  function syncSoundBtn() {
    $('#soundToggle').setAttribute('aria-pressed', String(!!settings.sound));
    $('#soundToggle').title = settings.sound ? 'Sound effects: on' : 'Sound effects: off';
  }

  function bind() {
    window.addEventListener('hashchange', route);

    document.addEventListener('click', (e) => {
      const el = e.target.closest('[data-action]');
      if (!el) return;
      const a = el.dataset.action;
      if (a === 'start') startTest({ fresh: true, auto: true });
      else if (a === 'start-filter') {
        settings = TR.storage.saveSettings({ difficulty: statsFilter });
        startTest({ fresh: true, auto: true });
      } else if (a === 'begin') {
        if (T.phase === 'idle') startCountdown();
      } else if (a === 'restart') prepare({ fresh: false, auto: true });
      else if (a === 'new') newParagraph();
      else if (a === 'next') startTest({ fresh: true, auto: true });
      else if (a === 'retry') startTest({ fresh: !T.target, auto: true });
      else if (a === 'more') {
        statsRows += 25;
        renderStats();
      } else if (a === 'clear') $('#confirmDialog').showModal();
    });

    $('#difficultySeg').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      const d = b.dataset.difficulty;
      if (d === 'custom') {
        openCustomDialog();
        return;
      }
      settings = TR.storage.saveSettings({ difficulty: d });
      prepare({ fresh: true, auto: false });
    });
    $('#durationSeg').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      settings = TR.storage.saveSettings({ duration: Number(b.dataset.duration) });
      prepare({ fresh: false, auto: false });
    });
    $('#countdownToggle').addEventListener('change', (e) => {
      settings = TR.storage.saveSettings({ countdown: e.target.checked });
      prepare({ fresh: false, auto: false });
    });
    $('#statsFilter').addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      statsFilter = b.dataset.filter;
      statsRows = 15;
      renderStats();
    });

    customText.addEventListener('input', () => {
      updateCustomCount();
      customText.classList.remove('invalid');
      $('#customError').textContent = '';
    });
    $('#customForm').addEventListener('submit', (e) => {
      const v = TR.texts.normalize(customText.value);
      if (v.length < 10) {
        e.preventDefault();
        customText.classList.add('invalid');
        $('#customError').textContent = 'Please enter at least 10 characters.';
        customText.focus();
        return;
      }
      settings = TR.storage.saveSettings({ customText: v, difficulty: 'custom' });
      customDialog.dataset.saved = '1';
    });
    customDialog.addEventListener('close', () => {
      const saved = customDialog.dataset.saved === '1';
      delete customDialog.dataset.saved;
      syncControls();
      if (currentView !== 'test') return;
      if (saved) {
        toast('Custom text saved');
        prepare({ fresh: true, auto: false });
      } else if (T.phase !== 'ready' || !T.target) prepare({ fresh: !T.target, auto: false });
    });
    $$('dialog [data-close]').forEach((b) =>
      b.addEventListener('click', () => b.closest('dialog').close())
    );
    $('#confirmClear').addEventListener('click', () => {
      TR.storage.clearHistory();
      history = [];
      lastResult = null;
      $('#confirmDialog').close();
      toast('History cleared');
      renderStats();
    });

    input.addEventListener('input', onInput);
    input.addEventListener('keydown', (e) => {
      if (
        [
          'ArrowLeft',
          'ArrowRight',
          'ArrowUp',
          'ArrowDown',
          'Home',
          'End',
          'PageUp',
          'PageDown',
          'Enter'
        ].indexOf(e.key) !== -1
      )
        e.preventDefault();
    });
    ['paste', 'drop', 'cut'].forEach((ev) =>
      input.addEventListener(ev, (e) => {
        e.preventDefault();
        if (ev === 'paste') toast('Pasting is disabled during a test');
      })
    );
    const keepEnd = () => {
      const n = input.value.length;
      if (input.selectionStart !== n || input.selectionEnd !== n) input.setSelectionRange(n, n);
    };
    input.addEventListener('select', keepEnd);
    input.addEventListener('mouseup', keepEnd);
    input.addEventListener('focus', () => {
      box.classList.add('focused');
      box.classList.remove('blurred');
      keepEnd();
    });
    input.addEventListener('blur', () => {
      box.classList.remove('focused');
      box.classList.add('blurred');
    });
    $('#focusOverlay').addEventListener('click', focusInput);
    $('#idleOverlay').addEventListener('click', (e) => {
      if (!e.target.closest('button') && T.phase === 'idle') startCountdown();
    });

    document.addEventListener('keydown', (e) => {
      if (document.querySelector('dialog[open]')) return;
      const tag = (e.target.tagName || '').toLowerCase();
      const type = (e.target.type || '').toLowerCase();

      const textEntry =
        e.target !== input &&
        (tag === 'textarea' || tag === 'select' || (tag === 'input' && type !== 'checkbox'));
      const activatable =
        tag === 'button' || tag === 'a' || (tag === 'input' && type === 'checkbox');
      const onControl = textEntry || (activatable && (e.key === 'Enter' || e.key === ' '));
      const printable = e.key && e.key.length === 1 && !e.ctrlKey && !e.metaKey && !e.altKey;

      if (e.key === 'Escape') {
        if (currentView === 'test') {
          e.preventDefault();
          prepare({ fresh: false, auto: true });
        } else if (currentView === 'results') {
          e.preventDefault();
          startTest({ fresh: !T.target, auto: true });
        }
        return;
      }
      if (e.altKey && e.code === 'KeyN') {
        if (currentView === 'test') {
          e.preventDefault();
          newParagraph();
        } else if (currentView === 'results') {
          e.preventDefault();
          startTest({ fresh: true, auto: true });
        }
        return;
      }
      if (e.key === 'Enter' && !onControl) {
        if (currentView === 'home' || currentView === 'results') {
          e.preventDefault();
          startTest({ fresh: true, auto: true });
          return;
        }
      }
      if (currentView !== 'test' || onControl) return;
      if (T.phase === 'idle' && (printable || e.key === 'Enter')) {
        e.preventDefault();
        startCountdown();
      } else if (
        (T.phase === 'ready' || T.phase === 'running') &&
        document.activeElement !== input &&
        (printable || e.key === 'Backspace')
      ) {
        focusInput();
      }
    });

    $('#themeToggle').addEventListener('click', () => {
      settings = TR.storage.saveSettings({ theme: settings.theme === 'light' ? 'dark' : 'light' });
      applyTheme(settings.theme);
    });
    $('#soundToggle').addEventListener('click', () => {
      settings = TR.storage.saveSettings({ sound: !settings.sound });
      TR.sound.setEnabled(settings.sound);
      syncSoundBtn();
      if (settings.sound) TR.sound.toggleBlip();
      toast(settings.sound ? 'Sound effects on' : 'Sound effects off');
    });

    let raf = 0;
    window.addEventListener('resize', () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        if (currentView === 'test') {
          T.shift = -1;
          placeCaret();
        }
      });
    });
    if (document.fonts && document.fonts.ready)
      document.fonts.ready.then(() => {
        if (currentView === 'test') {
          T.shift = -1;
          placeCaret();
        }
      });

    window.addEventListener('storage', (e) => {
      if (e.key && e.key.indexOf('typerush.history') === 0) {
        history = TR.storage.getHistory();
        if (currentView === 'home') renderHome();
        if (currentView === 'stats') renderStats();
      }
    });
  }

  function init() {
    TR.sound.setEnabled(settings.sound);
    syncSoundBtn();
    applyTheme(settings.theme);
    buildKeyboard();
    syncControls();
    box.classList.add('blurred');
    bind();
    route();
  }

  init();
})();
