/*
 * imaging.js — how the experiments show images.
 *
 *   ImageClone   a copy of an object in which every corner point has been moved to where the
 *                mirror or lens forms its image (thin mirror / thin lens model). Drawn through the
 *                stencil it is "what you see in the mirror"; drawn faintly in the room it marks
 *                where the image is.
 *   ScreenImage  the picture a real image makes on a screen: sharp at the right distance,
 *                blurred and dim elsewhere.
 */
import * as THREE from 'three';
import { imageMat } from './lab.js';

const _v = new THREE.Vector3(), _n = new THREE.Vector3();
const _m4 = new THREE.Matrix4(), _inv = new THREE.Matrix4(), _n3 = new THREE.Matrix3(), _r3 = new THREE.Matrix3();

export class ImageClone {
    /**
     * o: { source: Object3D, kind: 'mirror' | 'lens', ref: stencil number (omit for a ghost),
     *      ghost: true for a see-through copy, opacity, tint }
     */
    constructor(o) {
        this.o = Object.assign({ kind: 'mirror', opacity: 0.38 }, o);
        this.group = new THREE.Group();
        this.items = [];
        this.straddles = false;
        this.maxScale = 0;
        if (o.source) this.setSource(o.source);
    }

    dispose() {
        for (const it of this.items) {
            it.mesh.geometry.dispose();
            (Array.isArray(it.mesh.material) ? it.mesh.material : [it.mesh.material]).forEach(m => m.dispose());
        }
        this.group.clear();
        this.items = [];
    }

    setSource(source) {
        this.dispose();
        this.source = source;
        const mirror = this.o.kind === 'mirror';
        source.traverse(src => {
            if (!src.isMesh || src.userData.noImage) return;
            const sg = src.geometry;
            const n = sg.attributes.position.count;
            const g = new THREE.BufferGeometry();
            g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
            g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
            if (sg.attributes.uv) g.setAttribute('uv', sg.attributes.uv);
            let idx = sg.index ? Array.from(sg.index.array) : Array.from({ length: n }, (_, i) => i);
            if (mirror) for (let i = 0; i < idx.length; i += 3) { const t = idx[i + 1]; idx[i + 1] = idx[i + 2]; idx[i + 2] = t; }  // a mirror turns things inside out
            g.setIndex(idx);
            sg.groups.forEach(gr => g.addGroup(gr.start, gr.count, gr.materialIndex));
            const conv = m => {
                const c = m.clone();
                c.userData = {};
                if (this.o.ghost) {
                    c.transparent = true; c.opacity = this.o.opacity; c.depthWrite = false; c.stencilWrite = false;
                    c.userData.stencilRole = 'none';
                    if (c.color && this.o.tint !== undefined) c.color.lerp(new THREE.Color(this.o.tint), 0.35);
                } else {
                    imageMat(c, this.o.ref);
                }
                return c;
            };
            const mat = Array.isArray(src.material) ? src.material.map(conv) : conv(src.material);
            const mesh = new THREE.Mesh(g, mat);
            mesh.frustumCulled = false;
            mesh.matrixAutoUpdate = false;
            if (this.o.ghost) mesh.renderOrder = 3;
            this.group.add(mesh);
            this.items.push({ src, mesh });
        });
    }

