/*
 * Parallel beams on mirrors — several thin parallel beams fall on a plane, a concave and a
 * convex mirror. Do the reflected beams stay parallel, come together, or spread out?
 */
import { createLab, THREE, round, rad } from '../shared/lab.js';
import { makeTable, makePaper } from '../shared/props.js';
import { Streaks, makeRig, makeStripMirror, pencilDashed } from '../shared/beams.js';
import { reflectFromMirror2D } from '../shared/optics.js';

const lab = createLab({
    title: 'Parallel Beams on Mirrors', icon: '🔦',
    tagline: 'Leave several slits of the comb open to get <b>parallel beams</b>. Let them fall on each mirror. Do the reflected beams stay parallel, <b>converge</b> or <b>diverge</b>?',
    hint: 'Choose a mirror. Turn the torch with the slider. “From above” gives the clearest picture.',
    fov: 36, camera: { pos: [-52, 46, 44], target: [-14, 0, 0] }, maxDistance: 240
});
lab.scene.add(makeTable({ y: -0.12, w: 220, d: 160 }));
const paper = makePaper(96, 70, -0.12, 0xF6F3EA); paper.position.x = -26; lab.scene.add(paper);

const W = 20;
let mirror = null;
const holder = new THREE.Group(); lab.scene.add(holder);
const tag = lab.label('Concave mirror', 'big keep', holder, [1, 10.5, 0]);
const rig = makeRig({ combWidth: 15 });
lab.scene.add(rig.group);
const streaks = new Streaks(lab.scene);
const normals = new THREE.Group(); lab.scene.add(normals);
const nLines = [];
const marks = new THREE.Group(); lab.scene.add(marks);
const lblF = lab.label('F: the beams meet here', 'amber', marks);
const lblC = lab.label('C', 'pt', marks);

const NAMES = { plane: 'Plane mirror', concave: 'Concave mirror', convex: 'Convex mirror' };
const state = { shape: 'concave', f: 14, n: 5, tilt: 10, normals: false, back: true };

const ui = lab.ui;
const c1 = ui.card('Mirror');
const shapeSeg = ui.seg(c1, { value: 'concave', options: [{ value: 'plane', label: 'Plane' }, { value: 'concave', label: 'Concave' }, { value: 'convex', label: 'Convex' }], onChange: v => { state.shape = v; build(); apply(); } });
const fS = ui.slider(c1, { label: 'How strongly it is curved', min: 9, max: 30, step: 1, value: state.f, format: v => 'focus at ' + v + ' cm', onInput: v => { state.f = v; build(); apply(); } });
const c2 = ui.card('Beams');
const nS = ui.slider(c2, { label: 'Open slits of the comb', min: 1, max: 7, step: 1, value: state.n, format: v => v + (v === 1 ? ' beam' : ' beams'), onInput: v => { state.n = v; apply(); } });
const tS = ui.slider(c2, { label: 'Turn the torch', min: -25, max: 25, step: 1, value: 10, format: v => v + '°', onInput: v => { state.tilt = v; apply(); } });
const c3 = ui.card('Show');
const norT = ui.toggle(c3, { label: 'The normal for each beam', value: false, onChange: v => { state.normals = v; apply(); } });
const backT = ui.toggle(c3, { label: 'Trace diverging beams backwards', value: true, onChange: v => { state.back = v; apply(); } });
ui.note(c3, 'Every beam obeys the laws of reflection. The beams leave in different directions only because the <b>normal points a different way</b> at each point of a curved mirror.');

lab.hud.row('mirror', 'Mirror');
lab.hud.row('res', 'Reflected beams', { wide: true });

