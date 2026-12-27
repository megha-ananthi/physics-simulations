/*
 * optics.js — the physics of the 3D light experiments (ES module, no dependencies).
 *
 * Sign convention used everywhere (New Cartesian):
 *   - the pole of the mirror / the optical centre of the lens is the origin;
 *   - light travels from left to right, along +x;
 *   - distances along +x are positive, against it negative;
 *   - heights above the principal axis are positive.
 * So an object in front of a mirror has u < 0, a concave mirror has f < 0 and a convex mirror f > 0.
 * A convex lens has f > 0 and a concave lens f < 0.  A plane mirror is f = Infinity.
 *
 *   mirror:  1/v + 1/u = 1/f      m = -v/u
 *   lens:    1/v - 1/u = 1/f      m =  v/u
 */

export const EPS = 1e-9;

/** Image distance and magnification for a mirror. */
export function mirrorImage(u, f) {
    if (!isFinite(f)) return { v: -u, m: 1, atInfinity: false };
    const d = u - f;
    if (Math.abs(d) < EPS) return { v: Infinity, m: Infinity, atInfinity: true };
    const v = f * u / d;
    return { v, m: -v / u, atInfinity: false };
}

/** Image distance and magnification for a thin lens. */
export function lensImage(u, f) {
    if (!isFinite(f)) return { v: u, m: 1, atInfinity: false };
    const d = u + f;
    if (Math.abs(d) < EPS) return { v: Infinity, m: Infinity, atInfinity: true };
    const v = f * u / d;
    return { v, m: v / u, atInfinity: false };
}

/**
 * Map one point of the object space to the image space of a mirror (paraxial model).
 * p and out are {x, y, z} in the frame of the mirror (pole at the origin, axis = x).
 */
export function mapMirrorPoint(p, f, out) {
    if (!isFinite(f)) { out.x = -p.x; out.y = p.y; out.z = p.z; return out; }
    let w = f - p.x;
    if (Math.abs(w) < 1e-6) w = w < 0 ? -1e-6 : 1e-6;
    const m = f / w;
    out.x = -m * p.x; out.y = m * p.y; out.z = m * p.z;
    return out;
}

/** Map one point of the object space to the image space of a thin lens. */
export function mapLensPoint(p, f, out) {
    if (!isFinite(f)) { out.x = p.x; out.y = p.y; out.z = p.z; return out; }
    let w = f + p.x;
    if (Math.abs(w) < 1e-6) w = w < 0 ? -1e-6 : 1e-6;
    const m = f / w;
    out.x = m * p.x; out.y = m * p.y; out.z = m * p.z;
    return out;
}

/** Words that describe an image. kind is 'mirror' or 'lens'. */
export function describeImage(kind, u, f) {
    const r = kind === 'lens' ? lensImage(u, f) : mirrorImage(u, f);
    if (r.atInfinity) {
        return { ...r, real: true, erect: false, size: 'very large', nature: 'no clear image',
                 text: 'No clear image: the reflected light never meets (image at infinity).' };
    }
    const real = kind === 'lens' ? r.v > 0 : r.v < 0;
    const erect = r.m > 0;
    const am = Math.abs(r.m);
    const size = am > 1.02 ? 'enlarged' : (am < 0.98 ? 'diminished' : 'same size');
    return { ...r, real, erect, size, nature: real ? 'real' : 'virtual',
             text: (erect ? 'Erect' : 'Inverted') + ', ' + size + ', ' + (real ? 'real' : 'virtual') };
}

/** Sagitta: how far the surface of a spherical mirror of radius R is from the flat plane at height rho. */
export function sag(R, rho) {
    if (!isFinite(R)) return 0;
    const a = Math.abs(R);
    const r = Math.min(Math.abs(rho), a * 0.999);
    return a - Math.sqrt(a * a - r * r);
}

/**
 * x-coordinate of the reflecting surface of a spherical mirror at distance rho from the axis.
 * f < 0 (concave): the edges come towards the object (x < 0).  f > 0 (convex): the edges go away (x > 0).
 */
export function mirrorSurfaceX(f, rho) {
    if (!isFinite(f)) return 0;
    const s = sag(2 * f, rho);
    return f < 0 ? -s : s;
}

/** Reflect direction d (unit) in a surface with unit normal n. Works in 2D or 3D ({x,y[,z]}). */
export function reflect(d, n) {
    const k = 2 * (d.x * n.x + d.y * n.y + (d.z || 0) * (n.z || 0));
    const o = { x: d.x - k * n.x, y: d.y - k * n.y };
    if ('z' in d) o.z = d.z - k * (n.z || 0);
    return o;
}

