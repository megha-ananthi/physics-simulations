/*
 * beams.js — table-top beam experiments: a torch and a comb make thin sheets of light that graze a
 * sheet of paper, so that their path shows as bright streaks. Used by the reflection and the
 * parallel-beam experiments. The paper is the plane y = 0; x and z are measured in cm.
 */
import * as THREE from 'three';
import { std, basic, canvasTexture, makeTorch, makeComb, mirrorMatcap } from './props.js';
import { faceMat } from './lab.js';
import { mirrorSurfaceX } from './optics.js';

let _tex = null, _texD = null;
function streakTexture() {
    if (_tex) return _tex;
    _tex = canvasTexture(8, 64, (g, w, h) => {
        const l = g.createLinearGradient(0, 0, 0, h);
        l.addColorStop(0, 'rgba(255,193,7,0)'); l.addColorStop(0.3, 'rgba(255,193,7,0.85)'); l.addColorStop(0.5, 'rgba(255,253,231,1)');
        l.addColorStop(0.7, 'rgba(255,193,7,0.85)'); l.addColorStop(1, 'rgba(255,193,7,0)');
        g.fillStyle = l; g.fillRect(0, 0, w, h);
    });
    return _tex;
}
function flatGeo() { const g = new THREE.PlaneGeometry(1, 1); g.rotateX(-Math.PI / 2); g.translate(0.5, 0, 0); return g; }      // lies flat, from x = 0 to 1
function wallGeo() { const g = new THREE.PlaneGeometry(1, 1); g.translate(0.5, 0.5, 0); return g; }                            // stands up, from x = 0 to 1, y = 0 to 1
const FLAT = flatGeo(), WALL = wallGeo();

