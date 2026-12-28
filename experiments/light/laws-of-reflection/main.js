/*
 * The laws of reflection — a thin beam from a torch and a comb falls on a plane mirror.
 * Measure the angle of incidence and the angle of reflection with a protractor.
 */
import { createLab, THREE, clamp, round, rad, deg } from '../shared/lab.js';
import { makeTable, makePaper, makeProtractor } from '../shared/props.js';
import { Streaks, makeRig, makeStripMirror, makeArc, pencil, pencilDashed } from '../shared/beams.js';
import { ImageClone } from '../shared/imaging.js';

const lab = createLab({
    title: 'The Laws of Reflection', icon: '📐',
    tagline: 'A thin beam of light falls on a plane mirror. Turn the torch and <b>read both angles on the protractor</b>. What do you notice?',
    hint: 'Drag the torch around the mirror, or use the slider. Use “From above” to read the protractor.',
    fov: 36, camera: { pos: [-44, 40, 46], target: [-9, 0, 0] }, maxDistance: 220, minDistance: 10
});
lab.scene.add(makeTable({ y: -0.12, w: 200, d: 150 }));
lab.scene.add(makePaper(74, 64, -0.12, 0xF6F3EA));
lab.scene.children[lab.scene.children.length - 1].position.x = -18;

const mirror = makeStripMirror(Infinity, 18, 7.5, 1);
lab.scene.add(mirror.group);
const rig = makeRig();
lab.scene.add(rig.group);
rig.setSlits([0], 0.55);
const reflection = new ImageClone({ source: rig.group, kind: 'mirror', ref: 1 });
lab.imageScene.add(reflection.group);

const streaks = new Streaks(lab.scene);
const protractor = makeProtractor(12, 2048);
protractor.position.y = 0.22;
lab.scene.add(protractor);

const drawn = new THREE.Group(); lab.scene.add(drawn);
const pIn = pencil(drawn, 0x1A237E), pOut = pencil(drawn, 0x1A237E), pNormal = pencilDashed(drawn, 0x37474F);
const arcI = makeArc(0xE53935), arcR = makeArc(0x1E88E5);
lab.scene.add(arcI, arcR);
const O = new THREE.Group(); lab.scene.add(O);
const lblO = lab.label('O', 'pt', O, [1.2, 0.5, 0]);
const lblN = lab.label('Normal', '', O, [-23, 0.5, 0]);
const anchorI = new THREE.Group(), anchorR = new THREE.Group(), anchorIn = new THREE.Group(), anchorOut = new THREE.Group();
lab.scene.add(anchorI, anchorR, anchorIn, anchorOut);
const lblI = lab.label('i', 'red', anchorI), lblR = lab.label('r', 'blue', anchorR);
const lblIn = lab.label('Incident ray', 'red', anchorIn), lblOut = lab.label('Reflected ray', 'blue', anchorOut);
lab.label('Plane mirror', 'keep', mirror.group, [0.5, 9.5, 0]);

const L = 30, L2 = 34;
const state = { i: 35, on: true, protractor: true, pencil: true, normal: true, hide: false };

/* ---------------------------------------------------------------- controls */
const ui = lab.ui;
const c1 = ui.card('Torch');
const angS = ui.slider(c1, { label: 'Turn the torch', min: 0, max: 75, step: 1, value: state.i, format: v => v + '° from the normal', onInput: v => { state.i = v; apply(); } });
const onT = ui.toggle(c1, { label: 'Torch on', value: true, onChange: v => { state.on = v; apply(); } });
ui.button(c1, { label: '✎ Record both angles in the table', primary: true, onClick: record });
const c2 = ui.card('Draw and measure');
const proT = ui.toggle(c2, { label: 'Protractor', value: true, onChange: v => { state.protractor = v; apply(); } });
const penT = ui.toggle(c2, { label: 'Draw the rays with a pencil', value: true, onChange: v => { state.pencil = v; apply(); } });
const norT = ui.toggle(c2, { label: 'Draw the normal', value: true, onChange: v => { state.normal = v; apply(); } });
const hideT = ui.toggle(c2, { label: 'Hide the answers (measure yourself)', value: false, onChange: v => { state.hide = v; document.body.classList.toggle('answers-off', v); apply(); } });
ui.note(c2, 'How to read it: the centre of the protractor is at O and its straight edge lies along the mirror, so the <b>normal is at 90°</b>. An angle is the difference between the reading of the ray and 90°.');

lab.hud.row('scaleIn', 'Incident ray at');
lab.hud.row('scaleN', 'Normal at');
lab.hud.row('scaleOut', 'Reflected ray at');
lab.hud.row('i', 'Angle of incidence i', { secret: true });
lab.hud.row('r', 'Angle of reflection r', { secret: true });

