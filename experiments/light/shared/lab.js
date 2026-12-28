/*
 * lab.js — the frame every 3D light experiment is built on (ES module).
 *
 *   const lab = createLab({ title, icon, tagline, accent, camera:{ pos, target } });
 *
 * It builds the page (top bar, 3D stage, side panel, cards below), the Three.js scene and
 * renderer, orbit controls, 3D labels, camera views, dragging, and small UI helpers.
 *
 * Mirrors and lenses: the renderer draws in two passes. Pass 1 draws the room; the face of
 * each mirror / lens writes its own number into the stencil buffer. Pass 2 clears the depth
 * and draws `lab.imageScene` (the images) only where the stencil holds that number, so an
 * image is seen only "inside" its mirror, and things in front of the mirror still hide it.
 */
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { CSS2DRenderer, CSS2DObject } from 'three/addons/renderers/CSS2DRenderer.js';

export { THREE };

const $ = (tag, cls, parent, text) => {
    const e = document.createElement(tag);
    if (cls) e.className = cls;
    if (text !== undefined && text !== null) e.textContent = text;
    if (parent) parent.appendChild(e);
    return e;
};
export { $ as el };

let uid = 0;

/** Make an opaque material reset the stencil where it is drawn (so it hides mirror images behind it). */
export function worldMat(m) {
    if (!m || m.userData.stencilRole) return m;
    if (m.transparent) { m.userData.stencilRole = 'none'; return m; }
    m.stencilWrite = true; m.stencilRef = 0; m.stencilFunc = THREE.AlwaysStencilFunc;
    m.stencilFail = THREE.KeepStencilOp; m.stencilZFail = THREE.KeepStencilOp; m.stencilZPass = THREE.ReplaceStencilOp;
    m.userData.stencilRole = 'world';
    return m;
}
/** The face of a mirror or lens: writes `ref` into the stencil where it is visible. */
export function faceMat(m, ref) {
    m.stencilWrite = true; m.stencilRef = ref; m.stencilFunc = THREE.AlwaysStencilFunc;
    m.stencilFail = THREE.KeepStencilOp; m.stencilZFail = THREE.KeepStencilOp; m.stencilZPass = THREE.ReplaceStencilOp;
    m.userData.stencilRole = 'face';
    return m;
}
/** A material of an image: drawn only where the stencil equals `ref`. */
export function imageMat(m, ref) {
    m.stencilWrite = true; m.stencilRef = ref; m.stencilFunc = THREE.EqualStencilFunc;
    m.stencilFail = THREE.KeepStencilOp; m.stencilZFail = THREE.KeepStencilOp; m.stencilZPass = THREE.KeepStencilOp;
    m.userData.stencilRole = 'image';
    return m;
}

