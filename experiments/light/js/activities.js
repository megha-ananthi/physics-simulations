/*
 * activities.js — six hands-on activities that are pictures to touch rather than ray diagrams.
 *
 *   puzzle      Three strange things: guess now, check later
 *   sidename    Name the mirror from the side
 *   twomirrors  One toy, two mirrors
 *   waterdrop   A drop of water is a lens
 *   threeglass  Same cap, three glasses
 *   tumbler     Pencil in a glass of water
 *
 * Each kind is registered with Sims.define and has mount(api, pic): it builds its picture inside the div `pic`
 * and returns update(state), which is called on every render. All positions, sizes and captions are calculated,
 * with js/optics.js wherever light is involved. The mirror and lens views come from js/eyeview.js when it is loaded.
 */
(function (root) {
  'use strict';

  var doc = root.document, Sims = root.Sims, O = root.Optics;
  if (!doc || !Sims) { return; }
  var h = Sims._h, H = h.H, S = h.S, clamp = h.clamp, num = h.num, fmt = h.fmt, uid = h.uid, COL = Sims.COL;
  var DEG = Math.PI / 180, F = 15; // the focal length of every curved mirror and lens in these activities, in cm
  var FONT = 'system-ui, -apple-system, "Segoe UI", Roboto, "Noto Sans", Arial, sans-serif';
  var N_WATER = 1.33, N_GLASS = 1.5;

  /* ------------------------------------------------------------------ helpers */

  function smooth(a, b, v) { var t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }
  function mix(a, b, t) { return a + (b - a) * t; }
  function on(el, name, value) { el.classList.toggle(name, !!value); }
  function put(el, html) { if (el._html !== html) { el._html = html; el.innerHTML = html; } }

  /**
   * Measures the picture whenever its size changes and sets the letter sizes to match:
   * --fs for reading text (16 to 28 px) and --fl for key words (18 to 40 px).
   */
  function frame(api, pic, kind, onSize) {
    pic.classList.add('act'); pic.classList.add('act-' + kind);
    on(pic, 'act-stage', api.opts.stage);
    var z = { w: 0, h: 0, dpr: 1, fs: 18, fl: 28 };
    z.measure = function () {
      var w = pic.clientWidth, hh = pic.clientHeight;
      if (!w || !hh || (w === z.w && hh === z.h)) { return false; }
      z.w = w; z.h = hh; z.dpr = Math.min(2.5, root.devicePixelRatio || 1);
      z.fs = clamp(Math.min(w / 38, hh / 19), 16, 28); z.fl = clamp(Math.min(w / 24, hh / 12), 18, 40);
      pic.style.setProperty('--fs', fmt(z.fs, 1) + 'px'); pic.style.setProperty('--fl', fmt(z.fl, 1) + 'px');
      pic.style.setProperty('--gap', fmt(clamp(Math.min(w, hh) / 42, 5, 16), 1) + 'px');
      on(pic, 'act-s', w < 560 || hh < 330); on(pic, 'act-m', w < 900); on(pic, 'act-tall', w < hh * 0.95);
      return true;
    };
    z.measure();
    if (root.ResizeObserver) { new root.ResizeObserver(function () { if (z.measure()) { onSize(); } }).observe(pic); }
    else if (root.addEventListener) { root.addEventListener('resize', function () { if (z.measure()) { onSize(); } }); }
    return z;
  }

  /** A canvas that fills its host. begin() returns { c, w, h } in CSS pixels, or null where canvas is missing. */
  function board(host, cls) {
    var el = H('canvas', { class: 'act-canvas ' + (cls || ''), 'aria-hidden': 'true' }, host), b = { el: el };
    b.begin = function (dpr) {
      if (!root.CanvasRenderingContext2D) { return null; }
      var w = host.clientWidth, hh = host.clientHeight, c = el.getContext('2d');
      if (!c || w < 20 || hh < 20) { return null; }
      var W = Math.round(w * dpr), Hh = Math.round(hh * dpr);
      if (el.width !== W || el.height !== Hh) { el.width = W; el.height = Hh; }
      c.setTransform(dpr, 0, 0, dpr, 0, 0); c.clearRect(0, 0, w, hh);
      return { c: c, w: w, h: hh, dpr: dpr };
    };
    return b;
  }
  function layer(w, hh, dpr) {
    var el = doc.createElement('canvas'); el.width = Math.max(1, Math.round(w * dpr)); el.height = Math.max(1, Math.round(hh * dpr));
    var c = el.getContext('2d'); c.setTransform(dpr, 0, 0, dpr, 0, 0);
    return { el: el, c: c, w: w, h: hh, dpr: dpr };
  }
  function grad(c, x0, y0, x1, y1, stops) {
    var g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g;
  }
  function radial(c, x0, y0, r0, x1, y1, r1, stops) {
    var g = c.createRadialGradient(x0, y0, r0, x1, y1, r1); stops.forEach(function (s) { g.addColorStop(s[0], s[1]); }); return g;
  }
  function rrect(c, x, y, w, hh, r) {
    r = Math.max(0, Math.min(r, w / 2, hh / 2));
    c.beginPath(); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + hh, r); c.arcTo(x + w, y + hh, x, y + hh, r); c.arcTo(x, y + hh, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath();
  }
  function oval(c, x, y, rx, ry) { c.beginPath(); c.ellipse(x, y, Math.max(0.01, rx), Math.max(0.01, ry), 0, 0, Math.PI * 2); }
  /** Dark words with a white edge, so they can be read on any part of the picture. */
  function words(c, str, x, y, size, align, color) {
    c.save(); c.font = '700 ' + fmt(size, 1) + 'px ' + FONT; c.textAlign = align || 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round';
    c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = size * 0.28; c.strokeText(str, x, y); c.fillStyle = color || COL.text; c.fillText(str, x, y); c.restore();
  }

  /**
   * One finger, pen or mouse drags `el`. fn(point, phase) gets the position inside el in CSS pixels.
   * A second pointer (a palm on the board) is ignored until the first one is lifted.
   */
  function dragger(el, fn, can) {
    var id = null;
    function at(e) { var r = el.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top, w: r.width, h: r.height }; }
    function done(e) { if (id === null || e.pointerId !== id) { return; } id = null; el.classList.remove('act-held'); fn(at(e), 'end'); }
    el.classList.add('act-drag');
    el.addEventListener('pointerdown', function (e) {
      if (id !== null || (e.button != null && e.button > 0) || (can && !can(at(e)))) { return; }
      id = e.pointerId; el.classList.add('act-held');
      try { el.setPointerCapture(id); } catch (ignore) { /* not supported: fine */ }
      e.preventDefault(); fn(at(e), 'start');
    });
    el.addEventListener('pointermove', function (e) { if (id !== null && e.pointerId === id) { e.preventDefault(); fn(at(e), 'move'); } });
    el.addEventListener('pointerup', done); el.addEventListener('pointercancel', done); el.addEventListener('lostpointercapture', done);
  }
  /** The arrow keys on a drag handle. fn(dx, dy) in steps of 1 (5 with Shift). */
  function arrows(el, fn) {
    el.addEventListener('keydown', function (e) {
      var d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
      if (!d) { return; }
      e.preventDefault(); e.stopPropagation(); var k = e.shiftKey ? 5 : 1; fn(d[0] * k, d[1] * k);
    });
  }
  function button(host, cls, html, fn) {
    var b = H('button', { type: 'button', class: 'act-btn ' + (cls || '') }, host, html);
    b.addEventListener('click', fn); return b;
  }
  /** What the eye sees in a mirror or through a lens. Redrawn only when the numbers change. */
  function eye(host) {
    var v = root.EyeView ? root.EyeView.create(host) : null, last = '';
    return function (spec) {
      if (!v) { return; }
      var key = [spec.kind, spec.f, fmt(spec.d, 2), spec.object, spec.frame].join();
      if (key !== last) { last = key; v.draw(spec); }
    };
  }

  function imageOf(kind, d) { // kind: concave | convex | plane (mirrors), Lconvex | Lconcave | Lplate (lenses)
    if (kind === 'plane' || kind === 'Lplate') { return { v: d, m: 1, atInfinity: false }; }
    return kind.charAt(0) === 'L' ? O.lensImage(-d, kind === 'Lconvex' ? F : -F) : O.mirrorImage(-d, kind === 'concave' ? -F : F);
  }
  /** "upright, bigger" and so on, from the mirror or lens formula. */
  function say(res) {
    if (res.atInfinity || Math.abs(res.m) > 7) { return 'a big blur'; }
    var a = Math.abs(res.m);
    return (res.m > 0 ? 'upright, ' : 'upside down, ') + (Math.abs(a - 1) <= 0.03 ? 'same size' : (a > 1 ? 'bigger' : 'smaller'));
  }
  function cap2(res) { return say(res).split(', ').map(function (t, i, l) { return '<span>' + t + (i < l.length - 1 ? ',' : '') + '</span>'; }).join(' '); }
  function mood(res) { return res.atInfinity || Math.abs(res.m) > 7 ? 'blur' : (res.m > 0 ? 'up' : 'down'); }
  var FAR = [['Close', function (st) { st.d = 6; }], ['A little away', function (st) { st.d = 25; }], ['Far', function (st) { st.d = 60; }]];

  /* ================================================================== 1. three strange things */

  var SHAPES = [['plane', 'Flat'], ['in', 'Curved in'], ['out', 'Curved out']];
  var PUZZLES = [
    { id: 'mirrors', key: 'g1', name: 'Big face, tiny face', ask: 'Two mirrors, one toy. What shape is the mirror with the <b>big</b> face?', opts: SHAPES,
      ans: 'Curved in: a <b>concave</b> mirror. The tiny face is in a <b>convex</b> mirror. It curves out.' },
    { id: 'car', key: 'g2', name: 'Words on a car mirror', ask: '“Objects in mirror are closer than they appear.” What shape is this mirror?', opts: SHAPES,
      ans: 'Curved out: a <b>convex</b> mirror. Cars look smaller in it, so they seem farther away than they are.' },
    { id: 'glasses', key: 'g3', name: 'A line on the glasses', ask: 'Why is there a curved line on these reading glasses?', opts: [['two', 'Two lenses in one'], ['crack', 'A crack'], ['style', 'Only for style']],
      ans: '<b>Two lenses</b> in one. Look through the top to see far. Look through the bottom to read.' }
  ];

  function carMirror(host) {
    var a = uid(), b = uid(), c = uid(), g = uid(), clip = uid();
    H('div', { class: 'act-art' }, host, '<svg viewBox="0 0 320 240" role="img" aria-label="The side mirror of a car. It shows a small car on the road behind."><defs>' +
      '<linearGradient id="' + a + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8fc7f3"/><stop offset="1" stop-color="#eaf6ff"/></linearGradient>' +
      '<linearGradient id="' + b + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#e5574a"/><stop offset="0.5" stop-color="#c62828"/><stop offset="1" stop-color="#7f1414"/></linearGradient>' +
      '<linearGradient id="' + c + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8b959e"/><stop offset="1" stop-color="#5b646c"/></linearGradient>' +
      '<linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.55"/><stop offset="0.35" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#0b2540" stop-opacity="0.22"/></linearGradient>' +
      '<clipPath id="' + clip + '"><path d="M52,46 Q160,26 268,44 Q290,48 288,72 Q286,130 262,172 Q252,188 230,190 Q140,196 76,184 Q56,180 50,160 Q38,110 40,64 Q41,49 52,46 Z"/></clipPath></defs>' +
      '<path d="M4,150 L56,136 L64,186 L4,208 Z" fill="#8e1a1a"/><path d="M4,150 L56,136 L57,144 L4,159 Z" fill="#e98b82"/>' +
      '<path d="M40,30 Q160,4 284,28 Q312,34 308,72 Q304,142 274,190 Q260,208 232,209 Q136,216 66,202 Q40,196 34,166 Q22,112 24,58 Q25,34 40,30 Z" fill="url(#' + b + ')"/>' +
      '<path d="M44,34 Q160,12 280,33" fill="none" stroke="#fff" stroke-opacity="0.55" stroke-width="5" stroke-linecap="round"/>' +
      '<path d="M52,46 Q160,26 268,44 Q290,48 288,72 Q286,130 262,172 Q252,188 230,190 Q140,196 76,184 Q56,180 50,160 Q38,110 40,64 Q41,49 52,46 Z" fill="#1c1c22" stroke="#1c1c22" stroke-width="9"/>' +
      '<g clip-path="url(#' + clip + ')"><rect x="30" y="20" width="270" height="180" fill="url(#' + a + ')"/>' +
      '<path d="M30,98 Q80,70 130,92 Q180,68 224,90 Q262,76 300,96 V120 H30 Z" fill="#7fae86"/><path d="M30,106 Q160,90 300,106 V200 H30 Z" fill="#a8cf84"/>' +
      '<path d="M146,103 Q160,101 174,103 L276,200 H64 Z" fill="url(#' + c + ')"/><path d="M160,106 V114 M160,122 V136 M160,148 V170" stroke="#fff" stroke-width="3.4" opacity="0.95"/>' +
      '<path d="M146,103 L64,200 M174,103 L276,200" stroke="#fff" stroke-width="2.4" opacity="0.8"/>' +
      '<g fill="#4d7f4a"><circle cx="92" cy="92" r="12"/><circle cx="106" cy="96" r="9"/><circle cx="234" cy="94" r="13"/><circle cx="250" cy="100" r="9"/></g>' +
      '<g><ellipse cx="184" cy="149" rx="21" ry="4" fill="#23282d" opacity="0.45"/><path d="M164,136 Q165,129 171,128 L175,118 Q176,115 180,115 H190 Q194,115 195,118 L199,128 Q204,129 205,136 V146 H164 Z" fill="#1565c0"/><path d="M174,128 L178,119 H192 L196,128 Z" fill="#cfeaff"/><rect x="166" y="143" width="7" height="7" rx="2" fill="#16222e"/><rect x="196" y="143" width="7" height="7" rx="2" fill="#16222e"/><circle cx="169" cy="135" r="2.8" fill="#fff6c2"/><circle cx="200" cy="135" r="2.8" fill="#fff6c2"/><rect x="178" y="136" width="13" height="4" rx="1" fill="#0b3a75"/></g>' +
      '<path d="M30,20 H62 Q50,110 72,200 H30 Z" fill="#c62828"/><path d="M62,20 Q50,110 72,200" fill="none" stroke="#fff" stroke-opacity="0.6" stroke-width="3"/>' +
      '<rect x="30" y="20" width="270" height="180" fill="url(#' + g + ')"/>' +
      '<g font-family="Arial, sans-serif" font-weight="700" font-size="11.4" text-anchor="middle" fill="#fff" stroke="#16222e" stroke-width="2.6" paint-order="stroke" stroke-linejoin="round" letter-spacing="0.5"><text x="162" y="165">OBJECTS IN MIRROR ARE</text><text x="158" y="180">CLOSER THAN THEY APPEAR</text></g></g></svg>');
  }

  function readingGlasses(host) {
    var L = uid(), R = uid(), sl = uid(), sr = uid(), g = uid(), sky = uid();
    var rows = ['the boat sailed past an island and a gull rode the wind', 'home while small waves drew thin lines along the sand', 'at noon the harbour fell asleep and only the old clock', 'on the hill kept counting slow and quiet hours until'];
    var lens = 'c-2,-34 16,-46 50,-46 c36,0 56,10 56,42 c0,40 -22,62 -56,62 c-32,0 -48,-22 -50,-58 z';
    var page = rows.map(function (t, i) { return '<text x="14" y="' + (145 + i * 24) + '" font-size="12" textLength="292">' + t + '</text>'; }).join(''), G = 1.65;
    var lx = 38, rx = 176, top = 116, line = 'c22,-20 58,-20 84,0'; // where each lens starts, and the curved line across it
    function seg(x) { return 'M' + (x - 4) + ',142 Q' + (x + 52) + ',112 ' + (x + 112) + ',142 V200 H' + (x - 4) + ' Z'; }
    H('div', { class: 'act-art' }, host, '<svg viewBox="0 0 320 240" role="img" aria-label="Reading glasses above an open page. A curved line crosses the lower part of each lens."><defs>' +
      '<clipPath id="' + L + '"><path d="M' + lx + ',' + top + ' ' + lens + '"/></clipPath><clipPath id="' + R + '"><path d="M' + rx + ',' + top + ' ' + lens + '"/></clipPath>' +
      '<clipPath id="' + sl + '"><path d="' + seg(lx) + '"/></clipPath><clipPath id="' + sr + '"><path d="' + seg(rx) + '"/></clipPath>' +
      '<linearGradient id="' + g + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff" stop-opacity="0.75"/><stop offset="0.4" stop-color="#d9f0ff" stop-opacity="0.12"/><stop offset="1" stop-color="#7cc4ee" stop-opacity="0.35"/></linearGradient>' +
      '<linearGradient id="' + sky + '" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#bfe1fb"/><stop offset="1" stop-color="#f3faff"/></linearGradient></defs>' +
      '<rect width="320" height="122" rx="10" fill="url(#' + sky + ')"/><path d="M0,122 L46,78 L84,106 L132,58 L190,112 L232,82 L276,108 L320,86 V126 H0 Z" fill="#9cc3a4"/><path d="M132,58 L148,73 L136,76 L128,72 L119,72 Z" fill="#fff"/>' +
      '<path d="M0,122 H320 V230 Q320,240 310,240 H10 Q0,240 0,230 Z" fill="#fffdf4"/><path d="M0,122 H320" stroke="#c9bd9a" stroke-width="3"/>' +
      '<g font-family="Georgia, serif" fill="#33302a" >' + page + '</g>' +
      [[lx, L, sl], [rx, R, sr]].map(function (q) {
        return '<g clip-path="url(#' + q[1] + ')"><rect x="' + (q[0] - 6) + '" y="60" width="120" height="130" fill="#f4fbff" fill-opacity="0.35"/><g clip-path="url(#' + q[2] + ')"><rect x="' + (q[0] - 6) + '" y="118" width="124" height="80" fill="#fffef8"/><g font-family="Georgia, serif" fill="#14110b" font-weight="600" transform="translate(' + fmt((q[0] + 53) * (1 - G), 1) + ',' + fmt(128 * (1 - G), 1) + ') scale(' + G + ')">' + page + '</g></g>' +
          '<rect x="' + (q[0] - 6) + '" y="60" width="120" height="130" fill="url(#' + g + ')"/><path d="M' + (q[0] - 4) + ',142 Q' + (q[0] + 52) + ',112 ' + (q[0] + 112) + ',142" fill="none" stroke="#fff" stroke-width="7"/><path d="M' + (q[0] - 4) + ',142 Q' + (q[0] + 52) + ',112 ' + (q[0] + 112) + ',142" fill="none" stroke="#d81b60" stroke-width="3.6"/></g>' +
          '<path d="M' + q[0] + ',' + top + ' ' + lens + '" fill="none" stroke="#3d2352" stroke-width="8"/><path d="M' + (q[0] + 8) + ',88 q12,-12 38,-12" fill="none" stroke="#b79ad0" stroke-width="3" stroke-linecap="round"/>';
      }).join('') +
      '<path d="M144,104 Q160,88 176,104" fill="none" stroke="#3d2352" stroke-width="8" stroke-linecap="round"/><path d="M38,104 L10,84 M282,104 L310,84" stroke="#3d2352" stroke-width="9" stroke-linecap="round"/></svg>');
  }

  Sims.define('puzzle', {
    title: 'Three strange things',
    hint: 'Tap a picture to make it large. Make a guess. We will check it later.',
    hasLabels: false, animated: false, dock: ['open', 'reset'],
    defaults: function () { return { open: 'none', g1: '', g2: '', g3: '', answers: false }; },
    normalize: function (st) { if (!PUZZLES.some(function (p) { return p.id === st.open; })) { st.open = 'none'; } },
    controls: function () {
      return [
        { type: 'choice', key: 'open', label: 'Look at', options: [['none', 'All three']].concat(PUZZLES.map(function (p, i) { return [p.id, String(i + 1)]; })) },
        { type: 'button', id: 'answers', label: 'Show the answers', dynLabel: function (st) { return st.answers ? 'Hide the answers' : 'Show the answers'; }, action: function (st) { st.answers = !st.answers; } }
      ];
    },
    guesses: function (st) { return PUZZLES.filter(function (p) { return st[p.key]; }).length; },
    big: function (st) {
      var n = this.guesses(st);
      return st.answers ? [['Answers', 'are on the cards', 'obj']] : [['Your guesses', n + ' of 3', 'obj'], [n < 3 ? 'Tap a picture' : 'Keep them', n < 3 ? 'and make a guess' : 'we will check later', 'img']];
    },
    readout: function (st) {
      if (!st.answers) { return '<p class="verdict mid">There is no right or wrong yet. Keep your guesses. We will check them later.</p>'; }
      return PUZZLES.map(function (p) { return '<p class="verdict good"><b>' + p.name + '.</b> ' + p.ans + '</p>'; }).join('');
    },
    mount: function (api, pic) {
      var views = [];
      var box = H('div', { class: 'act-cards' }, pic);
      var cards = PUZZLES.map(function (p, i) {
        var card = H('div', { class: 'act-card act-card-' + p.id }, box);
        var face = H('button', { type: 'button', class: 'act-face', 'aria-expanded': 'false' }, card), art = H('span', { class: 'act-pic' }, face);
        face.addEventListener('click', function () { api.set({ open: api.state.open === p.id ? 'none' : p.id }); });
        if (p.id === 'mirrors') {
          [[F, 'big'], [-F, 'tiny']].forEach(function (m) { views.push([eye(H('span', { class: 'act-eye' }, art)), { kind: 'mirror', f: m[0], d: m[1] === 'big' ? 7 : 24, object: 'toy', frame: 'auto' }]); });
        } else if (p.id === 'car') { carMirror(art); } else { readingGlasses(art); }
        H('span', { class: 'act-name' }, face, '<span class="act-num">' + (i + 1) + '</span> <span>' + p.name + '</span>');
        var side = H('div', { class: 'act-side' }, card);
        H('p', { class: 'act-ask' }, side, p.ask);
        var row = H('div', { class: 'act-guess', role: 'group', 'aria-label': 'Your guess' }, side), btns = p.opts.map(function (o) {
          return [o[0], button(row, '', o[1], function () { var t = {}; t[p.key] = o[0]; api.set(t); })];
        });
        return { p: p, card: card, face: face, row: row, btns: btns, note: H('p', { class: 'act-note', 'aria-live': 'polite' }, side), tag: H('span', { class: 'act-tag' }, face) };
      });
      var back = button(pic, 'act-back', '✕', function () { var id = api.state.open; api.set({ open: 'none' }); cards.forEach(function (c) { if (c.p.id === id) { c.face.focus(); } }); });
      back.setAttribute('aria-label', 'Back to all three');
      frame(api, pic, 'puzzle', function () { /* the layout is done by the style sheet */ });
      return function (st) {
        on(pic, 'act-one', st.open !== 'none'); back.hidden = st.open === 'none'; on(pic, 'act-told', st.answers);
        views.forEach(function (v) { v[0](v[1]); });
        cards.forEach(function (c) {
          var open = st.open === c.p.id, g = st[c.p.key], mine = c.p.opts.filter(function (o) { return o[0] === g; })[0];
          on(c.card, 'open', open); c.card.hidden = st.open !== 'none' && !open; c.face.setAttribute('aria-expanded', open ? 'true' : 'false');
          c.btns.forEach(function (b) { on(b[1], 'on', b[0] === g); b[1].setAttribute('aria-pressed', b[0] === g ? 'true' : 'false'); });
          c.row.hidden = !!st.answers;
          put(c.note, st.answers ? c.p.ans + (mine ? '<br><span class="act-mine">My guess was: ' + mine[1].toLowerCase() + '.</span>' : '') : (g ? 'Keep your guess. We will check it later.' : '')); on(c.note, 'act-good', st.answers);
          put(c.tag, mine ? 'My guess: ' + mine[1].toLowerCase() : 'What do you think?'); on(c.tag, 'on', mine);
        });
      };
    }
  });

  /* ================================================================== 2. name the mirror from the side */

  var REASON = {
    concave: 'The shiny side curves <b>inwards</b>, like a bowl.',
    convex: 'The shiny side bulges <b>outwards</b>, like a hill.',
    plane: 'The shiny side is <b>flat</b>. It does not curve at all.'
  };
  var MIRRORS = ['concave', 'convex', 'plane'], TILTS = ['0', '-24', '24', '-12', '12'];
  function pickFrom(list, not) { var l = list.filter(function (x) { return x !== not; }); return l[Math.floor(Math.random() * l.length)]; }

  /**
   * Draws a round mirror held on a stand. γ is the angle between the line of sight and the axis of the mirror:
   * 0° = face-on (the shape cannot be seen), 90° = edge-on. The mirror is a cap of a sphere. A ring of the cap with
   * radius r is seen as an ellipse r × r·cos γ, moved by z(r)·sin γ along the axis, so the outline of the cap is the
   * union of all its rings. Close to edge-on the cut shape of the glass is faded in, with hatching on the back.
   */
  function sideMirror(k, st, z) {
    var c = k.c, W = k.w, Hh = k.h, low = st.low / 100, gam = 90 * low * DEG, cg = Math.cos(gam), sg = Math.sin(gam), sinE = cg, cosE = sg;
    var A = Math.min(W * 0.28, Hh * 0.42), T = 0.075 * A, rimA = 40 * DEG, R = A / Math.sin(rimA), sag = R * (1 - Math.cos(rimA));
    var sign = st.type === 'concave' ? 1 : (st.type === 'convex' ? -1 : 0), tilt = parseFloat(st.tilt) * DEG;
    if (!sign) { T = 0.1 * A; }
    function s(r) { return R - Math.sqrt(R * R - r * r); }
    function zf(r) { return sign * (s(r) - sag / 2); }
    var cx = W * (W > 560 ? 0.54 : 0.5), cy = Hh * mix(0.5, 0.42, low), stand = Hh * 0.43, by = cy + stand * cosE;
    // wall and table: the table fills the view from above and shrinks to its edge at table level
    c.fillStyle = grad(c, 0, 0, 0, Hh, [[0, '#f4f9fd'], [1, '#e3eef6']]); c.fillRect(0, 0, W, Hh);
    var dep = Math.max(W, Hh) * 0.75 * sinE, ty = by - dep, th = Hh * 0.075 * cosE;
    c.fillStyle = grad(c, 0, ty, 0, by + dep, [[0, '#f2dfc2'], [1, '#e3c79d']]); c.fillRect(0, ty, W, 2 * dep + 1);
    c.strokeStyle = 'rgba(150,105,55,0.16)'; c.lineWidth = 1.5;
    for (var i = -7; i <= 7; i++) { var gy = by + dep * i / 7; c.beginPath(); c.moveTo(0, gy); c.bezierCurveTo(W * 0.3, gy + 6 * sinE, W * 0.6, gy - 7 * sinE, W, gy + 2 * sinE); c.stroke(); }
    if (th > 0.5) { c.fillStyle = grad(c, 0, by + dep, 0, by + dep + th, [[0, '#c79f6b'], [1, '#9c7444']]); c.fillRect(0, by + dep, W, th); c.fillStyle = 'rgba(16,36,63,0.07)'; c.fillRect(0, by + dep + th, W, Hh); }
    // shadow of the mirror on the table, then the stand
    oval(c, cx + A * 0.12, by + A * 0.08 * sinE, A * 1.04, Math.max(3, A * 1.04 * sinE)); c.fillStyle = 'rgba(70,45,15,' + fmt(mix(0.2, 0.12, low), 2) + ')'; c.fill();
    var br = A * 0.32, bh = A * 0.09 * cosE;
    var ax = -Math.sin(-tilt), ay = -Math.cos(tilt); // the axis of the mirror on the screen
    var vb = (zf(0) - T) * sg, joint = { x: cx + ax * vb, y: cy + ay * vb };
    c.fillStyle = '#37474f'; oval(c, cx, by, br, br * sinE + 0.5); c.fill(); c.fillRect(cx - br, by - bh, 2 * br, bh);
    c.fillStyle = grad(c, cx - br, 0, cx + br, 0, [[0, '#607d8b'], [0.4, '#90a4ae'], [1, '#546e7a']]); oval(c, cx, by - bh, br, Math.max(1, br * sinE)); c.fill();
    c.lineCap = 'round'; c.lineWidth = A * 0.075; c.strokeStyle = '#546e7a'; c.beginPath(); c.moveTo(cx, by - bh); c.lineTo(joint.x, joint.y); c.stroke();
    c.lineWidth = A * 0.025; c.strokeStyle = 'rgba(255,255,255,0.6)'; c.beginPath(); c.moveTo(cx - A * 0.012, by - bh); c.lineTo(joint.x - A * 0.012, joint.y); c.stroke();

    var cut = smooth(0.72, 0.95, low);
    c.save(); c.translate(cx, cy); c.rotate(tilt);
    function ring(r, zz) { c.moveTo(r, -zz * sg); c.ellipse(0, -zz * sg, r, Math.max(0.02, r * cg), 0, 0, Math.PI * 2); }
    function body(shift) { // the outline of a cap: all its rings together
      c.beginPath(); for (var q = 1; q <= 28; q++) { var r = A * Math.sin(q / 28 * Math.PI / 2); ring(r, zf(r) + shift); }
    }
    c.globalAlpha = 1 - 0.84 * cut;
    body(-T); c.fillStyle = grad(c, -A, 0, A, 0, [[0, '#546e7a'], [0.45, '#90a4ae'], [1, '#455a64']]); c.fill();
    // the glass rim
    c.beginPath(); for (var q = 0; q <= 8; q++) { ring(A, zf(A) - T * q / 8); }
    c.rect(-A, -zf(A) * sg, 2 * A, T * sg);
    c.fillStyle = grad(c, -A, 0, A, 0, [[0, '#3f8f83'], [0.3, '#a5d8cf'], [0.6, '#6bb3a7'], [1, '#2f766b']]); c.fill();
    // the shiny face: the same soft sky and window light for every shape, so the front view gives nothing away
    c.save(); c.beginPath(); ring(A, zf(A)); if (sign < 0) { body(0); }
    c.fillStyle = grad(c, -A * 0.7, -A * cg - 1, A * 0.7, A * cg + 1, [[0, '#ffffff'], [0.35, '#dce9f2'], [0.7, '#b3c8d6'], [1, '#d8e6ef']]); c.fill(); c.clip();
    c.fillStyle = 'rgba(255,255,255,0.75)'; c.save(); c.translate(0, -zf(0) * sg); c.scale(1, Math.max(0.05, cg)); c.rotate(-0.6);
    c.fillRect(-A * 0.42, -A * 1.2, A * 0.26, A * 2.4); c.fillRect(-A * 0.08, -A * 1.2, A * 0.09, A * 2.4); c.restore();
    c.restore();
    c.lineWidth = Math.max(1.5, A * 0.014); c.strokeStyle = 'rgba(38,95,86,0.8)'; c.beginPath(); ring(A, zf(A)); c.stroke();
    c.globalAlpha = 1;
    if (cut > 0.01) { // the shape of the edge
      c.globalAlpha = cut; var pts = [], n = 48;
      for (i = -n; i <= n; i++) { var x = A * i / n; pts.push([x, -zf(Math.abs(x)) * sg]); }
      c.lineJoin = 'round';
      c.beginPath(); pts.forEach(function (p, j) { if (j) { c.lineTo(p[0], p[1]); } else { c.moveTo(p[0], p[1]); } });
      pts.slice().reverse().forEach(function (p) { c.lineTo(p[0], p[1] + T * sg); }); c.closePath();
      c.fillStyle = grad(c, -A, 0, A, 0, [[0, '#6fbcb0'], [0.4, '#c5ebe4'], [1, '#58a598']]); c.fill();
      c.strokeStyle = COL.hatch; c.lineWidth = Math.max(2, A * 0.018); c.beginPath(); // hatching: the back
      for (i = 2; i < pts.length - 1; i += Math.max(4, Math.round(n * 13 / A))) { c.moveTo(pts[i][0], pts[i][1] + T * sg); c.lineTo(pts[i][0] - A * 0.055, pts[i][1] + T * sg + A * 0.085); } c.stroke();
      function edge(dy, col, w) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); pts.forEach(function (p, j) { if (j) { c.lineTo(p[0], p[1] + dy); } else { c.moveTo(p[0], p[1] + dy); } }); c.stroke(); }
      edge(T * sg, '#37474f', Math.max(2, A * 0.02)); edge(0, '#0d47a1', Math.max(4, A * 0.042)); edge(-A * 0.008, '#bbdefb', Math.max(1.5, A * 0.014));
      c.globalAlpha = 1;
    }
    c.restore();
    if (low > 0.85) {
      c.globalAlpha = smooth(0.85, 0.97, low); var fs = z.fs * 0.95, up = A * 0.24 + fs, dn = A * (sign < 0 ? 0.1 : 0.34) + fs;
      if (!sign) { up = A * 0.1 + fs; dn = A * 0.26 + fs; }
      words(c, 'shiny side', cx + ax * up, cy + ay * up, fs, 'center', '#0d47a1');
      words(c, 'back', cx - ax * dn + A * 0.36, cy - ay * dn, fs, 'left', '#455a64'); c.globalAlpha = 1;
    }
  }

  Sims.define('sidename', {
    title: 'Name the mirror from the side',
    hint: 'From the front you cannot tell the shape. Lower your eye to the table and look at the edge. Then name the mirror.',
    hasLabels: false, animated: false, dock: ['low', 'sweep', 'another'],
    defaults: function () { return { low: 0, type: pickFrom(MIRRORS.slice(0, 2)), tilt: pickFrom(TILTS), pick: '', score: [0, 0], msg: '' }; },
    normalize: function (st) { st.low = clamp(st.low, 0, 100); if (!Array.isArray(st.score)) { st.score = [0, 0]; } },
    sweep: function () { return { key: 'low', from: 0, to: 100, secs: 5 }; },
    next: function (st) { return { type: pickFrom(MIRRORS, st.type), tilt: pickFrom(TILTS, st.tilt), pick: '', msg: '' }; },
    controls: function () {
      var self = this;
      return [
        { type: 'range', key: 'low', label: 'Lower your eye', min: 0, max: 100, step: 1, show: function (st) { return st.low < 8 ? 'looking from the front' : (st.low > 92 ? 'at the edge' : num(st.low, 0) + '%'); } },
        { type: 'button', id: 'another', label: 'Next mirror', cls: 'btn-primary', action: function (st) { var n = self.next(st), k; for (k in n) { st[k] = n[k]; } st.low = 0; } }
      ];
    },
    big: function (st) {
      var a = st.pick ? ['This mirror is', st.type, 'img'] : ['This mirror is', st.low > 80 ? 'which shape?' : '?', 'img'];
      return st.score[1] ? [a, ['Score', st.score[0] + ' of ' + st.score[1], 'obj']] : [a];
    },
    readout: function (st) {
      if (!st.pick) { return '<p class="verdict mid">Lower your eye until you see the edge. The slanting lines mark the back. Look at the other side, the shiny one.</p>'; }
      return '<p class="verdict good">This is a <b>' + st.type + '</b> mirror. ' + REASON[st.type] + ' The slanting lines mark the back.</p>';
    },
    mount: function (api, pic) {
      var cfg = this, view = H('div', { class: 'act-view' }, pic), b = board(view), last = '';
      // a small picture of where your eye is
      var ins = S('svg', { class: 'act-eyepath', viewBox: '0 0 200 190', role: 'slider', tabindex: 0, 'aria-label': 'Your eye. Drag it down to the table.', 'aria-valuemin': 0, 'aria-valuemax': 100 }, view);
      S('rect', { x: 2, y: 2, width: 196, height: 186, rx: 16, fill: '#ffffff', 'fill-opacity': 0.94, stroke: '#cfd8dc', 'stroke-width': 2 }, ins);
      S('path', { d: 'M12,154 H188', stroke: '#b98d55', 'stroke-width': 8, 'stroke-linecap': 'round' }, ins);
      S('path', { d: 'M140,150 V138', stroke: '#546e7a', 'stroke-width': 6 }, ins); S('ellipse', { cx: 140, cy: 134, rx: 30, ry: 6, fill: '#b3c8d6', stroke: '#546e7a', 'stroke-width': 2.5 }, ins);
      S('path', { d: 'M140,32 A104,104 0 0 0 36,134', fill: 'none', stroke: '#90a4ae', 'stroke-width': 4, 'stroke-dasharray': '3 9', 'stroke-linecap': 'round' }, ins);
      S('text', { x: 100, y: 180, 'text-anchor': 'middle', 'font-size': 19, 'font-weight': 700, fill: COL.text }, ins, 'your eye');
      var sight = S('line', { stroke: COL.gold, 'stroke-width': 3.5, 'stroke-dasharray': '7 7' }, ins), eg = S('g', { class: 'act-eyeball' }, ins), er = S('g', {}, eg);
      S('circle', { r: 29, fill: '#fff8e1', stroke: COL.gold, 'stroke-width': 4 }, eg).parentNode.insertBefore(eg.lastChild, er);
      h.eyeIcon(er, { x: 0, y: 0 }, true);
      function lower(v) { api.touch(); api.set({ low: clamp(Math.round(v), 0, 100) }); }
      dragger(ins, function (p) { var x = p.x / p.w * 200, y = p.y / p.h * 190; lower(100 - Math.atan2(134 - y, 140 - x) / DEG / 0.9); });
      arrows(ins, function (dx, dy) { lower(api.state.low + (dy - dx) * 5); });
      var y0 = 0, l0 = 0;
      dragger(b.el, function (p, ph) { if (ph === 'start') { y0 = p.y; l0 = api.state.low; } else if (ph === 'move') { lower(l0 + (p.y - y0) / p.h * 130); } });

      var bar = H('div', { class: 'act-bar' }, pic), ask = H('p', { class: 'act-ask' }, bar), row = H('div', { class: 'act-row', role: 'group', 'aria-label': 'Name the mirror' }, bar);
      var names = MIRRORS.map(function (m) {
        return button(row, 'act-big', m.charAt(0).toUpperCase() + m.slice(1), function () {
          var st = api.state; if (st.pick) { return; }
          if (st.low < 85) { api.set({ msg: 'early' }); return; }
          api.set({ pick: m, msg: '', score: [st.score[0] + (m === st.type ? 1 : 0), st.score[1] + 1] }); more.focus();
        });
      });
      var more = button(bar, 'act-big act-go', 'Next mirror ▶', function () { var n = cfg.next(api.state); api.touch(); n.low = 0; api.set(n); names[0].focus(); });
      var z = frame(api, pic, 'sidename', function () { last = ''; if (!fresh) { draw(api.state); } });
      function draw(st) {
        var key = [st.type, st.tilt, fmt(st.low, 1), z.w, z.h, view.clientHeight].join();
        if (key === last) { return; } last = key;
        var k = b.begin(z.dpr); if (k) { sideMirror(k, st, z); }
        var a = st.low * 0.9 * DEG, ex = 140 - 104 * Math.sin(a), ey = 134 - 102 * Math.cos(a), ang = Math.atan2(130 - ey, 140 - ex) / DEG;
        eg.setAttribute('transform', 'translate(' + fmt(ex, 1) + ',' + fmt(ey, 1) + ') scale(0.8)'); er.setAttribute('transform', 'rotate(' + fmt(ang, 1) + ')');
        ['x1', 'y1', 'x2', 'y2'].forEach(function (n, i) { sight.setAttribute(n, fmt([ex, ey, 140, 130][i], 1)); });
        ins.setAttribute('aria-valuenow', Math.round(st.low));
      }
      var who = null, fresh = false; // a new mirror is always shown from the front first, also while the eye glides back up
      return function (st) {
        var id = st.type + st.tilt, good = st.pick === st.type;
        if (id !== who) { fresh = who !== null && api.moving && api.moving(); who = id; }
        if (fresh && !api.moving()) { fresh = false; }
        put(ask, st.pick ? (good ? '<b>Yes, ' + st.type + '.</b> ' : '<b>Not this time. It is ' + st.type + '.</b> ') + REASON[st.type]
          : (st.low >= 85 ? 'Look at the <b>shiny side</b>. Which mirror is it?' : (st.msg === 'early' ? 'You cannot see the edge yet. <b>Lower your eye</b> first.' : 'Which mirror is it? <b>Lower your eye</b> to see the edge.')));
        on(bar, 'act-good', st.pick && good); on(bar, 'act-off', st.pick && !good); on(bar, 'act-wait', !st.pick && st.low < 85);
        row.hidden = !!st.pick; more.hidden = !st.pick;
        draw(fresh ? { type: st.type, tilt: st.tilt, low: 0 } : st);
      };
    }
  });

  /* ================================================================== 3. one toy, two mirrors */

  /** The table seen from above, to scale: the mirrors stand side by side on the left, the toy moves along a ruler. */
  function track(host, api, max) {
    var svg = S('svg', { class: 'act-track', role: 'slider', tabindex: 0, 'aria-label': 'The toy. Drag it to change the distance.', 'aria-valuemin': 4, 'aria-valuemax': max }, host), last = '', x0 = 0, k = 1;
    function to(d) { api.touch(); api.set({ d: clamp(Math.round(d * 2) / 2, 4, max) }); }
    dragger(svg, function (p) { to((p.x - x0) / k); });
    arrows(svg, function (dx, dy) { to(api.state.d + (dx - dy)); });
    return function (d, kinds, fs) {
      var w = host.clientWidth || 800, hh = host.clientHeight || 70, key = [fmt(d, 2), kinds.join(), w, hh].join();
      if (key === last) { return; } last = key;
      while (svg.firstChild) { svg.removeChild(svg.firstChild); }
      svg.setAttribute('viewBox', '0 0 ' + w + ' ' + hh); svg.setAttribute('aria-valuenow', num(d, 1)); svg.setAttribute('aria-valuetext', num(d, 1) + ' centimetres from the mirrors');
      var small = hh < 60, base = hh - (small ? 7 : fs * 0.95), mid = base * 0.52, i;
      x0 = Math.max(26, hh * 0.42); k = (w - x0 - Math.max(24, hh * 0.45)) / max;
      S('rect', { x: 0, y: 0, width: w, height: base, rx: 10, fill: '#f6e8d2' }, svg);
      for (i = 0; i <= max; i += 5) {
        var tx = x0 + i * k; S('line', { x1: tx, y1: base, x2: tx, y2: base - (i % 10 ? 5 : 9), stroke: '#8d6e4a', 'stroke-width': 2 }, svg);
        if (!small && i % 20 === 0 && i) { S('text', { x: tx, y: hh - 3, 'font-size': fmt(clamp(fs * 0.72, 14, 18), 1), 'text-anchor': 'middle', fill: '#4a5b6a', 'font-weight': 600 }, svg, i + ' cm'); }
      }
      var n = kinds.length, each = (base - 4) / n, th = Math.min(7, each * 0.2); // the mirrors, shiny side to the right
      kinds.forEach(function (m, j) {
        var y1 = 2 + j * each + th, y2 = y1 + each - 2 * th, b = (m === 'plane' ? 0 : (m === 'concave' ? -1 : 1)) * each * 0.45, ym = fmt((y1 + y2) / 2, 1);
        [[-th * 0.55, th, '#455a64'], [0, th * 0.55, '#64b5f6']].forEach(function (q) {
          var xx = x0 - 2 + q[0]; S('path', { d: 'M' + fmt(xx, 1) + ',' + fmt(y1, 1) + ' Q' + fmt(xx + b, 1) + ',' + ym + ' ' + fmt(xx, 1) + ',' + fmt(y2, 1), fill: 'none', stroke: q[2], 'stroke-width': fmt(q[1], 1) }, svg);
        });
      });
      var tx2 = x0 + d * k, r = Math.min(24, base * 0.36), str = num(d, 1) + ' cm', tw = str.length * fs * 0.58;
      S('line', { x1: x0, y1: mid, x2: tx2, y2: mid, stroke: COL.object, 'stroke-width': 3.5, 'stroke-dasharray': '2 7', 'stroke-linecap': 'round' }, svg);
      var g = S('g', { transform: 'translate(' + fmt(tx2, 1) + ',' + fmt(mid, 1) + ')' }, svg);
      S('circle', { r: r + 4, fill: '#ffffff', stroke: COL.object, 'stroke-width': 4 }, g);
      toyIcon(S('g', { transform: 'scale(' + fmt(r / 24, 2) + ')' }, g));
      var inside = d * k > tw + r + 26, lx = inside ? x0 + (d * k - r) / 2 : tx2 + r + 12;
      var t = S('text', { x: fmt(lx, 1), y: fmt(mid + fs * 0.35, 1), 'font-size': fmt(fs, 1), 'font-weight': 800, 'text-anchor': inside ? 'middle' : 'start', fill: '#1b5e20', stroke: '#f6e8d2', 'stroke-width': fmt(fs * 0.35, 1), 'paint-order': 'stroke', 'stroke-linejoin': 'round' }, svg, str);
      t.setAttribute('class', 'act-dist');
    };
  }
  function toyIcon(g) { // the robot of js/eyeview.js, much simplified
    S('path', { d: 'M9,-17 L12,-22', stroke: '#546e7a', 'stroke-width': 2 }, g); S('circle', { cx: 12, cy: -22, r: 2.4, fill: '#ff9800' }, g);
    S('rect', { x: -16, y: -13, width: 32, height: 9, rx: 3, fill: '#ff9800' }, g); S('rect', { x: -13, y: -18, width: 26, height: 19, rx: 5, fill: '#26a69a', stroke: '#00695c', 'stroke-width': 1.6 }, g);
    S('rect', { x: -10, y: -14, width: 20, height: 11, rx: 3.5, fill: '#22314a' }, g); S('circle', { cx: -4.5, cy: -9, r: 2.8, fill: '#fff' }, g); S('circle', { cx: 4.5, cy: -9, r: 2.8, fill: '#fff' }, g);
    S('rect', { x: -10, y: 3, width: 20, height: 14, rx: 4, fill: '#26a69a', stroke: '#00695c', 'stroke-width': 1.6 }, g); S('rect', { x: -5.5, y: 6, width: 11, height: 8, rx: 1.5, fill: '#fff8e1' }, g);
    S('path', { d: 'M-6,20 H-3 M3,20 H6', stroke: '#ef7d00', 'stroke-width': 5, 'stroke-linecap': 'round' }, g);
  }

  Sims.define('twomirrors', {
    title: 'One toy, two mirrors',
    hint: 'The same toy stands in front of a concave mirror and a convex mirror. Move it slowly away from them and compare.',
    hasLabels: false, animated: false, dock: ['d', 'jump', 'sweep', 'plane'],
    defaults: function () { return { d: 6, plane: false }; },
    normalize: function (st) { st.d = clamp(Math.round(st.d * 2) / 2, 4, 80); },
    sweep: function () { return { key: 'd', from: 80, to: 4, secs: 13 }; },
    controls: function () {
      return [
        { type: 'range', key: 'd', label: 'Distance of the toy from the mirrors', min: 4, max: 80, step: 0.5, unit: ' cm' },
        { type: 'presets', id: 'jump', label: 'Put the toy', items: FAR },
        { type: 'check', key: 'plane', label: 'Add a plane mirror' }
      ];
    },
    big: function (st) { return [['Toy', num(st.d, 1) + ' cm away', 'obj'], ['Concave', say(imageOf('concave', st.d)), 'img'], ['Convex', say(imageOf('convex', st.d)), 'r2']]; },
    readout: function (st) {
      var r = imageOf('concave', st.d), m = mood(r), h1 = m === 'blur' ? 'At this distance the concave mirror gives no clear image. This is where the image turns over.'
        : (m === 'up' ? 'The toy is close. The concave mirror shows it upright and bigger.' : 'The toy is farther away. Now the concave mirror shows it upside down. Move it away and the image gets smaller.');
      return '<p class="verdict ' + (m === 'blur' ? 'mid' : 'good') + '">' + h1 + '</p><p class="verdict good">In the convex mirror the toy is always upright and smaller. It never turns upside down.' + (st.plane ? ' In the plane mirror it is always upright and the same size.' : '') + '</p>';
    },
    mount: function (api, pic) {
      var strip = H('div', { class: 'act-strip' }, pic), run = track(strip, api, 80), row = H('div', { class: 'act-cols' }, pic);
      var cols = [['concave', 'Concave', 'curves in', F], ['convex', 'Convex', 'bulges out', -F], ['plane', 'Plane', 'flat', null]].map(function (m) {
        var c = H('div', { class: 'act-col act-col-' + m[0] }, row);
        H('div', { class: 'act-head' }, c, '<b>' + m[1] + '</b> <span>' + m[2] + '</span>');
        return { kind: m[0], f: m[3], el: c, eye: eye(H('div', { class: 'act-eye' }, c)), cap: H('div', { class: 'act-cap' }, c) };
      });
      var z = frame(api, pic, 'twomirrors', function () { upd(api.state); });
      function upd(st) {
        on(pic, 'act-three', st.plane);
        cols[2].el.hidden = !st.plane;
        cols.forEach(function (c) {
          if (c.el.hidden) { return; }
          var r = imageOf(c.kind, st.d);
          c.eye({ kind: 'mirror', f: c.f, d: st.d, object: 'toy', frame: 'auto' });
          put(c.cap, cap2(r)); c.cap.setAttribute('data-mood', mood(r));
        });
        run(st.d, st.plane ? ['concave', 'convex', 'plane'] : ['concave', 'convex'], z.fs);
      }
      return upd;
    }
  });

  /* ================================================================== 4. a drop of water is a lens */

  /**
   * A drop on a clear strip is a plano-convex lens: a cap of a sphere (radius R, base radius a, height c), flat below.
   * The eye is far above and looks straight down. For the line of sight at distance q from the middle of the drop:
   *   1. it meets the cap where the surface leans by α, sin α = q/R, at height z(q) = √(R² − q²) − (R − c);
   *   2. it bends towards the middle (Snell's law, n = 1.33), so it leans by δ = α − asin(sin α / n) inside the water;
   *   3. it crosses the water (z), then the strip (thickness t, n = 1.5) and lands on the paper at q' = q − z·tan δ − t·tan δg.
   * The eye sees at q the ink that lies at q'. Near the middle q/q' is the magnification.
   * Sizes in mm. A small drop is rounder (smaller R), so it magnifies more than a large, flatter drop.
   * The magnifying glass is a thin glass lens, f = 100 mm, held 36 mm above the page: q' = q − 36·tan δ, tan δ = q/f.
   * A flat piece of glass does not bend a line of sight that meets it straight on: q' = q.
   */
  var STRIP = 3; // mm, thickness of the clear strip
  var LENS = {
    small: { a: 2.6, lean: 60, px: 0.62 }, large: { a: 4.6, lean: 52, px: 1 }
  };
  function landing(shape, size) {
    if (shape === 'flat') { return { a: 1, at: function (q) { return q; } }; }
    if (shape === 'magnifier') { return { a: 22, at: function (q) { return q - 36 * q / 100; } }; }
    var L = LENS[size], a = L.a, R = a / Math.sin(L.lean * DEG), c = R * (1 - Math.cos(L.lean * DEG));
    return { a: a, R: R, c: c, at: function (q) {
      var al = Math.asin(Math.min(1, q / R)), de = al - O.snell(1, N_WATER, al / DEG).r * DEG, zc = Math.sqrt(R * R - q * q) - (R - c);
      return q - Math.max(0, zc) * Math.tan(de) - STRIP * Math.tan(Math.asin(N_WATER * Math.sin(de) / N_GLASS));
    } };
  }
  function bigger(st) { var l = landing(st.shape, st.size), q = l.a * 0.02; return q / l.at(q); }
  var PAGE = ['Rain fell on the red roof all night.', 'A tiny drop sat on a green leaf.', 'It shone like a bead of glass.', 'Look closely and the world grows.', 'Small things hide big surprises.', 'One drop can change what you see.', 'Slide it over any word you like.', 'Then lift it and look again.'];

  Sims.define('waterdrop', {
    title: 'A drop of water is a lens',
    hint: 'Drag the drop over the words. Look at the letters under it.',
    hasLabels: false, animated: false, dock: ['shape', 'size'],
    defaults: function () { return { x: 0.42, y: 0.48, size: 'large', shape: 'drop' }; },
    normalize: function (st) { st.x = clamp(st.x, 0, 1); st.y = clamp(st.y, 0, 1); },
    controls: function () {
      return [
        { type: 'choice', key: 'shape', label: 'Look through', options: [['drop', 'Water drop'], ['magnifier', 'Magnifying glass'], ['flat', 'Flat glass']] },
        { type: 'choice', key: 'size', label: 'Drop', options: [['small', 'Small'], ['large', 'Large']], visible: function (st) { return st.shape === 'drop'; } }
      ];
    },
    big: function (st) { return [['Letters', st.shape === 'flat' ? 'no change' : fmt(bigger(st), 1) + '× bigger', 'img'], ['Surface', st.shape === 'flat' ? 'flat' : 'curved outwards', 'r2']]; },
    readout: function (st) {
      if (st.shape === 'flat') { return '<p class="verdict mid">Flat glass has no curve. The letters stay the same size.</p>'; }
      if (st.shape === 'magnifier') { return '<p class="verdict good">A magnifying glass is thicker in the middle. It is a <b>convex lens</b>, just like the drop.</p><p class="verdict mid">Here it is drawn smaller than a real one.</p>'; }
      return '<p class="verdict good">The top of the drop bulges outwards. It bends light like a small <b>convex lens</b>, so the letters look bigger.</p><p class="verdict good">' + (st.size === 'small' ? 'A small drop is rounder. It makes letters look even bigger, but you see fewer of them.' : 'A large drop is flatter. Try a small, round drop: it makes letters look even bigger.') + '</p>';
    },
    mount: function (api, pic) {
      var b = board(pic), page = null, pdata = null, pageKey = '', last = '', lens = null, geo = null, off = null;
      var hand = H('div', { class: 'act-hold', role: 'slider', tabindex: 0, 'aria-label': 'The drop. Move it with the arrow keys.', 'aria-valuemin': 0, 'aria-valuemax': 100 }, pic);
      var side = H('div', { class: 'act-inset' }, pic), sideSvg = H('div', {}, side); H('span', {}, side, 'from the side');
      function move(x, y) { api.touch(); api.set({ x: clamp(x, 0, 1), y: clamp(y, 0, 1) }); }
      dragger(pic, function (p, ph) { // press the drop and pull it, or press the page and the drop comes there
        if (!geo) { return; }
        if (ph === 'start') { off = O.dist(p, geo) < geo.r * 1.15 ? { x: geo.x - p.x, y: geo.y - p.y } : { x: 0, y: 0 }; if (off.x || off.y) { return; } }
        if (ph === 'end' || !off) { return; }
        move((p.x + off.x - geo.x0) / geo.sx, (p.y + off.y - geo.y0) / geo.sy);
      });
      arrows(hand, function (dx, dy) { if (geo) { move(api.state.x + dx * 8 / geo.sx, api.state.y + dy * 8 / geo.sy); } });

      function makePage() {
        var key = [z.w, z.h, z.dpr].join(); if (key === pageKey) { return; } pageKey = key;
        page = layer(z.w, z.h, Math.max(1, Math.min(z.dpr * 1.6, 3200 / z.w))); var c = page.c, W = z.w, Hh = z.h, m = Math.max(12, W * 0.045);
        c.fillStyle = grad(c, 0, 0, W, Hh, [[0, '#fffef9'], [1, '#f8f2e2']]); c.fillRect(0, 0, W, Hh);
        var rows = Hh < 330 ? 6 : 7, fs = 100, serif = 'px Georgia, "Times New Roman", serif'; c.font = '600 100' + serif;
        fs = Math.max(17, Math.min(100 * (W - 2 * m) / c.measureText(PAGE[0]).width, Hh / (rows + 0.6) / 1.5));
        c.font = '600 ' + fmt(fs, 1) + serif; c.textBaseline = 'middle'; c.fillStyle = '#1d1a14';
        var gap = fs * 1.5, n = Math.floor((Hh - fs * 0.5) / gap), top = (Hh - (n - 1) * gap) / 2, i, all = PAGE.join(' ').split(' '), at = 0;
        for (i = 0; i < n; i++) { // the sentences flow from line to line, as in a book
          c.strokeStyle = 'rgba(30,99,214,0.13)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, top + i * gap + fs * 0.58); c.lineTo(W, top + i * gap + fs * 0.58); c.stroke();
          var line = all[at % all.length]; at += 1;
          while (c.measureText(line + ' ' + all[at % all.length]).width <= W - 2 * m) { line += ' ' + all[at % all.length]; at += 1; }
          c.fillText(line, m, top + i * gap);
        }
        page.fs = fs; pdata = null;
      }
      function pixels() { if (!pdata) { try { pdata = page.c.getImageData(0, 0, page.el.width, page.el.height); } catch (ignore) { pdata = null; } } return pdata; }

      /* The round window of the lens, one pixel at a time: look up where the line of sight lands, take the ink from there, add light. */
      function look(st, x, y, r) {
        var src = pixels(); if (!src) { return null; }
        var d = z.dpr, R = r * d, n = Math.ceil(R) * 2 + 2, half = n / 2, i, j, l = landing(st.shape, st.size), T = 256, tab = new Float32Array(T + 2);
        for (i = 0; i <= T + 1; i++) { var q = Math.max(1e-4, Math.min(1, i / T)) * l.a * 0.9999; tab[i] = l.at(q) / q; }
        if (!lens || lens.n !== n) { lens = layer(n, n, 1); lens.n = n; lens.img = lens.c.createImageData(n, n); }
        var out = lens.img.data, S0 = src.data, W = src.width, Hh = src.height, g = page.dpr / d, X = x * page.dpr, Y = y * page.dpr, drop = st.shape === 'drop', flat = st.shape === 'flat', o = 0;
        var lean = drop ? Math.sin(LENS[st.size].lean * DEG) : (flat ? 0 : 0.35);
        for (j = 0; j < n; j++) {
          for (i = 0; i < n; i++, o += 4) {
            var dx = i + 0.5 - half, dy = j + 0.5 - half, p2 = dx * dx + dy * dy, p = Math.sqrt(p2), cov = R - p + 0.5;
            if (cov <= 0) { out[o + 3] = 0; continue; }
            var u = Math.min(1, p / R), f = u * T, fi = f | 0, k = tab[fi] + (tab[fi + 1] - tab[fi]) * (f - fi);
            var sx = clamp(X + dx * k * g - 0.5, 0, W - 1.001), sy = clamp(Y + dy * k * g - 0.5, 0, Hh - 1.001), ix = sx | 0, iy = sy | 0, ax = sx - ix, ay = sy - iy, a = (iy * W + ix) * 4, b2 = a + W * 4;
            var w0 = (1 - ax) * (1 - ay), w1 = ax * (1 - ay), w2 = (1 - ax) * ay, w3 = ax * ay;
            var re = S0[a] * w0 + S0[a + 4] * w1 + S0[b2] * w2 + S0[b2 + 4] * w3, gr = S0[a + 1] * w0 + S0[a + 5] * w1 + S0[b2 + 1] * w2 + S0[b2 + 5] * w3, bl = S0[a + 2] * w0 + S0[a + 6] * w1 + S0[b2 + 2] * w2 + S0[b2 + 6] * w3;
            // light from the upper left: the side of the drop facing the lamp is darker, the far side glows
            var nx = dx / R * lean, ny = dy / R * lean, u4 = u * u * u * u, lit = (nx + ny * 1.25) * u * (drop ? 0.2 : (flat ? 0 : 0.07)), rim = drop ? 0.5 * Math.pow(u, 9) : 0.12 * Math.pow(u, 14);
            var m = 1 + lit - rim; re *= m * (1 - 0.045 * u4); gr *= m; bl = bl * m + (drop ? 7 * u4 : 2);
            out[o] = re; out[o + 1] = gr; out[o + 2] = bl; out[o + 3] = cov >= 1 ? 255 : cov * 255;
          }
        }
        lens.c.putImageData(lens.img, 0, 0);
        return { el: lens.el, half: half / d, size: n / d };
      }

      function draw(st) {
        var key = [z.w, z.h, z.dpr, fmt(st.x, 4), fmt(st.y, 4), st.size, st.shape].join(); if (key === last) { return; }
        var k = b.begin(z.dpr); if (!k) { return; } last = key; makePage();
        var c = k.c, W = z.w, Hh = z.h, full = Math.min(Hh * 0.27, W * 0.19), r = Math.max(34, st.shape === 'drop' ? full * LENS[st.size].px : full * (st.shape === 'magnifier' ? 1.25 : 1)), drop = st.shape === 'drop';
        var pad = r * (st.shape === 'magnifier' ? 1.12 : 1.04); geo = { x0: pad, y0: pad, sx: W - 2 * pad, sy: Hh - 2 * pad, r: r };
        geo.x = geo.x0 + st.x * geo.sx; geo.y = geo.y0 + st.y * geo.sy; var x = geo.x, y = geo.y;
        c.drawImage(page.el, 0, 0, W, Hh);
        if (st.shape !== 'magnifier') { // the clear strip
          var sh = Math.max(r * 1.32, 46), sy = y - sh, m = 6;
          c.save(); c.shadowColor = 'rgba(16,36,63,0.35)'; c.shadowBlur = 14 * z.dpr; c.shadowOffsetY = 5 * z.dpr; rrect(c, m, sy, W - 2 * m, 2 * sh, 12); c.clip('evenodd'); c.restore();
          rrect(c, m, sy, W - 2 * m, 2 * sh, 12); c.fillStyle = grad(c, 0, sy, 0, sy + 2 * sh, [[0, 'rgba(160,214,240,0.30)'], [0.5, 'rgba(190,230,247,0.13)'], [1, 'rgba(140,200,232,0.30)']]); c.fill();
          c.strokeStyle = '#4aa3cf'; c.lineWidth = 2.5; c.stroke();
          c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; c.beginPath(); c.moveTo(m + 12, sy + 4); c.lineTo(W - m - 12, sy + 4); c.stroke();
        }
        // shadow, with the bright patch that the drop gathers
        var s = drop ? 0.13 : (st.shape === 'magnifier' ? 0.3 : 0.05), gx = x + r * s, gy = y + r * s * 1.25;
        c.fillStyle = radial(c, gx, gy, r * 0.6, gx, gy, r * 1.16, [[0, 'rgba(25,45,70,' + (st.shape === 'flat' ? 0.18 : 0.42) + ')'], [0.7, 'rgba(25,45,70,' + (st.shape === 'flat' ? 0.1 : 0.22) + ')'], [1, 'rgba(25,45,70,0)']]); oval(c, gx, gy, r * 1.16, r * 1.16); c.fill();
        if (st.shape === 'magnifier') { // the handle
          var a = 0.72, ux = Math.cos(a), uy = Math.sin(a), up = y > Hh * 0.55 ? -1 : 1, lx = x > W * 0.6 ? -1 : 1; ux *= lx; uy *= up;
          c.lineCap = 'round'; c.strokeStyle = 'rgba(25,45,70,0.22)'; c.lineWidth = r * 0.3; c.beginPath(); c.moveTo(x + ux * r * 1.3 + 12, y + uy * r * 1.3 + 14); c.lineTo(x + ux * r * 2.3 + 12, y + uy * r * 2.3 + 14); c.stroke();
          c.strokeStyle = '#607d8b'; c.lineWidth = r * 0.14; c.beginPath(); c.moveTo(x + ux * r, y + uy * r); c.lineTo(x + ux * r * 1.4, y + uy * r * 1.4); c.stroke();
          c.strokeStyle = '#5d2f1a'; c.lineWidth = r * 0.27; c.beginPath(); c.moveTo(x + ux * r * 1.42, y + uy * r * 1.42); c.lineTo(x + ux * r * 2.3, y + uy * r * 2.3); c.stroke();
          c.strokeStyle = '#a9663f'; c.lineWidth = r * 0.09; c.beginPath(); c.moveTo(x + ux * r * 1.42 - 2, y + uy * r * 1.42 - 3); c.lineTo(x + ux * r * 2.26 - 2, y + uy * r * 2.26 - 3); c.stroke();
        }
        var win = look(st, x, y, r); if (win) { c.drawImage(win.el, x - win.half, y - win.half, win.size, win.size); }
        if (drop) {
          c.strokeStyle = 'rgba(28,84,120,0.55)'; c.lineWidth = 1.6; oval(c, x, y, r - 0.6, r - 0.6); c.stroke();
          c.save(); oval(c, x, y, r, r); c.clip();
          c.strokeStyle = radial(c, x + r * 0.35, y + r * 0.45, 0, x + r * 0.35, y + r * 0.45, r * 0.9, [[0, 'rgba(255,255,255,0.8)'], [1, 'rgba(255,255,255,0)']]); c.lineWidth = r * 0.07; c.beginPath(); c.arc(x, y, r * 0.93, 0.18 * Math.PI, 0.42 * Math.PI); c.stroke(); c.restore();
          c.save(); c.translate(x - r * 0.46, y - r * 0.54); c.rotate(-0.7); // a window seen in the drop
          c.fillStyle = 'rgba(255,255,255,0.93)'; rrect(c, -r * 0.17, -r * 0.085, r * 0.34, r * 0.17, r * 0.06); c.fill(); c.fillStyle = 'rgba(120,170,205,0.7)'; c.fillRect(-r * 0.012, -r * 0.085, r * 0.024, r * 0.17); c.restore();
          c.fillStyle = 'rgba(255,255,255,0.85)'; oval(c, x - r * 0.68, y - r * 0.2, r * 0.035, r * 0.06); c.fill();
        } else if (st.shape === 'magnifier') {
          c.lineWidth = r * 0.13; c.strokeStyle = grad(c, x - r, y - r, x + r, y + r, [[0, '#eceff1'], [0.45, '#78909c'], [1, '#37474f']]); oval(c, x, y, r * 1.03, r * 1.03); c.stroke();
          c.lineWidth = r * 0.05; c.lineCap = 'round'; c.strokeStyle = 'rgba(255,255,255,0.85)'; c.beginPath(); c.arc(x, y, r * 0.84, 1.08 * Math.PI, 1.34 * Math.PI); c.stroke();
        } else {
          c.lineWidth = 4; c.strokeStyle = grad(c, x - r, y - r, x + r, y + r, [[0, '#b2dfdb'], [0.5, '#4db6ac'], [1, '#00796b']]); oval(c, x, y, r, r); c.stroke();
          c.save(); oval(c, x, y, r - 2, r - 2); c.clip(); c.translate(x, y); c.rotate(-0.7); c.fillStyle = 'rgba(255,255,255,0.4)'; c.fillRect(-r, -r * 0.62, 2 * r, r * 0.16); c.fillRect(-r, -r * 0.36, 2 * r, r * 0.06); c.restore();
        }
        hand.style.transform = 'translate(' + fmt(x - r, 1) + 'px,' + fmt(y - r, 1) + 'px)'; hand.style.width = hand.style.height = fmt(2 * r, 1) + 'px';
        hand.setAttribute('aria-valuenow', Math.round(st.x * 100)); hand.setAttribute('aria-valuetext', st.shape === 'flat' ? 'no change' : 'letters ' + fmt(bigger(st), 1) + ' times bigger');
        on(side, 'act-left', x > W * 0.62 && y > Hh * 0.5);
      }
      function profile(st) {
        var o = '<svg viewBox="0 0 160 84" aria-hidden="true">';
        if (st.shape === 'magnifier') { o += '<rect x="14" y="72" width="132" height="6" rx="2" fill="#cdbf97"/><path d="M34,34 Q80,8 126,34 Q80,60 34,34 Z" fill="#bfe6fb" stroke="#0277bd" stroke-width="3.5"/>'; }
        else if (st.shape === 'flat') { o += '<rect x="14" y="72" width="132" height="6" rx="2" fill="#cdbf97"/><rect x="8" y="60" width="144" height="10" rx="3" fill="#dff3fd" stroke="#4aa3cf" stroke-width="2"/><rect x="40" y="48" width="80" height="11" rx="2" fill="#b2dfdb" stroke="#00796b" stroke-width="3"/>'; }
        else { // the true shape of the drop, from its base radius and height
          var l = landing('drop', st.size), k = 46 / LENS.large.a, a = l.a * k, R = l.R * k;
          o += '<rect x="14" y="72" width="132" height="6" rx="2" fill="#cdbf97"/><rect x="8" y="58" width="144" height="12" rx="3" fill="#dff3fd" stroke="#4aa3cf" stroke-width="2"/><path d="M' + fmt(80 - a, 1) + ',57 A' + fmt(R, 1) + ',' + fmt(R, 1) + ' 0 0 1 ' + fmt(80 + a, 1) + ',57 Z" fill="#8fd0f5" stroke="#0277bd" stroke-width="3.5" stroke-linejoin="round"/><path d="M' + fmt(80 - a * 0.55, 1) + ',' + fmt(57 - l.c * k * 0.62, 1) + ' q' + fmt(a * 0.18, 1) + ',' + fmt(-l.c * k * 0.18, 1) + ' ' + fmt(a * 0.4, 1) + ',' + fmt(-l.c * k * 0.2, 1) + '" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round"/>';
        }
        return o + '</svg>';
      }
      var z = frame(api, pic, 'waterdrop', function () { draw(api.state); });
      return function (st) { put(sideSvg, profile(st)); draw(st); };
    }
  });

  /* ================================================================== 5. the same cap through three glasses */

  var GLASS = { plate: 'flat glass', convex: 'convex lens', concave: 'concave lens' };
  var ORDERS = ['convex plate concave', 'concave convex plate', 'plate concave convex', 'concave plate convex'];
  var CLUE = {
    convex: 'A convex lens makes a near cap look <b>bigger</b>.',
    concave: 'A concave lens always makes the cap look <b>smaller</b>.',
    plate: 'Flat glass makes <b>no change</b>.'
  };
  var TURN = ['convex', 'concave', 'plate'];

  Sims.define('threeglass', {
    title: 'Same cap, three glasses',
    hint: 'One pen cap stands behind three pieces of glass, always at the same distance. Tap the glass that is asked for. Then move the cap.',
    hasLabels: false, animated: false, dock: ['d', 'jump', 'sweep', 'again'],
    defaults: function () { return { d: 6, order: pickFrom(ORDERS), found: [], wrong: '', names: false }; },
    normalize: function (st) { st.d = clamp(Math.round(st.d * 2) / 2, 4, 60); if (!Array.isArray(st.found)) { st.found = []; } },
    sweep: function () { return { key: 'd', from: 4, to: 60, secs: 12 }; },
    asked: function (st) { return st.names ? null : TURN.filter(function (g) { return st.found.indexOf(g) < 0; })[0] || null; },
    controls: function () {
      return [
        { type: 'range', key: 'd', label: 'Distance of the cap from the glass', min: 4, max: 60, step: 0.5, unit: ' cm' },
        { type: 'presets', id: 'jump', label: 'Put the cap', items: [['Close', function (st) { st.d = 6; }], ['A little away', function (st) { st.d = 24; }], ['Far', function (st) { st.d = 55; }]] },
        { type: 'check', key: 'names', label: 'Show the names' },
        { type: 'button', id: 'again', label: 'Mix them again', action: function (st) { st.order = pickFrom(ORDERS, st.order); st.found = []; st.wrong = ''; st.names = false; st.d = 6; } }
      ];
    },
    big: function (st) {
      var ask = this.asked(st);
      if (ask) { return [['Cap', num(st.d, 1) + ' cm away', 'obj'], ['Find the', GLASS[ask], 'img']]; }
      return [['Cap', num(st.d, 1) + ' cm away', 'obj'], ['Convex', say(imageOf('Lconvex', st.d)), 'img'], ['Concave', say(imageOf('Lconcave', st.d)), 'r2']];
    },
    readout: function (st) {
      if (this.asked(st)) { return '<p class="verdict mid">Look at the size of the cap: bigger, smaller or no change. Then tap the glass.</p>'; }
      var m = mood(imageOf('Lconvex', st.d));
      return '<p class="verdict good">' + (m === 'up' ? 'The cap is close. The convex lens shows it upright and bigger.' : (m === 'blur' ? 'At this distance the convex lens shows only a blur. This is where the image turns over.' : 'The cap is far from the convex lens. Now it looks upside down.')) + '</p>' +
        '<p class="verdict good">Through the concave lens the cap is always upright and smaller. Through flat glass nothing changes.</p>';
    },
    mount: function (api, pic) {
      var cfg = this, ask = H('p', { class: 'act-ask act-top', 'aria-live': 'polite' }, pic), row = H('div', { class: 'act-cols act-three' }, pic);
      var cols = ['A', 'B', 'C'].map(function (L, i) {
        var c = H('button', { type: 'button', class: 'act-col act-pick' }, row);
        c.addEventListener('click', function () {
          var st = api.state, want = cfg.asked(st), g = st.order.split(' ')[i];
          if (!want || st.found.indexOf(g) >= 0) { return; }
          if (g === want) { var f = st.found.concat(g); if (f.length === 2) { f = TURN.slice(); } api.set({ found: f, wrong: '' }); } else { api.set({ wrong: L }); }
        });
        return { L: L, el: c, head: H('span', { class: 'act-head' }, c), eye: eye(H('span', { class: 'act-eye' }, c)), cap: H('span', { class: 'act-cap' }, c) };
      });
      frame(api, pic, 'threeglass', function () { /* the layout is done by the style sheet */ });
      return function (st) {
        var want = cfg.asked(st), kinds = st.order.split(' ');
        put(ask, want ? (st.wrong ? '<b>Not ' + st.wrong + '.</b> ' + CLUE[want] + ' Look again.' : (st.found.length ? '<b>Yes!</b> Now tap the <b>' + GLASS[want] + '</b>.' : 'Three glasses, one cap. Tap the <b>' + GLASS[want] + '</b>.'))
          : (st.names ? 'Move the cap away. Which image turns over?' : '<b>All three found.</b> Now move the cap away. Which image turns over?'));
        on(ask, 'act-off', want && st.wrong); on(ask, 'act-good', !st.wrong && st.found.length && !st.names);
        cols.forEach(function (c, i) {
          var g = kinds[i], known = st.names || st.found.indexOf(g) >= 0, r = imageOf('L' + g, st.d);
          put(c.head, '<b>' + (known ? GLASS[g].charAt(0).toUpperCase() + GLASS[g].slice(1) : c.L) + '</b>');
          c.eye(g === 'plate' ? { kind: 'plate', f: null, d: st.d, object: 'cap', frame: 'auto' } : { kind: 'lens', f: g === 'convex' ? F : -F, d: st.d, object: 'cap', frame: 'auto' });
          put(c.cap, known ? cap2(r) : '?'); c.cap.setAttribute('data-mood', known ? mood(r) : 'ask');
          on(c.el, 'known', known); on(c.el, 'miss', want && st.wrong === c.L);
          c.el.setAttribute('aria-label', (known ? GLASS[g] + ': ' : 'Glass ' + c.L + ': ') + 'the cap looks ' + say(r)); c.el.setAttribute('aria-disabled', want && !known ? 'false' : 'true');
        });
      };
    }
  });

  /* ================================================================== 6. a pencil in a glass of water */

  /**
   * The glass is a cylinder of water, radius 1, seen from the side by an eye EYE radii away. The pencil stands in an
   * upright plane, `zp` radii from the axis (minus = behind it). For each column of the picture a horizontal line of
   * sight is followed through the round cross-section: it bends where it enters the water (and where it leaves it, when the
   * pencil is behind the glass) and we note where it meets the plane of the pencil. That column then shows that part of
   * the pencil. Simplified: the lines of sight stay horizontal, and the thin glass wall is left out (its two faces are
   * almost parallel, so it bends light very little).
   */
  var EYE = 9;
  function waterColumn(s, zp) { // s: position on the plane of the pencil with no water. Returns the real position seen there, or null.
    var E = { x: 0, y: EYE }, d = O.unit({ x: s, y: zp - EYE }), ts = O.rayCircle(E, d, { x: 0, y: 0 }, 1);
    if (!ts.length) { return s; }
    var P = O.add(E, O.mul(d, ts[0])), into = O.refract(d, P, 1, N_WATER); if (!into) { return null; }
    var out = O.rayCircle(P, into, { x: 0, y: 0 }, 1)[1], t = (zp - P.y) / into.y;
    if (t <= out) { return t < 0 ? null : P.x + into.x * t; } // the pencil is inside the water
    if (zp > -1) { return null; }
    var Q = O.add(P, O.mul(into, out)), air = O.refract(into, Q, N_WATER, 1); if (!air || air.y >= -0.02) { return null; }
    return Q.x + air.x * (zp - Q.y) / air.y;
  }
  /** Half-width of the glass as it is seen on the plane of the pencil. */
  function seenEdge(zp) { return (EYE - zp) / Math.sqrt(EYE * EYE - 1); }
  var PLACE = {
    'in': { zp: -0.35, x0: -0.5, x1: 0.72, wide: 0.17 }, // leaning in the glass
    behind: { zp: -1.22, x0: -0.03, x1: 0.13, wide: 0.17 } // standing just behind the glass
  };
  function thicker(place) { var p = PLACE[place], e = 0.02; var a = waterColumn(e, p.zp), b = waterColumn(-e, p.zp); return 2 * e / Math.abs(a - b); }

  /** A pencil from its point (a) to its other end (b), w wide. */
  function pencil(c, a, b, w) {
    var L = O.dist(a, b), ang = Math.atan2(b.y - a.y, b.x - a.x), cone = Math.min(w * 1.9, L * 0.3), end = L - w * 1.5;
    c.save(); c.translate(a.x, a.y); c.rotate(ang);
    [[-0.5, 0.27, '#8f1f14'], [-0.23, 0.46, '#e64a34'], [0.23, 0.27, '#b72c1e']].forEach(function (f) { c.fillStyle = f[2]; c.fillRect(cone * 0.93, f[0] * w, end - cone * 0.93, f[1] * w + 0.4); });
    c.fillStyle = 'rgba(255,255,255,0.45)'; c.fillRect(cone * 1.05, -0.12 * w, end - cone * 1.05, 0.1 * w);
    c.fillStyle = grad(c, 0, -w / 2, 0, w / 2, [[0, '#c58e52'], [0.45, '#f7d9a8'], [1, '#c08a50']]); c.beginPath(); c.moveTo(0, 0); c.lineTo(cone, -w / 2); c.quadraticCurveTo(cone * 0.86, -w * 0.36, cone, -w * 0.23); c.quadraticCurveTo(cone * 0.84, 0, cone, w * 0.23); c.quadraticCurveTo(cone * 0.86, w * 0.36, cone, w / 2); c.closePath(); c.fill();
    c.fillStyle = '#263238'; c.beginPath(); c.moveTo(0, 0); c.lineTo(cone * 0.32, -w * 0.16); c.lineTo(cone * 0.32, w * 0.16); c.closePath(); c.fill();
    c.fillStyle = grad(c, 0, -w / 2, 0, w / 2, [[0, '#8c7a3b'], [0.4, '#fff2b8'], [1, '#8c7a3b']]); c.fillRect(end, -w / 2, w * 0.75, w);
    c.fillStyle = grad(c, 0, -w / 2, 0, w / 2, [[0, '#c0567a'], [0.4, '#ffb7cf'], [1, '#b84a70']]); rrect(c, end + w * 0.7, -w * 0.46, w * 0.85, w * 0.92, w * 0.25); c.fill();
    c.restore();
  }
  function ghost(c, a, b, w, lw) { // dashed outline: where the pencil really is
    var ang = Math.atan2(b.y - a.y, b.x - a.x), L = O.dist(a, b), cone = Math.min(w * 1.9, L * 0.3);
    c.save(); c.translate(a.x, a.y); c.rotate(ang); c.beginPath(); c.moveTo(L, -w / 2); c.lineTo(cone, -w / 2); c.lineTo(0, 0); c.lineTo(cone, w / 2); c.lineTo(L, w / 2);
    c.lineJoin = 'round'; c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = lw * 2; c.stroke(); c.setLineDash([lw * 3.2, lw * 2]); c.strokeStyle = '#6a1b9a'; c.lineWidth = lw; c.stroke(); c.restore();
  }

  Sims.define('tumbler', {
    title: 'Pencil in a glass of water',
    hint: 'Pour water into the glass with the slider, or drag the water up. Watch the part of the pencil that is under water.',
    hasLabels: false, animated: false, dock: ['level', 'view', 'place', 'real'],
    defaults: function () { return { level: 0, view: 'side', place: 'in', real: false }; },
    normalize: function (st) { st.level = clamp(st.level, 0, 90); if (!PLACE[st.place]) { st.place = 'in'; } },
    sweep: function () { return { key: 'level', from: 0, to: 85, secs: 7 }; },
    controls: function () {
      return [
        { type: 'range', key: 'level', label: 'Water in the glass', min: 0, max: 90, step: 1, show: function (st) { return st.level < 3 ? 'empty' : num(st.level, 0) + '%'; } },
        { type: 'choice', key: 'view', label: 'Look', options: [['side', 'Side view'], ['above', 'From above']] },
        { type: 'choice', key: 'place', label: 'The pencil is', options: [['in', 'In the glass'], ['behind', 'Behind it']], visible: function (st) { return st.view === 'side'; } },
        { type: 'check', key: 'real', label: 'Show where the pencil really is' }
      ];
    },
    big: function (st) {
      if (st.level < 3) { return [['Pencil', 'looks normal', 'obj']]; }
      if (st.view === 'above') { return [['Under water', 'looks bent and raised', 'img']]; }
      return [['Under water', st.place === 'behind' ? 'looks much thicker' : 'thicker, moved sideways', 'img']];
    },
    readout: function (st) {
      if (st.level < 3) { return '<p class="verdict mid">The glass is empty. The pencil looks normal. Now add water and watch.</p>'; }
      if (st.view === 'above') { return '<p class="verdict good">Light bends when it comes out of the water. So the pencil looks bent at the surface, and its tip looks higher than it is.</p><p class="verdict mid">The pencil is still straight. Only the light bends.</p>'; }
      return '<p class="verdict good">The round glass full of water works like a <b>convex lens</b>. The part seen through the water looks about ' + fmt(thicker(st.place), 1) + ' times as wide' + (st.place === 'in' ? ' and moves sideways' : '') + '.</p><p class="verdict mid">The pencil itself has not changed. Only the light bends.</p>';
    },
    mount: function (api, pic) {
      var b = board(pic), last = '', lut = null, lutKey = '', geo = null, pen = null;
      var hand = H('div', { class: 'act-hold act-level', role: 'slider', tabindex: 0, 'aria-label': 'Water level. Drag it up or down.', 'aria-valuemin': 0, 'aria-valuemax': 90 }, pic, '<span aria-hidden="true">↕</span>');
      function setLevel(v) { api.touch(); api.set({ level: clamp(Math.round(v), 0, 90) }); }
      var y0 = 0, l0 = 0;
      dragger(pic, function (p, ph) { if (!geo) { return; } if (ph === 'start') { y0 = p.y; l0 = api.state.level; } else if (ph === 'move') { setLevel(l0 + (y0 - p.y) / geo.per); } }, function (p) { return !!geo && p.x > geo.x - geo.r * 1.5 && p.x < geo.x + geo.r * 1.9; });
      arrows(hand, function (dx, dy) { setLevel(api.state.level + (dx - dy) * 5); });
      var z = frame(api, pic, 'tumbler', function () { draw(api.state); });

      function scene(c, W, Hh, ty) { // a light wall and a table
        c.fillStyle = grad(c, 0, 0, 0, ty, [[0, '#eaf4fb'], [1, '#fbfdff']]); c.fillRect(0, 0, W, ty + 1);
        c.fillStyle = grad(c, 0, ty, 0, Hh, [[0, '#e9d3b0'], [1, '#d5b787']]); c.fillRect(0, ty, W, Hh - ty);
        c.fillStyle = 'rgba(120,80,30,0.25)'; c.fillRect(0, ty, W, 1.5);
      }
      function sideView(k, st) {
        var c = k.c, W = k.w, Hh = k.h, P = PLACE[st.place], hg = Hh * 0.66, r = Math.min(hg / 2.25, W * 0.27), bot = Hh * 0.93, top = bot - hg, x = W * 0.5, e = 0.1, base = r * 0.09;
        var px = r / seenEdge(P.zp), lv = st.level / 90 * 0.9, floor = bot - base, sy = floor - lv * (hg - base), wet = st.level >= 1, i;
        scene(c, W, Hh, bot - r * 0.28);
        c.fillStyle = radial(c, x + r * 0.25, bot, r * 0.3, x + r * 0.25, bot, r * 1.6, [[0, 'rgba(70,45,15,0.4)'], [1, 'rgba(70,45,15,0)']]); oval(c, x + r * 0.25, bot, r * 1.6, r * 0.2); c.fill();
        // the pencil on its own sheet, as it would be seen with no water
        var y0p = floor - (st.place === 'behind' ? 4 : 2), y1p = Math.max(6, top - Hh * 0.2), hh = y0p - top, slope = (P.x1 - P.x0) / hh;
        var a = { x: x + P.x0 * px, y: y0p }, q = { x: x + (P.x0 + slope * (y0p - y1p)) * px, y: y1p }, w = P.wide * px;
        if (!pen || pen.w !== W || pen.h !== Hh || pen.dpr !== k.dpr) { pen = layer(W, Hh, k.dpr); }
        pen.c.clearRect(0, 0, W, Hh); pencil(pen.c, a, q, w);
        // back of the glass
        c.strokeStyle = 'rgba(90,130,150,0.7)'; c.lineWidth = 2; oval(c, x, top, r, r * e); c.stroke();
        c.fillStyle = 'rgba(200,228,240,0.22)'; c.fillRect(x - r, top, 2 * r, hg);
        if (!wet) { c.drawImage(pen.el, 0, 0, W, Hh); }
        else {
          c.save(); c.beginPath(); c.rect(0, 0, W, sy); if (st.place === 'behind') { c.rect(0, sy, x - r, Hh); c.rect(x + r, sy, W, Hh); c.rect(0, floor, W, Hh); } c.clip(); c.drawImage(pen.el, 0, 0, W, Hh); c.restore();
          c.fillStyle = grad(c, x - r, 0, x + r, 0, [[0, 'rgba(92,170,214,0.62)'], [0.12, 'rgba(160,215,240,0.42)'], [0.5, 'rgba(205,236,250,0.36)'], [0.88, 'rgba(160,215,240,0.42)'], [1, 'rgba(80,158,204,0.66)']]); c.fillRect(x - r, sy, 2 * r, floor - sy);
          var key = [st.place, fmt(r, 1), k.dpr].join();
          if (key !== lutKey) { lutKey = key; lut = []; var n = Math.round(2 * r * k.dpr); for (i = 0; i < n; i++) { lut.push(waterColumn((i + 0.5 - n / 2) / k.dpr / px, P.zp)); }
            // near the edges the lines of sight cross over and give a second, very thin image of the pencil: left out
            if (st.place === 'behind') { [1, -1].forEach(function (d) { for (var j = n >> 1, off = false; j > 0 && j < n - 1; j += d) { if (off || lut[j + d] == null || (lut[j + d] - lut[j]) * d <= 0) { off = true; lut[j + d] = null; } } }); } }
          var D = k.dpr, m = lut.length, H0 = Math.round(sy * D), H1 = Math.round(floor * D), x0 = Math.round((x - r) * D);
          c.save(); c.setTransform(1, 0, 0, 1, 0, 0);
          for (i = 0; i < m; i++) {
            if (lut[i] == null) { continue; }
            var sx = (x + lut[i] * px) * D, nb = lut[i + 1] != null ? lut[i + 1] : lut[i - 1], sw = nb == null ? 1 : clamp(Math.abs(nb - lut[i]) * px * D, 0.2, 6);
            if (sx > 1 && sx < pen.el.width - 7 && H1 > H0) { c.drawImage(pen.el, sx - sw / 2, H0, sw, H1 - H0, x0 + i, H0, 1, H1 - H0); }
          }
          c.restore();
          // the surface of the water
          oval(c, x, sy, r - 1, r * e); c.fillStyle = 'rgba(214,241,252,0.72)'; c.fill(); c.strokeStyle = '#3d8fbd'; c.lineWidth = 2.2; c.stroke();
          if (st.place === 'in') { // the pencil goes through the surface
            c.save(); c.beginPath(); c.rect(0, 0, W, sy); c.clip(); c.drawImage(pen.el, 0, 0, W, Hh); c.restore();
            var cxs = a.x + (q.x - a.x) * (y0p - sy) / (y0p - y1p); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 2; oval(c, cxs, sy, w * 0.72, w * 0.2); c.stroke();
          }
        }
        glass(c, x, top, r, hg, e, base);
        if (st.real) { ghost(c, a, q, w, clamp(r * 0.018, 2.2, 4)); }
        geo = { x: x, r: r, y: sy, per: 0.9 * (hg - base) / 90 };
        if (W > 620 && Hh > 300) {
          var fs = z.fs, lx = x + r * 1.42 + 30, hiY = mix(top - r * 0.1, sy, 0.45), loY = mix(sy, floor, 0.55);
          tag(c, st.level < 88 ? 'in air: normal' : '', lx, hiY, fs, COL.object, x + r * 1.04);
          if (wet && st.level > 10) { tag(c, 'through water:', lx, loY - fs * 0.6, fs, COL.image, x + r * 1.04, fs * 0.6); words(c, fmt(thicker(st.place), 1) + '× as wide', lx, loY + fs * 0.65, fs, 'left', COL.image); }
        }
        if (st.real) { words(c, 'dashed: the real pencil', Math.max(8, W > 620 ? W * 0.03 : 8), Hh * 0.07 + 8, Math.max(15, z.fs * 0.9), 'left', '#6a1b9a'); }
      }
      function tag(c, str, x, y, fs, col, to, dy) {
        if (!str) { return; } c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.moveTo(x - 8, y + (dy || 0)); c.lineTo(to, y + (dy || 0)); c.stroke(); words(c, str, x, y, fs, 'left', col);
      }
      function glass(c, x, top, r, hg, e, base) { // walls, thick bottom, shine
        c.fillStyle = grad(c, x - r, 0, x + r, 0, [[0, 'rgba(70,120,145,0.55)'], [0.045, 'rgba(255,255,255,0.65)'], [0.09, 'rgba(150,190,205,0.12)'], [0.5, 'rgba(255,255,255,0)'], [0.92, 'rgba(150,190,205,0.14)'], [0.96, 'rgba(255,255,255,0.6)'], [1, 'rgba(70,120,145,0.6)']]);
        c.fillRect(x - r, top, 2 * r, hg);
        c.beginPath(); c.moveTo(x - r, top + hg - base); c.ellipse(x, top + hg - base, r, r * e * 0.8, 0, Math.PI, 0, true); c.lineTo(x + r, top + hg - 2); c.ellipse(x, top + hg - 2, r, r * e * 0.8, 0, 0, Math.PI); c.closePath();
        c.fillStyle = grad(c, x - r, 0, x + r, 0, [[0, 'rgba(90,150,170,0.75)'], [0.3, 'rgba(235,250,255,0.75)'], [0.7, 'rgba(180,220,232,0.6)'], [1, 'rgba(80,140,162,0.8)']]); c.fill();
        c.strokeStyle = 'rgba(70,115,135,0.85)'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(x - r, top); c.lineTo(x - r, top + hg - 2); c.ellipse(x, top + hg - 2, r, r * e * 0.8, 0, Math.PI, 0, true); c.lineTo(x + r, top); c.stroke();
        c.fillStyle = 'rgba(255,255,255,0.55)'; rrect(c, x - r * 0.84, top + hg * 0.1, r * 0.085, hg * 0.72, r * 0.05); c.fill(); c.fillStyle = 'rgba(255,255,255,0.32)'; rrect(c, x - r * 0.7, top + hg * 0.12, r * 0.035, hg * 0.5, r * 0.02); c.fill();
        c.strokeStyle = 'rgba(60,105,125,0.95)'; c.lineWidth = 2.6; c.beginPath(); c.ellipse(x, top, r, r * e, 0, 0, Math.PI); c.stroke(); c.strokeStyle = 'rgba(255,255,255,0.9)'; c.lineWidth = 1.4; c.beginPath(); c.ellipse(x, top + 1.8, r * 0.99, r * e, 0, 0.1, Math.PI - 0.1); c.stroke();
      }
      /**
       * From above: the eye is far away and looks down at `el` degrees below the horizon. A point under water at depth
       * p sends its light up at r from the vertical (Snell: sin i = 1.33 sin r, i = 90° − el). It leaves the surface p·tan r
       * nearer to the eye, and the eye sees the point in that direction: higher than it really is.
       */
      function aboveView(k, st) {
        var c = k.c, W = k.w, Hh = k.h, el = 50 * DEG, se = Math.sin(el), ce = Math.cos(el), P = PLACE['in'], tall = 1.9; // height of the glass in radii
        var over = 0.75, need = tall * ce + 2 * se + over * ce * 0.6, r = Math.min(Hh * 0.9 / need, W * 0.3), x = W * 0.5, y00 = Hh * 0.95 - r * se - Math.max(0, Hh * 0.9 - r * need) / 2; // the middle of the bottom
        function pt(X, Y, Z) { return { x: x + X * r, y: y00 - Y * r * ce + Z * r * se }; }
        c.fillStyle = grad(c, 0, 0, 0, Hh, [[0, '#f0dfc3'], [1, '#dcc094']]); c.fillRect(0, 0, W, Hh);
        c.strokeStyle = 'rgba(150,105,55,0.13)'; c.lineWidth = 2; for (var i = 1; i < 9; i++) { var gy = Hh * i / 9; c.beginPath(); c.moveTo(0, gy); c.bezierCurveTo(W * 0.3, gy + 8, W * 0.6, gy - 9, W, gy + 3); c.stroke(); }
        c.fillStyle = radial(c, x + r * 0.35, y00 + r * 0.15, r * 0.4, x + r * 0.35, y00 + r * 0.15, r * 1.5, [[0, 'rgba(70,45,15,0.42)'], [1, 'rgba(70,45,15,0)']]); oval(c, x + r * 0.35, y00 + r * 0.15, r * 1.5, r * 1.2); c.fill();
        var lv = st.level / 90 * 0.88 * tall, wet = st.level >= 1, slope = (P.x1 - P.x0) / tall, tip = { X: P.x0, Y: 0.03 }, w = P.wide * r, topY = tall + over;
        var tr = Math.tan(O.snell(1, N_WATER, 90 - el / DEG).r * DEG);
        function real(Y) { return pt(P.x0 + slope * (Y - tip.Y), Y, P.zp); }
        function seen(Y) { return Y >= lv ? real(Y) : pt(P.x0 + slope * (Y - tip.Y), lv, P.zp + (lv - Y) * tr); }
        function tube(y1, y2, fill) { var a = pt(0, y1, 0), b2 = pt(0, y2, 0); c.beginPath(); c.moveTo(x - r, a.y); c.ellipse(x, a.y, r, r * se, 0, Math.PI, 0, true); c.lineTo(x + r, b2.y); c.ellipse(x, b2.y, r, r * se, 0, 0, Math.PI, true); c.closePath(); c.fillStyle = fill; c.fill(); }
        var f0 = pt(0, 0, 0); oval(c, x, f0.y, r, r * se); c.fillStyle = 'rgba(225,243,250,0.75)'; c.fill(); c.strokeStyle = 'rgba(70,115,135,0.7)'; c.lineWidth = 2; c.stroke();
        tube(0, tall, 'rgba(225,240,247,0.35)');
        if (wet) {
          tube(0, lv, grad(c, x - r, 0, x + r, 0, [[0, 'rgba(70,150,198,0.75)'], [0.3, 'rgba(150,212,240,0.6)'], [0.7, 'rgba(140,205,236,0.6)'], [1, 'rgba(62,140,190,0.78)']]));
          var sf = pt(0, lv, 0); c.save(); oval(c, x, sf.y, r, r * se); c.clip();
          c.fillStyle = grad(c, 0, sf.y - r * se, 0, sf.y + r * se, [[0, '#a9dcf3'], [1, '#d5f0fb']]); c.fillRect(x - r, sf.y - r, 2 * r, 2 * r);
          var fl = pt(0, lv, lv * tr); oval(c, x, fl.y, r * 0.97, r * se * 0.97); c.fillStyle = 'rgba(236,250,255,0.75)'; c.fill(); c.strokeStyle = 'rgba(50,120,160,0.55)'; c.lineWidth = 2; c.stroke(); // the floor of the glass looks raised too
          var a = seen(tip.Y), s = real(lv), on2 = { x: s.x + (s.x - a.x) * 0.2, y: s.y + (s.y - a.y) * 0.2 };
          if (lv > 0.12) { c.save(); c.beginPath(); c.rect(0, s.y - 0.5, W, Hh); c.clip(); var full = O.dist(a, s) * topY / Math.max(0.1, lv - tip.Y), dir = O.unit(O.sub(on2, a)); pencil(c, a, { x: a.x + dir.x * full, y: a.y + dir.y * full }, w); c.restore(); }
          c.fillStyle = 'rgba(120,195,230,0.1)'; c.fillRect(x - r, sf.y - r, 2 * r, 2 * r);
          c.strokeStyle = 'rgba(255,255,255,0.75)'; c.lineWidth = r * 0.035; c.beginPath(); c.ellipse(x, sf.y, r * 0.8, r * se * 0.8, 0, 1.1 * Math.PI, 1.4 * Math.PI); c.stroke(); c.restore();
          oval(c, x, sf.y, r, r * se); c.strokeStyle = '#3d8fbd'; c.lineWidth = 2.4; c.stroke();
          c.save(); c.beginPath(); c.rect(0, 0, W, s.y); c.clip(); pencil(c, real(tip.Y), real(topY), w); c.restore();
          c.strokeStyle = 'rgba(255,255,255,0.95)'; c.lineWidth = 2.4; oval(c, s.x, s.y, w * 0.72, w * 0.5); c.stroke();
        } else { pencil(c, real(tip.Y), real(topY), w); }
        // front wall and rim
        var rim = pt(0, tall, 0); tube(0, tall, grad(c, x - r, 0, x + r, 0, [[0, 'rgba(70,120,145,0.4)'], [0.05, 'rgba(255,255,255,0.5)'], [0.12, 'rgba(255,255,255,0.05)'], [0.9, 'rgba(255,255,255,0.05)'], [0.96, 'rgba(255,255,255,0.5)'], [1, 'rgba(70,120,145,0.45)']]));
        c.strokeStyle = 'rgba(70,115,135,0.85)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(x - r, rim.y); c.lineTo(x - r, f0.y); c.ellipse(x, f0.y, r, r * se, 0, Math.PI, 0, true); c.lineTo(x + r, rim.y); c.stroke();
        c.save(); c.beginPath(); c.rect(0, 0, W, Hh); c.clip(); c.lineWidth = r * 0.05; c.strokeStyle = 'rgba(176,214,228,0.85)'; c.beginPath(); c.ellipse(x, rim.y, r, r * se, 0, 0, Math.PI); c.stroke(); c.lineWidth = 2; c.strokeStyle = 'rgba(60,105,125,0.95)'; c.stroke();
        c.strokeStyle = 'rgba(110,155,175,0.8)'; c.beginPath(); c.ellipse(x, rim.y, r, r * se, 0, Math.PI, 2 * Math.PI); c.stroke(); c.restore();
        // the pencil leans over the rim, so its upper end is drawn again in front of it
        c.save(); c.beginPath(); c.rect(0, 0, W, real(tall * 0.96).y); c.clip(); pencil(c, real(tip.Y), real(topY), w); c.restore();
        if (st.real) { ghost(c, real(tip.Y), real(topY), w, clamp(r * 0.018, 2.2, 4)); words(c, 'dashed: the real pencil', 8 + W * 0.01, Hh * 0.07 + 8, Math.max(15, z.fs * 0.9), 'left', '#6a1b9a'); }
        if (wet && lv > 0.4 && W > 620 && Hh > 300) { tag(c, 'looks bent here', x + r * 1.3 + 26, real(lv).y, z.fs, COL.image, real(lv).x + w * 1.1); }
        geo = { x: x, r: r, y: pt(0, lv, 0).y, per: 0.88 * tall / 90 * r * ce };
      }
      function draw(st) {
        var key = [z.w, z.h, z.dpr, fmt(st.level, 1), st.view, st.place, st.real].join(); if (key === last) { return; }
        var k = b.begin(z.dpr); if (!k) { return; } last = key;
        if (st.view === 'above') { aboveView(k, st); } else { sideView(k, st); }
        hand.style.transform = 'translate(' + fmt(geo.x - geo.r - 58, 1) + 'px,' + fmt(clamp(geo.y - 24, 0, z.h - 48), 1) + 'px)';
        hand.setAttribute('aria-valuenow', Math.round(st.level));
      }
      return draw;
    }
  });
}(typeof window !== 'undefined' ? window : this));
