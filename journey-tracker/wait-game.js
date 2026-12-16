/**
 * Convertlyze - Snake für die Wartezeit des ersten Durchlaufs (KI-Sichtbarkeits-Tracker)
 * https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/wait-game.js
 *
 * Zweck (SPEC-050, Scheibe 5): Während der erste Durchlauf läuft, steht unter dem Statusbereich ein kleines Snake-Spiel.
 * Die Ziele sind die vier Kaufphasen in fester Reihenfolge (Erforschung, Bewertung, Vergleich, Entscheidung).
 * Vier Ziele nacheinander sind eine vollständige Customer Journey.
 *
 * Einbinden (Webflow, vor </body>, VOR run-status.js und journeyagentapp.js):
 * <script src="https://cdn.jsdelivr.net/gh/lako-cnvrtlz/convertlyze-scripts@<Commit-Hash>/journey-tracker/wait-game.js"></script>
 *
 * Benötigte Webflow-Elemente: keine. run-status.js hängt das Spiel in den Statusbereich.
 * Fehlt diese Datei oder wirft sie einen Fehler, sieht der Statusbereich aus wie ohne Spiel.
 *
 * Es wird nichts gespeichert, weder im Browser noch auf dem Server. "Spiel ausblenden" gilt nur, solange die Seite offen ist.
 * An dataLayer gehen nur die Ereignisse game_start und game_end mit den Zahlen Journeys und Ziele, ohne Personenbezug.
 */