/** A pool of light streaks on the paper (and faint upright sheets of light above them). */
export class Streaks {
    constructor(parent, o) {
        this.o = Object.assign({ y: 0.14, sheet: 2.6, width: 0.9 }, o || {});
        this.group = new THREE.Group();
        parent.add(this.group);
        this.flat = []; this.walls = []; this.n = 0; this.nw = 0;
        const none = m => { m.userData.stencilRole = 'none'; return m; };
        this.mat = none(new THREE.MeshBasicMaterial({ map: streakTexture(), transparent: true, depthWrite: false }));
        this.matDim = none(new THREE.MeshBasicMaterial({ map: streakTexture(), transparent: true, depthWrite: false, opacity: 0.4 }));
        this.matVirtual = none(new THREE.MeshBasicMaterial({ color: 0x5C6BC0, transparent: true, opacity: 0.75, depthWrite: false }));
        this.matWall = none(new THREE.MeshBasicMaterial({ color: 0xFFE082, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
    }
    begin() { this.n = 0; this.nw = 0; }
    _flat() { let m = this.flat[this.n]; if (!m) { m = new THREE.Mesh(FLAT, this.mat); m.renderOrder = 2; this.flat[this.n] = m; this.group.add(m); } this.n++; m.visible = true; return m; }
    _wall() { let m = this.walls[this.nw]; if (!m) { m = new THREE.Mesh(WALL, this.matWall); m.renderOrder = 3; this.walls[this.nw] = m; this.group.add(m); } this.nw++; m.visible = true; return m; }
    /** a, b: {x, z}. opts: { width, dim, virtual (dashed blue), sheet:false to skip the upright sheet, y } */
    add(a, b, opts) {
        opts = opts || {};
        const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
        if (len < 0.05) return;
        const ang = -Math.atan2(dz, dx), w = opts.width || this.o.width, y = opts.y === undefined ? this.o.y : opts.y;
        if (opts.virtual) {
            const period = 2.2, dash = 1.3, n = Math.min(70, Math.ceil(len / period));
            for (let i = 0; i < n; i++) {
                const t0 = i * period, t1 = Math.min(len, t0 + dash);
                const m = this._flat(); m.material = this.matVirtual;
                m.position.set(a.x + dx / len * t0, y, a.z + dz / len * t0); m.rotation.set(0, ang, 0); m.scale.set(t1 - t0, 1, w * 0.3);
            }
            return;
        }
        const m = this._flat(); m.material = opts.dim ? this.matDim : this.mat;
        m.position.set(a.x, y, a.z); m.rotation.set(0, ang, 0); m.scale.set(len, 1, w);
        if (opts.sheet !== false && this.o.sheet > 0) {
            const s = this._wall();
            s.position.set(a.x, y, a.z); s.rotation.set(0, ang, 0); s.scale.set(len, this.o.sheet, 1);
        }
    }
    /** an upright sheet only (light travelling through the air where there is no paper under it) */
    air(a, b, y) {
        const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
        if (len < 0.05) return;
        const s = this._wall();
        s.position.set(a.x, y === undefined ? this.o.y : y, a.z); s.rotation.set(0, -Math.atan2(dz, dx), 0); s.scale.set(len, this.o.sheet, 1);
    }
    end() {
        for (let i = this.n; i < this.flat.length; i++) this.flat[i].visible = false;
        for (let i = this.nw; i < this.walls.length; i++) this.walls[i].visible = false;
    }
}

/** Torch + comb. In the frame of the rig the light leaves the comb at x = 0 and travels along +x. */
export function makeRig(opts) {
    const o = Object.assign({ combWidth: 13 }, opts || {});
    const group = new THREE.Group();
    const torch = makeTorch();
    torch.position.set(-4.5, 2.6, 0);
    const rest = new THREE.Mesh(new THREE.BoxGeometry(9, 1, 4), std(0x8D6E63));
    rest.position.set(-12, 0.5, 0); rest.castShadow = true;
    const comb = makeComb({ width: o.combWidth, height: 5.4, teeth: 26 });
    comb.position.set(-0.3, 0, 0);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(1.2, 1.2, 1.6), std(0x1565C0));
    clip.position.set(-0.3, 0.6, o.combWidth / 2 + 0.5); clip.castShadow = true;
    group.add(torch, rest, comb, clip);
    // the pool of light between the torch and the comb
    const glow = new THREE.Mesh(new THREE.PlaneGeometry(4.2, o.combWidth * 0.95), new THREE.MeshBasicMaterial({ color: 0xFFE082, transparent: true, opacity: 0.55, depthWrite: false }));
    glow.material.userData.stencilRole = 'none';
    glow.rotation.x = -Math.PI / 2; glow.position.set(-2.4, 0.13, 0);
    group.add(glow);
    return { group, torch, comb, setSlits: (zs, w) => comb.userData.setOpen(zs, w === undefined ? 0.5 : w) };
}

/**
 * A mirror strip standing on the paper: straight, or curved like part of a cylinder.
 * Pole at the origin, reflecting side facing -x, the strip runs along z. f: Cartesian focal length.
 */
export function makeStripMirror(f, w, h, ref) {
    const group = new THREE.Group();
    const n = 40, pos = [], nor = [], idx = [], bpos = [];
    for (let i = 0; i <= n; i++) {
        const z = -w / 2 + w * i / n, x = mirrorSurfaceX(f, z);
        let nx = -1, nz = 0;
        if (isFinite(f)) { if (f < 0) { nx = 2 * f - x; nz = -z; } else { nx = x - 2 * f; nz = z; } const l = Math.hypot(nx, nz); nx /= l; nz /= l; }
        pos.push(x, 0, z, x, h, z); nor.push(nx, 0, nz, nx, 0, nz);
        bpos.push(x + 0.5, 0, z, x + 0.5, h, z);
    }
    for (let i = 0; i < n; i++) { const a = 2 * i, b = a + 1, c = a + 2, d = a + 3; idx.push(a, b, c, b, d, c); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3)); g.setIndex(idx);
    const A = new THREE.Vector3(pos[0], pos[1], pos[2]), B = new THREE.Vector3(pos[3], pos[4], pos[5]), C = new THREE.Vector3(pos[6], pos[7], pos[8]);
    if (B.sub(A).cross(C.sub(A)).x > 0) { for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; } g.setIndex(idx); }
    const fm = new THREE.MeshMatcapMaterial({ matcap: mirrorMatcap(), color: 0xE8EEF7 });
    if (ref) faceMat(fm, ref);
    const face = new THREE.Mesh(g, fm);
    // body: a slab behind the face
    const bg = new THREE.BufferGeometry();
    const all = pos.concat(bpos), bi = [], off = (n + 1) * 2;
    for (let i = 0; i < n; i++) { const a = off + 2 * i, b = a + 1, c = a + 2, d = a + 3; bi.push(a, c, b, b, c, d);            // back
        const fa = 2 * i + 1, fc = 2 * i + 3; bi.push(fa, off + 2 * i + 1, fc, fc, off + 2 * i + 1, off + 2 * i + 3); }          // top
    bi.push(0, 1, off, 1, off + 1, off, 2 * n, off + 2 * n, 2 * n + 1, 2 * n + 1, off + 2 * n, off + 2 * n + 1);                  // ends
    bg.setAttribute('position', new THREE.Float32BufferAttribute(all, 3)); bg.setIndex(bi); bg.computeVertexNormals();
    const body = new THREE.Mesh(bg, std(0x8D2F2F, { side: THREE.DoubleSide, roughness: 0.6 }));
    body.castShadow = true;
    const foot1 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.8, 1.4), std(0xB98B5E)), foot2 = foot1.clone();
    foot1.position.set(mirrorSurfaceX(f, w / 2 - 1.5) + 2.0, 0.4, w / 2 - 1.5); foot2.position.set(mirrorSurfaceX(f, w / 2 - 1.5) + 2.0, 0.4, -w / 2 + 1.5);
    group.add(face, body, foot1, foot2);
    return { group, face, f, w, h };
}

