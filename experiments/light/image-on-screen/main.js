/*
 * Catch the image on a screen — a real image is one that can be caught on a screen.
 * A candle, a concave mirror (or a convex lens) and a movable screen, in 3D.
 */
import { createLab, THREE, clamp, round } from '../shared/lab.js';
import { makeTable, makeScreen } from '../shared/props.js';
import { Station, sideFrame } from '../shared/station.js';
import { ScreenImage } from '../shared/imaging.js';

const FLOOR = -12, F = 15, OZ = -6.5;
const lab = createLab({
    title: 'Catch the Image on a Screen', icon: '🎬', enrichment: true,
    tagline: 'A <b>real image</b> can be caught on a screen. Move the screen until the picture of the flame is sharp. A <b>virtual image</b> cannot be caught: you can only see it in the mirror or through the lens.',
    hint: 'Drag the candle or the screen, or use the sliders.',
    fov: 32, camera: { pos: [36, 17, 62], target: [-28, -1, 4] }
});
lab.scene.add(makeTable({ y: FLOOR }));

const mirror = new Station(lab, { kind: 'mirror', shape: 'concave', f: F, ref: 1, floorY: FLOOR, u: -40, object: 'candle', objectScale: 0.8, benchFrom: -110 });
const lens = new Station(lab, { kind: 'lens', shape: 'convex', f: F, ref: 2, floorY: FLOOR, u: -40, object: 'candle', objectScale: 0.8, benchFrom: -75, benchTo: 110 });
mirror.objZ = OZ;                                        // the candle stands a little to one side so that the screen does not block its light
const screenM = makeScreen({ floorY: FLOOR, w: 24, h: 18, facing: 1 });
const screenL = makeScreen({ floorY: FLOOR, w: 24, h: 18, facing: -1 });
lab.scene.add(screenM.group, screenL.group);
const SCREEN_Z = 9.5;
const shot = new ScreenImage(lab, { source: mirror.object, size: 9, centerY: 3 });
const back = new THREE.Mesh(shot.mesh.geometry, shot.mat);    // the same picture on the back of the (thin, translucent) screen
back.frustumCulled = false; back.renderOrder = 4;
lab.scene.add(shot.mesh, back);

const state = { el: 'mirror', u: 40, s: 30, dark: false };
const cur = () => state.el === 'mirror' ? mirror : lens;

/* ---------------------------------------------------------------- controls */
const ui = lab.ui;
const c1 = ui.card('Use a');
const elSeg = ui.seg(c1, { value: 'mirror', options: [{ value: 'mirror', label: 'Concave mirror' }, { value: 'lens', label: 'Convex lens' }],
    onChange: v => { state.el = v; shot.setSource(cur().object); apply(); lab.goView('room'); } });
const c2 = ui.card('Distances');
const uS = ui.slider(c2, { label: 'Candle to mirror', min: 5, max: 70, step: 0.5, value: state.u, unit: 'cm', onInput: v => { state.u = v; apply(); } });
const sS = ui.slider(c2, { label: 'Screen to mirror', min: 8, max: 105, step: 0.5, value: state.s, unit: 'cm', onInput: v => { state.s = v; apply(); } });
ui.button(c2, { label: '🎯 Move the screen to the sharp image', primary: true, onClick: focus });
ui.button(c2, { label: '✎ Record this in the table', onClick: record });
const jumps = document.createElement('div'); jumps.className = 'btn-row'; c2.appendChild(jumps);
[['Beyond C', 45], ['At C', 30], ['Between C and F', 22], ['Inside F', 9]].forEach(([t, v]) => {
    const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; jumps.appendChild(b);
    b.addEventListener('click', () => { uS.set(v); focus(); });
});
ui.note(c2, 'F is the focus (15 cm from the mirror or lens). C is at twice that distance (30 cm).');
const c3 = ui.card('Show');
const raysT = ui.toggle(c3, { label: 'Ray diagram', value: false, onChange: v => { [mirror, lens].forEach(s => { s.showRays(v); s.showMarks(v || marksT.value); }); } });
const marksT = ui.toggle(c3, { label: 'Points F and C', value: true, onChange: v => [mirror, lens].forEach(s => s.showMarks(v || raysT.value)) });
const darkT = ui.toggle(c3, { label: 'Darken the room', value: false, onChange: v => { state.dark = v; apply(); } });

