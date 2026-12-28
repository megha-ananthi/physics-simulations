/*
 * Images in mirrors — a toy in front of a plane, a concave and a convex mirror.
 * Move the toy away from the mirror and watch the image change. 3D view + ray diagram.
 */
import { createLab, THREE, clamp, round } from '../shared/lab.js';
import { makeTable } from '../shared/props.js';
import { Station, sideFrame } from '../shared/station.js';

const FLOOR = -12, F = 15;
const lab = createLab({
    title: 'Images in Mirrors', icon: '🪞',
    tagline: 'Put a toy in front of a mirror and move it away. <b>Is the image erect or upside down? Bigger or smaller?</b> Try a plane, a concave and a convex mirror.',
    hint: 'Drag the toy along the bench, or use the slider. Drag the background to look around.',
    fov: 30, camera: { pos: [-88, 7, -11], target: [0, 1, 0] }
});
lab.scene.add(makeTable({ y: FLOOR }));

const NAMES = { plane: 'Plane mirror', concave: 'Concave mirror', convex: 'Convex mirror' };
// The three mirrors stand in a fan, each facing the place where you stand, so that you can look into all of them.
const EYE = 95, FAN = 17 * Math.PI / 180;
const fan = t => ({ origin: [-EYE + EYE * Math.cos(t), 0, EYE * Math.sin(t)], yaw: -t });
const stations = [
    new Station(lab, { kind: 'mirror', shape: 'concave', f: F, ref: 1, floorY: FLOOR, u: -8 }),
    new Station(lab, Object.assign({ kind: 'mirror', shape: 'plane', f: F, ref: 2, floorY: FLOOR, u: -8 }, fan(-FAN))),
    new Station(lab, Object.assign({ kind: 'mirror', shape: 'convex', f: F, ref: 3, floorY: FLOOR, u: -8 }, fan(FAN)))
];
const main = stations[0];
const tags = stations.map(s => lab.label(NAMES[s.shape], 'big keep', s.root, [1, 13.5, 0]));

const state = { mode: 'concave', u: 8, object: 'toy' };

/* ---------------------------------------------------------------- controls */
const ui = lab.ui;
const c1 = ui.card('Mirror');
const modeSeg = ui.seg(c1, { value: 'concave', options: [
    { value: 'plane', label: 'Plane' }, { value: 'concave', label: 'Concave' }, { value: 'convex', label: 'Convex' }, { value: 'all', label: 'All three' }],
    onChange: v => { state.mode = v; apply(); lab.goView(lab.currentView || 'look'); } });

const c2 = ui.card('Object');
const objSeg = ui.seg(c2, { value: 'toy', options: [{ value: 'toy', label: '🧸 Toy' }, { value: 'candle', label: '🕯️ Candle' }, { value: 'arrow', label: '⬆ Arrow' }],
    onChange: v => { state.object = v; stations.forEach(s => s.setObject(v)); apply(); } });
const dist = ui.slider(c2, { label: 'Distance from the mirror', min: 3, max: 70, step: 0.5, value: state.u, unit: 'cm', onInput: v => { state.u = v; apply(); } });
const jumps = document.createElement('div'); jumps.className = 'btn-row'; c2.appendChild(jumps);
[['Close', 6], ['Middle', 22], ['Far', 55]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; jumps.appendChild(b);
    b.addEventListener('click', () => dist.set(v));
});
ui.button(c2, { label: '✎ Record this in the table', primary: true, onClick: record });

const c3 = ui.card('Show');
const raysT = ui.toggle(c3, { label: 'Ray diagram', value: false, onChange: v => { stations.forEach(s => { s.showRays(v); s.showGhost(v || ghostT.value); }); if (v && lab.currentView === 'look') lab.goView('side'); } });
const ghostT = ui.toggle(c3, { label: 'Where the image is', value: false, onChange: v => stations.forEach(s => s.showGhost(v || raysT.value)) });
const marksT = ui.toggle(c3, { label: 'Points P, F and C', value: false, onChange: v => stations.forEach(s => s.showMarks(v)) });
ui.button(c3, { label: '↻ Draw the rays again', onClick: () => { if (!raysT.value) raysT.set(true); stations.forEach(s => s.replay()); } });
ui.note(c3, '<span class="badge">Enrichment</span> P is the pole of the mirror, F its focus and C its centre of curvature. Solid lines are real rays. Dashed lines are traced backwards to find a virtual image.');

/* ---------------------------------------------------------------- readouts */
lab.hud.row('mirror', 'Mirror');
lab.hud.row('u', 'Object distance');
lab.hud.row('img', 'The image is', { wide: true });
lab.hud.row('where', 'Where');
lab.hud.row('v', 'Image distance');
lab.hud.row('m', 'Size of image');