function apply() {
    const a = rad(state.i);
    const S = { x: -L * Math.cos(a), z: -L * Math.sin(a) }, R = { x: -L2 * Math.cos(a), z: L2 * Math.sin(a) }, O0 = { x: 0, z: 0 };
    rig.group.position.set(S.x, 0, S.z); rig.group.rotation.y = -a;
    rig.torch.userData.glass.color.set(state.on ? 0xFFF59D : 0x9E9E9E);
    rig.group.children[rig.group.children.length - 1].visible = state.on;
    streaks.begin();
    if (state.on) { streaks.add(S, O0); streaks.add(O0, R); }
    streaks.end();
    reflection.update(mirror.group, Infinity);
    protractor.visible = state.protractor;
    drawn.visible = true;
    pIn.visible = pOut.visible = state.pencil; pNormal.visible = state.normal;
    pIn.userData.set(S, O0, 0.16, 0.18); pOut.userData.set(O0, R, 0.16, 0.18); pNormal.userData.set(O0, { x: -24, z: 0 }, 0.14, 0.18);
    const showArcs = state.normal && state.pencil && state.i >= 4 && !state.hide;
    arcI.visible = arcR.visible = showArcs;
    if (showArcs) { arcI.userData.set(5.2, 7.2, Math.PI, Math.PI + a, 0.2); arcR.userData.set(5.2, 7.2, Math.PI - a, Math.PI, 0.2); }
    const mid = (r, ang) => [r * Math.cos(ang), 0.6, r * Math.sin(ang)];
    anchorI.position.fromArray(mid(9.2, Math.PI + a / 2)); anchorR.position.fromArray(mid(9.2, Math.PI - a / 2));
    anchorIn.position.fromArray(mid(21, Math.PI + a)); anchorOut.position.fromArray(mid(25, Math.PI - a));
    lblI.userData.show = lblR.userData.show = showArcs;
    lblI.setText('i = ' + state.i + '°'); lblR.setText('r = ' + state.i + '°');
    lblIn.userData.show = lblOut.userData.show = state.on;
    lblN.userData.show = state.normal;
    lab.hud.set('scaleIn', state.on ? (90 + state.i) + '° (black numbers)' : '—');
    lab.hud.set('scaleN', '90°');
    lab.hud.set('scaleOut', state.on ? (90 - state.i) + '° (black numbers)' : '—');
    lab.hud.set('i', state.on ? state.i + '°' : '—');
    lab.hud.set('r', state.on ? state.i + '°' : '—');
}

/* drag the torch around O */
lab.draggable(rig.group, {
    plane: () => new THREE.Plane(new THREE.Vector3(0, 1, 0), -1.5),
    onDrag: p => { if (p.x < -2) angS.set(clamp(Math.round(deg(Math.atan2(-p.z, -p.x))), 0, 75)); }
});

lab.addView('three', '🧊 3D view', [-44, 40, 46], [-9, 0, 0]);
lab.addView('top', '⬇ From above', [-8.99, 78, 0], [-9, 0, 0]);
lab.addView('zoom', '🔍 Read the protractor', [-6.49, 40, 0], [-6.5, 0, 0]);
lab.addView('mirror', '👁 Look into the mirror', [-44, 15, 22], [0, 2, 0]);

const table = lab.below.table('Your readings', ['No.', 'Angle of incidence (i)', 'Angle of reflection (r)'],
    { max: 10, intro: 'Turn the torch to a new angle and press <b>Record both angles in the table</b>. Take at least four readings.' });
let count = 0;
function record() {
    if (!state.on) { lab.toast('Switch the torch on first.'); return; }
    table.add([++count, state.i + '°', state.i + '°']);
    lab.toast(table.rows.length >= 3 ? 'Look at your table: i and r are equal every time.' : 'Recorded. Now try another angle.');
}

lab.below.steps('Try this', [
    'The comb is covered with black paper except <b>one slit</b>, so only one thin beam comes out.',
    'Look at the beam on the paper. Where does it hit the mirror? Where does it go after that?',
    'Go to <b>Read the protractor</b>. Read where the incident ray and the reflected ray cross the scale.',
    'Turn the torch and record the two angles for four different positions.',
    'Send the beam straight along the normal (0°). Where does the reflected beam go?'
]);
lab.below.card('What you find', `
<p><b>The angle of incidence is always equal to the angle of reflection:</b> i = r. This is the first law of reflection.</p>
<p>The <b>incident ray</b> is the ray that falls on the mirror. The <b>reflected ray</b> is the ray that comes back. The <b>normal</b> is a line at 90° to the mirror at the point O where the ray strikes. Both angles are measured <b>from the normal</b>, not from the mirror.</p>
<p>If the beam falls along the normal, both angles are 0° and the beam comes straight back.</p>`);
const qc = lab.below.card('Check yourself', '');
lab.below.question(qc, 'A ray makes an angle of 30° with the MIRROR. What is the angle of reflection?', [
    { label: '30°', why: 'Careful: 30° is measured from the mirror. Angles are measured from the normal.' },
    { label: '60°', right: true, why: 'Yes. The angle with the normal is 90° − 30° = 60°, so i = r = 60°.' },
    { label: '90°', why: 'Find the angle with the normal first: 90° − 30°.' }]);
lab.below.question(qc, 'The angle between the incident ray and the reflected ray is 80°. What is the angle of incidence?', [
    { label: '80°', why: 'That is i + r together.' },
    { label: '40°', right: true, why: 'Yes. i + r = 80° and i = r, so each is 40°.' },
    { label: '10°', why: 'i + r = 80° and i = r.' }]);

lab.start();
apply();
window.LAWS = { lab, state, apply, angS, onT, proT, penT, norT, hideT, table, record };