/** A flat ring sector lying on the paper, to mark an angle. Angles in radians, measured from +x towards +z. */
export function makeArc(color) {
    const mat = new THREE.MeshBasicMaterial({ color, transparent: true, opacity: 0.55, depthWrite: false, side: THREE.DoubleSide });
    mat.userData.stencilRole = 'none';
    const mesh = new THREE.Mesh(new THREE.BufferGeometry(), mat);
    mesh.renderOrder = 4;
    mesh.userData.set = (r0, r1, a0, a1, y) => {
        mesh.geometry.dispose();
        const n = Math.max(2, Math.ceil(Math.abs(a1 - a0) / 0.06)), p = [], ix = [];
        for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; p.push(r0 * Math.cos(a), y, r0 * Math.sin(a), r1 * Math.cos(a), y, r1 * Math.sin(a)); }
        for (let i = 0; i < n; i++) { const a = 2 * i; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
        mesh.geometry = g;
    };
    return mesh;
}

/** A pencil line on the paper between two points {x,z}. */
export function pencil(parent, color) {
    const mat = basic(color === undefined ? 0x37474F : color);
    const m = new THREE.Mesh(FLAT, mat);
    parent.add(m);
    m.userData.set = (a, b, w, y) => {
        const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz);
        m.position.set(a.x, y === undefined ? 0.16 : y, a.z); m.rotation.set(0, -Math.atan2(dz, dx), 0); m.scale.set(Math.max(0.001, len), 1, w || 0.14);
    };
    return m;
}
/** A dashed pencil line. */
export function pencilDashed(parent, color) {
    const g = new THREE.Group(); parent.add(g);
    const mat = basic(color === undefined ? 0x37474F : color);
    g.userData.set = (a, b, w, y) => {
        const dx = b.x - a.x, dz = b.z - a.z, len = Math.hypot(dx, dz), period = 1.6, dash = 0.9, n = Math.min(90, Math.ceil(len / period));
        while (g.children.length < n) g.add(new THREE.Mesh(FLAT, mat));
        g.children.forEach((m, i) => {
            m.visible = i < n; if (i >= n) return;
            const t0 = i * period, t1 = Math.min(len, t0 + dash);
            m.position.set(a.x + dx / len * t0, y === undefined ? 0.16 : y, a.z + dz / len * t0); m.rotation.set(0, -Math.atan2(dz, dx), 0); m.scale.set(t1 - t0, 1, w || 0.14);
        });
    };
    return g;
}
