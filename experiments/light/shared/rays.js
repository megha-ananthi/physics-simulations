/*
 * rays.js — rays of light drawn in the 3D scene as thin rods with arrow heads.
 * A RayPath is a list of segments; it can "grow" from its start to show the light travelling.
 * Dashed segments are the imaginary backward extensions that locate a virtual image.
 */
import * as THREE from 'three';
import { worldMat } from './lab.js';

const UNIT = new THREE.CylinderGeometry(1, 1, 1, 10, 1, false);
UNIT.translate(0, 0.5, 0);                                  // from y = 0 to y = 1
const CONE = new THREE.ConeGeometry(1, 2.6, 14);
const Y = new THREE.Vector3(0, 1, 0), _d = new THREE.Vector3(), _q = new THREE.Quaternion();
const mats = {};
function rayMat(color, dashed) {
    const k = color + (dashed ? 'd' : 's');
    if (!mats[k]) {
        const m = new THREE.MeshBasicMaterial({ color });
        if (dashed) { m.color.lerp(new THREE.Color(0xffffff), 0.25); }
        mats[k] = worldMat(m);
    }
    return mats[k];
}

export class RayPath {
    constructor(parent, o) {
        this.o = Object.assign({ color: 0xE53935, radius: 0.14, dash: 1.1, gap: 0.8, arrows: true }, o || {});
        this.group = new THREE.Group();
        if (parent) parent.add(this.group);
        this.pool = []; this.cones = [];
        this.segs = []; this.total = 0; this.progress = 1;
    }
    _mesh(i, dashed) {
        let m = this.pool[i];
        if (!m) { m = new THREE.Mesh(UNIT, rayMat(this.o.color, false)); this.pool[i] = m; this.group.add(m); }
        m.material = rayMat(this.o.color, dashed);
        m.visible = true;
        return m;
    }
    _cone(i) {
        let m = this.cones[i];
        if (!m) { m = new THREE.Mesh(CONE, rayMat(this.o.color, false)); this.cones[i] = m; this.group.add(m); }
        return m;
    }
    /** segs: [{ a:Vector3, b:Vector3, dashed, arrow (default true for solid), at (0..1 position of the arrow) }] */
    set(segs) {
        this.segs = segs.filter(s => s.a.distanceToSquared(s.b) > 1e-6);
        this.total = 0;
        for (const s of this.segs) { s.len = s.a.distanceTo(s.b); if (!s.dashed) { s.start = this.total; this.total += s.len; } else { s.start = this.total; } }
        this.layout();
        return this;
    }
    setProgress(p) { this.progress = p; this.layout(); }
    layout() {
        let mi = 0, ci = 0;
        const drawn = this.progress * this.total;
        const r = this.o.radius;
        for (const s of this.segs) {
            _d.subVectors(s.b, s.a).normalize();
            _q.setFromUnitVectors(Y, _d);
            if (s.dashed) {
                if (drawn < s.start - 1e-6) continue;                 // dashed parts appear once the solid part before them is drawn
                const period = this.o.dash + this.o.gap;
                const n = Math.min(80, Math.ceil(s.len / period));
                for (let i = 0; i < n; i++) {
                    const t0 = i * period, t1 = Math.min(s.len, t0 + this.o.dash);
                    const m = this._mesh(mi++, true);
                    m.position.copy(s.a).addScaledVector(_d, t0);
                    m.quaternion.copy(_q);
                    m.scale.set(r * 0.75, Math.max(0.001, t1 - t0), r * 0.75);
                }
            } else {
                const vis = Math.min(s.len, Math.max(0, drawn - s.start));
                if (vis <= 1e-4) continue;
                const m = this._mesh(mi++, false);
                m.position.copy(s.a); m.quaternion.copy(_q); m.scale.set(r, vis, r);
                if (this.o.arrows && s.arrow !== false && s.len > 4) {
                    const at = (s.at === undefined ? 0.55 : s.at) * s.len;
                    if (vis >= at) {
                        const c = this._cone(ci++);
                        c.visible = true;
                        c.position.copy(s.a).addScaledVector(_d, at);
                        c.quaternion.copy(_q);
                        c.scale.set(r * 3.2, r * 3.2 / 1.3, r * 3.2);
                    }
                }
            }
        }
        for (let i = mi; i < this.pool.length; i++) this.pool[i].visible = false;
        for (let i = ci; i < this.cones.length; i++) this.cones[i].visible = false;
    }
}

/** A few RayPaths that are drawn one after the other. */
export class RaySet {
    constructor(parent) {
        this.group = new THREE.Group();
        if (parent) parent.add(this.group);
        this.paths = [];
        this.t = 99; this.speed = 55; this.stagger = 0.35;
    }
    path(i, o) {
        if (!this.paths[i]) this.paths[i] = new RayPath(this.group, o);
        return this.paths[i];
    }
    /** hide the paths from index n on */
    trim(n) { for (let i = 0; i < this.paths.length; i++) if (this.paths[i]) this.paths[i].group.visible = i < n; }
    play() { this.t = 0; this.apply(); }
    finish() { this.t = 99; this.apply(); }
    get playing() { return this.t < 90 && this.paths.some((p, i) => p && p.group.visible && (this.t - i * this.stagger) * this.speed < p.total); }
    step(dt) { if (this.t < 90) { this.t += dt; this.apply(); } }
    apply() {
        this.paths.forEach((p, i) => {
            if (!p) return;
            const pr = this.t >= 90 ? 1 : Math.max(0, Math.min(1, (this.t - i * this.stagger) * this.speed / Math.max(1, p.total)));
            p.setProgress(pr);
        });
    }
}

/** A thin straight line in the scene (axis, normal, pencil line). */
export function makeLine(a, b, color, radius) {
    const m = new THREE.Mesh(UNIT, rayMat(color === undefined ? 0x37474F : color, false));
    setRod(m, a, b, radius || 0.06);
    return m;
}
export function setRod(mesh, a, b, radius) {
    _d.subVectors(b, a);
    const len = _d.length();
    if (len < 1e-6) { mesh.visible = false; return; }
    _d.multiplyScalar(1 / len);
    mesh.position.copy(a);
    mesh.quaternion.setFromUnitVectors(Y, _d);
    mesh.scale.set(radius, len, radius);
}
/** A dashed line made of short rods. Returns a group; call .userData.set(a, b) to move it. */
export function makeDashed(color, radius, dash, gap) {
    const g = new THREE.Group();
    const mat = rayMat(color === undefined ? 0x37474F : color, true);
    g.userData.set = (a, b) => {
        _d.subVectors(b, a);
        const len = _d.length(); if (len < 1e-6) { g.visible = false; return; }
        _d.multiplyScalar(1 / len);
        const period = (dash || 1) + (gap || 0.8);
        const n = Math.min(120, Math.ceil(len / period));
        while (g.children.length < n) g.add(new THREE.Mesh(UNIT, mat));
        const q = new THREE.Quaternion().setFromUnitVectors(Y, _d);
        g.children.forEach((m, i) => {
            m.visible = i < n; if (i >= n) return;
            const t0 = i * period, t1 = Math.min(len, t0 + (dash || 1));
            m.position.copy(a).addScaledVector(_d, t0); m.quaternion.copy(q); m.scale.set(radius || 0.06, Math.max(0.001, t1 - t0), radius || 0.06);
        });
    };
    return g;
}
/** A small ball that marks a point (P, F, C ...). */
export function makeDot(color, r) {
    return new THREE.Mesh(new THREE.SphereGeometry(r || 0.35, 16, 12), rayMat(color === undefined ? 0x1B2140 : color, false));
}
