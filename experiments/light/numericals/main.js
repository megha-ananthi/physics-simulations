/*
 * Mirror formula and numericals — find the focal length, the image distance or the object
 * distance, one step at a time, with the sign convention shown on a 3D bench.
 */
import { createLab, THREE, round, el } from '../shared/lab.js';
import { makeTable } from '../shared/props.js';
import { Station, sideFrame } from '../shared/station.js';
import { makeLine, setRod } from '../shared/rays.js';
import { solveMirror, interpretMirror, signed } from '../shared/optics.js';

const FLOOR = -12;
const lab = createLab({
    title: 'Mirror Formula and Numericals', icon: '🧮', enrichment: true,
    tagline: 'Three distances, one formula: <b>1/v + 1/u = 1/f</b>. Give any two and find the third. The bench shows what each <b>sign</b> means.',
    hint: 'Numbers to the left of the mirror are negative (red). Numbers to the right are positive (green).',
    fov: 32, camera: { pos: [-20, 4, 110], target: [-20, -1, 0] }
});
lab.scene.add(makeTable({ y: FLOOR }));
const st = new Station(lab, { kind: 'mirror', shape: 'concave', f: 15, ref: 1, floorY: FLOOR, u: -30, object: 'arrow', objectScale: 0.8, signed: true, benchFrom: -80, benchTo: 50, drawF: 15 });
st.showRays(true); st.showGhost(true); st.showMarks(true);
st.o.alwaysLabel = true;

/* dimension lines for u, v and f */
const V = (x, y, z) => new THREE.Vector3(x, y, z || 0);
function dim(y, text) {
    const g = new THREE.Group();
    const bar = makeLine(V(0, y, 0), V(1, y, 0), 0xC62828, 0.12), t0 = makeLine(V(0, y - 0.9, 0), V(0, y + 0.9, 0), 0xC62828, 0.12), t1 = makeLine(V(0, y - 0.9, 0), V(0, y + 0.9, 0), 0xC62828, 0.12);
    const neg = bar.material, pos = makeLine(V(0, 0, 0), V(1, 0, 0), 0x1E7F3C, 0.1).material;
    g.add(bar, t0, t1);
    const lbl = lab.label(text, 'red keep', g, [0, y + (y > 0 ? 1.4 : -1.4), 0]);
    st.root.add(g);
    return {
        set(x, name) {
            const ok = isFinite(x) && Math.abs(x) < 140;
            g.visible = ok; lbl.userData.show = ok;
            if (!ok) return;
            const m = x < 0 ? neg : pos;
            bar.material = t0.material = t1.material = m;
            setRod(bar, V(0, y, 0), V(x, y, 0), 0.12);
            t1.position.x = x;
            lbl.position.x = x / 2;
            lbl.setText(name + ' = ' + signed(x) + ' cm');
            lbl.element.className = 'lbl keep ' + (x < 0 ? 'red' : 'green');
        }
    };
}
const dimU = dim(-5.6, 'u'), dimV = dim(-8.2, 'v'), dimF = dim(9.6, 'f');
const flow = lab.label('Light travels this way  →  (this direction is +)', 'blue keep', st.root, [-45, 13.5, 0]);
lab.label('Measure every distance from P', 'keep', st.root, [0, -13.6, 0]);

/* ---------------------------------------------------------------- state and controls */
const state = { find: 'v', shape: 'concave', f: 15, u: 30, v: 30, vSide: 'front', shown: 99 };
const ui = lab.ui;
const c0 = ui.card('What do you want to find?');
const findSeg = ui.seg(c0, { value: 'v', options: [{ value: 'v', label: 'Image distance v' }, { value: 'u', label: 'Object distance u' }, { value: 'f', label: 'Focal length f' }],
    onChange: v => { state.find = v; state.shown = 99; sync(); } });

