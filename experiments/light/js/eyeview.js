/*
 * eyeview.js — "What your eye sees": a ray-traced picture of a toy seen in a round mirror or through a lens.
 *
 *   EyeView.create(host)         → { el, canvas, draw(spec) }   a square canvas that fills the host
 *   EyeView.paint(canvas, spec)  → draws once, at canvas.width × canvas.height
 *   EyeView.measure(spec)        → { m, seen }                  size and direction found by tracing rays (for tests)
 *
 *   spec = { kind: 'mirror' | 'lens' | 'plate' | 'none',
 *            f: focal length in cm. Positive: concave mirror, convex lens. Negative: convex mirror, concave lens.
 *               null or Infinity: plane mirror or flat glass,
 *            d: distance of the object from the glass in cm,
 *            object: 'toy' | 'cap' | 'grid' | 'words',
 *            frame: 'auto' | 'spoon' | 'sidemirror' | 'none' }
 *
 * How the picture is made. The glass is at z = 0 and the eye is a small hole on the axis at z = EYE. For every pixel
 * of the glass we follow the light backwards: eye → glass → (reflect or bend) → the flat scene at the distance d,
 * and take the colour of the scene there. Nothing in the code says "turn it over" or "make it larger": that comes
 * out of the rays. Two simplifications: the object never blocks the view of the eye (in a real room you would look
 * past it, a little from the side), and the room behind the object lies in the same plane as the object.
 *
 * Everything is symmetrical about the axis, so all pixels at the same distance r from the centre share one ray that
 * is only turned round the axis. We trace RADII exact rays for each picture and look them up: this is fast.
 *
 * The first half of the file needs no browser, so the tests can run it in Node.
 */
