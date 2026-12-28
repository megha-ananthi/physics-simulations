// Physics checks for the 3D light experiments. Run with:  node experiments/light/shared/tests/optics-tests.mjs
// (Node 22 or newer. No packages needed.)
import * as O from '../optics.js';

let pass = 0, fail = 0;
const ok = (c, msg) => { if (c) pass++; else { fail++; console.log('FAIL  ' + msg); } };
const near = (a, b, e) => Math.abs(a - b) <= (e === undefined ? 1e-6 : e);

/* mirror formula: 1/v + 1/u = 1/f, m = -v/u */
for (const f of [-30, -15, -10, 8, 15, 25]) for (let u = -80; u <= -2; u += 0.5) {
    if (near(u, f)) continue;
    const r = O.mirrorImage(u, f);
    ok(near(1 / r.v + 1 / u, 1 / f, 1e-9), `mirror formula f=${f} u=${u}`);
    ok(near(r.m, -r.v / u, 1e-9), `mirror magnification f=${f} u=${u}`);
    const p = O.mapMirrorPoint({ x: u, y: 4.8, z: 1.5 }, f, {});
    ok(near(p.x, r.v, 1e-7) && near(p.y, r.m * 4.8, 1e-7) && near(p.z, r.m * 1.5, 1e-7), `point map agrees with the formula f=${f} u=${u}`);
}
/* lens formula: 1/v - 1/u = 1/f, m = v/u */
for (const f of [-25, -15, 10, 15, 30]) for (let u = -80; u <= -2; u += 0.5) {
    if (near(u, -f)) continue;
    const r = O.lensImage(u, f);
    ok(near(1 / r.v - 1 / u, 1 / f, 1e-9), `lens formula f=${f} u=${u}`);
    ok(near(r.m, r.v / u, 1e-9), `lens magnification f=${f} u=${u}`);
    const p = O.mapLensPoint({ x: u, y: 4.8, z: -2 }, f, {});
    ok(near(p.x, r.v, 1e-7) && near(p.y, r.m * 4.8, 1e-7), `lens point map agrees f=${f} u=${u}`);
}
/* plane mirror */
{ const r = O.mirrorImage(-12, Infinity); ok(r.v === 12 && r.m === 1, 'plane mirror: image as far behind as the object is in front, same size'); }

/* what the textbook table says */
const d = (k, u, f) => O.describeImage(k, u, f);
ok(d('mirror', -8, -15).erect && d('mirror', -8, -15).size === 'enlarged' && !d('mirror', -8, -15).real, 'concave, object close: erect, enlarged, virtual');
ok(!d('mirror', -22, -15).erect && d('mirror', -22, -15).size === 'enlarged' && d('mirror', -22, -15).real, 'concave, between F and C: inverted, enlarged, real');
ok(!d('mirror', -30, -15).erect && d('mirror', -30, -15).size === 'same size', 'concave, at C: inverted, same size');
ok(!d('mirror', -50, -15).erect && d('mirror', -50, -15).size === 'diminished', 'concave, beyond C: inverted, diminished');
for (let u = -70; u <= -3; u += 1) { const x = d('mirror', u, 15); ok(x.erect && x.size === 'diminished' && !x.real, 'convex mirror: always erect, diminished, virtual (u=' + u + ')'); }
for (let u = -70; u <= -3; u += 1) { const x = d('lens', u, -15); ok(x.erect && x.size === 'diminished' && !x.real, 'concave lens: always erect, diminished, virtual (u=' + u + ')'); }
ok(d('lens', -8, 15).erect && d('lens', -8, 15).size === 'enlarged', 'convex lens, object close: erect, enlarged');
ok(!d('lens', -40, 15).erect && d('lens', -40, 15).size === 'diminished' && d('lens', -40, 15).real, 'convex lens, object far: inverted, diminished, real');
ok(d('mirror', -15, -15).atInfinity, 'object at the focus: image at infinity');

