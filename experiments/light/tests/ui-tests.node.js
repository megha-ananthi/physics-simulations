/*
 * ui-tests.node.js — OPTIONAL developer test. The website does not need it.
 *
 * It loads index.html in a simulated browser (jsdom) and presses every button,
 * moves every slider, drags every handle, answers the quizzes and walks through
 * the 40-minute lesson, checking the results against the physics engine.
 *
 * Run (developers only):   npm install jsdom   then   node tests/ui-tests.node.js
 */
'use strict';
var path = require('path'), fs = require('fs');
var JSDOM, VirtualConsole;
try { var j = require('jsdom'); JSDOM = j.JSDOM; VirtualConsole = j.VirtualConsole; }
catch (e) { console.log('This optional test needs jsdom:  npm install jsdom'); process.exit(2); }

var SITE = path.resolve(__dirname, '..');
var results = [], group = '';
function ok(cond, name, detail) { results.push({ group: group, name: name, ok: !!cond, detail: detail || '' }); if (!cond) { console.log('FAIL  [' + group + '] ' + name + (detail ? '  → ' + detail : '')); } }
function near(a, b, tol, name) { ok(Math.abs(a - b) <= tol, name, 'got ' + a + ', expected ' + b); }
function wait(ms) { return new Promise(function (r) { setTimeout(r, ms); }); }

function load(hash, storage, asFile) {
  var errors = [], vc = new VirtualConsole();
  vc.on('jsdomError', function (e) { if (!/Not implemented/.test(e.message)) { errors.push(String(e.detail && e.detail.stack || e.message)); } });
  vc.on('error', function (e) { errors.push(String(e)); });
  var html = fs.readFileSync(path.join(SITE, 'index.html'), 'utf8');
  var url = 'file://' + path.join(SITE, 'index.html');
  if (!asFile) { // serve it as a normal web page: put the files inline so that browser storage works as on GitHub Pages
    html = html.replace(/<script src="([^"]+)"><\/script>/g, function (m, src) { return '<script>' + fs.readFileSync(path.join(SITE, src), 'utf8') + '</' + 'script>'; })
      .replace(/<link rel="stylesheet" href="([^"]+)">/g, function (m, href) { return '<style>' + fs.readFileSync(path.join(SITE, href), 'utf8') + '</style>'; });
    url = 'https://example.github.io/light/';
  }
  var dom = new JSDOM(html, { runScripts: 'dangerously', resources: 'usable', pretendToBeVisual: true, url: url + (hash || ''), virtualConsole: vc,
    beforeParse: function (w) { if (storage) { try { w.localStorage.setItem('light-mirrors-lenses-v1', storage); } catch (e) { /* ignore */ } } w.confirm = function () { return true; }; w.matchMedia = undefined; /* no animation here: presets and Reset act at once (browser-tests.node.js checks the real glide) */ } });
  return new Promise(function (res) { dom.window.addEventListener('load', function () { setTimeout(function () { res({ w: dom.window, errors: errors, dom: dom }); }, 60); }); });
}

function svgClean(svg) { if (!svg) { return true; } var s = svg.outerHTML; return !/NaN|undefined|Infinity/.test(s); }
function textClean(elm) { return !/NaN|undefined|\bnull\b|Infinity/.test(elm.textContent); }
function fire(w, elm, type, init) { var E = /^pointer/.test(type) ? w.PointerEvent : (/^mouse|click/.test(type) ? w.MouseEvent : w.Event); init = init || {}; init.bubbles = true; init.cancelable = true; elm.dispatchEvent(new E(type, init)); }
function click(w, elm) { fire(w, elm, 'click'); }
function setRange(w, inp, v) { inp.value = String(v); fire(w, inp, 'input'); }
function stubRect(sim) { if (!sim.svg) { return; } sim.svg.getBoundingClientRect = function () { return { left: 0, top: 0, width: sim.W, height: sim.H, right: sim.W, bottom: sim.H }; }; }
function dragHandle(w, sim, key, from, to) {
  var h = sim.svg.querySelector('[data-drag="' + key + '"]');
  if (!h) { return false; }
  stubRect(sim);
  fire(w, h.querySelector('circle') || h, 'pointerdown', { clientX: from.x, clientY: from.y, pointerId: 1 });
  fire(w, sim.svg, 'pointermove', { clientX: (from.x + to.x) / 2, clientY: (from.y + to.y) / 2, pointerId: 1 });
  fire(w, sim.svg, 'pointermove', { clientX: to.x, clientY: to.y, pointerId: 1 });
  fire(w, sim.svg, 'pointerup', { clientX: to.x, clientY: to.y, pointerId: 1 });
  return true;
}
function handlePos(sim, key) { var c = sim.svg.querySelector('[data-drag="' + key + '"] circle'); return c ? { x: parseFloat(c.getAttribute('cx')), y: parseFloat(c.getAttribute('cy')) } : null; }