    /**
     * Recompute the image. element: Object3D of the mirror / lens (pole at its origin, axis = its local x).
     * f: focal length with its sign (Infinity for a plane mirror or a flat plate).
     */
    update(element, f, uniform) {
        if (!this.source) return;
        const mirror = this.o.kind === 'mirror';
        const flat = !isFinite(f);
        element.updateWorldMatrix(true, false);
        this.source.updateWorldMatrix(true, true);
        _inv.copy(element.matrixWorld).invert();
        _r3.setFromMatrix4(element.matrixWorld);
        let pos = 0, neg = 0, maxScale = 0;
        // "uniform": one magnification for the whole object (the tidy picture of a textbook);
        // otherwise every point gets its own (what the eye really sees in the mirror).
        let x0 = 0, m0 = 1, v0 = 0;
        if (uniform && !flat) {
            x0 = _v.setFromMatrixPosition(this.source.matrixWorld).applyMatrix4(_inv).x;
            let w0 = mirror ? f - x0 : f + x0;
            if (Math.abs(w0) < 1e-4) w0 = 1e-4;
            m0 = f / w0; v0 = mirror ? -m0 * x0 : m0 * x0;
        }
        for (const it of this.items) {
            const sp = it.src.geometry.attributes.position, sn = it.src.geometry.attributes.normal;
            const dp = it.mesh.geometry.attributes.position, dn = it.mesh.geometry.attributes.normal;
            _m4.multiplyMatrices(_inv, it.src.matrixWorld);       // object -> frame of the mirror
            _n3.getNormalMatrix(_m4);
            const n = sp.count;
            for (let i = 0; i < n; i++) {
                _v.fromBufferAttribute(sp, i).applyMatrix4(_m4);
                let m = 1;
                if (uniform && !flat) {
                    m = m0; const am0 = Math.abs(m0); if (am0 > maxScale) maxScale = am0;
                    const dx = (_v.x - x0) * am0;
                    _v.set(v0 + (mirror ? -dx : dx), m * _v.y, m * _v.z).applyMatrix4(element.matrixWorld);
                    dp.setXYZ(i, _v.x, _v.y, _v.z);
                    if (sn) {
                        _n.fromBufferAttribute(sn, i).applyMatrix3(_n3);
                        const sg = m < 0 ? -1 : 1;
                        _n.set(mirror ? -_n.x : _n.x, sg * _n.y, sg * _n.z).normalize().applyMatrix3(_r3).normalize();
                        dn.setXYZ(i, _n.x, _n.y, _n.z);
                    }
                    continue;
                }
                if (!flat) {
                    let w = mirror ? f - _v.x : f + _v.x;
                    if (w >= 0) pos++; else neg++;
                    if (Math.abs(w) < 1e-4) w = w < 0 ? -1e-4 : 1e-4;
                    m = f / w;
                }
                const am = Math.abs(m); if (am > maxScale) maxScale = am;
                const x = mirror ? -m * _v.x : m * _v.x;
                _v.set(x, m * _v.y, m * _v.z).applyMatrix4(element.matrixWorld);
                dp.setXYZ(i, _v.x, _v.y, _v.z);
                if (sn) {
                    _n.fromBufferAttribute(sn, i).applyMatrix3(_n3);
                    _n.set(mirror ? -_n.x : _n.x, m * _n.y, m * _n.z).normalize().applyMatrix3(_r3).normalize();
                    dn.setXYZ(i, _n.x, _n.y, _n.z);
                }
            }
            dp.needsUpdate = true; dn.needsUpdate = true;
            it.mesh.visible = it.src.visible;
        }
        this.straddles = pos > 0 && neg > 0;      // the object sits across the focal plane: no clear image
        this.maxScale = maxScale;
    }
}

/* ------------------------------------------------------------------ real image on a screen */
const TAPS = [[0, 0], [0.53, 0.0], [-0.53, 0.0], [0.0, 0.53], [0.0, -0.53], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7],
              [1.0, 0.0], [-1.0, 0.0], [0.0, 1.0], [0.0, -1.0], [0.36, 0.36], [-0.36, 0.36], [0.36, -0.36], [-0.36, -0.36]];

