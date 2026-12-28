/*
 * props.js — the apparatus of the light experiments, all built from Three.js shapes and
 * pictures drawn on a canvas (no image files): mirrors, lenses, the bench with its scale,
 * objects (toy, candle, arrow), screen, torch, comb, protractor, table.
 */
import * as THREE from 'three';
import { worldMat, faceMat } from './lab.js';
import { mirrorSurfaceX } from './optics.js';

/* ------------------------------------------------------------------ materials and textures */
export function std(color, o) {
    return worldMat(new THREE.MeshStandardMaterial(Object.assign({ color, roughness: 0.7, metalness: 0.05 }, o || {})));
}
export function basic(color, o) {
    return worldMat(new THREE.MeshBasicMaterial(Object.assign({ color }, o || {})));
}
export function glass(color, opacity) {
    const m = new THREE.MeshStandardMaterial({ color: color || 0xBFE3F7, transparent: true, opacity: opacity === undefined ? 0.28 : opacity,
        roughness: 0.08, metalness: 0.0, depthWrite: false, side: THREE.DoubleSide });
    m.userData.stencilRole = 'none';
    return m;
}

export function canvasTexture(w, h, draw) {
    const c = document.createElement('canvas');
    c.width = w; c.height = h;
    const g = c.getContext('2d');
    if (g) draw(g, w, h);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
}

let _matcap = null;
/** A "polished silver" look for the face of a mirror (a matcap, so no environment map is needed). */
export function mirrorMatcap() {
    if (_matcap) return _matcap;
    _matcap = canvasTexture(256, 256, (g, w, h) => {
        const r = g.createRadialGradient(w * 0.42, h * 0.36, 8, w / 2, h / 2, w * 0.56);
        r.addColorStop(0, '#FFFFFF'); r.addColorStop(0.35, '#E9F0FA'); r.addColorStop(0.75, '#C3D0E4'); r.addColorStop(1, '#8496B4');
        g.fillStyle = r; g.fillRect(0, 0, w, h);
        const l = g.createLinearGradient(0, h * 0.62, 0, h);
        l.addColorStop(0, 'rgba(120,135,165,0)'); l.addColorStop(1, 'rgba(120,135,165,0.35)');
        g.fillStyle = l; g.fillRect(0, 0, w, h);
    });
    return _matcap;
}

/* ------------------------------------------------------------------ spherical cap (the reflecting face) */
/**
 * The reflecting surface of a mirror: pole at the origin, axis along x, reflecting side facing -x.
 * f is the focal length in the Cartesian sign convention (concave < 0, convex > 0, plane = Infinity).
 * ry, rz are the half-height and half-width of the outline (a circle when equal).
 * visualF lets a page exaggerate the curvature that is drawn without changing the physics.
 */
export function capGeometry(f, ry, rz, nr, na) {
    nr = nr || 20; na = na || 64;
    rz = rz === undefined ? ry : rz;
    const pos = [], nor = [], uv = [], idx = [];
    const push = (rho, phi) => {
        const cy = Math.cos(phi), sz = Math.sin(phi);
        const y = rho * cy * ry, z = rho * sz * rz;
        const d = Math.hypot(y, z);
        const x = mirrorSurfaceX(f, d);
        pos.push(x, y, z);
        let nx = -1, ny = 0, nz = 0;
        if (isFinite(f)) {
            if (f < 0) { nx = 2 * f - x; ny = -y; nz = -z; } else { nx = x - 2 * f; ny = y; nz = z; }
            const l = Math.hypot(nx, ny, nz); nx /= l; ny /= l; nz /= l;
        }
        nor.push(nx, ny, nz);
        uv.push(0.5 + 0.5 * rho * sz, 0.5 + 0.5 * rho * cy);
    };
    push(0, 0);
    for (let i = 1; i <= nr; i++) for (let j = 0; j < na; j++) push(i / nr, j / na * Math.PI * 2);
    const ring = (i, j) => 1 + (i - 1) * na + (j % na);
    // seen from -x, "right" is +z and "up" is +y, so increasing phi runs clockwise: wind the other way
    for (let j = 0; j < na; j++) idx.push(0, ring(1, j + 1), ring(1, j));
    for (let i = 1; i < nr; i++) for (let j = 0; j < na; j++) {
        const a = ring(i, j), b = ring(i, j + 1), c = ring(i + 1, j), d = ring(i + 1, j + 1);
        idx.push(a, b, d, a, d, c);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    // make sure the winding agrees with the normals (front face towards -x)
    const A = new THREE.Vector3().fromArray(pos, idx[0] * 3), B = new THREE.Vector3().fromArray(pos, idx[1] * 3), C = new THREE.Vector3().fromArray(pos, idx[2] * 3);
    const n = B.sub(A).cross(C.sub(A));
    if (n.x > 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); }
    return g;
}

