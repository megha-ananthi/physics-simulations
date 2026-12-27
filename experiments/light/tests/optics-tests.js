/*
 * optics-tests.js — checks that the physics engine (js/optics.js) gives correct answers.
 *
 * Two ways to run it:
 *   1. Open tests/tests.html in a browser (no installation needed).
 *   2. Optional, for developers:  node tests/optics-tests.js
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory(require('../js/optics.js'));
    if (require.main === module) {
      var res = module.exports.run();
      res.results.forEach(function (r) { if (!r.ok) { console.log('FAIL  ' + r.group + ': ' + r.name + '  ' + r.detail); } });
      console.log(res.passed + ' passed, ' + res.failed + ' failed, ' + res.results.length + ' checks');
      process.exit(res.failed ? 1 : 0);
    }
  } else { root.OpticsTests = factory(root.Optics); }
}(typeof self !== 'undefined' ? self : this, function (O) {
  'use strict';

  function run() {
    var results = [], group = '';
    function ok(cond, name, detail) { results.push({ group: group, name: name, ok: !!cond, detail: detail || '' }); }
    function near(a, b, tol, name) { ok(Math.abs(a - b) <= (tol == null ? 1e-6 : tol), name, 'got ' + a + ', expected ' + b); }
    var DEG = Math.PI / 180;

    /* 1. Law of reflection */
    group = 'Law of reflection';
    [-25, -10, 0, 15, 30].forEach(function (tilt) {
      var n = { x: Math.sin(tilt * DEG), y: -Math.cos(tilt * DEG) };
      for (var i = 0; i <= 85; i += 5) {
        var src = { x: Math.sin((tilt - i) * DEG), y: -Math.cos((tilt - i) * DEG) };
        var d = O.mul(src, -1), r = O.reflect(d, n);
        near(O.angleToNormal(d, n), i, 1e-7, 'angle of incidence is ' + i + '° (tilt ' + tilt + '°)');
        near(O.angleToNormal(r, n), i, 1e-7, 'angle of reflection equals ' + i + '° (tilt ' + tilt + '°)');
        near(O.len(r), 1, 1e-9, 'reflected ray keeps its length');
        ok(O.dot(r, n) > -1e-9, 'reflected ray leaves the mirror on the shiny side');
      }
    });
    var back = O.reflect({ x: 0, y: 1 }, { x: 0, y: -1 });
    near(back.x, 0, 1e-12, 'ray along the normal comes straight back (x)');
    near(back.y, -1, 1e-12, 'ray along the normal comes straight back (y)');

    /* 2. Plane mirror image */
    group = 'Plane mirror';
    var a = { x: 560, y: 60 }, b = { x: 560, y: 460 };
    [[320, 200], [100, 400], [500, 120], [437.5, 333]].forEach(function (o) {
      var obj = { x: o[0], y: o[1] }, img = O.reflectPoint(obj, a, b);
      near(img.x - 560, 560 - obj.x, 1e-9, 'image is as far behind the mirror as the object is in front');
      near(img.y, obj.y, 1e-9, 'image is level with the object');
      [[200, 420], [80, 90], [450, 300]].forEach(function (e) {
        var eye = { x: e[0], y: e[1] };
        var hit = O.intersectLines(img, O.sub(eye, img), a, O.sub(b, a)).point;
        var iAng = O.angleToNormal(O.sub(hit, obj), { x: -1, y: 0 });
        var rAng = O.angleToNormal(O.sub(eye, hit), { x: -1, y: 0 });
        near(iAng, rAng, 1e-7, 'ray from object to eye obeys ∠i = ∠r');
      });
    });
    var tilted = O.reflectPoint({ x: 0, y: 0 }, { x: 0, y: 10 }, { x: 10, y: 0 });
    near(tilted.x, 10, 1e-9, 'image in a tilted mirror (x)'); near(tilted.y, 10, 1e-9, 'image in a tilted mirror (y)');

    /* 3. Mirror formula */
    group = 'Mirror formula';
    var cases = [
      [-45, -15, -22.5, -0.5], [-30, -15, -30, -1], [-20, -15, -60, -3], [-10, -15, 30, 3],
      [-60, -20, -30, -0.5], [-30, 15, 10, 1 / 3], [-20, 20, 10, 0.5], [-10, -20, 20, 2]
    ];
    cases.forEach(function (c) {
      var r = O.mirrorImage(c[0], c[1]);
      near(r.v, c[2], 1e-9, 'v for u=' + c[0] + ', f=' + c[1]);
      near(r.m, c[3], 1e-9, 'm for u=' + c[0] + ', f=' + c[1]);
    });
    ok(O.mirrorImage(-15, -15).atInfinity, 'object at F of a concave mirror → image at infinity');
    var u, f, r, dsc;
    for (f = 10; f <= 30; f += 5) {
      for (u = -3; u >= -120; u -= 1.7) {
        r = O.mirrorImage(u, -f);
        if (!r.atInfinity) {
          near(1 / r.v + 1 / u, 1 / -f, 1e-9, 'concave: 1/v + 1/u = 1/f');
          dsc = O.describe('mirror', r, 1e-9);
          var d = -u;
          if (d > 2 * f + 1e-6) { ok(dsc.real && !dsc.erect && dsc.size === 'diminished' && -r.v > f && -r.v < 2 * f, 'beyond C → real, inverted, diminished, between F and C', 'u=' + u + ' f=' + f); }
          else if (d > f + 1e-6 && d < 2 * f - 1e-6) { ok(dsc.real && !dsc.erect && dsc.size === 'enlarged' && -r.v > 2 * f, 'between C and F → real, inverted, enlarged, beyond C', 'u=' + u + ' f=' + f); }
          else if (d < f - 1e-6) { ok(!dsc.real && dsc.erect && dsc.size === 'enlarged' && r.v > 0, 'between F and P → virtual, erect, enlarged, behind the mirror', 'u=' + u + ' f=' + f); }
        }
        r = O.mirrorImage(u, f);
        near(1 / r.v + 1 / u, 1 / f, 1e-9, 'convex: 1/v + 1/u = 1/f');
        dsc = O.describe('mirror', r, 1e-9);
        ok(!dsc.real && dsc.erect && dsc.size === 'diminished' && r.v > 0 && r.v < f, 'convex → always virtual, erect, diminished, between P and F', 'u=' + u + ' f=' + f);
      }
    }
    r = O.mirrorImage(-30, -15); dsc = O.describe('mirror', r);
    ok(dsc.real && !dsc.erect && dsc.size === 'same', 'object at C → real, inverted, same size');
    ok(O.mirrorZone(-40, -15) === 'beyondC' && O.mirrorZone(-30, -15) === 'atC' && O.mirrorZone(-20, -15) === 'betweenCF' &&
       O.mirrorZone(-15, -15) === 'atF' && O.mirrorZone(-8, -15) === 'betweenFP' && O.mirrorZone(-8, 15) === 'convex', 'object zones are named correctly');

    /* 4. Lens formula */
    group = 'Lens formula';
    [[-45, 15, 22.5, -0.5], [-30, 15, 30, -1], [-20, 15, 60, -3], [-10, 15, -30, 3], [-30, -15, -10, 1 / 3], [-15, -15, -7.5, 0.5]].forEach(function (c) {
      var q = O.lensImage(c[0], c[1]);
      near(q.v, c[2], 1e-9, 'v for u=' + c[0] + ', f=' + c[1]);
      near(q.m, c[3], 1e-9, 'm for u=' + c[0] + ', f=' + c[1]);
    });
    ok(O.lensImage(-15, 15).atInfinity, 'object at F1 of a convex lens → image at infinity');
    for (f = 10; f <= 30; f += 5) {
      for (u = -3; u >= -120; u -= 1.7) {
        r = O.lensImage(u, f);
        if (!r.atInfinity) {
          near(1 / r.v - 1 / u, 1 / f, 1e-9, 'convex lens: 1/v − 1/u = 1/f');
          dsc = O.describe('lens', r, 1e-9);
          var dd = -u;
          if (dd > 2 * f + 1e-6) { ok(dsc.real && !dsc.erect && dsc.size === 'diminished' && r.v > f && r.v < 2 * f, 'beyond 2F1 → real, inverted, diminished, between F2 and 2F2'); }
          else if (dd > f + 1e-6 && dd < 2 * f - 1e-6) { ok(dsc.real && !dsc.erect && dsc.size === 'enlarged' && r.v > 2 * f, 'between F1 and 2F1 → real, inverted, enlarged, beyond 2F2'); }
          else if (dd < f - 1e-6) { ok(!dsc.real && dsc.erect && dsc.size === 'enlarged' && r.v < 0, 'between F1 and O → virtual, erect, enlarged, same side'); }
        }
        r = O.lensImage(u, -f);
        near(1 / r.v - 1 / u, 1 / -f, 1e-9, 'concave lens: 1/v − 1/u = 1/f');
        dsc = O.describe('lens', r, 1e-9);
        ok(!dsc.real && dsc.erect && dsc.size === 'diminished' && r.v < 0 && -r.v < f, 'concave lens → always virtual, erect, diminished, between F1 and O');
      }
    }
    ok(O.lensZone(-40, 15) === 'beyond2F' && O.lensZone(-30, 15) === 'at2F' && O.lensZone(-20, 15) === 'betweenF2F' &&
       O.lensZone(-15, 15) === 'atF' && O.lensZone(-8, 15) === 'betweenFO' && O.lensZone(-8, -15) === 'concave', 'lens object zones are named correctly');

    /* 5. Ray diagrams agree with the formulas */
    group = 'Ray diagrams';
    function onLine(ray, pt) { // does the (extended) reflected / refracted ray pass through pt?
      var w = O.sub(pt, ray.hit);
      return Math.abs(O.cross(O.unit(ray.dir), w)) < 1e-6 * Math.max(1, O.len(w));
    }
    [-15, 15, -22, 12].forEach(function (ff) {
      [-5, -9, -14, -21, -30, -44, -47.3, -90].forEach(function (uu) {
        [4, 8].forEach(function (hh) {
          var im = O.mirrorImage(uu, ff);
          if (!im.atInfinity) {
            O.mirrorRays(uu, hh, ff).forEach(function (ray) {
              if (ray.valid) { ok(onLine(ray, { x: im.v, y: im.m * hh }), 'mirror ray ' + ray.id + ' passes through the image point', 'u=' + uu + ' f=' + ff); ok(ray.dir.x < 0, 'mirror ray ' + ray.id + ' travels back to the left'); }
            });
          }
          var li = O.lensImage(uu, ff);
          if (!li.atInfinity) {
            O.lensRays(uu, hh, ff).forEach(function (ray) {
              if (ray.valid) { ok(onLine(ray, { x: li.v, y: li.m * hh }), 'lens ray ' + ray.id + ' passes through the image point', 'u=' + uu + ' f=' + ff); ok(ray.dir.x > 0, 'lens ray ' + ray.id + ' travels on to the right'); }
            });
          }
        });
      });
    });
    var par = O.mirrorRays(-15, 6, -15);
    ok(Math.abs(O.cross(O.unit(par[0].dir), O.unit(par[3].dir))) < 1e-9, 'object at F: reflected rays 1 and 4 are parallel');
    ok(!par[1].valid, 'object at F: the ray "through F" cannot be drawn');

    /* 6. Refraction */
    group = 'Refraction (Snell\'s law)';
    near(O.snell(1, 1.33, 45).r, Math.asin(Math.sin(45 * DEG) / 1.33) / DEG, 1e-9, 'air → water at 45°');
    near(O.snell(1, 1.33, 45).r, 32.12, 0.01, 'air → water at 45° is about 32.1°');
    near(O.snell(1, 1.52, 30).r, 19.20, 0.01, 'air → glass at 30° is about 19.2°');
    near(O.snell(1, 1.33, 0).r, 0, 1e-12, 'along the normal: no bending');
    for (var ia = 5; ia <= 85; ia += 10) {
      var rr = O.snell(1, 1.52, ia).r;
      ok(rr < ia, 'into glass the ray bends towards the normal (i=' + ia + '°)');
      near(O.snell(1.52, 1, rr).r, ia, 1e-9, 'the path of light is reversible (i=' + ia + '°)');
      var dv = { x: Math.sin(ia * DEG), y: Math.cos(ia * DEG) };
      var out = O.refract(dv, { x: 0, y: -1 }, 1, 1.52);
      near(O.angleToNormal(out, { x: 0, y: 1 }), rr, 1e-7, 'vector refraction agrees with Snell\'s law (i=' + ia + '°)');
    }
    ok(O.snell(1.33, 1, 60).tir, 'water → air at 60°: total internal reflection');
    near(O.snell(1.33, 1, 60).critical, 48.75, 0.01, 'critical angle of water is about 48.8°');
    ok(O.refract({ x: Math.sin(60 * DEG), y: -Math.cos(60 * DEG) }, { x: 0, y: 1 }, 1.33, 1) === null, 'vector refraction also reports total internal reflection');

    /* 7. Exact tracing on a spherical mirror */
    group = 'Spherical mirror (exact rays)';
    ['concave', 'convex'].forEach(function (type) {
      [240, 360, 480].forEach(function (R) {
        var m = { px: 760, py: 230, R: R, A: 170, type: type };
        var h = O.hitMirror({ x: 40, y: 231 }, { x: 1, y: 0 }, m);
        ok(!!h, type + ': a ray near the axis hits the mirror');
        var tAxis = (230 - h.point.y) / h.dir.y, xAxis = h.point.x + tAxis * h.dir.x;
        near(xAxis, type === 'concave' ? 760 - R / 2 : 760 + R / 2, 0.01, type + ': rays near the axis meet (or seem to come from) F at R/2  (R=' + R + ')');
        [-150, -90, -30, 30, 90, 150].forEach(function (y) {
          var hit = O.hitMirror({ x: 40, y: 230 + y }, { x: 1, y: 0 }, m);
          near(O.angleToNormal({ x: 1, y: 0 }, hit.normal), O.angleToNormal(hit.dir, hit.normal), 1e-7, type + ': ∠i = ∠r at height ' + y);
          near(hit.point.x, O.mirrorSurfaceX(m, y), 1e-6, type + ': the hit point lies on the drawn mirror');
          ok(hit.dir.x < 0, type + ': the ray is sent back');
          if (type === 'concave') { ok(hit.dir.y * y < 0, 'concave: reflected ray heads towards the axis (converges)'); }
          else { ok(hit.dir.y * y > 0, 'convex: reflected ray heads away from the axis (diverges)'); }
        });
        var c = type === 'concave' ? { x: 760 - R, y: 230 } : { x: 760 + R, y: 230 };
        var start = { x: 100, y: 180 }, dir = O.unit(O.sub(c, start));
        var hc = O.hitMirror(start, dir, m);
        if (hc) { near(O.cross(O.unit(hc.dir), dir), 0, 1e-9, type + ': a ray aimed at C comes back along its own path'); }
      });
    });
    var pm = O.hitMirror({ x: 40, y: 200 }, { x: 1, y: 0.2 }, { px: 760, py: 230, A: 170, type: 'plane' });
    near(pm.dir.x, -1, 1e-12, 'plane mirror reverses the x-direction'); near(pm.dir.y, 0.2, 1e-12, 'plane mirror keeps the y-direction');
    // bulb at F of a concave mirror gives a (nearly) parallel beam
    var mm = { px: 760, py: 230, R: 400, A: 120, type: 'concave' };
    var hb = O.hitMirror({ x: 560, y: 230 }, O.unit({ x: 200, y: 30 }), mm);
    ok(Math.abs(Math.atan2(hb.dir.y, -hb.dir.x) / DEG) < 0.5, 'bulb at F: reflected ray is parallel to the axis (within 0.5°)');

    /* 8. Exact tracing through a real lens */
    group = 'Lens (exact rays)';
    [{ type: 'convex', R: 260, T: 60 }, { type: 'convex', R: 380, T: 40 }, { type: 'concave', R: 260, T: 10 }, { type: 'concave', R: 380, T: 12 }].forEach(function (s) {
      var L = { x: 500, y: 230, R: s.R, A: 110, T: s.T, n: 1.5, type: s.type };
      var tr = O.traceLens({ x: 40, y: 230.5 }, { x: 1, y: 0 }, L);
      ok(!!tr, s.type + ' lens: a ray near the axis passes through');
      var p2 = tr.points[1], tA = (230 - p2.y) / tr.dir.y, xA = p2.x + tA * tr.dir.x;
      var th = O.thickLensFocus(L);
      near(xA, 500 + th.backFocus, 0.05, s.type + ' lens: focus found by ray tracing matches the lens-maker\'s formula (R=' + s.R + ')');
      [-90, -45, 45, 90].forEach(function (y) {
        var t2 = O.traceLens({ x: 40, y: 230 + y }, { x: 1, y: 0 }, L);
        ok(!!t2 && t2.dir.x > 0, s.type + ' lens: ray at height ' + y + ' passes through');
        if (s.type === 'convex') { ok(t2.dir.y * y < 0, 'convex lens bends the ray towards the axis (converges)'); }
        else { ok(t2.dir.y * y > 0, 'concave lens bends the ray away from the axis (diverges)'); }
      });
      var mid = O.traceLens({ x: 40, y: 230 }, { x: 1, y: 0 }, L);
      near(mid.dir.y, 0, 1e-12, s.type + ' lens: the ray along the axis goes straight through');
    });
    var plate = O.traceLens({ x: 40, y: 200 }, { x: 1, y: 0 }, { x: 500, y: 230, A: 110, T: 16, n: 1.5, type: 'plate' });
    near(plate.dir.y, 0, 1e-12, 'flat glass plate: the beam passes straight through');
    var slant = O.traceLens({ x: 40, y: 200 }, O.unit({ x: 1, y: 0.3 }), { x: 500, y: 230, A: 200, T: 40, n: 1.5, type: 'plate' });
    near(O.cross(slant.dir, O.unit({ x: 1, y: 0.3 })), 0, 1e-9, 'flat glass plate: a slanted ray comes out parallel to its first direction');

    /* 9. Screen test and field of view */
    group = 'Screen and field of view';
    near(O.blurDiameter(8, 30, 30), 0, 1e-12, 'screen at the image position → sharp (no blur)');
    near(O.blurDiameter(8, 30, 45), 4, 1e-12, 'screen 1.5× too far → blur is half the lens width');
    ok(O.blurDiameter(8, 30, 20) > O.blurDiameter(8, 30, 25), 'blur grows as the screen moves away from the image position');
    var eye = { x: 560, y: 230 };
    var pf = O.mirrorFov(eye, { x: 720, y: 230, half: 45, R: Infinity });
    near(pf.angle, 2 * Math.atan(45 / 160) / DEG, 1e-7, 'plane mirror field of view = 2·atan(half-width / distance)');
    var last = 1e9;
    [80, 120, 200, 400, 4000].forEach(function (R) {
      var cf = O.mirrorFov(eye, { x: 720, y: 230, half: 45, R: R });
      ok(cf.angle > pf.angle, 'convex mirror (R=' + R + ') shows a wider view than a plane mirror');
      ok(cf.angle < last, 'a more strongly curved mirror gives a wider view'); last = cf.angle;
    });
    near(O.mirrorFov(eye, { x: 720, y: 230, half: 45, R: 1e7 }).angle, pf.angle, 0.01, 'a very gently curved mirror behaves like a plane mirror');

    /* 10. Ray diagrams of curved mirrors: at least two rays, all through the image point */
    group = 'Ray diagram';
    [-10, -15, -20, -25, 10, 15, 20, 25].forEach(function (f) {
      var few = 0, miss = 0;
      for (var dd = 3; dd <= 100; dd += 0.5) {
        var D = O.mirrorDiagram(-dd, Math.min(8, Math.floor(1.1 * Math.abs(f)) / 2), f, 16, [1, 3]);
        if (D.rays.length < 2) { few += 1; }
        if (D.image && !D.image.atInfinity && isFinite(D.image.v)) {
          var I = { x: D.image.v, y: D.image.m * Math.min(8, Math.floor(1.1 * Math.abs(f)) / 2) };
          D.rays.forEach(function (r) { var w = { x: I.x - r.hit.x, y: I.y - r.hit.y }, L = O.len(w); if (L > 1e-6 && Math.abs(O.cross(O.unit(r.dir), w)) / L > 1e-6) { miss += 1; } });
        }
      }
      ok(few === 0, 'f = ' + f + ' cm: at least two rays at every distance', String(few));
      ok(miss === 0, 'f = ' + f + ' cm: every reflected ray points through the image', String(miss));
    });

    var passed = results.filter(function (x) { return x.ok; }).length;
    return { results: results, passed: passed, failed: results.length - passed };
  }

  return { run: run };
}));