(function (root, factory) {
  var api = factory(root);
  if (typeof module === 'object' && module.exports) { module.exports = api; } else { root.EyeView = api; }
}(typeof window !== 'undefined' ? window : this, function (root) {
  'use strict';

  var EYE = 200;             // cm from the glass to the eye
  var PUPIL = 0.4;           // cm, opening of the eye (only used for the blur)
  var NEAR = 25;             // cm, the eye cannot focus on anything closer than this
  var GLASS = 6.5;           // cm, largest radius of the glass
  var LENS_ABERRATION = 0.5; // the edge of a lens bends light a little too much: 1/f → (1/f)(1 + 0.5 r²/f²)
  var RADII = 4096;          // rays traced for one picture
  var MAX_TRACE = 420;       // pixels, largest traced picture
  var TEX = 1024, FINE = 24 / TEX, NEAR_LEVELS = 3; // scene: 24 cm sharp in the middle, 192 cm around it

  /* ================================================================ 1. the optics */

  function flat(f) { return f == null || !isFinite(f) || f === 0; }

  function clean(spec) {
    spec = spec || {};
    var kind = /^(mirror|lens|plate|none)$/.test(spec.kind) ? spec.kind : 'mirror';
    var d = Number(spec.d), f = flat(spec.f) ? null : Number(spec.f);
    if (f !== null && isNaN(f)) { f = null; }
    return { kind: kind, f: kind === 'plate' || kind === 'none' ? null : f, d: d > 0.5 && isFinite(d) ? d : (d > 1e6 ? 1e6 : 0.5),
      object: OBJECTS[spec.object] ? spec.object : 'toy', frame: FRAMES[spec.frame] ? spec.frame : 'auto' };
  }

  /** Radius of the glass in cm. It depends on the curvature only, so the picture really grows and shrinks with d. */
  function glassRadius(s) { return s.f === null ? GLASS : Math.min(GLASS, 0.55 * 2 * Math.abs(s.f)); }

  /**
   * One ray from the eye (r = 0, z = EYE) towards the point r of the plane z = 0.
   * Writes the ray after the glass into out: it leaves from height out.h at z = out.z with slope out.k (cm per cm),
   * so it meets the object plane at the height  h + k·(d − z).
   */
  function rayAfterGlass(s, r, out) {
    if (s.kind !== 'mirror') {                     // the light goes on behind the glass
      out.z = 0; out.h = r;
      out.k = r / EYE - (s.f === null ? 0 : r / s.f * (1 + LENS_ABERRATION * r * r / (s.f * s.f)));
      return out;
    }
    if (s.f === null) { out.z = 0; out.h = r; out.k = r / EYE; return out; }
    // Spherical mirror through the pole (0, 0): centre at z = C, radius R = 2|f|.
    var R = 2 * Math.abs(s.f), C = s.f > 0 ? R : -R, e = EYE - C;
    var a = r * r + EYE * EYE, b = EYE * e, q = Math.max(0, b * b - a * (e * e - R * R));
    var t = (b + (s.f > 0 ? 1 : -1) * Math.sqrt(q)) / a;  // concave: far wall of the sphere, convex: near wall
    var h = t * r, z = EYE - t * EYE, nr = h / R, nz = (z - C) / R;   // hit point and true normal
    var dr = r, dz = -EYE, p = 2 * (dr * nr + dz * nz);
    dr -= p * nr; dz -= p * nz;                            // law of reflection
    if (dz < 1e-3 * EYE) { dz = 1e-3 * EYE; }
    out.h = h; out.z = z; out.k = dr / dz;
    return out;
  }

  var tmp = { h: 0, z: 0, k: 0 };
  /** Height in the object plane of the ray that passes the glass at the height r. */
  function landing(s, r) { rayAfterGlass(s, r, tmp); return tmp.h + tmp.k * (s.d - tmp.z); }

  /**
   * Near-axis size of the traced picture.
   * seen: height of the picture on the glass ÷ height of the object (negative = upside down).
   *
   * Why this is not m itself: the image of height m·h stands m·d behind the glass (in front of it if m is negative),
   * so it is EYE + m·d away from the eye. Seen from the eye it covers on the glass, at the distance EYE,
   *      seen = m · EYE / (EYE + m·d)      →      1/seen = 1/m + d/EYE.
   * We turn this round to get m, the number that the mirror or lens formula gives.
   */
  function measure(spec) {
    var s = clean(spec), e = 1e-3, slope = (landing(s, e) - landing(s, -e)) / (2 * e), inv = slope - s.d / EYE;
    return { m: Math.abs(inv) < 1e-7 ? Infinity : 1 / inv, seen: Math.abs(slope) < 1e-7 ? Infinity : 1 / slope };
  }

  /**
   * The point of the object that the eye sees at the point (x, y) of the glass (cm, x to the right, y up).
   * Answer in the coordinates of the object as it looks when it faces you. An object in front of a mirror faces the
   * mirror, so its right side is on our left: that is the only difference between a mirror and a lens here.
   */
  function locate(spec, x, y) {
    var s = clean(spec), r = Math.max(1e-6, Math.sqrt(x * x + y * y)), g = landing(s, r) / r;
    return { x: (s.kind === 'mirror' ? -1 : 1) * x * g, y: y * g };
  }

  /**
   * Blur of the object, in cm on the object. Two real causes:
   *  - the eye can focus from 25 cm to very far, but not on light that comes together at or behind the eye;
   *  - no real glass is perfect, so a very strong enlargement shows mostly blur.
   */
  function blurOnObject(s, G) {
    var q = measure(s), b = 0, p = Math.abs(q.seen);
    if (isFinite(q.m)) {
      var D = EYE + q.m * s.d, V = Math.abs(D) < 0.01 ? 100 : 1 / D, off = V < 0 ? -V : Math.max(0, V - 1 / NEAR);
      b = PUPIL * off * Math.abs(D) / Math.max(0.05, Math.abs(q.m));
    }
    if (p > 4) { var w = Math.min(1, (p - 4) / 9); b += 0.16 * G * w * w * (3 - 2 * w) / Math.min(p, 1e4); }
    return b;
  }

  /* ================================================================ 2. the frames: shape of the glass */

  /* Units: half the side of the picture. c = centre of the glass, unit = size that stands for the glass radius. */
  var FRAMES = {
    auto: { cx: -0.05, cy: -0.05, unit: 0.83, inside: function (x, y) { return x * x + y * y < 0.72; } },
    spoon: { cx: -0.14, cy: -0.14, unit: 0.80, a: 0.62, b: 0.80, turn: -40 * Math.PI / 180, inside: function (x, y) { return x * x + y * y < 0.68; } },
    sidemirror: { cx: 0.02, cy: -0.03, unit: 0.95, w: 0.80, h: 0.55, inside: function (x, y) { return Math.abs(x) < 0.83 && Math.abs(y) < 0.58; } },
    none: { cx: 0, cy: 0, unit: 0.8, inside: function () { return true; } }
  };

  var rays = {}, rayKeys = [];
  /* For each pixel: index of its ray (0 = outside the glass). Depends on the size and frame only, so it is kept. */
  function rayMap(n, frame) {
    var key = n + frame; if (rays[key]) { return rays[key]; }
    var F = FRAMES[frame], ix = new Uint16Array(n * n), h = n / 2, i, j, x, y;
    for (j = 0; j < n; j++) {
      y = (j + 0.5) / h - 1 - F.cy;
      for (i = 0; i < n; i++) {
        x = (i + 0.5) / h - 1 - F.cx;
        if (F.inside(x, y)) { ix[j * n + i] = Math.min(RADII - 1, 1 + Math.sqrt(x * x + y * y) / 1.5 * (RADII - 2) + 0.5 | 0); }
      }
    }
    rayKeys.push(key); if (rayKeys.length > 4) { delete rays[rayKeys.shift()]; }
    return (rays[key] = ix);
  }

  /* ================================================================ 3. the pixels */

  var lutG = new Float64Array(RADII), lutL = new Uint8Array(RADII), lutT = new Float32Array(RADII), lutS = new Uint8Array(RADII);
  var cR = 0, cG = 0, cB = 0;

  /*
   * scene = list of pictures of the same scene, each half as fine as the one before:
   * { n: pixels per side, cm: width in cm, data: RGBA bytes }. The first NEAR_LEVELS show only the middle.
   */
  function linear(L, X, Y) {
    var n = L.n, k = n / L.cm, u = X * k + n / 2 - 0.5, v = Y * k + n / 2 - 0.5, m = n - 1.001, D = L.data;
    if (u < 0) { u = 0; } else if (u > m) { u = m; }
    if (v < 0) { v = 0; } else if (v > m) { v = m; }
    var i = u | 0, j = v | 0, a = u - i, b = v - j, o = (j * n + i) * 4, q = o + n * 4;
    var w0 = (1 - a) * (1 - b), w1 = a * (1 - b), w2 = (1 - a) * b, w3 = a * b;
    cR = D[o] * w0 + D[o + 4] * w1 + D[q] * w2 + D[q + 4] * w3;
    cG = D[o + 1] * w0 + D[o + 5] * w1 + D[q + 1] * w2 + D[q + 5] * w3;
    cB = D[o + 2] * w0 + D[o + 6] * w1 + D[q + 2] * w2 + D[q + 6] * w3;
  }
  /* Cubic B-spline: a soft blur without squares, used when the scene is enlarged a lot. */
  var bu = new Float64Array(4), bv = new Float64Array(4);
  function weights(t, w) { var s = 1 - t, t2 = t * t, t3 = t2 * t; w[0] = s * s * s / 6; w[1] = (3 * t3 - 6 * t2 + 4) / 6; w[2] = (-3 * t3 + 3 * t2 + 3 * t + 1) / 6; w[3] = t3 / 6; }
  function spline(L, X, Y) {
    var n = L.n, k = n / L.cm, u = X * k + n / 2 - 0.5, v = Y * k + n / 2 - 0.5, m = n - 2.001, D = L.data, i, j, p, q;
    if (u < 1) { u = 1; } else if (u > m) { u = m; }
    if (v < 1) { v = 1; } else if (v > m) { v = m; }
    var i0 = u | 0, j0 = v | 0, R = 0, G = 0, B = 0, w; weights(u - i0, bu); weights(v - j0, bv);
    if (i0 > n - 3) { i0 = n - 3; } if (j0 > n - 3) { j0 = n - 3; }
    for (j = 0; j < 4; j++) {
      q = ((j0 + j - 1) * n + i0 - 1) * 4;
      for (i = 0; i < 4; i++) { w = bu[i] * bv[j]; p = q + i * 4; R += D[p] * w; G += D[p + 1] * w; B += D[p + 2] * w; }
    }
    cR = R; cG = G; cB = B;
  }

  /** Traces the glass into out (RGBA bytes, n × n). Pixels outside the glass are not touched. */
  function trace(spec, scene, n, out) {
    var s = clean(spec), F = FRAMES[s.frame], ix = rayMap(n, s.frame), h = n / 2;
    var G = glassRadius(s), cm = G / F.unit, px = cm / h, blur = blurOnObject(s, G), top = scene.length - 1, reach = scene[0].cm / 2 - 0.1;
    var i, j, k, g, prev = 0, sgn = s.kind === 'mirror' ? -1 : 1, dr = 1.5 * cm / (RADII - 2);
    for (k = 1; k < RADII; k++) {
      var r = Math.max(1e-4, (k - 1) * dr), land = landing(s, r);
      g = land / r; if (!(g < 1e4)) { g = 1e4; } if (g < -1e4) { g = -1e4; }
      lutG[k] = g;
      // How much of the scene fits into one pixel: it decides how fine a copy of the scene we read.
      var across = k > 1 ? Math.abs(land - prev) / dr : Math.abs(g), ag = Math.abs(g); prev = land;
      var foot = (0.6 * Math.max(across, ag) + 0.4 * Math.min(across, ag)) * px;
      var lod = Math.log(Math.sqrt(foot * foot + blur * blur + 1e-12) / FINE) / Math.LN2 - 0.35;
      lod = lod > 0 ? Math.min(lod, top) : 0;
      var L = Math.min(top, Math.floor(lod)); lutL[k] = L; lutT[k] = lod - L;
      lutS[k] = foot < 0.55 * FINE * Math.pow(2, L) ? 1 : 0;
    }
    var cx = 1 + F.cx, cy = 1 + F.cy;
    for (j = 0; j < n; j++) {
      var y = ((j + 0.5) / h - cy) * cm, o = j * n;
      for (i = 0; i < n; i++) {
        k = ix[o + i]; if (!k) { continue; }
        g = lutG[k];
        var X = ((i + 0.5) / h - cx) * cm * g * sgn, Y = y * g, l = lutL[k], t = lutT[k];
        var read = lutS[k] ? spline : linear, far = X > reach || X < -reach || Y > reach || Y < -reach;
        if (far && l < NEAR_LEVELS && top >= NEAR_LEVELS) { l = NEAR_LEVELS; t = 0; }
        read(scene[l], X, Y);
        var R = cR, Gr = cG, B = cB;
        if (t > 0.02 && l < top) { read(scene[l + 1], X, Y); R += (cR - R) * t; Gr += (cG - Gr) * t; B += (cB - B) * t; }
        var q = (o + i) * 4; out[q] = R; out[q + 1] = Gr; out[q + 2] = B; out[q + 3] = 255;
      }
    }
    return out;
  }

  /* ================================================================ 4. the scene (needs a canvas) */

  var doc = root.document;
  function canvasOk() { return !!(doc && root.CanvasRenderingContext2D); }
  function sheet(w, h) { var c = doc.createElement('canvas'); c.width = w; c.height = h || w; return c; }
  function pen(c, read) { return c.getContext('2d', read ? { willReadFrequently: true } : undefined); }

  function box(g, x, y, w, h, r) {
    r = Math.min(r || 0, w / 2, h / 2);
    g.beginPath(); g.moveTo(x + r, y); g.lineTo(x + w - r, y); g.quadraticCurveTo(x + w, y, x + w, y + r);
    g.lineTo(x + w, y + h - r); g.quadraticCurveTo(x + w, y + h, x + w - r, y + h); g.lineTo(x + r, y + h);
    g.quadraticCurveTo(x, y + h, x, y + h - r); g.lineTo(x, y + r); g.quadraticCurveTo(x, y, x + r, y); g.closePath();
  }
  function fill(g, c) { g.fillStyle = c; g.fill(); }
  function rect(g, x, y, w, h, c, r) { box(g, x, y, w, h, r || 0); fill(g, c); }
  function disc(g, x, y, r, c) { g.beginPath(); g.arc(x, y, r, 0, 7); fill(g, c); }
  function oval(g, x, y, a, b, c) { g.save(); g.translate(x, y); g.scale(a, b); disc(g, 0, 0, 1, c); g.restore(); }
  function line(g, pts, w, c) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) { g.lineTo(pts[i], pts[i + 1]); } g.lineWidth = w; g.strokeStyle = c; g.stroke(); }
  function poly(g, pts, c) { g.beginPath(); g.moveTo(pts[0], pts[1]); for (var i = 2; i < pts.length; i += 2) { g.lineTo(pts[i], pts[i + 1]); } g.closePath(); fill(g, c); }
  function stops(gr, list) { for (var i = 0; i < list.length; i += 2) { gr.addColorStop(list[i], list[i + 1]); } return gr; }
  function lin(g, x0, y0, x1, y1, list) { return stops(g.createLinearGradient(x0, y0, x1, y1), list); }
  function rad(g, x, y, r0, r1, list) { return stops(g.createRadialGradient(x, y, r0, x, y, r1), list); }

  /* All drawing below is in cm, x to the right, y down, (0, 0) in the middle of the object. The object stands at y = 4. */
  function drawRoom(g) {
    var i;
    rect(g, -96, -96, 192, 134, lin(g, 0, -96, 0, 38, [0, '#e9dcc8', 0.45, '#f3e6d0', 0.8, '#ecd9bd', 1, '#d8c1a1']));
    rect(g, -96, -96, 192, 30, '#fbf6ec'); rect(g, -96, -67, 192, 2, '#d9c7ab');           // ceiling
    rect(g, -96, 34, 192, 4, '#fffaf0'); rect(g, -96, 37.4, 192, 1, '#c4ad8b');             // skirting board
    rect(g, -96, 38, 192, 58, lin(g, 0, 38, 0, 96, [0, '#b98a5c', 1, '#d8ab7c']));          // floor
    for (i = -9; i <= 9; i++) { line(g, [i * 9, 38, i * 21, 96], 0.5, 'rgba(110,70,35,.35)'); }
    for (i = -16; i <= 16; i++) { rect(g, i * 6 - 1.1, -65, 2.2, 99, 'rgba(205,165,110,.17)'); rect(g, i * 6 + 2.85, -65, 0.35, 99, 'rgba(120,160,150,.22)'); }   // wallpaper
    rect(g, -96, -96, 192, 134, rad(g, -17, -12, 2, 62, [0, 'rgba(255,250,225,.95)', 0.45, 'rgba(255,246,214,.35)', 1, 'rgba(255,240,200,0)']));

    g.save(); g.translate(2.6, 0);                                                          // window
    rect(g, -30.5, -28.5, 21, 25.5, 'rgba(120,90,55,.28)', 0.6);
    rect(g, -31, -29, 21, 25, '#ffffff', 0.5);
    rect(g, -29.6, -27.6, 18.2, 22.2, lin(g, 0, -28, 0, -5, [0, '#5bb6f2', 0.65, '#c5ebff', 1, '#eefaff']));
    g.save(); box(g, -29.6, -27.6, 18.2, 22.2); g.clip();
    disc(g, -15, -23, 6, rad(g, -15, -23, 0.5, 6, [0, '#fffbe0', 0.3, '#fff2ac', 1, 'rgba(255,245,190,0)']));
    oval(g, -25.5, -21, 3.4, 1.1, '#ffffff'); oval(g, -23.6, -21.8, 2, 1.1, '#ffffff'); oval(g, -17, -15.4, 2.6, 0.8, '#ffffff');
    oval(g, -27, -4, 11, 5.4, '#8fcb6b'); oval(g, -13, -3.6, 9, 4, '#6fb757'); disc(g, -25.6, -9.4, 2, '#4d9a49'); rect(g, -25.9, -8, 0.6, 3, '#80603d');
    g.restore();
    rect(g, -21, -28, 1.1, 23, '#ffffff'); rect(g, -30, -17, 19, 1, '#ffffff');
    rect(g, -32.4, -4.6, 23.8, 1.6, '#fffdf8', 0.3); rect(g, -32, -3.1, 23, 0.7, 'rgba(120,90,55,.3)');
    poly(g, [-36, -31, -29, -31, -30.6, -18, -34.4, 0, -36.6, 0], lin(g, -36, 0, -29, 0, [0, '#e8836b', 0.4, '#f6a78f', 0.7, '#e27c64', 1, '#f3a48d']));
    rect(g, -38, -32, 35, 1, '#8a5a33', 0.5);

    g.restore(); g.save(); g.translate(-1.9, 0);                                            // shelves
    shelf(g, 8, -6.4, 28); shelf(g, 8, -24, 28);
    var x = 9, books = [2, 7.6, '#d94f4f', 1.5, 6.4, '#f2b632', 2.2, 8.4, '#3f79c9', 1.3, 6.9, '#5aa469', 1.8, 7.8, '#8b5fbf', 1.5, 6, '#ef8354'];
    for (i = 0; i < books.length; i += 3) {
      rect(g, x, -6.4 - books[i + 1], books[i] - 0.12, books[i + 1], books[i + 2], 0.15);
      rect(g, x + 0.12, -6.4 - books[i + 1] + 1, books[i] - 0.36, 0.5, 'rgba(255,255,255,.65)'); x += books[i];
    }
    disc(g, 23, -8.8, 2.4, rad(g, 22.2, -9.8, 0.2, 3, [0, '#ffd9d9', 0.35, '#f06a6a', 1, '#b93a3a']));
    line(g, [20.8, -8.5, 25.2, -8.5], 0.5, '#fff');
    poly(g, [28.4, -10.2, 33.2, -10.2, 32.4, -6.4, 29.2, -6.4], '#d9793f');
    for (i = -3; i <= 3; i++) { g.save(); g.translate(30.8, -10.2); g.rotate(i * 0.33); oval(g, 0, -3, 0.75, 3.1, i % 2 ? '#3f9a57' : '#62b96f'); g.restore(); }
    rect(g, 10, -30, 7, 6, '#7fb7d6', 0.4); rect(g, 10, -27.8, 7, 1.4, '#fff'); rect(g, 19, -33, 4, 9, '#f3c24f', 0.4); rect(g, 24, -31.5, 3.4, 7.5, '#66a182', 0.4); disc(g, 31.5, -27.2, 3.2, '#4d8fd1'); oval(g, 30.8, -28, 1.4, 1, '#79bf68');

    g.restore();
    // farther away: a framed picture, a lamp, a door
    rect(g, 46, -34, 26, 20, '#8a5a33', 0.5); rect(g, 48, -32, 22, 16, '#fdf6e3'); oval(g, 59, -20, 9, 3.4, '#7db560'); disc(g, 64, -27, 2.6, '#f6b53c'); poly(g, [50, -20, 55, -29, 60, -20], '#7a93b8');
    rect(g, -92, -46, 28, 84, '#c98f5d', 0.6); rect(g, -88.5, -41, 21, 30, '#b87d4c', 0.6); rect(g, -88.5, -6, 21, 38, '#b87d4c', 0.6); disc(g, -67.5, -4, 1.3, '#f2d27a');
    rect(g, -55.6, -14, 1.2, 50, '#7c8791'); poly(g, [-61, -14, -49, -14, -52, -25, -58, -25], '#ffe7a3'); rect(g, -60, 35, 10, 2, '#7c8791', 0.8);
    disc(g, 1, -44, 6.4, '#fff'); g.lineWidth = 1.1; g.strokeStyle = '#4a6a86'; g.stroke(); line(g, [1, -44, 1, -48.6], 0.7, '#33475a'); line(g, [1, -44, 4.2, -42.6], 0.8, '#33475a');
    // chair
    rect(g, 60, 0, 2, 38, '#a4713f'); rect(g, 76, 0, 2, 38, '#a4713f'); rect(g, 60, 2, 18, 4, '#b98350', 0.8); rect(g, 60, 10, 18, 3, '#b98350', 0.8); rect(g, 58, 18, 22, 3, '#c79160', 0.8);
  }
  function shelf(g, x, y, w) {
    rect(g, x, y + 0.9, w, 1.1, 'rgba(110,75,40,.25)'); rect(g, x, y, w, 1.1, lin(g, 0, y, 0, y + 1.1, [0, '#d49a63', 1, '#a86f3d']), 0.15);
    rect(g, x + 2, y + 1.1, 0.9, 2.2, '#a86f3d'); rect(g, x + w - 3, y + 1.1, 0.9, 2.2, '#a86f3d');
  }

  /* Table with a checked cloth, seen a little from above. */
  function drawTable(g) {
    var rows = [2.5, 2.95, 3.5, 4.2, 5.1, 6.3], i, j, W = 41, vy = -15, a, b, s;
    rect(g, -36, 8, 3, 34, '#8a5a33'); rect(g, 33, 8, 3, 34, '#8a5a33');
    function at(k, y) { return k * 1.7 * (y - vy) / (6.3 - vy); }
    g.save(); poly(g, [-at(24, 2.5), 2.5, at(24, 2.5), 2.5, at(24, 6.3), 6.3, -at(24, 6.3), 6.3], '#fbfdff'); g.clip();
    for (j = 0; j < 5; j++) { for (i = -24; i < 24; i++) {
      a = rows[j]; b = rows[j + 1]; s = (i + j) & 1;
      if (s) { poly(g, [at(i, a), a, at(i + 1, a), a, at(i + 1, b), b, at(i, b), b], '#a9cdec'); }
    } }
    rect(g, -W, 2.5, 2 * W, 3.8, lin(g, 0, 2.5, 0, 6.3, [0, 'rgba(70,90,120,.22)', 0.4, 'rgba(255,255,255,0)', 1, 'rgba(255,255,255,.22)']));
    g.restore();
    for (j = 0; j < 4; j++) { for (i = -24; i < 24; i++) { rect(g, i * 1.7, 6.3 + j * 1.6, 1.71, 1.61, (i + j) & 1 ? '#e6eef6' : '#8fb6da'); } }
    rect(g, -24 * 1.7, 6.3, 48 * 1.7, 6.4, lin(g, 0, 6.3, 0, 12.7, [0, 'rgba(255,255,255,.35)', 0.1, 'rgba(60,85,120,.10)', 1, 'rgba(60,85,120,.32)']));
    line(g, [-W, 12.6, W, 12.6], 0.3, '#5f8fc0');
  }

  function shadow(g, x, y, a, b, k) { g.save(); g.translate(x, y); g.scale(a, b); disc(g, 0, 0, 1, rad(g, 0, 0, 0.1, 1, [0, 'rgba(40,55,85,' + k + ')', 0.55, 'rgba(40,55,85,' + k * 0.6 + ')', 1, 'rgba(40,55,85,0)'])); g.restore(); }

  /* A little robot with a flag. Left and right differ on purpose: flag, aerial, arms and the letter on the chest. */
  function drawToy(g) {
    var dark = '#24405a', edge = 'rgba(15,50,70,.55)', teal = lin(g, -2, 0, 2.2, 0, [0, '#3fd0c4', 0.35, '#25b5ab', 1, '#0c7f80']);
    shadow(g, 0.7, 4.05, 3.6, 0.62, 0.62);
    g.lineCap = 'round'; g.lineJoin = 'round';
    // legs and boots
    [-0.86, 0.86].forEach(function (x) {
      rect(g, x - 0.3, 2.2, 0.6, 1.3, '#5b7288'); line(g, [x - 0.3, 2.75, x + 0.3, 2.75], 0.07, '#33475a'); line(g, [x - 0.3, 3.05, x + 0.3, 3.05], 0.07, '#33475a');
      g.beginPath(); g.moveTo(x - 0.72, 4); g.lineTo(x - 0.72, 3.7); g.quadraticCurveTo(x - 0.66, 3.12, x, 3.12); g.quadraticCurveTo(x + 0.66, 3.12, x + 0.72, 3.7); g.lineTo(x + 0.72, 4); g.closePath();
      fill(g, lin(g, 0, 3.1, 0, 4, [0, '#ffb04a', 1, '#ec7a12'])); g.lineWidth = 0.07; g.strokeStyle = 'rgba(120,55,0,.6)'; g.stroke(); rect(g, x - 0.76, 3.82, 1.52, 0.2, '#a14c06', 0.08);
    });
    // the flag and its pole, held on the right
    line(g, [3.0, 1.7, 3.0, -3.75], 0.2, '#7a4a22'); line(g, [2.96, 1.6, 2.96, -3.7], 0.06, '#d9a066'); disc(g, 3, -3.85, 0.2, '#ffcf3f');
    g.beginPath(); g.moveTo(3.1, -3.6); g.bezierCurveTo(3.9, -4.0, 4.3, -3.1, 5.5, -3.35); g.lineTo(4.85, -2.45); g.lineTo(5.5, -1.55); g.bezierCurveTo(4.3, -1.3, 3.9, -2.2, 3.1, -1.8); g.closePath();
    fill(g, lin(g, 3, 0, 5.4, 0, [0, '#ff4d5e', 0.35, '#e5263c', 0.6, '#ff5a68', 1, '#d81f36'])); g.lineWidth = 0.06; g.strokeStyle = 'rgba(110,0,15,.6)'; g.stroke();
    star(g, 3.98, -2.66, 0.52, '#ffe14d');
    // arms: right one holds the flag, left one hangs down
    line(g, [1.75, 0.35, 2.55, 0.95, 2.95, 0.35], 0.52, '#33475a'); line(g, [1.75, 0.35, 2.55, 0.95, 2.95, 0.35], 0.36, '#7d95ab');
    disc(g, 2.98, 0.22, 0.47, '#ff9d2e'); g.lineWidth = 0.07; g.strokeStyle = 'rgba(120,55,0,.65)'; g.stroke(); line(g, [2.7, 0.08, 3.25, 0.08], 0.09, '#b65c06'); line(g, [2.7, 0.32, 3.25, 0.32], 0.09, '#b65c06');
    line(g, [-1.75, 0.35, -2.55, 1.05, -2.6, 1.85], 0.52, '#33475a'); line(g, [-1.75, 0.35, -2.55, 1.05, -2.6, 1.85], 0.36, '#7d95ab');
    g.beginPath(); g.arc(-2.6, 2.2, 0.36, -0.9, 4.0, false); g.lineWidth = 0.26; g.strokeStyle = '#ff9d2e'; g.stroke();
    // body
    box(g, -1.75, -0.35, 3.5, 2.85, 0.6); fill(g, teal); g.lineWidth = 0.08; g.strokeStyle = edge; g.stroke();
    disc(g, -1.75, 0.35, 0.42, '#1a8f8d'); disc(g, 1.75, 0.35, 0.42, '#0c6c70'); disc(g, -1.82, 0.27, 0.15, '#6fe0d6');
    box(g, -1.12, 0.12, 2.24, 1.85, 0.28); fill(g, lin(g, 0, 0.1, 0, 2, [0, '#fffdf2', 1, '#f4e4bd'])); g.lineWidth = 0.07; g.strokeStyle = 'rgba(20,70,80,.7)'; g.stroke();
    // the letter R, drawn as a shape
    g.beginPath(); g.moveTo(-0.72, 1.66); g.lineTo(-0.72, 0.48); g.lineTo(-0.28, 0.48); g.arc(-0.28, 0.8, 0.32, -Math.PI / 2, Math.PI / 2); g.lineTo(-0.72, 1.12); g.moveTo(-0.38, 1.12); g.lineTo(0.02, 1.66);
    g.lineWidth = 0.24; g.strokeStyle = '#c62839'; g.stroke();
    disc(g, 0.66, 0.6, 0.19, '#2e9e4f'); disc(g, 0.66, 1.08, 0.19, '#f7b500'); disc(g, 0.66, 1.56, 0.19, '#2f6fd6');
    // neck and head
    rect(g, -0.55, -0.75, 1.1, 0.5, '#5b7288', 0.1);
    line(g, [-1.2, -3.0, -1.75, -3.85], 0.14, '#4d6478'); disc(g, -1.8, -3.9, 0.3, rad(g, -1.9, -4, 0.02, 0.36, [0, '#fff3c4', 0.4, '#ffb52e', 1, '#e97a00']));
    rect(g, -2.28, -2.35, 0.5, 1.0, '#ff9d2e', 0.18); rect(g, 1.78, -2.35, 0.5, 1.0, '#e97a00', 0.18);
    box(g, -1.95, -3.2, 3.9, 2.6, 0.8); fill(g, teal); g.lineWidth = 0.08; g.strokeStyle = edge; g.stroke();
    box(g, -1.55, -2.85, 3.1, 1.85, 0.55); fill(g, lin(g, 0, -2.9, 0, -1, [0, '#1b3148', 1, '#2b4a66']));
    [-0.72, 0.72].forEach(function (x) { disc(g, x, -2.08, 0.42, '#ffffff'); disc(g, x + 0.11, -2.03, 0.24, '#123'); disc(g, x + 0.2, -2.13, 0.08, '#fff'); });
    g.beginPath(); g.arc(0, -1.72, 0.52, 0.35, Math.PI - 0.35); g.lineWidth = 0.13; g.strokeStyle = '#7ff0e2'; g.stroke();
    oval(g, -1.15, -1.5, 0.22, 0.14, '#ff8f8f'); oval(g, 1.15, -1.5, 0.22, 0.14, '#ff8f8f');
    line(g, [-1.5, -3.0, -0.2, -3.03], 0.12, 'rgba(255,255,255,.65)'); line(g, [-1.5, -0.1, -1.5, 1.6], 0.12, 'rgba(255,255,255,.4)');
    rect(g, -0.5, 2.18, 1, 0.14, dark, 0.05);
  }
  function star(g, x, y, r, c) { var p = [], i, a; for (i = 0; i < 10; i++) { a = i * Math.PI / 5 - Math.PI / 2; p.push(x + Math.cos(a) * (i % 2 ? r * 0.45 : r), y + Math.sin(a) * (i % 2 ? r * 0.45 : r)); } poly(g, p, c); }

  /* A pen cap that stands on its open end, with the clip on the right. */
  function drawCap(g) {
    shadow(g, 0.7, 4.05, 2.4, 0.5, 0.6);
    var blue = lin(g, -1.05, 0, 1.05, 0, [0, '#12408f', 0.18, '#2f74dc', 0.32, '#a9cdff', 0.42, '#3c81e6', 0.75, '#1a52b3', 1, '#0b2f70']);
    g.beginPath(); g.moveTo(-1.05, 3.9); g.lineTo(-0.92, -3.1); g.quadraticCurveTo(-0.9, -3.75, 0, -3.8); g.quadraticCurveTo(0.9, -3.75, 0.92, -3.1); g.lineTo(1.05, 3.9); g.quadraticCurveTo(0, 4.25, -1.05, 3.9); g.closePath();
    fill(g, blue); g.lineWidth = 0.06; g.strokeStyle = 'rgba(5,25,70,.6)'; g.stroke();
    rect(g, -1.06, 3.05, 2.12, 0.42, lin(g, -1.05, 0, 1.05, 0, [0, '#8a6a1a', 0.3, '#fff0b0', 0.6, '#e2b53a', 1, '#7d5c10']), 0.05);
    g.beginPath(); g.moveTo(0.3, -3.55); g.quadraticCurveTo(1.75, -3.8, 1.78, -2.6); g.lineTo(1.72, 1.1); g.quadraticCurveTo(1.66, 1.75, 1.3, 1.7); g.quadraticCurveTo(1.05, 1.6, 1.12, 1.1); g.lineTo(1.2, -2.5); g.quadraticCurveTo(1.15, -2.95, 0.3, -2.9); g.closePath();
    fill(g, lin(g, 1.0, 0, 1.8, 0, [0, '#8b98a5', 0.4, '#ffffff', 1, '#7a8794'])); g.lineWidth = 0.06; g.strokeStyle = 'rgba(30,45,60,.7)'; g.stroke();
    disc(g, 1.42, 1.32, 0.2, '#d43b3b');
  }

  function drawPaper(g, w, h) {
    shadow(g, 0.6, h / 2 + 0.1, w / 2 + 1, 0.7, 0.55);
    rect(g, -w / 2 + 0.15, -h / 2 + 0.2, w, h, 'rgba(60,60,80,.22)', 0.2);
    rect(g, -w / 2, -h / 2, w, h, lin(g, 0, -h / 2, 0, h / 2, [0, '#ffffff', 1, '#fbf8ef']), 0.15);
  }
  /* Squared paper, 1 cm squares. */
  function drawGrid(g) {
    drawPaper(g, 15, 15); var i;
    rect(g, -0.5, -0.5, 1, 1, '#f0641e');
    for (i = -7; i <= 7; i++) { line(g, [i, -7, i, 7], 0.025, 'rgba(60,120,190,.45)'); line(g, [-7, i, 7, i], 0.025, 'rgba(60,120,190,.45)'); }
    for (i = -7; i < 7; i++) { line(g, [i + 0.5, -7, i + 0.5, 7], 0.07, '#2c6fb8'); line(g, [-7, i + 0.5, 7, i + 0.5], 0.07, '#2c6fb8'); }
    g.lineWidth = 0.12; g.strokeStyle = '#9c3305'; g.strokeRect(-0.5, -0.5, 1, 1);
  }
  function drawWords(g) {
    drawPaper(g, 16, 13); g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillStyle = '#16222e';
    var F = 'Georgia, "Times New Roman", serif';
    function put(t, y, size, c, bold) { g.save(); g.translate(0, y); g.scale(0.01, 0.01); g.fillStyle = c; g.font = (bold ? 'bold ' : '') + size * 100 + 'px ' + F; g.fillText(t, 0, 0); g.restore(); }
    put('Look through the glass at this page.', -4.9, 0.72, '#3a4a58');
    put('Can you', -2.5, 2, '#16222e', 1); put('READ', 0.1, 2.4, '#c22f2f', 1); put('these words?', 2.6, 1.75, '#16222e', 1);
    put('Are the letters big or small, or upside down?', 4.9, 0.66, '#3a4a58');
  }

  var OBJECTS = { toy: drawToy, cap: drawCap, grid: drawGrid, words: drawWords }, scenes = {}, roomSheet = null;

  /* Draws the scene twice (the middle very sharp, and the whole room) and makes the coarser copies of both. */
  function sceneFor(name) {
    if (scenes[name]) { return scenes[name]; }
    var wide = 24 * 8, list = [], k, c, g;
    if (!roomSheet) { roomSheet = sheet(TEX); g = pen(roomSheet); g.setTransform(TEX / wide, 0, 0, TEX / wide, TEX / 2, TEX / 2); drawRoom(g); }
    function copies(cm, soft, count) {
      c = sheet(TEX); g = pen(c, true); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
      k = TEX / cm;
      // The room is read from a coarser copy, so it looks a little out of focus behind the sharp object.
      g.drawImage(soft, TEX / 2 - wide / 2 * k, TEX / 2 - wide / 2 * k, wide * k, wide * k);
      g.setTransform(k, 0, 0, k, TEX / 2, TEX / 2); drawTable(g); OBJECTS[name](g);
      for (var i = 0; i < count; i++) {
        list.push({ n: c.width, cm: cm, data: g.getImageData(0, 0, c.width, c.width).data });
        var half = sheet(c.width / 2); g = pen(half, true); g.imageSmoothingEnabled = true; g.drawImage(c, 0, 0, half.width, half.width); c = half;
      }
    }
    var soft = sheet(TEX / 2); g = pen(soft); g.imageSmoothingEnabled = true; g.drawImage(roomSheet, 0, 0, TEX / 2, TEX / 2);
    copies(24, soft, NEAR_LEVELS); copies(wide, soft, 7);
    return (scenes[name] = list);
  }

  /* ================================================================ 5. glass, rim, handle and backdrop */

  /* The outline of the glass, in units of half the picture with (0, 0) at the centre of the glass. grow: extra width. */
  function outline(g, frame, grow) {
    var F = FRAMES[frame];
    if (frame === 'spoon') { g.beginPath(); g.save(); g.rotate(F.turn); g.scale(F.a + grow, F.b + grow); g.arc(0, 0, 1, 0, 2 * Math.PI); g.restore(); g.closePath(); }
    else if (frame === 'sidemirror') { box(g, -F.w - grow, -F.h - grow, 2 * (F.w + grow), 2 * (F.h + grow), 0.2 + grow); }
    else if (frame === 'none') { g.beginPath(); g.rect(-1, -1, 2, 2); }
    else { g.beginPath(); g.arc(0, 0, F.unit + grow, 0, 2 * Math.PI); g.closePath(); }
  }
  function glassSpace(g, side, frame) { var F = FRAMES[frame], h = side / 2; g.setTransform(h, 0, 0, h, h * (1 + F.cx), h * (1 + F.cy)); }

  function handle(g, mirror) {           // hand mirror or magnifier: handle towards the lower right corner
    g.save(); g.rotate(-Math.PI / 4);    // the handle now points down
    rect(g, -0.055, 0.86, 0.11, 0.16, lin(g, -0.055, 0, 0.055, 0, [0, '#6d7a86', 0.35, '#ffffff', 0.7, '#aeb9c3', 1, '#5c6873']));
    var c = mirror ? [0, '#7a431c', 0.3, '#d99555', 0.45, '#e9b27a', 0.75, '#a9642e', 1, '#6b3813'] : [0, '#0f1c2b', 0.3, '#4e6a88', 0.42, '#7d9ab8', 0.7, '#243a52', 1, '#0b1521'];
    g.beginPath(); g.moveTo(-0.07, 0.99); g.bezierCurveTo(-0.1, 1.1, -0.125, 1.2, -0.12, 1.6); g.lineTo(0.12, 1.6); g.bezierCurveTo(0.125, 1.2, 0.1, 1.1, 0.07, 0.99); g.closePath(); fill(g, lin(g, -0.12, 0, 0.12, 0, c));
    rect(g, -0.08, 0.965, 0.16, 0.045, lin(g, -0.08, 0, 0.08, 0, [0, '#8a6a1a', 0.35, '#fff0b8', 0.7, '#d9ab36', 1, '#7d5c10']), 0.02);
    g.restore();
  }
  function spoonHandle(g) {
    var F = FRAMES.spoon; g.save(); g.rotate(F.turn);
    g.beginPath(); g.moveTo(-0.17, 0.79); g.bezierCurveTo(-0.07, 0.9, -0.055, 1.0, -0.075, 1.8); g.lineTo(0.075, 1.8); g.bezierCurveTo(0.055, 1.0, 0.07, 0.9, 0.17, 0.79); g.closePath();
    fill(g, lin(g, -0.08, 0, 0.08, 0, [0, '#77838e', 0.3, '#eef3f7', 0.5, '#ffffff', 0.72, '#b3bec8', 1, '#69757f'])); g.restore();
  }
  function housing(g) {                  // side mirror of a car
    var F = FRAMES.sidemirror;
    g.beginPath(); g.moveTo(-0.7, 0.28); g.lineTo(-1.3, 0.42); g.lineTo(-1.3, 0.9); g.bezierCurveTo(-1.0, 0.86, -0.8, 0.74, -0.45, 0.58); g.closePath(); fill(g, lin(g, 0, 0.3, 0, 0.9, [0, '#c03a45', 1, '#7d1620']));
    g.beginPath(); g.moveTo(-F.w - 0.1, -0.4); g.bezierCurveTo(-F.w - 0.08, -0.66, -0.75, -0.74, -0.5, -0.75); g.bezierCurveTo(0.1, -0.78, 0.6, -0.76, 0.76, -0.7);
    g.bezierCurveTo(0.94, -0.62, 0.95, -0.4, 0.95, 0); g.bezierCurveTo(0.95, 0.45, 0.9, 0.7, 0.6, 0.72); g.bezierCurveTo(0.1, 0.76, -0.4, 0.76, -0.66, 0.7); g.bezierCurveTo(-0.9, 0.62, -0.95, 0.2, -F.w - 0.1, -0.4); g.closePath();
    fill(g, lin(g, 0, -0.76, 0, 0.76, [0, '#ff8d92', 0.06, '#e44b57', 0.3, '#cf2f3e', 0.75, '#a81f2d', 1, '#711019']));
    line(g, [-0.62, -0.7, 0.62, -0.705], 0.018, 'rgba(255,255,255,.55)');
  }

  /* Layer below the glass: wall (mirrors only) and soft shadow. */
  function under(g, side, s, see) {
    var h = side / 2, frame = s.frame;
    if (!see) {
      if (frame === 'sidemirror') { rect(g, 0, 0, side, side, lin(g, 0, 0, 0, side, [0, '#cfe6f5', 0.55, '#eef6fa', 0.62, '#dfe5e4', 1, '#c9d0d0'])); }
      else { rect(g, 0, 0, side, side, rad(g, h * 0.8, h * 0.6, h * 0.1, h * 2.1, [0, '#ffffff', 0.55, '#eef2f5', 1, '#d5dde4'])); }
    }
    if (frame === 'none') { return; }
    glassSpace(g, side, frame); g.save(); g.shadowColor = 'rgba(25,40,60,.5)'; g.shadowBlur = 0.09 * h; g.shadowOffsetX = 0.035 * h; g.shadowOffsetY = 0.07 * h;
    if (frame === 'sidemirror') { housing(g); }
    else if (frame === 'spoon') { spoonHandle(g); outline(g, frame, 0.05); fill(g, '#aeb9c3'); }
    else { handle(g, s.kind === 'mirror'); outline(g, frame, 0.055); fill(g, '#aeb9c3'); }
    g.restore();
  }

  /* A thin moon along the edge of the glass between two angles (in units of π), pointed at both ends. */
  function crescent(g, a0, a1, inner, alpha) {
    a0 *= Math.PI; a1 *= Math.PI; var m = (a0 + a1) / 2, r = 0.88, c = 2 * inner - r * Math.cos((a1 - a0) / 2);
    g.beginPath(); g.arc(0, 0, r, a0, a1); g.quadraticCurveTo(c * Math.cos(m), c * Math.sin(m), r * Math.cos(a0), r * Math.sin(a0)); g.closePath();
    fill(g, 'rgba(255,255,255,' + alpha + ')');
  }

  /* Layer above the glass: darker edge, reflections of a lamp, metal rim, handle. */
  function over(g, side, s) {
    var frame = s.frame, F = FRAMES[frame], mirror = s.kind === 'mirror', U = F.unit; glassSpace(g, side, frame);
    if (s.kind === 'none') { return; }
    g.save(); outline(g, frame, 0); g.clip();
    // tint and darker edge: at a flat angle a mirror shows its thickness and a lens bends the light away
    g.save();
    if (frame === 'spoon') { g.rotate(F.turn); g.scale(F.a, F.b); } else if (frame === 'sidemirror') { g.scale(1.02, 0.72); } else if (frame === 'none') { g.scale(1.5, 1.5); } else { g.scale(U, U); }
    rect(g, -2, -2, 4, 4, rad(g, 0, 0, 0, 1, mirror ? [0, 'rgba(225,240,250,.05)', 0.72, 'rgba(170,195,215,.06)', 0.9, 'rgba(40,65,90,.16)', 1, 'rgba(15,30,48,.46)']
      : [0, 'rgba(255,255,255,0)', 0.8, 'rgba(180,230,240,.05)', 0.93, 'rgba(40,110,130,.18)', 1, 'rgba(10,55,75,.5)']));
    g.restore();
    // light of a lamp: drawn very small and then enlarged, so that it has no hard edges
    var glow = sheet(56), q = pen(glow);
    if (frame === 'auto' || frame === 'spoon') {
      q.setTransform(28, 0, 0, 28, 28, 28);
      crescent(q, 1.05, 1.47, 0.62, frame === 'spoon' ? 0.9 : 0.62);
      if (!mirror || frame === 'spoon') { crescent(q, 0.13, 0.4, 0.8, 0.45); }
    } else {
      q.setTransform(28, 0, 0, 28, 28, 28); q.rotate(-0.5); rect(q, -1.05, -1.6, 0.34, 3.2, 'rgba(255,255,255,.14)'); rect(q, -0.62, -1.6, 0.1, 3.2, 'rgba(255,255,255,.12)');
    }
    g.save(); g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (frame === 'spoon') { g.scale(0.9 * F.a / 0.62, 0.9 * F.a / 0.62); g.scale(0.74, 0.74); } else if (frame === 'auto') { g.scale(U, U); }
    g.drawImage(glow, -1, -1, 2, 2); g.restore();
    g.restore();
    if (frame === 'none') { return; }
    // rim: a dark line, brushed metal, a bright line
    if (frame === 'sidemirror') { outline(g, frame, 0.02); g.lineWidth = 0.05; g.strokeStyle = '#1d2730'; g.stroke(); outline(g, frame, 0.005); g.lineWidth = 0.012; g.strokeStyle = 'rgba(200,215,225,.7)'; g.stroke(); return; }
    var w = frame === 'spoon' ? 0.03 : 0.065, metal = lin(g, -U, -U, U, U, [0, '#ffffff', 0.18, '#c3ccd4', 0.36, '#f7fafc', 0.52, '#8c99a5', 0.68, '#dfe6ec', 0.84, '#7b8894', 1, '#c9d2d9']);
    if (frame === 'auto') { outline(g, frame, w / 2); g.lineWidth = w + 0.018; g.strokeStyle = '#4c5a67'; g.stroke(); }
    outline(g, frame, w / 2); g.lineWidth = w; g.strokeStyle = metal; g.stroke();
    outline(g, frame, 0.004); g.lineWidth = 0.012; g.strokeStyle = 'rgba(30,45,60,.55)'; g.stroke();
    outline(g, frame, w * 0.62); g.lineWidth = 0.01; g.strokeStyle = 'rgba(255,255,255,.75)'; g.stroke();
    if (frame === 'spoon') { outline(g, frame, w + 0.004); g.lineWidth = 0.01; g.strokeStyle = 'rgba(70,85,100,.6)'; g.stroke(); }
  }

  var layers = {}, layerKeys = [];
  function layer(name, side, s, see, make) {
    var key = [name, side, s.kind === 'plate' ? 'lens' : s.kind, s.frame].join(); if (layers[key]) { return layers[key]; }
    var c = sheet(side); make(pen(c), side, s, see);
    layerKeys.push(key); if (layerKeys.length > 12) { delete layers[layerKeys.shift()]; }
    return (layers[key] = c);
  }

  var work = {};
  function workSheet(name, n) {
    var w = work[name];
    if (!w || w.c.width !== n) { var c = sheet(n), g = pen(c, true); w = work[name] = { c: c, g: g, img: g.createImageData(n, n) }; }
    return w;
  }
  function wipe(img) { var a = new Uint32Array(img.data.buffer); if (a.fill) { a.fill(0); } }

  /** Draws the picture once. The square picture is centred on the canvas. */
  function paint(canvas, spec) {
    if (!canvas || !canvasOk()) { return false; }
    var g = pen(canvas); if (!g) { return false; }
    var s = clean(spec), side = Math.round(Math.min(canvas.width, canvas.height)); if (side < 8) { return false; }
    var scene = sceneFor(s.object), see = s.kind !== 'mirror', n = Math.min(side, MAX_TRACE), F = FRAMES[s.frame], w;
    g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, canvas.width, canvas.height);
    var ox = Math.round((canvas.width - side) / 2), oy = Math.round((canvas.height - side) / 2);
    g.save(); g.translate(ox, oy); g.beginPath(); g.rect(0, 0, side, side); g.clip();
    g.imageSmoothingEnabled = true; g.imageSmoothingQuality = 'high';
    if (s.kind === 'none') {                // no glass at all: just look at the object
      w = workSheet('main', n); trace({ kind: 'none', d: s.d, object: s.object, frame: 'none' }, scene, n, w.img.data);
      w.g.putImageData(w.img, 0, 0); g.drawImage(w.c, 0, 0, side, side); g.restore(); return true;
    }
    if (see && s.frame !== 'none') {        // the real room round the glass, not enlarged, a little out of focus
      var few = s.object === 'toy' || s.object === 'cap' ? 72 : 150, b = workSheet('back', few);
      backdrop(s, scene, few, b.img.data, glassRadius(s) / F.unit, F); b.g.putImageData(b.img, 0, 0);
      g.drawImage(b.c, 0, 0, side, side);
    }
    g.drawImage(layer('under', side, s, see, under), 0, 0);
    w = workSheet('main', n); wipe(w.img); trace(s, scene, n, w.img.data); w.g.putImageData(w.img, 0, 0);
    g.save(); var h = side / 2; g.translate(h * (1 + F.cx), h * (1 + F.cy)); g.scale(h, h); outline(g, s.frame, 0.012); g.clip();
    g.setTransform(1, 0, 0, 1, ox, oy); g.drawImage(w.c, 0, 0, side, side); g.restore();
    g.drawImage(layer('over', side, s, see, over), 0, 0);
    g.restore(); return true;
  }

  /* Looking past the glass: straight rays, mixed with white so that the glass stays the main thing. */
  function backdrop(s, scene, n, out, cm, F) {
    var k = (1 + s.d / EYE) * cm, L = scene[Math.max(NEAR_LEVELS, Math.min(scene.length - 1, Math.round(Math.log(k * 2 / n / FINE) / Math.LN2)))], i, j, q = 0;
    for (j = 0; j < n; j++) { for (i = 0; i < n; i++) {
      linear(L, ((i + 0.5) * 2 / n - 1 - F.cx) * k, ((j + 0.5) * 2 / n - 1 - F.cy) * k);
      out[q++] = cR * 0.7 + 76; out[q++] = cG * 0.7 + 76; out[q++] = cB * 0.7 + 76; out[q++] = 255;
    } }
  }

  /* ================================================================ 6. a view that lives in the page */

  /** Text for people who cannot see the picture. */
  function describe(spec) {
    var s = clean(spec), q = measure(s), what = { toy: 'toy robot', cap: 'pen cap', grid: 'squared paper', words: 'printed page' }[s.object], a = Math.abs(q.seen);
    if (s.kind === 'none') { return 'The ' + what + ' seen directly.'; }
    if (a > 7) { return 'The glass shows only a very large blur of the ' + what + '.'; }
    return 'The ' + what + ' seen in the glass: ' + (q.seen > 0 ? 'upright' : 'upside down') + ' and ' + (a > 1.12 ? 'larger' : (a < 0.88 ? 'smaller' : 'about the same size')) + '.';
  }

  function create(host) {
    var el = doc.createElement('div'), c = doc.createElement('canvas'), last = null, want = 0, waiting = false, done = '';
    el.className = 'eyeview'; el.style.cssText = 'position:relative;flex:1 1 0;align-self:stretch;min-width:0;min-height:0;overflow:hidden';
    c.style.cssText = 'position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:block;border-radius:14px';
    c.width = c.height = 8; c.setAttribute('role', 'img'); c.setAttribute('aria-label', 'What your eye sees');
    el.appendChild(c); host.appendChild(el);

    function fit() {
      var w = el.clientWidth, h = el.clientHeight;
      if (w > 0 && h < 60) { el.style.minHeight = Math.min(w, 300) + 'px'; h = el.clientHeight; } // the host has no height of its own
      var css = Math.floor(Math.min(w, h)); if (css < 16) { return 0; }
      var px = Math.round(Math.min(css * Math.min(root.devicePixelRatio || 1, 2), 2 * MAX_TRACE));
      if (want !== css) { want = css; c.style.width = c.style.height = css + 'px'; }
      if (c.width !== px) { c.width = c.height = px; done = ''; }
      return px;
    }
    function now() {
      waiting = false; if (!last || !fit()) { return; }
      var key = [last.kind, last.f, last.d, last.object, last.frame].join();
      if (key === done) { return; }
      if (paint(c, last)) { done = key; }
    }
    function draw(spec) {
      if (!spec) { return; }
      last = clean(spec); c.setAttribute('aria-label', describe(last));
      if (!canvasOk()) { return; }
      if (!root.requestAnimationFrame) { now(); return; }
      if (!waiting) { waiting = true; root.requestAnimationFrame(now); }
    }
    function again() { if (last) { draw(last); } }
    if (canvasOk()) {
      if (root.ResizeObserver) { new root.ResizeObserver(again).observe(el); } else if (root.addEventListener) { root.addEventListener('resize', again); }
    }
    return { el: el, canvas: c, draw: draw };
  }

  return {
    EYE: EYE, create: create, paint: paint, measure: measure, describe: describe,
    // used by the tests
    locate: locate, trace: trace, glassRadius: function (spec) { return glassRadius(clean(spec)); }, blur: function (spec) { var s = clean(spec); return blurOnObject(s, glassRadius(s)); },
    FRAMES: FRAMES, FINE: FINE, NEAR_LEVELS: NEAR_LEVELS
  };
}));