export function createLab(cfg) {
    const lab = { cfg, frameFns: [], views: {}, time: 0, three: THREE };
    document.title = cfg.title + ' - Science Lab';
    if (cfg.accent) {
        document.documentElement.style.setProperty('--accent', cfg.accent);
        if (cfg.accentInk) document.documentElement.style.setProperty('--accent-ink', cfg.accentInk);
        if (cfg.accentSoft) document.documentElement.style.setProperty('--accent-soft', cfg.accentSoft);
    }

    /* ------------------------------------------------------------ page skeleton */
    const app = document.getElementById('app') || document.body;
    app.textContent = '';
    const top = $('header', 'top', app);
    const back = $('a', 'back', top, '← ' + (cfg.backLabel || 'Light experiments'));
    back.href = cfg.back || '../index.html';
    const h1 = $('h1', null, top);
    if (cfg.icon) { const i = $('span', 'ico', h1, cfg.icon); i.setAttribute('aria-hidden', 'true'); }
    h1.appendChild(document.createTextNode(cfg.title));
    if (cfg.enrichment) { h1.appendChild(document.createTextNode(' ')); $('span', 'badge', h1, 'Enrichment'); }
    const actions = $('div', 'top-actions', top);
    if (cfg.tagline) { const t = $('p', 'tagline', app); t.innerHTML = cfg.tagline; }
    const main = $('main', 'lab', app);
    const stage = $('section', 'stage', main);
    stage.setAttribute('aria-label', '3D view of the experiment. Drag to look around, pinch or scroll to zoom.');
    const hudEl = $('div', 'hud', stage);
    const hintEl = $('div', 'hint', stage, cfg.hint || '');
    const viewsEl = $('div', 'views', stage);
    const toastEl = $('div', 'toast', stage);
    toastEl.setAttribute('role', 'status');
    const side = $('aside', 'side', main);
    const below = $('section', 'below', app);
    $('footer', 'foot', app, 'Made by Megha Ananthi B · A simplified model for learning.');
    Object.assign(lab, { app, stage, side, belowEl: below, actions, hintEl });

    /* ------------------------------------------------------------ renderer and scene */
    const scene = new THREE.Scene();
    const imageScene = new THREE.Scene();
    const bg = new THREE.Color(cfg.background || 0xE9EFF9);
    let renderer = null;
    try {
        renderer = new THREE.WebGLRenderer({ antialias: true, stencil: true, alpha: false, powerPreference: 'high-performance' });
    } catch (e) { renderer = null; }
    lab.ok = !!renderer;
    const camera = new THREE.PerspectiveCamera(cfg.fov || 40, 16 / 9, 1, 2000);
    const cpos = (cfg.camera && cfg.camera.pos) || [-70, 30, 60];
    const ctar = (cfg.camera && cfg.camera.target) || [0, 0, 0];
    camera.position.set(cpos[0], cpos[1], cpos[2]);
    Object.assign(lab, { scene, imageScene, camera, renderer });

    let controls = null, labelRenderer = null;
    if (renderer) {
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
        renderer.setClearColor(bg, 1);
        renderer.autoClear = false;
        renderer.shadowMap.enabled = cfg.shadows !== false;
        renderer.shadowMap.type = THREE.PCFSoftShadowMap;
        renderer.domElement.setAttribute('tabindex', '0');
        renderer.domElement.setAttribute('aria-label', cfg.title + ', 3D view');
        stage.insertBefore(renderer.domElement, stage.firstChild);
        labelRenderer = new CSS2DRenderer();
        labelRenderer.domElement.className = 'label-layer';
        stage.insertBefore(labelRenderer.domElement, hudEl);
        controls = new OrbitControls(camera, renderer.domElement);
        controls.enableDamping = true; controls.dampingFactor = 0.1;
        controls.target.set(ctar[0], ctar[1], ctar[2]);
        controls.minDistance = cfg.minDistance || 12; controls.maxDistance = cfg.maxDistance || 320;
        controls.maxPolarAngle = cfg.maxPolar || Math.PI * 0.497;
        controls.addEventListener('start', () => { tween = null; setViewPressed(null); });
        controls.update();
    } else {
        $('div', 'nogl', stage, 'This experiment needs 3D graphics (WebGL), which this browser or device has switched off. Please open the page in an up-to-date Chrome, Edge, Firefox or Safari.');
    }
    lab.controls = controls;

    /* lights: the same set in both scenes so that images are lit like the objects */
    function addLights(s, withShadow) {
        const hemi = new THREE.HemisphereLight(0xffffff, 0xcfd6e6, cfg.hemi === undefined ? 1.5 : cfg.hemi);
        const key = new THREE.DirectionalLight(0xffffff, cfg.key === undefined ? 2.1 : cfg.key);
        const kp = cfg.keyPos || [-40, 90, 60];
        key.position.set(kp[0], kp[1], kp[2]);
        if (withShadow) {
            key.castShadow = true;
            const r = cfg.shadowRange || 90;
            key.shadow.camera.left = -r; key.shadow.camera.right = r; key.shadow.camera.top = r; key.shadow.camera.bottom = -r;
            key.shadow.camera.near = 1; key.shadow.camera.far = 400;
            key.shadow.mapSize.set(2048, 2048); key.shadow.bias = -0.0006; key.shadow.normalBias = 0.05;
        }
        const fill = new THREE.DirectionalLight(0xdfe8ff, cfg.fill === undefined ? 0.7 : cfg.fill);
        fill.position.set(50, 40, -60);
        s.add(hemi, key, fill);
        return { hemi, key, fill };
    }
    lab.lights = addLights(scene, true);
    lab.imageLights = addLights(imageScene, false);

    /* ------------------------------------------------------------ sizing */
    function resize() {
        if (!renderer) return;
        const w = Math.max(stage.clientWidth || 960, 50), h = Math.max(stage.clientHeight || 540, 50);
        renderer.setSize(w, h, false);
        labelRenderer.setSize(w, h);
        camera.aspect = w / h;
        // keep the horizontal field of view sensible on tall (phone) screens
        camera.fov = (cfg.fov || 40) * (camera.aspect < 1 ? Math.min(1.7, 1 / camera.aspect) : 1);
        camera.updateProjectionMatrix();
        lab.needsRender = true;
    }
    lab.resize = resize;
    if (typeof ResizeObserver !== 'undefined') new ResizeObserver(resize).observe(stage);
    window.addEventListener('resize', resize);
    document.addEventListener('fullscreenchange', () => setTimeout(resize, 60));

    /* ------------------------------------------------------------ labels */
    lab.label = function (text, cls, parent, pos) {
        const d = document.createElement('div');
        d.className = 'lbl' + (cls ? ' ' + cls : '');
        d.textContent = text;
        const o = new CSS2DObject(d);
        o.userData.show = true;
        if (pos) o.position.set(pos[0], pos[1], pos[2]);
        if (parent) parent.add(o);
        o.setText = (t) => { if (d.textContent !== t) d.textContent = t; };
        return o;
    };
    function labelVisibility() {
        scene.traverse(o => {
            if (!o.isCSS2DObject) return;
            let vis = o.userData.show !== false;
            for (let p = o.parent; vis && p; p = p.parent) if (!p.visible) vis = false;
            o.visible = vis;
        });
    }

    /* ------------------------------------------------------------ camera views */
    let tween = null;
    function setViewPressed(name) {
        lab.currentView = name;
        for (const k in lab.views) lab.views[k].btn.setAttribute('aria-pressed', k === name ? 'true' : 'false');
    }
    lab.addView = function (name, label, pos, target, opts) {
        const btn = $('button', null, viewsEl, label);
        btn.type = 'button'; btn.setAttribute('aria-pressed', 'false');
        const v = { name, btn, pos: pos, target: target, opts: opts || {} };
        lab.views[name] = v;
        btn.addEventListener('click', () => lab.goView(name));
        return v;
    };
    lab.goView = function (name, instant) {
        const v = lab.views[name];
        if (!v || !controls) return;
        const pos = typeof v.pos === 'function' ? v.pos() : v.pos;
        const tar = typeof v.target === 'function' ? v.target() : v.target;
        const to = { p: new THREE.Vector3(pos[0], pos[1], pos[2]), t: new THREE.Vector3(tar[0], tar[1], tar[2]) };
        if (instant) {
            camera.position.copy(to.p); controls.target.copy(to.t); controls.update(); tween = null;
        } else {
            tween = { from: { p: camera.position.clone(), t: controls.target.clone() }, to, k: 0 };
        }
        setViewPressed(name);
        if (v.opts.onEnter) v.opts.onEnter();
        lab.needsRender = true;
    };

    /* ------------------------------------------------------------ dragging things in the scene */
    const drags = [];
    const ray = new THREE.Raycaster(), ndc = new THREE.Vector2(), hitPt = new THREE.Vector3();
    let active = null;
    function setNdc(e) {
        const r = renderer.domElement.getBoundingClientRect();
        ndc.set(((e.clientX - r.left) / (r.width || 1)) * 2 - 1, -((e.clientY - r.top) / (r.height || 1)) * 2 + 1);
        ray.setFromCamera(ndc, camera);
    }
    function pick(e) {
        setNdc(e);
        let best = null;
        for (const d of drags) {
            if (d.enabled === false || !d.root.visible) continue;
            const hits = ray.intersectObject(d.root, true);
            if (hits.length && (!best || hits[0].distance < best.dist)) best = { d, dist: hits[0].distance, point: hits[0].point.clone() };
        }
        return best;
    }
    /** Make `root` draggable. cfg.plane() returns a THREE.Plane; cfg.onDrag(pointOnPlane, startPointOnPlane). */
    lab.draggable = function (root, dcfg) {
        const d = Object.assign({ root }, dcfg);
        drags.push(d);
        return d;
    };
    if (renderer) {
        // Listen on the stage in the capture phase, so that a drag of an object never also turns the camera.
        const dom = renderer.domElement;
        stage.addEventListener('pointerdown', e => {
            if (e.target !== dom || (e.button !== undefined && e.button > 0)) return;
            const p = pick(e);
            if (!p) return;
            const plane = typeof p.d.plane === 'function' ? p.d.plane(p.point) : p.d.plane;
            if (!ray.ray.intersectPlane(plane, hitPt)) return;
            active = { d: p.d, plane, start: hitPt.clone(), id: e.pointerId };
            tween = null;
            controls.enabled = false;
            try { dom.setPointerCapture(e.pointerId); } catch (err) { /* older browsers */ }
            if (p.d.onStart) p.d.onStart(active.start);
            dom.style.cursor = 'grabbing';
            e.stopPropagation(); e.preventDefault();
        }, true);
        stage.addEventListener('pointermove', e => {
            if (active) {
                if (active.id !== undefined && e.pointerId !== active.id) return;
                setNdc(e);
                if (ray.ray.intersectPlane(active.plane, hitPt)) active.d.onDrag(hitPt.clone(), active.start);
                e.stopPropagation();
                return;
            }
            if (e.target === dom && e.pointerType === 'mouse' && drags.length && !e.buttons) dom.style.cursor = pick(e) ? 'grab' : '';
        }, true);
        const end = e => {
            if (!active) return;
            if (active.d.onEnd) active.d.onEnd();
            active = null; controls.enabled = true; dom.style.cursor = '';
            try { dom.releasePointerCapture(e.pointerId); } catch (err) { /* ignore */ }
            e.stopPropagation();
        };
        stage.addEventListener('pointerup', end, true);
        stage.addEventListener('pointercancel', end, true);
    }

    /* ------------------------------------------------------------ HUD, toast */
    const hudRows = {};
    lab.hud = {
        row(key, label, opts) {
            const r = $('div', 'row' + (opts && opts.wide ? ' wide' : '') + (opts && opts.secret ? ' secret' : ''), hudEl);
            $('span', null, r, label);
            const v = $('span', null, r, '—');
            hudRows[key] = v;
            return v;
        },
        set(key, text, cls) {
            const v = hudRows[key]; if (!v) return;
            if (v.textContent !== text) v.textContent = text;
            v.className = cls || '';
        },
        get(key) { return hudRows[key] ? hudRows[key].textContent : undefined; }
    };
    let toastTimer = null;
    lab.toast = function (msg, ms) {
        toastEl.textContent = msg; toastEl.classList.add('show');
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toastEl.classList.remove('show'), ms || 2600);
    };
    lab.setHint = t => { hintEl.textContent = t || ''; };

    /* ------------------------------------------------------------ top chips */
    lab.chip = function (label, pressed, onChange) {
        const b = $('button', 'chip', actions, label);
        b.type = 'button'; b.setAttribute('aria-pressed', pressed ? 'true' : 'false');
        b.addEventListener('click', () => {
            const now = b.getAttribute('aria-pressed') !== 'true';
            b.setAttribute('aria-pressed', now ? 'true' : 'false');
            onChange(now);
            lab.needsRender = true;
        });
        b.set = v => { b.setAttribute('aria-pressed', v ? 'true' : 'false'); };
        return b;
    };
    lab.chip('Labels', true, on => document.body.classList.toggle('labels-off', !on));
    if (document.documentElement.requestFullscreen) {
        const fs = $('button', 'chip', actions, '⛶ Full screen');
        fs.type = 'button';
        fs.addEventListener('click', () => {
            if (document.fullscreenElement) document.exitFullscreen();
            else main.requestFullscreen().catch(() => {});
        });
    }

    /* ------------------------------------------------------------ side-panel controls */
    const ui = lab.ui = {};
    ui.card = function (title, parent) {
        const c = $('div', 'card', parent || side);
        if (title) $('h3', null, c, title);
        return c;
    };
    ui.slider = function (card, o) {
        const id = 'c' + (++uid);
        const w = $('div', 'ctl', card);
        const l = $('label', null, w); l.htmlFor = id;
        $('span', null, l, o.label);
        const out = $('output', null, l);
        const inp = $('input', null, w);
        inp.type = 'range'; inp.id = id; inp.min = o.min; inp.max = o.max; inp.step = o.step || 1; inp.value = o.value;
        const f = o.format || (v => v + (o.unit ? ' ' + o.unit : ''));
        const api = {
            el: w, input: inp,
            get value() { return parseFloat(inp.value); },
            set(v, silent) {
                v = Math.min(parseFloat(inp.max), Math.max(parseFloat(inp.min), v));
                inp.value = v; out.textContent = f(parseFloat(inp.value));
                if (!silent && o.onInput) o.onInput(parseFloat(inp.value));
                lab.needsRender = true;
            },
            setRange(min, max) { inp.min = min; inp.max = max; out.textContent = f(parseFloat(inp.value)); },
            show(v) { w.style.display = v ? '' : 'none'; }
        };
        inp.addEventListener('input', () => { out.textContent = f(parseFloat(inp.value)); if (o.onInput) o.onInput(parseFloat(inp.value)); lab.needsRender = true; });
        out.textContent = f(parseFloat(inp.value));
        return api;
    };
    ui.seg = function (card, o) {
        const w = $('div', 'ctl', card);
        if (o.label) $('div', 'lab-name', w, o.label);
        const g = $('div', 'seg', w); g.setAttribute('role', 'group'); if (o.label) g.setAttribute('aria-label', o.label);
        let value = o.value;
        const btns = o.options.map(op => {
            const b = $('button', null, g, op.label); b.type = 'button'; b.dataset.value = op.value;
            b.setAttribute('aria-pressed', op.value === value ? 'true' : 'false');
            b.addEventListener('click', () => api.set(op.value));
            return b;
        });
        const api = {
            el: w,
            get value() { return value; },
            set(v, silent) {
                value = v;
                btns.forEach(b => b.setAttribute('aria-pressed', b.dataset.value === String(v) ? 'true' : 'false'));
                if (!silent && o.onChange) o.onChange(v);
                lab.needsRender = true;
            },
            show(v) { w.style.display = v ? '' : 'none'; }
        };
        return api;
    };
    ui.toggle = function (card, o) {
        const l = $('label', 'switch', card);
        $('span', null, l, o.label);
        const inp = $('input', null, l); inp.type = 'checkbox'; inp.checked = !!o.value;
        $('span', 'track', l);
        const api = {
            el: l, input: inp,
            get value() { return inp.checked; },
            set(v, silent) { inp.checked = !!v; if (!silent && o.onChange) o.onChange(inp.checked); lab.needsRender = true; },
            show(v) { l.style.display = v ? '' : 'none'; }
        };
        inp.addEventListener('change', () => { if (o.onChange) o.onChange(inp.checked); lab.needsRender = true; });
        return api;
    };
    ui.button = function (card, o) {
        const b = $('button', 'btn' + (o.primary ? ' primary' : '') + (o.wide === false ? '' : ' wide'), card, o.label);
        b.type = 'button';
        b.addEventListener('click', () => { o.onClick(); lab.needsRender = true; });
        return b;
    };
    ui.note = function (card, html) { const p = $('p', 'note', card); p.innerHTML = html; return p; };

    /* ------------------------------------------------------------ cards below the stage */
    lab.below = {
        card(title, html, cls) {
            const c = $('div', 'card' + (cls ? ' ' + cls : ''), below);
            $('h2', null, c, title);
            if (html) { const d = $('div', null, c); d.innerHTML = html; }
            return c;
        },
        steps(title, items) {
            const c = $('div', 'card', below);
            $('h2', null, c, title);
            const ol = $('ol', null, c);
            items.forEach(t => { const li = $('li', null, ol); li.innerHTML = t; });
            return c;
        },
        /** An observation table. Returns { add(cells), clear(), rows }. */
        table(title, columns, opts) {
            const c = $('div', 'card' + (opts && opts.span2 ? ' span2' : ''), below);
            $('h2', null, c, title);
            if (opts && opts.intro) { const p = $('p', 'note', c); p.innerHTML = opts.intro; p.style.margin = '0 0 0.5rem'; }
            const t = $('table', 'obs', c);
            const trh = $('tr', null, $('thead', null, t));
            columns.forEach(col => $('th', null, trh, col));
            const body = $('tbody', null, t);
            const api = {
                card: c, rows: [],
                empty() { body.textContent = ''; const tr = $('tr', 'empty-row', body); const td = $('td', null, tr, (opts && opts.emptyText) || 'Nothing recorded yet.'); td.colSpan = columns.length; },
                add(cells) {
                    if (!api.rows.length) body.textContent = '';
                    api.rows.push(cells);
                    const tr = $('tr', null, body);
                    cells.forEach(v => $('td', null, tr, String(v)));
                    if (opts && opts.max && api.rows.length > opts.max) { api.rows.shift(); body.removeChild(body.firstChild); }
                },
                clear() { api.rows = []; api.empty(); }
            };
            api.empty();
            if (!(opts && opts.noClear)) {
                const b = $('button', 'btn', c, 'Clear the table'); b.type = 'button'; b.style.marginTop = '0.5rem';
                b.addEventListener('click', api.clear);
            }
            return api;
        },
        /** A quick question with one right answer. options: [{label, right, why}] */
        question(card, text, options) {
            const q = $('div', 'q', card);
            $('p', null, q, text);
            const opts = $('div', 'opts', q);
            const fb = $('div', 'fb', q); fb.setAttribute('aria-live', 'polite');
            options.forEach(o => {
                const b = $('button', null, opts, o.label); b.type = 'button';
                b.addEventListener('click', () => {
                    [...opts.children].forEach(x => x.classList.remove('right', 'wrong'));
                    b.classList.add(o.right ? 'right' : 'wrong');
                    fb.textContent = (o.right ? '✓ ' : '✗ ') + (o.why || (o.right ? 'Correct.' : 'Try again.'));
                });
            });
            return q;
        }
    };

    /* ------------------------------------------------------------ the frame loop */
    lab.onFrame = fn => { lab.frameFns.push(fn); return fn; };
    let prepared = 0;
    lab.prepare = function () {
        scene.traverse(o => {
            if (!o.isMesh && !o.isLine && !o.isPoints) return;
            const ms = Array.isArray(o.material) ? o.material : [o.material];
            for (const m of ms) worldMat(m);
        });
    };
    lab.render = function () {
        if (!renderer) return;
        if ((prepared++ % 30) === 0) lab.prepare();
        labelVisibility();
        renderer.clear(true, true, true);
        renderer.render(scene, camera);
        let any = false;
        for (const c of imageScene.children) if (!c.isLight && c.visible) { any = true; break; }
        if (any) { renderer.clearDepth(); renderer.render(imageScene, camera); }
        labelRenderer.render(scene, camera);
    };
    lab.step = function (dt) {
        lab.time += dt;
        if (tween) {
            tween.k = Math.min(1, tween.k + dt / 0.8);
            const e = tween.k < 0.5 ? 2 * tween.k * tween.k : 1 - Math.pow(-2 * tween.k + 2, 2) / 2;
            camera.position.lerpVectors(tween.from.p, tween.to.p, e);
            controls.target.lerpVectors(tween.from.t, tween.to.t, e);
            if (tween.k >= 1) tween = null;
        }
        if (controls) controls.update();
        for (const fn of lab.frameFns) fn(dt, lab.time);
    };
    let last = 0;
    function loop(ms) {
        const dt = Math.min(0.05, last ? (ms - last) / 1000 : 0.016);
        last = ms;
        lab.step(dt);
        lab.render();
        requestAnimationFrame(loop);
    }
    lab.start = function () {
        resize();
        const first = Object.keys(lab.views)[0];
        if (first && !lab.currentView) lab.goView(cfg.startView || first, true);
        lab.prepare();
        if (renderer && typeof requestAnimationFrame === 'function' && !cfg.noLoop && !window.__LIGHT_TEST__) requestAnimationFrame(loop);
        window.LIGHT3D = lab;
        return lab;
    };
    return lab;
}

/* ------------------------------------------------------------------ small helpers used by many pages */
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const deg = r => r * 180 / Math.PI;
export const rad = d => d * Math.PI / 180;
export function round(x, dp) { const p = Math.pow(10, dp === undefined ? 1 : dp); const r = Math.round(x * p) / p; return Object.is(r, -0) ? 0 : r; }