/**
 * A mirror on a stand. Returns { group, face, set(shape, fAbs), f }.
 * opts: { shape:'plane'|'concave'|'convex', f: focal length in cm (positive number), ap: radius,
 *         ref: stencil number, floorY: height of the table under the axis, drawF: focal length used for the drawn curve }
 */
export function makeMirror(opts) {
    const o = Object.assign({ shape: 'concave', f: 15, ap: 10, ref: 1, floorY: -12, stand: true, rimColor: 0x37474F, backColor: 0x8D2F2F }, opts || {});
    const group = new THREE.Group();
    const faceMaterial = faceMat(new THREE.MeshMatcapMaterial({ matcap: mirrorMatcap(), color: 0xffffff }), o.ref);
    const face = new THREE.Mesh(new THREE.BufferGeometry(), faceMaterial);
    const rimMat = std(o.rimColor, { roughness: 0.5, metalness: 0.3 });
    const backMat = std(o.backColor, { roughness: 0.6 });
    const rim = new THREE.Mesh(new THREE.BufferGeometry(), rimMat);
    const back = new THREE.Mesh(new THREE.BufferGeometry(), backMat);
    rim.castShadow = back.castShadow = true;
    group.add(face, rim, back);
    if (o.stand) {
        const wood = std(0xB98B5E, { roughness: 0.8 });
        const post = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1, 2.2), wood);
        const base = new THREE.Mesh(new THREE.BoxGeometry(7, 1.2, 12), wood);
        const h = -o.ap - o.floorY;        // gap between the bottom of the mirror and the table
        post.scale.y = Math.max(0.2, h + 0.4); post.position.set(1.3, o.floorY + (h + 0.4) / 2, 0);
        base.position.set(1.3, o.floorY + 0.6, 0);
        post.castShadow = base.castShadow = true; base.receiveShadow = true;
        group.add(post, base);
    }
    const api = { group, face, shape: o.shape, fAbs: o.f, ap: o.ap, ref: o.ref };
    api.set = function (shape, fAbs) {
        api.shape = shape; if (fAbs) api.fAbs = fAbs;
        const f = shape === 'plane' ? Infinity : (shape === 'concave' ? -api.fAbs : api.fAbs);
        api.f = f;
        const drawF = shape === 'plane' ? Infinity : (f < 0 ? -1 : 1) * (o.drawF || api.fAbs);
        face.geometry.dispose(); face.geometry = capGeometry(drawF, o.ap, o.apz || o.ap, 20, 64);
        const xe = mirrorSurfaceX(drawF, o.ap);                 // x of the rim
        const x0 = xe - 0.15, x1 = Math.max(xe, 0) + 0.8;      // the rim holds the edge; a convex face bulges out in front of it
        rim.geometry.dispose(); back.geometry.dispose();
        const rg = new THREE.CylinderGeometry(o.ap + 0.35, o.ap + 0.35, x1 - x0, 64, 1, true);
        rg.rotateZ(Math.PI / 2); rg.translate((x0 + x1) / 2, 0, 0);
        rim.geometry = rg;
        rimMat.side = THREE.DoubleSide;
        const bg = new THREE.CircleGeometry(o.ap + 0.35, 64);
        bg.rotateY(Math.PI / 2); bg.translate(x1, 0, 0);
        back.geometry = bg;
        if (o.apz && o.apz !== o.ap) { rim.scale.z = back.scale.z = (o.apz + 0.35) / (o.ap + 0.35); }
        return api;
    };
    api.set(o.shape, o.f);
    return api;
}

/**
 * A lens in a holder. Optical centre at the origin, axis along x. The viewer is on the +x side.
 * Returns { group, face, set(shape, fAbs), f }.
 */
