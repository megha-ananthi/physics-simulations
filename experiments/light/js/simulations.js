/*
 * simulations.js — all the interactive diagrams.
 *
 * Every diagram is an SVG picture that is redrawn from numbers calculated by
 * js/optics.js (the physics engine). Dragging a handle or moving a slider
 * changes the numbers, and the picture is drawn again from them.
 *
 * Public API:  Sims.create(kind, hostElement, options)  →  simulation object
 *              Sims.lateral(host), Sims.letters(host), Sims.sorter(host, cfg), Sims.diagram(kind, host)
 */
(function (root) {
  'use strict';

  var O = root.Optics;
  var doc = root.document;
  var NS = 'http://www.w3.org/2000/svg';
  var DEG = Math.PI / 180;
  var uidN = 0;

  /* Colour code (same idea as the lesson slides):
     red / blue / orange / teal = light rays, green = object, purple = image, dashed = virtual. */
  var COL = {
    r1: '#d32f2f', r2: '#1e63d6', r3: '#a85b00', r4: '#00796b',
    normal: '#455a64', object: '#2e7d32', image: '#8e24aa', mirror: '#1f2d3a', hatch: '#607d8b',
    axis: '#78909c', glass: '#bfe6fb', glassEdge: '#0277bd', text: '#16222e', soft: '#9fb0bd',
    gold: '#f9a825', good: '#2e7d32', bad: '#c62828', paper: '#fffdf2', wood: '#d7b98e'
  };
  var RAYCOL = { 1: COL.r1, 2: COL.r2, 3: COL.r3, 4: COL.r4 };

  /* How large labels, rays and handles are drawn. The frame sets this from the real size on the screen. */
  var view = { k: 1, hk: 1, rk: 1, sc: 1, compact: false, x0: 0, y0: 0, x1: 1000, y1: 500 };

  /* ------------------------------------------------------------------ helpers */

  function uid() { uidN += 1; return 'sim' + uidN; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function fmt(n, d) { var k = Math.pow(10, d == null ? 1 : d); var v = Math.round(n * k) / k; if (v === 0) { v = 0; } return v.toFixed(d == null ? 1 : d); }
  function num(n, d) { var s = fmt(n, d == null ? 1 : d); return s.indexOf('.') >= 0 ? s.replace(/\.?0+$/, '') : s; }
  function roundTo(v, step) { return Math.round(v / step) * step; }
  function copy(o) { var c = {}, k; for (k in o) { if (Object.prototype.hasOwnProperty.call(o, k)) { c[k] = Array.isArray(o[k]) ? o[k].slice() : o[k]; } } return c; }

  function S(tag, attrs, parent, text) {
    var e = doc.createElementNS(NS, tag), k;
    for (k in attrs) { if (attrs[k] != null && attrs[k] !== false) { e.setAttribute(k, attrs[k]); } }
    if (text != null) { e.textContent = text; }
    if (parent) { parent.appendChild(e); }
    return e;
  }
  function H(tag, attrs, parent, html) {
    var e = doc.createElement(tag), k;
    for (k in attrs) {
      if (attrs[k] == null || attrs[k] === false) { continue; }
      if (k === 'class') { e.className = attrs[k]; } else { e.setAttribute(k, attrs[k]); }
    }
    if (html != null) { e.innerHTML = html; }
    if (parent) { parent.appendChild(e); }
    return e;
  }

  /** Farthest point along direction d from p that is still inside the picture. */
  function toEdge(p, d, W, Hh) {
    var t = Infinity;
    // the edge of what can be seen, which on a wide screen lies outside the W × H drawing
    var x0 = Math.min(0, view.x0), y0 = Math.min(0, view.y0), x1 = Math.max(W, view.x1), y1 = Math.max(Hh, view.y1);
    if (d.x > 1e-9) { t = Math.min(t, (x1 - p.x) / d.x); } else if (d.x < -1e-9) { t = Math.min(t, (x0 - p.x) / d.x); }
    if (d.y > 1e-9) { t = Math.min(t, (y1 - p.y) / d.y); } else if (d.y < -1e-9) { t = Math.min(t, (y0 - p.y) / d.y); }
    if (!isFinite(t) || t < 0) { t = 0; }
    return { x: p.x + d.x * t, y: p.y + d.y * t };
  }

  function seg(g, a, b, o) {
    o = o || {};
    return S('line', { x1: fmt(a.x, 2), y1: fmt(a.y, 2), x2: fmt(b.x, 2), y2: fmt(b.y, 2), stroke: o.color || COL.text,
      'stroke-width': o.width || 2, 'stroke-linecap': 'round', 'stroke-dasharray': o.dash || null, opacity: o.opacity || null, class: o.cls || null }, g);
  }
  function arrowAt(g, a, b, frac, color, size) {
    var ang = Math.atan2(b.y - a.y, b.x - a.x) / DEG, s = size || 13;
    var px = a.x + (b.x - a.x) * frac, py = a.y + (b.y - a.y) * frac;
    return S('path', { d: 'M' + (s * 0.55) + ',0 L' + (-s * 0.55) + ',' + (-s * 0.5) + ' L' + (-s * 0.55) + ',' + (s * 0.5) + ' Z', fill: color, class: 'ray-arrow',
      transform: 'translate(' + fmt(px, 2) + ',' + fmt(py, 2) + ') rotate(' + fmt(ang, 2) + ')' }, g);
  }
  /** A light ray from a to b: coloured line, a direction arrow, and a moving "flow" overlay. */
  function ray(g, a, b, o) {
    o = o || {};
    var L = O.dist(a, b);
    if (L < 0.5) { return null; }
    var grp = S('g', { class: 'ray' + (o.virtual ? ' ray-virtual' : ''), opacity: o.opacity || null }, g);
    seg(grp, a, b, { color: o.color || COL.r1, width: fmt((o.width || (o.virtual ? 2.6 : 3.8)) * view.rk, 2), dash: o.virtual ? '10 8' : null });
    if (!o.virtual) {
      if (o.arrow !== false && L > 44) { arrowAt(grp, a, b, o.at || 0.55, o.color || COL.r1, (o.size || 14) * view.rk); }
      if (o.flow !== false) {
        seg(grp, a, b, { color: '#fff59d', width: fmt(2.4 * view.rk, 2), dash: '9 27', cls: 'flow', opacity: 0.95 });
      }
    }
    return grp;
  }
  function text(g, x, y, str, o) {
    o = o || {};
    if (o.minor && view.compact) { return null; } // small screens keep only the important words
    var fs = Math.max((o.size || 20) * view.k, view.sc ? 12 / view.sc : 0), an = o.anchor || 'middle', wd = String(str).length * fs * 0.56;
    if (view.x1 > view.x0 && wd < view.x1 - view.x0) { // never cut off at the edge of the picture
      var lf = an === 'start' ? 0 : (an === 'end' ? wd : wd / 2), pad = 6 / (view.sc || 1);
      if (x >= view.x0 - wd && x <= view.x1 + wd) { x = Math.max(view.x0 + pad + lf, Math.min(view.x1 - pad - (wd - lf), x)); }
    }
    var base = { x: fmt(x, 1), y: fmt(y, 1), 'font-size': fmt(fs, 1), 'text-anchor': o.anchor || 'middle', 'font-weight': o.weight || 600 };
    var grp = S('g', { class: 'lbl' }, g), k, halo, top;
    if (o.halo !== false) {
      halo = S('text', base, grp, str);
      halo.setAttribute('fill', 'none'); halo.setAttribute('stroke', '#ffffff'); halo.setAttribute('stroke-width', fmt(5 * view.k, 1)); halo.setAttribute('stroke-linejoin', 'round'); halo.setAttribute('aria-hidden', 'true');
    }
    top = S('text', base, grp, str);
    top.setAttribute('fill', o.color || COL.text);
    return grp;
  }
  function dot(g, p, r, color) { return S('circle', { cx: fmt(p.x, 2), cy: fmt(p.y, 2), r: r || 5, fill: color || COL.text }, g); }
  /** A sector that marks an angle at centre c between unit directions v1 and v2. */
  function angleArc(g, c, v1, v2, r, color) {
    var p1 = { x: c.x + v1.x * r, y: c.y + v1.y * r }, p2 = { x: c.x + v2.x * r, y: c.y + v2.y * r };
    var sweep = (v1.x * v2.y - v1.y * v2.x) > 0 ? 1 : 0;
    return S('path', { d: 'M' + fmt(c.x, 2) + ',' + fmt(c.y, 2) + ' L' + fmt(p1.x, 2) + ',' + fmt(p1.y, 2) + ' A' + r + ',' + r + ' 0 0 ' + sweep + ' ' + fmt(p2.x, 2) + ',' + fmt(p2.y, 2) + ' Z',
      fill: color, 'fill-opacity': 0.25, stroke: color, 'stroke-width': 2 }, g);
  }
  /** Short slanting strokes on one side of the line a–b: the back (non-shiny side) of a mirror. */
  function hatch(g, a, b, side, color, gap, lenPx) {
    var d = O.unit(O.sub(b, a)), L = O.dist(a, b), n = { x: -d.y * side, y: d.x * side }, i;
    gap = gap || 16; lenPx = lenPx || 12;
    for (i = gap / 2; i < L; i += gap) {
      var p = { x: a.x + d.x * i, y: a.y + d.y * i };
      seg(g, p, { x: p.x + (n.x + d.x * 0.7) * lenPx, y: p.y + (n.y + d.y * 0.7) * lenPx }, { color: color || COL.hatch, width: 2 });
    }
  }
  /** The words “real” and “virtual” go further, so the simple views say only “Image”. */
  function imgName(st, real) { return st.simple && !st.rays && !st.points ? 'Image' : (real ? 'Image (real)' : 'Image (virtual)'); }
  /** The number of a ray in a small disc on the ray, so that rays are not told apart by colour alone. */
  function rayBadge(g, a, b, n, color) {
    var L = O.dist(a, b); if (L < 60) { return; }
    var p = { x: a.x + (b.x - a.x) * 0.8, y: a.y + (b.y - a.y) * 0.8 }, r = Math.max(12 * view.k, 9.8 / (view.sc || 1));
    var grp = S('g', { class: 'ray-badge' }, g);
    S('circle', { cx: fmt(p.x, 1), cy: fmt(p.y, 1), r: fmt(r, 1), fill: color, stroke: '#ffffff', 'stroke-width': 2.5 }, grp);
    S('text', { x: fmt(p.x, 1), y: fmt(p.y + r * 0.42, 1), 'font-size': fmt(r * 1.25, 1), 'text-anchor': 'middle', 'font-weight': 800, fill: '#ffffff' }, grp, String(n));
  }
  /** An upright arrow (object or image) from base to tip. */
  function arrowShape(g, base, tip, color, dashed, width) {
    var w = width || 6, L = O.dist(base, tip);
    var grp = S('g', {}, g);
    if (L < 1) { dot(grp, base, 5, color); return grp; }
    var d = O.unit(O.sub(tip, base)), hs = Math.min(18, L * 0.6);
    var neck = { x: tip.x - d.x * hs, y: tip.y - d.y * hs };
    seg(grp, base, neck, { color: color, width: w, dash: dashed ? '9 6' : null });
    var n = { x: -d.y, y: d.x }, hw = Math.min(11, hs * 0.7);
    S('path', { d: 'M' + fmt(tip.x, 2) + ',' + fmt(tip.y, 2) + ' L' + fmt(neck.x + n.x * hw, 2) + ',' + fmt(neck.y + n.y * hw, 2) + ' L' + fmt(neck.x - n.x * hw, 2) + ',' + fmt(neck.y - n.y * hw, 2) + ' Z',
      fill: dashed ? '#ffffff' : color, stroke: color, 'stroke-width': 2.5, 'stroke-linejoin': 'round' }, grp);
    return grp;
  }
  function eyeIcon(g, p, facingRight, key) {
    var grp = S('g', { transform: 'translate(' + fmt(p.x, 1) + ',' + fmt(p.y, 1) + ')' + (facingRight ? '' : ' scale(-1,1)') }, g);
    S('path', { d: 'M-26,0 Q0,-24 26,0 Q0,24 -26,0 Z', fill: '#ffffff', stroke: COL.text, 'stroke-width': 3 }, grp);
    S('circle', { cx: 8, cy: 0, r: 10, fill: '#5d4037' }, grp);
    S('circle', { cx: 11, cy: 0, r: 4.5, fill: '#000' }, grp);
    return grp;
  }
  function candle(g, p, color, faded) {
    var grp = S('g', { opacity: faded ? 0.55 : null }, g);
    S('rect', { x: p.x - 9, y: p.y + 16, width: 18, height: 56, rx: 3, fill: color || '#fff3e0', stroke: faded ? COL.image : '#8d6e63', 'stroke-width': 2.5, 'stroke-dasharray': faded ? '6 4' : null }, grp);
    seg(grp, { x: p.x, y: p.y + 16 }, { x: p.x, y: p.y + 8 }, { color: '#4e342e', width: 2 });
    S('path', { d: 'M' + p.x + ',' + (p.y - 14) + ' C' + (p.x + 11) + ',' + (p.y - 1) + ' ' + (p.x + 7) + ',' + (p.y + 10) + ' ' + p.x + ',' + (p.y + 10) + ' C' + (p.x - 7) + ',' + (p.y + 10) + ' ' + (p.x - 11) + ',' + (p.y - 1) + ' ' + p.x + ',' + (p.y - 14) + ' Z',
      fill: faded ? '#e1bee7' : '#ffb300', stroke: faded ? COL.image : '#e65100', 'stroke-width': 2 }, grp);
    return grp;
  }
  function pointInPoly(p, poly) {
    var inside = false, i, j;
    for (i = 0, j = poly.length - 1; i < poly.length; j = i++) {
      var a = poly[i], b = poly[j];
      if ((a.y > p.y) !== (b.y > p.y) && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) { inside = !inside; }
    }
    return inside;
  }
  function chip(label, value, cls) { return '<span class="chip ' + (cls || '') + '"><span class="chip-k">' + label + '</span> <span class="chip-v">' + value + '</span></span>'; }

  /* ------------------------------------------------------------------ simulation frame */

  var registry = {};
  /** True when the visitor's device asks for less movement. */
  function Sims_still() { return !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches); }
  function define(kind, cfg) { registry[kind] = cfg; }

  function create(kind, host, opts) {
    var cfg = registry[kind];
    if (!cfg) { throw new Error('Unknown simulation: ' + kind); }
    opts = opts || {};
    var W = cfg.w || 1000, HH = cfg.h || 500;
    var rootEl = H('div', { class: 'sim sim-' + kind + (opts.static ? ' sim-static' : '') }, host);
    rootEl.setAttribute('data-playing', '1');
    var title = opts.title || cfg.title;
    if (!opts.static) {
      var head = H('div', { class: 'sim-head' }, rootEl);
      H('h3', { class: 'sim-title' }, head, title);
      if (opts.enrich || cfg.enrich) { H('span', { class: 'badge badge-enrich', title: 'A step further' }, head, 'Enrichment'); }
      var hint = opts.hint || cfg.hint;
      if (hint) { H('p', { class: 'sim-hint' }, rootEl, hint); }
    }
    var stage = H('div', { class: 'sim-stage' }, rootEl);
    var html = !!cfg.mount; // a picture made of HTML / canvas instead of an SVG diagram
    var svg = html ? null : S('svg', { viewBox: '0 0 ' + W + ' ' + HH, class: 'sim-svg', role: 'img', 'aria-label': title, preserveAspectRatio: 'xMidYMid meet' }, stage);
    var g = null, pic = null, vb = { x: 0, y: 0, w: W, h: HH };
    if (html) { pic = H('div', { class: 'sim-html', role: 'group', 'aria-label': title }, stage); }
    else { S('rect', { x: -2 * W, y: -2 * HH, width: 5 * W, height: 5 * HH, fill: cfg.bg || '#fbfdff' }, svg); g = S('g', {}, svg); }
    var stepBox = H('div', { class: 'sim-step' }, rootEl); stepBox.hidden = true;
    var readout = H('div', { class: 'sim-readout' }, rootEl); readout.setAttribute('aria-live', 'polite');
    var controlsEl = H('div', { class: 'sim-controls' }, rootEl);
    var toolbar = H('div', { class: 'sim-toolbar' }, rootEl);
    if (Sims_still()) { rootEl.setAttribute('data-playing', '0'); }
    if (opts.static) { stepBox.hidden = true; readout.hidden = true; controlsEl.hidden = true; toolbar.hidden = true; }

    var listeners = [];
    var api = { kind: kind, root: rootEl, svg: svg, cfg: cfg, opts: opts, W: W, H: HH, state: null, uid: uid(), pic: pic, touched: false,
      parts: { head: rootEl.querySelector('.sim-head'), hint: rootEl.querySelector('.sim-hint'), stage: stage, step: stepBox, readout: readout, controls: controlsEl, toolbar: toolbar } };

    function freshState() {
      var s = cfg.defaults(opts), k;
      s.labels = true; s.step = 0;
      if (opts.state) { for (k in opts.state) { if (Object.prototype.hasOwnProperty.call(opts.state, k)) { s[k] = Array.isArray(opts.state[k]) ? opts.state[k].slice() : opts.state[k]; } } }
      return s;
    }
    api.state = freshState();

    /* ----- controls (sliders, choices, tick boxes, buttons) ----- */
    var sync = [];
    function touch() { api.touched = true; stopMotion(); }
    function changed(c, was) { touch(); if (c.onChange) { c.onChange(api.state, api, was); } render(); }
    var defs = cfg.controls ? cfg.controls(api) : [];
    defs.forEach(function (c) {
      if (opts.hide && opts.hide.indexOf(c.key || c.id) >= 0) { return; }
      var wrap = H('div', { class: 'ctrl ctrl-' + c.type, 'data-ctl': c.key || c.id || (c.type === 'presets' ? 'jump' : c.type) }, controlsEl);
      function vis(st) { wrap.hidden = c.visible ? !c.visible(st, api) : false; }
      if (c.type === 'range') {
        var id = uid();
        var lab = H('label', { 'for': id, class: 'ctrl-label' }, wrap);
        H('span', { class: 'ctrl-name' }, lab, c.label);
        var out = H('output', { class: 'ctrl-val', 'for': id }, lab);
        var inp = H('input', { type: 'range', id: id, min: c.min, max: c.max, step: c.step || 1, 'data-key': c.key }, wrap);
        inp.addEventListener('input', function () { var was = api.state[c.key]; api.state[c.key] = parseFloat(inp.value); changed(c, was); });
        sync.push(function (st) {
          vis(st);
          if (c.dynMax) { inp.max = c.dynMax(st, api); }
          inp.value = st[c.key];
          out.textContent = c.show ? c.show(st, api) : (num(st[c.key], 1) + (c.unit || ''));
        });
      } else if (c.type === 'choice') {
        H('span', { class: 'ctrl-name' }, wrap, c.label);
        var grp = H('div', { class: 'seg', role: 'group', 'aria-label': c.label }, wrap);
        var btns = c.options.map(function (o) {
          var b = H('button', { type: 'button', class: 'seg-btn', 'data-key': c.key, 'data-val': o[0] }, grp, o[1].replace(/ (\(.*\))$/, '<span class="wide"> $1</span>'));
          b.addEventListener('click', function () { api.state[c.key] = o[0]; changed(c); });
          return [o[0], b];
        });
        sync.push(function (st) {
          vis(st);
          btns.forEach(function (p) { var on = st[c.key] === p[0]; p[1].classList.toggle('on', on); p[1].setAttribute('aria-pressed', on ? 'true' : 'false'); });
        });
      } else if (c.type === 'check') {
        var cl = H('label', { class: 'ctrl-check' }, wrap);
        var cb = H('input', { type: 'checkbox', 'data-key': c.key }, cl);
        H('span', {}, cl, c.label.replace(' (enrichment)', ' <span class="badge badge-enrich">Enrichment</span>'));
        cb.addEventListener('change', function () { api.state[c.key] = cb.checked; changed(c); });
        sync.push(function (st) { vis(st); cb.checked = !!st[c.key]; });
      } else if (c.type === 'button') {
        var b = H('button', { type: 'button', class: 'btn ' + (c.cls || 'btn-soft'), 'data-act': c.id || null }, wrap, c.label);
        b.addEventListener('click', function () { touch(); applyMove(c.action); });
        sync.push(function (st) { vis(st); if (c.dynLabel) { b.textContent = c.dynLabel(st, api); } });
      } else if (c.type === 'presets') {
        H('span', { class: 'ctrl-name' }, wrap, c.label);
        var pg = H('div', { class: 'preset-row' }, wrap);
        c.items.forEach(function (it) {
          var pb = H('button', { type: 'button', class: 'btn btn-chip', 'data-preset': it[0] }, pg, it[0]);
          pb.addEventListener('click', function () { touch(); applyMove(it[1]); });
        });
        sync.push(vis);
      }
    });

    /* ----- toolbar: pause/play, labels, step-by-step, reset ----- */
    var playBtn = null, labelBtn = null, stepBtn = null;
    if (cfg.animated !== false) {
      playBtn = H('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'play' }, toolbar, '');
      playBtn.addEventListener('click', function () { rootEl.setAttribute('data-playing', rootEl.getAttribute('data-playing') === '1' ? '0' : '1'); if (tween) { tween.hold = rootEl.getAttribute('data-playing') === '0'; } syncToolbar(); });
    }
    if (cfg.hasLabels !== false) {
      labelBtn = H('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'labels' }, toolbar, '');
      labelBtn.addEventListener('click', function () { api.state.labels = !api.state.labels; render(); });
    }
    if (cfg.steps) {
      stepBtn = H('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'steps' }, toolbar, 'Step by step');
      stepBtn.addEventListener('click', function () { api.state.step = api.state.step ? 0 : 1; if (api.state.step && api.state.rays === false) { api.state.rays = true; api.state.points = true; } render(); }); // steps build the rays, so show them
    }
    var sweepBtn = null;
    if (cfg.sweep && !opts.static) {
      sweepBtn = H('button', { type: 'button', class: 'btn btn-tool', 'data-act': 'sweep' }, toolbar, '⇄ Move slowly');
      sweepBtn.addEventListener('click', function () { api.sweep(); });
    }
    var resetBtn = H('button', { type: 'button', class: 'btn btn-tool btn-reset', 'data-act': 'reset' }, toolbar, '↺ Reset');
    resetBtn.addEventListener('click', function () { api.reset(); });

    function syncToolbar() {
      var playing = rootEl.getAttribute('data-playing') === '1';
      if (playBtn) { playBtn.textContent = playing ? '❚❚ Pause' : '▶ Play'; playBtn.setAttribute('aria-pressed', playing ? 'true' : 'false'); playBtn.hidden = !svg || !svg.querySelector('.flow'); }
      if (sweepBtn) { sweepBtn.textContent = api.sweeping ? '■ Stop' : '⇄ Move slowly'; sweepBtn.hidden = !!(cfg.canSweep && !cfg.canSweep(api.state)); }
      if (labelBtn) { labelBtn.textContent = api.state.labels ? 'Hide labels' : 'Show labels'; labelBtn.setAttribute('aria-pressed', api.state.labels ? 'true' : 'false'); }
      if (stepBtn) { stepBtn.hidden = !!(api.state.simple && !api.state.rays); stepBtn.textContent = api.state.step ? 'Show all' : 'Step by step'; }
    }
    function syncSteps() {
      if (!cfg.steps || opts.static) { stepBox.hidden = true; return; }
      var list = cfg.steps(api.state, api), st = api.state;
      if (!st.step) { stepBox.hidden = true; return; }
      if (st.step > list.length) { st.step = list.length; }
      stepBox.hidden = false;
      stepBox.innerHTML = '';
      H('div', { class: 'step-text' }, stepBox, '<b>Step ' + st.step + ' of ' + list.length + '.</b> ' + list[st.step - 1]);
      var nav = H('div', { class: 'step-nav' }, stepBox);
      var prev = H('button', { type: 'button', class: 'btn btn-soft', 'data-act': 'step-prev' }, nav, '◀ Back');
      var next = H('button', { type: 'button', class: 'btn btn-primary', 'data-act': 'step-next' }, nav, st.step >= list.length ? 'Done ✓' : 'Next ▶');
      prev.disabled = st.step <= 1;
      prev.addEventListener('click', function () { api.state.step = Math.max(1, api.state.step - 1); render(); });
      next.addEventListener('click', function () { api.state.step = api.state.step >= list.length ? 0 : api.state.step + 1; render(); });
    }

    function render() {
      var st = api.state;
      if (cfg.normalize) { cfg.normalize(st, api); }
      if (cfg.steps && st.step) { var n = cfg.steps(st, api).length; if (st.step > n) { st.step = n; } }
      if (tween) { tween.keys.forEach(function (k) { st[k] = tween.now[k]; }); } // while gliding, do not snap to steps
      measure();
      if (html) { updater(st, api); }
      while (g && g.firstChild) { g.removeChild(g.firstChild); }
      var ctx = {
        g: g, state: st, api: api, W: W, H: HH, L: st.labels, isStatic: !!opts.static,
        upTo: function (k) { return st.step === 0 || st.step >= k; },
        handle: function (p, key, color, tip) {
          if (opts.static) { return null; }
          var hg = S('g', { 'data-drag': key, class: 'handle', tabindex: 0, role: 'slider', 'aria-label': tip || 'Drag me', 'aria-valuetext': 'use the arrow keys' }, g);
          S('circle', { cx: fmt(p.x, 1), cy: fmt(p.y, 1), r: fmt(Math.max(30, 24 / view.sc), 1), fill: 'rgba(255,255,255,0.01)' }, hg);
          S('circle', { cx: fmt(p.x, 1), cy: fmt(p.y, 1), r: fmt(14 * view.hk, 1), fill: '#ffffff', stroke: color || COL.gold, 'stroke-width': fmt(4.5 * view.hk, 1), class: 'handle-ring' + (api.touched ? '' : ' pulse') }, hg);
          S('circle', { cx: fmt(p.x, 1), cy: fmt(p.y, 1), r: fmt(4.5 * view.hk, 1), fill: color || COL.gold }, hg);
          S('title', {}, hg, tip || 'Drag me');
          return hg;
        },
        /* An invisible drag area over a whole thing (object, mirror, eye …), at least 44 px in each direction. */
        grab: function (key, x, y, w, h) {
          if (opts.static) { return null; }
          var m = 46 / view.sc, dx = Math.max(0, (m - w) / 2), dy = Math.max(0, (m - h) / 2);
          var gg = S('g', { 'data-drag': key, class: 'handle grab' }, g);
          S('rect', { x: fmt(x - dx, 1), y: fmt(y - dy, 1), width: fmt(w + 2 * dx, 1), height: fmt(h + 2 * dy, 1), fill: 'rgba(255,255,255,0.01)' }, gg);
          return gg;
        },
        k: view.k, compact: view.compact
      };
      if (!html) { cfg.draw(ctx); }
      if (!opts.static) {
        readout.innerHTML = cfg.readout ? cfg.readout(st, api) : '';
        sync.forEach(function (fn) { fn(st); });
        syncToolbar();
        syncSteps();
      }
      listeners.forEach(function (fn) { fn(st, api); });
    }

    /* ----- size on the screen: labels, rays and handles keep a readable size at every width ----- */
    function measure() {
      if (!svg) { return; }
      var r = svg.getBoundingClientRect(), small = r.width > 0 && (r.width < 720 || r.height < 300);
      if (cfg.crop && !drag && !tween) { // small screens: show only the part where something happens
        var n = opts.stage && (small || cfg.cropAlways) ? cfg.crop(api.state) : { x: 0, y: 0, w: W, h: HH };
        if (n.x !== vb.x || n.y !== vb.y || n.w !== vb.w || n.h !== vb.h) { vb = n; svg.setAttribute('viewBox', [vb.x, vb.y, vb.w, vb.h].map(function (v) { return fmt(v, 1); }).join(' ')); }
      }
      var sc = r.width && r.height ? Math.min(r.width / vb.w, r.height / vb.h) : 0, ex = sc ? (r.width / sc - vb.w) / 2 : 0, ey = sc ? (r.height / sc - vb.h) / 2 : 0;
      view.x0 = vb.x - ex; view.x1 = vb.x + vb.w + ex; view.y0 = vb.y - ey; view.y1 = vb.y + vb.h + ey; // the part of the drawing that can be seen
      view.sc = sc || 1;
      if (!sc) { view.k = 1; view.hk = 1; view.rk = 1; view.compact = false; return; }
      var px = small ? 14 : clamp(r.width / 55, 16, 30);
      view.k = clamp(px / (20 * sc), 0.8, 3); view.hk = clamp(13 / (14 * sc), 1, 2.4); view.rk = clamp(px / (22 * sc), 1, 2.1);
      view.compact = sc < 0.62;
      api.view = { sc: sc, k: view.k, compact: view.compact };
    }
    if (root.ResizeObserver && svg) {
      var lastW = 0; new root.ResizeObserver(function () { var r = svg.getBoundingClientRect(); if (Math.abs(r.width + r.height - lastW) > 2 && r.width) { lastW = r.width + r.height; render(); } }).observe(stage);
    }

    /* ----- movement: changes glide, and one value can sweep slowly by itself ----- */
    var tween = null;
    function stopMotion() { if (tween) { var t = tween; tween = null; if (t.done) { t.done(false); } } }
    function numericKeys(a, b) { var out = [], k; for (k in b) { if (typeof b[k] === 'number' && typeof a[k] === 'number' && k !== 'step' && Math.abs(a[k] - b[k]) > 1e-9) { out.push(k); } } return out; }
    function moveTo(target, ms, linear, done) {
      var from = copy(api.state), keys = numericKeys(from, target), k;
      for (k in target) { if (keys.indexOf(k) < 0) { api.state[k] = Array.isArray(target[k]) ? target[k].slice() : target[k]; } }
      if (!keys.length || !api.canGlide()) { keys.forEach(function (q) { api.state[q] = target[q]; }); tween = null; render(); if (done) { done(true); } return; }
      var me = { keys: keys, now: {}, done: done }, t0 = null; keys.forEach(function (q) { me.now[q] = from[q]; }); tween = me;
      root.requestAnimationFrame(function tick(ts) {
        if (tween !== me) { return; }
        if (t0 == null) { t0 = ts; } if (me.hold) { t0 += ts - me.last; } me.last = ts;
        var p = Math.min(1, (ts - t0) / ms), e = linear ? p : (p < 0.5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2);
        keys.forEach(function (q) { me.now[q] = from[q] + (target[q] - from[q]) * e; });
        if (p >= 1) { tween = null; keys.forEach(function (q) { api.state[q] = target[q]; }); render(); if (done) { done(true); } return; }
        render(); root.requestAnimationFrame(tick);
      });
      render();
    }
    function applyMove(fn) { stopMotion(); var t = copy(api.state); fn(t, api); moveTo(t, 700); }
    api.canGlide = function () { return !!(root.requestAnimationFrame && root.matchMedia && rootEl.isConnected && !Sims_still() && !opts.instant); };
    api.move = function (patch, ms) { stopMotion(); var t = copy(api.state), k; for (k in patch) { t[k] = patch[k]; } moveTo(t, ms || 700); };
    api.moving = function () { return !!tween; };
    /* "Move slowly": cfg.sweep(state) → { key, from, to, secs }. */
    api.sweep = function (onEnd) {
      if (api.sweeping) { stopMotion(); return false; }
      var sw = cfg.sweep(api.state, api), a = {}, b = {}; a[sw.key] = sw.from; b[sw.key] = sw.to;
      stopMotion(); api.touched = true; api.sweeping = true; rootEl.setAttribute('data-playing', '1');
      function over() { api.sweeping = false; render(); if (onEnd) { onEnd(); } }
      function start() { var t = copy(api.state); t[sw.key] = sw.to; moveTo(t, (sw.secs || 9) * 1000, true, over); }
      var t1 = copy(api.state); t1[sw.key] = sw.from; moveTo(t1, 600, false, function (ok) { if (ok && api.sweeping) { start(); } else { over(); } });
      return true;
    };
    api.hold = function (on) { if (tween) { tween.hold = on; } };

    /* ----- dragging (works with mouse, pen and touch through Pointer Events) ----- */
    var drag = null;
    function svgPoint(e) {
      var r = svg.getBoundingClientRect();
      if (!r.width || !r.height) { return { x: 0, y: 0 }; }
      var sc = Math.min(r.width / vb.w, r.height / vb.h);
      var ox = r.left + (r.width - vb.w * sc) / 2, oy = r.top + (r.height - vb.h * sc) / 2;
      return { x: vb.x + (e.clientX - ox) / sc, y: vb.y + (e.clientY - oy) / sc };
    }
    api.svgPoint = svgPoint;
    function down(e) {
      var t = e.target && e.target.closest ? e.target.closest('[data-drag]') : null;
      if (!t || opts.static || drag) { return; } // a second finger or a palm cannot take over a drag
      var key = t.getAttribute('data-drag');
      if (!cfg.drag || !cfg.drag[key]) { return; }
      touch();
      drag = { key: key, start: svgPoint(e), s0: copy(api.state), id: e.pointerId };
      rootEl.classList.add('dragging');
      try { if (svg.setPointerCapture && e.pointerId != null) { svg.setPointerCapture(e.pointerId); } } catch (ignore) { /* not supported: fine */ }
      if (e.preventDefault) { e.preventDefault(); }
    }
    function move(e) {
      if (!drag || (drag.id != null && e.pointerId != null && e.pointerId !== drag.id)) { return; }
      var pt = svgPoint(e);
      cfg.drag[drag.key](pt, api.state, api, drag);
      render();
      if (e.preventDefault) { e.preventDefault(); }
    }
    function up(e) {
      if (drag && e && drag.id != null && e.pointerId != null && e.pointerId !== drag.id) { return; }
      if (!drag) { return; }
      drag = null; rootEl.classList.remove('dragging'); render();
    }
    if (svg) { // arrow keys move the handle that has the focus
      svg.addEventListener('keydown', function (e) {
        var t = e.target && e.target.closest ? e.target.closest('[data-drag]') : null, d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
        if (!t || !d) { return; }
        e.preventDefault(); e.stopPropagation(); touch();
        var key = t.getAttribute('data-drag'), c0 = t.querySelector('circle'), st = e.shiftKey ? 24 : 6;
        if (!c0 || !cfg.drag || !cfg.drag[key]) { return; }
        var a = { x: +c0.getAttribute('cx'), y: +c0.getAttribute('cy') };
        cfg.drag[key]({ x: a.x + d[0] * st, y: a.y + d[1] * st }, api.state, api, { key: key, start: a, s0: copy(api.state) });
        render();
        var again = svg.querySelector('.handle[tabindex="0"][data-drag="' + key + '"]'); if (again) { again.focus(); }
      });
    }
    if (!svg) { /* HTML pictures look after their own pointers */ }
    else if (root.PointerEvent) {
      svg.addEventListener('touchstart', function (e) { if (e.target && e.target.closest && e.target.closest('[data-drag]')) { e.preventDefault(); } }, { passive: false });
      svg.addEventListener('touchmove', function (e) { if (drag) { e.preventDefault(); } }, { passive: false });
      svg.addEventListener('pointerdown', down);
      svg.addEventListener('pointermove', move);
      svg.addEventListener('pointerup', up);
      svg.addEventListener('pointercancel', up);
    } else {
      svg.addEventListener('mousedown', down);
      root.addEventListener('mousemove', move);
      root.addEventListener('mouseup', up);
      var viaTouch = function (fn) { return function (e) { var t = e.changedTouches && e.changedTouches[0]; if (t) { fn({ target: e.target, clientX: t.clientX, clientY: t.clientY, preventDefault: function () { e.preventDefault(); } }); } }; };
      svg.addEventListener('touchstart', viaTouch(down), { passive: false });
      svg.addEventListener('touchmove', viaTouch(move), { passive: false });
      svg.addEventListener('touchend', up);
    }

    api.render = render;
    api.touch = touch;
    api.set = function (patch) { stopMotion(); var k; for (k in patch) { if (Object.prototype.hasOwnProperty.call(patch, k)) { api.state[k] = patch[k]; } } render(); };
    api.reset = function () { stopMotion(); rootEl.setAttribute('data-playing', Sims_still() ? '0' : '1'); moveTo(freshState(), 600); };
    api.on = function (fn) { listeners.push(fn); fn(api.state, api); };
    api.playing = function () { return rootEl.getAttribute('data-playing') === '1'; };
    api.dragTo = function (key, pt) { // used by the keyboard helpers and by the tests
      if (!cfg.drag || !cfg.drag[key]) { return false; }
      cfg.drag[key](pt, api.state, api, { key: key, start: pt, s0: copy(api.state) });
      render();
      return true;
    };
    var updater = html ? cfg.mount(api, pic) : null;
    render();
    return api;
  }

  /* One clock moves the little white dashes along every ray that is "playing". */
  function startClock() {
    var raf = root.requestAnimationFrame;
    if (!raf || !doc) { return; }
    function tick(ts) {
      var off = -((ts / 1000 * 70) % 36);
      var els = doc.querySelectorAll('.sim[data-playing="1"] .flow');
      for (var i = 0; i < els.length; i++) { els[i].setAttribute('stroke-dashoffset', off.toFixed(1)); }
      raf(tick);
    }
    raf(tick);
  }

  /* ================================================================== 1. Light travels in straight lines */

  define('straight', {
    title: 'Does light travel in a straight line?',
    hint: 'Drag the cards up and down. Drag the candle too. When can the eye see the flame?',
    w: 1000, h: 430,
    defaults: function () { return { cy: 215, h: [215, 150, 215] }; },
    geom: function (st) {
      var F = { x: 110, y: st.cy }, E = { x: 905, y: 215 }, xs = [330, 520, 710], r = 17, blocked = -1, i;
      for (i = 0; i < 3; i++) {
        var y = F.y + (E.y - F.y) * (xs[i] - F.x) / (E.x - F.x);
        if (Math.abs(y - st.h[i]) > r) { blocked = i; break; }
      }
      return { F: F, E: E, xs: xs, r: r, blocked: blocked, yAt: function (x) { return F.y + (E.y - F.y) * (x - F.x) / (E.x - F.x); } };
    },
    normalize: function (st) { st.cy = clamp(st.cy, 90, 340); st.h = st.h.map(function (v) { return clamp(v, 80, 350); }); },
    draw: function (c) {
      var st = c.state, g = c.g, q = this.geom(st), i;
      seg(g, { x: 40, y: 400 }, { x: 960, y: 400 }, { color: '#b0bec5', width: 6 });
      for (i = 0; i < 3; i++) {
        var x = q.xs[i], hgt = st.h[i];
        var card = S('g', { 'data-drag': 'c' + i, class: 'handle' }, g);
        S('rect', { x: x - 34, y: 40, width: 68, height: 360, fill: 'rgba(255,255,255,0.01)' }, card);
        S('rect', { x: x - 9, y: 40, width: 18, height: hgt - q.r - 40, rx: 3, fill: '#8d6e63', stroke: '#4e342e', 'stroke-width': 2 }, card);
        S('rect', { x: x - 9, y: hgt + q.r, width: 18, height: 400 - hgt - q.r, rx: 3, fill: '#8d6e63', stroke: '#4e342e', 'stroke-width': 2 }, card);
        S('path', { d: 'M' + (x - 26) + ',' + (hgt - 8) + ' l-10,8 l10,8 M' + (x + 26) + ',' + (hgt - 8) + ' l10,8 l-10,8', fill: 'none', stroke: COL.gold, 'stroke-width': 4, 'stroke-linecap': 'round' }, card);
        S('title', {}, card, 'Drag this card up or down');
        if (c.L) { text(g, x, 30, 'Card ' + (i + 1), { size: 19 }); }
      }
      if (c.L) { seg(g, q.F, q.E, { color: COL.soft, width: 1.5, dash: '3 7' }); }
      if (q.blocked < 0) { ray(g, q.F, { x: q.E.x - 30, y: q.E.y }, { color: COL.r1 }); }
      else {
        var bx = q.xs[q.blocked] - 9, stop = { x: bx, y: q.yAt(bx) };
        ray(g, q.F, stop, { color: COL.r1 });
        S('path', { d: 'M' + fmt(stop.x - 16, 1) + ',' + fmt(stop.y - 34, 1) + ' l20,20 m0,-20 l-20,20', stroke: COL.bad, 'stroke-width': 5, 'stroke-linecap': 'round', fill: 'none' }, g);
      }
      candle(g, q.F);
      c.grab('candle', q.F.x - 24, q.F.y - 20, 48, 96);
      c.handle({ x: q.F.x - 44, y: q.F.y + 44 }, 'candle', COL.gold, 'Drag the candle up or down');
      eyeIcon(g, q.E, false);
      if (c.L) { text(g, q.F.x, q.F.y + 108, 'Candle (light source)', { size: 18 }); text(g, q.E.x, q.E.y + 52, 'Eye', { size: 19 }); }
    },
    drag: {
      c0: function (pt, st, api, d) { st.h[0] = d.s0.h[0] + pt.y - d.start.y; },
      c1: function (pt, st, api, d) { st.h[1] = d.s0.h[1] + pt.y - d.start.y; },
      c2: function (pt, st, api, d) { st.h[2] = d.s0.h[2] + pt.y - d.start.y; },
      candle: function (pt, st, api, d) { st.cy = d.s0.cy + pt.y - d.start.y; }
    },
    controls: function () {
      var self = this;
      return [
        { type: 'button', id: 'line', label: 'Line up the three holes', cls: 'btn-primary', action: function (st) { var q = self.geom(st); st.h = q.xs.map(q.yAt); } },
        { type: 'button', id: 'mix', label: 'Move the middle card', action: function (st) { st.h[1] = st.h[1] > 200 ? 140 : 290; } }
      ];
    },
    readout: function (st) {
      var q = this.geom(st);
      if (q.blocked < 0) { return '<p class="verdict good">Light reaches the eye. We can see the flame. The three holes are in one straight line.</p>'; }
      return '<p class="verdict bad">Light is stopped at card ' + (q.blocked + 1) + '. The eye cannot see the flame. Light cannot bend to find the hole: it travels only in straight lines.</p>';
    }
  });

  /* ================================================================== 2. Smooth and rough surfaces */

  define('surface', {
    sweep: function () { return { key: 'rough', from: 0, to: 10, secs: 8 }; },
    title: 'Smooth surface or rough surface?',
    hint: 'Change the roughness. Watch what happens to the reflected rays. Each ray still obeys ∠i = ∠r at the tiny spot where it lands.',
    w: 1000, h: 420,
    defaults: function () { return { rough: 0, inc: 40, n: 7 }; },
    profile: function (st) {
      var amp = st.rough * 0.42, Y0 = 320;
      return {
        y: function (x) { return Y0 + amp * (0.5 * Math.sin(x / 9 + 1) + 0.3 * Math.sin(x / 5.3 + 2.2) + 0.2 * Math.sin(x / 3.1 + 4)); },
        dy: function (x) { return amp * (0.5 / 9 * Math.cos(x / 9 + 1) + 0.3 / 5.3 * Math.cos(x / 5.3 + 2.2) + 0.2 / 3.1 * Math.cos(x / 3.1 + 4)); }
      };
    },
    trace: function (st) {
      var pr = this.profile(st), d = { x: Math.sin(st.inc * DEG), y: Math.cos(st.inc * DEG) }, out = [], k;
      function meet(s, v, tMax, t0) { // first point where s + t·v goes below the surface
        var lo = t0, t, i;
        for (t = t0; t <= tMax; t += 0.6) {
          if (s.y + v.y * t >= pr.y(s.x + v.x * t)) {
            var hi = t;
            for (i = 0; i < 30; i++) { var mid = (lo + hi) / 2; if (s.y + v.y * mid >= pr.y(s.x + v.x * mid)) { hi = mid; } else { lo = mid; } }
            return { x: s.x + v.x * lo, y: s.y + v.y * lo };
          }
          lo = t;
        }
        return null;
      }
      for (k = 0; k < st.n; k++) {
        var target = { x: 500 + (k - (st.n - 1) / 2) * 62, y: 320 };
        var t0 = (target.y - 34) / d.y, start = { x: target.x - d.x * t0, y: 34 };
        var hit = meet(start, d, t0 + 60, 0), v = d, n0 = null, r0 = null, pts = [start], b;
        for (b = 0; b < 4 && hit; b++) { // in a dip a ray can strike the surface again before it gets away
          pts.push(hit);
          var n = O.unit({ x: pr.dy(hit.x), y: -1 });
          v = O.unit(O.reflect(v, n));
          if (b === 0) { n0 = n; r0 = v; }
          hit = meet(hit, v, 90, 0.8);
        }
        out.push({ start: start, hit: pts[1], pts: pts, n: n0, first: r0, dir: v, i: O.angleToNormal(d, n0), r: O.angleToNormal(r0, n0), ang: Math.atan2(v.x, -v.y) / DEG });
      }
      return out;
    },
    spread: function (rays) { var a = rays.map(function (r) { return r.ang; }); return Math.max.apply(null, a) - Math.min.apply(null, a); },
    draw: function (c) {
      var st = c.state, g = c.g, pr = this.profile(st), rays = this.trace(st), x, pts = [];
      for (x = 80; x <= 920; x += 2) { pts.push(x + ',' + fmt(pr.y(x), 2)); }
      S('polygon', { points: '80,400 ' + pts.join(' ') + ' 920,400', fill: st.rough < 0.5 ? '#cfd8dc' : '#d7ccc8', stroke: 'none' }, g);
      S('polyline', { points: pts.join(' '), fill: 'none', stroke: COL.mirror, 'stroke-width': 3.5 }, g);
      rays.forEach(function (r, idx) {
        ray(g, r.start, r.hit, { color: COL.r1, at: 0.5 });
        for (var b = 1; b < r.pts.length - 1; b++) { seg(g, r.pts[b], r.pts[b + 1], { color: COL.r2, width: 3 }); }
        var last = r.pts[r.pts.length - 1], end = toEdge(last, r.dir, c.W, c.H);
        if (end.y < 24) { var tt = (24 - last.y) / r.dir.y; end = { x: last.x + r.dir.x * tt, y: 24 }; }
        ray(g, last, end, { color: COL.r2, at: 0.5 });
        if (c.L && idx === Math.floor(rays.length / 2)) {
          seg(g, r.hit, { x: r.hit.x + r.n.x * 120, y: r.hit.y + r.n.y * 120 }, { color: COL.normal, width: 2, dash: '7 6' });
          text(g, r.hit.x + r.n.x * 138, r.hit.y + r.n.y * 138, 'normal', { minor: true, size: 16, color: COL.normal });
        }
      });
      if (c.L) {
        text(g, 150, 60, 'Incoming rays', { size: 19, color: COL.r1, anchor: 'start' });
        text(g, 850, 60, 'Reflected rays', { size: 19, color: COL.r2, anchor: 'end' });
        text(g, 500, 392, st.rough < 0.5 ? 'Smooth, shiny surface (mirror, still water, steel)' : 'Rough surface (paper, wall, cloth)', { size: 19 });
      }
    },
    controls: function () {
      return [
        { type: 'range', key: 'rough', label: 'Roughness of the surface', min: 0, max: 10, step: 0.5, show: function (st) { return st.rough < 0.5 ? 'smooth' : (st.rough <= 3 ? 'slightly rough' : 'rough'); } },
        { type: 'range', key: 'inc', label: 'Slant of the incoming rays', min: 10, max: 60, step: 1, unit: '°' },
        { type: 'presets', label: 'Try', items: [['Mirror', function (st) { st.rough = 0; }], ['Steel plate', function (st) { st.rough = 1.5; }], ['Paper', function (st) { st.rough = 7; }], ['Wall', function (st) { st.rough = 10; }]] }
      ];
    },
    readout: function (st) {
      var rays = this.trace(st), sp = this.spread(rays), mid = rays[Math.floor(rays.length / 2)];
      var s = chip('Spread of reflected rays', num(sp, 0) + '°') + chip('Middle ray', '∠i = ' + num(mid.i, 1) + '°, ∠r = ' + num(mid.r, 1) + '°');
      if (sp < 1) { return s + '<p class="verdict good">The reflected rays stay parallel. They all go the same way, so the surface gives a clear image.</p>'; }
      if (sp < 25) { return s + '<p class="verdict mid">The reflected rays begin to spread. The image becomes dull and unclear.</p>'; }
      return s + '<p class="verdict bad">The reflected rays scatter in many directions. No image forms. But we can still see the surface, because some light reaches our eyes from every part of it.</p>';
    }
  });

  /* ================================================================== 3 and 4. Reflection: incident ray, normal, reflected ray, the first law */

  define('reflection', {
    crop: function () { return { x: 125, y: 45, w: 750, h: 415 }; }, cropAlways: true,
    sweep: function () { return { key: 'i', from: 80, to: -80, secs: 12 }; },
    title: 'Reflection at a plane mirror',
    hint: 'Drag the torch, or use the slider. You can also tilt the mirror. Angles are always measured from the normal.',
    w: 1000, h: 520,
    defaults: function (o) { return { i: 40, tilt: 0, protractor: true, records: [], showRecord: !!o.record }; },
    geom: function (st) {
      var Oo = { x: 500, y: 410 }, L = 330, t = st.tilt * DEG, a = (st.tilt - st.i) * DEG;
      var n = { x: Math.sin(t), y: -Math.cos(t) }, tan = { x: Math.cos(t), y: Math.sin(t) };
      var s = { x: Math.sin(a), y: -Math.cos(a) }, d = O.mul(s, -1), r = O.reflect(d, n);
      return { O: Oo, L: L, n: n, tan: tan, s: s, d: d, r: r, S: O.add(Oo, O.mul(s, L)), R: O.add(Oo, O.mul(r, L)),
        ai: O.angleToNormal(d, n), ar: O.angleToNormal(r, n) };
    },
    normalize: function (st) { st.i = clamp(Math.round(st.i), -85, 85); st.tilt = clamp(Math.round(st.tilt), -25, 25); },
    steps: function () {
      return [
        'This is a plane mirror, seen from the side. The slanting lines show its back. Light falls on the shiny side.',
        'The <b style="color:' + COL.r1 + '">incident ray</b> is the ray of light that falls on the mirror. It strikes the mirror at the point of incidence, O.',
        'The <b>normal</b> is a line drawn at 90° to the mirror at the point O.',
        'The <b style="color:' + COL.r2 + '">reflected ray</b> is the ray that comes back from the mirror.',
        'The angle of incidence ∠i is between the incident ray and the normal. The angle of reflection ∠r is between the reflected ray and the normal. Compare them.'
      ];
    },
    draw: function (c) {
      var st = c.state, g = c.g, q = this.geom(st), Oo = q.O;
      var A = O.add(Oo, O.mul(q.tan, -310)), B = O.add(Oo, O.mul(q.tan, 310));
      if (st.protractor && c.upTo(3)) {
        var pa = O.add(Oo, O.mul(q.tan, -170)), pb = O.add(Oo, O.mul(q.tan, 170)), k;
        S('path', { d: 'M' + fmt(pa.x, 1) + ',' + fmt(pa.y, 1) + ' A170,170 0 0 1 ' + fmt(pb.x, 1) + ',' + fmt(pb.y, 1) + ' Z', fill: '#e3f2fd', 'fill-opacity': 0.75, stroke: '#90caf9', 'stroke-width': 2 }, g);
        for (k = -90; k <= 90; k += 10) {
          var dir = { x: Math.sin((st.tilt + k) * DEG), y: -Math.cos((st.tilt + k) * DEG) }, big = k % 30 === 0;
          seg(g, O.add(Oo, O.mul(dir, big ? 150 : 158)), O.add(Oo, O.mul(dir, 170)), { color: '#64b5f6', width: big ? 2.5 : 1.5 });
          if (big && c.L) { var tp = O.add(Oo, O.mul(dir, 190)); text(g, tp.x, tp.y + 6, Math.abs(k) + '°', { size: 15, color: '#1565c0' }); }
        }
      }
      hatch(g, A, B, 1, COL.hatch, 18, 13);
      seg(g, A, B, { color: COL.mirror, width: 6 });
      if (c.upTo(3)) {
        seg(g, Oo, O.add(Oo, O.mul(q.n, 300)), { color: COL.normal, width: 2.5, dash: '9 7' });
        if (c.L) { var np = O.add(O.add(Oo, O.mul(q.n, 316)), O.mul(q.tan, q.ai < 14 ? 95 : 0)); text(g, np.x, np.y, 'Normal', { size: 19, color: COL.normal }); }
        var sq = 14, s1 = O.add(Oo, O.mul(q.n, sq)), s2 = O.add(s1, O.mul(q.tan, sq)), s3 = O.add(Oo, O.mul(q.tan, sq));
        S('polyline', { points: [s1, s2, s3].map(function (p) { return fmt(p.x, 1) + ',' + fmt(p.y, 1); }).join(' '), fill: 'none', stroke: COL.normal, 'stroke-width': 2 }, g);
      }
      if (c.upTo(5)) {
        if (q.ai > 0.5) {
          angleArc(g, Oo, q.n, q.s, 92, COL.r1);
          angleArc(g, Oo, q.n, O.unit(q.r), 72, COL.r2);
        }
        if (c.L) {
          var side = st.i >= 0 ? -1 : 1, base = O.add(Oo, O.mul(q.n, 212));
          text(g, base.x + side * 14 * q.tan.x, base.y + side * 14 * q.tan.y, '∠i = ' + num(q.ai, 1) + '°', { size: 21, color: COL.r1, anchor: side < 0 ? 'end' : 'start' });
          text(g, base.x - side * 14 * q.tan.x, base.y - side * 14 * q.tan.y, '∠r = ' + num(q.ar, 1) + '°', { size: 21, color: COL.r2, anchor: side < 0 ? 'start' : 'end' });
        }
      }
      if (c.upTo(2)) {
        ray(g, q.S, Oo, { color: COL.r1 });
        if (c.L && q.ai >= 14) { var ip = O.add(O.add(Oo, O.mul(q.s, 230)), O.mul(q.n, st.i >= 0 ? -34 : 34)); text(g, ip.x + (st.i >= 0 ? -30 : 30), ip.y, 'Incident ray', { size: 19, color: COL.r1 }); }
      }
      if (c.upTo(4)) {
        ray(g, Oo, q.R, { color: COL.r2, at: 0.62 });
        if (c.L && q.ai > 3) { var rp = O.add(Oo, O.mul(O.unit(q.r), 230)); text(g, rp.x + (st.i >= 0 ? 78 : -78), rp.y + 8, 'Reflected ray', { size: 19, color: COL.r2 }); }
      }
      if (c.upTo(2)) {
        var ang = Math.atan2(-q.s.y, -q.s.x) / DEG;
        var tg = S('g', { transform: 'translate(' + fmt(q.S.x, 1) + ',' + fmt(q.S.y, 1) + ') rotate(' + fmt(ang, 1) + ')' }, g);
        S('rect', { x: -64, y: -15, width: 50, height: 30, rx: 6, fill: '#37474f' }, tg);
        S('path', { d: 'M-14,-15 L4,-23 L4,23 L-14,15 Z', fill: '#ffca28', stroke: '#37474f', 'stroke-width': 2 }, tg);
        c.grab('src', q.S.x - 45, q.S.y - 45, 90, 90);
        c.handle(q.S, 'src', COL.gold, 'Drag the torch');
      }
      dot(g, Oo, 6, COL.text);
      if (c.L) {
        text(g, Oo.x - q.n.x * 26, Oo.y - q.n.y * 26 + 8, 'O', { size: 21 });
        var mp = O.add(O.add(Oo, O.mul(q.tan, -250)), O.mul(q.n, -34)); text(g, mp.x, mp.y + 6, 'Mirror', { size: 19 });
      }
      c.handle(B, 'tilt', '#7e57c2', 'Drag to tilt the mirror');
    },
    drag: {
      src: function (pt, st, api) {
        var q = registry.reflection.geom(st), v = O.sub(pt, q.O);
        if (O.len(v) < 30) { return; }
        var a = st.tilt - Math.atan2(v.x, -v.y) / DEG;
        while (a > 180) { a -= 360; } while (a < -180) { a += 360; }
        st.i = clamp(Math.round(a), -85, 85);
      },
      tilt: function (pt, st) { var v = O.sub(pt, { x: 500, y: 410 }); if (v.x < 40) { return; } var was = st.tilt; st.tilt = clamp(Math.round(Math.atan2(v.y, v.x) / DEG), -25, 25); st.i += st.tilt - was; }
    },
    controls: function () {
      var self = this;
      return [
        { type: 'range', key: 'i', label: 'Angle of incidence', min: -85, max: 85, step: 1, show: function (st) { return num(Math.abs(st.i), 0) + '°' + (Math.abs(st.i) < 0.5 ? ' (along the normal)' : (st.i > 0 ? ' (torch on the left)' : ' (torch on the right)')); } },
        { type: 'range', key: 'tilt', label: 'Tilt of the mirror', min: -25, max: 25, step: 1, unit: '°', onChange: function (st, api, was) { st.i += st.tilt - was; } }, // the torch stays where it is
        { type: 'check', key: 'protractor', label: 'Show protractor' },
        { type: 'presets', label: 'Quick angles', items: [['0°', function (st) { st.i = 0; }], ['20°', function (st) { st.i = 20; }], ['35°', function (st) { st.i = 35; }], ['50°', function (st) { st.i = 50; }], ['70°', function (st) { st.i = 70; }]] },
        { type: 'button', id: 'record', label: '＋ Record this reading', cls: 'btn-primary', dynLabel: function (st) { return st.records.length >= 8 ? 'Table is full' : '＋ Record'; }, visible: function (st) { return st.showRecord; }, action: function (st) { var q = self.geom(st); if (st.records.length < 8) { st.records.push({ i: Math.round(q.ai * 10) / 10, r: Math.round(q.ar * 10) / 10 }); } } },
        { type: 'button', id: 'clear', label: 'Clear table', visible: function (st) { return st.showRecord && st.records.length > 0; }, action: function (st) { st.records = []; } }
      ];
    },
    readout: function (st) {
      var q = this.geom(st);
      var h = chip('Angle of incidence ∠i', num(q.ai, 1) + '°', 'chip-r1') + chip('Angle of reflection ∠r', num(q.ar, 1) + '°', 'chip-r2') +
        chip('Angle between ray and mirror', num(90 - q.ai, 1) + '°');
      if (st.step === 0 || st.step >= 5) {
        h += '<p class="verdict good">' + (q.ai < 0.5 ? 'The ray falls along the normal: ∠i = 0° and ∠r = 0°. The light goes straight back along the same path.' : '∠i = ∠r. The angle of incidence is equal to the angle of reflection.') + '</p>';
      }
      if (st.showRecord) {
        h += '<table class="data"><caption>Observation table</caption><thead><tr><th>Reading</th><th>Angle of incidence ∠i</th><th>Angle of reflection ∠r</th></tr></thead><tbody>';
        if (!st.records.length) { h += '<tr><td colspan="3" class="muted">Set an angle, then press “Record”.</td></tr>'; }
        st.records.forEach(function (r, k) { h += '<tr><td>' + (k + 1) + '</td><td>' + num(r.i, 1) + '°</td><td>' + num(r.r, 1) + '°</td></tr>'; });
        h += '</tbody></table>';
      }
      return h;
    }
  });

  /* ================================================================== 4b. The second law (bending the paper) */

  define('secondlaw', {
    title: 'The second law: bend the paper',
    hint: 'The paper sticks out beyond the table. Bend that part down. Can you still see the reflected beam on it?',
    w: 1000, h: 470,
    defaults: function () { return { bend: 0 }; },
    draw: function (c) {
      var st = c.state, g = c.g, th = st.bend * DEG;
      function P(x, y, z) { return { x: 60 + 1.1 * (x + 0.5 * y), y: 270 - 1.1 * (0.34 * y + z) }; }
      function poly(pts, fill, stroke, extra) { var a = { points: pts.map(function (p) { return fmt(p.x, 1) + ',' + fmt(p.y, 1); }).join(' '), fill: fill, stroke: stroke || 'none', 'stroke-width': 2, 'stroke-linejoin': 'round' }, k; for (k in extra || {}) { a[k] = extra[k]; } return S('polygon', a, g); }
      function flap(s, y) { return P(520 + s * Math.cos(th), y, -s * Math.sin(th)); }
      poly([P(0, 0, 0), P(520, 0, 0), P(520, 0, -26), P(0, 0, -26)], '#a1887f', '#6d4c41');
      poly([P(520, 0, 0), P(520, 300, 0), P(520, 300, -26), P(520, 0, -26)], '#8d6e63', '#6d4c41');
      poly([P(0, 0, 0), P(520, 0, 0), P(520, 300, 0), P(0, 300, 0)], COL.wood, '#6d4c41');
      poly([P(30, 30, 0), P(520, 30, 0), P(520, 270, 0), P(30, 270, 0)], COL.paper, '#bdbdbd');
      poly([flap(0, 30), flap(180, 30), flap(180, 270), flap(0, 270)], st.bend > 1 ? '#f3ecd0' : COL.paper, '#bdbdbd');
      seg(g, P(520, 30, 0), P(520, 270, 0), { color: '#9e9e9e', width: 2, dash: '6 5' });
      poly([P(150, 270, 0), P(390, 270, 0), P(390, 270, 96), P(150, 270, 96)], '#b3e5fc', COL.mirror, { 'fill-opacity': 0.85 });
      var A = P(40, 170, 0), M = P(270, 270, 0), Bp = P(520, 161.3, 0), E = P(700, 83, 0);
      seg(g, M, P(270, 150, 0), { color: COL.normal, width: 2.5, dash: '8 6' });
      ray(g, A, M, { color: COL.r1 });
      ray(g, M, Bp, { color: COL.r2 });
      if (st.bend <= 1) { ray(g, Bp, E, { color: COL.r2 }); }
      else {
        ray(g, Bp, E, { color: COL.r2, opacity: 0.45, flow: false });
        var edge = flap(180, 83);
        seg(g, E, edge, { color: COL.bad, width: 2, dash: '4 5' });
        if (c.L) { text(g, E.x + 14, (E.y + edge.y) / 2, 'gap', { size: 17, color: COL.bad, anchor: 'start' }); }
      }
      if (c.L) {
        var ml = P(270, 270, 112); text(g, ml.x, ml.y, 'Mirror', { size: 19 });
        text(g, A.x + 6, A.y + 34, 'Incident beam', { size: 18, color: COL.r1, anchor: 'start' });
        var nl = P(270, 150, 0); text(g, nl.x - 8, nl.y + (view.sc < 0.6 ? 54 : 24), 'Normal', { size: 18, color: COL.normal, anchor: 'end' });
        text(g, (M.x + Bp.x) / 2 + 10, (M.y + Bp.y) / 2 + 34, 'Reflected beam', { size: 18, color: COL.r2 });
        var fl = flap(90, 250); text(g, fl.x + 10, fl.y - 6, 'Paper', { size: 17, color: '#6d4c41' });
        text(g, P(100, 12, 0).x, P(100, 12, 0).y + 4, 'Table', { size: 17, color: '#5d4037' });
      }
    },
    controls: function () {
      return [
        { type: 'range', key: 'bend', label: 'Bend the paper down by', min: 0, max: 70, step: 1, unit: '°' },
        { type: 'presets', label: 'Try', items: [['Flat paper', function (st) { st.bend = 0; }], ['Bent paper', function (st) { st.bend = 45; }]] }
      ];
    },
    readout: function (st) {
      if (st.bend <= 1) { return '<p class="verdict good">Paper flat: the reflected beam is seen on the paper. The incident ray, the normal and the reflected ray all lie in the same plane (the flat paper).</p>'; }
      var gap = 180 * Math.sin(st.bend * DEG) / 6;
      return chip('Paper bent by', st.bend + '°') + chip('Gap at the edge of the paper', num(gap, 0) + ' cm') +
        '<p class="verdict bad">The reflected beam is no longer on the bent paper. The light did not bend with the paper. It stays in the same plane as the incident ray and the normal. Flatten the paper and the beam comes back.</p>';
    }
  });

  /* ================================================================== 6. Image formation by a plane mirror */

  define('plane', {
    big: function (st) { var q = this.geom(st); return [['Candle to mirror', num(q.dObj, 0) + ' cm', 'obj'], ['Mirror to image', num(q.dImg, 0) + ' cm', 'img']]; },
    sweep: function (st) { return { key: 'ox', from: Math.max(60, 2 * st.mx - 950), to: st.mx - 40, secs: 8 }; },
    title: 'Where is the image in a plane mirror?',
    hint: 'Drag the candle, the eye or the mirror. Each square of the grid is 10 cm.',
    w: 1000, h: 520, bg: '#fbfdff',
    defaults: function (o) { return { mx: 560, ox: 360, oy: 250, ex: 220, ey: 420, snap: true, records: [], showRecord: !!o.record }; },
    normalize: function (st) {
      st.mx = clamp(st.snap ? roundTo(st.mx, 20) : st.mx, 440, 700);
      st.ox = clamp(st.ox, Math.max(60, 2 * st.mx - 950), st.mx - 40);
      if (st.snap) { st.ox = st.mx - Math.max(40, roundTo(st.mx - st.ox, 20)); }
      st.oy = clamp(st.oy, 100, 430);
      st.ex = clamp(st.ex, 50, st.mx - 50); st.ey = clamp(st.ey, 70, 470);
    },
    geom: function (st) {
      var obj = { x: st.ox, y: st.oy }, a = { x: st.mx, y: 50 }, b = { x: st.mx, y: 470 };
      var img = O.reflectPoint(obj, a, b);
      var rays = [-13, 13].map(function (dy) {
        var e = { x: st.ex, y: st.ey + dy };
        var hit = O.intersectLines(img, O.sub(e, img), a, O.sub(b, a));
        var ok = hit && hit.s >= 0 && hit.s <= 1;
        var p = hit ? hit.point : null;
        return { eye: e, hit: p, ok: !!ok, i: p ? O.angleToNormal(O.sub(p, obj), { x: -1, y: 0 }) : NaN, r: p ? O.angleToNormal(O.sub(e, p), { x: -1, y: 0 }) : NaN };
      });
      return { obj: obj, img: img, rays: rays, dObj: (st.mx - st.ox) / 4, dImg: (img.x - st.mx) / 4, seen: rays[0].ok && rays[1].ok };
    },
    steps: function () {
      return [
        'A candle stands in front of a plane mirror. An eye looks into the mirror.',
        'Ray 1 goes from the flame to the mirror. It is reflected into the eye with ∠i = ∠r.',
        'Ray 2 does the same at another point of the mirror.',
        'The eye and brain trace the reflected rays straight back (dashed lines). The dashed lines meet behind the mirror.',
        'That meeting point is the image. No light really goes there, so the image is virtual. It is as far behind the mirror as the candle is in front.'
      ];
    },
    draw: function (c) {
      var st = c.state, g = c.g, q = this.geom(st), x, y;
      for (x = st.mx % 40; x < c.W; x += 40) { seg(g, { x: x, y: 0 }, { x: x, y: c.H }, { color: '#e3edf4', width: 1 }); }
      for (y = 10; y < c.H; y += 40) { seg(g, { x: 0, y: y }, { x: c.W, y: y }, { color: '#e3edf4', width: 1 }); }
      S('rect', { x: st.mx, y: 50, width: c.W - st.mx, height: 420, fill: '#eceff1', 'fill-opacity': 0.55 }, g);
      hatch(g, { x: st.mx, y: 50 }, { x: st.mx, y: 470 }, -1, COL.hatch, 18, 12);
      seg(g, { x: st.mx, y: 50 }, { x: st.mx, y: 470 }, { color: COL.mirror, width: 6 });
      var cols = [COL.r1, COL.r3];
      q.rays.forEach(function (r, k) {
        if (!r.ok || !c.upTo(2 + k)) { return; }
        ray(g, q.obj, r.hit, { color: cols[k] });
        ray(g, r.hit, r.eye, { color: COL.r2 });
        if (c.upTo(4)) { ray(g, r.hit, q.img, { color: COL.image, virtual: true }); }
        if (k === 0) {
          seg(g, { x: st.mx - 110, y: r.hit.y }, r.hit, { color: COL.normal, width: 2, dash: '7 6' });
          if (r.i > 1) {
            angleArc(g, r.hit, { x: -1, y: 0 }, O.unit(O.sub(q.obj, r.hit)), 58, COL.r1);
            angleArc(g, r.hit, { x: -1, y: 0 }, O.unit(O.sub(r.eye, r.hit)), 44, COL.r2);
          }
          if (c.L) {
            var hy = q.rays.filter(function (rr) { return rr.ok; }).map(function (rr) { return rr.hit.y; });
            var ly = q.img.y <= r.hit.y ? Math.max.apply(null, hy) + 28 : Math.min.apply(null, hy) - 36;
            text(g, st.mx + 14, ly, '∠i = ' + num(r.i, 1) + '°', { size: 17, color: COL.r1, anchor: 'start' });
            text(g, st.mx + 14, ly + 22, '∠r = ' + num(r.r, 1) + '°', { size: 17, color: COL.r2, anchor: 'start' });
          }
        }
      });
      candle(g, q.obj);
      if (c.upTo(5)) {
        candle(g, q.img, '#f3e5f5', true);
        if (c.L) { text(g, q.img.x, q.img.y - 28, 'Image', { size: 18, color: COL.image }); }
        var yb = 498;
        seg(g, { x: st.ox, y: yb }, { x: st.mx, y: yb }, { color: COL.object, width: 3 });
        seg(g, { x: st.mx, y: yb }, { x: q.img.x, y: yb }, { color: COL.image, width: 3, dash: '8 5' });
        [st.ox, st.mx, q.img.x].forEach(function (xx) { seg(g, { x: xx, y: yb - 7 }, { x: xx, y: yb + 7 }, { color: COL.text, width: 2 }); });
        if (c.L) { text(g, (st.ox + st.mx) / 2, yb - 9, num(q.dObj, 0) + ' cm', { size: 18, color: COL.object }); text(g, (st.mx + q.img.x) / 2, yb - 9, num(q.dImg, 0) + ' cm', { size: 18, color: COL.image }); }
      }
      eyeIcon(g, { x: st.ex, y: st.ey }, true);
      if (c.L) { text(g, q.obj.x, q.obj.y - 28, 'Object', { size: 18, color: COL.object }); text(g, st.ex, st.ey + 46, 'Eye', { size: 18 }); text(g, st.mx - 14, 40, 'Mirror', { size: 18, anchor: 'end' }); text(g, st.mx + 60, 40, 'behind the mirror', { minor: true, size: 15, anchor: 'start', color: COL.hatch }); }
      c.grab('mir', st.mx - 16, 50, 32, 420);
      c.grab('eye', st.ex - 30, st.ey - 26, 60, 52);
      c.grab('obj', q.obj.x - 22, q.obj.y - 20, 44, 96);
      c.handle({ x: q.obj.x, y: q.obj.y + 44 }, 'obj', COL.object, 'Drag the candle');
      c.handle({ x: st.ex - 44, y: st.ey }, 'eye', COL.r2, 'Drag the eye');
      c.handle({ x: st.mx, y: 50 }, 'mir', '#7e57c2', 'Drag the mirror left or right');
    },
    drag: {
      obj: function (pt, st, api, d) { st.ox = d.s0.ox + pt.x - d.start.x; st.oy = d.s0.oy + pt.y - d.start.y; },
      eye: function (pt, st, api, d) { st.ex = d.s0.ex + pt.x - d.start.x; st.ey = d.s0.ey + pt.y - d.start.y; },
      mir: function (pt, st, api, d) { st.mx = d.s0.mx + pt.x - d.start.x; }
    },
    controls: function () {
      var self = this;
      return [
        { type: 'range', key: 'ox', label: 'Move the candle', min: 60, max: 660, step: 20, dynMax: function (st) { return st.mx - 40; }, show: function (st) { return num(self.geom(st).dObj, 0) + ' cm from the mirror'; } },
        { type: 'check', key: 'snap', label: 'Snap to the grid' },
        { type: 'button', id: 'record', label: '＋ Record this reading', cls: 'btn-primary', dynLabel: function (st) { return st.records.length >= 8 ? 'Table is full' : '＋ Record'; }, visible: function (st) { return st.showRecord; }, action: function (st) { var q = self.geom(st); if (st.records.length < 8) { st.records.push({ o: Math.round(q.dObj), i: Math.round(q.dImg) }); } } },
        { type: 'button', id: 'clear', label: 'Clear table', visible: function (st) { return st.showRecord && st.records.length > 0; }, action: function (st) { st.records = []; } }
      ];
    },
    readout: function (st) {
      var q = this.geom(st);
      var h = chip('Candle to mirror', num(q.dObj, 0) + ' cm', 'chip-obj') + chip('Image to mirror', num(q.dImg, 0) + ' cm', 'chip-img') + chip('Candle to its image', num(q.dObj + q.dImg, 0) + ' cm');
      if (!q.seen) { h += '<p class="verdict mid">From here the eye cannot see the image: the reflected ray would have to leave from beyond the edge of the mirror. Move the eye or the candle.</p>'; }
      else { h += '<p class="verdict good">The image is as far behind the mirror as the candle is in front. It is erect and the same size. The rays only seem to come from behind the mirror.</p>'; }
      if (st.showRecord) {
        h += '<table class="data"><caption>Observation table</caption><thead><tr><th>Reading</th><th>Object distance</th><th>Image distance</th><th>Size of image</th></tr></thead><tbody>';
        if (!st.records.length) { h += '<tr><td colspan="4" class="muted">Move the candle, then press “Record”.</td></tr>'; }
        st.records.forEach(function (r, k) { h += '<tr><td>' + (k + 1) + '</td><td>' + r.o + ' cm</td><td>' + r.i + ' cm</td><td>same size</td></tr>'; });
        h += '</tbody></table>';
      }
      return h;
    }
  });

  /* ================================================================== 7 and 8. Spherical mirrors: image formation */

  var SC = 6; // pixels per centimetre in the mirror and lens diagrams

  /**
   * The toy (as it looks when it faces us) and its image, to scale. A mirror swaps left and right (m > 0); a real
   * image in a mirror is upside down; a lens never swaps left and right alone: its real image is turned right round.
   */
  function lookFlip(kind, m) { return kind === 'mirror' ? (m > 0 ? [-1, 1] : [1, -1]) : (m > 0 ? [1, 1] : [-1, -1]); }
  function lookPicture(m, kind) {
    var inf = !isFinite(m), am = inf ? 0 : Math.abs(m), sc = clamp(am, 0.12, 2.5), fl = inf ? [1, 1] : lookFlip(kind, m);
    function toy(x, s, sx, sy, col) { // drawn round its own middle, so that nothing is cut off
      return '<g transform="translate(' + x + ',98) scale(' + fmt(s * sx, 3) + ',' + fmt(s * sy, 3) + ') translate(0,35)">' +
        '<rect x="-9" y="-46" width="18" height="46" rx="5" fill="' + col + '"/><circle cx="0" cy="-58" r="11" fill="' + col + '"/>' +
        '<path d="M9,-40 L24,-52" stroke="' + col + '" stroke-width="6" stroke-linecap="round"/><path d="M24,-52 l0,-16 l14,7 l-14,7" fill="#ffb300" stroke="#e65100" stroke-width="1.5"/></g>';
    }
    var s = '<svg class="look" viewBox="0 0 300 220" role="img" aria-label="Object and image compared"><rect width="300" height="220" rx="12" fill="#f4f8fb"/>' +
      toy(58, 0.9, 1, 1, COL.object) + '<text x="58" y="208" text-anchor="middle" font-size="16" font-weight="700" fill="' + COL.object + '">Object</text>';
    if (inf) { s += '<text x="195" y="94" text-anchor="middle" font-size="17" font-weight="700" fill="' + COL.image + '">No image nearby</text>'; }
    else { s += toy(195, 0.9 * sc, fl[0], fl[1], COL.image); }
    s += '<text x="195" y="208" text-anchor="middle" font-size="16" font-weight="700" fill="' + COL.image + '">Image' + (inf ? '' : ' ×' + num(am, 2) + (am > 2.5 ? ' (drawn smaller)' : '')) + '</text></svg>';
    return s;
  }

  /** The image in three or four plain words, for the large reading under the picture. */
  function shortNature(d, m) {
    if (d.atInfinity) { return 'none nearby'; }
    if (Math.abs(m) > 7) { return 'a big blur'; } // so large that the eye sees only one colour
    return (d.erect ? 'upright' : 'upside down') + ' · ' + (d.size === 'enlarged' ? 'bigger' : (d.size === 'diminished' ? 'smaller' : 'same size'));
  }
  function zoneWordsMirror(z) {
    return { beyondC: 'beyond C', atC: 'at C', betweenCF: 'between C and F', atF: 'at F', betweenFP: 'between F and P (very close)', convex: 'in front of the mirror' }[z];
  }
  function zoneWordsLens(z) {
    return { beyond2F: 'beyond 2F₁', at2F: 'at 2F₁', betweenF2F: 'between F₁ and 2F₁', atF: 'at F₁', betweenFO: 'between F₁ and O (very close)', concave: 'in front of the lens' }[z];
  }
  function plainWords(st) { return st.simple && !st.rays && !st.points; }
  function natureSentence(d, st) {
    if (d.atInfinity) { return 'no image nearby'; }
    return (plainWords(st) ? '' : (d.real ? 'real' : 'virtual') + ', ') + (d.erect ? 'erect (upright)' : 'inverted (upside down)') + ', ' + (d.size === 'same' ? 'same size' : (d.size === 'enlarged' ? 'enlarged (bigger)' : 'diminished (smaller)'));
  }

  define('curved', {
    crop: function (st) { // small screens: from the farthest thing of interest to just behind the glass
      var q = this.calc(st), gx = st.px, xs = [gx - st.d * SC, gx - 2.2 * st.f * SC, gx + 40];
      if (!q.res.atInfinity && Math.abs(q.res.v) * SC < 330) { xs.push(gx + q.res.v * SC); }
      var a = clamp(Math.min.apply(null, xs) - 50, 0, 440), b = clamp(Math.max.apply(null, xs) + 50, a + 520, 1000);
      return { x: a, y: 85, w: b - a, h: 390 };
    },
    eye: function (st, sim) { return { kind: 'mirror', f: st.type === 'concave' ? st.f : -st.f, d: st.d, frame: sim.opts.frame }; },
    big: function (st) { var q = this.calc(st); return [['Object', num(st.d, 1) + ' cm away', 'obj'], ['Image', shortNature(q.d, st.simple ? q.res.m : 0), 'img']]; },
    sweep: function (st) { return { key: 'd', from: Math.floor((st.px - 40) / SC) - 10, to: 4, secs: 12 }; },
    title: 'Images in a curved mirror',
    hint: 'Drag the green object towards the mirror and away from it. Watch the purple image.',
    w: 1000, h: 540,
    defaults: function (o) {
      var full = !o.simple;
      return { type: 'concave', d: 40, f: 15, h: 8, px: 720, rays: full, points: full, formula: false, r1: true, r2: false, r3: true, r4: false, hideImage: !!o.hideImage, simple: !!o.simple };
    },
    signedF: function (st) { return st.type === 'concave' ? -st.f : st.f; },
    calc: function (st) {
      var f = this.signedF(st), u = -st.d, res = O.mirrorImage(u, f);
      return { f: f, u: u, res: res, d: O.describe('mirror', res), zone: O.mirrorZone(u, f, 0.05) };
    },
    normalize: function (st) {
      st.px = clamp(st.px, 600, 800);
      st.f = clamp(st.f, 10, 25); st.h = clamp(st.h, 4, Math.min(12, Math.floor(1.1 * st.f) / 2)); // a tall object needs a gently curved mirror
      st.d = clamp(st.d, 3, Math.floor((st.px - 40) / SC));
      st.d = Math.round(st.d * 2) / 2;
    },
    selected: function (st) { return [1, 2, 3, 4].filter(function (k) { return st['r' + k]; }); },
    aperture: function (st) { return Math.min(1.24 * st.f, 30); }, // half-height of the drawn mirror, in cm
    diagram: function (st) { return O.mirrorDiagram(-st.d, st.h, this.signedF(st), this.aperture(st), this.selected(st)); },
    steps: function (st) {
      if (!st.rays) { return ['Turn on the rays to build the ray diagram step by step.']; }
      var cv = st.type === 'concave';
      var q = this.diagram(st), far = {};
      q.rays.forEach(function (r) { far[r.id] = r.ahead; });
      function via(id, pt) { return !cv ? 'is aimed at ' + pt + ', behind the mirror.' : (far[id] ? 'passes through ' + pt + '.' : 'travels as if it had come from ' + pt + '.'); }
      var rules = {
        1: 'Ray 1 (red) leaves the top of the object parallel to the principal axis. ' + (cv ? 'After reflection it passes through F.' : 'After reflection it seems to come from F, behind the mirror.'),
        2: 'Ray 2 (blue) ' + via(2, 'F') + ' After reflection it travels parallel to the principal axis.',
        3: 'Ray 3 (brown) ' + via(3, 'C') + ' It meets the mirror along the normal, so it comes straight back (∠i = ∠r = 0°).',
        4: 'Ray 4 (green) strikes the pole P. It is reflected at an equal angle on the other side of the principal axis (∠i = ∠r).'
      };
      var list = ['The green arrow is the object. It stands on the principal axis in front of the ' + st.type + ' mirror.'];
      q.rays.forEach(function (r) { list.push((r.substitute ? 'Ray ' + q.replaced[0] + ' would miss this mirror here, so we use another ray. ' : '') + rules[r.id]); });
      list.push(!q.image ? 'The reflected rays are parallel. They never meet, so no image forms nearby.' : 'The image is where the reflected rays meet. If they spread out, trace them back (dashed lines): the image is where they seem to meet.');
      return list;
    },
    draw: function (c) {
      var st = c.state, g = c.g, q = this.calc(st), P = st.px, AY = 280;
      function X(cm) { return P + cm * SC; }
      function Y(cm) { return AY - cm * SC; }
      function PT(p) { return { x: X(p.x), y: Y(p.y) }; }
      var k, R = 2 * st.f, A = this.aperture(st);
      // principal axis and scale
      seg(g, { x: view.x0 + 12, y: AY }, { x: view.x1 - 12, y: AY }, { color: COL.axis, width: 2 });
      for (k = -120; k <= 40; k += 10) {
        var tx = X(k); if (tx < 24 || tx > 976) { continue; }
        seg(g, { x: tx, y: AY - 5 }, { x: tx, y: AY + 5 }, { color: COL.axis, width: 1.5 });
        if (c.L && k !== 0 && k % 20 === 0 && tx > view.x0 + 12 && tx < view.x1 - 12) { text(g, tx, Math.min(532, view.y1 - 8), Math.abs(k) + ' cm', { minor: true, size: 14, color: '#6b7c89', weight: 500 }); }
      }
      seg(g, { x: P, y: 24 }, { x: P, y: 512 }, { color: '#cfd8dc', width: 1.5, dash: '4 6' });
      // the mirror: an arc of a circle whose centre is C
      var pts = [], yy;
      for (yy = -A; yy <= A + 1e-9; yy += A / 24) {
        var sx = st.type === 'concave' ? -R + Math.sqrt(R * R - yy * yy) : R - Math.sqrt(R * R - yy * yy);
        pts.push({ x: X(sx), y: Y(yy) });
      }
      pts.forEach(function (p, idx) { if (idx % 2 === 0) { seg(g, p, { x: p.x + 12, y: p.y + 9 }, { color: COL.hatch, width: 2 }); } });
      S('polyline', { points: pts.map(function (p) { return fmt(p.x, 1) + ',' + fmt(p.y, 1); }).join(' '), fill: 'none', stroke: COL.mirror, 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
      // P, F, C
      if (st.points) {
        [['P', 0], ['F', q.f], ['C', 2 * q.f]].forEach(function (pp) {
          var px = X(pp[1]); if (px < 16 || px > 984) { return; }
          dot(g, { x: px, y: AY }, 6, pp[0] === 'P' ? COL.mirror : '#d81b60');
          if (c.L) { text(g, px + (pp[0] === 'P' ? (st.type === 'concave' ? 16 : -16) : 0), AY + 30, pp[0], { size: 22, color: pp[0] === 'P' ? COL.mirror : '#ad1457' }); }
        });
        if (c.L) { text(g, 36, AY - 10, 'Principal axis', { minor: true, size: 15, color: COL.axis, anchor: 'start', weight: 500 }); }
      }
      // object
      var T = PT({ x: q.u, y: st.h }), B = PT({ x: q.u, y: 0 });
      arrowShape(g, B, T, COL.object, false, 7);
      if (c.L) { text(g, T.x, T.y - 54, 'Object', { size: 18, color: COL.object }); }
      // rays
      var dia = st.rays ? this.diagram(st) : { rays: [] }, imgStep = 2 + dia.rays.length;
      var showImg = !st.hideImage && (st.rays ? c.upTo(imgStep) : true);
      var I = q.res.atInfinity ? null : { x: q.res.v, y: q.res.m * st.h };
      var virtual = I && q.res.v > 0;
      if (st.rays && !st.hideImage) {
        dia.rays.forEach(function (r, idx) {
          if (!c.upTo(2 + idx)) { return; }
          var col = RAYCOL[r.id], hit = PT(r.hit), pt = r.id === 2 ? q.f : (r.id === 3 ? 2 * q.f : null);
          if (pt != null && !r.ahead) { seg(g, PT({ x: pt, y: 0 }), T, { color: col, width: 2, dash: '3 7', opacity: 0.8 }); }
          ray(g, T, hit, { color: col });
          if (pt != null && st.type === 'convex') { seg(g, hit, PT({ x: pt, y: 0 }), { color: col, width: 2, dash: '3 7', opacity: 0.8 }); }
          var dpx = O.unit({ x: r.dir.x, y: -r.dir.y });
          ray(g, hit, toEdge(hit, dpx, c.W, c.H), { color: col, at: 0.3 });
          if (virtual && c.upTo(imgStep)) {
            var ip = PT(I);
            var end = (ip.x <= c.W && ip.y >= 0 && ip.y <= c.H) ? ip : toEdge(hit, O.mul(dpx, -1), c.W, c.H);
            ray(g, hit, end, { color: col, virtual: true });
          }
          rayBadge(g, T, hit, r.id, col);
        });
      }
      // image
      if (showImg && I) {
        var It = PT(I), Ib = PT({ x: I.x, y: 0 });
        if (Ib.x >= 8 && Ib.x <= 992) {
          var clipTip = { x: It.x, y: clamp(It.y, 8, c.H - 8) };
          arrowShape(g, Ib, clipTip, COL.image, virtual, 7);
          if (c.L) { if (I.y < 0) { text(g, Ib.x, clamp(Math.max(clipTip.y + 44, AY + 60), 0, c.H - 26), imgName(st, true), { size: 18, color: COL.image }); }
            else if (st.type === 'convex') { text(g, It.x + 10, clipTip.y - 10, imgName(st, false), { size: 18, color: COL.image, anchor: 'start' }); }
            else { text(g, Math.min(Ib.x, c.W - 80), AY + 34 + 30 * c.k, imgName(st, !virtual), { size: 18, color: COL.image }); } }
        } else if (c.L) {
          var left = Ib.x < 8;
          text(g, left ? 24 : 976, 60, left ? '◀ image is far away, off the picture' : 'image is far behind the mirror, off the picture ▶', { size: 17, color: COL.image, anchor: left ? 'start' : 'end' });
        }
      }
      if (showImg && !I && c.L) { text(g, 30, 60, '◀ reflected rays are parallel: they never meet (image at infinity)', { size: 17, color: COL.image, anchor: 'start' }); }
      if (c.L) { text(g, P + (st.type === 'concave' ? 44 : 56), 44, st.type === 'concave' ? 'Concave mirror' : 'Convex mirror', { size: 18, anchor: 'start' }); }
      seg(g, T, { x: T.x, y: T.y - 30 }, { color: COL.object, width: 1.5, dash: '3 4' });
      c.grab('mir', P - 40, 60, 70, 420);
      c.grab('obj', T.x - 20, T.y - 34, 40, B.y - T.y + 40);
      c.handle({ x: T.x, y: T.y - 30 }, 'obj', COL.object, 'Drag the object left or right');
      c.handle({ x: P, y: Math.min(506, view.y1 - 34) }, 'mir', '#7e57c2', 'Drag the mirror left or right');
    },
    drag: {
      obj: function (pt, st) {
        var d = (st.px - pt.x) / SC;
        d = Math.round(d * 2) / 2;
        if (st.type === 'concave') { if (Math.abs(d - st.f) < 0.8) { d = st.f; } if (Math.abs(d - 2 * st.f) < 0.8) { d = 2 * st.f; } }
        st.d = d;
      },
      mir: function (pt, st, api, d) {
        var objX = d.s0.px - d.s0.d * SC;
        st.px = clamp(d.s0.px + pt.x - d.start.x, 600, 800);
        st.d = (st.px - objX) / SC;
      }
    },
    controls: function () {
      function en(st) { return st.rays; }
      return [
        { type: 'choice', key: 'type', label: 'Mirror', options: [['concave', 'Concave (curves in)'], ['convex', 'Convex (bulges out)']] },
        { type: 'range', key: 'd', label: 'Distance of the object from the mirror', min: 3, max: 110, step: 0.5, unit: ' cm', dynMax: function (st) { return Math.floor((st.px - 40) / SC); } },
        { type: 'range', key: 'h', label: 'Height of the object', min: 4, max: 12, step: 0.5, unit: ' cm', dynMax: function (st) { return Math.min(12, Math.floor(1.1 * st.f) / 2); } },
        { type: 'range', key: 'f', label: 'How strongly the mirror is curved', min: 10, max: 25, step: 1, show: function (st) { return plainWords(st) ? '' : 'f = ' + st.f + ' cm, R = ' + (2 * st.f) + ' cm'; } },
        { type: 'presets', label: 'Jump to', visible: function (st) { return st.type === 'concave' && st.points; }, items: [
          ['Beyond C', function (st) { st.d = 2 * st.f + 15; }], ['At C', function (st) { st.d = 2 * st.f; }], ['Between C and F', function (st) { st.d = 1.5 * st.f; }],
          ['At F', function (st) { st.d = st.f; }], ['Between F and P', function (st) { st.d = Math.round(st.f * 0.5); }]] },
        { type: 'presets', label: 'Jump to', visible: function (st) { return !(st.type === 'concave' && st.points); }, items: [['Very close', function (st) { st.d = 6; }], ['A little away', function (st) { st.d = 25; }], ['Far away', function (st) { st.d = 70; }]] },
        { type: 'check', key: 'points', label: 'Show P, F and C (enrichment)' },
        { type: 'check', key: 'rays', label: 'Show rays (enrichment)' },
        { type: 'check', key: 'r1', label: 'Ray 1: parallel to the axis', visible: en },
        { type: 'check', key: 'r2', label: 'Ray 2: through F', visible: en },
        { type: 'check', key: 'r3', label: 'Ray 3: through C', visible: en },
        { type: 'check', key: 'r4', label: 'Ray 4: to the pole P', visible: en },
        { type: 'check', key: 'formula', label: 'Show the mirror formula (enrichment)' }
      ];
    },
    readout: function (st) {
      var q = this.calc(st), d = q.d, h = '<div class="readout-grid"><div class="readout-main">';
      var where;
      if (d.atInfinity) { where = 'at infinity (the reflected rays are parallel)'; }
      else if (d.real) {
        var dv = -q.res.v, zone = '';
        if (st.points) { zone = Math.abs(dv - st.f) < 0.06 ? ', at F' : (Math.abs(dv - 2 * st.f) < 0.06 ? ', at C' : (dv > 2 * st.f ? ', beyond C' : ', between F and C')); }
        where = num(dv, 1) + ' cm in front of the mirror' + zone;
      } else { where = num(q.res.v, 1) + ' cm behind the mirror' + (st.points && st.type === 'convex' ? ', between P and F' : ''); }
      h += chip('Object', num(st.d, 1) + ' cm from the mirror' + (st.points ? ' (' + zoneWordsMirror(q.zone) + ')' : ''), 'chip-obj');
      h += chip('Image position', where, 'chip-img');
      if (!d.atInfinity) { h += chip('Image size', '×' + num(Math.abs(q.res.m), 2) + ' → ' + num(Math.abs(q.res.m * st.h), 1) + ' cm tall', 'chip-img'); }
      h += chip('Nature of the image', natureSentence(d, st), d.atInfinity || plainWords(st) ? '' : (d.real ? 'chip-real' : 'chip-virtual'));
      if (d.atInfinity) { h += '<p class="verdict mid">The object is at F. The reflected rays are parallel, so they never meet. No image can be caught on a screen nearby. (A torch uses this: bulb at F → parallel beam.)</p>'; }
      else if (st.type === 'convex') { h += '<p class="verdict good">A convex mirror always gives an erect and diminished image, wherever the object is.</p>'; }
      else if (plainWords(st)) { h += '<p class="verdict good">' + (d.erect ? 'The object is very close. The image is erect and enlarged.' : 'The image is upside down.') + '</p>'; }
      else if (d.real) { h += '<p class="verdict good">The reflected rays really meet, so this image is real. It can be caught on a screen. It is upside down.</p>'; }
      else { h += '<p class="verdict good">The object is very close. The reflected rays spread out and only seem to come from behind the mirror, so the image is virtual. It is erect and enlarged.</p>'; }
      if (st.formula) {
        h += '<div class="formula"><span class="badge badge-enrich">Enrichment</span> New Cartesian sign convention: distances to the left of the pole are negative.<br>' +
          'u = ' + num(q.u, 1) + ' cm, f = ' + num(q.f, 1) + ' cm. &nbsp; 1/v + 1/u = 1/f &nbsp;→&nbsp; v = uf/(u − f) = ' + (d.atInfinity ? '∞' : '<b>' + num(q.res.v, 1) + ' cm</b>') +
          '. &nbsp; m = −v/u = ' + (d.atInfinity ? '∞' : '<b>' + num(q.res.m, 2) + '</b>') + '.</div>';
      }
      h += '</div><div class="readout-side">' + lookPicture(q.res.m, 'mirror') + '</div></div>';
      return h;
    }
  });

  /* ================================================================== 11. Lenses: image formation */

  define('lens', {
    crop: function (st) { // small screens: from the farthest thing of interest to just behind the glass
      var q = this.calc(st), gx = st.lx, xs = [gx - st.d * SC, gx - 2.2 * st.f * SC, gx + 160];
      if (!q.res.atInfinity && Math.abs(q.res.v) * SC < 330) { xs.push(gx + q.res.v * SC); }
      var a = clamp(Math.min.apply(null, xs) - 50, 0, 440), b = clamp(Math.max.apply(null, xs) + 50, a + 520, 1000);
      return { x: a, y: 85, w: b - a, h: 390 };
    },
    eye: function (st) { return { kind: 'lens', f: st.type === 'convex' ? st.f : -st.f, d: st.d }; },
    big: function (st) { var q = this.calc(st); return [['Object', num(st.d, 1) + ' cm away', 'obj'], ['Image', shortNature(q.d, st.simple ? q.res.m : 0), 'img']]; },
    sweep: function (st) { return { key: 'd', from: Math.floor((st.lx - 40) / SC) - 6, to: 4, secs: 12 }; },
    title: 'Images through a lens',
    hint: 'Drag the green object. The eye on the right looks through the lens.',
    w: 1000, h: 540,
    defaults: function (o) {
      var full = !o.simple;
      return { type: 'convex', d: 35, f: 15, h: 8, lx: 500, rays: full, points: full, formula: false, r1: true, r2: true, r3: false, hideImage: !!o.hideImage, simple: !!o.simple };
    },
    signedF: function (st) { return st.type === 'convex' ? st.f : -st.f; },
    calc: function (st) {
      var f = this.signedF(st), u = -st.d, res = O.lensImage(u, f);
      return { f: f, u: u, res: res, d: O.describe('lens', res), zone: O.lensZone(u, f, 0.05) };
    },
    normalize: function (st) {
      st.lx = clamp(st.lx, 400, 600);
      st.f = clamp(st.f, 10, 20); st.h = clamp(st.h, 4, 12);
      st.d = clamp(st.d, 3, Math.floor((st.lx - 40) / SC));
      st.d = Math.round(st.d * 2) / 2;
    },
    selected: function (st) { return [1, 2, 3].filter(function (k) { return st['r' + k]; }); },
    steps: function (st) {
      if (!st.rays) { return ['Turn on the rays to build the ray diagram step by step.']; }
      var cv = st.type === 'convex';
      var rules = {
        1: 'Ray 1 (red) leaves the top of the object parallel to the principal axis. ' + (cv ? 'After the lens it passes through F₂.' : 'After the lens it bends outwards, as if it came from F₁.'),
        2: 'Ray 2 (blue) passes through the optical centre O. It goes straight on without bending.',
        3: Math.abs(st.f - (cv ? st.d : -st.d)) < st.h * st.f / 31 ? 'Ray 3 (brown) would miss this lens here, so it is not drawn.' : 'Ray 3 (brown) ' + (cv ? (st.d > st.f ? 'passes through F₁.' : 'travels as if it had come from F₁.') : 'is aimed at F₂.') + ' After the lens it travels parallel to the principal axis.'
      };
      var list = ['The green arrow is the object. Light from it passes through the ' + st.type + ' lens.'];
      this.selected(st).forEach(function (k) { list.push(rules[k]); });
      list.push('The image is where the rays meet after the lens. If they spread out, trace them back (dashed lines): the image is where they seem to meet.');
      return list;
    },
    draw: function (c) {
      var st = c.state, g = c.g, q = this.calc(st), Lx = st.lx, AY = 280;
      function X(cm) { return Lx + cm * SC; }
      function Y(cm) { return AY - cm * SC; }
      function PT(p) { return { x: X(p.x), y: Y(p.y) }; }
      var k;
      seg(g, { x: view.x0 + 12, y: AY }, { x: view.x1 - 12, y: AY }, { color: COL.axis, width: 2 });
      for (k = -90; k <= 90; k += 10) {
        var tx = X(k); if (tx < 24 || tx > 976) { continue; }
        seg(g, { x: tx, y: AY - 5 }, { x: tx, y: AY + 5 }, { color: COL.axis, width: 1.5 });
        if (c.L && k !== 0 && k % 20 === 0 && tx > view.x0 + 12 && tx < view.x1 - 12) { text(g, tx, Math.min(532, view.y1 - 8), Math.abs(k) + ' cm', { minor: true, size: 14, color: '#6b7c89', weight: 500 }); }
      }
      // lens shape (drawn thin: the rays turn at the dashed line through O)
      var Ah = 190, d;
      if (st.type === 'convex') {
        d = 'M' + Lx + ',' + (AY - Ah) + ' Q' + (Lx + 44) + ',' + AY + ' ' + Lx + ',' + (AY + Ah) + ' Q' + (Lx - 44) + ',' + AY + ' ' + Lx + ',' + (AY - Ah) + ' Z';
      } else {
        d = 'M' + (Lx - 24) + ',' + (AY - Ah) + ' L' + (Lx + 24) + ',' + (AY - Ah) + ' Q' + (Lx + 2) + ',' + AY + ' ' + (Lx + 24) + ',' + (AY + Ah) + ' L' + (Lx - 24) + ',' + (AY + Ah) + ' Q' + (Lx - 2) + ',' + AY + ' ' + (Lx - 24) + ',' + (AY - Ah) + ' Z';
      }
      S('path', { d: d, fill: COL.glass, 'fill-opacity': 0.75, stroke: COL.glassEdge, 'stroke-width': 3 }, g);
      seg(g, { x: Lx, y: 24 }, { x: Lx, y: 512 }, { color: '#90caf9', width: 1.5, dash: '4 6' });
      if (st.points) {
        [['O', 0], ['F₁', -st.f], ['F₂', st.f], ['2F₁', -2 * st.f], ['2F₂', 2 * st.f]].forEach(function (pp) {
          var px = X(pp[1]); if (px < 16 || px > 984) { return; }
          dot(g, { x: px, y: AY }, pp[0] === 'O' ? 5 : 6, pp[0] === 'O' ? COL.glassEdge : '#d81b60');
          if (c.L) { text(g, px + (pp[0] === 'O' ? 16 : 0), AY + 30, pp[0], { size: 21, color: pp[0] === 'O' ? COL.glassEdge : '#ad1457' }); }
        });
        if (c.L) { text(g, 36, AY - 10, 'Principal axis', { minor: true, size: 15, color: COL.axis, anchor: 'start', weight: 500 }); }
      }
      var T = PT({ x: q.u, y: st.h }), B = PT({ x: q.u, y: 0 });
      arrowShape(g, B, T, COL.object, false, 7);
      if (c.L) { text(g, T.x, T.y - 54, 'Object', { size: 18, color: COL.object }); }
      var sel = st.rays ? this.selected(st) : [], imgStep = 2 + sel.length;
      var showImg = !st.hideImage && (st.rays ? c.upTo(imgStep) : true);
      var I = q.res.atInfinity ? null : { x: q.res.v, y: q.res.m * st.h };
      var virtual = I && q.res.v < 0;
      if (st.rays && !st.hideImage) {
        var rays = O.lensRays(q.u, st.h, q.f);
        sel.forEach(function (id, idx) {
          var r = rays[id - 1];
          if (!r.valid || Math.abs(r.hit.y) > 31 || !c.upTo(2 + idx)) { return; }
          var col = RAYCOL[id], hit = PT(r.hit);
          if (r.through && !r.aim && r.through.x < q.u - 1e-9) { seg(g, PT(r.through), T, { color: col, width: 2, dash: '3 7', opacity: 0.8 }); }
          ray(g, T, hit, { color: col });
          if (r.aim) { seg(g, hit, PT(r.aim), { color: col, width: 2, dash: '3 7', opacity: 0.8 }); }
          if (r.from) { ray(g, hit, PT(r.from), { color: col, virtual: true }); }
          var dpx = O.unit({ x: r.dir.x, y: -r.dir.y });
          ray(g, hit, toEdge(hit, dpx, c.W, c.H), { color: col, at: 0.3 });
          if (virtual && c.upTo(imgStep)) {
            var ip = PT(I);
            var end = (ip.x >= 0 && ip.y >= 0 && ip.y <= c.H) ? ip : toEdge(hit, O.mul(dpx, -1), c.W, c.H);
            ray(g, hit, end, { color: col, virtual: true });
          }
          rayBadge(g, T, hit, id, col);
        });
      }
      if (showImg && I) {
        var It = PT(I), Ib = PT({ x: I.x, y: 0 });
        if (Ib.x >= 8 && Ib.x <= 992) {
          var tipY = clamp(It.y, 8, c.H - 8);
          arrowShape(g, Ib, { x: It.x, y: tipY }, COL.image, virtual, 7);
          if (c.L) { if (I.y < 0) { text(g, Math.max(Ib.x + 8, 130), clamp(Math.max(tipY + 26 * c.k, AY + 34 + 30 * c.k), 0, c.H - 26), imgName(st, true), { size: 18, color: COL.image, anchor: 'end' }); }
            else { text(g, Math.max(Ib.x + 24, 160), AY + 34 + 30 * c.k, imgName(st, false), { size: 18, color: COL.image, anchor: 'end' }); } }
        } else if (c.L) {
          var left = Ib.x < 8;
          text(g, left ? 24 : 976, 60, left ? '◀ image is far away on this side, off the picture' : 'image is far away, off the picture ▶', { size: 17, color: COL.image, anchor: left ? 'start' : 'end' });
        }
      }
      if (showImg && !I && c.L) { text(g, 976, 60, 'rays are parallel after the lens: they never meet (image at infinity) ▶', { size: 17, color: COL.image, anchor: 'end' }); }
      eyeIcon(g, { x: 950, y: AY - 120 }, false);
      if (c.L) { text(g, Lx, 20, st.type === 'convex' ? 'Convex lens' : 'Concave lens', { size: 18 }); }
      seg(g, T, { x: T.x, y: T.y - 30 }, { color: COL.object, width: 1.5, dash: '3 4' });
      c.grab('lens', Lx - 30, 80, 60, 400);
      c.grab('obj', T.x - 20, T.y - 34, 40, B.y - T.y + 40);
      c.handle({ x: T.x, y: T.y - 30 }, 'obj', COL.object, 'Drag the object left or right');
      c.handle({ x: Lx, y: Math.min(506, view.y1 - 34) }, 'lens', '#7e57c2', 'Drag the lens left or right');
    },
    drag: {
      obj: function (pt, st) {
        var d = Math.round((st.lx - pt.x) / SC * 2) / 2;
        if (st.type === 'convex') { if (Math.abs(d - st.f) < 0.8) { d = st.f; } if (Math.abs(d - 2 * st.f) < 0.8) { d = 2 * st.f; } }
        st.d = d;
      },
      lens: function (pt, st, api, d) {
        var objX = d.s0.lx - d.s0.d * SC;
        st.lx = clamp(d.s0.lx + pt.x - d.start.x, 400, 600);
        st.d = (st.lx - objX) / SC;
      }
    },
    controls: function () {
      function en(st) { return st.rays; }
      return [
        { type: 'choice', key: 'type', label: 'Lens', options: [['convex', 'Convex (thick in the middle)'], ['concave', 'Concave (thin in the middle)']] },
        { type: 'range', key: 'd', label: 'Distance of the object from the lens', min: 3, max: 90, step: 0.5, unit: ' cm', dynMax: function (st) { return Math.floor((st.lx - 40) / SC); } },
        { type: 'range', key: 'h', label: 'Height of the object', min: 4, max: 12, step: 0.5, unit: ' cm' },
        { type: 'range', key: 'f', label: 'How strongly the lens is curved', min: 10, max: 20, step: 1, show: function (st) { return plainWords(st) ? '' : 'f = ' + st.f + ' cm'; } },
        { type: 'presets', label: 'Jump to', visible: function (st) { return st.type === 'convex' && st.points; }, items: [
          ['Beyond 2F₁', function (st) { st.d = 2 * st.f + 15; }], ['At 2F₁', function (st) { st.d = 2 * st.f; }], ['Between F₁ and 2F₁', function (st) { st.d = 1.5 * st.f; }],
          ['At F₁', function (st) { st.d = st.f; }], ['Between F₁ and O', function (st) { st.d = Math.round(st.f * 0.5); }]] },
        { type: 'presets', label: 'Jump to', visible: function (st) { return !(st.type === 'convex' && st.points); }, items: [['Very close', function (st) { st.d = 6; }], ['A little away', function (st) { st.d = 25; }], ['Far away', function (st) { st.d = 60; }]] },
        { type: 'check', key: 'points', label: 'Show O, F₁, F₂ (enrichment)' },
        { type: 'check', key: 'rays', label: 'Show rays (enrichment)' },
        { type: 'check', key: 'r1', label: 'Ray 1: parallel to the axis', visible: en },
        { type: 'check', key: 'r2', label: 'Ray 2: through the optical centre O', visible: en },
        { type: 'check', key: 'r3', label: 'Ray 3: through F₁', visible: en },
        { type: 'check', key: 'formula', label: 'Show the lens formula (enrichment)' }
      ];
    },
    readout: function (st) {
      var q = this.calc(st), d = q.d, h = '<div class="readout-grid"><div class="readout-main">', where;
      if (d.atInfinity) { where = 'at infinity (the rays are parallel after the lens)'; }
      else if (d.real) {
        var zone = '';
        if (st.points) { zone = Math.abs(q.res.v - 2 * st.f) < 0.06 ? ', at 2F₂' : (q.res.v > 2 * st.f ? ', beyond 2F₂' : ', between F₂ and 2F₂'); }
        where = num(q.res.v, 1) + ' cm from the lens, on the other side' + zone;
      } else { where = num(-q.res.v, 1) + ' cm from the lens, on the same side as the object'; }
      h += chip('Object', num(st.d, 1) + ' cm from the lens' + (st.points ? ' (' + zoneWordsLens(q.zone) + ')' : ''), 'chip-obj');
      h += chip('Image position', where, 'chip-img');
      if (!d.atInfinity) { h += chip('Image size', '×' + num(Math.abs(q.res.m), 2) + ' → ' + num(Math.abs(q.res.m * st.h), 1) + ' cm tall', 'chip-img'); }
      h += chip('Nature of the image', natureSentence(d, st), d.atInfinity || plainWords(st) ? '' : (d.real ? 'chip-real' : 'chip-virtual'));
      if (d.atInfinity) { h += '<p class="verdict mid">The object is at F₁. After the lens the rays are parallel, so they never meet. No image can be caught on a screen nearby.</p>'; }
      else if (st.type === 'concave') { h += '<p class="verdict good">A concave lens always gives an erect and diminished image, wherever the object is.</p>'; }
      else if (plainWords(st)) { h += '<p class="verdict good">' + (d.erect ? 'The object is very close. The image is erect and enlarged. This is how a magnifying glass works.' : 'The image is upside down.') + '</p>'; }
      else if (d.real) { h += '<p class="verdict good">The rays really meet on the other side of the lens, so this image is real. It can be caught on a screen. It is upside down.</p>'; }
      else { h += '<p class="verdict good">The object is very close. The rays spread out after the lens and only seem to come from a point behind the object, so the image is virtual, erect and enlarged. This is how a magnifying glass works.</p>'; }
      if (st.formula) {
        h += '<div class="formula"><span class="badge badge-enrich">Enrichment</span> New Cartesian sign convention: distances to the left of the lens are negative.<br>' +
          'u = ' + num(q.u, 1) + ' cm, f = ' + num(q.f, 1) + ' cm. &nbsp; 1/v − 1/u = 1/f &nbsp;→&nbsp; v = uf/(u + f) = ' + (d.atInfinity ? '∞' : '<b>' + num(q.res.v, 1) + ' cm</b>') +
          '. &nbsp; m = v/u = ' + (d.atInfinity ? '∞' : '<b>' + num(q.res.m, 2) + '</b>') + '.</div>';
      }
      h += '</div><div class="readout-side">' + lookPicture(q.res.m, 'lens') + '</div></div>';
      return h;
    }
  });

  root.Sims = { create: create, define: define, registry: registry, startClock: startClock, COL: COL,
    _h: { S: S, H: H, seg: seg, ray: ray, text: text, dot: dot, hatch: hatch, arrowShape: arrowShape, eyeIcon: eyeIcon, candle: candle, toEdge: toEdge,
      clamp: clamp, fmt: fmt, num: num, chip: chip, angleArc: angleArc, pointInPoly: pointInPoly, uid: uid, arrowAt: arrowAt, roundTo: roundTo, SC: SC, view: view, rayBadge: rayBadge, imgName: imgName, still: Sims_still, shortNature: shortNature } };
}(typeof window !== 'undefined' ? window : this));

/* ====================================================================== part 2: more simulations and small widgets */
(function (root) {
  'use strict';

  var O = root.Optics, Sims = root.Sims, h_ = Sims._h, COL = Sims.COL, define = Sims.define;
  var S = h_.S, H = h_.H, seg = h_.seg, ray = h_.ray, text = h_.text, dot = h_.dot, hatch = h_.hatch, eyeIcon = h_.eyeIcon,
    candle = h_.candle, toEdge = h_.toEdge, arrowShape = h_.arrowShape, view = h_.view, imgName = h_.imgName, clamp = h_.clamp, fmt = h_.fmt, num = h_.num, chip = h_.chip, angleArc = h_.angleArc, pointInPoly = h_.pointInPoly, SC = h_.SC;
  var DEG = Math.PI / 180;

  /* ================================================================== 9 and 10. Parallel beams: converge or diverge? (exact ray tracing) */

  define('beams', {
    canSweep: function (st) { return st.paper; },
    sweep: function (st) { var F = st.family === 'lens' ? 60 : st.R / 2; return { key: 'sx', from: Math.min(F + 30, 96), to: 6, secs: 9 }; },
    title: 'Parallel beams of light',
    w: 1000, h: 470,
    defaults: function (o) {
      var fam = o.family || 'mirror';
      return { family: fam, device: o.device || (fam === 'mirror' ? 'concave' : 'convex'), R: 50, n: 7, width: 14, source: o.source || 'parallel', bx: 25,
        paper: !!o.paper, sx: 45, allowBulb: !!o.allowBulb, slant: 0, points: !!o.points };
    },
    normalize: function (st) {
      st.R = clamp(st.R, st.family === 'lens' ? 35 : 30, 80);
      var curved = st.device !== 'plane' && st.device !== 'plate';
      // a narrow beam (compared with R) meets at one point; the outer part of a wide beam would not
      st.width = clamp(st.width, 4, curved ? Math.min(15, Math.floor(st.R * (st.family === 'lens' ? 0.2 : 0.25))) : 15);
      st.slant = st.family === 'mirror' && st.source === 'parallel' && !st.paper ? clamp(Math.round(st.slant), 0, 35) : 0;
      st.n = clamp(Math.round(st.n), 3, 11);
      st.bx = clamp(st.bx, 6, st.family === 'lens' ? 60 : 110);
      st.sx = clamp(st.sx, 5, st.family === 'lens' ? 96 : 120);
    },
    geom: function (st) {
      var AY = 235, mirror = st.family === 'mirror', out = { AY: AY, rays: [] }, Rpx = st.R * SC, k;
      var dev, focusX = null;
      if (mirror) {
        dev = { px: 790, py: AY, R: Rpx, A: 150, type: st.device };
        if (st.device === 'concave') { focusX = dev.px - Rpx / 2; } else if (st.device === 'convex') { focusX = dev.px + Rpx / 2; }
      } else {
        var A = 120, sag = Rpx - Math.sqrt(Rpx * Rpx - A * A);
        dev = { x: 400, y: AY, R: Rpx, A: A, n: 1.5, type: st.device, T: st.device === 'convex' ? 2 * sag + 8 : (st.device === 'concave' ? 12 : 18) };
        if (st.device !== 'plate') { focusX = dev.x + O.thickLensFocus(dev).backFocus; }
      }
      out.dev = dev; out.focusX = focusX; out.mirror = mirror;
      var w = st.width * SC, src = null;
      if (st.source === 'bulb') { src = { x: (mirror ? dev.px : dev.x) - st.bx * SC, y: AY }; }
      out.src = src;
      for (k = 0; k < st.n; k++) {
        var y = st.n === 1 ? 0 : -w + 2 * w * k / (st.n - 1);
        var start, dir;
        if (src) {
          var target = mirror ? { x: O.mirrorSurfaceX(dev, y), y: AY + y } : { x: dev.x, y: AY + y };
          start = src; dir = O.unit(O.sub(target, src));
        } else {
          dir = { x: Math.cos(st.slant * DEG), y: Math.sin(st.slant * DEG) };
          var land = { x: mirror ? O.mirrorSurfaceX(dev, y) : dev.x, y: AY + y }, back = Math.min((land.x - 30) / dir.x, dir.y > 0 ? (land.y - 12) / dir.y : Infinity);
          start = O.sub(land, O.mul(dir, back));
        }
        var r = { y: y, start: start, pts: [start], out: null };
        if (mirror) {
          var hm = O.hitMirror(start, dir, dev);
          if (hm) { r.pts.push(hm.point); r.out = { p: hm.point, dir: O.unit(hm.dir) }; r.i = O.angleToNormal(dir, hm.normal); r.r = O.angleToNormal(hm.dir, hm.normal); }
        } else {
          var tl = O.traceLens(start, dir, dev);
          if (tl) { r.pts.push(tl.points[0], tl.points[1]); r.out = { p: tl.points[1], dir: O.unit(tl.dir) }; }
        }
        if (!r.out) { r.missed = true; r.out = { p: start, dir: dir }; }
        if (Math.abs(r.out.dir.y) > 1e-6) { var t = (AY - r.out.p.y) / r.out.dir.y; r.cross = { x: r.out.p.x + t * r.out.dir.x, y: AY, forward: t > 0 }; }
        r.ang = Math.atan2(r.out.dir.y, Math.abs(r.out.dir.x)) / DEG;
        out.rays.push(r);
      }
      // paper screen
      out.paperX = mirror ? dev.px - st.sx * SC : dev.x + st.sx * SC;
      var ys = [];
      out.rays.forEach(function (r) {
        if (r.missed || Math.abs(r.out.dir.x) < 1e-9) { return; }
        var t = (out.paperX - r.out.p.x) / r.out.dir.x;
        if (t > 0) { ys.push(r.out.p.y + t * r.out.dir.y); }
      });
      var lo = Math.max(AY - 165, Math.min.apply(null, ys)), hi = Math.min(AY + 165, Math.max.apply(null, ys)); // the light between the outermost rays, as far as the paper reaches
      out.spot = ys.length >= 2 && lo <= hi ? { min: lo, max: hi, count: ys.length, full: hi - lo > 329 } : null;
      out.spotCm = out.spot ? (out.spot.max - out.spot.min) / SC : null;
      var angs = out.rays.filter(function (r) { return !r.missed; }).map(function (r) { return r.ang; });
      out.spread = angs.length ? Math.max.apply(null, angs) - Math.min.apply(null, angs) : 0;
      // do the outgoing rays come together (+1), spread out (−1) or stay parallel (0)?
      var e1 = out.rays[0].out, e2 = out.rays[out.rays.length - 1].out;
      out.trend = out.spread < 0.35 ? 0 : ((e2.dir.y - e1.dir.y) * (e2.p.y - e1.p.y) < 0 ? 1 : -1);
      return out;
    },
    draw: function (c) {
      var st = c.state, g = c.g, q = this.geom(st), AY = q.AY, dev = q.dev, k;
      seg(g, { x: view.x0 + 12, y: AY }, { x: view.x1 - 12, y: AY }, { color: COL.axis, width: 1.5, dash: '10 6' });
      if (q.mirror) {
        var pts = [], yy;
        for (yy = -dev.A; yy <= dev.A + 1e-9; yy += dev.A / 24) { pts.push({ x: O.mirrorSurfaceX(dev, yy), y: AY + yy }); }
        pts.forEach(function (p, idx) { if (idx % 2 === 0) { seg(g, p, { x: p.x + 12, y: p.y + 9 }, { color: COL.hatch, width: 2 }); } });
        S('polyline', { points: pts.map(function (p) { return fmt(p.x, 1) + ',' + fmt(p.y, 1); }).join(' '), fill: 'none', stroke: COL.mirror, 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
      } else {
        var path = [], y2;
        if (dev.type === 'plate') { S('rect', { x: dev.x - dev.T / 2, y: AY - dev.A, width: dev.T, height: 2 * dev.A, fill: COL.glass, 'fill-opacity': 0.8, stroke: COL.glassEdge, 'stroke-width': 3 }, g); }
        else {
          var c1x = dev.type === 'convex' ? dev.x - dev.T / 2 + dev.R : dev.x - dev.T / 2 - dev.R, c2x = dev.type === 'convex' ? dev.x + dev.T / 2 - dev.R : dev.x + dev.T / 2 + dev.R;
          for (y2 = -dev.A; y2 <= dev.A + 1e-9; y2 += dev.A / 20) { var s1 = Math.sqrt(dev.R * dev.R - y2 * y2); path.push(fmt(dev.type === 'convex' ? c1x - s1 : c1x + s1, 1) + ',' + fmt(AY + y2, 1)); }
          for (y2 = dev.A; y2 >= -dev.A - 1e-9; y2 -= dev.A / 20) { var s2 = Math.sqrt(dev.R * dev.R - y2 * y2); path.push(fmt(dev.type === 'convex' ? c2x + s2 : c2x - s2, 1) + ',' + fmt(AY + y2, 1)); }
          S('polygon', { points: path.join(' '), fill: COL.glass, 'fill-opacity': 0.8, stroke: COL.glassEdge, 'stroke-width': 3, 'stroke-linejoin': 'round' }, g);
        }
      }
      q.rays.forEach(function (r) {
        for (k = 0; k < r.pts.length - 1; k++) { ray(g, r.pts[k], r.pts[k + 1], { color: COL.r1, at: 0.45, arrow: k === 0, opacity: k === 0 ? null : 0.75 }); }
        var end = toEdge(r.out.p, r.out.dir, c.W, c.H);
        if (r.missed) { ray(g, r.start, end, { color: COL.r1, opacity: 0.4 }); return; }
        ray(g, r.out.p, end, { color: COL.r2, at: 0.4 });
        if (r.cross && st.slant === 0 && !r.cross.forward && Math.abs(r.y) > 1 && r.cross.x > 0 && r.cross.x < c.W) {
          ray(g, r.out.p, r.cross, { color: COL.r2, virtual: true });
        }
      });
      if (st.points && q.focusX != null && q.focusX > 10 && q.focusX < 990 && st.source === 'parallel' && st.slant === 0) {
        dot(g, { x: q.focusX, y: AY }, 6, '#d81b60');
        if (c.L) { text(g, q.focusX, AY + 30, 'F', { size: 22, color: '#ad1457' }); }
      }
      if (q.focusX != null && st.source === 'bulb' && q.mirror && st.device === 'concave') {
        dot(g, { x: q.focusX, y: AY }, 5, '#d81b60'); if (c.L) { text(g, q.focusX, AY + 44, 'F', { size: 20, color: '#ad1457' }); }
      }
      if (st.paper) {
        S('rect', { x: q.paperX - 4, y: AY - 165, width: 8, height: 330, fill: COL.paper, stroke: '#bcaaa4', 'stroke-width': 2, 'fill-opacity': 0.85 }, g);
        if (q.spot) { seg(g, { x: q.paperX, y: q.spot.min - 2 }, { x: q.paperX, y: q.spot.max + 2 }, { color: COL.gold, width: q.spotCm < 1 ? 11 : 7 }); }
        if (c.L) { text(g, q.paperX, AY - 176, 'Paper', { size: 18, color: '#6d4c41' }); }
        c.grab('paper', q.paperX - 20, AY - 165, 40, 330);
        c.handle({ x: q.paperX, y: AY + 190 }, 'paper', COL.gold, 'Drag the paper');
      }
      if (q.src) {
        S('circle', { cx: q.src.x, cy: q.src.y, r: 13, fill: '#ffeb3b', stroke: '#f57f17', 'stroke-width': 3 }, g);
        if (c.L) { text(g, q.src.x, q.src.y - 24, 'Bulb', { size: 18 }); }
        c.grab('bulb', q.src.x - 22, AY - 22, 44, 44);
        c.handle({ x: q.src.x, y: AY + 60 }, 'bulb', COL.gold, 'Drag the bulb');
      }
      if (c.L) {
        var names = { concave: 'Concave mirror', convex: q.mirror ? 'Convex mirror' : 'Convex lens', plane: 'Plane mirror', plate: 'Thin glass plate' };
        var nm = (!q.mirror && st.device === 'concave') ? 'Concave lens' : names[st.device];
        text(g, q.mirror ? dev.px - 6 : dev.x, 30, nm, { size: 19, anchor: q.mirror ? 'end' : 'middle' });
        if (!q.src) { text(g, 34, view.compact ? 30 + 26 * view.k : 30, 'Parallel beams →', { size: 18, color: COL.r1, anchor: 'start' }); }
      }
    },
    drag: {
      paper: function (pt, st) { st.sx = st.family === 'mirror' ? (790 - pt.x) / SC : (pt.x - 400) / SC; st.sx = Math.round(st.sx * 2) / 2; },
      bulb: function (pt, st) {
        var b = st.family === 'mirror' ? (790 - pt.x) / SC : (400 - pt.x) / SC;
        b = Math.round(b * 2) / 2;
        if (st.family === 'mirror' && st.device === 'concave' && Math.abs(b - st.R / 2) < 0.9) { b = st.R / 2; }
        st.bx = b;
      }
    },
    controls: function (api) {
      var mirror = (api.opts.family || 'mirror') === 'mirror';
      function curved(st) { return st.device !== 'plane' && st.device !== 'plate'; }
      return [
        { type: 'choice', key: 'device', label: mirror ? 'Mirror' : 'Glass piece', options: mirror ? [['plane', 'Plane mirror'], ['concave', 'Concave mirror'], ['convex', 'Convex mirror']] : [['plate', 'Thin glass plate'], ['convex', 'Convex lens'], ['concave', 'Concave lens']],
          onChange: function (st) { st.slant = st.device === 'plane' ? 25 : 0; } },
        { type: 'choice', key: 'source', label: 'Light', options: [['parallel', 'Parallel beams'], ['bulb', 'A small bulb']], visible: function (st) { return st.allowBulb; } },
        { type: 'range', key: 'bx', label: mirror ? 'Distance of the bulb from the mirror' : 'Distance of the bulb from the lens', min: 6, max: mirror ? 110 : 60, step: 0.5, unit: ' cm', visible: function (st) { return st.source === 'bulb'; } },
        { type: 'range', key: 'R', label: 'How strongly it is curved (radius R)', min: mirror ? 30 : 35, max: 80, step: 1, show: function (st) { return 'R = ' + st.R + ' cm'; }, visible: curved },
        { type: 'range', key: 'n', label: 'Number of beams', min: 3, max: 11, step: 2 },
        { type: 'range', key: 'slant', label: 'Slant of the beams', min: 0, max: 35, step: 1, unit: '°', visible: function (st) { return mirror && st.source === 'parallel' && !st.paper; } },
        { type: 'range', key: 'width', label: 'Width of the beam', min: 4, max: 15, step: 1, show: function (st) { return (2 * st.width) + ' cm'; } },
        { type: 'check', key: 'paper', label: 'Put a sheet of paper in the light' },
        { type: 'check', key: 'points', label: 'Show the focus F (enrichment)', visible: function (st) { return curved(st) && st.source === 'parallel'; } },
        { type: 'range', key: 'sx', label: mirror ? 'Distance of the paper from the mirror' : 'Distance of the paper from the lens', min: 5, max: mirror ? 120 : 96, step: 0.5, unit: ' cm', visible: function (st) { return st.paper; } }
      ];
    },
    readout: function (st) {
      var q = this.geom(st), h = '', mirror = q.mirror, verb = mirror ? 'reflection' : 'passing through';
      if (st.source === 'bulb') {
        h += chip('Bulb', num(st.bx, 1) + ' cm from the ' + (mirror ? 'mirror' : 'lens')) + chip('Spread of the beam', num(q.spread, 1) + '°');
        var fcm = mirror ? st.R / 2 : (q.focusX != null ? Math.abs(q.focusX - q.dev.x) / SC : null);
        if (st.device === 'concave' && mirror || st.device === 'convex' && !mirror) {
          if (Math.abs(st.bx - fcm) < 0.6) {
            h += '<p class="verdict good">The bulb is at the focus F (' + num(fcm, 1) + ' cm). The beam comes out parallel. It does not spread, so it stays bright far away. This is how a torch and a headlight work.</p>';
            if (q.spread >= 2) { h += '<p class="muted">The outermost rays are not quite parallel, because a wide spherical mirror is not perfect.</p>'; }
          } else if (st.bx < fcm) { h += '<p class="verdict mid">The bulb is closer than F. The beam spreads out and gets weak quickly.</p>'; }
          else { h += '<p class="verdict mid">The bulb is farther than F. The rays come together, cross, and then spread out.</p>'; }
        } else { h += '<p class="verdict mid">The light spreads out. Only a concave mirror (or a convex lens) can turn the light of a bulb into a parallel beam.</p>'; }
      } else {
        if (q.trend === 0) { h += '<p class="verdict good">After ' + verb + ' the beams stay parallel.' + (st.device === 'plane' && st.slant ? ' They only change direction.' : '') + (st.device === 'plate' ? ' A flat glass plate lets the light pass through as it is.' : '') + '</p>'; }
        else if (q.trend > 0) {
          if (st.slant === 0) { h += chip('The beams meet about', num(Math.abs((mirror ? q.dev.px : q.dev.x) - q.focusX) / SC, 0) + ' cm from the ' + (mirror ? 'mirror' : 'lens')); }
          h += '<p class="verdict good">After ' + verb + ' the beams come closer together and meet. A ' + (mirror ? 'concave mirror' : 'convex lens') + ' <b>converges</b> light.</p>';
        } else { h += '<p class="verdict good">After ' + verb + ' the beams spread out. A ' + (mirror ? 'convex mirror' : 'concave lens') + ' <b>diverges</b> light.' + (st.slant ? '' : ' Traced back (dashed lines), the beams seem to come from one point.') + '</p>'; }
        if (mirror && st.device !== 'plane') {
          var e = q.rays[0];
          if (!e.missed) { h += '<p class="muted">Check one beam: the top beam meets the curved mirror with ∠i = ' + num(e.i, 1) + '° and leaves with ∠r = ' + num(e.r, 1) + '°. Every beam obeys the laws of reflection.</p>'; }
        }
      }
      if (st.paper) {
        if (!q.spot) { h += chip('Paper', 'no light falls on it here'); }
        else {
          h += chip('Bright patch on the paper', q.spot.full ? 'covers the whole paper' : num(q.spotCm, 1) + ' cm wide') + chip('Paper to ' + (mirror ? 'mirror' : 'lens'), num(st.sx, 1) + ' cm');
          if (q.spotCm < 1 && q.trend > 0) { h += '<p class="verdict good">A tiny, very bright spot! All the light is collected at one place. In sunlight this spot becomes hot enough to burn the paper.</p>'; }
          if (mirror) { h += '<p class="muted">In the real activity, tilt the mirror a little and hold the paper to one side, so that it does not block the sunlight.</p>'; }
        }
      }
      return h;
    }
  });

  /* ================================================================== 10. Refraction: light bends */

  var MEDIA = { water: { n: 1.33, name: 'water', col: '#b3e5fc' }, glass: { n: 1.52, name: 'glass', col: '#c8e6c9' }, diamond: { n: 2.42, name: 'diamond', col: '#e1bee7' } };

  define('refraction', {
    title: 'Light bends when it enters water or glass',
    enrich: true,
    hint: 'Drag the torch, or use the slider. The dashed grey line shows where the light would go if it did not bend.',
    w: 1000, h: 500,
    defaults: function () { return { i: 45, medium: 'water', dir: 'in' }; },
    normalize: function (st) { st.i = clamp(Math.round(st.i), 0, 80); },
    geom: function (st) {
      var Oo = { x: 500, y: 250 }, n = MEDIA[st.medium].n, a = st.i * DEG, L = 230, d, nrm, out, refl = null;
      if (st.dir === 'in') { d = { x: Math.sin(a), y: Math.cos(a) }; nrm = { x: 0, y: -1 }; out = O.refract(d, nrm, 1, n); }
      else { d = { x: Math.sin(a), y: -Math.cos(a) }; nrm = { x: 0, y: 1 }; out = O.refract(d, nrm, n, 1); if (!out) { refl = O.reflect(d, nrm); } }
      return { O: Oo, n: n, d: d, nrm: nrm, out: out, refl: refl, S: O.sub(Oo, O.mul(d, L)), L: L,
        ai: O.angleToNormal(d, nrm), ar: out ? O.angleToNormal(out, nrm) : null,
        law: st.dir === 'in' ? O.snell(1, n, st.i) : O.snell(n, 1, st.i) };
    },
    steps: function (st) {
      var m = MEDIA[st.medium].name;
      return [
        'Two transparent materials meet here: air above and ' + m + ' below.',
        'A ray of light falls on the surface at a slant. The normal is the dashed line at 90° to the surface.',
        'If light did not bend, it would follow the grey dashed line.',
        'But the light changes direction at the surface. This bending is called refraction. Compare ∠i and ∠r.'
      ];
    },
    draw: function (c) {
      var st = c.state, g = c.g, q = this.geom(st), Oo = q.O, med = MEDIA[st.medium];
      S('rect', { x: 0, y: 250, width: c.W, height: 250, fill: med.col, 'fill-opacity': 0.75 }, g);
      seg(g, { x: 0, y: 250 }, { x: c.W, y: 250 }, { color: COL.glassEdge, width: 3 });
      if (c.L) { text(g, 40, 40, 'Air', { size: 22, anchor: 'start' }); text(g, 40, 480, med.name.charAt(0).toUpperCase() + med.name.slice(1), { size: 22, anchor: 'start' }); }
      if (c.upTo(2)) {
        seg(g, { x: 500, y: 26 }, { x: 500, y: 474 }, { color: COL.normal, width: 2.5, dash: '9 7' });
        if (c.L) { text(g, 500, 20, 'Normal', { size: 18, color: COL.normal }); }
        ray(g, q.S, Oo, { color: COL.r1 });
        c.handle(q.S, 'src', COL.gold, 'Drag the torch');
        if (c.L) { text(g, q.S.x + 16, q.S.y + (st.dir === 'in' ? -22 : 34), 'Incident ray', { size: 18, color: COL.r1, anchor: 'start' }); }
      }
      if (c.upTo(3) && q.ai > 0.5) {
        var straight = O.add(Oo, O.mul(q.d, q.L));
        seg(g, Oo, straight, { color: COL.soft, width: 2.5, dash: '4 8' });
        if (c.L && q.out && Math.abs(q.ai - q.ar) > 4) { text(g, straight.x + 10, straight.y + (st.dir === 'in' ? 18 : -8), 'without bending', { minor: true, size: 15, color: COL.soft, anchor: 'start', weight: 500 }); }
      }
      if (c.upTo(4)) {
        var back = O.mul(q.d, -1), n1 = O.mul(q.nrm, 1), n2 = O.mul(q.nrm, -1);
        if (q.out) {
          var end = O.add(Oo, O.mul(q.out, q.L));
          ray(g, Oo, end, { color: COL.r2 });
          if (q.ai > 0.5) { angleArc(g, Oo, n1, back, 84, COL.r1); angleArc(g, Oo, n2, q.out, 84, COL.r2); }
          if (c.L) {
            var m1 = O.unit(O.add(n1, back)), m2 = O.unit(O.add(n2, q.out));
            text(g, Oo.x + m1.x * 124 - (q.ai < 12 ? 44 : 0), Oo.y + m1.y * 124, '∠i = ' + num(q.ai, 1) + '°', { size: 20, color: COL.r1 });
            text(g, Oo.x + m2.x * 124 + (q.ai < 12 ? 50 : 0), Oo.y + m2.y * 124 + 6, '∠r = ' + num(q.ar, 1) + '°', { size: 20, color: COL.r2 });
            text(g, end.x + 14, end.y + (st.dir === 'in' ? 8 : -6), 'Refracted ray', { size: 18, color: COL.r2, anchor: 'start' });
          }
        } else {
          ray(g, Oo, O.add(Oo, O.mul(q.refl, q.L)), { color: COL.r2 });
          if (c.L) { text(g, 520, 220, 'No light comes out here', { size: 18, color: COL.bad, anchor: 'start' }); }
        }
      }
      dot(g, Oo, 5, COL.text);
    },
    drag: {
      src: function (pt, st) {
        var v = O.sub(pt, { x: 500, y: 250 });
        if (O.len(v) < 30) { return; }
        st.i = clamp(Math.round(Math.atan2(-v.x, st.dir === 'in' ? -v.y : v.y) / DEG), 0, 80);
      }
    },
    controls: function () {
      return [
        { type: 'range', key: 'i', label: 'Angle of incidence', min: 0, max: 80, step: 1, unit: '°' },
        { type: 'choice', key: 'medium', label: 'Material', options: [['water', 'Water'], ['glass', 'Glass'], ['diamond', 'Diamond']] },
        { type: 'choice', key: 'dir', label: 'Direction of light', options: [['in', 'From air into it'], ['out', 'From it into air']] }
      ];
    },
    readout: function (st) {
      var q = this.geom(st), med = MEDIA[st.medium], h = chip('Angle of incidence ∠i', num(q.ai, 1) + '°', 'chip-r1');
      if (q.out) { h += chip('Angle of refraction ∠r', num(q.ar, 1) + '°', 'chip-r2'); }
      h += chip('Speed of light in ' + med.name, 'about ' + num(3 / med.n, 2) + ' lakh km/s');
      if (!q.out) { h += '<p class="verdict mid">At this large angle no light escapes into the air. All of it is reflected back inside the ' + med.name + '. This is called total internal reflection.</p>'; }
      else if (q.ai < 0.5) { h += '<p class="verdict good">The ray goes in along the normal. It does not bend.</p>'; }
      else if (st.dir === 'in') { h += '<p class="verdict good">Light slows down in ' + med.name + '. The ray bends <b>towards</b> the normal: ∠r is smaller than ∠i.</p>'; }
      else { h += '<p class="verdict good">Light speeds up in air. The ray bends <b>away from</b> the normal: ∠r is bigger than ∠i. This is why a pencil in water looks bent.</p>'; }
      h += '<div class="formula"><span class="badge badge-enrich">Enrichment</span> Refractive index of ' + med.name + ' = ' + med.n + '. Snell’s law: sin i ÷ sin r is constant for a given pair of materials.' +
        (q.out && q.ai > 0.5 ? ' Here sin ' + num(q.ai, 1) + '° ÷ sin ' + num(q.ar, 1) + '° = ' + num(Math.sin(q.ai * DEG) / Math.sin(q.ar * DEG), 2) + '.' : '') + '</div>';
      return h;
    }
  });

  /* ================================================================== 12. Real or virtual? The screen test */

  define('screen', {
    sweep: function () { return { key: 'sx', from: 95, to: 6, secs: 10 }; },
    title: 'The screen test: can you catch the image?',
    hint: 'Drag the white screen. Try to get a sharp picture of the candle on it.',
    w: 1000, h: 480,
    defaults: function () { return { type: 'convex', d: 30, f: 15, sx: 45, h: 6 }; },
    normalize: function (st) { st.d = clamp(Math.round(st.d * 2) / 2, 6, 55); st.sx = clamp(Math.round(st.sx * 2) / 2, 5, 96); },
    geom: function (st) {
      var a = 10, f = st.type === 'convex' ? st.f : -st.f, res = O.lensImage(-st.d, f);
      var real = !res.atInfinity && res.v > 0;
      var blur = res.atInfinity ? 2 * a : O.blurDiameter(2 * a, res.v, st.sx);
      var I = res.atInfinity ? null : { x: res.v, y: res.m * st.h };
      function yAt(yl, x) { return I ? I.y + (yl - I.y) * (res.v - x) / res.v : yl - x * st.h / st.d; }
      return { a: a, f: f, res: res, real: real, blur: blur, I: I, yAt: yAt, sharp: real && blur < 0.5, hs: st.h * st.sx / st.d };
    },
    draw: function (c) {
      var st = c.state, g = c.g, q = this.geom(st), Lx = 380, AY = 250;
      function X(cm) { return Lx + cm * SC; }
      function Y(cm) { return AY - cm * SC; }
      seg(g, { x: view.x0 + 12, y: AY }, { x: view.x1 - 12, y: AY }, { color: COL.axis, width: 2 });
      var Ah = q.a * SC + 14;
      if (st.type === 'convex') { S('path', { d: 'M' + Lx + ',' + (AY - Ah) + ' Q' + (Lx + 30) + ',' + AY + ' ' + Lx + ',' + (AY + Ah) + ' Q' + (Lx - 30) + ',' + AY + ' ' + Lx + ',' + (AY - Ah) + ' Z', fill: COL.glass, 'fill-opacity': 0.8, stroke: COL.glassEdge, 'stroke-width': 3 }, g); }
      else { S('path', { d: 'M' + (Lx - 16) + ',' + (AY - Ah) + ' L' + (Lx + 16) + ',' + (AY - Ah) + ' Q' + (Lx + 2) + ',' + AY + ' ' + (Lx + 16) + ',' + (AY + Ah) + ' L' + (Lx - 16) + ',' + (AY + Ah) + ' Q' + (Lx - 2) + ',' + AY + ' ' + (Lx - 16) + ',' + (AY - Ah) + ' Z', fill: COL.glass, 'fill-opacity': 0.8, stroke: COL.glassEdge, 'stroke-width': 3 }, g); }
      var T = { x: X(-st.d), y: Y(st.h) };
      [q.a, 0, -q.a].forEach(function (yl, k) {
        var hit = { x: Lx, y: Y(yl) }, end = { x: X(st.sx), y: Y(q.yAt(yl, st.sx)) };
        ray(g, T, hit, { color: COL.r1, at: 0.5, width: 3 });
        ray(g, hit, end, { color: COL.r2, at: 0.5, width: 3 });
        if (q.I && !q.real && k !== 1) { var ip = { x: X(q.I.x), y: Y(q.I.y) }; if (ip.x > 0) { ray(g, hit, ip, { color: COL.r2, virtual: true }); } }
      });
      candle(g, { x: T.x, y: T.y });
      S('rect', { x: X(st.sx) - 5, y: AY - 150, width: 10, height: 300, fill: '#ffffff', stroke: COL.mirror, 'stroke-width': 2.5 }, g);
      var y1 = clamp(Y(q.yAt(q.a, st.sx)), AY - 150, AY + 150), y2 = clamp(Y(q.yAt(-q.a, st.sx)), AY - 150, AY + 150);
      seg(g, { x: X(st.sx), y: Math.min(y1, y2) - 1.5 }, { x: X(st.sx), y: Math.max(y1, y2) + 1.5 }, { color: COL.gold, width: q.sharp ? 11 : 7 });
      if (q.real && q.I && c.L) {
        var ix = X(q.I.x);
        if (ix < 990) { seg(g, { x: ix, y: AY - 8 }, { x: ix, y: AY + 8 }, { color: COL.image, width: 3 }); text(g, ix, AY + 32, 'rays meet here', { minor: true, size: 15, color: COL.image, weight: 500 }); }
      }
      if (c.L) { text(g, X(st.sx), AY - 162, 'Screen', { size: 19 }); text(g, Lx, AY - Ah - 12, st.type === 'convex' ? 'Convex lens' : 'Concave lens', { size: 19 }); text(g, T.x, AY + 96, 'Candle', { size: 18, color: COL.object }); }
      c.grab('scr', X(st.sx) - 20, AY - 150, 40, 300);
      c.grab('obj', T.x - 22, T.y - 20, 44, 96);
      c.handle({ x: X(st.sx), y: AY + 176 }, 'scr', COL.gold, 'Drag the screen');
      c.handle({ x: T.x, y: AY + 56 }, 'obj', COL.object, 'Drag the candle');
    },
    drag: {
      scr: function (pt, st) { st.sx = (pt.x - 380) / SC; },
      obj: function (pt, st) { st.d = (380 - pt.x) / SC; }
    },
    controls: function () {
      return [
        { type: 'choice', key: 'type', label: 'Lens', options: [['convex', 'Convex lens'], ['concave', 'Concave lens']] },
        { type: 'range', key: 'd', label: 'Distance of the candle from the lens', min: 6, max: 55, step: 0.5, unit: ' cm' },
        { type: 'range', key: 'sx', label: 'Distance of the screen from the lens', min: 5, max: 96, step: 0.5, unit: ' cm' },
        { type: 'presets', label: 'Try', items: [['Candle far from the lens', function (st) { st.d = 40; }], ['Same-size picture', function (st) { st.d = 2 * st.f; }], ['Candle very close', function (st) { st.d = 8; }]] }
      ];
    },
    readout: function (st, api) {
      var q = this.geom(st), id = 'blur' + api.uid;
      var k = clamp(q.hs / st.h, 0.1, 2.4), bpx = clamp(q.blur * 2.2, 0, 60), op = clamp(1 - q.blur / 9, 0.08, 1);
      var pic = '<svg class="look" viewBox="0 0 240 200" role="img" aria-label="What appears on the screen"><defs><filter id="' + id + '" x="-100%" y="-100%" width="300%" height="300%"><feGaussianBlur stdDeviation="' + fmt(bpx, 1) + '"/></filter></defs>' +
        '<rect x="4" y="4" width="232" height="192" rx="10" fill="#ffffff" stroke="#263238" stroke-width="3"/>' +
        '<g filter="url(#' + id + ')" opacity="' + fmt(op, 2) + '"><g transform="translate(120,100) scale(' + fmt(k, 2) + ',' + fmt(-k, 2) + ')">' +
        '<rect x="-7" y="-4" width="14" height="40" rx="2" fill="#d7ccc8" stroke="#8d6e63" stroke-width="1.5"/><path d="M0,-32 C9,-20 6,-10 0,-10 C-6,-10 -9,-20 0,-32 Z" fill="#ffb300" stroke="#e65100" stroke-width="1.5"/></g></g>' +
        '<text x="120" y="190" text-anchor="middle" font-size="14" font-weight="700" fill="#455a64">On the screen</text></svg>';
      var h = '<div class="readout-grid"><div class="readout-main">';
      h += chip('Blur on the screen', num(q.blur, 1) + ' cm');
      if (q.real) { h += chip('The rays meet at', num(q.res.v, 1) + ' cm from the lens'); }
      if (q.sharp) { h += '<p class="verdict good">A sharp picture on the screen! This is a <b>real image</b>. It is upside down and ' + (Math.abs(Math.abs(q.res.m) - 1) < 0.03 ? 'the same size as' : (Math.abs(q.res.m) > 1 ? 'bigger than' : 'smaller than')) + ' the candle.</p>'; }
      else if (q.real && q.res.v > 96) { h += '<p class="verdict mid">The rays meet far away, off the picture. Move the candle a little farther from the lens.</p>'; }
      else if (q.real) { h += '<p class="verdict mid">The picture is blurred. The rays from the flame meet at one distance only. Move the screen ' + (st.sx < q.res.v ? 'away from' : 'towards') + ' the lens.</p>'; }
      else if (st.type === 'concave') { h += '<p class="verdict bad">A concave lens spreads the light. The rays never meet, so no screen position gives a picture. Its image is always <b>virtual</b>: you can only see it by looking through the lens.</p>'; }
      else if (q.res.atInfinity) { h += '<p class="verdict mid">The candle is exactly at the focus. After the lens the rays are parallel, so they never meet. No screen position gives a picture.</p>'; }
      else { h += '<p class="verdict bad">The candle is closer than the focal length. After the lens the rays spread out and never meet. There is only a patch of light on the screen. The image is <b>virtual</b>: you see it only by looking through the lens (a magnifying glass).</p>'; }
      h += '</div><div class="readout-side">' + pic + '</div></div>';
      return h;
    }
  });

  /* ================================================================== 13. Applications: how much can a mirror show? */

  define('fov', {
    title: 'Side mirror: plane or convex?',
    hint: 'Top view. The driver’s eye looks into a small mirror. The coloured area is what the driver can see behind. Drag the eye.',
    w: 1000, h: 440, animated: false,
    defaults: function () { return { R: 45, mode: 'both', ex: 540, ey: 268 }; },
    normalize: function (st) { st.ex = clamp(st.ex, 420, 700); st.ey = clamp(st.ey, 150, 330); },
    geom: function (st) {
      var eye = { x: st.ex, y: st.ey }, base = { x: 760, y: 235, half: 16 };
      var plane = O.mirrorFov(eye, { x: base.x, y: base.y, half: base.half, R: Infinity });
      var convex = O.mirrorFov(eye, { x: base.x, y: base.y, half: base.half, R: st.R * SC });
      function wedge(f) { return [f.top.point, O.add(f.top.point, O.mul(f.top.dir, 1600)), O.add(f.bottom.point, O.mul(f.bottom.dir, 1600)), f.bottom.point]; }
      var cars = [40, 98, 156, 214, 272, 330, 388].map(function (y) { return { x: 110, y: y }; });
      var wp = wedge(plane), wc = wedge(convex);
      return { eye: eye, base: base, plane: plane, convex: convex, wp: wp, wc: wc, cars: cars,
        seenP: cars.filter(function (p) { return pointInPoly(p, wp); }).length, seenC: cars.filter(function (p) { return pointInPoly(p, wc); }).length };
    },
    draw: function (c) {
      var st = c.state, g = c.g, q = this.geom(st);
      function poly(pts, col) { S('polygon', { points: pts.map(function (p) { return fmt(p.x, 1) + ',' + fmt(p.y, 1); }).join(' '), fill: col, 'fill-opacity': 0.28, stroke: col, 'stroke-width': 2 }, g); }
      S('rect', { x: 40, y: 10, width: 140, height: 420, rx: 10, fill: '#eceff1' }, g);
      var showP = st.mode !== 'convex', showC = st.mode !== 'plane';
      if (showC) { poly(q.wc, COL.r3); }
      if (showP) { poly(q.wp, COL.r2); }
      q.cars.forEach(function (p) {
        var inP = showP && pointInPoly(p, q.wp), inC = showC && pointInPoly(p, q.wc), seen = inP || inC;
        var cg = S('g', { transform: 'translate(' + p.x + ',' + p.y + ')' }, g);
        S('rect', { x: -30, y: -17, width: 60, height: 34, rx: 9, fill: seen ? '#43a047' : '#90a4ae', stroke: COL.mirror, 'stroke-width': 2 }, cg);
        S('rect', { x: -6, y: -12, width: 18, height: 24, rx: 4, fill: '#e3f2fd' }, cg);
        if (seen) { S('path', { d: 'M' + (p.x + 40) + ',' + p.y + ' l7,8 l13,-16', stroke: COL.good, 'stroke-width': 5, 'stroke-linecap': 'round', 'stroke-linejoin': 'round', fill: 'none' }, g); }
      });
      var b = q.base;
      if (showC) {
        var R = st.R * SC, pts = [], y;
        for (y = -b.half; y <= b.half + 1e-9; y += b.half / 10) { pts.push(fmt(b.x + R - Math.sqrt(R * R - y * y), 1) + ',' + fmt(b.y + y, 1)); }
        S('polyline', { points: pts.join(' '), fill: 'none', stroke: COL.r3, 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
      }
      if (showP) { seg(g, { x: b.x, y: b.y - b.half }, { x: b.x, y: b.y + b.half }, { color: COL.r2, width: showC ? 3 : 6, dash: showC ? '6 4' : null }); }
      hatch(g, { x: b.x + 8, y: b.y - b.half }, { x: b.x + 8, y: b.y + b.half }, -1, COL.hatch, 10, 9);
      [q.plane.top.point, q.plane.bottom.point].forEach(function (p) { seg(g, q.eye, p, { color: COL.normal, width: 1.5, dash: '5 5' }); });
      eyeIcon(g, q.eye, true);
      c.grab('eye', q.eye.x - 30, q.eye.y - 26, 60, 52);
      c.handle({ x: q.eye.x - 40, y: q.eye.y + 30 }, 'eye', COL.r2, 'Drag the eye');
      if (c.L) { text(g, 110, 426, 'Traffic behind', { size: 17 }); text(g, b.x, b.y - 42, 'Mirror', { size: 18 }); text(g, q.eye.x, q.eye.y - 34, 'Driver’s eye', { size: 17 }); }
    },
    drag: { eye: function (pt, st, api, d) { st.ex = d.s0.ex + pt.x - d.start.x; st.ey = d.s0.ey + pt.y - d.start.y; } },
    controls: function () {
      return [
        { type: 'choice', key: 'mode', label: 'Show', options: [['plane', 'Plane mirror'], ['convex', 'Convex mirror'], ['both', 'Both']] },
        { type: 'range', key: 'R', label: 'How strongly the convex mirror bulges', min: 25, max: 75, step: 5, show: function (st) { return st.R <= 35 ? 'strongly' : (st.R >= 65 ? 'only a little' : 'medium'); } }
      ];
    },
    readout: function (st) {
      var q = this.geom(st);
      return chip('Plane mirror', 'view ' + num(q.plane.angle, 0) + '° wide, ' + q.seenP + ' of 7 cars seen', 'chip-r2') + chip('Convex mirror', 'view ' + num(q.convex.angle, 0) + '° wide, ' + q.seenC + ' of 7 cars seen', 'chip-r3') +
        '<p class="verdict good">A convex mirror of the same size shows a much wider area. Its images are always erect and smaller. That is why it is used as a side mirror, at road bends and in shops.</p>';
    }
  });

  /* ================================================================== 13. Applications: the periscope */

  define('periscope', {
    title: 'Periscope: seeing over a wall',
    hint: 'Two plane mirrors face each other. Change their tilt. When does the light from the ball reach the eye?',
    w: 1000, h: 500,
    defaults: function () { return { ang: 45 }; },
    geom: function (st) {
      var a = st.ang * DEG, t = { x: Math.cos(a), y: -Math.sin(a) }, n = { x: -t.y, y: t.x }, L = 58;
      var c1 = { x: 320, y: 110 }, c2 = { x: 320, y: 400 }, eye = { x: 110, y: 400 };
      var m1 = [O.sub(c1, O.mul(t, L)), O.add(c1, O.mul(t, L))], m2 = [O.sub(c2, O.mul(t, L)), O.add(c2, O.mul(t, L))];
      var p0 = { x: 850, y: 110 }, d0 = { x: -1, y: 0 }, path = [p0], angles = [], reach = false, d = d0, p = p0;
      var h1 = O.rayHitsSegment(p, d, m1[0], m1[1]);
      if (h1) {
        path.push(h1.point); angles.push(O.angleToNormal(d, n)); d = O.unit(O.reflect(d, n)); p = h1.point;
        var h2 = O.rayHitsSegment(p, d, m2[0], m2[1]);
        if (h2) {
          path.push(h2.point); angles.push(O.angleToNormal(d, n)); d = O.unit(O.reflect(d, n)); p = h2.point;
          if (d.x < -1e-6) { var tt = (eye.x + 26 - p.x) / d.x, ye = p.y + tt * d.y; if (Math.abs(ye - eye.y) <= 14) { reach = true; path.push({ x: eye.x + 26, y: ye }); } }
        }
      }
      return { m1: m1, m2: m2, n: n, eye: eye, p0: p0, path: path, last: { p: p, d: d }, angles: angles, reach: reach, hits: path.length - 1 };
    },
    draw: function (c) {
      var st = c.state, g = c.g, q = this.geom(st), k;
      S('rect', { x: 430, y: 190, width: 46, height: 310, fill: '#bcaaa4', stroke: '#6d4c41', 'stroke-width': 2 }, g);
      S('path', { d: 'M262,56 L378,56 M378,164 L378,456 L262,456 M262,56 L262,346', fill: 'none', stroke: '#90a4ae', 'stroke-width': 5, 'stroke-linejoin': 'round' }, g);
      [q.m1, q.m2].forEach(function (m, idx) {
        hatch(g, m[0], m[1], idx === 0 ? -1 : 1, COL.hatch, 12, 10);
        seg(g, m[0], m[1], { color: COL.mirror, width: 6 });
      });
      for (k = 0; k < q.path.length - 1; k++) { ray(g, q.path[k], q.path[k + 1], { color: k === 0 ? COL.r1 : COL.r2 }); }
      if (!q.reach) { ray(g, q.last.p, toEdge(q.last.p, q.last.d, c.W, c.H), { color: COL.r2, opacity: 0.55 }); }
      S('circle', { cx: q.p0.x + 26, cy: q.p0.y, r: 24, fill: '#ef5350', stroke: '#b71c1c', 'stroke-width': 3 }, g);
      eyeIcon(g, q.eye, true);
      if (c.L) {
        text(g, q.p0.x + 26, q.p0.y + 52, 'Ball', { size: 18 }); text(g, q.eye.x, q.eye.y + 46, 'Eye', { size: 18 }); text(g, 453, 180, 'Wall', { size: 18 });
        if (q.angles[0] != null) { text(g, 400, 96, '∠i = ∠r = ' + num(q.angles[0], 0) + '°', { size: 17, color: COL.normal, anchor: 'start' }); }
        if (q.angles[1] != null) { text(g, 320, 488, '∠i = ∠r = ' + num(q.angles[1], 0) + '°', { size: 17, color: COL.normal }); }
      }
    },
    controls: function () {
      return [
        { type: 'range', key: 'ang', label: 'Tilt of both mirrors', min: 30, max: 60, step: 1, unit: '°' },
        { type: 'presets', label: 'Try', items: [['35°', function (st) { st.ang = 35; }], ['45°', function (st) { st.ang = 45; }], ['55°', function (st) { st.ang = 55; }]] }
      ];
    },
    readout: function (st) {
      var q = this.geom(st);
      if (q.reach) { return chip('Light turns at each mirror by', num(2 * (90 - q.angles[0]), 0) + '°') + '<p class="verdict good">The light from the ball reaches the eye. At 45° each mirror turns the light through 90°, so you can see over the wall. A periscope uses two plane mirrors and the laws of reflection.</p>'; }
      return '<p class="verdict bad">With the mirrors at ' + st.ang + '° the reflected light ' + (q.hits < 2 ? 'misses the second mirror' : 'misses the eye') + '. Each ray still obeys ∠i = ∠r. Try 45°.</p>';
    }
  });

  /* ================================================================== 7. A spherical mirror is a piece of a hollow sphere */

  define('slice', {
    title: 'A spherical mirror is part of a hollow sphere',
    hint: 'Choose which side of the curved piece is shiny.',
    w: 1000, h: 480,
    defaults: function () { return { side: 'in' }; },
    draw: function (c) {
      var st = c.state, g = c.g, C0 = { x: 430, y: 240 }, R = 190, a, pts = [];
      S('circle', { cx: C0.x, cy: C0.y, r: R, fill: '#f1f8ff', stroke: COL.soft, 'stroke-width': 2.5, 'stroke-dasharray': '8 7' }, g);
      for (a = -38; a <= 38; a += 2) { pts.push({ x: C0.x + R * Math.cos(a * DEG), y: C0.y + R * Math.sin(a * DEG) }); }
      pts.forEach(function (p, i) {
        if (i % 2) { return; }
        var n = O.unit(O.sub(p, C0)), s = st.side === 'in' ? 1 : -1;
        seg(g, p, { x: p.x + (n.x * 12 * s) + 3, y: p.y + (n.y * 12 * s) + 8 }, { color: COL.hatch, width: 2 });
      });
      S('polyline', { points: pts.map(function (p) { return fmt(p.x, 1) + ',' + fmt(p.y, 1); }).join(' '), fill: 'none', stroke: COL.mirror, 'stroke-width': 7, 'stroke-linecap': 'round' }, g);
      [-70, 0, 70].forEach(function (y) {
        var sx = Math.sqrt(R * R - y * y), hit = { x: C0.x + sx, y: C0.y + y }, n = O.unit(O.sub(hit, C0));
        if (st.side === 'in') {
          var start = { x: C0.x - 130, y: hit.y }, r = O.unit(O.reflect({ x: 1, y: 0 }, n));
          ray(g, start, hit, { color: COL.r1 }); ray(g, hit, { x: hit.x + r.x * 300, y: hit.y + r.y * 300 }, { color: COL.r2 });
        } else {
          var st2 = { x: 950, y: hit.y }, r2 = O.unit(O.reflect({ x: -1, y: 0 }, n));
          ray(g, st2, hit, { color: COL.r1 }); ray(g, hit, toEdge(hit, r2, c.W, c.H), { color: COL.r2 });
        }
      });
      dot(g, C0, 5, COL.soft);
      if (c.L) {
        text(g, C0.x, C0.y + 28, 'centre of the sphere', { minor: true, size: 15, color: COL.hatch, weight: 500 });
        text(g, 250, 40, 'Imaginary hollow sphere', { size: 18, color: COL.hatch });
        text(g, 800, 440, st.side === 'in' ? 'Shiny inside → CONCAVE mirror' : 'Shiny outside → CONVEX mirror', { size: 22, color: COL.mirror });
        text(g, 800, 440 + 26 * c.k, st.side === 'in' ? 'reflecting surface curves inwards' : 'reflecting surface curves outwards', { size: 16, color: COL.hatch, weight: 500 });
      }
    },
    controls: function () { return [{ type: 'choice', key: 'side', label: 'Shiny (reflecting) side', options: [['in', 'Inner side'], ['out', 'Outer side']] }]; },
    readout: function (st) {
      return st.side === 'in' ? '<p class="verdict good">The inner side is shiny. The reflecting surface curves inwards, like a cave: a <b>concave mirror</b>. The slanting lines mark the back.</p>'
        : '<p class="verdict good">The outer side is shiny. The reflecting surface bulges outwards, like the back of a spoon: a <b>convex mirror</b>. The slanting lines mark the back.</p>';
    }
  });

  /* ================================================================== small widgets (not ray diagrams) */

  /** Lateral inversion: type a word and see it in a mirror. */
  function lateral(host) {
    var box = H('div', { class: 'widget lateral' }, host);
    H('h3', { class: 'sim-title' }, box, 'Mirror writing');
    var row = H('div', { class: 'ctrl' }, box);
    var lab = H('label', { class: 'ctrl-label' }, row); H('span', { class: 'ctrl-name' }, lab, 'Type a word (capital letters work best)');
    var inp = H('input', { type: 'text', maxlength: 12, value: 'AMBULANCE', class: 'text-input', 'aria-label': 'Word to show in the mirror' }, row);
    var presets = H('div', { class: 'preset-row' }, box);
    var mrow = H('div', { class: 'mirror-row' }, box);
    var left = H('div', { class: 'mirror-side' }, mrow); H('div', { class: 'cap' }, left, 'Object: what is written');
    var t1 = H('div', { class: 'mtext' }, left);
    H('div', { class: 'mirror-line', 'aria-hidden': 'true' }, mrow);
    var right = H('div', { class: 'mirror-side mirror-glass' }, mrow); H('div', { class: 'cap' }, right, 'Image: what the mirror shows');
    var t2 = H('div', { class: 'mtext' }, right);
    var note = H('p', { class: 'verdict good' }, box);
    var flip = false;
    function draw() {
      var w = (inp.value || '').toUpperCase();
      t1.textContent = w; t2.textContent = w;
      t1.classList.toggle('flipped', flip); t2.classList.toggle('flipped', !flip);
      note.innerHTML = flip ? 'The word is painted in mirror writing. In the mirror, left and right swap again, so it reads correctly. This is why <b>AMBULANCE</b> is written backwards on the front of an ambulance: the driver ahead reads it in the rear-view mirror.'
        : 'In a mirror, left and right are swapped. This is called <b>lateral inversion</b>. Up and down do not change.';
      tog.textContent = flip ? 'Write it the normal way' : 'Write it in mirror writing';
    }
    ['AMBULANCE', 'RIGHT', 'MOM', 'WOW', 'TOY'].forEach(function (w) { var b = H('button', { type: 'button', class: 'btn btn-chip' }, presets, w); b.addEventListener('click', function () { inp.value = w; draw(); }); });
    var tog = H('button', { type: 'button', class: 'btn btn-primary', 'data-act': 'flip' }, presets, '');
    tog.addEventListener('click', function () { flip = !flip; draw(); });
    inp.addEventListener('input', draw);
    draw();
    return { root: box, input: inp, toggle: tog, texts: [t1, t2] };
  }

  /** Which capital letters look the same in a mirror? */
  function letters(host, onDone) {
    var SAME = 'AHIMOTUVWXY';
    var box = H('div', { class: 'widget letters' }, host);
    H('h3', { class: 'sim-title' }, box, 'Mirror letters challenge');
    H('p', { class: 'sim-hint' }, box, 'Predict: tap every capital letter that will look exactly the same in a mirror. Then check.');
    var grid = H('div', { class: 'letter-grid' }, box), picked = {}, btns = [], checked = false;
    'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('').forEach(function (ch) {
      var b = H('button', { type: 'button', class: 'letter', 'aria-pressed': 'false', 'data-letter': ch }, grid, '<span class="l-obj">' + ch + '</span><span class="l-img" aria-hidden="true">' + ch + '</span>');
      b.addEventListener('click', function () { if (checked) { return; } picked[ch] = !picked[ch]; b.classList.toggle('picked', !!picked[ch]); b.setAttribute('aria-pressed', picked[ch] ? 'true' : 'false'); });
      btns.push([ch, b]);
    });
    var row = H('div', { class: 'preset-row' }, box);
    var check = H('button', { type: 'button', class: 'btn btn-primary', 'data-act': 'check' }, row, 'Check my answer');
    var again = H('button', { type: 'button', class: 'btn btn-soft', 'data-act': 'again' }, row, 'Try again');
    var out = H('p', { class: 'verdict', 'aria-live': 'polite' }, box);
    check.addEventListener('click', function () {
      checked = true; var right = 0, wrong = 0;
      box.classList.add('checked');
      btns.forEach(function (p) {
        var same = SAME.indexOf(p[0]) >= 0, pk = !!picked[p[0]];
        p[1].classList.toggle('is-same', same); p[1].classList.toggle('is-wrong', pk && !same); p[1].classList.toggle('is-missed', !pk && same);
        if (pk && same) { right += 1; } if (pk && !same) { wrong += 1; }
      });
      out.className = 'verdict ' + (right === 11 && wrong === 0 ? 'good' : 'mid');
      out.innerHTML = 'You found ' + right + ' of the 11 letters' + (wrong ? ' and picked ' + wrong + ' that change' : '') + '. The letters A H I M O T U V W X Y look the same, because their left half is the mirror copy of their right half. Each letter now shows its mirror image beside it.';
      if (onDone) { onDone(right, wrong); }
    });
    again.addEventListener('click', function () { checked = false; picked = {}; box.classList.remove('checked'); out.textContent = ''; out.className = 'verdict'; btns.forEach(function (p) { p[1].className = 'letter'; p[1].setAttribute('aria-pressed', 'false'); }); });
    return { root: box, buttons: btns, check: check, again: again, out: out };
  }

  /** A two-bucket sorting game with instant feedback (luminous / non-luminous, real / virtual …). */
  function sorter(host, cfg) {
    var box = H('div', { class: 'widget sorter' }, host);
    H('h3', { class: 'sim-title' }, box, cfg.title);
    if (cfg.hint) { H('p', { class: 'sim-hint' }, box, cfg.hint); }
    var grid = H('div', { class: 'sort-grid' }, box), score = 0, done = 0, tried = {};
    var status = H('p', { class: 'verdict', 'aria-live': 'polite' }, box);
    var rows = [];
    function build() {
      grid.innerHTML = ''; score = 0; done = 0; tried = {}; rows = []; status.textContent = ''; status.className = 'verdict';
      cfg.items.forEach(function (it, idx) {
        var card = H('div', { class: 'sort-card' }, grid);
        H('div', { class: 'sort-name' }, card, (it.icon ? '<span class="sort-icon" aria-hidden="true">' + it.icon + '</span> ' : '') + it.name);
        var br = H('div', { class: 'sort-btns' }, card), fb = H('div', { class: 'sort-fb' }, card), btns = [];
        cfg.buckets.forEach(function (bk) {
          var b = H('button', { type: 'button', class: 'btn btn-soft', 'data-bucket': bk[0] }, br, bk[1]);
          b.addEventListener('click', function () {
            if (card.classList.contains('solved')) { return; }
            if (bk[0] === it.ans) {
              card.classList.add('solved'); card.classList.remove('wrong'); b.classList.add('right');
              if (!tried[idx]) { score += 1; }
              done += 1; fb.innerHTML = '<b>Correct.</b> ' + it.why;
              btns.forEach(function (x) { x.disabled = true; });
              if (done === cfg.items.length) {
                status.className = 'verdict good'; status.textContent = 'All sorted. Right on the first try: ' + score + ' of ' + cfg.items.length + '.';
                if (cfg.onDone) { cfg.onDone(score, cfg.items.length); }
              }
            } else { tried[idx] = true; card.classList.add('wrong'); b.classList.add('miss'); b.disabled = true; fb.innerHTML = '<b>Not quite.</b> Think again: ' + (it.hint || 'look at the other choice.'); }
          });
          btns.push(b);
        });
        rows.push({ card: card, buttons: btns, item: it });
      });
    }
    var reset = H('button', { type: 'button', class: 'btn btn-tool btn-reset', 'data-act': 'reset' }, box, '↺ Start again');
    reset.addEventListener('click', build);
    build();
    return { root: box, rows: function () { return rows; }, reset: reset, score: function () { return score; }, status: status };
  }

  /** Small still diagrams used in the quiz ("identify the diagram"). */
  function diagram(kind, host) {
    var W = 420, Hh = 240, svg = S('svg', { viewBox: '0 0 ' + W + ' ' + Hh, class: 'quiz-diagram', role: 'img', 'aria-label': 'Diagram for the question' }, host);
    S('rect', { x: 0, y: 0, width: W, height: Hh, rx: 12, fill: '#fbfdff', stroke: '#cfd8dc', 'stroke-width': 2 }, svg);
    var g = S('g', {}, svg), y, pts;
    function mirrorSym(type, x, R) {
      R = R || 130;
      pts = [];
      for (y = -80; y <= 80; y += 8) { var dx = type === 'plane' ? 0 : (type === 'concave' ? -R + Math.sqrt(R * R - y * y) : R - Math.sqrt(R * R - y * y)); pts.push({ x: x + dx, y: 120 + y }); }
      pts.forEach(function (p, i) { if (i % 2 === 0) { seg(g, p, { x: p.x + 12, y: p.y + 9 }, { color: COL.hatch, width: 2 }); } });
      S('polyline', { points: pts.map(function (p) { return fmt(p.x, 1) + ',' + fmt(p.y, 1); }).join(' '), fill: 'none', stroke: COL.mirror, 'stroke-width': 6, 'stroke-linecap': 'round' }, g);
    }
    function lensSym(type, x) {
      var d = type === 'convex' ? 'M' + x + ',40 Q' + (x + 46) + ',120 ' + x + ',200 Q' + (x - 46) + ',120 ' + x + ',40 Z'
        : 'M' + (x - 22) + ',40 L' + (x + 22) + ',40 Q' + (x + 2) + ',120 ' + (x + 22) + ',200 L' + (x - 22) + ',200 Q' + (x - 2) + ',120 ' + (x - 22) + ',40 Z';
      S('path', { d: d, fill: COL.glass, 'fill-opacity': 0.8, stroke: COL.glassEdge, 'stroke-width': 3 }, g);
    }
    var m = /^mirror-(plane|concave|convex)$/.exec(kind), l = /^lens-(convex|concave)$/.exec(kind), b = /^box-(converge|diverge|straight)$/.exec(kind);
    if (m) {
      mirrorSym(m[1], 250);
      ray(g, { x: 40, y: 120 }, { x: 150, y: 120 }, { color: COL.r1, flow: false });
      text(g, 95, 104, 'light', { size: 17, color: COL.r1 });
    } else if (l) {
      lensSym(l[1], 210);
    } else if (b) {
      S('rect', { x: 150, y: 50, width: 90, height: 140, rx: 8, fill: '#eceff1', stroke: COL.mirror, 'stroke-width': 3 }, g);
      text(g, 195, 132, '?', { size: 40 });
      [-40, 0, 40].forEach(function (yy) {
        ray(g, { x: 30, y: 120 + yy }, { x: 150, y: 120 + yy }, { color: COL.r1, flow: false });
        var k = b[1] === 'converge' ? -0.55 : (b[1] === 'diverge' ? 0.55 : 0);
        ray(g, { x: 240, y: 120 + yy }, { x: 395, y: 120 + yy + k * yy / 40 * 62 }, { color: COL.r2, flow: false });
      });
    } else if (kind === 'reflect-abc') {
      seg(g, { x: 60, y: 200 }, { x: 360, y: 200 }, { color: COL.mirror, width: 6 }); hatch(g, { x: 60, y: 200 }, { x: 360, y: 200 }, 1, COL.hatch, 16, 10);
      var Oo = { x: 210, y: 200 };
      ray(g, { x: 80, y: 60 }, Oo, { color: COL.r1, flow: false }); ray(g, Oo, { x: 340, y: 60 }, { color: COL.r2, flow: false });
      seg(g, Oo, { x: 210, y: 36 }, { color: COL.normal, width: 2.5, dash: '8 6' });
      text(g, 96, 110, 'A', { size: 26 }); text(g, 226, 56, 'B', { size: 26 }); text(g, 326, 110, 'C', { size: 26 });
    } else if (kind === 'points-123') {
      mirrorSym('concave', 350, 260);
      seg(g, { x: 30, y: 120 }, { x: 350, y: 120 }, { color: COL.axis, width: 2 });
      [[90, '1'], [220, '2'], [350, '3']].forEach(function (p) { dot(g, { x: p[0], y: 120 }, 6, '#d81b60'); text(g, p[0] - (p[1] === '3' ? 16 : 0), 150, p[1], { size: 24 }); });
    } else if (/^omi-/.test(kind)) { // object O, mirror M and image I on one line: distances and heights to scale (calculated)
      var om = { 'omi-plane': [null, 14], 'omi-convex': [12, 16], 'omi-concave-near': [-20, 8], 'omi-concave-far': [-7, 20] }[kind];
      var im = om[0] == null ? { v: om[1], m: 1 } : O.mirrorImage(-om[1], om[0]), mx = kind === 'omi-concave-far' ? 330 : 230, sc = 8;
      seg(g, { x: 20, y: 130 }, { x: 400, y: 130 }, { color: COL.axis, width: 2 });
      seg(g, { x: mx, y: 40 }, { x: mx, y: 205 }, { color: COL.mirror, width: 6 }); // drawn flat on purpose: the kind of mirror is the question
      text(g, mx, 230, 'M', { size: 22 });
      var ox = mx - om[1] * sc, ix = mx + im.v * sc, oh = 40;
      arrowShape(g, { x: ox, y: 130 }, { x: ox, y: 130 - oh }, COL.object, false, 6); text(g, ox, 156, 'O', { size: 22, color: COL.object });
      arrowShape(g, { x: ix, y: 130 }, { x: ix, y: 130 - oh * im.m }, COL.image, im.v > 0, 6); text(g, ix, im.m < 0 ? 118 : 156, 'I', { size: 22, color: COL.image });
    } else if (kind === 'angle-40') {
      seg(g, { x: 60, y: 200 }, { x: 360, y: 200 }, { color: COL.mirror, width: 6 }); hatch(g, { x: 60, y: 200 }, { x: 360, y: 200 }, 1, COL.hatch, 16, 10);
      var P0 = { x: 210, y: 200 }, s = { x: -Math.sin(40 * DEG), y: -Math.cos(40 * DEG) }, r = { x: Math.sin(40 * DEG), y: -Math.cos(40 * DEG) };
      ray(g, O.add(P0, O.mul(s, 190)), P0, { color: COL.r1, flow: false }); ray(g, P0, O.add(P0, O.mul(r, 190)), { color: COL.r2, flow: false });
      seg(g, P0, { x: 210, y: 30 }, { color: COL.normal, width: 2.5, dash: '8 6' });
      angleArc(g, P0, { x: 0, y: -1 }, s, 70, COL.r1); text(g, 172, 112, '40°', { size: 20, color: COL.r1 });
      angleArc(g, P0, { x: 1, y: 0 }, r, 60, COL.gold); text(g, 300, 176, '?', { size: 26, color: '#e65100' });
    }
    return svg;
  }

  Sims.lateral = lateral; Sims.letters = letters; Sims.sorter = sorter; Sims.diagram = diagram; Sims.MEDIA = MEDIA;
}(typeof window !== 'undefined' ? window : this));