function fSigned() { return state.shape === 'plane' ? Infinity : (state.shape === 'concave' ? -state.f : state.f); }
function build() {
    if (mirror) { holder.remove(mirror.group); }
    mirror = makeStripMirror(fSigned(), W, 7.5, 0);
    holder.add(mirror.group);
    tag.setText(NAMES[state.shape]);
    fS.show(state.shape !== 'plane');
}
function apply() {
    const f = fSigned(), a = rad(state.tilt), D = 40;
    const dir = { x: Math.cos(a), z: Math.sin(a) };
    const C0 = { x: -D * dir.x, z: -D * dir.z };            // centre of the comb
    rig.group.position.set(C0.x, 0, C0.z); rig.group.rotation.y = -a;
    const gap = 2.4, zs = [];
    for (let k = 0; k < state.n; k++) zs.push((k - (state.n - 1) / 2) * gap);
    rig.setSlits(zs, 0.5);
    streaks.begin();
    let ni = 0;
    zs.forEach(s => {
        const o = { x: C0.x - s * dir.z, z: C0.z + s * dir.x };      // slit position (the comb is across the beam)
        const hit = reflectFromMirror2D(f, W / 2 - 0.3, o.x, o.z, dir.x, dir.z);
        if (!hit) { streaks.add(o, { x: o.x + dir.x * 70, z: o.z + dir.z * 70 }); return; }
        const h = { x: hit.hit.x, z: hit.hit.y }, r = { x: hit.dir.x, z: hit.dir.y };
        streaks.add(o, h);
        streaks.add(h, { x: h.x + r.x * 46, z: h.z + r.z * 46 });
        if (state.back && state.shape === 'convex') streaks.add(h, { x: h.x - r.x * (state.f * 1.25), z: h.z - r.z * (state.f * 1.25) }, { virtual: true });
        if (state.normals) {
            let nl = nLines[ni]; if (!nl) { nl = pencilDashed(normals, 0x37474F); nLines[ni] = nl; } ni++;
            nl.visible = true;
            const nx = hit.normal.x, nz = hit.normal.y, len = isFinite(f) ? Math.min(2 * state.f, 34) : 12;
            nl.userData.set(h, { x: h.x + nx * len, z: h.z + nz * len }, 0.12, 0.17);
        }
    });
    streaks.end();
    for (let k = ni; k < nLines.length; k++) nLines[k].visible = false;
    normals.visible = state.normals;
    // F and C
    const curved = isFinite(f);
    lblF.userData.show = curved && state.n > 1; lblC.userData.show = curved && state.normals;
    lblF.position.set(f * Math.cos(a) * (f < 0 ? 1 : 1), 1, f * Math.sin(a));
    lblF.setText(f < 0 ? 'The beams meet here' : 'They seem to come from here');
    lblC.position.set(2 * f, 1, 0);
    lab.hud.set('mirror', NAMES[state.shape]);
    lab.hud.set('res', state.n < 2 ? 'Open more slits to compare' : state.shape === 'plane' ? 'Stay parallel' : state.shape === 'concave' ? 'Come together (converge)' : 'Spread out (diverge)');
}

lab.addView('three', '🧊 3D view', [-52, 46, 44], [-14, 0, 0]);
lab.addView('top', '⬇ From above', [-18, 104, 0.01], [-18, 0, 0]);
lab.addView('low', '👁 Along the paper', [-70, 9, 26], [-8, 0, 0]);

const table = lab.below.table('What you find', ['Mirror', 'Reflected beams'], { noClear: true });
table.add(['Plane mirror', 'Stay parallel']); table.add(['Concave mirror', 'Come closer: they converge']); table.add(['Convex mirror', 'Spread out: they diverge']);
lab.below.steps('Try this', [
    'Start with the <b>plane</b> mirror and 5 beams. Turn the torch a little. Are the reflected beams still parallel?',
    'Change to the <b>concave</b> mirror. Where do the reflected beams meet?',
    'Change to the <b>convex</b> mirror. Do the beams ever meet? From where do they seem to come?',
    'Switch on <b>The normal for each beam</b>. Check that each beam makes equal angles with its own normal.'
]);
lab.below.card('Why?', `
<p>The laws of reflection hold for <b>all</b> mirrors: plane, concave and convex. Each beam is reflected so that the angle of incidence equals the angle of reflection.</p>
<p>On a plane mirror all the normals are parallel, so parallel beams stay parallel. On a curved mirror the normal points in a different direction at each point. That is why a <b>concave mirror converges</b> a parallel beam and a <b>convex mirror diverges</b> it.</p>
<p><span class="badge">Enrichment</span> The point where a concave mirror brings parallel beams together is called its <b>focus</b> (F). Every normal of a spherical mirror passes through its centre of curvature (C).</p>`);
const qc = lab.below.card('Check yourself', '');
lab.below.question(qc, 'Which mirror can be used to collect sunlight at one point?', [
    { label: 'Plane', why: 'A plane mirror keeps the beams parallel.' },
    { label: 'Concave', right: true, why: 'Yes. A concave mirror converges parallel beams to one point.' },
    { label: 'Convex', why: 'A convex mirror spreads the beams out.' }]);

lab.start();
build(); apply();
window.BEAMS = { lab, state, apply, build, shapeSeg, fS, nS, tS, norT, backT };