export function makeLens(opts) {
    const o = Object.assign({ shape: 'convex', f: 15, ap: 10, ref: 1, floorY: -12, stand: true, tint: 0xEAF3FB }, opts || {});
    const group = new THREE.Group();
    // the "window": hides what is behind the lens and marks the stencil; the image is drawn into it
    const faceMaterial = faceMat(new THREE.MeshBasicMaterial({ color: o.tint }), o.ref);
    const fg = new THREE.CircleGeometry(o.ap, 64); fg.rotateY(Math.PI / 2);
    const face = new THREE.Mesh(fg, faceMaterial);
    const body = new THREE.Mesh(new THREE.BufferGeometry(), glass(0x9FD3F2, 0.22));
    const rim = new THREE.Mesh(new THREE.TorusGeometry(o.ap + 0.25, 0.35, 12, 64), std(0x37474F, { roughness: 0.4, metalness: 0.4 }));
    rim.rotation.y = Math.PI / 2; rim.castShadow = true;
    body.renderOrder = 2;
    group.add(face, body, rim);
    if (o.stand) {
        const wood = std(0xB98B5E, { roughness: 0.8 });
        const h = -o.ap - o.floorY;
        const post = new THREE.Mesh(new THREE.BoxGeometry(1.2, Math.max(0.2, h), 1.6), wood);
        post.position.set(0, o.floorY + h / 2, 0);
        const base = new THREE.Mesh(new THREE.BoxGeometry(7, 1.2, 12), wood);
        base.position.set(0, o.floorY + 0.6, 0);
        post.castShadow = base.castShadow = true; base.receiveShadow = true;
        group.add(post, base);
    }
    const api = { group, face, shape: o.shape, fAbs: o.f, ap: o.ap, ref: o.ref };
    api.set = function (shape, fAbs) {
        api.shape = shape; if (fAbs) api.fAbs = fAbs;
        api.f = shape === 'plate' ? Infinity : (shape === 'convex' ? api.fAbs : -api.fAbs);
        body.geometry.dispose();
        body.geometry = lensBodyGeometry(shape, o.ap, o.drawR || 26);
        return api;
    };
    api.set(o.shape, o.f);
    return api;
}

/** The glass of a lens, as a solid of revolution about the x axis. */
export function lensBodyGeometry(shape, ap, R) {
    const pts = [];
    const n = 16;
    const sagAt = r => R - Math.sqrt(Math.max(0, R * R - r * r));
    const edge = 0.35, s0 = sagAt(ap);
    // profile in (radius, x); LatheGeometry spins about y, so we build (r, x) then rotate
    if (shape === 'convex') {
        for (let i = 0; i <= n; i++) { const r = ap * i / n; pts.push(new THREE.Vector2(r, edge + (s0 - sagAt(r)))); }
        for (let i = n; i >= 0; i--) { const r = ap * i / n; pts.push(new THREE.Vector2(r, -edge - (s0 - sagAt(r)))); }
    } else if (shape === 'concave') {
        for (let i = 0; i <= n; i++) { const r = ap * i / n; pts.push(new THREE.Vector2(r, edge + sagAt(r))); }
        for (let i = n; i >= 0; i--) { const r = ap * i / n; pts.push(new THREE.Vector2(r, -edge - sagAt(r))); }
    } else {
        pts.push(new THREE.Vector2(0, 0.4), new THREE.Vector2(ap, 0.4), new THREE.Vector2(ap, -0.4), new THREE.Vector2(0, -0.4));
    }
    const g = new THREE.LatheGeometry(pts, 64);
    g.rotateZ(-Math.PI / 2);          // the axis of revolution (y) becomes x
    return g;
}

/* ------------------------------------------------------------------ scale on the table + rider */
/**
 * A centimetre scale for the bench: a tape lying on the table under the principal axis and a low
 * upright scale board in front (readable in the side view). Nothing solid is on the axis itself,
 * so an inverted image that hangs below the axis stays visible.
 * opts: { x0, x1, floorY, signed (show + and - numbers), z (where the upright board stands) }
 */
