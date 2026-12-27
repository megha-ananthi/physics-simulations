/*
 * eyeview-tests.js — checks the ray-traced picture "What your eye sees" (js/eyeview.js).
 * Run it with:  node tests/eyeview-tests.js        (no browser and no installation needed)
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../js/optics.js'), require('../js/eyeview.js'));
    if (require.main === module) {
      var res = module.exports.run();
      res.results.forEach(function (r) { if (!r.ok) { console.log('FAIL  ' + r.group + ': ' + r.name + '  ' + r.detail); } });
      console.log(res.passed + ' passed, ' + res.failed + ' failed');
      process.exit(res.failed ? 1 : 0);
    }
  } else { root.EyeViewTests = factory(root.Optics, root.EyeView); }
}(typeof self !== 'undefined' ? self : this, function (O, E) {
  'use strict';

  /*
   * A test scene in place of the drawn one. The 8 cm "object" has four coloured quarters, seen when it faces you:
   * red = upper left, green = upper right, blue = lower left, yellow = lower right. Around it everything is black.
   */
  function testScene() {
    var list = [], k, n, cm;
    function make(n, cm) {
      var d = new Uint8ClampedArray(n * n * 4), i, j, x, y, o = 0, c;
      for (j = 0; j < n; j++) { for (i = 0; i < n; i++, o += 4) {
        x = ((i + 0.5) / n - 0.5) * cm; y = ((j + 0.5) / n - 0.5) * cm;
        c = Math.abs(x) > 4 || Math.abs(y) > 4 ? [0, 0, 0] : (y < 0 ? (x < 0 ? [250, 0, 0] : [0, 250, 0]) : (x < 0 ? [0, 0, 250] : [250, 250, 0]));
        d[o] = c[0]; d[o + 1] = c[1]; d[o + 2] = c[2]; d[o + 3] = 255;
      } }
      return { n: n, cm: cm, data: d };
    }
    for (k = 0, n = 1024, cm = 24; k < E.NEAR_LEVELS; k++, n /= 2) { list.push(make(n, cm)); }
    for (k = 0, n = 1024, cm = 192; k < 7; k++, n /= 2) { list.push(make(n, cm)); }
    return list;
  }
  function colour(p, o) {
    var r = p[o] > 125, g = p[o + 1] > 125, b = p[o + 2] > 125;
    return r && g ? 'yellow' : (r ? 'red' : (g ? 'green' : (b ? 'blue' : 'black')));
  }

  function run() {
    var results = [], group = '';
    function ok(cond, name, detail) { results.push({ group: group, name: name, ok: !!cond, detail: detail || '' }); }
    function near(a, b, tol, name) { ok(Math.abs(a - b) <= tol, name, 'got ' + a + ', expected ' + b); }
    function text(s) { return s.kind + ' f=' + s.f + ' d=' + s.d; }

    var F = [10, 12, 15, 20, 25, -10, -15, -25, -60], D = [2, 5, 8, 9.9, 11, 14, 16, 22, 30, 45, 60, 80, 100];

    group = 'Size and direction against the formula';
    ['mirror', 'lens'].forEach(function (kind) {
      F.forEach(function (f) { D.forEach(function (d) {
        var s = { kind: kind, f: f, d: d }, q = E.measure(s);
        var im = kind === 'mirror' ? O.mirrorImage(-d, -f) : O.lensImage(-d, f); // Optics: a concave mirror has a negative f
        if (im.atInfinity) { ok(Math.abs(q.m) > 1e4, 'image very far away, ' + text(s), 'm = ' + q.m); return; }
        near(q.m / im.m, 1, 2e-4 * Math.max(1, Math.abs(im.m)), 'm of the traced picture, ' + text(s));
        ok((q.m > 0) === (im.m > 0), 'upright or upside down, ' + text(s));
        // What a small eye hole 200 cm away sees: the image of height m·h stands m·d behind the glass.
        var seen = im.m * E.EYE / (E.EYE + im.m * d);
        near(q.seen / seen, 1, 2e-4 * Math.max(1, Math.abs(seen)), 'size seen by the eye, ' + text(s));
      }); });
    });
    [[null, 5], [Infinity, 30], [0, 80]].forEach(function (p) {
      near(E.measure({ kind: 'mirror', f: p[0], d: p[1] }).m, 1, 1e-6, 'a plane mirror gives m = 1, d = ' + p[1]);
      near(E.measure({ kind: 'plate', f: p[0], d: p[1] }).m, 1, 1e-6, 'flat glass gives m = 1, d = ' + p[1]);
    });

    group = 'How the picture changes with the distance';
    var last = 0;
    [2, 5, 8, 11, 14].forEach(function (d) { var m = E.measure({ kind: 'mirror', f: 15, d: d }).seen; ok(m > last && m > 1, 'concave mirror, inside F: grows, d = ' + d, 'seen ' + m); last = m; });
    last = Infinity;
    [18, 22, 30, 45, 80].forEach(function (d) { var m = E.measure({ kind: 'mirror', f: 15, d: d }).seen; ok(m < 0 && -m < last, 'concave mirror, outside F: upside down and shrinks, d = ' + d, 'seen ' + m); last = -m; });
    last = 1;
    [2, 10, 30, 80].forEach(function (d) { var m = E.measure({ kind: 'mirror', f: -15, d: d }).seen; ok(m > 0 && m < last, 'convex mirror: upright and smaller, d = ' + d, 'seen ' + m); last = m; });
    ok(E.glassRadius({ kind: 'mirror', f: 15, d: 5 }) === E.glassRadius({ kind: 'mirror', f: 15, d: 90 }), 'the glass keeps its size when only d changes');

    group = 'The law of reflection on the true sphere';
    // Away from the axis: compare the traced ray with an independent construction in Optics (hit point and reflect).
    [15, -15].forEach(function (f) { [1, 3, 5, 6.4].forEach(function (y) {
      var R = 2 * f, c = { x: R, y: 0 }, eye = { x: E.EYE, y: 0 }, dir = O.unit({ x: -E.EYE, y: y });
      var hits = O.rayCircle(eye, dir, c, Math.abs(R)).map(function (h) { return typeof h === 'number' ? h : h.t; }).sort(function (a, b) { return a - b; });
      var t = f > 0 ? hits[hits.length - 1] : hits[0], P = O.add(eye, O.mul(dir, t)), out = O.reflect(dir, O.unit(O.sub(c, P))), d = 40;
      near(E.locate({ kind: 'mirror', f: f, d: d }, 0, y).y, P.y + out.y / out.x * (d - P.x), 1e-9, 'ray at height ' + y + ' cm, f = ' + f);
    }); });

    group = 'Left, right, up and down';
    function quarter(s) { var p = E.locate(s, 1, 1); return (p.y > 0 ? 'up' : 'down') + ' ' + (p.x > 0 ? 'right' : 'left'); }
    [['mirror', null, 20, 'up left'], ['mirror', -15, 30, 'up left'], ['mirror', 15, 6, 'up left'], ['mirror', 15, 40, 'down right'],
      ['lens', 15, 6, 'up right'], ['lens', 15, 40, 'down left'], ['lens', -15, 30, 'up right'], ['plate', null, 30, 'up right']].forEach(function (c) {
      ok(quarter({ kind: c[0], f: c[1], d: c[2] }) === c[3], 'the upper right of the glass shows the part "' + c[3] + '" of the object, ' + c.slice(0, 3).join(' '), quarter({ kind: c[0], f: c[1], d: c[2] }));
    });

    group = 'The traced pixels';
    var scene = testScene(), n = 200;
    [['mirror', null, 20, 'green red yellow blue'], ['mirror', -15, 30, 'green red yellow blue'], ['mirror', 15, 6, 'green red yellow blue'],
      ['mirror', 15, 40, 'blue yellow red green'], ['lens', 15, 6, 'red green blue yellow'], ['lens', 15, 40, 'yellow blue green red'], ['plate', null, 20, 'red green blue yellow']].forEach(function (c) {
      var s = { kind: c[0], f: c[1], d: c[2] }, p = E.trace(s, scene, n, new Uint8ClampedArray(n * n * 4)), FR = E.FRAMES.auto;
      var cx = Math.round(n / 2 * (1 + FR.cx)), cy = Math.round(n / 2 * (1 + FR.cy));
      function at(dx, dy) { return colour(p, ((cy + dy) * n + cx + dx) * 4); }
      var got = [at(-8, -8), at(8, -8), at(-8, 8), at(8, 8)].join(' ');
      ok(got === c[3], 'four quarters, ' + text(s), got);
      // Height of the 8 cm object in the picture, counted in pixels along a line close to the axis.
      var q = E.measure(s), want = 8 * Math.abs(q.seen) / E.glassRadius(s) * FR.unit * n / 2, count = 0, k;
      for (k = -75; k <= 75; k++) { if (at(3, k) !== 'black') { count++; } }
      if (want < 140) { near(count / want, 1, 0.16, 'height in pixels, ' + text(s)); }
    });
    ok(E.blur({ kind: 'mirror', f: 15, d: 15 }) > 0 && E.blur({ kind: 'mirror', f: 15, d: 45 }) === 0, 'blurred near F, sharp far from F');

    group = 'No broken numbers';
    ['mirror', 'lens', 'plate', 'none'].forEach(function (kind) { [10, 15, 25, -4, -15, null].forEach(function (f) { ['auto', 'spoon', 'sidemirror', 'none'].forEach(function (frame) {
      // d = f, d where the traced picture turns over (1/d = 1/f − 1/EYE), and extreme values
      var list = [0, 0.5, 15, 100, 1e9]; if (f > 0) { list.push(f, f + 1e-9, f - 1e-9, f * E.EYE / (E.EYE - f)); }
      var bad = '';
      list.forEach(function (d) {
        var s = { kind: kind, f: f, d: d, frame: frame }, q = E.measure(s), b = E.blur(s), x, a;
        if (isNaN(q.m) || isNaN(q.seen) || !isFinite(b)) { bad += ' measure d=' + d; }
        for (x = 0; x <= 7; x += 0.5) { a = E.locate(s, x, -x); if (!isFinite(a.x) || !isFinite(a.y)) { bad += ' ray d=' + d; } }
        var p = E.trace(s, scene, 24, new Float32Array(24 * 24 * 4)), i, seen = 0;
        for (i = 0; i < p.length; i++) { if (!isFinite(p[i]) || p[i] < 0 || p[i] > 255.01) { bad += ' pixel d=' + d; break; } }
        for (i = 3; i < p.length; i += 4) { if (p[i] === 255) { seen++; } }
        if (!seen) { bad += ' empty d=' + d; }
      });
      ok(!bad, kind + ' f=' + f + ' frame=' + frame, bad);
    }); }); });
    ['toy', 'cap', 'grid', 'words', 'no such thing'].forEach(function (o) { ok(/^The /.test(E.describe({ kind: 'mirror', f: 15, d: 40, object: o })), 'text for ' + o); });
    ok(!isNaN(E.measure({}).m) && !isNaN(E.measure().m), 'an empty description gives a plane mirror');
    ok(E.paint(null, {}) === false && E.paint({ width: 9, height: 9 }, { kind: 'lens', f: 15, d: 5 }) === false, 'without a canvas nothing happens');

    group = 'Speed';
    var t = Date.now(), out = new Uint8ClampedArray(400 * 400 * 4), i;
    for (i = 0; i < 20; i++) { E.trace({ kind: 'mirror', f: 15, d: 6 + 3 * i }, scene, 400, out); }
    t = (Date.now() - t) / 20; ok(t < 100, 'one picture of 400 × 400 pixels is traced quickly', t + ' ms');

    var passed = results.filter(function (x) { return x.ok; }).length;
    return { results: results, passed: passed, failed: results.length - passed, ms: t };
  }

  return { run: run };
}));
