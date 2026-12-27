/*
 * station.js — one mirror or lens with an object in front of it, the image it forms, and the
 * ray diagram, all in 3D. Several stations can stand side by side (each has its own stencil number).
 *
 * Frame of a station: the pole (mirror) or optical centre (lens) is its origin, the principal axis
 * is x, light travels towards +x. The object is at x = u (negative). For a mirror the viewer is on
 * the -x side; for a lens the viewer is on the +x side.
 */
import * as THREE from 'three';
import { makeMirror, makeLens, makeObject, makeBench, makeRider } from './props.js';
import { ImageClone } from './imaging.js';
import { RaySet, makeLine, makeDot, setRod } from './rays.js';
import { describeImage, mirrorSurfaceX } from './optics.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z || 0);

export class Station {
    constructor(lab, o) {
        this.lab = lab;
        this.o = o = Object.assign({ kind: 'mirror', shape: 'concave', f: 15, ap: 10, ref: 1, origin: [0, 0, 0], floorY: -12,
                                     object: 'toy', u: -30, bench: true, benchFrom: -75, benchTo: null, objectScale: 0.8, signed: false, stand: true }, o || {});
        this.kind = o.kind;
        this.root = new THREE.Group();
        this.root.position.set(o.origin[0], o.origin[1], o.origin[2]);
        if (o.yaw) this.root.rotation.y = o.yaw;
        lab.scene.add(this.root);

        this.element = o.kind === 'lens'
            ? makeLens({ shape: o.shape, f: o.f, ap: o.ap, ref: o.ref, floorY: o.floorY, stand: o.stand })
            : makeMirror({ shape: o.shape, f: o.f, ap: o.ap, ref: o.ref, floorY: o.floorY, stand: o.stand, drawF: o.drawF });
        this.root.add(this.element.group);

        if (o.bench) {
            const x1 = o.benchTo === null ? (o.kind === 'lens' ? 75 : (o.signed ? 45 : 0)) : o.benchTo;
            this.bench = makeBench({ x0: o.benchFrom, x1, floorY: o.floorY, signed: o.signed });
            this.root.add(this.bench.group);
        }

        this.holder = new THREE.Group();          // carries the object along the axis
        this.root.add(this.holder);
        if (o.rider !== false) this.holder.add(makeRider(o.floorY));
        this.u = o.u;
        this.raysOn = false; this.ghostOn = false; this.marksOn = false;

        // ray diagram
        this.diagram = new THREE.Group();
        this.root.add(this.diagram);
        this.axis = makeLine(V(-90, 0, 0), V(60, 0, 0), 0x37474F, 0.07);
        this.diagram.add(this.axis);
        this.rays = new RaySet(this.diagram);
        this.marks = {};
        const mk = (key, text) => {
            const dot = makeDot(0x1B2140, 0.32);
            const lbl = lab.label(text, 'pt', dot, [0, -1.5, 0]);
            this.diagram.add(dot);
            this.marks[key] = { dot, lbl };
        };
        if (o.kind === 'lens') { mk('O', 'O'); mk('F1', 'F₁'); mk('F2', 'F₂'); mk('2F1', '2F₁'); mk('2F2', '2F₂'); }
        else { mk('P', 'P'); mk('F', 'F'); mk('C', 'C'); }
        this.objLabel = lab.label('Object', 'green', this.holder, [0, 8.2, 0]);
        this.imgAnchor = new THREE.Group(); this.root.add(this.imgAnchor);
        this.imgLabel = lab.label('Image', 'amber', this.imgAnchor, [0, 0, 0]);
        this.diagram.visible = false;

        this.setObject(o.object);
        this.set(o.shape, o.f);
        lab.onFrame((dt, t) => this.frame(dt, t));
    }

    get f() { return this.element.f; }
    get shape() { return this.element.shape; }

