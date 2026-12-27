/*
 * stage.js — shows the simulations of one topic on a full-height "stage" for the smartboard.
 *
 *   [ scene tabs ............................ notes · full screen ]
 *   [ the picture ................ | what your eye sees ]
 *   [ one large reading, or the text of the current step ]
 *   [ dock: a few large buttons ...... More · Next ▶ ]
 *
 * A scene is one simulation (js/simulations.js, js/activities.js) or one widget. Each kind has a default dock
 * (DOCK below); a block in js/content.js can name its own with  dock: ['type', 'jump', 'rays'].
 * A dock name is the key of a control of the simulation, or one of: steps, labels, sweep, play, reset.
 */
(function (root) {
  'use strict';

  var doc = root.document, Sims = root.Sims;
  if (!doc || !Sims) { return; }
  var H = Sims._h.H, num = Sims._h.num, reg = Sims.registry;

  var DOCK = {
    straight: ['line', 'mix', 'labels', 'reset'],
    surface: ['rough', 'normals', 'labels', 'reset'],
    reflection: ['steps', 'i', 'record', 'sweep', 'labels'],
    secondlaw: ['bend', 'jump'],
    plane: ['steps', 'record', 'sweep', 'labels', 'reset'],
    slice: ['side', 'labels'],
    curved: ['type', 'jump', 'sweep', 'rays'],
    lens: ['type', 'jump', 'sweep', 'rays'],
    beams: ['device', 'source', 'sx', 'sweep', 'reset'],
    refraction: ['steps', 'i', 'medium', 'dir'],
    screen: ['type', 'sx', 'sweep', 'jump'],
    fov: ['mode', 'R'],
    periscope: ['ang', 'reset']
  };

  /* The large reading under the picture: a list of [name, value, colour class]. */
  function setBig(kind, fn) { if (reg[kind] && !reg[kind].big) { reg[kind].big = fn; } }
  setBig('reflection', function (st) { var a = num(Math.abs(st.i), 1) + '°'; return st.step && st.step < 4 ? null : [['∠i', a, 'r1'], ['∠r', a, 'r2']]; });
  setBig('beams', function (st) {
    var q = this.geom(st);
    if (st.source === 'bulb') { return [['Bulb', num(st.bx, 1) + ' cm', 'obj'], ['Beam', Math.abs(st.bx - st.R / 2) < 0.6 ? 'parallel' : (st.bx < st.R / 2 ? 'spreads out' : 'crosses, then spreads'), 'r2']]; }
    if (st.paper) { return [['Paper', num(st.sx, 1) + ' cm away', 'obj'], ['Bright patch', !q.spot ? 'none' : (q.spot.full ? 'covers the whole paper' : (q.spotCm < 1 && q.trend > 0 ? 'tiny and hot: paper can burn' : num(q.spotCm, 1) + ' cm wide')), 'img']]; }
    return [['The beams', q.trend > 0 ? 'come together' : (q.trend < 0 ? 'spread out' : 'stay parallel'), 'r2']];
  });
  setBig('refraction', function (st) { var q = this.geom(st); return [['∠i', num(q.ai, 1) + '°', 'r1'], ['∠r', q.out ? num(q.ar, 1) + '°' : 'no light comes out', 'r2']]; });
  setBig('screen', function (st) { var q = this.geom(st); return [['Screen', num(st.sx, 1) + ' cm away', 'obj'], ['Picture', q.sharp ? 'sharp and upside down' : (q.real ? 'blurred' : 'none: only a patch'), 'img']]; });
  setBig('fov', function (st) { var q = this.geom(st); return [['Plane', q.seenP + ' of 7 cars', 'r2'], ['Convex', q.seenC + ' of 7 cars', 'r3']]; });
  setBig('slice', function (st) { return [['Shiny ' + (st.side === 'in' ? 'inside' : 'outside'), (st.side === 'in' ? 'concave' : 'convex') + ' mirror', 'img']]; });

  function bigHtml(sim) {
    var list = sim.cfg.big ? sim.cfg.big(sim.state, sim) : null;
    if (list && list.length) { return list.map(function (p) { return '<span class="big big-' + (p[2] || 'obj') + '"><span class="big-k">' + p[0] + '</span> <span class="big-v">' + p[1] + '</span></span>'; }).join(''); }
    var v = sim.parts.readout.querySelector('.verdict');
    return v ? '<span class="big-text">' + v.innerHTML + '</span>' : '';
  }

  /* Puts one simulation into the stage layout. Everything stays inside sim.root. */
  function arrange(sim, scene) {
    var p = sim.parts, r = sim.root, names = scene.dock || sim.cfg.dock || DOCK[sim.kind] || ['steps', 'labels', 'reset'];
    r.classList.add('on-stage');
    var view = H('div', { class: 'st-view' }, r), band = H('div', { class: 'st-band', 'aria-live': 'polite' }, r), dock = H('div', { class: 'st-dock', role: 'toolbar', 'aria-label': 'Controls' }, r);
    var drawer = H('div', { class: 'st-drawer', role: 'region', 'aria-label': 'More controls and details' }, r); drawer.hidden = true;
    view.appendChild(p.stage);
    var eye = null;
    if (scene.eye !== false && sim.cfg.eye && root.EyeView) {
      var eb = H('div', { class: 'st-eye' }, view);
      H('div', { class: 'st-eye-cap' }, eb, 'What your eye sees');
      eye = root.EyeView.create(eb);
    }
    var side = sim.opts.record ? H('div', { class: 'st-side' }, view) : null; // the table of readings stays beside the picture
    var big = H('div', { class: 'st-big' }, band); band.appendChild(p.step);
    var dh = H('div', { class: 'drawer-head' }, drawer); H('strong', {}, dh, 'More');
    var close = H('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'more-close', 'aria-label': 'Close' }, dh, '✕');
    if (p.hint) { drawer.appendChild(p.hint); }
    drawer.appendChild(p.controls); drawer.appendChild(p.toolbar);
    names.forEach(function (n) {
      var list = p.controls.querySelectorAll('[data-ctl="' + n + '"]'), i;
      if (!list.length) { list = p.toolbar.querySelectorAll('[data-act="' + n + '"]'); }
      for (i = 0; i < list.length; i++) { dock.appendChild(list[i]); }
    });
    if (scene.real) { H('div', { class: 'note' }, drawer, '<b>Do it for real.</b> ' + scene.real); }
    drawer.appendChild(p.readout);
    var more = H('button', { type: 'button', class: 'btn btn-tool btn-more', 'data-act': 'more', 'aria-expanded': 'false' }, dock, '⋯ More');
    function toggle(on) { drawer.hidden = !on; more.setAttribute('aria-expanded', on ? 'true' : 'false'); }
    more.addEventListener('click', function () { toggle(drawer.hidden); });
    close.addEventListener('click', function () { toggle(false); more.focus(); });
    sim.on(function (st) {
      big.innerHTML = bigHtml(sim); big.hidden = !p.step.hidden || !big.innerHTML;
      if (side) { var tb = p.readout.querySelector('table.data'); side.innerHTML = ''; if (tb) { side.appendChild(tb); } }
      if (eye) { eye.draw(sim.cfg.eye(st, sim)); }
    });
    return { dock: dock, drawer: drawer, toggle: toggle, eye: eye };
  }

  /**
   * host, opts: { scenes: [{ block, ask, tab }], start, ask(block, host, onAnswer), widget(block, host),
   *               onSim(sim, block), onScene(i), onNext(), nextLabel(), full(), notes(host) }
   */
  function create(host, opts) {
    var el = H('section', { class: 'stage', 'aria-label': 'Simulation' }, host), scenes = opts.scenes, cur = -1, built = [];
    var top = H('div', { class: 'st-top' }, el), tabs = H('div', { class: 'st-tabs', role: 'group', 'aria-label': 'Activities of this topic' }, top), tools = H('div', { class: 'st-tools' }, top);
    var body = H('div', { class: 'st-body' }, el);
    var askBtn = H('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'ask' }, tools, '? <span class="wide">Predict</span>');
    var notes = null, notesBtn = null;
    if (opts.notes) {
      notesBtn = H('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'notes', 'aria-expanded': 'false', title: 'Open or close (N)' }, tools, '✎ <span class="only-teacher">Notes</span><span class="only-student">Tasks</span>');
      notes = H('div', { class: 'st-notes', role: 'region', 'aria-label': 'Notes and tasks' }, el); notes.hidden = true; opts.notes(notes);
      notesBtn.addEventListener('click', function () { notes.hidden = !notes.hidden; notesBtn.setAttribute('aria-expanded', notes.hidden ? 'false' : 'true'); });
    }
    var read = H('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'read', title: 'Explanations below' }, tools, '↓ <span class="wide">Read</span>');
    read.addEventListener('click', function () { opts.read(); });
    var full = H('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'full', title: 'Full screen (F)', 'aria-label': 'Full screen' }, tools, '⛶');
    full.addEventListener('click', opts.full);
    var nextBtn = H('button', { type: 'button', class: 'btn btn-primary btn-next', 'data-act': 'next' }, null, '');
    nextBtn.addEventListener('click', function () { api.next(); });

    scenes.forEach(function (sc, i) {
      var b = H('button', { type: 'button', class: 'st-tab', 'data-scene': sc.block.id, 'aria-pressed': 'false' }, tabs, '<span class="tab-n">' + (i + 1) + '</span> ' + sc.tab);
      b.addEventListener('click', function () { api.scene(i); }); sc.btn = b;
    });
    tabs.hidden = scenes.length < 2;

    function build(i) {
      var sc = scenes[i], b = sc.block, box = H('div', { class: 'st-scene st-scene-' + b.t }, body), it = { box: box, sim: null, ask: null };
      if (b.t === 'sim') {
        var o = {}, k; for (k in b.opts || {}) { o[k] = b.opts[k]; } o.stage = true;
        it.sim = Sims.create(b.kind, box, o);
        it.lay = arrange(it.sim, b);
        it.sim.on(syncNext);
        opts.onSim(it.sim, b);
      } else { it.widget = opts.widget(b, H('div', { class: 'st-widget' }, box)); it.foot = H('div', { class: 'st-dock' }, box); }
      if (sc.ask || b.safety) {
        var card = H('div', { class: 'st-ask' }); box.insertBefore(card, box.firstChild); // first, so that the style sheet can hide the scene behind an open question
        var inner = H('div', { class: 'st-ask-in' }, card);
        if (b.safety) { H('div', { class: 'note safety', role: 'note' }, inner, '<span class="safety-icon" aria-hidden="true">⚠</span> <b>Safety.</b> ' + b.safety); }
        if (sc.ask) { opts.ask(sc.ask, inner, function () { card.classList.add('answered'); go.textContent = 'See it happen ▶'; go.className = 'btn btn-primary btn-big'; }); }
        var go = H('button', { type: 'button', class: 'btn btn-soft btn-big', 'data-act': 'ask-close' }, inner, sc.ask ? 'Skip to the simulation' : 'I have read this ▶');
        go.addEventListener('click', function () { card.hidden = true; });
        it.ask = card;
      }
      return it;
    }
    askBtn.addEventListener('click', function () { var a = built[cur] && built[cur].ask; if (a) { a.hidden = !a.hidden; } });

    function stepping(sim) { return !!(sim && sim.cfg.steps && sim.state.step); }
    function syncNext() {
      var it = built[cur]; if (!it) { return; }
      var more = stepping(it.sim) && it.sim.state.step < it.sim.cfg.steps(it.sim.state, it.sim).length;
      nextBtn.textContent = more ? 'Next step ▶' : (cur < scenes.length - 1 ? 'Next ▶' : opts.nextLabel());
    }
    var api = {
      el: el, scenes: scenes, built: built, askBtn: askBtn, notesBtn: notesBtn,
      index: function () { return cur; },
      sim: function () { return built[cur] ? built[cur].sim : null; },
      scene: function (i) {
        i = Math.max(0, Math.min(scenes.length - 1, i));
        if (built[cur]) { built[cur].box.hidden = true; }
        cur = i; if (!built[i]) { built[i] = build(i); }
        var it = built[i]; it.box.hidden = false;
        (it.lay ? it.lay.dock : it.foot).appendChild(nextBtn);
        scenes.forEach(function (s, j) { s.btn.classList.toggle('on', j === i); s.btn.setAttribute('aria-pressed', j === i ? 'true' : 'false'); });
        tabs.scrollLeft = Math.max(0, scenes[i].btn.offsetLeft - tabs.offsetLeft - 40); // the open activity stays in view on a phone
        if (notes && !notes.hidden) { notesBtn.click(); } // notes never cover the next question
        askBtn.hidden = !it.ask;
        if (it.sim) { it.sim.render(); }
        syncNext(); opts.onScene(i);
      },
      next: function () {
        var it = built[cur];
        if (it.ask && !it.ask.hidden) { it.ask.hidden = true; return; }
        if (stepping(it.sim)) { var n = it.sim.cfg.steps(it.sim.state, it.sim).length; if (it.sim.state.step < n) { it.sim.set({ step: it.sim.state.step + 1 }); return; } }
        if (cur < scenes.length - 1) { api.scene(cur + 1); } else { opts.onNext(); }
      },
      prev: function () {
        var it = built[cur];
        if (stepping(it.sim) && it.sim.state.step > 1) { it.sim.set({ step: it.sim.state.step - 1 }); return; }
        if (cur > 0) { api.scene(cur - 1); } else if (opts.onPrev) { opts.onPrev(); }
      },
      press: function (act) { var it = built[cur], b = it && it.box.querySelector('[data-act="' + act + '"]'); if (b && !b.hidden) { b.click(); return true; } return false; },
      escape: function () { var it = built[cur], did = false; if (notes && !notes.hidden) { notesBtn.click(); did = true; } if (it.lay && !it.lay.drawer.hidden) { it.lay.toggle(false); did = true; } if (it.ask && !it.ask.hidden) { it.ask.hidden = true; did = true; } return did; },
      syncNext: syncNext
    };
    api.scene(opts.start || 0);
    return api;
  }

  /* Clicker and keyboard. `stage()` returns the stage on the screen, or null. */
  function keys(stage, full, other) {
    // after a slider was dragged, the arrow keys belong to the clicker again
    doc.addEventListener('pointerup', function () { var a = doc.activeElement; if (a && a.type === 'range') { setTimeout(function () { a.blur(); }, 0); } });
    doc.addEventListener('keydown', function (e) {
      var s = stage(), t = e.target || {}, tag = (t.tagName || '').toLowerCase();
      if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) { return; }
      if ((tag === 'input' && t.type !== 'checkbox' && !(t.type === 'range' && /^Page/.test(e.key))) || tag === 'textarea' || tag === 'select') { return; }
      var k = e.key, on = tag === 'button' || tag === 'a' || t.type === 'checkbox', used = true;
      if (!s) { if ((k === 'PageDown' || k === 'PageUp') && other(k === 'PageDown' ? 1 : -1)) { e.preventDefault(); } else if (k === 'f' || k === 'F') { full(); } return; }
      if (/^(Page|ArrowLeft|ArrowRight)/.test(k) && root.pageYOffset > s.el.offsetHeight / 2) { root.scrollTo(0, 0); e.preventDefault(); return; } // first go back to the picture
      if (k === 'ArrowRight' || k === 'PageDown') { s.next(); }
      else if (k === 'ArrowLeft' || k === 'PageUp') { s.prev(); }
      else if (k === ' ' && !on) { s.press('play'); }
      else if (k === 'f' || k === 'F') { full(); }
      else if (k === 'l' || k === 'L') { s.press('labels'); }
      else if (k === 'r' || k === 'R') { s.press('reset'); }
      else if ((k === 'n' || k === 'N') && s.notesBtn) { s.notesBtn.click(); }
      else if (k === 'Escape') { used = s.escape(); }
      else { used = false; }
      if (used) { e.preventDefault(); }
    });
  }

  root.Stage = { create: create, keys: keys, DOCK: DOCK };
}(typeof window !== 'undefined' ? window : this));