export class ScreenImage {
    /**
     * lab: the lab; source: the object (its base on the axis); size: side of the square that is captured (cm).
     * The object is photographed from its +x side (the side that faces the mirror / lens).
     */
    constructor(lab, o) {
        this.lab = lab;
        this.o = Object.assign({ size: 9, res: 512, layer: 5, centerY: 3 }, o);
        this.rt = new THREE.WebGLRenderTarget(this.o.res, this.o.res, { depthBuffer: true });
        const s = this.o.size / 2;
        this.cam = new THREE.OrthographicCamera(-s, s, s, -s, 0.1, 60);
        this.cam.layers.set(this.o.layer);
        for (const k in lab.lights) lab.lights[k].layers.enable(this.o.layer);
        const taps = TAPS.map(t => 'acc += tap(vUv + vec2(' + t[0].toFixed(2) + ', ' + t[1].toFixed(2) + ') * blur);').join('\n');
        this.mat = new THREE.ShaderMaterial({
            uniforms: { map: { value: this.rt.texture }, blur: { value: 0 }, gain: { value: 1 }, clip: { value: new THREE.Vector4(0, 0, 7, 9) } },
            transparent: true, depthWrite: false, side: THREE.DoubleSide,
            vertexShader: 'varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vW = w.xyz; gl_Position = projectionMatrix * viewMatrix * w; }',
            fragmentShader: [
                'uniform sampler2D map; uniform float blur; uniform float gain; uniform vec4 clip;',
                'varying vec2 vUv; varying vec3 vW;',
                'vec4 tap(vec2 uv){ if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) return vec4(0.0); vec4 c = texture2D(map, uv); return vec4(c.rgb * c.a, c.a); }',
                'void main(){',
                '  if (abs(vW.y - clip.x) > clip.z || abs(vW.z - clip.y) > clip.w) discard;',
                '  vec4 acc = vec4(0.0);',
                taps,
                '  acc /= ' + TAPS.length + '.0;',
                '  float a = clamp(acc.a * gain, 0.0, 1.0);',
                '  vec3 col = acc.a > 0.002 ? acc.rgb / acc.a : vec3(1.0);',
                '  gl_FragColor = vec4(col, a);',
                '  #include <colorspace_fragment>',
                '}'].join('\n')
        });
        this.mat.userData.stencilRole = 'none';
        const g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
        g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
        g.setIndex([0, 1, 2, 0, 2, 3]);
        this.mesh = new THREE.Mesh(g, this.mat);
        this.mesh.frustumCulled = false;
        this.mesh.renderOrder = 4;
        this.setSource(o.source);
    }

    setSource(source) {
        if (this.source) this.source.traverse(x => x.layers.disable(this.o.layer));
        this.source = source;
        if (source) source.traverse(x => x.layers.enable(this.o.layer));
    }

    /** Photograph the object (call when it changes or flickers). */
    capture() {
        const r = this.lab.renderer;
        if (!r || !this.source) return;
        this.source.updateWorldMatrix(true, true);
        const p = this.source.getWorldPosition(_v);
        this.cam.position.set(p.x + 30, p.y + this.o.centerY, p.z);
        this.cam.up.set(0, 1, 0);
        this.cam.lookAt(p.x, p.y + this.o.centerY, p.z);
        this.cam.updateMatrixWorld();
        const old = r.getRenderTarget();
        const col = r.getClearColor(new THREE.Color()), al = r.getClearAlpha();
        r.setRenderTarget(this.rt);
        r.setClearColor(0x000000, 0);
        r.clear(true, true, true);
        r.render(this.lab.scene, this.cam);
        r.setRenderTarget(old);
        r.setClearColor(col, al);
    }

    /**
     * Place the picture on the screen.
     *  xs: x of the screen surface; v: image distance (same frame, pole/centre at x = 0); m: magnification at the image;
     *  ap: radius of the mirror / lens; board: { cy, cz, h, w } of the screen; eps: small offset towards the viewer.
     *  The object is assumed to stand on the axis at z = 0.
     */
    update(p) {
        const k = p.xs / p.v;                      // 1 when the screen is exactly at the image
        const ms = p.m * k;                        // size of the patch on the screen
        const S = this.o.size, cy = this.o.centerY;
        const oz = p.oz || 0;
        const y0 = cy - S / 2, y1 = cy + S / 2, z0 = oz + S / 2, z1 = oz - S / 2;      // u = 0 is z = +S/2 (camera "right" is -z)
        const pos = this.mesh.geometry.attributes.position;
        const x = p.xs + (p.eps || 0);
        pos.setXYZ(0, x, ms * y0, ms * z0);
        pos.setXYZ(1, x, ms * y0, ms * z1);
        pos.setXYZ(2, x, ms * y1, ms * z1);
        pos.setXYZ(3, x, ms * y1, ms * z0);
        pos.needsUpdate = true;
        const blurWorld = p.ap * Math.abs(1 - k);                     // radius of the blur circle on the screen
        const blurUv = blurWorld / Math.max(0.01, S * Math.abs(ms));
        this.blurWorld = blurWorld;
        this.mat.uniforms.blur.value = Math.min(0.5, blurUv);
        this.mat.uniforms.gain.value = Math.min(1, 1 / (1 + blurUv * blurUv * 90)) * (p.gain === undefined ? 1 : p.gain);
        this.mat.uniforms.clip.value.set(p.board.cy, p.board.cz, p.board.h / 2, p.board.w / 2);
        this.sharpness = 1 / (1 + blurWorld * 4);
    }
}