    setObject(kind) {
        if (this.object) this.holder.remove(this.object);
        this.objectKind = kind;
        this.object = makeObject(kind);
        this.object.scale.setScalar(this.o.objectScale);
        if (this.kind === 'lens' && this.o.faceViewer !== false) this.object.rotation.y = 0;   // faces +x: towards the lens and the viewer
        this.holder.add(this.object);
        this.tip = (this.object.userData.tip || 6) * this.o.objectScale;
        if (this.image) { this.image.dispose(); this.lab.imageScene.remove(this.image.group); }
        if (this.ghost) { this.ghost.dispose(); this.lab.scene.remove(this.ghost.group); }
        this.image = new ImageClone({ source: this.object, kind: this.kind, ref: this.o.ref });
        this.ghost = new ImageClone({ source: this.object, kind: this.kind, ghost: true, opacity: 0.4 });
        this.lab.imageScene.add(this.image.group);
        this.lab.scene.add(this.ghost.group);
        this.objLabel.position.y = this.tip + 2.2;
        this.dirty = true;
    }

    set(shape, fAbs) {
        this.element.set(shape, fAbs || this.element.fAbs);
        this.dirty = true;
        return this;
    }
    setU(u) { this.u = u; this.dirty = true; return this; }
    showRays(on) { this.raysOn = on; this.dirty = true; if (on) this.rays.play(); }
    showGhost(on) { this.ghostOn = on; this.dirty = true; }
    showMarks(on) { this.marksOn = on; this.dirty = true; }
    replay() { if (this.raysOn) this.rays.play(); }
    /** Hide or show the whole station, with its image and its ghost. */
    setVisible(v) { this.hidden = !v; this.root.visible = v; this.dirty = true; if (!v) { this.image.group.visible = false; this.ghost.group.visible = false; } }

    /** { v, m, real, erect, size, text, clear } for the tip of the object */
    get info() {
        const d = describeImage(this.kind, this.u, this.f);
        d.clear = !d.atInfinity && !this.image.straddles && Math.abs(d.m) < 14;
        return d;
    }

    frame(dt, t) {
        if (this.object.userData.animate) { this.object.userData.animate(t); this.dirty = true; }
        this.rays.step(dt);
        if (this.dirty) this.update();
    }

    update() {
        this.dirty = false;
        const f = this.f, u = this.u, kind = this.kind;
        this.holder.position.set(u, 0, this.objZ || 0);
        this.root.updateWorldMatrix(true, true);
        this.image.update(this.root, f);
        this.ghost.update(this.root, f, true);
        const info = this.info;
        this.image.group.visible = info.clear && !this.hidden;
        this.ghost.group.visible = info.clear && this.ghostOn && !this.hidden;
        this.diagram.visible = this.raysOn || this.marksOn;
        this.rays.group.visible = this.raysOn;

        // marks on the axis
        const M = this.marks, flat = !isFinite(f);
        const put = (k, x, show) => { M[k].dot.visible = show; M[k].dot.position.set(x, 0, 0); M[k].lbl.userData.show = show; };
        if (kind === 'lens') {
            put('O', 0, true);
            put('F1', -Math.abs(f), !flat); put('F2', Math.abs(f), !flat);
            put('2F1', -2 * Math.abs(f), !flat); put('2F2', 2 * Math.abs(f), !flat);
        } else {
            put('P', 0, true); put('F', f, !flat); put('C', 2 * f, !flat);
        }
        // image label
        const h2 = info.clear ? info.m * this.tip : 0;
        this.imgAnchor.position.set(info.clear ? info.v : 0, h2 + (h2 >= 0 ? 2.2 : -2.2), 0);
        this.imgLabel.userData.show = info.clear && (this.ghostOn || this.raysOn);
        this.imgLabel.setText(info.clear ? (info.real ? 'Real image' : 'Virtual image') : '');
        this.objLabel.userData.show = this.raysOn || this.ghostOn || this.o.alwaysLabel === true;

        if (this.raysOn) this.buildRays(info);
    }

