/*
 * Looking through lenses — a toy seen through a convex and a concave lens.
 * Move the toy away from the lens and watch how it looks. 3D view + ray diagram.
 */
import { createLab, THREE, clamp, round } from '../shared/lab.js';
import { makeTable } from '../shared/props.js';
import { Station, sideFrame } from '../shared/station.js';

const FLOOR = -12, F = 15;
const lab = createLab({
    title: 'Looking Through Lenses', icon: '🔎',
    tagline: 'Hold a lens upright, put a toy behind it and look through the lens. <b>How does the toy look as you move it away?</b> Try a convex and a concave lens.',
    hint: 'Drag the toy, or use the slider. Drag the background to look around.',
    fov: 30, camera: { pos: [88, 6, 10], target: [0, 1, 0] }
});
lab.scene.add(makeTable({ y: FLOOR }));

const NAMES = { convex: 'Convex lens', concave: 'Concave lens', plate: 'Flat glass plate' };
// The lenses stand in a fan, each facing the place where you stand.
const EYE = 95, FAN = 13 * Math.PI / 180;
const fan = t => ({ origin: [EYE - EYE * Math.cos(t), 0, -EYE * Math.sin(t)], yaw: -t });
const stations = [
    new Station(lab, { kind: 'lens', shape: 'convex', f: F, ref: 1, floorY: FLOOR, u: -8 }),
    new Station(lab, Object.assign({ kind: 'lens', shape: 'concave', f: F, ref: 2, floorY: FLOOR, u: -8 }, fan(FAN))),
];
const main = stations[0], other = stations[1];
const tags = stations.map(s => lab.label(NAMES[s.shape], 'big keep', s.root, [0, 13.5, 0]));

const state = { mode: 'convex', u: 8, object: 'toy' };

/* ---------------------------------------------------------------- controls */
const ui = lab.ui;
const c1 = ui.card('Lens');
const modeSeg = ui.seg(c1, { value: 'convex', options: [
    { value: 'convex', label: 'Convex' }, { value: 'concave', label: 'Concave' }, { value: 'plate', label: 'Flat glass' }, { value: 'both', label: 'Convex + concave' }],
    onChange: v => { state.mode = v; apply(); lab.goView(lab.currentView || 'look'); } });

const c2 = ui.card('Object');
const objSeg = ui.seg(c2, { value: 'toy', options: [{ value: 'toy', label: '🧸 Toy' }, { value: 'candle', label: '🕯️ Candle' }, { value: 'arrow', label: '⬆ Arrow' }],
    onChange: v => { state.object = v; stations.forEach(s => s.setObject(v)); apply(); } });
const dist = ui.slider(c2, { label: 'Distance from the lens', min: 3, max: 70, step: 0.5, value: state.u, unit: 'cm', onInput: v => { state.u = v; apply(); } });
const jumps = document.createElement('div'); jumps.className = 'btn-row'; c2.appendChild(jumps);
[['Close', 6], ['Middle', 22], ['Far', 55]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; jumps.appendChild(b);
    b.addEventListener('click', () => dist.set(v));
});
ui.button(c2, { label: '✎ Record this in the table', primary: true, onClick: record });

const c3 = ui.card('Show');
const raysT = ui.toggle(c3, { label: 'Ray diagram', value: false, onChange: v => { stations.forEach(s => { s.showRays(v); s.showGhost(v || ghostT.value); }); if (v && lab.currentView === 'look') lab.goView('side'); } });
const ghostT = ui.toggle(c3, { label: 'Where the image is', value: false, onChange: v => stations.forEach(s => s.showGhost(v || raysT.value)) });
const marksT = ui.toggle(c3, { label: 'Points O, F and 2F', value: false, onChange: v => stations.forEach(s => s.showMarks(v)) });
ui.button(c3, { label: '↻ Draw the rays again', onClick: () => { if (!raysT.value) raysT.set(true); stations.forEach(s => s.replay()); } });
ui.note(c3, '<span class="badge">Enrichment</span> O is the centre of the lens and F its focus. Solid lines are real rays. Dashed lines are traced backwards to find a virtual image.');

/* ---------------------------------------------------------------- readouts */
lab.hud.row('lens', 'Lens');
lab.hud.row('u', 'Object distance');
lab.hud.row('img', 'Through the lens the toy looks', { wide: true });
lab.hud.row('where', 'Image');
lab.hud.row('v', 'Image distance');
lab.hud.row('m', 'Size of image');