export function makeBench(opts) {
    const o = Object.assign({ x0: -75, x1: 0, floorY: -12, signed: false, tape: 3.2, rail: 2.6 }, opts || {});
    const group = new THREE.Group();
    const len = o.x1 - o.x0, cx = (o.x0 + o.x1) / 2;
    const tex = rulerTexture(o.x0, o.x1, o.signed);
    const mat = basic(0xffffff, { map: tex });
    // a tape lying on the table, on the side where you stand to look into the mirror
    const tape = new THREE.Mesh(new THREE.PlaneGeometry(len, o.tape), mat);
    tape.rotation.x = -Math.PI / 2;
    tape.position.set(cx, o.floorY + 0.06, -0.4 - o.tape / 2);
    tape.receiveShadow = true;
    // an upright rail exactly under the axis: its scale reads true in the side view
    const rail = new THREE.Mesh(new THREE.BoxGeometry(len, o.rail, 0.5), std(0xFFF8E1, { roughness: 0.8 }));
    rail.position.set(cx, o.floorY + o.rail / 2, 0);
    rail.castShadow = true;
    const front = new THREE.Mesh(new THREE.PlaneGeometry(len, o.rail), mat);
    front.position.set(cx, o.floorY + o.rail / 2, 0.26);
    group.add(tape, rail, front);
    return { group, tape, front };
}

/** A rider: a thin post with a small platform whose top is on the principal axis (y = 0). It sits on the rail. */
export function makeRider(floorY, color) {
    const g = new THREE.Group();
    const m = std(color || 0x455A64, { roughness: 0.45, metalness: 0.35 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, -floorY - 3, 12), m);
    post.position.y = (floorY + 3) / 2 - 0.15;
    const plat = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.6, 0.3, 28), m);
    plat.position.y = -0.15;
    const foot = new THREE.Mesh(new THREE.BoxGeometry(1.6, 1.0, 2.2), m);
    foot.position.y = floorY + 2.9;
    const ptr = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.5, 2.6), basic(0xD32F2F));
    ptr.position.set(0, floorY + 0.3, -1.5);                     // a red pointer on the tape and the rail
    const ptr2 = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 0.12), basic(0xD32F2F));
    ptr2.position.set(0, floorY + 1.3, 0.34);
    [post, plat, foot, ptr, ptr2].forEach(x => { x.castShadow = x !== ptr && x !== ptr2; x.userData.noImage = true; g.add(x); });
    return g;
}

export function rulerTexture(x0, x1, signed) {
    const len = x1 - x0;
    const W = 2048, H = 64, k = W / len;   // powers of two
    return canvasTexture(W, H, (g) => {
        g.fillStyle = '#FFF8E1'; g.fillRect(0, 0, W, H);
        g.strokeStyle = '#263238'; g.fillStyle = '#263238'; g.textAlign = 'center'; g.textBaseline = 'bottom';
        g.font = 'bold 26px Arial, sans-serif';
        for (let c = Math.ceil(x0); c <= Math.floor(x1); c++) {
            const px = (c - x0) * k;
            const big = c % 10 === 0, mid = c % 5 === 0;
            g.lineWidth = big ? 3 : 1.5;
            g.beginPath(); g.moveTo(px, 0); g.lineTo(px, big ? 26 : (mid ? 18 : 10)); g.stroke();
            if (big) {
                let t = String(Math.abs(c));
                if (signed && c !== 0) t = (c < 0 ? '−' : '+') + t;
                if (signed) g.fillStyle = c < 0 ? '#C62828' : (c > 0 ? '#1E7F3C' : '#263238');
                const tw = g.measureText(t).width;
                const tx = Math.min(W - tw / 2 - 2, Math.max(tw / 2 + 2, px));
                g.fillText(t, tx, H - 2);
            }
        }
    });
}

/* ------------------------------------------------------------------ table, paper */
export function makeTable(opts) {
    const o = Object.assign({ y: -12, w: 280, d: 190, color: 0xD9B88F }, opts || {});
    const tex = canvasTexture(512, 512, (g, w, h) => {
        g.fillStyle = '#D9B88F'; g.fillRect(0, 0, w, h);
        for (let i = 0; i < 90; i++) {
            const y = Math.random() * h;
            g.strokeStyle = 'rgba(120,80,40,' + (0.04 + Math.random() * 0.08) + ')';
            g.lineWidth = 1 + Math.random() * 2;
            g.beginPath(); g.moveTo(0, y);
            g.bezierCurveTo(w * 0.3, y + (Math.random() - 0.5) * 14, w * 0.7, y + (Math.random() - 0.5) * 14, w, y + (Math.random() - 0.5) * 8);
            g.stroke();
        }
    });
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(o.w / 90, o.d / 90);
    const top = new THREE.Mesh(new THREE.BoxGeometry(o.w, 4, o.d), std(0xffffff, { map: tex, roughness: 0.85 }));
    top.position.y = o.y - 2;
    top.receiveShadow = true;
    return top;
}

