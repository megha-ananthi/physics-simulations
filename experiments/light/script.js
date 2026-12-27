/*
 * script.js — the page itself: navigation, Present / Explore modes, smartboard
 * full screen, progress tracker, the 40-minute guided lesson, prediction
 * activities, virtual experiments and the quiz.
 *
 * The physics is in js/optics.js, the diagrams in js/simulations.js and all
 * the lesson text in js/content.js.
 */
(function () {
  'use strict';

  var C = window.LessonContent, Sims = window.Sims, O = window.Optics;
  if (!C || !Sims || !O || !document.getElementById('main')) { return; }

  /* ------------------------------------------------------------------ small helpers */
  function $(id) { return document.getElementById(id); }
  function el(tag, attrs, parent, html) {
    var e = document.createElement(tag), k;
    for (k in attrs) {
      if (attrs[k] == null || attrs[k] === false) { continue; }
      if (k === 'class') { e.className = attrs[k]; } else { e.setAttribute(k, attrs[k]); }
    }
    if (html != null) { e.innerHTML = html; }
    if (parent) { parent.appendChild(e); }
    return e;
  }
  function shuffle(a) {
    a = a.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(Math.random() * (i + 1)); var t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function clock(sec) { return pad(Math.floor(sec / 60)) + ':' + pad(sec % 60); }

  /* ------------------------------------------------------------------ saved state (this browser only) */
  var KEY = 'light-mirrors-lenses-v1';
  var store = { mode: 'teacher', size: 0, done: {}, visited: {}, best: {}, seen: {}, lesson: null };
  (function load() {
    try {
      var raw = window.localStorage.getItem(KEY);
      if (raw) { var d = JSON.parse(raw), k; for (k in store) { if (d[k] != null) { store[k] = d[k]; } } }
    } catch (e) { /* private mode or blocked storage: progress is kept only until the page is closed */ }
  }());
  function save() { try { window.localStorage.setItem(KEY, JSON.stringify(store)); } catch (e) { /* ignore */ } }

  /* ------------------------------------------------------------------ what can be "done" (for the progress tracker) */
  var byId = {}, order = [], tasks = {};
  C.sections.forEach(function (s) {
    byId[s.id] = s; order.push(s.id); tasks[s.id] = [];
    s.blocks.forEach(function (b) {
      if (b.id) { tasks[s.id].push(b.id); }
      if (b.t === 'labs') { C.labs.forEach(function (l) { tasks[s.id].push(l.id); }); }
      if (b.t === 'quiz') { tasks[s.id].push('quiz-exit', 'quiz-full'); }
    });
  });
  var allTasks = [];
  order.forEach(function (id) { allTasks = allTasks.concat(tasks[id]); });

  var main = $('main'), nav = $('nav'), current = null, navItems = {};

  function markDone(id) {
    if (!id || store.done[id]) { return; }
    store.done[id] = true; save(); updateProgress();
  }
  function updateProgress() {
    var total = order.length + allTasks.length, n = 0;
    order.forEach(function (id) { if (store.visited[id]) { n += 1; } });
    allTasks.forEach(function (id) { if (store.done[id]) { n += 1; } });
    var pct = Math.round(100 * n / total);
    $('progressFill').style.width = pct + '%';
    $('progressBar').setAttribute('aria-valuenow', pct);
    $('progressText').textContent = pct + '% complete · ' + n + ' of ' + total + ' steps';
    order.forEach(function (id) {
      var it = navItems[id]; if (!it) { return; }
      var t = tasks[id], d = t.filter(function (x) { return store.done[x]; }).length;
      var complete = store.visited[id] && d === t.length;
      it.badge.textContent = complete ? '✓' : (t.length ? d + '/' + t.length : (store.visited[id] ? '✓' : ''));
      it.badge.className = 'nav-badge' + (complete || (!t.length && store.visited[id]) ? ' done' : '');
      it.link.setAttribute('aria-label', (byId[id].num ? byId[id].num + '. ' : '') + byId[id].title + (complete ? ' (completed)' : (t.length ? ' (' + d + ' of ' + t.length + ' activities done)' : '')));
    });
  }

  /* ------------------------------------------------------------------ sidebar */
  C.sections.forEach(function (s) {
    var li = el('li', { class: 'nav-item color-' + s.color }, nav);
    var a = el('a', { href: '#/' + s.id, class: 'nav-link', 'data-sec': s.id }, li);
    el('span', { class: 'nav-num' }, a, s.num === '' ? '★' : String(s.num));
    el('span', { class: 'nav-title' }, a, s.short || s.title);
    var badge = el('span', { class: 'nav-badge', 'aria-hidden': 'true' }, a, '');
    navItems[s.id] = { link: a, badge: badge, li: li };
    a.addEventListener('click', function () { document.body.classList.remove('nav-open'); });
  });

  /* ------------------------------------------------------------------ block builders */
  var build = {};

  build.p = function (b, host) { el('p', { class: 'para' }, host, b.html); };
  build.h = function (b, host) { el('h2', { class: 'block-h' }, host, b.text); };
  build.key = function (b, host) { var ul = el('ul', { class: 'keypoints' }, host); b.items.forEach(function (i) { el('li', {}, ul, i); }); };
  build.cards = function (b, host) {
    var g = el('div', { class: 'cards' }, host);
    b.items.forEach(function (c) { var d = el('div', { class: 'mini-card' }, g); el('h3', {}, d, c.title); el('p', {}, d, c.text); });
  };
  function table(spec, host) {
    var wrap = el('div', { class: 'table-wrap' }, host), t = el('table', { class: 'data' }, wrap);
    if (spec.caption) { el('caption', {}, t, spec.caption); }
    var tr = el('tr', {}, el('thead', {}, t)); spec.head.forEach(function (h) { el('th', { scope: 'col' }, tr, h); });
    var tb = el('tbody', {}, t);
    spec.rows.forEach(function (r) { var row = el('tr', {}, tb); r.forEach(function (c, i) { el(i === 0 ? 'th' : 'td', i === 0 ? { scope: 'row' } : {}, row, c); }); });
    return wrap;
  }
  build.table = function (b, host) { table(b, host); };
  build.note = function (b, host) { el('div', { class: 'note' }, host, b.html); };
  build.safety = function (b, host) { el('div', { class: 'note safety', role: 'note' }, host, '<span class="safety-icon" aria-hidden="true">⚠</span> ' + b.html); };
  build.law = function (b, host) { var d = el('div', { class: 'law' }, host); el('div', { class: 'law-name' }, d, b.n); el('div', { class: 'law-text' }, d, b.html); };
  build.enrich = function (b, host) {
    var d = el('div', { class: 'enrich' }, host);
    el('div', { class: 'enrich-head' }, d, '<span class="badge badge-enrich">Enrichment · a step further</span> <h3>' + b.title + '</h3>');
    if (b.table) { table(b.table, d); }
    if (b.html) { el('div', { class: 'enrich-body' }, d, b.html); }
  };
  build.enrichbanner = function (b, host) { el('div', { class: 'enrich enrich-banner' }, host, '<span class="badge badge-enrich">Enrichment</span> ' + b.html); };
  build.legend = function (b, host) {
    var d = el('div', { class: 'legend' }, host), L = Sims.COL;
    [[L.r1, 'Incident ray (ray 1)'], [L.r2, 'Reflected or refracted ray'], [L.object, 'Object'], [L.image, 'Image'], [L.normal, 'Normal (dashed)'], ['#d81b60', 'Special points P, F, C, O']].forEach(function (p) {
      el('span', { class: 'legend-item' }, d, '<span class="legend-dot" style="background:' + p[0] + '"></span>' + p[1]);
    });
    el('span', { class: 'legend-item' }, d, '<span class="legend-dash"></span>Dashed coloured line = traced back (virtual)');
  };

  build.hero = function (b, host) {
    var d = el('div', { class: 'hero' }, host);
    el('div', { class: 'hero-kicker' }, d, 'Science Lab · Light');
    el('h1', { class: 'hero-title' }, d, 'Light: Mirrors and Lenses');
    el('p', { class: 'hero-sub' }, d, 'Interactive simulations for a smartboard, a computer or a phone. Move the light, the mirrors and the lenses, and see how images are formed.');
    var row = el('div', { class: 'hero-actions' }, d);
    var start = el('button', { type: 'button', class: 'btn btn-primary btn-big', id: 'startLesson' }, row, '▶ Start the 40-minute lesson');
    if (store.lesson) { start.textContent = '▶ Resume the lesson'; start.addEventListener('click', function () { lesson.resume(); }); } else { start.addEventListener('click', function () { lesson.start(); }); }
    var ex = el('a', { class: 'btn btn-soft btn-big', href: '#/light' }, row, 'Explore the topics freely');
    ex.addEventListener('click', function () { setMode('student'); });
  };

  build.plan = function (b, host) {
    el('h2', { class: 'block-h' }, host, 'The 40-minute guided lesson');
    el('p', { class: 'para' }, host, C.plan.length + ' stops. A bar at the top shows the stop, the suggested time and a timer. The other pages are for extra sessions, revision and self-study.');
    var wrap = el('div', { class: 'table-wrap' }, host), t = el('table', { class: 'data plan-table' }, wrap);
    var tr = el('tr', {}, el('thead', {}, t)); ['Stop', 'Minutes', 'Topic', 'What to do', ''].forEach(function (h) { el('th', { scope: 'col' }, tr, h); });
    var tb = el('tbody', {}, t), acc = 0;
    C.plan.forEach(function (p, i) {
      var r = el('tr', {}, tb);
      el('td', {}, r, String(i + 1)); el('td', {}, r, acc + '–' + (acc + p.min)); acc += p.min;
      el('th', { scope: 'row' }, r, p.title); el('td', {}, r, p.what);
      var go = el('a', { class: 'btn btn-chip', href: '#/' + p.sec }, el('td', {}, r), 'Open');
      go.setAttribute('aria-label', 'Open ' + p.title);
    });
    var btn = el('button', { type: 'button', class: 'btn btn-primary btn-big' }, host, store.lesson ? '↺ Start again from stop 1' : '▶ Start the 40-minute lesson');
    btn.addEventListener('click', function () {
      if (store.lesson && !window.confirm('Start again from stop 1? The place and the time of the running lesson will be lost.')) { return; }
      lesson.start();
    });
  };

  build.widget = function (b, host) {
    var w;
    if (b.kind === 'sorter') { var cfg = {}, k; for (k in b.cfg) { cfg[k] = b.cfg[k]; } cfg.onDone = function () { markDone(b.id); }; w = Sims.sorter(host, cfg); }
    else if (b.kind === 'lateral') { w = Sims.lateral(host); var f = function () { markDone(b.id); }; w.root.addEventListener('input', f); w.root.addEventListener('click', f); }
    else if (b.kind === 'letters') { w = Sims.letters(host, function () { markDone(b.id); }); }
    return w;
  };

  /* "Predict first": one question, instant feedback, then test it in the simulation. */
  function predict(b, host, onAnswer) {
    var d = el('div', { class: 'predict' }, host);
    el('div', { class: 'predict-tag' }, d, 'Predict first');
    el('p', { class: 'predict-q' }, d, b.q);
    var opts = el('div', { class: 'options' }, d), fb = el('div', { class: 'feedback', 'aria-live': 'polite' }, d), btns = [];
    b.options.forEach(function (text, i) {
      var bt = el('button', { type: 'button', class: 'option', 'data-i': i }, opts, '<span class="opt-letter">' + 'ABCD'.charAt(i) + '</span> ' + text);
      bt.addEventListener('click', function () {
        if (d.classList.contains('answered')) { return; }
        d.classList.add('answered');
        var ok = i === b.answer;
        btns.forEach(function (x, j) { x.disabled = true; if (j === b.answer) { x.classList.add('right'); } });
        if (!ok) { bt.classList.add('wrong'); }
        fb.className = 'feedback ' + (ok ? 'good' : 'bad');
        fb.innerHTML = (ok ? '<b>✓ Good prediction.</b> ' : '<b>✗ Not this time.</b> The answer is <b>' + b.options[b.answer] + '</b>. ') + b.explain;
        retry.hidden = false;
        if (b.id) { markDone(b.id); }
        if (onAnswer) { onAnswer(ok); }
      });
      btns.push(bt);
    });
    var retry = el('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'again' }, d, '↺ Ask again');
    retry.hidden = true;
    retry.addEventListener('click', function () { d.classList.remove('answered'); fb.innerHTML = ''; fb.className = 'feedback'; retry.hidden = true; btns.forEach(function (x) { x.disabled = false; x.classList.remove('right'); x.classList.remove('wrong'); }); });
    return d;
  }
  build.predict = function (b, host) { predict(b, host); };

  function reveal(items, host, title) {
    var d = el('div', { class: 'reveal' }, host);
    if (title) { el('h2', { class: 'block-h' }, d, title); }
    items.forEach(function (it, i) {
      var row = el('div', { class: 'reveal-row' }, d);
      el('p', { class: 'reveal-q' }, row, '<span class="q-num">' + (i + 1) + '</span> ' + it.q);
      var bt = el('button', { type: 'button', class: 'btn btn-soft', 'aria-expanded': 'false' }, row, 'Show answer');
      var a = el('p', { class: 'reveal-a' }, row, '<b>Answer:</b> ' + it.a); a.hidden = true;
      bt.addEventListener('click', function () { a.hidden = !a.hidden; bt.textContent = a.hidden ? 'Show answer' : 'Hide answer'; bt.setAttribute('aria-expanded', a.hidden ? 'false' : 'true'); });
    });
    return d;
  }
  build.reveal = function (b, host) { reveal(b.items, host, b.title); };

  build.apps = function (b, host) {
    var g = el('div', { class: 'apps' }, host), open = 0;
    b.items.forEach(function (it) {
      var bt = el('button', { type: 'button', class: 'app-card', 'aria-expanded': 'false' }, g);
      el('span', { class: 'app-icon', 'aria-hidden': 'true' }, bt, it.icon);
      el('span', { class: 'app-name' }, bt, it.name);
      el('span', { class: 'app-ask' }, bt, 'Which mirror or lens? Why? Tap to check.');
      var ans = el('span', { class: 'app-ans' }, bt, '<b>' + it.uses + '</b><br>' + it.why + (it.src ? '<span class="app-src">' + it.src + '</span>' : ''));
      ans.hidden = true;
      bt.addEventListener('click', function () {
        var was = ans.hidden; ans.hidden = !was; bt.classList.toggle('open', was); bt.setAttribute('aria-expanded', was ? 'true' : 'false');
        if (was && !bt.getAttribute('data-seen')) { bt.setAttribute('data-seen', '1'); open += 1; if (open === b.items.length) { markDone(b.id); } }
      });
    });
  };

  /* Virtual experiments: predict → do → observe → conclude, with a checklist that ticks itself. */
  build.labs = function (b, host) {
    C.labs.forEach(function (lab, idx) {
      var card = el('section', { class: 'lab', id: lab.id }, host);
      var head = el('button', { type: 'button', class: 'lab-head', 'aria-expanded': idx === 0 ? 'true' : 'false' }, card);
      el('span', { class: 'lab-title' }, head, lab.title);
      if (lab.ref) { el('span', { class: 'lab-ref' }, head, lab.ref); }
      var state = el('span', { class: 'lab-state' }, head, store.done[lab.id] ? '✓ Completed' : 'Open');
      var body = el('div', { class: 'lab-body' }, card); body.hidden = idx !== 0;
      var built = false;
      function open() {
        if (built) { return; } built = true;
        var info = el('div', { class: 'lab-info' }, body);
        el('p', {}, info, '<b>Aim.</b> ' + lab.aim);
        el('p', {}, info, '<b>For the real activity you need:</b> ' + lab.need);
        el('h3', { class: 'lab-step' }, body, '1. Predict');
        predict(lab.predict, body);
        el('h3', { class: 'lab-step' }, body, '2. Do and observe');
        var o = {}, k; for (k in lab.sim.opts) { o[k] = lab.sim.opts[k]; }
        var sim = Sims.create(lab.sim.kind, el('div', { class: 'lab-sim' }, body), o); live.sims.push(sim);
        var list = el('ul', { class: 'goals' }, body), items = lab.goals.map(function (gl) { var li = el('li', { class: 'goal' }, list); el('span', { class: 'goal-box', 'aria-hidden': 'true' }, li, ''); el('span', {}, li, gl.text); return { li: li, done: false, goal: gl }; });
        el('h3', { class: 'lab-step' }, body, '3. Conclude');
        var concl = el('div', { class: 'conclusion' }, body, '<p class="muted">Tick every box above to see the conclusion.</p>');
        var think = el('div', {}, body);
        sim.on(function (st, api) {
          var all = true;
          items.forEach(function (it) {
            if (!it.done && api.touched && it.goal.test(st, api)) { it.done = true; it.li.classList.add('done'); it.li.querySelector('.goal-box').textContent = '✓'; }
            if (!it.done) { all = false; }
          });
          if (all && !card.classList.contains('complete')) {
            card.classList.add('complete');
            concl.innerHTML = '<p><b>Conclusion.</b> ' + lab.conclusion + '</p>';
            reveal(lab.think, think, 'Think and answer');
            state.textContent = '✓ Completed';
            markDone(lab.id);
          }
        });
      }
      head.addEventListener('click', function () { body.hidden = !body.hidden; head.setAttribute('aria-expanded', body.hidden ? 'false' : 'true'); if (!body.hidden) { open(); } });
      if (idx === 0) { open(); }
    });
  };

  /* ------------------------------------------------------------------ the quiz */
  var quiz = { state: null };
  function natureIndex(d) { return d.erect ? (d.size === 'enlarged' ? 0 : 1) : (d.size === 'enlarged' ? 2 : 3); }
  /** The correct answer of a "predict the image" question is calculated by the physics engine. */
  function predictAnswer(q) {
    var f, res;
    if (q.sim === 'curved') { f = q.state.type === 'concave' ? -q.state.f : q.state.f; res = O.mirrorImage(-q.state.d, f); return natureIndex(O.describe('mirror', res)); }
    f = q.state.type === 'convex' ? q.state.f : -q.state.f; res = O.lensImage(-q.state.d, f); return natureIndex(O.describe('lens', res));
  }
  quiz.predictAnswer = predictAnswer;

  function qKey(q) { return (q.q || q.title).slice(0, 70) + '|' + (q.diagram || ''); }
  function makePaper(kind) {
    var Q = C.quiz, list = [];
    /* New questions first; among those, a random choice. The exit quiz uses only the core ideas. */
    function take(arr, n, type, label) {
      var pool = shuffle(kind === 'exit' ? arr.filter(function (q) { return q.core !== false && q.exit !== false; }) : arr);
      pool.sort(function (a, b) { return (store.seen[qKey(a)] || 0) - (store.seen[qKey(b)] || 0); });
      pool.slice(0, n).forEach(function (q) { list.push({ type: type, label: label, q: q, marks: type === 'match' ? q.pairs.length : 1 }); });
    }
    if (kind === 'exit') {
      take(Q.mcq, 2, 'mcq', 'Multiple choice'); take(Q.identify, 1, 'identify', 'Identify the diagram'); take(Q.predict, 1, 'predict', 'Predict the image'); take(Q.apply, 1, 'apply', 'Application');
    } else {
      take(Q.mcq, 8, 'mcq', 'Multiple choice'); take(Q.identify, 5, 'identify', 'Identify the diagram'); take(Q.predict, 5, 'predict', 'Predict the image');
      take(Q.match, 2, 'match', 'Match the following');
      take(Q.apply, 5, 'apply', 'Application');
    }
    return list;
  }

  build.quiz = function (b, host) {
    var box = el('div', { class: 'quiz' }, host);
    quiz.box = box;
    quizHome();
  };

  function quizHome() {
    var box = quiz.box; box.innerHTML = ''; quiz.state = null; quizRoom(false);
    el('h2', { class: 'block-h' }, box, 'Choose a quiz');
    var g = el('div', { class: 'cards quiz-choose' }, box);
    var fp = makePaper('full'), fm = fp.reduce(function (a, x) { return a + x.marks; }, 0);
    [['exit', 'Exit quiz', '5 questions · about 4 minutes · good for the end of the lesson', 5], ['full', 'Full assessment', fp.length + ' questions · ' + fm + ' marks · multiple choice, identify the diagram, predict the image, match the following, application', fm]].forEach(function (k) {
      var d = el('div', { class: 'mini-card' }, g);
      el('h3', {}, d, k[1]); el('p', {}, d, k[2]);
      var best = store.best[k[0]];
      el('p', { class: 'muted' }, d, best != null ? 'Best score on this device: ' + best + ' out of ' + k[3] : 'Not tried yet on this device.');
      var bt = el('button', { type: 'button', class: 'btn btn-primary btn-big', 'data-quiz': k[0] }, d, '▶ Start');
      bt.addEventListener('click', function () { quizStart(k[0]); });
    });
    el('p', { class: 'note' }, box, 'You get feedback after every answer. At the end you see your score, a review of every question and a “Try again” button with freshly mixed questions.');
  }

  function quizStart(kind) {
    var paper = makePaper(kind), total = 0;
    paper.forEach(function (p) { total += p.marks; });
    quiz.state = { kind: kind, paper: paper, i: 0, score: 0, total: total, log: [] };
    quizShow();
  }
  quiz.start = quizStart;

  /* While a question is open, only the quiz is on the page. */
  function quizRoom(on) { var h = quiz.box && quiz.box.closest('.below'); if (h) { h.classList.toggle('quiz-on', on); } }

  function quizShow() {
    var s = quiz.state, box = quiz.box, item = s.paper[s.i];
    box.innerHTML = ''; quizRoom(true);
    var top = el('div', { class: 'quiz-top' }, box);
    el('span', { class: 'quiz-count' }, top, 'Question ' + (s.i + 1) + ' of ' + s.paper.length);
    el('span', { class: 'badge badge-type' }, top, item.label);
    el('span', { class: 'quiz-score', 'aria-live': 'polite' }, top, 'Score: ' + s.score + ' / ' + s.total);
    var bar = el('div', { class: 'quiz-bar' }, box); el('span', { style: 'width:' + Math.round(100 * s.i / s.paper.length) + '%' }, bar);
    var body = el('div', { class: 'quiz-body' }, box);
    var foot = el('div', { class: 'quiz-foot' }, box);
    var next = el('button', { type: 'button', class: 'btn btn-primary btn-big', 'data-act': 'next' }, foot, s.i === s.paper.length - 1 ? 'See my score ▶' : 'Next question ▶');
    next.disabled = true;
    next.addEventListener('click', function () { s.i += 1; if (s.i >= s.paper.length) { quizEnd(); } else { quizShow(); } });
    var quit = el('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'quit' }, foot, 'Stop the quiz');
    quit.addEventListener('click', quizHome);
    function finish(marks, yours, correct) {
      s.score += marks; s.log.push({ item: item, marks: marks, yours: yours, correct: correct });
      box.querySelector('.quiz-score').textContent = 'Score: ' + s.score + ' / ' + s.total;
      next.disabled = false;
      try { next.focus({ preventScroll: true }); } catch (e) { /* ignore */ }
    }
    if (item.type === 'match') { quizMatch(item, body, finish); } else { quizChoice(item, body, finish); }
    quiz.current = item;
    store.seen[qKey(item.q)] = (store.seen[qKey(item.q)] || 0) + 1; save();
    if (s.i > 0 && box.scrollIntoView) { box.scrollIntoView({ block: 'start' }); }
  }

  function quizChoice(item, body, finish) {
    var q = item.q, right0 = item.type === 'predict' ? predictAnswer(q) : q.answer, fig = null, sim = null;
    // mixed order of the options, except for fixed lists and for names of pictures (A, B, C)
    var fixed = item.type === 'predict' || q.keep || q.options.every(function (t) { return /^\S*\s?[A-D]$/.test(t); });
    var at = q.options.map(function (t, i) { return i; }); if (!fixed) { at = shuffle(at); }
    var options = at.map(function (i) { return q.options[i]; }), answer = at.indexOf(right0);
    quiz.answer = answer;
    el('p', { class: 'quiz-q' }, body, q.q);
    if (q.views) {
      fig = el('div', { class: 'quiz-views' }, body);
      q.views.forEach(function (v) { var f = el('figure', {}, fig), cv = el('canvas', { width: 420, height: 420 }, f); el('figcaption', {}, f, v.label); if (window.EyeView) { window.EyeView.paint(cv, v.spec); } });
    }
    if (q.diagram) { fig = el('div', { class: 'quiz-fig' }, body); Sims.diagram(q.diagram, fig); }
    if (item.type === 'predict') {
      fig = el('div', { class: 'quiz-fig quiz-fig-wide' }, body);
      var st = { hideImage: true, rays: false, points: q.core === false }, k; for (k in q.state) { st[k] = q.state[k]; }
      sim = Sims.create(q.sim, fig, { static: true, simple: q.core !== false, state: st });
    }
    var opts = el('div', { class: 'options' }, body), fb = el('div', { class: 'feedback', 'aria-live': 'polite' }, body), btns = [];
    options.forEach(function (text, i) {
      var bt = el('button', { type: 'button', class: 'option', 'data-i': i }, opts, '<span class="opt-letter">' + 'ABCD'.charAt(i) + '</span> ' + text);
      bt.addEventListener('click', function () {
        if (body.classList.contains('answered')) { return; }
        body.classList.add('answered');
        var ok = i === answer;
        btns.forEach(function (x, j) { x.disabled = true; if (j === answer) { x.classList.add('right'); } });
        if (!ok) { bt.classList.add('wrong'); }
        fb.className = 'feedback ' + (ok ? 'good' : 'bad');
        fb.innerHTML = (ok ? '<b>✓ Correct.</b> ' : '<b>✗ Incorrect.</b> The correct answer is <b>' + options[answer] + '</b>. ') + q.why;
        if (sim) { sim.set({ hideImage: false, rays: q.core === false }); el('p', { class: 'muted' }, fb, 'The diagram now shows the image, calculated by the simulation.'); }
        finish(ok ? 1 : 0, options[i], options[answer]);
      });
      btns.push(bt);
    });
  }

  function quizMatch(item, body, finish) {
    var m = item.q, pairs = m.pairs, sel = null, left = [], right = [], matched = 0, marks = 0, missed = {};
    el('p', { class: 'quiz-q' }, body, m.title);
    el('p', { class: 'muted' }, body, 'Tap an item on the left, then tap its partner on the right. One mark for each pair you get right on the first try.');
    var grid = el('div', { class: 'match' }, body), colL = el('div', { class: 'match-col' }, grid), colR = el('div', { class: 'match-col' }, grid);
    var fb = el('div', { class: 'feedback', 'aria-live': 'polite' }, body);
    pairs.forEach(function (p, i) {
      var bt = el('button', { type: 'button', class: 'match-item', 'data-left': i, 'aria-pressed': 'false' }, colL, p[0]);
      bt.addEventListener('click', function () {
        if (bt.classList.contains('locked')) { return; }
        left.forEach(function (x) { x.classList.remove('selected'); x.setAttribute('aria-pressed', 'false'); });
        sel = i; bt.classList.add('selected'); bt.setAttribute('aria-pressed', 'true');
        fb.className = 'feedback'; fb.textContent = 'Now tap its partner on the right.';
      });
      left.push(bt);
    });
    shuffle(pairs.map(function (p, i) { return i; })).forEach(function (i) {
      var bt = el('button', { type: 'button', class: 'match-item', 'data-right': i }, colR, pairs[i][1]);
      bt.addEventListener('click', function () {
        if (bt.classList.contains('locked')) { return; }
        if (sel == null) { fb.className = 'feedback'; fb.textContent = 'First tap an item on the left.'; return; }
        if (sel === i) {
          matched += 1; if (!missed[i]) { marks += 1; }
          bt.classList.add('locked'); left[i].classList.add('locked'); left[i].classList.remove('selected');
          bt.setAttribute('data-n', matched); left[i].setAttribute('data-n', matched);
          bt.disabled = true; left[i].disabled = true;
          fb.className = 'feedback good'; fb.innerHTML = '<b>✓ Correct.</b> ' + pairs[i][0] + ' → ' + pairs[i][1] + '.';
          sel = null;
          if (matched === pairs.length) { fb.innerHTML += ' All pairs matched: ' + marks + ' of ' + pairs.length + ' on the first try.'; finish(marks, marks + ' of ' + pairs.length + ' pairs on the first try', pairs.map(function (p) { return p[0] + ' → ' + p[1]; }).join('; ')); }
        } else {
          missed[sel] = true; bt.classList.add('shake');
          setTimeout(function () { bt.classList.remove('shake'); }, 500);
          fb.className = 'feedback bad'; fb.innerHTML = '<b>✗ Not a pair.</b> Try another partner for “' + pairs[sel][0] + '”.';
        }
      });
      right.push(bt);
    });
    quiz.matchUI = { left: left, right: right };
  }

  function quizEnd() {
    var s = quiz.state, box = quiz.box, pct = Math.round(100 * s.score / s.total);
    box.innerHTML = ''; quizRoom(false);
    if (store.best[s.kind] == null || s.score > store.best[s.kind]) { store.best[s.kind] = s.score; save(); }
    markDone(s.kind === 'exit' ? 'quiz-exit' : 'quiz-full');
    var res = el('div', { class: 'result' }, box);
    el('div', { class: 'result-score' }, res, s.score + ' <span>/ ' + s.total + '</span>');
    el('div', { class: 'result-pct' }, res, pct + '%');
    el('p', { class: 'result-msg' }, res, pct >= 85 ? 'Excellent! You have understood mirrors and lenses very well.' : (pct >= 60 ? 'Good work. Look at the questions you missed and try once more.' : 'Keep going. Open the topics again, use the simulations, and then try again.'));
    var types = {}, tl = [];
    s.log.forEach(function (l) { if (!types[l.item.label]) { types[l.item.label] = { got: 0, of: 0 }; tl.push(l.item.label); } types[l.item.label].got += l.marks; types[l.item.label].of += l.item.marks; });
    table({ caption: 'Your score by type of question', head: ['Type of question', 'Marks'], rows: tl.map(function (t) { return [t, types[t].got + ' / ' + types[t].of]; }) }, box);
    var row = el('div', { class: 'hero-actions' }, box);
    var again = el('button', { type: 'button', class: 'btn btn-primary btn-big', 'data-act': 'retry' }, row, '↺ Try again');
    again.addEventListener('click', function () { quizStart(s.kind); });
    var home = el('button', { type: 'button', class: 'btn btn-soft btn-big', 'data-act': 'home' }, row, 'Choose another quiz');
    home.addEventListener('click', quizHome);
    el('h2', { class: 'block-h' }, box, 'Review');
    var rv = el('ol', { class: 'review' }, box);
    s.log.forEach(function (l) {
      var li = el('li', { class: l.marks === l.item.marks ? 'ok' : 'no' }, rv);
      el('p', { class: 'review-q' }, li, (l.item.q.q || l.item.q.title) + ' <span class="badge badge-type">' + l.item.label + '</span>');
      el('p', {}, li, '<b>Your answer:</b> ' + l.yours + ' &nbsp; ' + (l.marks === l.item.marks ? '✓' : '✗') + ' &nbsp; (' + l.marks + ' / ' + l.item.marks + ')');
      if (l.marks !== l.item.marks) { el('p', {}, li, '<b>Correct answer:</b> ' + l.correct); }
      if (l.item.q.why) { el('p', { class: 'muted' }, li, l.item.q.why); }
    });
  }

  /* ------------------------------------------------------------------ teacher guide and student tasks */
  function teacherPanel(sec, host) {
    var t = sec.teacher; if (!t) { return; }
    var d = el('section', { class: 'teacher-panel only-teacher', 'aria-label': 'Presenter notes' }, host);
    el('div', { class: 'panel-head' }, d, '<span>Presenter notes</span><span class="panel-time">⏱ ' + t.time + '</span>');
    var body = el('div', { class: 'panel-body' }, d);
    [['Before the experiment: ask', t.before], ['During the experiment: ask', t.during], ['After the experiment: ask', t.after]].forEach(function (grp) {
      if (!grp[1] || !grp[1].length) { return; }
      var col = el('div', { class: 'ask-group' }, body);
      el('h3', {}, col, grp[0]);
      grp[1].forEach(function (qa) {
        var row = el('div', { class: 'ask' }, col);
        el('p', { class: 'ask-q' }, row, '“' + qa.q + '”');
        var bt = el('button', { type: 'button', class: 'btn btn-chip', 'aria-expanded': 'false' }, row, 'Expected answer');
        var a = el('p', { class: 'ask-a' }, row, qa.a); a.hidden = true;
        bt.addEventListener('click', function () { a.hidden = !a.hidden; bt.setAttribute('aria-expanded', a.hidden ? 'false' : 'true'); });
      });
    });
    if (t.tip) { el('p', { class: 'panel-tip' }, body, '<b>Tip.</b> ' + t.tip); }
  }
  function studentPanel(sec, host) {
    var list = C.explore[sec.id]; if (!list) { return; }
    var d = el('section', { class: 'student-panel only-student', 'aria-label': 'Your tasks' }, host);
    el('h2', {}, d, 'Explore: your tasks');
    var ul = el('ul', { class: 'tasks' }, d);
    list.forEach(function (t, i) {
      var id = 'task-' + sec.id + '-' + i, li = el('li', {}, ul), lab = el('label', { 'for': id }, li);
      var cb = el('input', { type: 'checkbox', id: id }, lab); el('span', {}, lab, t);
      cb.checked = !!store.done[id];
      cb.addEventListener('change', function () { if (cb.checked) { store.done[id] = true; } else { delete store.done[id]; } save(); });
    });
  }

  /* ------------------------------------------------------------------ showing a section */
  var live = { sims: [], stage: null };

  /* Every simulation or widget of a topic is a scene on the stage. A prediction just before it opens as a card over it. */
  function split(sec) {
    var scenes = [], rest = [], i, b, nx, plan = lesson.active && C.plan[lesson.i].sec === sec.id ? C.plan[lesson.i].scenes : null;
    for (i = 0; i < sec.blocks.length; i++) {
      b = sec.blocks[i]; nx = sec.blocks[i + 1];
      if (b.t === 'predict' && nx && (nx.t === 'sim' || nx.t === 'widget')) { scenes.push({ block: nx, ask: b, tab: tabName(nx) }); i += 1; }
      else if (b.t === 'sim' || b.t === 'widget') { scenes.push({ block: b, ask: null, tab: tabName(b) }); }
      else { rest.push(b); }
    }
    if (plan && plan.length) { scenes = plan.map(function (id) { return scenes.filter(function (s) { return s.block.id === id; })[0]; }).filter(Boolean); }
    return { scenes: scenes, rest: rest };
  }
  function tabName(b) { return b.tab || (b.opts && b.opts.title) || (b.cfg && b.cfg.title) || (Sims.registry[b.kind] && Sims.registry[b.kind].title) || 'Activity'; }

  function show(id, start) {
    var sec = byId[id] || byId.home; id = sec.id;
    current = id; live.sims = []; live.stage = null;
    main.innerHTML = '';
    main.className = 'main color-' + sec.color;
    var parts = split(sec), i = order.indexOf(id), inLesson = lesson.active && C.plan[lesson.i].sec === id;
    document.body.classList.toggle('has-stage', parts.scenes.length > 0);
    $('topTitle').textContent = (sec.num !== '' ? sec.num + '. ' : '') + sec.title;
    document.title = sec.title + ' · Light: Mirrors and Lenses';
    if (!store.visited[id]) { store.visited[id] = true; save(); }
    lesson.sync();
    fitBars();
    if (parts.scenes.length) {
      live.stage = window.Stage.create(main, {
        scenes: parts.scenes, start: start || 0,
        ask: function (b, host, done) { predict(b, host, done); },
        widget: function (b, host) { return build.widget(b, host); },
        onSim: function (sim, b) { live.sims.push(sim); sim.on(function (st, api) { if (api.touched) { markDone(b.id); } }); },
        onScene: function (k) { if (lesson.active && inLesson) { lesson.scene = k; lesson.keep(); } },
        onNext: function () { if (inLesson && lesson.active) { lesson.next(); } else { go(order[Math.min(i + 1, order.length - 1)]); } },
        onPrev: function () { if (inLesson && lesson.active) { lesson.goto(lesson.i - 1); } else if (i > 0) { go(order[i - 1]); } },
        nextLabel: function () { return inLesson && lesson.active ? (lesson.i === C.plan.length - 1 ? 'Finish ✓' : 'Next stop ▶') : 'Next topic ▶'; },
        full: toggleBoard,
        read: function () { var d = $('below'); if (d && d.scrollIntoView) { d.scrollIntoView({ behavior: Sims._h.still() ? 'auto' : 'smooth' }); } },
        notes: sec.teacher || C.explore[sec.id] ? function (host) { teacherPanel(sec, host); studentPanel(sec, host); } : null
      });
    }
    var low = el('div', { class: 'below', id: 'below' }, main);
    if (id !== 'home') {
      var head = el('div', { class: 'sec-head' }, low);
      if (sec.num !== '') { el('span', { class: 'sec-num', 'aria-hidden': 'true' }, head, String(sec.num)); }
      el('h1', { class: 'sec-title' }, head, sec.title);
    }
    if (sec.objectives && sec.objectives.length) {
      var ob = el('section', { class: 'objectives', 'aria-label': 'Learning objectives' }, low);
      el('h2', {}, ob, 'Learning objectives');
      var ul = el('ul', {}, ob); sec.objectives.forEach(function (o) { el('li', {}, ul, o); });
    }
    if (!parts.scenes.length) {
      studentPanel(sec, low);
      if (sec.teacher) { var dt = el('details', { class: 'notes-fold only-teacher' }, low); el('summary', {}, dt, '✎ Presenter notes'); teacherPanel(sec, dt); }
    }
    parts.rest.forEach(function (b) { if (build[b.t]) { var w = el('div', { class: 'block block-' + b.t }, low); build[b.t](b, w); } });
    var pager = el('nav', { class: 'pager', 'aria-label': 'Previous and next topic' }, low);
    if (i > 0) { el('a', { class: 'btn btn-soft btn-big', href: '#/' + order[i - 1] }, pager, '◀ ' + (byId[order[i - 1]].short || byId[order[i - 1]].title)); } else { el('span', {}, pager); }
    if (inLesson) { // in the lesson, "next" is the next stop of the lesson
      var nb = el('button', { type: 'button', class: 'btn btn-primary btn-big' }, pager, lesson.i === C.plan.length - 1 ? 'Finish the lesson ✓' : 'Next stop: ' + C.plan[lesson.i + 1].title + ' ▶');
      nb.addEventListener('click', function () { lesson.next(); });
    } else if (i < order.length - 1) { el('a', { class: 'btn btn-primary btn-big', href: '#/' + order[i + 1] }, pager, (byId[order[i + 1]].short || byId[order[i + 1]].title) + ' ▶'); }
    order.forEach(function (k) { navItems[k].link.classList.toggle('active', k === id); if (k === id) { navItems[k].link.setAttribute('aria-current', 'page'); } else { navItems[k].link.removeAttribute('aria-current'); } });
    updateProgress();
    try { main.scrollTop = 0; if (window.scrollTo) { window.scrollTo(0, 0); } } catch (e) { /* not available */ }
  }
  /* The stage fills the screen below the bars. */
  function fitBars() {
    var h = 0; ['.topbar', '#lessonBar'].forEach(function (q) { var e = document.querySelector(q); h += e && !e.hidden ? e.offsetHeight : 0; });
    document.documentElement.style.setProperty('--bars', h + 'px');
  }
  function route() {
    var h = (window.location.hash || '').replace(/^#\/?/, '');
    if (h === 'main') { return; }
    var p = lesson.active ? C.plan[lesson.i] : null;
    show(byId[h] ? h : 'home', p && p.sec === h ? lesson.scene : 0);
  }
  function go(id) {
    if (window.location.hash === '#/' + id) { route(); } else { window.location.hash = '#/' + id; }
  }

  /* ------------------------------------------------------------------ modes, text size, full screen */
  function setMode(m) {
    store.mode = m === 'student' ? 'student' : 'teacher'; save();
    document.body.classList.toggle('mode-teacher', store.mode === 'teacher');
    document.body.classList.toggle('mode-student', store.mode === 'student');
    $('modeTeacher').classList.toggle('on', store.mode === 'teacher'); $('modeTeacher').setAttribute('aria-pressed', store.mode === 'teacher' ? 'true' : 'false');
    $('modeStudent').classList.toggle('on', store.mode === 'student'); $('modeStudent').setAttribute('aria-pressed', store.mode === 'student' ? 'true' : 'false');
  }
  function setSize(n) {
    store.size = ((n % 3) + 3) % 3; save();
    document.documentElement.setAttribute('data-size', String(store.size));
    $('textSize').textContent = ['Text: normal', 'Text: large', 'Text: extra large'][store.size];
    fitBars();
  }
  function fsElement() { return document.fullscreenElement || document.webkitFullscreenElement || null; }
  function setBoard(on) {
    document.body.classList.toggle('board', on);
    document.documentElement.classList.toggle('big-board', on && window.innerWidth > 1000);
    $('fullBtn').textContent = on ? '✕ Leave full screen' : '⛶ Full screen';
    fitBars();
    $('fullBtn').setAttribute('aria-pressed', on ? 'true' : 'false');
  }
  function toggleBoard() {
    var on = !document.body.classList.contains('board'), root = document.documentElement;
    setBoard(on);
    try {
      if (on) { var req = root.requestFullscreen || root.webkitRequestFullscreen; if (req) { var p = req.call(root); if (p && p.catch) { p.catch(function () { /* full screen refused: the large layout still applies */ }); } } }
      else if (fsElement()) { var ex = document.exitFullscreen || document.webkitExitFullscreen; if (ex) { ex.call(document); } }
    } catch (e) { /* ignore */ }
  }
  function onFsChange() { if (!fsElement() && document.body.classList.contains('board')) { setBoard(false); } }

  /* ------------------------------------------------------------------ the 40-minute guided lesson
   * The time comes from the clock of the device, so it stays right when the page sleeps, and the lesson
   * (stop, scene and time) is saved, so it goes on after the page is loaded again. */
  var lesson = { active: false, i: 0, scene: 0, total: 0, step: 0, running: false, timer: null, base: 0, baseStep: 0, since: 0 };
  lesson.update = function () {
    var run = lesson.running ? (Date.now() - lesson.since) / 1000 : 0;
    lesson.total = Math.floor(lesson.base + run); lesson.step = Math.floor(lesson.baseStep + run);
  };
  lesson.keep = function () { store.lesson = lesson.active ? { i: lesson.i, scene: lesson.scene, base: lesson.base, baseStep: lesson.baseStep, since: lesson.since, running: lesson.running, seen: Date.now() } : null; save(); };
  lesson.setRunning = function (on) {
    if (on === lesson.running) { return; }
    var run = lesson.running ? (Date.now() - lesson.since) / 1000 : 0;
    lesson.base += run; lesson.baseStep += run; lesson.since = Date.now(); lesson.running = on;
    lesson.update(); lesson.keep(); lesson.paint();
  };
  lesson.start = function () {
    lesson.active = true; lesson.i = 0; lesson.scene = 0; lesson.base = 0; lesson.baseStep = 0; lesson.since = Date.now(); lesson.running = true;
    setMode('teacher'); lesson.tick(); lesson.keep(); go(C.plan[0].sec);
  };
  lesson.resume = function () {
    var s = store.lesson; if (!s) { lesson.start(); return; }
    lesson.active = true; lesson.i = Math.min(s.i, C.plan.length - 1); lesson.scene = s.scene || 0; lesson.base = s.base; lesson.baseStep = s.baseStep; lesson.since = s.since; lesson.running = s.running;
    lesson.tick(); lesson.keep(); go(C.plan[lesson.i].sec);
  };
  lesson.stop = function () { lesson.active = false; lesson.running = false; if (lesson.timer) { clearInterval(lesson.timer); lesson.timer = null; } lesson.keep(); lesson.sync(); fitBars(); };
  lesson.tick = function () {
    if (lesson.timer) { clearInterval(lesson.timer); }
    lesson.timer = setInterval(function () { if (lesson.active) { lesson.update(); lesson.paint(); if (lesson.total % 15 === 0) { lesson.keep(); } } }, 1000);
    lesson.update();
  };
  lesson.goto = function (i) {
    lesson.i = Math.max(0, Math.min(C.plan.length - 1, i)); lesson.scene = 0;
    var run = lesson.running ? (Date.now() - lesson.since) / 1000 : 0; lesson.base += run; lesson.baseStep = 0; lesson.since = Date.now();
    lesson.update(); lesson.keep(); go(C.plan[lesson.i].sec);
  };
  lesson.next = function () { if (lesson.i === C.plan.length - 1) { lesson.stop(); go('home'); } else { lesson.goto(lesson.i + 1); } };
  lesson.paint = function () {
    var p = C.plan[lesson.i], over = lesson.step > p.min * 60;
    $('lessonClock').textContent = clock(lesson.step) + ' / ' + pad(p.min) + ':00';
    $('lessonTotal').textContent = 'Lesson ' + clock(lesson.total) + ' / 40:00';
    $('lessonBar').classList.toggle('over', over);
    $('lessonPause').textContent = lesson.running ? '❚❚ Timer' : '▶ Timer';
    $('lessonPause').setAttribute('aria-pressed', lesson.running ? 'false' : 'true');
  };
  lesson.sync = function () {
    var bar = $('lessonBar');
    bar.hidden = !lesson.active;
    document.body.classList.toggle('lesson-on', lesson.active);
    if (!lesson.active) { return; }
    var p = C.plan[lesson.i];
    $('lessonStop').textContent = 'Stop ' + (lesson.i + 1) + ' of ' + C.plan.length;
    $('lessonTitle').textContent = p.title + ' · ' + p.min + ' min';
    $('lessonWhat').textContent = p.what;
    $('lessonPrev').disabled = lesson.i === 0;
    $('lessonNext').textContent = lesson.i === C.plan.length - 1 ? 'Finish ✓' : 'Next stop ▶';
    $('lessonHere').hidden = current === p.sec;
    lesson.paint();
  };

  /* ------------------------------------------------------------------ wiring */
  $('modeTeacher').addEventListener('click', function () { setMode('teacher'); });
  $('modeStudent').addEventListener('click', function () { setMode('student'); });
  $('textSize').addEventListener('click', function () { setSize(store.size + 1); });
  $('fullBtn').addEventListener('click', toggleBoard);
  $('menuBtn').addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
  $('navClose').addEventListener('click', function () { document.body.classList.remove('nav-open'); });
  $('resetProgress').addEventListener('click', function () {
    var ok = typeof window.confirm === 'function' ? window.confirm('Clear the progress saved on this device?') : true;
    if (!ok) { return; }
    store.done = {}; store.visited = {}; store.best = {}; store.seen = {}; save(); show(current);
  });
  $('lessonPrev').addEventListener('click', function () { lesson.goto(lesson.i - 1); });
  $('lessonNext').addEventListener('click', function () { lesson.next(); });
  $('lessonMenu').addEventListener('click', function () { document.body.classList.toggle('nav-open'); });
  $('lessonPause').addEventListener('click', function () { lesson.setRunning(!lesson.running); });
  $('lessonEnd').addEventListener('click', function () { lesson.stop(); show(current); });
  document.querySelector('.skip-link').addEventListener('click', function (e) { e.preventDefault(); main.focus(); });
  $('lessonHere').addEventListener('click', function () { go(C.plan[lesson.i].sec); });
  window.addEventListener('resize', fitBars);
  window.Stage.keys(function () { return live.stage; }, toggleBoard, function (d) {
    if (!lesson.active) { return false; }
    if (current === 'quiz' && (d > 0 || quiz.state)) { // the clicker starts the exit quiz and goes on after an answer
      var qb = d > 0 && quiz.box.querySelector(quiz.state ? '[data-act="next"]:not(:disabled)' : '[data-quiz="exit"]');
      if (qb) { qb.click(); } return !!qb;
    }
    if (d > 0) { lesson.next(); } else { lesson.goto(lesson.i - 1); } return true; });
  document.addEventListener('fullscreenchange', onFsChange);
  document.addEventListener('webkitfullscreenchange', onFsChange);
  window.addEventListener('hashchange', route);

  setMode(store.mode);
  setSize(store.size);
  if (store.lesson && Date.now() - store.lesson.seen < 5400000) { lesson.resume(); } else { store.lesson = null; route(); }
  Sims.startClock();

  /* A small handle for the tests in the "tests" folder. */
  window.LightApp = { go: go, show: show, lesson: lesson, quiz: quiz, store: store, setMode: setMode, setSize: setSize, toggleBoard: toggleBoard, tasks: tasks, live: live, markDone: markDone };
}());
