/*
 * optics.js — the physics engine of the simulation.
 *
 * Everything the diagrams show is calculated here. Nothing is drawn "by eye".
 *
 *   Reflection      r = d − 2(d·n)n            (law of reflection, vector form)
 *   Mirror formula  1/v + 1/u = 1/f, m = −v/u  (New Cartesian sign convention)
 *   Lens formula    1/v − 1/u = 1/f, m =  v/u
 *   Refraction      n1 sin i = n2 sin r        (Snell's law)
 *
 * Sign convention (New Cartesian): the pole / optical centre is the origin,
 * light travels from left to right, distances to the right are positive,
 * heights above the principal axis are positive.
 *
 * This file has no dependency and does not touch the page, so the same file
 * is used by the website and by the tests in the "tests" folder.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) { module.exports = factory(); }
  else { root.Optics = factory(); }
}(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  var DEG = Math.PI / 180;
  var EPS = 1e-9;

  /* ---------- small vector helpers ---------- */
  function vec(x, y) { return { x: x, y: y }; }
  function add(a, b) { return { x: a.x + b.x, y: a.y + b.y }; }
  function sub(a, b) { return { x: a.x - b.x, y: a.y - b.y }; }
  function mul(a, k) { return { x: a.x * k, y: a.y * k }; }
  function dot(a, b) { return a.x * b.x + a.y * b.y; }
  function cross(a, b) { return a.x * b.y - a.y * b.x; }
  function len(a) { return Math.sqrt(a.x * a.x + a.y * a.y); }
  function unit(a) { var l = len(a); return l < EPS ? { x: 0, y: 0 } : { x: a.x / l, y: a.y / l }; }
  function dist(a, b) { return len(sub(a, b)); }

  /* ---------- reflection ---------- */

  /** Reflect direction d in a surface whose normal is n (n may point either way). */
  function reflect(d, n) {
    var u = unit(n), k = 2 * dot(d, u);
    return { x: d.x - k * u.x, y: d.y - k * u.y };
  }

  /** Angle between two directions, in degrees, 0 to 180. */
  function angleBetween(a, b) {
    var c = dot(unit(a), unit(b));
    if (c > 1) { c = 1; } if (c < -1) { c = -1; }
    return Math.acos(c) / DEG;
  }

  /** Angle between a ray (either direction along it) and the normal line, 0 to 90 degrees. */
  function angleToNormal(d, n) {
    var a = angleBetween(d, n);
    return a > 90 ? 180 - a : a;
  }

  /** Mirror image of point p in the straight line through a and b (plane mirror). */
  function reflectPoint(p, a, b) {
    var ab = unit(sub(b, a)), t = dot(sub(p, a), ab), foot = add(a, mul(ab, t));
    return { x: 2 * foot.x - p.x, y: 2 * foot.y - p.y };
  }

  /* ---------- intersections ---------- */

  /** Intersection of p + t·d and q + s·e. Returns {t, s, point} or null if parallel. */
  function intersectLines(p, d, q, e) {
    var den = cross(d, e);
    if (Math.abs(den) < EPS) { return null; }
    var w = sub(q, p);
    var t = cross(w, e) / den, s = cross(w, d) / den;
    return { t: t, s: s, point: add(p, mul(d, t)) };
  }

  /** Where the ray p + t·d (t > 0) meets the segment a–b, or null. */
  function rayHitsSegment(p, d, a, b) {
    var r = intersectLines(p, d, a, sub(b, a));
    if (!r || r.t <= 1e-6 || r.s < -1e-9 || r.s > 1 + 1e-9) { return null; }
    return r;
  }

  /** Values of t where p + t·d meets the circle (centre c, radius R), smallest first. */
  function rayCircle(p, d, c, R) {
    var L = len(d);
    if (L < EPS) { return []; }
    var u = { x: d.x / L, y: d.y / L }, m = sub(p, c);
    var b = dot(m, u), disc = b * b - (dot(m, m) - R * R);
    if (disc < 0) { return []; }
    var s = Math.sqrt(disc);
    return [(-b - s) / L, (-b + s) / L];
  }

  /* ---------- mirror and lens formulas (paraxial) ---------- */

  /**
   * Spherical mirror. u = object distance (negative: object in front),
   * f = focal length (negative for concave, positive for convex).
   * 1/v + 1/u = 1/f  →  v = u·f / (u − f),  m = −v/u.
   */
  function mirrorImage(u, f) {
    var den = u - f;
    if (Math.abs(den) < 1e-9) { return { v: Infinity, m: Infinity, atInfinity: true }; }
    var v = u * f / den;
    return { v: v, m: -v / u, atInfinity: false };
  }

  /**
   * Thin lens. u = object distance (negative: object on the left),
   * f = focal length (positive for convex, negative for concave).
   * 1/v − 1/u = 1/f  →  v = u·f / (u + f),  m = v/u.
   */
  function lensImage(u, f) {
    var den = u + f;
    if (Math.abs(den) < 1e-9) { return { v: Infinity, m: Infinity, atInfinity: true }; }
    var v = u * f / den;
    return { v: v, m: v / u, atInfinity: false };
  }

  /**
   * Describe an image in words.
   * kind: 'mirror' or 'lens'. res: result of mirrorImage / lensImage.
   * A mirror image is real when it is in front of the mirror (v < 0).
   * A lens image is real when it is on the far side of the lens (v > 0).
   */
  function describe(kind, res, tol) {
    tol = tol == null ? 0.02 : tol;
    if (res.atInfinity) {
      return { atInfinity: true, real: null, erect: null, size: 'infinite' };
    }
    var real = kind === 'mirror' ? res.v < 0 : res.v > 0;
    var am = Math.abs(res.m);
    var size = Math.abs(am - 1) <= tol ? 'same' : (am > 1 ? 'enlarged' : 'diminished');
    return { atInfinity: false, real: real, erect: res.m > 0, size: size };
  }

  /** Where is the object, compared with F and C of a mirror? (u negative, f signed, tol in the same unit) */
  function mirrorZone(u, f, tol) {
    tol = tol == null ? 0.25 : tol;
    if (f > 0) { return 'convex'; }
    var d = -u, F = -f, C = 2 * F;
    if (Math.abs(d - F) <= tol) { return 'atF'; }
    if (Math.abs(d - C) <= tol) { return 'atC'; }
    if (d > C) { return 'beyondC'; }
    if (d > F) { return 'betweenCF'; }
    return 'betweenFP';
  }

  /** Where is the object, compared with F1 and 2F1 of a lens? */
  function lensZone(u, f, tol) {
    tol = tol == null ? 0.25 : tol;
    if (f < 0) { return 'concave'; }
    var d = -u;
    if (Math.abs(d - f) <= tol) { return 'atF'; }
    if (Math.abs(d - 2 * f) <= tol) { return 'at2F'; }
    if (d > 2 * f) { return 'beyond2F'; }
    if (d > f) { return 'betweenF2F'; }
    return 'betweenFO';
  }

  /**
   * The four standard rays for a spherical mirror .
   * Coordinates: pole at (0,0), object tip at (u, h), y upwards.
   * Rays turn at the vertical line through the pole (small-aperture model),
   * so every reflected ray passes exactly through the image point (v, m·h).
   * Each ray: { id, valid, hit:{x,y}, dir:{x,y} (after reflection), aim:{x,y}|null }
   *   1: parallel to the axis → through F (concave) / as if from F (convex)
   *   2: through F (concave) / towards F (convex) → parallel to the axis
   *   3: through C (concave) / towards C (convex) → back along the same path
   *   4: to the pole → reflected at an equal angle to the axis
   */
  function mirrorRays(u, h, f) {
    var rays = [];
    var F = { x: f, y: 0 }, C = { x: 2 * f, y: 0 };
    // Ray 1
    rays.push({ id: 1, valid: true, hit: { x: 0, y: h },
      dir: f < 0 ? { x: f, y: -h } : { x: -f, y: h },
      aim: f > 0 ? F : null, through: F });
    // Ray 2
    var ok2 = Math.abs(f - u) > 1e-9;
    var y2 = ok2 ? h * f / (f - u) : NaN;
    rays.push({ id: 2, valid: ok2, hit: { x: 0, y: y2 }, dir: { x: -1, y: 0 },
      aim: f > 0 ? F : null, through: F });
    // Ray 3
    var ok3 = Math.abs(2 * f - u) > 1e-9;
    var y3 = ok3 ? h * 2 * f / (2 * f - u) : NaN;
    rays.push({ id: 3, valid: ok3, hit: { x: 0, y: y3 }, dir: { x: u, y: h - y3 },
      aim: f > 0 ? C : null, through: C });
    // Ray 4
    rays.push({ id: 4, valid: true, hit: { x: 0, y: 0 }, dir: { x: u, y: -h }, aim: null, through: null });
    return rays;
  }

  /**
   * The three standard rays for a thin lens .
   * Optical centre at (0,0), object tip at (u, h), y upwards. Rays turn at the lens plane.
   *   1: parallel to the axis → through F2 (convex) / as if from F1 (concave)
   *   2: through the optical centre → straight on
   *   3: through F1 (convex) / towards F2 (concave) → parallel to the axis
   */
  function lensRays(u, h, f) {
    var rays = [];
    rays.push({ id: 1, valid: true, hit: { x: 0, y: h },
      dir: f > 0 ? { x: f, y: -h } : { x: -f, y: h },
      aim: null, from: f < 0 ? { x: f, y: 0 } : null });
    rays.push({ id: 2, valid: true, hit: { x: 0, y: 0 }, dir: { x: -u, y: -h }, aim: null, from: null });
    var ok3 = Math.abs(f + u) > 1e-9;
    var y3 = ok3 ? h * f / (f + u) : NaN;
    rays.push({ id: 3, valid: ok3, hit: { x: 0, y: y3 }, dir: { x: 1, y: 0 },
      aim: f < 0 ? { x: -f, y: 0 } : null, from: null, through: { x: -f, y: 0 } });
    return rays;
  }

  /**
   * The rays to DRAW for a spherical mirror. Same four rays as mirrorRays, but every ray turns on the curved
   * surface itself (half-height A) and then runs exactly through the image point. If the image is virtual the
   * ray turns at the pole plane and runs away from the image. Rays that would miss the mirror are left out and replaced, so there are always at least two.
   * wanted: ray numbers asked for. Returns { rays: [{ id, hit, dir, ahead }], replaced: [ids], image }.
   * `ahead` is false when the object is nearer to the mirror than the point (F or C) that names the ray.
   */
  function mirrorDiagram(u, h, f, A, wanted) {
    var m = { px: 0, py: 0, R: 2 * Math.abs(f), A: A, type: f < 0 ? 'concave' : 'convex' };
    var res = mirrorImage(u, f), I = res.atInfinity ? null : { x: res.v, y: res.m * h }, T = { x: u, y: h };
    function make(id) {
      var aim = id === 2 ? f : (id === 3 ? 2 * f : null), d, ahead = true;
      if (id === 1) { d = { x: 1, y: 0 }; }
      else if (id === 4) { d = { x: -u, y: -h }; }
      else {
        d = { x: aim - u, y: -h };
        if (Math.abs(d.x) < 1e-9) { return null; }
        if (d.x < 0) { d = mul(d, -1); ahead = false; } // the point is behind the object: the ray comes from its direction
      }
      var hit = hitMirror(T, unit(d), m);
      if (!hit) { return null; }
      // a virtual image: turn at the dashed line through P, so that the rays trace back exactly to F and to the image
      var P = I && I.x > 0 ? { x: 0, y: T.y - u * d.y / d.x } : hit.point, out = !I ? { x: u, y: -h } : (I.x < P.x ? sub(I, P) : sub(P, I));
      out = unit(out);
      if (id === 2 && Math.abs(out.y) > 0.07) { return null; } // too steep to be called "parallel to the axis"
      return { id: id, hit: P, dir: out, ahead: ahead };
    }
    var rays = [], replaced = [], used = {};
    wanted.forEach(function (id) { var r = make(id); used[id] = true; if (r) { rays.push(r); } else { replaced.push(id); } });
    [4, 1, 3, 2].forEach(function (id) { if (rays.length < 2 && !used[id]) { var r = make(id); if (r) { r.substitute = true; rays.push(r); } } });
    rays.sort(function (a, b) { return a.id - b.id; });
    return { rays: rays, replaced: replaced, image: I };
  }

  /* ---------- refraction ---------- */

  /** Snell's law with angles in degrees. Returns {tir, r} (r = angle of refraction). */
  function snell(n1, n2, iDeg) {
    var s = n1 * Math.sin(iDeg * DEG) / n2;
    if (s > 1 + 1e-12) { return { tir: true, r: null, critical: Math.asin(n2 / n1) / DEG }; }
    if (s > 1) { s = 1; }
    return { tir: false, r: Math.asin(s) / DEG };
  }

  /**
   * Refract direction d at a surface with normal n, going from index n1 into n2.
   * Returns the new unit direction, or null for total internal reflection.
   */
  function refract(d, n, n1, n2) {
    var u = unit(d), nn = unit(n);
    var cosi = -dot(nn, u);
    if (cosi < 0) { nn = mul(nn, -1); cosi = -cosi; }
    var eta = n1 / n2;
    var k = 1 - eta * eta * (1 - cosi * cosi);
    if (k < 0) { return null; }
    var c = eta * cosi - Math.sqrt(k);
    return unit({ x: eta * u.x + c * nn.x, y: eta * u.y + c * nn.y });
  }

  /* ---------- exact ray tracing on real curved surfaces ---------- */

  /**
   * Exact reflection at a spherical mirror (no approximation).
   * m = { px, py, R, A, type } — pole at (px,py), radius R, half-height A,
   * type 'concave' | 'convex' | 'plane'. The shiny side faces left (−x).
   * Returns { point, normal, dir } or null if the ray misses the mirror.
   */
  function hitMirror(p, d, m) {
    if (m.type === 'plane') {
      var r = rayHitsSegment(p, d, { x: m.px, y: m.py - m.A }, { x: m.px, y: m.py + m.A });
      if (!r) { return null; }
      return { point: r.point, normal: { x: -1, y: 0 }, dir: reflect(d, { x: -1, y: 0 }) };
    }
    var c = m.type === 'concave' ? { x: m.px - m.R, y: m.py } : { x: m.px + m.R, y: m.py };
    var ts = rayCircle(p, d, c, m.R);
    for (var i = 0; i < ts.length; i++) {
      if (ts[i] <= 1e-6) { continue; }
      var pt = add(p, mul(d, ts[i]));
      var onArc = m.type === 'concave' ? pt.x >= c.x : pt.x <= c.x;
      if (onArc && Math.abs(pt.y - m.py) <= m.A + 1e-9) {
        var n = unit(sub(pt, c));
        return { point: pt, normal: n, dir: reflect(d, n) };
      }
    }
    return null;
  }

  /** x-position of a point of the mirror surface at height y above/below the pole. */
  function mirrorSurfaceX(m, y) {
    if (m.type === 'plane') { return m.px; }
    var s = Math.sqrt(Math.max(0, m.R * m.R - y * y));
    return m.type === 'concave' ? m.px - m.R + s : m.px + m.R - s;
  }

  /**
   * Exact refraction through a real (thick) lens with two spherical faces, or a flat glass plate.
   * L = { x, y, R, A, T, n, type } — centre (x,y), face radius R, half-height A,
   * centre thickness T, refractive index n, type 'convex' | 'concave' | 'plate'.
   * Light must travel left to right. Returns { points:[entry, exit], dir } or null if it misses.
   */
  function traceLens(p, d, L) {
    var h1, h2, n1, n2, inside, out, ts, c1, c2, pick;
    if (L.type === 'plate') {
      var xa = L.x - L.T / 2, xb = L.x + L.T / 2;
      if (Math.abs(d.x) < EPS) { return null; }
      h1 = add(p, mul(d, (xa - p.x) / d.x));
      if ((xa - p.x) / d.x <= 0 || Math.abs(h1.y - L.y) > L.A) { return null; }
      inside = refract(d, { x: -1, y: 0 }, 1, L.n);
      h2 = add(h1, mul(inside, (xb - h1.x) / inside.x));
      out = refract(inside, { x: -1, y: 0 }, L.n, 1);
      return { points: [h1, h2], dir: out, inside: inside };
    }
    if (L.type === 'convex') {
      c1 = { x: L.x - L.T / 2 + L.R, y: L.y };
      c2 = { x: L.x + L.T / 2 - L.R, y: L.y };
      ts = rayCircle(p, d, c1, L.R);
      if (!ts.length || ts[0] <= 1e-6) { return null; }
      h1 = add(p, mul(d, ts[0]));
      if (Math.abs(h1.y - L.y) > L.A) { return null; }
      n1 = unit(sub(h1, c1));
      inside = refract(d, n1, 1, L.n);
      if (!inside) { return null; }
      ts = rayCircle(h1, inside, c2, L.R);
      if (!ts.length) { return null; }
      h2 = add(h1, mul(inside, ts[1]));
      n2 = unit(sub(c2, h2));
      out = refract(inside, n2, L.n, 1);
      if (!out) { return null; }
      return { points: [h1, h2], dir: out, inside: inside };
    }
    // concave (both faces curve inwards)
    c1 = { x: L.x - L.T / 2 - L.R, y: L.y };
    c2 = { x: L.x + L.T / 2 + L.R, y: L.y };
    ts = rayCircle(p, d, c1, L.R);
    if (!ts.length) { return null; }
    pick = ts[1];
    if (pick <= 1e-6) { return null; }
    h1 = add(p, mul(d, pick));
    if (Math.abs(h1.y - L.y) > L.A) { return null; }
    n1 = unit(sub(c1, h1));
    inside = refract(d, n1, 1, L.n);
    if (!inside) { return null; }
    ts = rayCircle(h1, inside, c2, L.R);
    if (!ts.length || ts[0] <= 1e-9) { return null; }
    h2 = add(h1, mul(inside, ts[0]));
    if (Math.abs(h2.y - L.y) > L.A * 1.3) { return null; }
    n2 = unit(sub(h2, c2));
    out = refract(inside, n2, L.n, 1);
    if (!out) { return null; }
    return { points: [h1, h2], dir: out, inside: inside };
  }

  /**
   * Focal length of a thick symmetric lens from the lens-maker's formula
   * (used to mark F in the beam simulation and to check the ray tracer).
   * Returns { f, backFocus } where backFocus is measured from the lens centre.
   */
  function thickLensFocus(L) {
    if (L.type === 'plate') { return { f: Infinity, backFocus: Infinity }; }
    var R1 = L.type === 'convex' ? L.R : -L.R, R2 = -R1, n = L.n, d = L.T;
    var inv = (n - 1) * (1 / R1 - 1 / R2 + (n - 1) * d / (n * R1 * R2));
    var f = 1 / inv;
    var bfd = f * (1 - (n - 1) * d / (n * R1));
    return { f: f, backFocus: L.T / 2 + bfd };
  }

  /* ---------- other calculated quantities ---------- */

  /** Width of the blurred patch on a screen at distance s when the sharp image is at v (aperture D). */
  function blurDiameter(D, v, s) {
    if (!isFinite(v) || Math.abs(v) < EPS) { return D; }
    return D * Math.abs(s - v) / Math.abs(v);
  }

  /**
   * Field of view of a small mirror for an eye at point `eye` (top view).
   * mirror = { x, y, half, R } — centre (x,y), half-width `half`, shiny side facing left;
   * R = Infinity for a plane mirror, a positive radius for a convex mirror.
   * Returns the two edge rays after reflection and the angle between them (degrees).
   */
  function mirrorFov(eye, mirror) {
    var edges = [-1, 1].map(function (sgn) {
      var y = mirror.y + sgn * mirror.half, x, n;
      if (!isFinite(mirror.R)) {
        x = mirror.x; n = { x: -1, y: 0 };
      } else {
        var c = { x: mirror.x + mirror.R, y: mirror.y };
        x = c.x - Math.sqrt(mirror.R * mirror.R - mirror.half * mirror.half);
        n = unit(sub({ x: x, y: y }, c));
      }
      var pt = { x: x, y: y };
      return { point: pt, dir: unit(reflect(sub(pt, eye), n)), normal: n };
    });
    return { top: edges[0], bottom: edges[1], angle: angleBetween(edges[0].dir, edges[1].dir) };
  }

  return {
    DEG: DEG,
    vec: vec, add: add, sub: sub, mul: mul, dot: dot, cross: cross, len: len, unit: unit, dist: dist,
    reflect: reflect, angleBetween: angleBetween, angleToNormal: angleToNormal, reflectPoint: reflectPoint,
    intersectLines: intersectLines, rayHitsSegment: rayHitsSegment, rayCircle: rayCircle,
    mirrorImage: mirrorImage, lensImage: lensImage, describe: describe,
    mirrorZone: mirrorZone, lensZone: lensZone, mirrorRays: mirrorRays, lensRays: lensRays, mirrorDiagram: mirrorDiagram,
    snell: snell, refract: refract,
    hitMirror: hitMirror, mirrorSurfaceX: mirrorSurfaceX, traceLens: traceLens, thickLensFocus: thickLensFocus,
    blurDiameter: blurDiameter, mirrorFov: mirrorFov
  };
}));