export function makePaper(w, d, y, color) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, 0.12, d), std(color || 0xFFFFFF, { roughness: 0.95 }));
    m.position.y = y + 0.06;
    m.receiveShadow = true;
    return m;
}

/* ------------------------------------------------------------------ objects to look at */
const TIP = 6;
function flagTexture() {
    return canvasTexture(128, 128, (g, w, h) => {
        g.fillStyle = '#E53935'; g.fillRect(0, 0, w, h);
        g.fillStyle = '#FFFFFF'; g.font = 'bold 112px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.save(); g.translate(w / 2, h / 2 + 6); g.scale(1.25, 1); g.fillText('R', 0, 0); g.restore();
    });
}

/** A small toy that faces +x (towards the mirror) and holds a flag in its RIGHT hand (+z side). Its top is at y = 6. */
export function makeToy() {
    const g = new THREE.Group();
    const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
    const blue = std(0x1E63C5), teal = std(0x26A69A), skin = std(0xFFCC80), dark = std(0x263238), red = std(0xD32F2F), yellow = std(0xFFD54F);
    add(new THREE.CylinderGeometry(0.42, 0.5, 1.5, 16), blue, 0, 0.75, -0.62);
    add(new THREE.CylinderGeometry(0.42, 0.5, 1.5, 16), blue, 0, 0.75, 0.62);
    add(new THREE.BoxGeometry(0.9, 0.3, 0.7), dark, 0.25, 0.15, -0.62);
    add(new THREE.BoxGeometry(0.9, 0.3, 0.7), dark, 0.25, 0.15, 0.62);
    const body = add(new THREE.CylinderGeometry(1.15, 1.3, 2.2, 24), teal, 0, 2.55, 0);
    body.scale.x = 0.8;
    add(new THREE.BoxGeometry(0.15, 0.9, 0.9), yellow, 0.95, 2.7, 0);                 // badge on the chest (front)
    add(new THREE.SphereGeometry(1.1, 28, 20), skin, 0, 4.55, 0);
    add(new THREE.SphereGeometry(0.17, 12, 10), dark, 0.98, 4.75, -0.4);              // eyes on the front (+x)
    add(new THREE.SphereGeometry(0.17, 12, 10), dark, 0.98, 4.75, 0.4);
    add(new THREE.BoxGeometry(0.12, 0.14, 0.6), red, 1.05, 4.25, 0);                  // mouth
    const cap = add(new THREE.SphereGeometry(1.14, 28, 14, 0, Math.PI * 2, 0, Math.PI / 2), red, 0, 4.86, 0);
    cap.scale.y = 1.0;                                                                 // top of the cap at y = 6.0
    add(new THREE.BoxGeometry(1.0, 0.12, 1.5), red, 1.1, 4.95, 0);                    // peak of the cap, at the front
    const armL = add(new THREE.CylinderGeometry(0.26, 0.26, 1.9, 12), teal, 0, 2.6, -1.35);   // left arm hangs down
    armL.rotation.x = -0.15;
    const armR = add(new THREE.CylinderGeometry(0.26, 0.26, 1.9, 12), teal, 0, 3.5, 1.5);     // right arm is raised
    armR.rotation.x = -0.75;
    add(new THREE.CylinderGeometry(0.08, 0.08, 2.6, 8), dark, 0, 4.7, 2.15);          // flag pole, top at 6.0
    const fm = std(0xffffff, { map: flagTexture() });
    const side = std(0xE53935);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.06, 1.2, 1.6), [fm, fm, side, side, side, side]);
    flag.position.set(0, 5.4, 3.0); flag.castShadow = true; g.add(flag);
    g.userData.tip = TIP; g.userData.kind = 'toy';
    return g;
}

