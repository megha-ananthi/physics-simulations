/*
 * Bend the paper — the incident ray, the normal and the reflected ray lie in the same plane.
 * The reflected beam runs over a part of the chart paper that sticks out beyond the table.
 * Bend that part down and the bright streak on it disappears.
 */
import { createLab, THREE, round, rad } from '../shared/lab.js';
import { std } from '../shared/props.js';
import { Streaks, makeRig, makeStripMirror, pencil, pencilDashed } from '../shared/beams.js';

const EDGE = 16, FLAP = 22;
const lab = createLab({
    title: 'Bend the Paper', icon: '📄',
    tagline: 'The reflected beam runs onto a part of the paper that sticks out over the edge of the table. <b>Bend that part down. Can you still see the beam on it?</b>',
    hint: 'Use the slider to bend the paper. Drag the background to look from the side.',
    fov: 36, camera: { pos: [-58, 30, 70], target: [-16, -3, 10] }, maxPolar: Math.PI * 0.62, maxDistance: 240
});
// a table whose front edge is at z = EDGE
const wood = std(0xD9B88F, { roughness: 0.85 });
const top = new THREE.Mesh(new THREE.BoxGeometry(200, 4, 130), wood);
top.position.set(-10, -2.14, EDGE - 65); top.receiveShadow = true;
const legGeo = new THREE.BoxGeometry(5, 60, 5);
[[-100, EDGE - 5], [80, EDGE - 5]].forEach(([x, z]) => { const l = new THREE.Mesh(legGeo, wood); l.position.set(x, -34, z); lab.scene.add(l); });
const floor = new THREE.Mesh(new THREE.PlaneGeometry(600, 600), std(0xA9B4C6, { roughness: 1 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -64; floor.receiveShadow = true;
lab.scene.add(top, floor);

// chart paper: a flat part on the table and a flap that sticks out and can bend down
const paperMat = std(0xF6F3EA, { roughness: 0.95, side: THREE.DoubleSide });
const flat = new THREE.Mesh(new THREE.BoxGeometry(70, 0.14, 46), paperMat);
flat.position.set(-18, -0.07, EDGE - 23); flat.receiveShadow = true;
const hinge = new THREE.Group(); hinge.position.set(-18, 0, EDGE);
const flap = new THREE.Mesh(new THREE.BoxGeometry(70, 0.14, FLAP), paperMat);
flap.position.set(0, -0.07, FLAP / 2);
hinge.add(flap);
lab.scene.add(flat, hinge);
lab.label('Edge of the table', '', lab.scene, [26, 1, EDGE]);

const mirror = makeStripMirror(Infinity, 16, 7.5, 0);
lab.scene.add(mirror.group);
lab.label('Plane mirror', 'keep', mirror.group, [0.5, 9.5, 0]);
const rig = makeRig();
lab.scene.add(rig.group);
rig.setSlits([0], 0.55);
const streaks = new Streaks(lab.scene);
const flapStreaks = new Streaks(hinge);         // the part of the streak that lies on the flap moves with it
const pNormal = pencilDashed(lab.scene, 0x37474F);
const plane = new THREE.Mesh(new THREE.PlaneGeometry(74, 62), new THREE.MeshBasicMaterial({ color: 0xFF7043, transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide }));
plane.material.userData.stencilRole = 'none';
plane.rotation.x = -Math.PI / 2; plane.position.set(-18, 1.3, EDGE - 9); plane.renderOrder = 6;
lab.scene.add(plane);
const planeLbl = lab.label('One flat plane holds the incident ray, the normal and the reflected ray', 'amber', plane, [0, -20, 0]);

const state = { i: 42, bend: 0, plane: false, normal: true, air: false };
const ui = lab.ui;
const c1 = ui.card('Paper');
const bendS = ui.slider(c1, { label: 'Bend the part that sticks out', min: 0, max: 90, step: 1, value: 0, format: v => v + '°', onInput: v => { state.bend = v; apply(); } });
const row = document.createElement('div'); row.className = 'btn-row'; c1.appendChild(row);
[['Flat', 0], ['Bent a little', 20], ['Bent right down', 90]].forEach(([t, v]) => { const b = document.createElement('button'); b.type = 'button'; b.className = 'btn'; b.textContent = t; row.appendChild(b); b.addEventListener('click', () => bendS.set(v)); });
const angS = ui.slider(c1, { label: 'Turn the torch', min: 30, max: 60, step: 1, value: state.i, format: v => v + '° from the normal', onInput: v => { state.i = v; apply(); } });
const c2 = ui.card('Show');
const norT = ui.toggle(c2, { label: 'The normal', value: true, onChange: v => { state.normal = v; apply(); } });
const airT = ui.toggle(c2, { label: 'Where the light really goes', value: false, onChange: v => { state.air = v; apply(); } });
const plT = ui.toggle(c2, { label: 'The plane of the rays', value: false, onChange: v => { state.plane = v; apply(); } });
ui.note(c2, 'You see a beam only where it touches the paper. In clear air a beam is invisible.');

lab.hud.row('bend', 'Paper bent by');
lab.hud.row('seen', 'Beam on the bent part', { wide: true });

function apply() {
    const a = rad(state.i), L = 30;
    const S = { x: -L * Math.cos(a), z: -L * Math.sin(a) }, O = { x: 0, z: 0 };
    rig.group.position.set(S.x, 0, S.z); rig.group.rotation.y = -a;
    const tE = EDGE / Math.sin(a), tEnd = (EDGE + FLAP) / Math.sin(a);
    const E = { x: -tE * Math.cos(a), z: EDGE }, End = { x: -tEnd * Math.cos(a), z: EDGE + FLAP };
    hinge.rotation.x = rad(state.bend);
    streaks.begin();
    streaks.add(S, O); streaks.add(O, E);
    if (state.air && state.bend > 0) streaks.air(E, End, 0.14);
    streaks.end();
    flapStreaks.begin();
    const vis = Math.max(0, 1 - state.bend / 4);          // the thin sheet of light leaves the paper as soon as it bends
    if (vis > 0) flapStreaks.add({ x: E.x + 18, z: 0 }, { x: End.x + 18, z: FLAP }, { dim: vis < 1, sheet: state.bend === 0 });
    flapStreaks.end();
    pNormal.visible = state.normal; pNormal.userData.set(O, { x: -24, z: 0 }, 0.14, 0.18);
    plane.visible = state.plane; planeLbl.userData.show = state.plane;
    lab.hud.set('bend', state.bend + '°');
    lab.hud.set('seen', state.bend === 0 ? 'Visible' : (vis > 0 ? 'Fading' : 'Not visible'), state.bend === 0 ? 'good' : (vis > 0 ? '' : 'bad'));
}

lab.addView('three', '🧊 3D view', [-58, 30, 70], [-16, -3, 10]);
lab.addView('edge', '↔ Along the table edge', [-92, 4, EDGE + 6], [-10, -2, EDGE - 2]);
lab.addView('top', '⬇ From above', [-17.99, 96, 2], [-18, 0, 2]);

lab.below.steps('Try this', [
    'With the paper <b>flat</b>, follow the reflected beam. It runs right across the part that sticks out.',
    'Bend that part down a little. What happens to the beam on it?',
    'Make the paper flat again. Does the beam come back?',
    'Switch on <b>Where the light really goes</b> and <b>The plane of the rays</b>. Use the view <b>Along the table edge</b>.'
]);
lab.below.card('What you find', `
<p>When the paper is flat, the reflected beam is seen on the part that sticks out. When that part is bent, the beam is <b>no longer seen on it</b>. Flatten the paper and the beam returns.</p>
<p>Bending the paper makes a new plane. The reflected beam does not follow the paper into the new plane. It stays in the plane of the incident beam.</p>
<p><b>Second law of reflection:</b> the incident ray, the normal to the mirror at the point of incidence, and the reflected ray all lie in the <b>same plane</b>.</p>`);
const qc = lab.below.card('Check yourself', '');
lab.below.question(qc, 'The paper is bent and the beam on the bent part disappears. Where did the light go?', [
    { label: 'It stopped at the edge', why: 'Light keeps travelling in a straight line.' },
    { label: 'It goes straight on, above the bent paper', right: true, why: 'Yes. It stays in the same plane as the incident ray and the normal, so it no longer touches the bent paper.' },
    { label: 'It bent down with the paper', why: 'Then you would still see it on the paper.' }]);

lab.start();
apply();
window.PLANE = { lab, state, apply, bendS, angS, norT, airT, plT };