/* Generic exercise of one simulation: every control, the toolbar, the steps, every handle. */
function exercise(w, sim, label) {
  group = label;
  var root = sim.root, initial = JSON.stringify(sim.state);
  ok(svgClean(sim.svg), 'first drawing has no broken numbers');
  if (sim.state.step) { ok(!root.querySelector('.sim-step').hidden, 'this simulation opens in step-by-step view'); sim.set({ step: 0 }); }
  if (!sim.svg) { ok(sim.pic.children.length > 0, 'the picture is built'); }
  // toolbar
  var play = root.querySelector('[data-act="play"]');
  if (play && !play.hidden) {
    ok(root.querySelectorAll('.flow').length > 0, 'animated light rays are drawn');
    ok(root.querySelectorAll('.ray-arrow').length > 0, 'rays carry direction arrows');
    click(w, play); ok(root.getAttribute('data-playing') === '0' && /Play/.test(play.textContent), 'Pause stops the animation and the button offers Play');
    click(w, play); ok(root.getAttribute('data-playing') === '1' && /Pause/.test(play.textContent), 'Play starts it again');
  }
  var lab = root.querySelector('[data-act="labels"]');
  if (lab && sim.svg) {
    var n1 = sim.svg.querySelectorAll('.lbl').length;
    click(w, lab); var n0 = sim.svg.querySelectorAll('.lbl').length;
    ok(n1 > 0 && n0 === 0 && /Show labels/.test(lab.textContent), 'Hide labels removes every label (' + n1 + ' → ' + n0 + ')');
    click(w, lab); ok(sim.svg.querySelectorAll('.lbl').length === n1, 'Show labels brings them back');
  }
  var steps = root.querySelector('[data-act="steps"]');
  if (steps) {
    sim.reset(); sim.set({ step: 0 });
    var full = sim.svg.querySelectorAll('*').length;
    if (sim.kind === 'curved' || sim.kind === 'lens') { sim.set({ rays: true }); full = sim.svg.querySelectorAll('*').length; }
    click(w, steps);
    var box = root.querySelector('.sim-step'), total = sim.cfg.steps(sim.state, sim).length, prev = 0, mono = true, k;
    ok(!box.hidden && /Step 1 of/.test(box.textContent), 'Step-by-step opens at step 1');
    for (k = 1; k <= total; k++) {
      var cnt = sim.svg.querySelectorAll('*').length;
      if (cnt < prev) { mono = false; }
      prev = cnt;
      ok(new RegExp('Step ' + k + ' of ' + total).test(box.textContent), 'step ' + k + ' shows its explanation');
      if (k < total) { click(w, root.querySelector('[data-act="step-next"]')); }
    }
    ok(mono, 'each step adds to the diagram');
    ok(prev === full, 'the last step shows the complete diagram', prev + ' vs ' + full);
    click(w, root.querySelector('[data-act="step-prev"]')); ok(sim.state.step === total - 1, 'Back goes one step back');
    click(w, root.querySelector('[data-act="step-next"]')); click(w, root.querySelector('[data-act="step-next"]'));
    ok(sim.state.step === 0 && box.hidden, 'Done closes the steps');
    sim.reset();
  }
  // sliders
  Array.prototype.forEach.call(root.querySelectorAll('.ctrl input[type="range"]'), function (inp) {
    var key = inp.getAttribute('data-key'), mn = parseFloat(inp.min), mx = parseFloat(inp.max);
    [mn, mx, (mn + mx) / 2, mn + (mx - mn) * 0.27].forEach(function (v) {
      var step = parseFloat(inp.step) || 1; v = Math.round(v / step) * step; if (inp.closest('.ctrl').hidden) { return; }
      setRange(w, inp, v);
      ok(svgClean(sim.svg) && textClean(root.querySelector('.sim-readout')), 'slider “' + key + '” = ' + v + ' draws cleanly');
    });
    setRange(w, inp, mn + (mx - mn) * 0.5);
    ok(typeof sim.state[key] === 'number' && isFinite(sim.state[key]), 'slider “' + key + '” changes the state');
  });
  // choices
  Array.prototype.forEach.call(root.querySelectorAll('.ctrl .seg-btn'), function (b) {
    click(w, b);
    var key = b.getAttribute('data-key');
    ok(String(sim.state[key]) === b.getAttribute('data-val') && b.getAttribute('aria-pressed') === 'true', 'choice “' + key + ' = ' + b.getAttribute('data-val') + '” is selected');
    ok(svgClean(sim.svg) && textClean(root.querySelector('.sim-readout')), 'choice “' + b.getAttribute('data-val') + '” draws cleanly');
  });
  // tick boxes
  Array.prototype.forEach.call(root.querySelectorAll('.ctrl input[type="checkbox"]'), function (cb) {
    var key = cb.getAttribute('data-key'), before = !!sim.state[key];
    cb.checked = !before; fire(w, cb, 'change');
    ok(!!sim.state[key] === !before && svgClean(sim.svg), 'tick box “' + key + '” switches on and off');
    cb.checked = before; fire(w, cb, 'change');
  });
  // preset buttons and action buttons
  Array.prototype.forEach.call(root.querySelectorAll('.ctrl [data-preset], .ctrl [data-act]'), function (b) {
    if (b.closest('.ctrl').hidden) { return; }
    click(w, b);
    ok(svgClean(sim.svg) && textClean(root.querySelector('.sim-readout')), 'button “' + b.textContent + '” works');
  });
  // handles
  sim.reset();
  if (!sim.svg) { sim.reset(); if (sim.kind === 'sidename') { ok(sim.state.low === 0 && sim.state.pick === '' && sim.state.score[1] === 0, 'Reset starts again with a new hidden mirror'); return; } var plain = function (j) { var o = JSON.parse(j); delete o.order; return JSON.stringify(o); }; /* the glasses are mixed again on Reset */ ok(plain(JSON.stringify(sim.state)) === plain(initial), 'Reset restores the starting set-up'); return; }
  var keys = Array.prototype.map.call(sim.svg.querySelectorAll('[data-drag]'), function (h) { return h.getAttribute('data-drag'); });
  keys.forEach(function (key) {
    sim.reset();
    var before = JSON.stringify(sim.state), p = handlePos(sim, key) || { x: 500, y: 250 };
    var moved = false;
    [{ x: p.x - 90, y: p.y - 60 }, { x: p.x + 70, y: p.y + 50 }, { x: p.x - 60, y: p.y + 70 }].forEach(function (to) {
      dragHandle(w, sim, key, p, to);
      if (JSON.stringify(sim.state) !== before) { moved = true; }
      p = handlePos(sim, key) || to;
    });
    ok(moved, 'dragging the “' + key + '” handle changes the experiment');
    ok(svgClean(sim.svg) && textClean(root.querySelector('.sim-readout')), 'after dragging “' + key + '” the drawing is clean');
  });
  // reset
  var rb = root.querySelector('[data-act="reset"]');
  click(w, rb);
  ok(JSON.stringify(sim.state) === initial, 'Reset experiment restores the starting set-up');
}

/* Opens the scene with this block id and returns its simulation. */
function scene(App, sec, id) {
  App.show(sec); var st = App.live.stage, i = st.scenes.map(function (s) { return s.block.id; }).indexOf(id);
  if (i < 0) { throw new Error('no scene ' + id + ' in ' + sec); }
  st.scene(i); return st.sim();
}
function readout(sim) { return sim.root.querySelector('.sim-readout').textContent + (sim.root.querySelector('.st-side') ? sim.root.querySelector('.st-side').textContent : ''); }