/**
 * Exact reflection of a ray from a circular (spherical, seen from above) mirror, in 2D.
 * The mirror has its pole at the origin, axis x, focal length f (Cartesian sign) and half-width ap.
 * The ray starts at (ox, oy) and travels along the unit vector (dx, dy), with dx > 0.
 * Returns { hit:{x,y}, normal:{x,y} (unit, pointing to the object side), dir:{x,y} } or null.
 */
export function reflectFromMirror2D(f, ap, ox, oy, dx, dy) {
    let hx, hy, nx, ny;
    if (!isFinite(f)) {
        if (Math.abs(dx) < EPS) return null;
        const t = -ox / dx;
        if (t <= 0) return null;
        hx = 0; hy = oy + t * dy; nx = -1; ny = 0;
    } else {
        const R = Math.abs(2 * f), cx = 2 * f;         // centre of curvature at (2f, 0)
        const lx = ox - cx, ly = oy;
        const b = lx * dx + ly * dy, c = lx * lx + ly * ly - R * R;
        const disc = b * b - c;
        if (disc < 0) return null;
        const s = Math.sqrt(disc);
        // concave (f<0): the far intersection is the mirror; convex (f>0): the near one.
        const t = f < 0 ? -b + s : -b - s;
        if (t <= EPS) return null;
        hx = ox + t * dx; hy = oy + t * dy;
        nx = (hx - cx) / R; ny = (hy - 0) / R;         // points away from the centre
        if (f < 0) { nx = -nx; ny = -ny; }             // concave: normal points to the centre (object side)
    }
    if (Math.abs(hy) > ap) return null;
    const r = reflect({ x: dx, y: dy }, { x: nx, y: ny });
    return { hit: { x: hx, y: hy }, normal: { x: nx, y: ny }, dir: r };
}

/**
 * Ideal thin lens, in 2D: a ray that meets the lens plane x = 0 at height y with slope dy/dx
 * leaves with slope' = slope - y / f.  Returns the new unit direction.
 */
export function refractThinLens2D(f, y, dx, dy) {
    const slope = dy / dx;
    const s2 = isFinite(f) ? slope - y / f : slope;
    const n = Math.hypot(1, s2);
    return { x: 1 / n, y: s2 / n };
}

/** Snell's law. n1 sin(i) = n2 sin(r). Angles in radians; returns NaN for total internal reflection. */
export function snell(n1, n2, i) {
    const s = n1 * Math.sin(i) / n2;
    return Math.abs(s) > 1 ? NaN : Math.asin(s);
}

/* ------------------------------------------------------------------ numericals */

function fmt(x, dp) {
    if (!isFinite(x)) return '∞';
    const p = Math.pow(10, dp === undefined ? 1 : dp);
    let r = Math.round(x * p) / p;
    if (Object.is(r, -0)) r = 0;
    return String(r);
}
export function signed(x, dp) {
    if (!isFinite(x)) return '∞';
    const s = fmt(Math.abs(x), dp);
    return (x < 0 ? '−' : '+') + s;      // a real minus sign, easier to read on a board
}
export { fmt };

/**
 * Solve the mirror formula for the missing quantity.
 * known = { f, u, v } with exactly one of them undefined (signed values, cm).
 * Returns { f, u, v, m, find, steps:[strings], ok, error }.
 */