/** A candle with a flame. The tip of the flame is at y = 6. */
export function makeCandle() {
    const g = new THREE.Group();
    const add = (geo, mat, y) => { const m = new THREE.Mesh(geo, mat); m.position.y = y; m.castShadow = true; g.add(m); return m; };
    add(new THREE.CylinderGeometry(1.5, 1.7, 0.3, 28), std(0x8D6E63, { metalness: 0.4, roughness: 0.4 }), 0.15);
    add(new THREE.CylinderGeometry(0.75, 0.8, 4.0, 24), std(0xFFF3D6, { roughness: 0.5 }), 2.3);
    add(new THREE.CylinderGeometry(0.05, 0.05, 0.4, 6), std(0x222222), 4.45);
    const prof = [];
    for (let i = 0; i <= 14; i++) {
        const t = i / 14;                                    // 0 at the bottom, 1 at the tip
        const r = 0.46 * Math.sin(Math.PI * Math.pow(t, 0.62)) * (1 - 0.25 * t);
        prof.push(new THREE.Vector2(Math.max(0.001, r), t * 1.55));
    }
    const outer = new THREE.Mesh(new THREE.LatheGeometry(prof, 20), basic(0xFF8F00));
    outer.position.y = 4.45;
    const inner = new THREE.Mesh(new THREE.LatheGeometry(prof, 16), basic(0xFFF176));
    inner.scale.set(0.55, 0.62, 0.55); inner.position.y = 4.5;
    g.add(outer, inner);
    g.userData.tip = TIP; g.userData.kind = 'candle';
    g.userData.animate = t => {
        const s = 1 + 0.05 * Math.sin(t * 13) + 0.03 * Math.sin(t * 29.7);
        outer.scale.set(s, 1, 1 / s); inner.scale.set(0.55 * s, 0.62, 0.55 / s);
    };
    return g;
}

/** A textbook arrow standing on the axis. Its tip is at y = 6. */
export function makeArrow(color) {
    const g = new THREE.Group();
    const m = std(color || 0x2E7D32);
    const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 4.8, 16), m); shaft.position.y = 2.4;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.75, 1.2, 20), m); head.position.y = 5.4;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 0.2, 20), std(0x455A64)); foot.position.y = 0.1;
    [shaft, head, foot].forEach(x => { x.castShadow = true; g.add(x); });
    g.userData.tip = TIP; g.userData.kind = 'arrow';
    return g;
}

export function makeObject(kind) {
    return kind === 'candle' ? makeCandle() : kind === 'arrow' ? makeArrow() : makeToy();
}

/** A white screen on a stand. The board is centred on the axis and faces -x (or +x with facing = 1). */
export function makeScreen(opts) {
    const o = Object.assign({ w: 20, h: 16, floorY: -12, facing: -1 }, opts || {});
    const group = new THREE.Group();
    const board = new THREE.Mesh(new THREE.BoxGeometry(0.4, o.h, o.w), std(0xFFFFFF, { roughness: 0.95, emissive: 0xffffff, emissiveIntensity: 0.38 }));
    board.castShadow = true; board.receiveShadow = true;
    // a thin border all round, so that both faces of the board stay white
    const frame = new THREE.Group();
    const fm = std(0x546E7A);
    [[o.h + 0.8, 0.4, 0, (o.w + 0.4) / 2], [o.h + 0.8, 0.4, 0, -(o.w + 0.4) / 2], [0.4, o.w + 0.8, (o.h + 0.4) / 2, 0], [0.4, o.w + 0.8, -(o.h + 0.4) / 2, 0]].forEach(([hh, ww, y, z]) => {
        const b = new THREE.Mesh(new THREE.BoxGeometry(0.6, hh, ww), fm); b.position.set(0, y, z); b.castShadow = true; frame.add(b);
    });
    const post = new THREE.Mesh(new THREE.BoxGeometry(1, -o.floorY - o.h / 2, 1.4), std(0x546E7A));
    post.position.set(-0.4 * o.facing, (o.floorY - o.h / 2) / 2, 0);
    const base = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 10), std(0x546E7A));
    base.position.set(-0.4 * o.facing, o.floorY + 0.5, 0);
    post.castShadow = base.castShadow = true;
    group.add(frame, board, post, base);
    return { group, board, w: o.w, h: o.h, facing: o.facing };
}