const c1 = ui.card('What is given');
const shapeSeg = ui.seg(c1, { label: 'Mirror', value: 'concave', options: [{ value: 'concave', label: 'Concave' }, { value: 'convex', label: 'Convex' }], onChange: v => { state.shape = v; sync(); } });
const fS = ui.slider(c1, { label: 'Focal length', min: 8, max: 40, step: 1, value: 15, unit: 'cm', onInput: v => { state.f = v; sync(); } });
const uS = ui.slider(c1, { label: 'Object: distance in front', min: 5, max: 75, step: 1, value: 30, unit: 'cm', onInput: v => { state.u = v; sync(); } });
const sideSeg = ui.seg(c1, { label: 'The image is', value: 'front', options: [{ value: 'front', label: 'In front (real)' }, { value: 'behind', label: 'Behind (virtual)' }], onChange: v => { state.vSide = v; sync(); } });
const vS = ui.slider(c1, { label: 'Image: distance from the mirror', min: 4, max: 75, step: 1, value: 30, unit: 'cm', onInput: v => { state.v = v; sync(); } });
const givenNote = ui.note(c1, '');

const c2 = ui.card('Working');
ui.button(c2, { label: '▶ Show the next step', primary: true, onClick: () => { state.shown = Math.min(state.shown, lines.length) + 1; sync(); } });
const row = el('div', 'btn-row', c2);
const bAll = el('button', 'btn', row, 'Show all steps'); bAll.type = 'button'; bAll.addEventListener('click', () => { state.shown = 99; sync(); });
const bHide = el('button', 'btn', row, 'Hide the steps'); bHide.type = 'button'; bHide.addEventListener('click', () => { state.shown = 0; sync(); });

lab.hud.row('f', 'f (focal length)');
lab.hud.row('u', 'u (object)');
lab.hud.row('v', 'v (image)');
lab.hud.row('m', 'm (magnification)');
lab.hud.row('img', 'Image', { wide: true });

/* ---------------------------------------------------------------- the working card (below the stage) */
const wcard = lab.below.card('Step-by-step working', '', 'span2');
const formula = el('div', 'formula', wcard, '1/v + 1/u = 1/f        m = −v/u = h′/h');
const givenEl = el('p', 'note', wcard);
const work = el('ol', 'working', wcard);
const verdict = el('div', null, wcard);
let result = null, lines = [];

function solve() {
    const fSigned = state.shape === 'concave' ? -state.f : state.f;
    const uSigned = -state.u;
    const vSigned = state.vSide === 'front' ? -state.v : state.v;
    const pre = [];
    let known;
    if (state.find === 'v') {
        known = { f: fSigned, u: uSigned };
        pre.push((state.shape === 'concave' ? 'Concave mirror: its focus is in front of the mirror, so f is negative.' : 'Convex mirror: its focus is behind the mirror, so f is positive.') + '  f = ' + signed(fSigned) + ' cm');
        pre.push('The object is in front of the mirror (against the direction of the light), so u is negative.  u = ' + signed(uSigned) + ' cm');
    } else if (state.find === 'u') {
        known = { f: fSigned, v: vSigned };
        pre.push((state.shape === 'concave' ? 'Concave mirror, so f is negative.' : 'Convex mirror, so f is positive.') + '  f = ' + signed(fSigned) + ' cm');
        pre.push((vSigned < 0 ? 'The image is in front of the mirror (real), so v is negative.' : 'The image is behind the mirror (virtual), so v is positive.') + '  v = ' + signed(vSigned) + ' cm');
    } else {
        known = { u: uSigned, v: vSigned };
        pre.push('The object is in front of the mirror, so u is negative.  u = ' + signed(uSigned) + ' cm');
        pre.push((vSigned < 0 ? 'The image is in front of the mirror (real), so v is negative.' : 'The image is behind the mirror (virtual), so v is positive.') + '  v = ' + signed(vSigned) + ' cm');
    }
    const r = solveMirror(known);
    r.pre = pre;
    // is it something a real mirror can do?
    r.possible = r.ok;
    if (r.ok && state.find === 'u' && !(r.u < 0)) { r.possible = false; r.why = state.shape === 'convex'
        ? 'A convex mirror cannot do this. Its image is always virtual (behind the mirror) and closer to the mirror than F.'
        : 'A concave mirror cannot do this. A real image is never closer to the mirror than F.'; }
    if (r.ok && state.find === 'f' && (!isFinite(r.f) || Math.abs(r.f) < 3)) { r.possible = isFinite(r.f) ? false : true; if (!r.possible) r.why = 'These distances do not fit a normal mirror. Try other values.'; }
    return r;
}