/* law of reflection on plane and curved mirrors (exact tracing) */
for (const f of [Infinity, -14, -25, 14, 25]) for (let tilt = -25; tilt <= 25; tilt += 5) for (let z = -6; z <= 6; z += 1.5) {
    const a = tilt * Math.PI / 180, dx = Math.cos(a), dy = Math.sin(a);
    const h = O.reflectFromMirror2D(f, 9.7, -40 * dx - z * dy, -40 * dy + z * dx, dx, dy);
    if (!h) continue;
    const ci = -(dx * h.normal.x + dy * h.normal.y), cr = h.dir.x * h.normal.x + h.dir.y * h.normal.y;
    ok(near(ci, cr, 1e-9), `angle of incidence = angle of reflection (f=${f}, tilt=${tilt}, z=${z})`);
    ok(near(Math.hypot(h.dir.x, h.dir.y), 1, 1e-9), 'reflected direction is a unit vector');
    if (isFinite(f)) ok(near(Math.hypot(h.hit.x - 2 * f, h.hit.y), Math.abs(2 * f), 1e-7), 'the point of incidence lies on the mirror');
}
/* parallel beams near the axis meet close to F (concave) or seem to come from F (convex) */
for (const f of [-14, -20, 14, 20]) for (const z of [-2, -1, 1, 2]) {
    const h = O.reflectFromMirror2D(f, 9.7, -40, z, 1, 0);
    const t = (0 - h.hit.y) / h.dir.y, xAxis = h.hit.x + t * h.dir.x;      // where the reflected line crosses the axis
    ok(Math.abs(xAxis - f) < 0.12, `a beam parallel to the axis passes (or seems to pass) through F (f=${f}, z=${z}, crosses at ${xAxis.toFixed(3)})`);
}
/* thin lens: parallel beams pass through F */
for (const f of [12, 16, 30, -16]) for (const y of [-6, -3, 3, 6]) {
    const r = O.refractThinLens2D(f, y, 1, 0);
    ok(near(y + r.y / r.x * f, 0, 1e-9), `a parallel beam at height ${y} goes through (or from) the focus of a lens with f=${f}`);
}
ok(near(O.refractThinLens2D(Infinity, 4, 1, 0).y, 0), 'a flat plate does not turn the beam');
/* Snell */
ok(near(O.snell(1, 1.33, Math.PI / 6), Math.asin(0.5 / 1.33)), 'Snell\'s law air to water');
ok(Number.isNaN(O.snell(1.5, 1, 1.0)), 'total internal reflection gives no refracted ray');

/* numericals */
const S = O.solveMirror;
const cases = [
    [{ f: -15, u: -30 }, 'v', -30, -1], [{ f: -15, u: -10 }, 'v', 30, 3], [{ f: 15, u: -20 }, 'v', 60 / 7, 3 / 7],
    [{ u: -20, v: -60 }, 'f', -15, -3], [{ f: 20, v: 12 }, 'u', -30, 0.4], [{ f: -10, v: -15 }, 'u', -30, -0.5],
    [{ u: -12, v: 36 }, 'f', -18, 3], [{ u: -30, v: 10 }, 'f', 15, 1 / 3]
];
cases.forEach(([k, find, ans, m], i) => {
    const r = S(k);
    ok(r.ok && r.find === find && near(r[find], ans, 1e-9) && near(r.m, m, 1e-9), `numerical ${i + 1}: ${find} = ${ans}`);
    ok(near(1 / r.v + 1 / r.u, 1 / r.f, 1e-9), `numerical ${i + 1} satisfies the mirror formula`);
    ok(r.steps.length >= 5 && r.steps.every(s => typeof s === 'string' && !/NaN|undefined/.test(s)), `numerical ${i + 1} has clean steps`);
});
ok(!S({ f: -15 }).ok && !S({ f: -15, u: -30, v: -30 }).ok, 'the solver wants exactly two known values');
ok(S({ f: -15, u: -15 }).v === Infinity, 'object at F: image at infinity');
ok(/−1\/15 \+ 1\/30 = \(−2 \+ 1\)\/30 = −1\/30/.test(S({ f: -15, u: -30 }).steps.join('\n')), 'the fraction step is written out');
ok(O.signed(-30) === '−30' && O.signed(8.571, 1) === '+8.6', 'signed numbers show + and −');
ok(O.interpretMirror(-15, -30, -30, -1).join(' ').includes('real') && O.interpretMirror(15, -20, 8.6, 0.43).join(' ').includes('virtual'), 'answers are put into words');

console.log(pass + ' passed, ' + fail + ' failed, ' + (pass + fail) + ' checks');
process.exit(fail ? 1 : 0);