export function solveMirror(known) {
    let { f, u, v } = known;
    const steps = [];
    const missing = ['f', 'u', 'v'].filter(k => known[k] === undefined || known[k] === null || Number.isNaN(known[k]));
    if (missing.length !== 1) return { ok: false, error: 'Give exactly two of f, u and v.' };
    const find = missing[0];
    const bad = ['f', 'u', 'v'].filter(k => k !== find && Math.abs(known[k]) < EPS);
    if (bad.length) return { ok: false, error: 'A distance cannot be zero.' };
    steps.push('Mirror formula:  1/v + 1/u = 1/f');
    if (find === 'v') {
        steps.push('We need v, so  1/v = 1/f − 1/u');
        steps.push('Put in the values with their signs:  1/v = 1/(' + signed(f) + ') − 1/(' + signed(u) + ')');
        const inv = 1 / f - 1 / u;
        steps.push('1/v = ' + fracDiff(f, u));
        if (Math.abs(inv) < EPS) {
            steps.push('1/v = 0, so the reflected rays are parallel. The image is at infinity.');
            return { ok: true, f, u, v: Infinity, m: Infinity, find, steps };
        }
        v = 1 / inv;
        steps.push('v = ' + signed(v) + ' cm');
    } else if (find === 'u') {
        steps.push('We need u, so  1/u = 1/f − 1/v');
        steps.push('Put in the values with their signs:  1/u = 1/(' + signed(f) + ') − 1/(' + signed(v) + ')');
        const inv = 1 / f - 1 / v;
        steps.push('1/u = ' + fracDiff(f, v));
        if (Math.abs(inv) < EPS) {
            steps.push('1/u = 0, so the object is very far away (at infinity).');
            return { ok: true, f, u: Infinity, v, m: 0, find, steps };
        }
        u = 1 / inv;
        steps.push('u = ' + signed(u) + ' cm');
    } else {
        steps.push('We need f, so  1/f = 1/v + 1/u');
        steps.push('Put in the values with their signs:  1/f = 1/(' + signed(v) + ') + 1/(' + signed(u) + ')');
        const inv = 1 / v + 1 / u;
        steps.push('1/f = ' + fracSum(v, u));
        if (Math.abs(inv) < EPS) {
            steps.push('1/f = 0, so f is infinite. That is a plane mirror.');
            return { ok: true, f: Infinity, u, v, m: -v / u, find, steps };
        }
        f = 1 / inv;
        steps.push('f = ' + signed(f) + ' cm');
    }
    const m = -v / u;
    steps.push('Magnification:  m = −v/u = −(' + signed(v) + ')/(' + signed(u) + ') = ' + signed(m, 2));
    return { ok: true, f, u, v, m, find, steps };
}

function gcd(a, b) { a = Math.abs(a); b = Math.abs(b); while (b > 1e-9) { const t = a % b; a = b; b = t; } return a; }
function isInt(x) { return Math.abs(x - Math.round(x)) < 1e-9; }
/** Text for 1/a − 1/b as a single fraction when a and b are whole numbers. */
function fracDiff(a, b) { return fracCombine(a, b, -1); }
function fracSum(a, b) { return fracCombine(a, b, 1); }
function fracCombine(a, b, sgn) {
    const val = 1 / a + sgn / b;
    if (isInt(a) && isInt(b)) {
        // 1/a + s/b, written first with the signs resolved, then over the common denominator
        const s1 = a < 0 ? -1 : 1, d1 = Math.round(Math.abs(a));
        const s2 = (b < 0 ? -1 : 1) * sgn, d2 = Math.round(Math.abs(b));
        const L = d1 * d2 / gcd(d1, d2);
        const n1 = s1 * L / d1, n2 = s2 * L / d2;
        const num = n1 + n2;
        const g = gcd(num, L) || 1;
        const rn = Math.round(num / g), rd = Math.round(L / g);
        const mn = x => (x < 0 ? '−' : '') + Math.abs(x);
        const simple = (s1 < 0 ? '−' : '') + '1/' + d1 + (s2 < 0 ? ' − ' : ' + ') + '1/' + d2;
        const over = '(' + mn(n1) + (n2 < 0 ? ' − ' : ' + ') + Math.abs(n2) + ')/' + L;
        const red = num === 0 ? '0' : mn(rn) + '/' + rd;
        return simple + ' = ' + over + ' = ' + red;
    }
    return (val < 0 ? '−' : '') + fmt(Math.abs(val), 4);
}

/** Words for the answer of a mirror numerical. */
export function interpretMirror(f, u, v, m) {
    const out = [];
    if (!isFinite(f)) out.push('f is infinite: a plane mirror.');
    else out.push(f < 0 ? 'f is negative: a concave mirror.' : 'f is positive: a convex mirror.');
    if (!isFinite(v)) { out.push('The image is at infinity.'); return out; }
    out.push(v < 0 ? 'v is negative: the image is in front of the mirror, so it is real.'
                   : 'v is positive: the image is behind the mirror, so it is virtual.');
    if (isFinite(m)) {
        out.push(m < 0 ? 'm is negative: the image is inverted.' : 'm is positive: the image is erect.');
        const am = Math.abs(m);
        out.push(am > 1.02 ? 'The size of m is more than 1: the image is enlarged.'
               : am < 0.98 ? 'The size of m is less than 1: the image is diminished.'
               : 'The size of m is 1: the image is the same size as the object.');
    }
    return out;
}