function paintWork() {
    work.textContent = '';
    const total = lines.length;
    const n = Math.min(state.shown, total);
    lines.slice(0, n).forEach((t, i) => { const li = el('li', i === total - 1 ? 'ans' : null, work, t); });
    verdict.textContent = '';
    if (n >= total && result) {
        if (!result.possible) { const p = el('p', 'safety', verdict, result.why); p.style.marginTop = '0.5rem'; }
        else {
            const ul = el('ul', null, verdict); ul.style.marginTop = '0.5rem';
            interpretMirror(result.f, result.u, result.v, result.m).forEach(t => el('li', null, ul, t));
        }
    } else if (result) {
        el('p', 'note', verdict, n === 0 ? 'Work it out on paper first. Then press “Show the next step” to check.' : (total - n) + ' more step' + (total - n === 1 ? '' : 's') + '.');
    }
}

function sync() {
    const find = state.find;
    shapeSeg.show(find !== 'f'); fS.show(find !== 'f'); uS.show(find !== 'u'); vS.show(find !== 'v'); sideSeg.show(find !== 'v');
    givenNote.innerHTML = find === 'v' ? 'Given: the mirror, its focal length and the object distance.' : find === 'u' ? 'Given: the mirror, its focal length and where the image is.' : 'Given: where the object and the image are.';
    result = solve();
    const r = result;
    lines = r.pre.concat(r.steps || []);
    givenEl.textContent = 'To find: ' + (find === 'v' ? 'the image distance v' : find === 'u' ? 'the object distance u' : 'the focal length f') + '.';
    paintWork();
    // the bench
    const show = r.ok && r.possible && isFinite(r.f) && isFinite(r.u) && Math.abs(r.f) >= 3;
    if (show) {
        st.set(r.f < 0 ? 'concave' : 'convex', Math.abs(r.f));
        st.setU(Math.max(-140, r.u)); st.update();
    }
    // while the steps are hidden, the bench does not give the answer away
    const reveal = state.shown >= lines.length;
    st.rays.group.visible = show && reveal;
    const ghostOn = show && st.info.clear && (reveal || find !== 'v');
    st.ghost.group.visible = ghostOn; st.image.group.visible = show && st.info.clear && reveal;
    st.imgLabel.userData.show = ghostOn;
    st.holder.visible = show && (reveal || find !== 'u');
    ['F', 'C'].forEach(k => { const on = show && (reveal || find !== 'f'); st.marks[k].dot.visible = on; st.marks[k].lbl.userData.show = on; });
    dimU.set(show && (reveal || find !== 'u') ? r.u : NaN, 'u');
    dimV.set(show && (reveal || find !== 'v') ? r.v : NaN, 'v');
    dimF.set(show && (reveal || find !== 'f') ? r.f : NaN, 'f');
    const col = x => !isFinite(x) ? '' : (x < 0 ? 'bad' : 'good');
    const hide = !reveal;
    const val = (k, x, dp) => (hide && k === find) ? '?' : (isFinite(x) ? signed(x, dp) + (k === 'm' ? '' : ' cm') : '∞');
    lab.hud.set('f', val('f', r.f), hide && find === 'f' ? '' : col(r.f));
    lab.hud.set('u', val('u', r.u), hide && find === 'u' ? '' : col(r.u));
    lab.hud.set('v', val('v', r.v), hide && find === 'v' ? '' : col(r.v));
    lab.hud.set('m', hide ? '?' : (isFinite(r.m) ? signed(r.m, 2) : '∞'), hide ? '' : col(r.m));
    lab.hud.set('img', !r.possible ? 'Not possible' : hide ? 'Work it out first' : (st.info.clear ? st.info.text : 'At infinity'));
}

lab.addView('side', '📐 Side view', () => { const s = sideFrame(st, lab); return [s.pos[0], s.pos[1] + 2, s.pos[2] * 1.05]; }, () => sideFrame(st, lab).target);
lab.addView('look', '👁 Look into the mirror', [-90, 7, -12], [0, 0.5, 0]);
lab.addView('three', '🧊 3D view', [-70, 30, 80], [-18, -2, 0]);