function visibleStations() { return state.mode === 'all' ? stations : [main]; }
function describe(s) {
    const i = s.info;
    if (!i.clear) return { text: 'Not clear (blurred)', where: 'at the focus', v: '—', m: 'very large' };
    return { text: (i.erect ? 'Erect' : 'Inverted') + ', ' + i.size, where: i.real ? 'in front (real)' : 'behind the mirror (virtual)',
             v: round(Math.abs(i.v), 1) + ' cm', m: '× ' + round(Math.abs(i.m), 2) };
}
function apply() {
    const all = state.mode === 'all';
    if (!all) main.set(state.mode, F);
    else main.set('concave', F);
    tags[0].setText(NAMES[main.shape]);
    stations.forEach((s, k) => { s.setVisible(all || k === 0); s.setU(-state.u); s.update(); tags[k].userData.show = all; });
    const d = describe(main);
    lab.hud.set('mirror', all ? 'All three (numbers: concave)' : NAMES[main.shape]);
    lab.hud.set('u', round(state.u, 1) + ' cm');
    lab.hud.set('img', d.text);
    lab.hud.set('where', d.where);
    lab.hud.set('v', d.v);
    lab.hud.set('m', d.m);
    marksT.show(true);
}

/* ---------------------------------------------------------------- dragging the toy */
stations.forEach(s => {
    let u0 = 0;
    lab.draggable(s.holder, {
        plane: p => new THREE.Plane(new THREE.Vector3(0, 1, 0), -p.y),
        onStart: () => { u0 = state.u; },
        onDrag: (p, start) => dist.set(clamp(round(u0 - (p.x - start.x), 1), 3, 70))
    });
});

/* ---------------------------------------------------------------- camera views */
lab.addView('look', '👁 Look into the mirror', () => state.mode === 'all' ? [-EYE - 22, 8, -11] : [-88, 7, -11], () => [0, 0.5, 0]);
lab.addView('side', '📐 Side view', () => state.mode === 'all' ? [-30, 24, 135] : sideFrame(main, lab).pos, () => state.mode === 'all' ? [-30, 0, 0] : sideFrame(main, lab).target);
lab.addView('top', '⬇ From above', () => [-30, state.mode === 'all' ? 160 : 120, 0.01], () => [-30, 0, 0]);

/* ---------------------------------------------------------------- observation table */
const table = lab.below.table('Your observations', ['Mirror', 'Distance of the object', 'Erect or inverted', 'Size of the image', 'Real or virtual'],
    { span2: true, max: 12, intro: 'Set a mirror and a distance, then press <b>Record this in the table</b>.' });
function record() {
    visibleStations().forEach(s => {
        const i = s.info;
        table.add([NAMES[s.shape], round(state.u, 1) + ' cm',
            i.clear ? (i.erect ? 'Erect' : 'Inverted') : 'Not clear',
            i.clear ? i.size.charAt(0).toUpperCase() + i.size.slice(1) : '—',
            i.clear ? (i.real ? 'Real' : 'Virtual') : '—']);
    });
    lab.toast('Recorded in the table below.');
}

lab.below.steps('Try this', [
    'Choose <b>All three</b>. Put the toy <b>close</b> to the mirrors and look at the three images.',
    'Slowly move the toy away. Which image turns <b>upside down</b>? Which one stays erect?',
    'Choose <b>Concave</b>. Find the distance where the image changes from erect to inverted.',
    'Switch on the <b>Ray diagram</b> and use the <b>Side view</b> to see how the rays make the image.',
    'Record what you see for a small and a large distance for each mirror.'
]);
lab.below.card('What you should find', `
<table class="obs">
<thead><tr><th></th><th>Plane mirror</th><th>Concave mirror</th><th>Convex mirror</th></tr></thead>
<tbody>
<tr><th>Object close</th><td>Erect, same size</td><td>Erect, enlarged</td><td>Erect, diminished</td></tr>
<tr><th>Object moved away</th><td>Erect, same size</td><td>Becomes inverted. Enlarged at first, then smaller</td><td>Stays erect. Becomes a little smaller</td></tr>
<tr><th>Left and right swapped?</th><td>Yes</td><td>Yes</td><td>Yes</td></tr>
</tbody></table>
<p class="note">So you can tell which mirror you have just by looking at the image in it.</p>`);
const qc = lab.below.card('Check yourself', '');
lab.below.question(qc, 'The toy holds the flag in its RIGHT hand. In a plane mirror, which hand of the image seems to hold the flag?', [
    { label: 'Its right hand', why: 'Look again in the mirror: left and right are swapped.' },
    { label: 'Its left hand', right: true, why: 'Yes. This swap of left and right is called lateral inversion. Look at the letter R on the flag too.' }]);
lab.below.question(qc, 'A mirror always shows a small, erect image, however far the object is. Which mirror is it?', [
    { label: 'Plane', why: 'A plane mirror gives an image of the same size.' },
    { label: 'Concave', why: 'A concave mirror gives an enlarged image when the object is close.' },
    { label: 'Convex', right: true, why: 'Yes. A convex mirror always gives an erect, diminished image.' }]);

lab.start();
apply();
window.MIRRORS = { lab, stations, state, apply, dist, modeSeg, objSeg, raysT, ghostT, marksT, table, record };