function describe(s) {
    const i = s.info;
    if (!i.clear) return { text: 'Not clear (blurred)', where: 'at the focus', v: '—', m: 'very large' };
    return { text: (i.erect ? 'Erect' : 'Inverted') + ', ' + i.size, where: i.real ? 'on your side (real)' : 'on the side of the toy (virtual)',
             v: round(Math.abs(i.v), 1) + ' cm', m: '× ' + round(Math.abs(i.m), 2) };
}
function apply() {
    const both = state.mode === 'both';
    main.set(both ? 'convex' : state.mode, F);
    tags[0].setText(NAMES[main.shape]);
    stations.forEach((s, k) => { s.setVisible(both || k === 0); s.setU(-state.u); s.update(); tags[k].userData.show = both; });
    const d = describe(main);
    lab.hud.set('lens', both ? 'Both (numbers: convex)' : NAMES[main.shape]);
    lab.hud.set('u', round(state.u, 1) + ' cm');
    lab.hud.set('img', d.text);
    lab.hud.set('where', d.where);
    lab.hud.set('v', d.v);
    lab.hud.set('m', d.m);
}

stations.forEach(s => {
    let u0 = 0;
    lab.draggable(s.holder, {
        plane: p => new THREE.Plane(new THREE.Vector3(0, 1, 0), -p.y),
        onStart: () => { u0 = state.u; },
        onDrag: (p, start) => dist.set(clamp(round(u0 - (p.x - start.x), 1), 3, 70))
    });
});

lab.addView('look', '👁 Look through the lens', () => state.mode === 'both' ? [EYE + 22, 7, 0] : [88, 6, 10], () => [0, 0.5, 0]);
lab.addView('side', '📐 Side view', () => state.mode === 'both' ? [0, 24, 150] : sideFrame(main, lab).pos, () => state.mode === 'both' ? [0, 0, 0] : sideFrame(main, lab).target);
lab.addView('top', '⬇ From above', () => [0, 150, 0.01], () => [0, 0, 0]);

const table = lab.below.table('Your observations', ['Lens', 'Distance of the object', 'Erect or inverted', 'Size', 'Real or virtual image'],
    { span2: true, max: 12, intro: 'Set a lens and a distance, then press <b>Record this in the table</b>.' });
function record() {
    (state.mode === 'both' ? stations : [main]).forEach(s => {
        const i = s.info;
        table.add([NAMES[s.shape], round(state.u, 1) + ' cm',
            i.clear ? (i.erect ? 'Erect' : 'Inverted') : 'Not clear',
            i.clear ? i.size.charAt(0).toUpperCase() + i.size.slice(1) : '—',
            i.clear ? (i.real ? 'Real' : 'Virtual') : '—']);
    });
    lab.toast('Recorded in the table below.');
}

lab.below.steps('Try this', [
    'Choose <b>Convex</b>. Keep the toy <b>close</b> to the lens. How does it look?',
    'Slowly move the toy away. At what distance does it turn <b>upside down</b>?',
    'Choose <b>Concave</b> and repeat. Does the toy ever look bigger or upside down?',
    'Choose <b>Flat glass</b>. Does a flat piece of glass change the size?',
    'Switch on the <b>Ray diagram</b> and use the <b>Side view</b> to see how the lens bends the rays.'
]);
lab.below.card('What you should find', `
<table class="obs">
<thead><tr><th></th><th>Convex lens</th><th>Concave lens</th></tr></thead>
<tbody>
<tr><th>Object close</th><td>Erect, enlarged</td><td>Erect, diminished</td></tr>
<tr><th>Object moved away</th><td>Becomes inverted. Enlarged at first, then smaller</td><td>Stays erect and diminished</td></tr>
</tbody></table>
<p class="note">A mirror sends light back, so you see the image <b>in</b> a mirror. A lens lets light pass, so you see things <b>through</b> a lens.</p>`);
const qc = lab.below.card('Check yourself', '');
lab.below.question(qc, 'Which lens can be used as a magnifying glass?', [
    { label: 'Convex lens', right: true, why: 'Yes. Held close to the object, a convex lens gives an erect, enlarged image.' },
    { label: 'Concave lens', why: 'A concave lens always makes things look smaller.' }]);
lab.below.question(qc, 'A lens is thicker at the edges than in the middle. What is it?', [
    { label: 'Convex lens', why: 'A convex lens is thicker in the middle.' },
    { label: 'Concave lens', right: true, why: 'Yes. A concave lens is thin in the middle and thick at the edges.' }]);

lab.start();
apply();
window.LENSES = { lab, stations, state, apply, dist, modeSeg, objSeg, raysT, ghostT, marksT, table, record };