/* ---------------------------------------------------------------- sign convention + practice */
lab.below.card('The sign convention', `
<ol>
<li>The object is always placed to the <b>left</b> of the mirror, so light travels from left to right.</li>
<li>All distances are measured <b>from the pole P</b> of the mirror, along the principal axis.</li>
<li>Distances measured in the direction of the light (to the right of P) are <b class="sign-pos">positive</b>.</li>
<li>Distances measured against the light (to the left of P) are <b class="sign-neg">negative</b>.</li>
<li>Heights above the axis are <b class="sign-pos">positive</b>. Heights below the axis are <b class="sign-neg">negative</b>.</li>
</ol>
<table class="obs" style="margin-top:0.6rem">
<thead><tr><th>Quantity</th><th>Sign</th></tr></thead>
<tbody>
<tr><td>Object distance u</td><td class="sign-neg">always −</td></tr>
<tr><td>Focal length f of a concave mirror</td><td class="sign-neg">−</td></tr>
<tr><td>Focal length f of a convex mirror</td><td class="sign-pos">+</td></tr>
<tr><td>Image distance v, real image (in front)</td><td class="sign-neg">−</td></tr>
<tr><td>Image distance v, virtual image (behind)</td><td class="sign-pos">+</td></tr>
<tr><td>Magnification m, erect image</td><td class="sign-pos">+</td></tr>
<tr><td>Magnification m, inverted image</td><td class="sign-neg">−</td></tr>
</tbody></table>
<p class="note">Radius of curvature R = 2f. Magnification m = −v/u = height of image ÷ height of object.</p>`);

const PROBLEMS = [
    { q: 'An object is placed 30 cm in front of a concave mirror of focal length 15 cm. Find the position of the image.', set: { find: 'v', shape: 'concave', f: 15, u: 30 } },
    { q: 'An object is placed 10 cm in front of a concave mirror of focal length 15 cm. Where is the image? Is it real or virtual?', set: { find: 'v', shape: 'concave', f: 15, u: 10 } },
    { q: 'An object is 20 cm in front of a convex mirror of focal length 15 cm. Find the image distance and the magnification.', set: { find: 'v', shape: 'convex', f: 15, u: 20 } },
    { q: 'A concave mirror forms a real image 60 cm from the mirror when the object is 20 cm from it. Find the focal length.', set: { find: 'f', u: 20, v: 60, vSide: 'front' } },
    { q: 'A convex mirror of focal length 20 cm forms an image 12 cm behind the mirror. How far is the object?', set: { find: 'u', shape: 'convex', f: 20, v: 12, vSide: 'behind' } },
    { q: 'A concave mirror of focal length 10 cm forms a real image 15 cm from the mirror. Find the object distance.', set: { find: 'u', shape: 'concave', f: 10, v: 15, vSide: 'front' } },
    { q: 'An object 12 cm from a mirror gives an erect image 36 cm behind the mirror. Find the focal length. Which mirror is it?', set: { find: 'f', u: 12, v: 36, vSide: 'behind' } },
    { q: 'An object 30 cm from a mirror gives an erect image 10 cm behind the mirror. Find the focal length. Which mirror is it?', set: { find: 'f', u: 30, v: 10, vSide: 'behind' } }
];
const pc = lab.below.card('Practice problems', '<p class="note" style="margin:0 0 0.4rem">Pick a problem. Solve it in your notebook, then check your steps one by one.</p>', 'span2');
const pol = el('ol', null, pc);
PROBLEMS.forEach((p, k) => {
    const li = el('li', null, pol, p.q + ' ');
    const b = el('button', 'btn', li, 'Try this one'); b.type = 'button'; b.style.minHeight = '36px'; b.style.padding = '0.3rem 0.7rem'; b.style.marginLeft = '0.3rem';
    b.addEventListener('click', () => load(k));
});
function load(k) {
    const s = PROBLEMS[k].set;
    Object.assign(state, { shape: state.shape, vSide: state.vSide }, s, { shown: 0 });
    findSeg.set(state.find, true); shapeSeg.set(state.shape, true); sideSeg.set(state.vSide, true);
    fS.set(state.f, true); uS.set(state.u, true); vS.set(state.v, true);
    sync();
    lab.goView('side');
    lab.toast('Problem ' + (k + 1) + ' is set up. Solve it, then show the steps.');
    if (wcard.scrollIntoView) wcard.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
}

lab.start();
sync();
lab.goView('side', true);
window.NUM = { lab, st, state, sync, load, findSeg, shapeSeg, sideSeg, fS, uS, vS, get result() { return result; }, get lines() { return lines; } };