lab.hud.row('u', 'Candle distance');
lab.hud.row('s', 'Screen distance');
lab.hud.row('on', 'On the screen', { wide: true });
lab.hud.row('v', 'Sharp image at');
lab.hud.row('m', 'Size of image');

function focus() {
    const i = cur().info;
    if (!i.clear || !i.real) { lab.toast('No real image here. The image is virtual: look into the ' + (state.el === 'mirror' ? 'mirror' : 'lens') + ' instead.'); return; }
    if (Math.abs(i.v) > 105) { lab.toast('The sharp image is more than 105 cm away, off the bench. Move the candle away from F.'); return; }
    sS.set(round(Math.abs(i.v), 1));
}
function apply() {
    const st = cur(), isM = state.el === 'mirror';
    [mirror, lens].forEach(s => { s.setVisible(s === st); s.setU(-state.u); s.update(); });
    screenM.group.visible = isM; screenL.group.visible = !isM;
    uS.el.querySelector('label span').textContent = isM ? 'Candle to mirror' : 'Candle to lens';
    sS.el.querySelector('label span').textContent = isM ? 'Screen to mirror' : 'Screen to lens';
    const xs = isM ? -state.s : state.s;
    const scr = isM ? screenM : screenL;
    const cz = isM ? SCREEN_Z : 0;
    scr.group.position.set(xs, 0, cz);
    const i = st.info;
    const real = i.clear && i.real;
    shot.mesh.visible = back.visible = real;
    let on = 'Nothing: the image is virtual', cls = '';
    if (!i.clear) on = 'Nothing clear (candle at the focus)';
    if (real) {
        const face = isM ? 0.21 : -0.21;
        shot.update({ xs: xs + face, v: i.v, m: i.m, ap: st.element.ap, oz: isM ? OZ : 0, board: { cy: 0, cz, h: scr.h, w: scr.w }, gain: state.dark ? 1 : 0.92 });
        back.position.x = -2 * face - (isM ? 0.01 : -0.01);
        const b = shot.blurWorld;
        const sharp = b < 0.12, near = b < 0.6;
        on = (sharp ? 'Sharp' : near ? 'Almost sharp' : 'Blurred') + (sharp || near ? ', inverted, ' + i.size : ': move the screen');
        cls = sharp ? 'good' : '';
    }
    lab.hud.set('u', round(state.u, 1) + ' cm');
    lab.hud.set('s', round(state.s, 1) + ' cm');
    lab.hud.set('on', on, cls);
    lab.hud.set('v', real ? round(Math.abs(i.v), 1) + ' cm' : '—');
    lab.hud.set('m', real ? '× ' + round(Math.abs(i.m), 2) : '—');
    // room lights
    const k = state.dark ? 0.28 : 1;
    lab.lights.hemi.intensity = 1.5 * k; lab.lights.key.intensity = 2.1 * k; lab.lights.fill.intensity = 0.7 * k;
    lab.imageLights.hemi.intensity = 1.5 * k; lab.imageLights.key.intensity = 2.1 * k; lab.imageLights.fill.intensity = 0.7 * k;
    if (lab.renderer) lab.renderer.setClearColor(state.dark ? 0x1B2233 : 0xE9EFF9, 1);
}
lab.onFrame(() => { if (shot.mesh.visible) shot.capture(); });