    buildRays(info) {
        const f = this.f, u = this.u, h = this.tip, ap = this.element.ap * 0.96, kind = this.kind;
        const z0 = this.objZ || 0;
        const T = V(u, h, z0), flat = !isFinite(f);
        const I = info.atInfinity ? null : V(info.v, info.m * h, info.m * z0);
        const LMAX = 95, EXT = 26, colors = [0xE53935, 0x1E6FD9, 0x1E9E57];
        const drawF = this.o.drawF ? Math.sign(f) * this.o.drawF : f;
        const surf = y => kind === 'lens' ? 0 : mirrorSurfaceX(drawF, y);
        // heights at which the three rays meet the mirror / lens
        let ys;
        if (flat) ys = kind === 'lens' ? [h, 0] : [h * 0.15, -h * 0.55];
        else {
            ys = [h, 0];
            const y3 = info.atInfinity ? null : info.m * h;                 // the ray through F leaves parallel, at the height of the image
            if (y3 !== null && Math.abs(y3) <= ap && Math.abs(y3 - h) > 0.4 && Math.abs(y3) > 0.4) ys.push(y3);
            else if (kind === 'mirror') {
                const yc = 2 * f * h / (2 * f - u);                          // the ray aimed at C comes back along itself
                if (Math.abs(yc) <= ap && Math.abs(yc - h) > 0.4 && Math.abs(u - 2 * f) > 0.5) ys.push(yc);
            }
        }
        const front = kind === 'mirror' ? -1 : 1;                           // side where the light goes after the mirror / lens
        ys.forEach((y, i) => {
            // off-axis objects: the "parallel" ray keeps the z of the object, the others scale with their height
            const qz = z0 === 0 ? 0 : (i === 0 ? z0 : (i === 1 ? 0 : (info.atInfinity ? 0 : info.m * z0)));
            if (Math.hypot(y, qz) > ap) { this.rays.path(i, { color: colors[i], radius: 0.2 }).set([]); return; }
            const Q = V(surf(Math.hypot(y, qz)), y, qz);
            const segs = [{ a: T.clone(), b: Q.clone() }];
            let dir, real;
            if (I) {
                real = kind === 'mirror' ? info.v < 0 : info.v > 0;
                dir = real ? I.clone().sub(Q) : Q.clone().sub(I);
                if (dir.lengthSq() < 1e-8) dir.set(front, 0, 0);
                dir.normalize();
            } else {
                real = true;
                dir = kind === 'mirror' ? V(u, -h, -z0).normalize() : V(-u, -h, -z0).normalize();   // parallel beam (object at F)
            }
            if (real && I) {
                const d = Q.distanceTo(I);
                if (d <= LMAX) {
                    segs.push({ a: Q.clone(), b: I.clone() });
                    segs.push({ a: I.clone(), b: I.clone().addScaledVector(dir, 14), arrow: false });
                } else segs.push({ a: Q.clone(), b: Q.clone().addScaledVector(dir, LMAX) });
            } else {
                segs.push({ a: Q.clone(), b: Q.clone().addScaledVector(dir, I ? EXT + 8 : LMAX * 0.6) });
                if (I) {
                    const d = Q.distanceTo(I);
                    const back = d <= LMAX ? I.clone() : Q.clone().addScaledVector(dir, -LMAX);
                    segs.push({ a: Q.clone(), b: back, dashed: true });
                }
            }
            this.rays.path(i, { color: colors[i], radius: 0.2 }).set(segs);
        });
        this.rays.trim(ys.length);
        this.rays.apply();
    }
}

/**
 * A camera position that frames the object, the mirror / lens and the image from the side.
 * Returns { pos:[x,y,z], target:[x,y,z] } in world coordinates (for a station that is not turned).
 */
export function sideFrame(st, lab) {
    const i = st.info;
    let x0 = st.u - 8, x1 = 12;
    if (i.clear) { const v = Math.max(-110, Math.min(70, i.v)); x0 = Math.min(x0, v - 10); x1 = Math.max(x1, v + 10); }
    if (st.kind === 'lens') x1 = Math.max(x1, Math.abs(st.f) * 2 + 8);
    if (isFinite(st.f)) x0 = Math.min(x0, -2 * Math.abs(st.f) - 8);
    const cx = (x0 + x1) / 2, half = (x1 - x0) / 2;
    const vf = lab.camera.fov * Math.PI / 360;
    const hf = Math.atan(Math.tan(vf) * lab.camera.aspect);
    const dist = Math.max(half / Math.tan(hf) * 1.12, (st.element.ap + 6) / Math.tan(vf) * 1.15);
    const o = st.root.position;
    return { pos: [o.x + cx, o.y + 1.5, o.z + dist], target: [o.x + cx, o.y - 1.5, o.z] };
}

/** Short words for a readout. */
export function sizeWord(info) {
    if (!info.clear) return 'not clear';
    return info.size;
}