async function main() {
  var L = await load('');
  var w = L.w, d = w.document, App = w.LightApp, C = w.LessonContent, O = w.Optics, Sims = w.Sims;

  group = 'Page';
  ok(!!App && !!C && !!O && !!Sims, 'all four scripts load');
  ok(d.querySelectorAll('#nav .nav-link').length === 16, 'the sidebar lists the start page and 15 topics');
  var wanted = ['Introduction to light', 'Reflection of light', 'Incident ray, reflected ray and normal', 'Laws of reflection', 'Plane mirrors', 'Image formation by plane mirrors', 'Spherical mirrors',
    'Concave and convex mirrors', 'Converging and diverging light rays', 'Convex and concave lenses', 'Image formation by lenses', 'Real and virtual images', 'Applications of mirrors and lenses',
    'Interactive experiments', 'Practice questions and assessment'];
  wanted.forEach(function (t, i) { ok(C.sections[i + 1].title === t && C.sections[i + 1].num === i + 1, 'module ' + (i + 1) + ' is “' + t + '”'); });
  ok(/Start here/.test(d.getElementById('topTitle').textContent), 'the start page opens first');

  /* ---------- every section: content, teacher guide, simulations ---------- */
  for (var si = 0; si < C.sections.length; si++) {
    var sec = C.sections[si];
    App.show(sec.id);
    group = 'Section: ' + sec.title;
    if (sec.id !== 'home') { ok(d.querySelector('#main h1').textContent === sec.title, 'heading is shown'); }
    var stg = App.live.stage; if (stg) { stg.scenes.forEach(function (x, q) { stg.scene(q); }); ok(d.querySelectorAll('.st-tab').length === stg.scenes.length && stg.scenes.every(function (x) { return !!x.block.tab; }), 'every scene has a short tab name'); }
    if (sec.objectives.length) { ok(d.querySelectorAll('#main .objectives li').length === sec.objectives.length, 'learning objectives are listed'); }
    var tp = d.querySelector('#main .teacher-panel');
    ok(!!tp && tp.querySelectorAll('.ask-group').length === 3, 'teacher guide has questions for before, during and after');
    var askBtn = tp.querySelector('.ask .btn'), askA = tp.querySelector('.ask .ask-a');
    click(w, askBtn); ok(!askA.hidden, 'an “Expected answer” button shows the answer'); click(w, askBtn); ok(askA.hidden, '…and hides it again');
    ok(d.querySelectorAll('#main .student-panel li').length === C.explore[sec.id].length, 'student tasks are listed');
    ok(textClean(d.getElementById('main')), 'no broken text on the page');
    var sims = App.live.sims.slice();
    for (var k = 0; k < sims.length; k++) { exercise(w, sims[k], sec.title + ' › ' + sims[k].root.querySelector('.sim-title').textContent); }
    // predictions
    group = 'Section: ' + sec.title;
    Array.prototype.forEach.call(d.querySelectorAll('#main .st-ask .predict, #main .block-predict .predict'), function (p, pi) {
      var spec = sec.blocks.filter(function (b) { return b.t === 'predict' && b.q === p.querySelector('.predict-q').innerHTML || b.t === 'predict' && p.querySelector('.predict-q').textContent === b.q; })[0], opts = p.querySelectorAll('.option');
      var wrongIdx = spec.answer === 0 ? 1 : 0;
      click(w, opts[wrongIdx]);
      ok(opts[wrongIdx].classList.contains('wrong') && opts[spec.answer].classList.contains('right') && /Not this time/.test(p.querySelector('.feedback').textContent), 'prediction ' + (pi + 1) + ': a wrong choice gets instant feedback and shows the right answer');
      click(w, p.querySelector('[data-act="again"]'));
      ok(!opts[wrongIdx].disabled && p.querySelector('.feedback').textContent === '', 'prediction ' + (pi + 1) + ': “Ask again” clears it');
      click(w, opts[spec.answer]);
      ok(opts[spec.answer].classList.contains('right') && /Good prediction/.test(p.querySelector('.feedback').textContent), 'prediction ' + (pi + 1) + ': the right choice is confirmed');
      ok(App.store.done[spec.id] === true, 'prediction ' + (pi + 1) + ' is counted in the progress tracker');
    });
    // reveal rows
    Array.prototype.forEach.call(d.querySelectorAll('#main .block-reveal .reveal-row'), function (r) {
      var b = r.querySelector('.btn'), a = r.querySelector('.reveal-a');
      click(w, b); var shown = !a.hidden; click(w, b);
      ok(shown && a.hidden, 'quick check: “Show answer” shows and hides the answer');
    });
  }
  ok(L.errors.length === 0, 'no script errors while using every section', L.errors.slice(0, 3).join(' | '));

  /* ---------- physics shown on screen agrees with the engine ---------- */
  group = 'Reflection lab';
  var refl = scene(App, 'laws', 's-laws');
  [0, 10, 25, 40, 55, 70, 85].forEach(function (a) {
    [-20, 0, 15].forEach(function (t) {
      refl.set({ i: a, tilt: t });
      var q = refl.cfg.geom(refl.state);
      near(q.ai, a, 1e-6, 'angle of incidence on screen is ' + a + '° (mirror tilt ' + t + '°)');
      near(q.ar, a, 1e-6, 'angle of reflection equals it (' + a + '°)');
      ok(readout(refl).indexOf('∠i' ) >= 0 && readout(refl).split(a + '°').length >= 3, 'readout shows both angles as ' + a + '°');
    });
  });
  refl.set({ i: 30, tilt: 0 }); ok(/60°/.test(readout(refl)), 'i = 30° → ray makes 60° with the mirror');
  refl.reset();
  var recBtn = refl.root.querySelector('[data-act="record"]');
  [20, 35, 50, 0].forEach(function (a) { refl.set({ i: a }); click(w, recBtn); });
  var rows = refl.root.querySelectorAll('.st-side table.data tbody tr');
  ok(rows.length === 4 && /20°/.test(rows[0].textContent) && /0°/.test(rows[3].textContent), 'Record adds one row per reading to the observation table');
  ok(Array.prototype.every.call(rows, function (r) { var c = r.querySelectorAll('td'); return c[1].textContent === c[2].textContent; }), 'in every row ∠i = ∠r');
  click(w, refl.root.querySelector('[data-act="clear"]')); ok(refl.state.records.length === 0, 'Clear table empties it');
  stubRect(refl);
  refl.dragTo('src', { x: 500 - 300 * Math.sin(Math.PI / 6), y: 410 - 300 * Math.cos(Math.PI / 6) }); ok(refl.state.i === 30, 'dragging the torch to 30° left of the normal sets ∠i = 30°');
  refl.dragTo('src', { x: 500 + 300 * Math.sin(Math.PI / 4), y: 410 - 300 * Math.cos(Math.PI / 4) }); ok(refl.state.i === -45, 'dragging it to the right side works too (45°)');
  var law2 = scene(App, 'laws', 's-law2');
  law2.set({ bend: 0 }); ok(/seen on the paper/.test(readout(law2)), 'second law: flat paper shows the reflected beam');
  law2.set({ bend: 40 }); ok(/no longer on the bent paper/.test(readout(law2)), 'second law: bent paper loses the beam');

  group = 'Straight-line and surface';
  var st = scene(App, 'light', 's-straight');
  click(w, st.root.querySelector('[data-act="line"]')); ok(/reaches the eye/.test(readout(st)), 'holes in line → light reaches the eye');
  st.set({ cy: 320 }); ok(/stopped at card/.test(readout(st)), 'move only the candle → light is blocked');
  click(w, st.root.querySelector('[data-act="line"]')); ok(/reaches the eye/.test(readout(st)), 'line up again for the new candle position → light passes');
  click(w, st.root.querySelector('[data-act="mix"]')); ok(/stopped at card 2/.test(readout(st)), 'moving the middle card blocks the light at card 2');
  var sf = scene(App, 'reflection', 's-surface');
  sf.set({ rough: 0 }); ok(sf.cfg.spread(sf.cfg.trace(sf.state)) < 1e-6 && /stay parallel/.test(readout(sf)), 'smooth surface: reflected rays stay parallel');
  sf.set({ rough: 10 }); ok(sf.cfg.spread(sf.cfg.trace(sf.state)) > 25 && /scatter/.test(readout(sf)), 'rough surface: reflected rays scatter');
  ok(sf.cfg.trace(sf.state).every(function (r) { return Math.abs(r.i - r.r) < 1e-6; }), 'on the rough surface every ray still has ∠i = ∠r at its own spot');

  group = 'Plane mirror';
  var pl = scene(App, 'planeimage', 's-plane');
  [[360, 250], [200, 150], [480, 400], [120, 300]].forEach(function (p) {
    pl.set({ ox: p[0], oy: p[1] });
    var q = pl.cfg.geom(pl.state);
    near(q.dObj, q.dImg, 1e-9, 'object distance = image distance (' + q.dObj + ' cm)');
    ok(q.rays.every(function (r) { return !r.ok || Math.abs(r.i - r.r) < 1e-6; }), 'both drawn rays obey ∠i = ∠r');
    ok(readout(pl).indexOf(Math.round(q.dObj) + ' cm') >= 0, 'readout shows the distance');
  });
  pl.set({ ox: 360, oy: 250, mx: 560 }); var im0 = pl.cfg.geom(pl.state).img.x;
  pl.set({ mx: 540 }); near(pl.cfg.geom(pl.state).img.x, im0 - 40, 1e-9, 'moving the mirror 5 cm towards the candle moves the image 10 cm');
  pl.set({ ex: 300, ey: 80, ox: 500, oy: 430 }); ok(/cannot see the image/.test(readout(pl)) || pl.cfg.geom(pl.state).seen, 'if the reflected ray would miss the mirror, the page says so');

  group = 'Curved mirror';
  App.show('curved');
  var cm = scene(App, 'curved', 's-curved'); cm.set({ points: true, rays: true });
  function presetClick(sim, name) { var b = Array.prototype.filter.call(sim.root.querySelectorAll('[data-preset]'), function (x) { return x.textContent === name && !x.closest('.ctrl').hidden; })[0]; click(w, b); }
  cm.set({ type: 'concave', f: 15 });
  var expectM = { 'Beyond C': /real, inverted.*diminished/, 'At C': /real, inverted.*same size/, 'Between C and F': /real, inverted.*enlarged/, 'At F': /no image nearby/, 'Between F and P': /virtual, erect.*enlarged/ };
  Object.keys(expectM).forEach(function (name) { presetClick(cm, name); ok(expectM[name].test(readout(cm)), 'concave, object ' + name + ' → ' + expectM[name].source.replace(/\.\*/g, ' … ')); });
  [10, 15, 20, 25].forEach(function (f) {
    [5, 12.5, 30, 47.5, 80].forEach(function (dd) {
      cm.set({ type: 'concave', f: f, d: dd, rays: true, r1: true, r2: true, r3: true, r4: true });
      var q = cm.cfg.calc(cm.state), ref = O.mirrorImage(-dd, -f);
      ok(q.res.atInfinity === ref.atInfinity && (ref.atInfinity || Math.abs(q.res.v - ref.v) < 1e-9), 'concave f=' + f + ', object ' + dd + ' cm: image position follows the mirror formula');
      ok(svgClean(cm.svg), 'diagram with all four rays draws cleanly (f=' + f + ', d=' + dd + ')');
      cm.set({ type: 'convex' });
      var qc = cm.cfg.calc(cm.state);
      ok(/virtual, erect.*diminished/.test(readout(cm)) && qc.res.v > 0 && qc.res.v < f, 'convex f=' + f + ', object ' + dd + ' cm: virtual, erect, diminished, between P and F');
    });
  });
  cm.set({ type: 'concave', f: 15, d: 20, formula: true }); ok(/v = uf\/\(u − f\) = -60 cm/.test(readout(cm)) && /m = −v\/u = -3/.test(readout(cm)), 'formula line shows v = −60 cm and m = −3 for u = −20 cm, f = −15 cm');
  stubRect(cm); cm.dragTo('obj', { x: cm.state.px - 30 * 6 + 2, y: 200 }); ok(cm.state.d === 30, 'dragging the object near C snaps exactly to C (30 cm)');
  cm.reset();

  group = 'Lens';
  App.show('lensimage');
  var ls = scene(App, 'lensimage', 's-lens'); ls.set({ points: true, rays: true });
  ls.set({ type: 'convex', f: 15 });
  var expectL = { 'Beyond 2F₁': /real, inverted.*diminished/, 'At 2F₁': /real, inverted.*same size/, 'Between F₁ and 2F₁': /real, inverted.*enlarged/, 'At F₁': /no image nearby/, 'Between F₁ and O': /virtual, erect.*enlarged/ };
  Object.keys(expectL).forEach(function (name) { presetClick(ls, name); ok(expectL[name].test(readout(ls)), 'convex lens, object ' + name + ' → ' + expectL[name].source.replace(/\.\*/g, ' … ')); });
  [10, 15, 20].forEach(function (f) {
    [5, 12.5, 30, 47.5, 70].forEach(function (dd) {
      ls.set({ type: 'convex', f: f, d: dd, rays: true, r1: true, r2: true, r3: true });
      var q = ls.cfg.calc(ls.state), ref = O.lensImage(-dd, f);
      ok(ref.atInfinity ? q.res.atInfinity : Math.abs(q.res.v - ref.v) < 1e-9, 'convex lens f=' + f + ', object ' + dd + ' cm: image position follows the lens formula');
      ok(svgClean(ls.svg), 'diagram with all three rays draws cleanly');
      ls.set({ type: 'concave' });
      ok(/virtual, erect.*diminished/.test(readout(ls)), 'concave lens f=' + f + ', object ' + dd + ' cm: virtual, erect, diminished');
    });
  });
  ls.set({ type: 'convex', f: 15, d: 20, formula: true }); ok(/v = uf\/\(u \+ f\) = 60 cm/.test(readout(ls)) && /m = v\/u = -3/.test(readout(ls)), 'formula line shows v = 60 cm and m = −3 for u = −20 cm, f = 15 cm');
  ls.reset();

  group = 'Review fixes';
  ['concave', 'convex'].forEach(function (type) { [3, 6, 8].forEach(function (u) {
    var f = type === 'concave' ? -15 : 15, r = O.mirrorDiagram(-u, 8, f, 18.6, [1, 3]).rays[0], x = r.hit.x - r.hit.y * r.dir.x / r.dir.y;
    ok(Math.abs(x - f) < 1e-6, type + ', object at ' + u + ' cm: ray 1 passes exactly through F', x);
  }); });
  var l3 = scene(App, 'lensimage', 's-lensrays'); l3.set({ d: 15, r3: true, rays: true, step: 0 }); ok(/would miss this lens here/.test(l3.cfg.steps(l3.state, l3).join(' ')), 'a ray that is not drawn is not described');
  var tl = scene(App, 'laws', 's-tilt'), tr = tl.root.querySelector('input[data-key="tilt"]'), dir0 = tl.state.tilt - tl.state.i;
  setRange(w, tr, 5); ok(tl.state.tilt === 5 && tl.state.tilt - tl.state.i === dir0 && Math.abs(tl.state.i) === 15, 'tilting the mirror leaves the torch where it is: the angle of incidence changes');
  var su = scene(App, 'beams', 's-sun'), wide = -1, grows = true;
  su.set({ device: 'convex' }); for (var pp = 5; pp <= 60; pp += 1) { su.set({ sx: pp }); var c1 = su.cfg.geom(su.state).spotCm; if (c1 != null) { if (c1 < wide - 1e-6) { grows = false; } wide = c1; } }
  ok(grows && /whole paper/.test(readout(su)), 'convex mirror: the bright patch only grows with distance, until it covers the paper');
  var fv = scene(App, 'apps', 's-fov'); [25, 45, 75].forEach(function (R) { fv.set({ R: R }); var fg = fv.cfg.geom(fv.state); ok(fg.seenC >= fg.seenP + 2, 'side mirror, R = ' + R + ': the convex mirror shows clearly more cars (' + fg.seenP + ' / ' + fg.seenC + ')'); });
  var pk = scene(App, 'curved', 's-curved'); ok(!/real|virtual|focal/.test(readout(pk)) && pk.root.querySelector('[data-act="steps"]').hidden, 'the simple view uses only plain words and no ray construction');
  pk.set({ d: 15.5 }); ok(/a big blur/.test(pk.root.querySelector('.st-band').textContent), 'near F the reading says what the eye sees: a big blur');
  scene(App, 'spherical', 's-spoon'); var askC = d.querySelector('.st-scene:not([hidden]) .st-ask');
  ok(askC && !askC.hidden && w.getComputedStyle(d.querySelector('.st-scene:not([hidden]) .sim')).visibility === 'hidden', 'an open question hides the answer behind it');
  click(w, askC.querySelector('.option')); ok(w.getComputedStyle(d.querySelector('.st-scene:not([hidden]) .sim')).visibility !== 'hidden', '…until it is answered');
  scene(App, 'curved', 's-twomirrors'); App.live.stage.escape(); var rg = d.querySelector('.st-scene:not([hidden]) .st-dock input[type="range"]'), ix = App.live.stage.index();
  rg.focus(); var kd = new w.KeyboardEvent('keydown', { key: 'PageDown', bubbles: true, cancelable: true }); rg.dispatchEvent(kd); ok(App.live.stage.index() === ix + 1, 'the clicker works while a slider has the focus');

  group = 'Touch';
  App.show('curved'); cm = scene(App, 'curved', 's-curved'); stubRect(cm); cm.render();
  var hp = handlePos(cm, 'obj'), hc = cm.svg.querySelector('[data-drag="obj"] circle, [data-drag="obj"] rect');
  fire(w, hc, 'pointerdown', { clientX: hp.x, clientY: hp.y, pointerId: 1 }); fire(w, cm.svg, 'pointermove', { clientX: hp.x - 60, clientY: hp.y, pointerId: 1 });
  var d1 = cm.state.d; fire(w, cm.svg.querySelector('[data-drag="mir"] rect, [data-drag="mir"] circle'), 'pointerdown', { clientX: 720, clientY: 300, pointerId: 2 }); fire(w, cm.svg, 'pointermove', { clientX: 300, clientY: 300, pointerId: 2 }); fire(w, cm.svg, 'pointerup', { clientX: 300, clientY: 300, pointerId: 2 });
  ok(cm.state.d === d1, 'a second finger does not disturb the drag');
  fire(w, cm.svg, 'pointermove', { clientX: hp.x - 90, clientY: hp.y, pointerId: 1 }); ok(cm.state.d > d1, 'the first finger still drags'); fire(w, cm.svg, 'pointerup', { pointerId: 1 });

  group = 'Ray diagrams as drawn';
  ['concave', 'convex'].forEach(function (type) { [10, 15, 20, 25].forEach(function (f) {
    var few = 0, off = 0, miss = 0;
    for (var dd = 3; dd <= 100; dd += 0.5) {
      cm.set({ type: type, f: f, d: dd, h: 8, px: 720, rays: true, r1: true, r2: false, r3: true, r4: false, step: 0 });
      var s0 = cm.state, R = 2 * s0.f, ln = Array.prototype.map.call(cm.svg.querySelectorAll('.ray:not(.ray-virtual)'), function (gg) { var l = gg.querySelector('line'); return ['x1', 'y1', 'x2', 'y2'].map(function (a) { return +l.getAttribute(a); }); });
      var inc = ln.filter(function (l) { return Math.abs(l[0] - (720 - s0.d * 6)) < 0.6 && Math.abs(l[1] - (280 - s0.h * 6)) < 0.6; });
      if (inc.length < 2) { few += 1; }
      inc.forEach(function (l) { var virt = s0.type === 'convex' || s0.d < s0.f, y = (280 - l[3]) / 6, sag = virt ? 0 : R - Math.sqrt(R * R - y * y); if (Math.abs(l[2] - (720 + (type === 'concave' ? -sag : sag) * 6)) > 2) { off += 1; } });
      var res = O.mirrorImage(-s0.d, type === 'concave' ? -s0.f : s0.f);
      if (!res.atInfinity && Math.abs(res.v) < 300) { ln.filter(function (l) { return inc.indexOf(l) < 0; }).forEach(function (o) { var Ix = 720 + res.v * 6, Iy = 280 - res.m * s0.h * 6, dx = o[2] - o[0], dy = o[3] - o[1], D = Math.hypot(dx, dy); if (D > 5 && Math.abs((Ix - o[0]) * dy - (Iy - o[1]) * dx) / D > 2 + Math.hypot(Ix - o[0], Iy - o[1]) / 200) { miss += 1; } }); }
    }
    ok(few === 0 && off === 0 && miss === 0, type + ' f=' + f + ': always two rays, turning on the mirror and meeting at the image', [few, off, miss].join(','));
  }); });

  group = 'Parallel beams';
  var bm = scene(App, 'beams', 's-beams');
  bm.set({ device: 'plane' }); ok(/stay parallel/.test(readout(bm)), 'plane mirror: beams stay parallel');
  bm.set({ device: 'concave' }); ok(/converges/.test(readout(bm)) && bm.cfg.geom(bm.state).trend === 1, 'concave mirror: beams converge');
  bm.set({ device: 'convex' }); ok(/diverges/.test(readout(bm)) && bm.cfg.geom(bm.state).trend === -1, 'convex mirror: beams diverge');
  ok(bm.cfg.geom(bm.state).rays.every(function (r) { return r.missed || Math.abs(r.i - r.r) < 1e-6; }), 'every beam on the curved mirror has ∠i = ∠r');
  var sun = scene(App, 'beams', 's-sun');
  sun.set({ device: 'concave', R: 50, width: 10, paper: true });
  var best = null; for (var sx = 5; sx <= 60; sx += 0.5) { sun.set({ sx: sx }); var sp = sun.cfg.geom(sun.state).spotCm; if (sp != null && (best === null || sp < best.sp)) { best = { sp: sp, sx: sx }; } }
  ok(best && Math.abs(best.sx - 25) <= 1.5 && best.sp < 1, 'the smallest bright spot is at about R/2 = 25 cm from the concave mirror', JSON.stringify(best));
  sun.set({ sx: best.sx }); ok(/tiny, very bright spot/.test(readout(sun)), 'at that distance the page reports a tiny bright spot');
  sun.set({ device: 'convex' }); var minC = 1e9; for (sx = 5; sx <= 100; sx += 5) { sun.set({ sx: sx }); var s2 = sun.cfg.geom(sun.state).spotCm; if (s2 != null && s2 < minC) { minC = s2; } }
  ok(minC > 15, 'a convex mirror never makes a small spot (smallest patch ' + minC.toFixed(1) + ' cm)');
  var lb = scene(App, 'lenses', 's-lensbeams');
  lb.set({ device: 'plate' }); ok(/stay parallel/.test(readout(lb)), 'glass plate: beams pass straight through');
  lb.set({ device: 'convex' }); ok(/converges/.test(readout(lb)), 'convex lens: beams converge');
  lb.set({ device: 'concave' }); ok(/diverges/.test(readout(lb)), 'concave lens: beams diverge');
  var rf = scene(App, 'lenses', 's-refraction');
  rf.set({ i: 45, medium: 'water', dir: 'in' }); near(rf.cfg.geom(rf.state).ar, 32.12, 0.01, 'refraction: 45° into water gives 32.1°'); ok(/towards/.test(readout(rf)), '…and the page says it bends towards the normal');
  rf.set({ i: 0 }); ok(/does not bend/.test(readout(rf)), 'along the normal: no bending');
  rf.set({ i: 30, dir: 'out' }); ok(rf.cfg.geom(rf.state).ar > 30 && /away from/.test(readout(rf)), 'water into air: bends away from the normal');
  rf.set({ i: 60, dir: 'out' }); ok(rf.cfg.geom(rf.state).out === null && /No light|no light/.test(readout(rf)), 'water into air at 60°: all the light is reflected back');

  group = 'Screen test';
  var sc = scene(App, 'realvirtual', 's-screen');
  sc.set({ type: 'convex', d: 30, f: 15, sx: 30 }); ok(/sharp picture/i.test(readout(sc)) && /real image/.test(readout(sc)), 'candle at 2f, screen at 2f → sharp, real, same size');
  sc.set({ sx: 45 }); ok(/blurred/.test(readout(sc)) && /towards/.test(readout(sc)), 'screen too far → blurred, move it towards the lens');
  sc.set({ sx: 20 }); ok(/away from/.test(readout(sc)), 'screen too near → move it away');
  sc.set({ d: 8 }); var any = false; for (sx = 5; sx <= 96; sx += 0.5) { sc.set({ sx: sx }); if (sc.cfg.geom(sc.state).sharp) { any = true; } }
  ok(!any && /virtual/.test(readout(sc)), 'candle inside the focal length → no screen position is sharp: virtual image');
  sc.set({ type: 'concave', d: 30 }); ok(/always virtual|virtual/.test(readout(sc)) && !sc.cfg.geom(sc.state).sharp, 'concave lens → never a picture on the screen');

  group = 'Applications';
  var torch = scene(App, 'apps', 's-torch'), fov = scene(App, 'apps', 's-fov'), per = scene(App, 'apps', 's-periscope');
  torch.set({ device: 'concave', R: 50, bx: 25 }); ok(torch.cfg.geom(torch.state).spread < 3 && /parallel/.test(readout(torch)), 'torch: bulb at F gives a parallel beam');
  torch.set({ bx: 12 }); ok(torch.cfg.geom(torch.state).spread > 10 && /closer than F/.test(readout(torch)), 'torch: bulb closer than F → beam spreads');
  torch.set({ bx: 45 }); ok(/farther than F/.test(readout(torch)), 'torch: bulb beyond F → rays cross and spread');
  var fq = fov.cfg.geom(fov.state); ok(fq.convex.angle > fq.plane.angle && fq.seenC > fq.seenP, 'side mirror: the convex mirror shows a wider angle and more cars (' + fq.seenP + ' vs ' + fq.seenC + ')');
  per.set({ ang: 45 }); ok(per.cfg.geom(per.state).reach && Math.abs(per.cfg.geom(per.state).angles[0] - 45) < 1e-9, 'periscope: at 45° the light reaches the eye with ∠i = ∠r = 45°');
  per.set({ ang: 38 }); ok(!per.cfg.geom(per.state).reach, 'periscope: at 38° it misses');
  per.set({ ang: 52 }); ok(!per.cfg.geom(per.state).reach, 'periscope: at 52° it misses');
  var cards = d.querySelectorAll('#main .app-card');
  Array.prototype.forEach.call(cards, function (cbt) { click(w, cbt); });
  ok(cards.length === C.sections.filter(function (x) { return x.id === 'apps'; })[0].blocks.filter(function (b) { return b.t === 'apps'; })[0].items.length && Array.prototype.every.call(cards, function (cbt) { return !cbt.querySelector('.app-ans').hidden; }) && App.store.done['a-cards'], 'all application cards open and are counted');
  click(w, cards[0]); ok(cards[0].querySelector('.app-ans').hidden, 'tapping a card again closes it');

  group = 'Widgets';
  scene(App, 'light', 'w-lum');
  var cardsL = d.querySelectorAll('#main .sorter .sort-card'), items = C.sections[1].blocks.filter(function (b) { return b.t === 'widget'; })[0].cfg.items;
  Array.prototype.forEach.call(cardsL, function (card, i) {
    var right = items[i].ans, wrongB = card.querySelector('[data-bucket="' + (right === 'L' ? 'N' : 'L') + '"]'), rightB = card.querySelector('[data-bucket="' + right + '"]');
    if (i < 2) { click(w, wrongB); ok(card.classList.contains('wrong') && /Not quite/.test(card.textContent), 'sorting: a wrong choice gets instant feedback'); }
    click(w, rightB); ok(card.classList.contains('solved') && /Correct/.test(card.textContent), 'sorting: “' + items[i].name + '” is ' + (right === 'L' ? 'luminous' : 'non-luminous'));
  });
  ok(/Right on the first try: 6 of 8/.test(d.querySelector('#main .sorter').textContent) && App.store.done['w-lum'], 'sorting game gives a score (6 of 8 first-try) and is counted');
  click(w, d.querySelector('#main .sorter [data-act="reset"]')); ok(d.querySelectorAll('#main .sorter .sort-card.solved').length === 0, 'sorting game can be started again');
  App.show('plane'); App.live.stage.scene(0); App.live.stage.scene(1);
  var lat = d.querySelector('#main .lateral'), inp = lat.querySelector('input'), texts = lat.querySelectorAll('.mtext');
  inp.value = 'pot'; fire(w, inp, 'input');
  ok(texts[0].textContent === 'POT' && texts[1].textContent === 'POT' && texts[1].classList.contains('flipped') && !texts[0].classList.contains('flipped'), 'mirror writing: the typed word appears, and the mirror side is flipped left-to-right');
  click(w, lat.querySelector('[data-act="flip"]')); ok(texts[0].classList.contains('flipped') && !texts[1].classList.contains('flipped'), 'mirror writing: writing it backwards makes the mirror side readable');
  var let_ = d.querySelector('#main .letters');
  'AHIMOTUVWXY'.split('').forEach(function (ch) { click(w, let_.querySelector('[data-letter="' + ch + '"]')); });
  click(w, let_.querySelector('[data-letter="B"]'));
  click(w, let_.querySelector('[data-act="check"]'));
  ok(/found 11 of the 11/.test(let_.textContent) && /picked 1 that change/.test(let_.textContent) && let_.querySelector('[data-letter="B"]').classList.contains('is-wrong'), 'letters challenge: finds the 11 symmetric letters and flags a wrong pick');
  click(w, let_.querySelector('[data-act="again"]')); ok(!let_.classList.contains('checked'), 'letters challenge can be tried again');

  /* ---------- experiments ---------- */
  group = 'Experiments';
  App.show('labs');
  var labs = d.querySelectorAll('#main .lab');
  ok(labs.length === 5, 'five experiments are listed');
  Array.prototype.forEach.call(labs, function (lab, i) { if (i > 0) { click(w, lab.querySelector('.lab-head')); } });
  var ls5 = App.live.sims;
  ok(ls5.length === 5, 'each experiment has its own simulation');
  function labDone(i) { return labs[i].classList.contains('complete') && /Conclusion/.test(labs[i].querySelector('.conclusion').textContent); }
  var s1 = ls5[0], rb1 = s1.root.querySelector('[data-act="record"]');
  s1.set({ i: 20 }); click(w, rb1); ok(labs[0].querySelectorAll('.goal.done').length === 1 && !labDone(0), 'experiment 1: first goal ticks itself, conclusion still hidden');
  s1.set({ i: 50 }); click(w, rb1); s1.set({ i: 0 }); click(w, rb1); ok(labDone(0) && App.store.done.lab1, 'experiment 1: three readings complete it and show the conclusion');
  var s2 = ls5[1], rb2 = s2.root.querySelector('[data-act="record"]');
  [400, 320, 200].forEach(function (x) { s2.set({ ox: x }); click(w, rb2); }); ok(labDone(1) && s2.state.records.every(function (r) { return r.o === r.i; }), 'experiment 2: three distances complete it; object and image distances match');
  var s3 = ls5[2];
  s3.touch(); s3.set({ type: 'concave', f: 15, d: 8 }); s3.set({ d: 20 }); ok(!labDone(2), 'experiment 3 is not complete half-way'); s3.set({ d: 60 }); s3.set({ type: 'convex' }); ok(!labDone(2), 'experiment 3 also needs the convex mirror close up'); s3.set({ d: 10 }); ok(labDone(2), 'experiment 3: three concave images and the convex mirror near and far complete it');
  var s4 = ls5[3];
  s4.touch(); s4.set({ device: 'concave', R: 50, width: 10, paper: true, sx: 25 }); s4.set({ sx: 5 }); s4.set({ device: 'convex' }); ok(labDone(3), 'experiment 4: finding the bright spot and trying the convex mirror complete it');
  var s5 = ls5[4];
  s5.touch(); s5.set({ type: 'convex', f: 15, d: 8 }); s5.set({ d: 20 }); s5.set({ d: 60 }); s5.set({ type: 'concave' }); s5.set({ d: 10 }); ok(labDone(4), 'experiment 5: magnifier, inverted image and concave lens complete it');
  ok(d.querySelectorAll('#main .lab .lab-state').length === 5 && Array.prototype.every.call(d.querySelectorAll('#main .lab .lab-state'), function (x) { return /Completed/.test(x.textContent); }), 'all five show “Completed”');

  /* ---------- quiz ---------- */
  group = 'Quiz';
  App.show('quiz');
  C.quiz.predict.forEach(function (q) {
    var idx = App.quiz.predictAnswer(q), want = q.expect.erect ? (q.expect.size === 'enlarged' ? 0 : 1) : (q.expect.size === 'enlarged' ? 2 : 3);
    ok(idx === want, 'predict-the-image answer is calculated by the engine and matches the key: ' + q.q);
  });
  ['mcq', 'identify', 'apply'].forEach(function (t) { C.quiz[t].forEach(function (q) { ok(q.answer >= 0 && q.answer < q.options.length && q.why, t + ' question has a valid key: ' + q.q.slice(0, 50)); }); });
  function runQuiz(kind, strategy) {
    click(w, d.querySelector('#main [data-quiz="' + kind + '"]'));
    var s = App.quiz.state, n = s.paper.length, seenTypes = {};
    for (var i = 0; i < n; i++) {
      var item = App.quiz.current, next = d.querySelector('#main [data-act="next"]');
      seenTypes[item.type] = 1;
      ok(next.disabled, kind + ' q' + (i + 1) + ': Next is locked until the question is answered');
      if (item.type === 'match') {
        var ui = App.quiz.matchUI;
        if (strategy === 'right') { item.q.pairs.forEach(function (p, pi) { click(w, ui.left[pi]); click(w, d.querySelector('#main [data-right="' + pi + '"]')); }); }
        else {
          click(w, d.querySelector('#main [data-right="0"]')); ok(/First tap an item on the left/.test(d.querySelector('#main .quiz-body .feedback').textContent), 'match: tapping the right side first gives a hint');
          item.q.pairs.forEach(function (p, pi) {
            click(w, ui.left[pi]);
            if (pi < item.q.pairs.length - 1) { click(w, d.querySelector('#main [data-right="' + (pi + 1) + '"]')); ok(/Not a pair/.test(d.querySelector('#main .quiz-body .feedback').textContent), 'match: a wrong pair gets instant feedback'); }
            click(w, d.querySelector('#main [data-right="' + pi + '"]'));
          });
        }
        ok(d.querySelectorAll('#main .match-item.locked').length === 2 * item.q.pairs.length, 'match: all pairs lock when matched');
      } else {
        var opts = d.querySelectorAll('#main .quiz-body .option'), ans = App.quiz.answer, pick = strategy === 'right' ? ans : (ans + 1) % opts.length;
        if (item.type === 'identify') { ok(!!d.querySelector('#main .quiz-fig svg, #main .quiz-views canvas'), 'identify: a diagram is shown'); }
        if (item.type === 'predict') { ok(!!d.querySelector('#main .quiz-fig .sim-static svg') && d.querySelector('#main .quiz-fig svg').outerHTML.indexOf('>Image') < 0, 'predict: the set-up is shown without the image'); }
        click(w, opts[pick]);
        var fb = d.querySelector('#main .quiz-body .feedback').textContent;
        ok(strategy === 'right' ? /Correct/.test(fb) : /Incorrect/.test(fb) && opts[ans].classList.contains('right'), kind + ' q' + (i + 1) + ' (' + item.type + '): instant feedback');
        if (item.type === 'predict') { ok((item.q.core === false ? />Image \(/ : />Image</).test(d.querySelector('#main .quiz-fig svg').outerHTML), 'predict: after answering, the diagram shows the calculated image'); }
      }
      ok(!next.disabled, kind + ' q' + (i + 1) + ': Next unlocks after answering');
      click(w, next);
    }
    return { s: s, types: Object.keys(seenTypes) };
  }
  var r1 = runQuiz('exit', 'right');
  ok(r1.s.paper.length === 5 && r1.s.total === 5 && /5 \/ 5/.test(d.querySelector('#main .result-score').textContent.replace(/\s+/g, ' ')), 'exit quiz: 5 questions, all right → final score 5 / 5');
  ok(d.querySelectorAll('#main .review li').length === 5, 'exit quiz: review lists every question');
  click(w, d.querySelector('#main [data-act="home"]'));
  ok(/Best score on this device: 5 out of 5/.test(d.querySelector('#main').textContent), 'best score is remembered');
  var r2 = runQuiz('full', 'right');
  ok(r2.s.paper.length >= 25 && r2.s.total >= 33 && r2.s.score === r2.s.total, 'full assessment: ' + r2.s.paper.length + ' questions, all right → full marks');
  ok(['mcq', 'identify', 'predict', 'match', 'apply'].every(function (t) { return r2.types.indexOf(t) >= 0; }), 'full assessment has all five kinds of question');
  ok(/100%/.test(d.querySelector('#main .result-pct').textContent) && d.querySelectorAll('#main .result ~ .table-wrap tbody tr').length === 5, 'final score, percentage and a score by type are shown');
  click(w, d.querySelector('#main [data-act="retry"]'));
  ok(App.quiz.state.i === 0 && App.quiz.state.score === 0, 'Try again starts a fresh paper');
  click(w, d.querySelector('#main [data-act="quit"]'));
  var r3 = runQuiz('full', 'wrong');
  ok(r3.s.score === 2, 'full assessment: everything wrong on the first try → only the 2 marks for the last pair of each matching set, which cannot be wrong', 'score ' + r3.s.score);
  ok(d.querySelectorAll('#main .review li.no').length === r3.s.paper.length && /Correct answer/.test(d.querySelector('#main .review').textContent), 'review shows the correct answers for missed questions');
  ok(App.store.done['quiz-exit'] && App.store.done['quiz-full'], 'both quizzes are counted in the progress tracker');

  /* ---------- modes, text size, smartboard ---------- */
  group = 'Modes';
  App.show('laws');
  var tpanel = d.querySelector('#main .teacher-panel'), spanel = d.querySelector('#main .student-panel');
  click(w, d.getElementById('modeStudent'));
  ok(d.body.classList.contains('mode-student') && w.getComputedStyle(tpanel).display === 'none' && w.getComputedStyle(spanel).display !== 'none', 'Explore mode hides the presenter notes and shows the tasks');
  click(w, d.getElementById('modeTeacher'));
  ok(d.body.classList.contains('mode-teacher') && w.getComputedStyle(tpanel).display !== 'none' && w.getComputedStyle(spanel).display === 'none', 'Present mode shows the presenter notes');
  ok(d.querySelector('.st-notes').hidden, 'the notes are closed at first, so that answers are not projected');
  click(w, d.querySelector('[data-act="notes"]')); ok(!d.querySelector('.st-notes').hidden, 'the Notes button opens them'); click(w, d.querySelector('[data-act="notes"]'));
  var ts = d.getElementById('textSize'); click(w, ts); ok(d.documentElement.getAttribute('data-size') === '1' && /large/.test(ts.textContent), 'Text size → large'); click(w, ts); ok(d.documentElement.getAttribute('data-size') === '2', 'Text size → extra large'); click(w, ts); ok(d.documentElement.getAttribute('data-size') === '0', 'Text size → back to normal');
  var fb = d.getElementById('fullBtn'); click(w, fb); ok(d.body.classList.contains('board') && /Leave/.test(fb.textContent), 'Smartboard button switches the large layout on'); click(w, fb); ok(!d.body.classList.contains('board'), '…and off');
  click(w, d.getElementById('menuBtn')); ok(d.body.classList.contains('nav-open'), 'Topics button opens the list'); click(w, d.getElementById('navClose')); ok(!d.body.classList.contains('nav-open'), '…and the ✕ closes it');
  var cb = d.querySelector('#main .student-panel input'); cb.checked = true; fire(w, cb, 'change'); ok(App.store.done['task-laws-0'] === true, 'student task tick boxes are remembered');

  /* ---------- navigation ---------- */
  group = 'Navigation';
  w.location.hash = '#/curved'; await wait(30);
  ok(/Concave and convex mirrors/.test(d.querySelector('#main h1').textContent) && d.querySelector('#nav .active').getAttribute('data-sec') === 'curved', 'a link to #/curved opens that topic and marks it in the sidebar');
  var pg = d.querySelectorAll('#main .pager a'); ok(pg.length === 2 && pg[0].getAttribute('href') === '#/spherical' && pg[1].getAttribute('href') === '#/beams', 'Previous and Next buttons point to the neighbouring topics');
  w.location.hash = '#/nonsense'; await wait(30); ok(/Start here/.test(d.getElementById('topTitle').textContent), 'an unknown address falls back to the start page');

  /* ---------- guided lesson ---------- */
  group = '40-minute lesson';
  ok(C.plan.reduce(function (a, p) { return a + p.min; }, 0) === 40, 'the stops add up to 40 minutes');
  click(w, d.getElementById('startLesson')); await wait(30);
  var bar = d.getElementById('lessonBar');
  ok(!bar.hidden && new RegExp('Stop 1 of ' + C.plan.length).test(bar.textContent), 'Start shows the lesson bar at stop 1');
  await wait(2200);
  ok(/00:0[12]/.test(d.getElementById('lessonClock').textContent), 'the timer runs (' + d.getElementById('lessonClock').textContent + ')');
  click(w, d.getElementById('lessonPause')); var t1 = d.getElementById('lessonClock').textContent; await wait(1300);
  ok(d.getElementById('lessonClock').textContent === t1 && /▶/.test(d.getElementById('lessonPause').textContent), 'Pause stops the timer');
  click(w, d.getElementById('lessonPause'));
  for (var pi = 1; pi < C.plan.length; pi++) {
    click(w, d.getElementById('lessonNext')); await wait(25);
    ok(new RegExp('Stop ' + (pi + 1) + ' of ' + C.plan.length).test(bar.textContent) && d.querySelector('#nav .active').getAttribute('data-sec') === C.plan[pi].sec, 'Next goes to stop ' + (pi + 1) + ': ' + C.plan[pi].title);
  }
  click(w, d.getElementById('lessonPrev')); await wait(25); ok(new RegExp('Stop ' + (C.plan.length - 1) + ' of ').test(bar.textContent), 'Back goes to the previous stop');
  w.location.hash = '#/plane'; await wait(30); ok(!d.getElementById('lessonHere').hidden, 'leaving the stop shows a “Go to this stop” button');
  click(w, d.getElementById('lessonHere')); await wait(30); ok(d.querySelector('#nav .active').getAttribute('data-sec') === C.plan[C.plan.length - 2].sec, '…which returns to it');
  click(w, d.getElementById('lessonNext')); await wait(25); ok(/Finish/.test(d.getElementById('lessonNext').textContent), 'the last stop offers Finish');
  click(w, d.getElementById('lessonNext')); await wait(25); ok(bar.hidden, 'Finish closes the lesson bar');
  click(w, d.querySelector('#main .block-plan .btn-primary')); await wait(25); click(w, d.getElementById('lessonEnd')); ok(bar.hidden, 'the ✕ End button also closes it');

  group = 'Lesson flow';
  App.lesson.start(); await wait(25);
  var guard = 0, trail = [];
  while (App.lesson.active && guard < 200) { // one button, "Next", leads through every scene of every stop
    guard += 1; var cur = App.live.stage; trail.push(App.lesson.i + (cur ? ':' + cur.scenes[cur.index()].block.id : ''));
    if (cur) { cur.next(); } else { App.lesson.next(); }
    await wait(8);
  }
  C.plan.forEach(function (p, k) { (p.scenes || []).forEach(function (id) { ok(trail.indexOf(k + ':' + id) >= 0, 'Next reaches scene ' + id + ' of stop ' + (k + 1)); }); });
  ok(!App.lesson.active && guard < 200, 'the last Next finishes the lesson');
  App.lesson.start(); await wait(20); App.lesson.goto(3); await wait(20); App.lesson.baseStep = 65; App.lesson.base = 700; App.lesson.keep();
  var L4 = await load('', w.localStorage.getItem('light-mirrors-lenses-v1'));
  ok(L4.w.LightApp.lesson.active && L4.w.LightApp.lesson.i === 3 && L4.w.LightApp.lesson.total >= 700 && L4.w.document.querySelector('#nav .active').getAttribute('data-sec') === C.plan[3].sec, 'after a reload the lesson goes on at the same stop with the right time');
  App.lesson.stop();

  /* ---------- progress and saving ---------- */
  group = 'Progress';
  var saved = w.localStorage.getItem('light-mirrors-lenses-v1');
  ok(!!saved && JSON.parse(saved).done.lab1 === true, 'progress is saved in the browser');
  ok(/\d+% complete/.test(d.getElementById('progressText').textContent) && parseInt(d.getElementById('progressBar').getAttribute('aria-valuenow'), 10) > 40, 'the progress tracker shows the percentage (' + d.getElementById('progressText').textContent + ')');
  ok(d.querySelector('#nav [data-sec="labs"] .nav-badge').textContent === '✓', 'a finished topic gets a tick in the sidebar');
  var L2 = await load('#/apps', saved);
  ok(/Applications/.test(L2.w.document.querySelector('#main h1').textContent) && L2.w.LightApp.store.done.lab1 === true, 'after reloading, the address opens the same topic and the progress is still there');
  ok(L2.errors.length === 0, 'no script errors on reload', L2.errors.join(' | '));
  click(w, d.getElementById('resetProgress'));
  ok(Object.keys(App.store.done).length === 0 && /^[0-9]% complete/.test(d.getElementById('progressText').textContent), 'Reset my progress clears it');
  ok(L.errors.length === 0, 'no script errors during the whole run', L.errors.slice(0, 3).join(' | '));
  var L3 = await load('#/laws', null, true);
  ok(L3.errors.length === 0 && /Laws of reflection/.test(L3.w.document.querySelector('#main h1').textContent) && L3.w.LightApp.live.sims.length === 1, 'opened straight from the folder (file://, no saved storage) the page still works', L3.errors.join(' | '));

  var passed = results.filter(function (r) { return r.ok; }).length;
  console.log(passed + ' passed, ' + (results.length - passed) + ' failed, ' + results.length + ' checks');
  process.exit(results.length - passed ? 1 : 0);
}
main().catch(function (e) { console.log('TEST CRASHED: ' + (e && e.stack || e)); process.exit(3); });