/* dragging */
[mirror, lens].forEach(s => {
    let u0 = 0;
    lab.draggable(s.holder, { plane: p => new THREE.Plane(new THREE.Vector3(0, 1, 0), -p.y), onStart: () => { u0 = state.u; },
        onDrag: (p, start) => uS.set(clamp(round(u0 - (p.x - start.x), 1), 5, 70)) });
});
[screenM, screenL].forEach((scr, k) => {
    let s0 = 0;
    lab.draggable(scr.group, { plane: p => new THREE.Plane(new THREE.Vector3(0, 1, 0), -p.y), onStart: () => { s0 = state.s; },
        onDrag: (p, start) => sS.set(clamp(round(s0 + (k === 0 ? -1 : 1) * (p.x - start.x), 1), 8, 105)) });
});

lab.addView('room', '🏠 The whole bench', () => state.el === 'mirror' ? [36, 17, 62] : [-52, 18, 78], () => state.el === 'mirror' ? [-28, -1, 4] : [16, -1, 0]);
lab.addView('screen', '🎬 Look at the screen', () => state.el === 'mirror' ? [-state.s - 55, 6, SCREEN_Z + 12] : [state.s + 55, 6, 12],
    () => state.el === 'mirror' ? [-state.s, 0, SCREEN_Z] : [state.s, 0, 0]);
lab.addView('side', '📐 Side view', () => sideFrame(cur(), lab).pos, () => sideFrame(cur(), lab).target);

const table = lab.below.table('Your readings', ['With', 'Candle distance (u)', 'Screen distance when sharp (v)', 'Image', 'u × v ÷ (u + v)'],
    { span2: true, max: 10, intro: 'Make the image sharp, then press <b>Record this in the table</b>. Look at the last column: what do you notice?' });
function record() {
    const i = cur().info;
    if (!(i.clear && i.real) || shot.blurWorld > 0.6) { lab.toast('First make a sharp image on the screen.'); return; }
    const u = state.u, v = state.s;
    table.add([state.el === 'mirror' ? 'Concave mirror' : 'Convex lens', round(u, 1) + ' cm', round(v, 1) + ' cm', 'Real, inverted, ' + i.size, round(u * v / (u + v), 1) + ' cm']);
    lab.toast('Recorded in the table below.');
}

lab.below.steps('Try this', [
    'Press <b>Move the screen to the sharp image</b>. Is the flame on the screen erect or upside down?',
    'Move the candle closer to the mirror. Where must the screen go now? Is the picture bigger or smaller?',
    'Put the candle <b>inside F</b> (closer than 15 cm). Can you catch an image on the screen now? Look into the mirror instead.',
    'Record three sharp images. The last column always gives nearly the same number: the <b>focal length</b>.',
    'Repeat with the <b>convex lens</b>.'
]);
lab.below.card('What is happening?', `
<p>Light from each point of the flame spreads out, meets the concave mirror (or passes through the convex lens) and comes together again at one point. All these points together make a picture of the flame. Put a screen there and you see it. This is a <b>real image</b>. It is always <b>inverted</b>.</p>
<p>If the screen is too near or too far, the light from one point is spread over a small patch, so the picture is <b>blurred</b>.</p>
<p>When the candle is closer than the focus, the light does not come together at all. It only <i>seems</i> to come from a point behind the mirror. That is a <b>virtual image</b>: you can see it, but you cannot catch it on a screen.</p>`);
const qc = lab.below.card('Check yourself', '');
lab.below.question(qc, 'Which image can be caught on a screen?', [
    { label: 'A real image', right: true, why: 'Yes. The light really meets there.' },
    { label: 'A virtual image', why: 'No. The light only seems to come from a virtual image.' }]);
lab.below.question(qc, 'A convex mirror always forms a virtual image. Can it throw a picture on a screen?', [
    { label: 'Yes', why: 'A virtual image cannot be caught on a screen.' },
    { label: 'No', right: true, why: 'Correct. Only concave mirrors and convex lenses can form real images.' }]);

lab.start();
apply();
focus();
window.SCREEN = { lab, mirror, lens, state, apply, focus, uS, sS, elSeg, raysT, marksT, darkT, shot, table, record };