/* ------------------------------------------------------------------ torch and comb (beam experiments) */
/** A torch lying flat, pointing along +x, its glass at the origin. */
export function makeTorch() {
    const g = new THREE.Group();
    const bodyM = std(0xC62828, { roughness: 0.45, metalness: 0.2 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 11, 24), bodyM);
    body.rotation.z = Math.PI / 2; body.position.x = -9.5;
    const head = new THREE.Mesh(new THREE.CylinderGeometry(2.6, 1.6, 4, 28), std(0x37474F, { metalness: 0.5, roughness: 0.35 }));
    head.rotation.z = -Math.PI / 2; head.position.x = -2.1;
    const glassM = basic(0xFFF59D);
    const lens = new THREE.Mesh(new THREE.CircleGeometry(2.35, 28), glassM);
    lens.rotation.y = Math.PI / 2; lens.position.x = -0.05;
    const sw = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.5, 0.9), std(0x212121));
    sw.position.set(-9, 1.5, 0);
    [body, head, sw].forEach(m => { m.castShadow = true; });
    g.add(body, head, lens, sw);
    g.userData.glass = glassM;
    return g;
}

/**
 * A comb standing on its back, teeth pointing down, across the beam (teeth spread along z).
 * slits: array of z positions that stay open; all other gaps are covered with black paper.
 */
export function makeComb(opts) {
    const o = Object.assign({ width: 12, height: 5, teeth: 25, open: null }, opts || {});
    const g = new THREE.Group();
    const m = std(0x6D4C41, { roughness: 0.5 });
    const spine = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.2, o.width), m);
    spine.position.y = o.height - 0.6; spine.castShadow = true;
    g.add(spine);
    const pitch = o.width / o.teeth;
    const toothGeo = new THREE.BoxGeometry(0.4, o.height - 1.2, pitch * 0.45);
    for (let i = 0; i <= o.teeth; i++) {
        const t = new THREE.Mesh(toothGeo, m);
        t.position.set(0, (o.height - 1.2) / 2, -o.width / 2 + i * pitch);
        t.castShadow = true; g.add(t);
    }
    const cover = new THREE.Group();
    g.add(cover);
    g.userData.setOpen = function (zs, slitW) {
        cover.clear();
        const black = std(0x111111, { roughness: 0.9 });
        const edges = [-o.width / 2];
        const sorted = zs.slice().sort((a, b) => a - b);
        sorted.forEach(z => { edges.push(z - slitW / 2, z + slitW / 2); });
        edges.push(o.width / 2);
        for (let i = 0; i < edges.length; i += 2) {
            const a = edges[i], b = edges[i + 1];
            if (b - a < 0.05) continue;
            const p = new THREE.Mesh(new THREE.BoxGeometry(0.12, o.height - 1.3, b - a), black);
            p.position.set(-0.3, (o.height - 1.3) / 2, (a + b) / 2);
            cover.add(p);
        }
    };
    return g;
}

/* ------------------------------------------------------------------ protractor */
/**
 * A clear plastic protractor drawn on a canvas: half circle, both scales (0-180 and 180-0),
 * one mark per degree. The picture is 2:1; the centre mark is in the middle of the straight edge.
 */