(function () {
  'use strict';
  if (window._cvzWaitGameInit) return;
  window._cvzWaitGameInit = true;

  // Konfiguration
  var PHASE_LABELS = ['Erforschung', 'Bewertung', 'Vergleich', 'Entscheidung'];
  var STEP_MS = 140;
  var STEP_MS_REDUCED = 240;
  var ROWS = 12;
  var START_LENGTH = 3;
  var CELL_MIN = 12;
  var CELL_MAX = 26;
  var CELL_DIVISOR = 24;
  var WATCH_MS = 250;
  var LOST_GRACE_MS = 800;
  var STYLE_ID = 'cvz-wg-style';
  // Farben stehen als CSS-Variablen im Tracker. Der Rückfall nutzt nur die zwei Farben der Marke.
  var FALLBACK_DARK = '#0d1117';
  var FALLBACK_TEAL = '#4fd1c5';

  var DIRS = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };
  var OPPOSITE = { up: 'down', down: 'up', left: 'right', right: 'left' };
  var KEY_DIRS = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };
  var DIR_BUTTONS = [['up', '↑', 'Nach oben'], ['left', '←', 'Nach links'], ['down', '↓', 'Nach unten'], ['right', '→', 'Nach rechts']];

  // ---------- Spielregeln (rein, ohne Oberfläche) ----------

  function occupied(st, x, y) {
    for (var i = 0; i < st.snake.length; i++) { if (st.snake[i].x === x && st.snake[i].y === y) return true; }
    return false;
  }

  // Legt das nächste Ziel auf ein freies Feld. Es liegt immer nur ein Ziel auf dem Feld.
  function placeTarget(st, rnd) {
    var free = [];
    for (var y = 0; y < st.rows; y++) {
      for (var x = 0; x < st.cols; x++) { if (!occupied(st, x, y)) free.push({ x: x, y: y }); }
    }
    if (!free.length) { st.target = null; return false; }
    var cell = free[Math.min(free.length - 1, Math.floor(rnd() * free.length))];
    st.target = { x: cell.x, y: cell.y, phase: st.phase, label: PHASE_LABELS[st.phase] };
    return true;
  }

  function create(cols, rows, rnd) {
    var cx = Math.floor(cols / 2), cy = Math.floor(rows / 2), snake = [];
    for (var i = 0; i < START_LENGTH; i++) snake.push({ x: cx - i, y: cy });
    var st = { cols: cols, rows: rows, snake: snake, dir: 'right', nextDir: 'right', goals: 0, journeys: 0, phase: 0, over: false, reason: null, target: null };
    placeTarget(st, rnd || Math.random);
    return st;
  }

  // Umdrehen auf der Stelle ist nicht erlaubt. Verglichen wird mit der Richtung des letzten Schritts.
  function turn(st, dir) {
    if (DIRS[dir] && dir !== OPPOSITE[st.dir]) st.nextDir = dir;
  }

  function step(st, rnd) {
    if (st.over) return st;
    st.dir = st.nextDir;
    var d = DIRS[st.dir], head = st.snake[0], nx = head.x + d.x, ny = head.y + d.y;
    if (nx < 0 || ny < 0 || nx >= st.cols || ny >= st.rows) { st.over = true; st.reason = 'wall'; return st; }
    var eating = !!st.target && st.target.x === nx && st.target.y === ny;
    // Der Schwanz rückt nach, deshalb zählt sein Feld nur beim Wachsen als belegt.
    var limit = eating ? st.snake.length : st.snake.length - 1;
    for (var i = 0; i < limit; i++) {
      if (st.snake[i].x === nx && st.snake[i].y === ny) { st.over = true; st.reason = 'self'; return st; }
    }
    st.snake.unshift({ x: nx, y: ny });
    if (!eating) { st.snake.pop(); return st; }
    st.goals += 1;
    st.phase = (st.phase + 1) % PHASE_LABELS.length;
    if (st.phase === 0) st.journeys += 1;
    if (!placeTarget(st, rnd || Math.random)) { st.over = true; st.reason = 'full'; }
    return st;
  }

  function resultText(r) {
    return r.journeys + (r.journeys === 1 ? ' Journey' : ' Journeys') + ', ' + r.goals + (r.goals === 1 ? ' Ziel' : ' Ziele');
  }

  // ---------- Oberfläche ----------

  var games = {};
  var hiddenTopics = {};

  function addStyle() {
    if (document.getElementById(STYLE_ID)) return;
    var style = document.createElement('style');
    style.id = STYLE_ID;
    style.textContent =
      '.cvz-wg { display: flex; flex-direction: column; gap: 12px; margin-top: 8px; }' +
      '.cvz-wg-title { font-size: 15px; font-weight: 600; margin: 0; color: var(--cvz-text); }' +
      '.cvz-wg-line, .cvz-wg-counter, .cvz-wg-ready { font-size: 13px; line-height: 1.5; margin: 0; color: var(--cvz-text-muted); }' +
      '.cvz-wg-ready { color: var(--cvz-text); display: flex; flex-wrap: wrap; align-items: center; gap: 12px; border-left: 3px solid var(--cvz-teal); padding-left: 12px; }' +
      '.cvz-wg-phases { list-style: none; margin: 0; padding: 0; display: flex; flex-wrap: wrap; gap: 4px 16px; font-size: 13px; color: var(--cvz-text-muted); }' +
      '.cvz-wg-phases li[aria-current="step"] { color: var(--cvz-teal); font-weight: 600; }' +
      '.cvz-wg-field { display: block; width: 100%; height: auto; border: 1px solid var(--cvz-border); }' +
      '.cvz-wg-field:focus { outline: 2px solid var(--cvz-teal); outline-offset: 2px; }' +
      '.cvz-wg-controls { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 16px; }' +
      '.cvz-wg-pad { display: flex; gap: 4px; }';
    document.head.appendChild(style);
  }

  function readColors(root) {
    var cs = window.getComputedStyle ? window.getComputedStyle(root) : null;
    function v(name, fallback) { var x = cs ? cs.getPropertyValue(name).trim() : ''; return x || fallback; }
    return { bg: v('--cvz-bg', FALLBACK_DARK), snake: v('--cvz-teal', FALLBACK_TEAL), target: v('--cvz-amber', FALLBACK_TEAL), text: v('--cvz-text', FALLBACK_TEAL) };
  }

  function track(event, data) {
    try {
      window.dataLayer = window.dataLayer || [];
      var e = { event: event };
      if (data) { e.journeys = data.journeys; e.goals = data.goals; }
      window.dataLayer.push(e);
    } catch (err) { /* Messung darf das Spiel nie stören */ }
  }

  function el(tag, cls, attrs, text) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) Object.keys(attrs).forEach(function (k) { n.setAttribute(k, attrs[k]); });
    if (text != null) n.textContent = text;
    return n;
  }

  function reducedMotion() {
    try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (e) { return false; }
  }

  function build(topicId, parent, opts) {
    addStyle();
    var width = opts.width || parent.clientWidth || 600;
    var cell = Math.max(CELL_MIN, Math.min(CELL_MAX, Math.floor(width / CELL_DIVISOR)));
    var cols = Math.max(12, Math.floor(width / cell));
    var g = {
      topicId: topicId, cols: cols, rows: ROWS, cell: cell, phase: 'idle', timer: null, watch: null, lostAt: 0, openReport: null,
      stepMs: opts.stepMs || (reducedMotion() ? STEP_MS_REDUCED : STEP_MS), rnd: opts.rnd || Math.random, onVisibility: null
    };
    g.state = create(cols, ROWS, g.rnd);

    var root = el('div', 'cvz-wg', { 'data-wg-root': '' });
    root.appendChild(el('p', 'cvz-wg-title', null, 'Kleines Spiel für die Wartezeit'));
    var phases = el('ol', 'cvz-wg-phases', { 'data-wg-phases': '', 'aria-label': 'Kaufphasen in der Reihenfolge der Ziele' });
    g.phaseItems = PHASE_LABELS.map(function (p) { var li = el('li', null, null, p); phases.appendChild(li); return li; });
    root.appendChild(phases);
    var canvas = el('canvas', 'cvz-wg-field', { 'data-wg-field': '', tabindex: '0', 'aria-label': 'Spielfeld von Snake. Mit den Pfeiltasten lenken, mit Escape pausieren.' });
    var dpr = window.devicePixelRatio || 1;
    canvas.width = Math.round(cols * cell * dpr);
    canvas.height = Math.round(ROWS * cell * dpr);
    g.ctx = canvas.getContext('2d');
    if (!g.ctx) throw new Error('Kein Canvas');
    if (g.ctx.scale) g.ctx.scale(dpr, dpr);
    g.canvas = canvas;
    g.colors = readColors(parent);
    root.appendChild(canvas);
    g.counter = el('p', 'cvz-wg-counter', { 'data-wg-counter': '' });
    g.line = el('p', 'cvz-wg-line', { 'data-wg-line': '', 'aria-live': 'polite' });
    g.result = el('p', 'cvz-wg-line', { 'data-wg-result': '', 'aria-live': 'polite' });
    g.result.hidden = true;
    root.appendChild(g.counter);
    root.appendChild(g.line);
    root.appendChild(g.result);

    var controls = el('div', 'cvz-wg-controls');
    g.startBtn = el('button', 'cvz-retry-btn', { type: 'button', 'data-wg-start': '' }, 'Spiel starten');
    g.againBtn = el('button', 'cvz-retry-btn', { type: 'button', 'data-wg-again': '' }, 'Noch einmal spielen');
    g.againBtn.hidden = true;
    var pad = el('div', 'cvz-wg-pad', { role: 'group', 'aria-label': 'Richtung wählen' });
    DIR_BUTTONS.forEach(function (d) { pad.appendChild(el('button', 'cvz-archive-btn', { type: 'button', 'data-wg-dir': d[0], 'aria-label': d[2] }, d[1])); });
    var hideBtn = el('button', 'cvz-archive-btn', { type: 'button', 'data-wg-hide': '' }, 'Spiel ausblenden');
    [g.startBtn, g.againBtn, pad, hideBtn].forEach(function (n) { controls.appendChild(n); });
    root.appendChild(controls);
    g.root = root;
    g.hideBtn = hideBtn;

    bind(g, pad);
    g.watch = setInterval(function () { watchDom(g); }, WATCH_MS);
    draw(g);
    refresh(g);
    return g;
  }

  function bind(g, pad) {
    g.startBtn.addEventListener('click', function () { begin(g); });
    g.againBtn.addEventListener('click', function () { begin(g); });
    g.hideBtn.addEventListener('click', function () { hiddenTopics[g.topicId] = true; destroy(g); });
    pad.addEventListener('click', function (ev) {
      var b = ev.target.closest('button[data-wg-dir]');
      if (!b) return;
      steer(g, b.getAttribute('data-wg-dir'));
    });
    g.canvas.addEventListener('click', function () { if (g.phase === 'paused') resume(g); });
    g.canvas.addEventListener('keydown', function (ev) {
      var dir = KEY_DIRS[ev.key];
      if (dir) { ev.preventDefault(); steer(g, dir); return; }
      if (ev.key === 'Escape') { ev.preventDefault(); pause(g); if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); return; }
      if ((ev.key === ' ' || ev.key === 'Enter') && g.phase === 'idle') { ev.preventDefault(); begin(g); }
    });
    // Das Spiel pausiert, sobald der Fokus das Spiel ganz verlässt. Ein Wechsel zwischen Feld und Richtungsknöpfen zählt nicht.
    g.root.addEventListener('focusout', function (ev) {
      if (g.phase === 'running' && !(ev.relatedTarget && g.root.contains(ev.relatedTarget))) pause(g);
    });
    g.onVisibility = function () { if (document.hidden && g.phase === 'running') pause(g); };
    document.addEventListener('visibilitychange', g.onVisibility);
  }

  function steer(g, dir) {
    if (g.phase === 'idle' || g.phase === 'over') return;
    turn(g.state, dir);
    if (g.phase === 'paused') resume(g);
  }

  function begin(g) {
    if (g.phase === 'over') g.state = create(g.cols, g.rows, g.rnd);
    g.phase = 'running';
    g.result.hidden = true;
    g.againBtn.hidden = true;
    g.startBtn.hidden = true;
    startTimer(g);
    track('game_start');
    refresh(g);
    if (g.canvas.focus) g.canvas.focus();
  }

  function startTimer(g) { stopTimer(g); g.timer = setInterval(function () { tick(g); }, g.stepMs); }
  function stopTimer(g) { if (g.timer) { clearInterval(g.timer); g.timer = null; } }

  function pause(g) { if (g.phase !== 'running') return; g.phase = 'paused'; stopTimer(g); refresh(g); }
  function resume(g) { if (g.phase !== 'paused') return; g.phase = 'running'; startTimer(g); refresh(g); }

  function tick(g) {
    step(g.state, g.rnd);
    if (g.state.over) { finish(g); return; }
    draw(g);
    refresh(g);
  }

  function finish(g) {
    g.phase = 'over';
    stopTimer(g);
    g.result.textContent = 'Runde zu Ende: ' + resultText(g.state) + '.';
    g.result.hidden = false;
    g.againBtn.hidden = false;
    track('game_end', { journeys: g.state.journeys, goals: g.state.goals });
    draw(g);
    refresh(g);
  }

  function refresh(g) {
    g.counter.textContent = 'Journeys: ' + g.state.journeys + ', Ziele: ' + g.state.goals;
    g.phaseItems.forEach(function (li, i) {
      if (i === g.state.phase && g.phase !== 'over') li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
    });
    g.line.textContent = g.phase === 'idle' ? 'Sammle die vier Phasen in dieser Reihenfolge ein. Das Spiel startet erst, wenn du auf "Spiel starten" klickst.'
      : g.phase === 'paused' ? 'Pausiert. Drücke eine Pfeiltaste oder klicke ins Feld, um weiterzuspielen.'
      : g.phase === 'over' ? 'Die Schlange ist an die Wand oder an sich selbst gestoßen.'
      : 'Lenke mit den Pfeiltasten oder den Richtungsknöpfen.';
  }

  function draw(g) {
    var c = g.ctx, cell = g.cell, col = g.colors, st = g.state;
    try {
      var w = g.cols * cell, h = g.rows * cell;
      c.globalAlpha = 1;
      c.fillStyle = col.bg;
      c.fillRect(0, 0, w, h);
      c.fillStyle = col.snake;
      st.snake.forEach(function (s, i) {
        c.globalAlpha = i === 0 ? 1 : 0.7;
        c.fillRect(s.x * cell + 1, s.y * cell + 1, cell - 2, cell - 2);
      });
      c.globalAlpha = 1;
      if (st.target) {
        c.fillStyle = col.target;
        c.fillRect(st.target.x * cell + 2, st.target.y * cell + 2, cell - 4, cell - 4);
        c.font = '600 12px sans-serif';
        c.fillStyle = col.text;
        var tw = c.measureText ? c.measureText(st.target.label).width : 60;
        var tx = st.target.x * cell + cell + 4;
        if (tx + tw > w) tx = st.target.x * cell - tw - 4;
        c.fillText(st.target.label, Math.max(2, tx), st.target.y * cell + cell / 2 + 4);
      }
      if (g.phase === 'paused') { c.globalAlpha = 0.5; c.fillStyle = col.bg; c.fillRect(0, 0, w, h); c.globalAlpha = 1; }
    } catch (e) { /* Zeichnen darf nie den Tracker stören */ }
  }

  // Räumt auf, wenn der Statusbereich verschwunden ist (Report, Fehler oder anderes Thema).
  function watchDom(g) {
    if (g.root.isConnected) { g.lostAt = 0; return; }
    if (!g.lostAt) { g.lostAt = Date.now(); return; }
    if (Date.now() - g.lostAt >= LOST_GRACE_MS) destroy(g);
  }

  function destroy(g) {
    stopTimer(g);
    if (g.watch) { clearInterval(g.watch); g.watch = null; }
    if (g.onVisibility) document.removeEventListener('visibilitychange', g.onVisibility);
    if (g.root && g.root.parentNode) g.root.parentNode.removeChild(g.root);
    if (games[g.topicId] === g) delete games[g.topicId];
  }

  // ---------- Schnittstelle für run-status.js ----------

  // Hängt das Spiel in den Statusbereich. Bei jedem Neuzeichnen des Trackers zieht dasselbe Spiel mit, der Spielstand bleibt.
  function attach(parent, topicId, opts) {
    try {
      if (hiddenTopics[topicId]) return false;
      var g = games[topicId];
      if (!g) g = games[topicId] = build(topicId, parent, opts || {});
      parent.appendChild(g.root);
      g.lostAt = 0;
      return true;
    } catch (e) {
      if (games[topicId]) destroy(games[topicId]);
      return false;
    }
  }

  // Wahr, solange eine Runde begonnen wurde und der Nutzer das Spiel nicht ausgeblendet hat. Dann bleibt der Report zu.
  function isActive(topicId) {
    var g = games[topicId];
    return !!g && !hiddenTopics[topicId] && g.phase !== 'idle';
  }

  function getState(topicId) {
    var g = games[topicId];
    return g ? Object.assign({}, g.state, { phase: g.phase }) : undefined;
  }

  function getStepMs(topicId) { return games[topicId] ? games[topicId].stepMs : null; }

  // Zeigt im Spiel "Dein Report ist fertig." mit dem Knopf "Zum Report". Das Spiel läuft weiter.
  function setReportReady(topicId, openFn) {
    var g = games[topicId];
    if (!g) return false;
    g.openReport = openFn;
    if (!g.ready) {
      g.ready = el('div', 'cvz-wg-ready', { 'data-wg-ready': '', role: 'status' });
      g.ready.appendChild(el('span', null, null, 'Dein Report ist fertig.'));
      var btn = el('button', 'cvz-retry-btn', { type: 'button' }, 'Zum Report');
      btn.addEventListener('click', function () {
        var fn = g.openReport;
        destroy(g);
        if (fn) fn();
      });
      g.ready.appendChild(btn);
      g.root.insertBefore(g.ready, g.root.firstChild);
    }
    return true;
  }

  window.CVZWaitGame = {
    logic: { create: create, step: step, turn: turn, resultText: resultText, STEP_MS: STEP_MS, STEP_MS_REDUCED: STEP_MS_REDUCED, PHASE_LABELS: PHASE_LABELS },
    attach: attach, isActive: isActive, getState: getState, getStepMs: getStepMs, setReportReady: setReportReady,
  };
})();