export function protractorTexture(px) {
    const W = px || 2048, H = W / 2 + Math.round(W * 0.06);
    return canvasTexture(W, H, (g) => {
        const cx = W / 2, cy = W / 2, R = W / 2 - 6;
        g.clearRect(0, 0, W, H);
        // body: clear plastic with a faint tint
        g.beginPath(); g.arc(cx, cy, R, Math.PI, 0); g.lineTo(cx + R, cy + W * 0.055); g.lineTo(cx - R, cy + W * 0.055); g.closePath();
        g.fillStyle = 'rgba(190, 226, 250, 0.42)'; g.fill();
        g.lineWidth = W / 400; g.strokeStyle = 'rgba(40, 90, 140, 0.9)'; g.stroke();
        // the cut-out window near the centre
        g.save();
        g.globalCompositeOperation = 'destination-out';
        g.beginPath(); g.arc(cx, cy, R * 0.36, Math.PI, 0); g.closePath(); g.fill();
        g.restore();
        g.beginPath(); g.arc(cx, cy, R * 0.36, Math.PI, 0); g.closePath();
        g.fillStyle = 'rgba(190, 226, 250, 0.12)'; g.fill();
        g.strokeStyle = 'rgba(40, 90, 140, 0.65)'; g.lineWidth = W / 700; g.stroke();
        // ticks
        g.strokeStyle = '#0D2B45'; g.fillStyle = '#0D2B45';
        for (let d = 0; d <= 180; d++) {
            const a = Math.PI - d * Math.PI / 180;           // 0 on the left, 180 on the right for the outer scale
            const big = d % 10 === 0, mid = d % 5 === 0;
            const r1 = R - (big ? R * 0.085 : mid ? R * 0.06 : R * 0.038);
            g.lineWidth = big ? W / 520 : W / 900;
            g.beginPath(); g.moveTo(cx + R * Math.cos(a), cy - R * Math.sin(a)); g.lineTo(cx + r1 * Math.cos(a), cy - r1 * Math.sin(a)); g.stroke();
            if (big) {
                // inner spokes between the two number rings
                g.lineWidth = W / 1400;
                g.beginPath(); g.moveTo(cx + R * 0.60 * Math.cos(a), cy - R * 0.60 * Math.sin(a)); g.lineTo(cx + R * 0.40 * Math.cos(a), cy - R * 0.40 * Math.sin(a)); g.stroke();
                const put = (txt, rr, size, col) => {
                    g.save();
                    g.translate(cx + rr * Math.cos(a), cy - rr * Math.sin(a));
                    g.rotate(Math.PI / 2 - a);
                    g.font = 'bold ' + Math.round(size) + 'px Arial, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle';
                    g.fillStyle = col; g.fillText(txt, 0, 0);
                    g.restore();
                };
                put(String(d), R * 0.855, W / 34, '#0D2B45');            // outer scale: 0 at the left
                put(String(180 - d), R * 0.70, W / 42, '#B3261E');       // inner scale: 0 at the right
            }
        }
        // base line and centre mark
        g.strokeStyle = '#0D2B45'; g.lineWidth = W / 700;
        g.beginPath(); g.moveTo(cx - R, cy); g.lineTo(cx + R, cy); g.stroke();
        g.beginPath(); g.moveTo(cx, cy); g.lineTo(cx, cy - R * 0.36); g.stroke();
        g.beginPath(); g.arc(cx, cy, W / 220, 0, Math.PI * 2); g.fillStyle = '#B3261E'; g.fill();
        g.beginPath(); g.arc(cx, cy, W / 90, 0, Math.PI * 2); g.strokeStyle = '#B3261E'; g.lineWidth = W / 800; g.stroke();
    });
}

/**
 * A protractor lying flat (in the x-z plane). Its centre mark is at the origin of the group, its
 * straight edge runs along z, and the curved part extends towards -x. radius in cm.
 */
export function makeProtractor(radius, px) {
    const tex = protractorTexture(px);
    const W = radius * 2, extra = W * 0.06;
    const geo = new THREE.PlaneGeometry(W, radius + extra);
    // picture: centre mark at (W/2 px, W/2 px) from the top-left, i.e. `extra` above the bottom edge
    geo.translate(0, (radius + extra) / 2 - extra, 0);
    geo.rotateX(-Math.PI / 2);        // lay it flat: picture "up" (the 90 mark) points to -z
    geo.rotateY(Math.PI / 2);         // ...then turn it so that "up" points to -x and the edge runs along z
    const mat = new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false, side: THREE.DoubleSide });
    mat.userData.stencilRole = 'none';
    const mesh = new THREE.Mesh(geo, mat);
    mesh.renderOrder = 5;
    const g = new THREE.Group();
    g.add(mesh);
    return g;
}

/* ------------------------------------------------------------------ text on a sprite-like plane */
export function textTexture(text, o) {
    o = Object.assign({ w: 512, h: 128, font: 'bold 64px Arial, sans-serif', color: '#1B2140', bg: null }, o || {});
    return canvasTexture(o.w, o.h, (g, w, h) => {
        if (o.bg) { g.fillStyle = o.bg; g.fillRect(0, 0, w, h); }
        g.fillStyle = o.color; g.font = o.font; g.textAlign = 'center'; g.textBaseline = 'middle';
        g.fillText(text, w / 2, h / 2);
    });
}
