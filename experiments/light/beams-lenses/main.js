/*
 * Parallel beams through lenses — several thin parallel beams pass through a flat glass plate,
 * a convex lens and a concave lens. Which one converges the beams? Which one diverges them?
 */
import { createLab, THREE, round, rad } from '../shared/lab.js';
import { makeTable, makePaper, std, glass, lensBodyGeometry } from '../shared/props.js';
import { Streaks, makeRig } from '../shared/beams.js';
import { refractThinLens2D } from '../shared/optics.js';

const lab = createLab({
    title: 'Parallel Beams through Lenses', icon: '🔦',
    tagline: 'Stand a glass plate, a convex lens and a concave lens between two books, one at a time, and send <b>parallel beams</b> through. What happens to the beams on the other side?',
    hint: 'Choose what to put between the books. “From above” gives the clearest picture.',
    fov: 36, camera: { pos: [-30, 48, 58], target: [2, 0, 0] }, maxDistance: 240
});
lab.scene.add(makeTable({ y: -0.12, w: 220, d: 160 }));
lab.scene.add(makePaper(110, 70, -0.12, 0xF6F3EA));

const AP = 9;
// two identical books hold the lens upright
[-1, 1].forEach(s => {
    const book = new THREE.Mesh(new THREE.BoxGeometry(9, 5.4, 13), std(s < 0 ? 0x2E7D32 : 0x1565C0));
    book.position.set(0, 2.7, s * (AP + 6.6)); book.castShadow = true;
    const pages = new THREE.Mesh(new THREE.BoxGeometry(8.6, 4.6, 12.6), std(0xFAFAFA));
    pages.position.set(0.25, 2.7, s * (AP + 6.6) - s * 0.25);
    lab.scene.add(book, pages);
});
const body = new THREE.Mesh(new THREE.BufferGeometry(), glass(0x8FD0F5, 0.42));
body.position.y = AP - 3.2;          // the lower part sits in the gap between the books
lab.scene.add(body);
const tag = lab.label('Convex lens', 'big keep', lab.scene, [0, 18.5, 0]);
const rig = makeRig({ combWidth: 15 });
lab.scene.add(rig.group);
const streaks = new Streaks(lab.scene);
const marks = new THREE.Group(); lab.scene.add(marks);
const lblF = lab.label('The beams meet here', 'amber', marks);

const NAMES = { plate: 'Flat glass plate', convex: 'Convex lens', concave: 'Concave lens' };
const state = { shape: 'convex', f: 16, n: 5, back: true };
const ui = lab.ui;
const c1 = ui.card('Between the books');
const shapeSeg = ui.seg(c1, { value: 'convex', options: [{ value: 'plate', label: 'Glass plate' }, { value: 'convex', label: 'Convex lens' }, { value: 'concave', label: 'Concave lens' }], onChange: v => { state.shape = v; apply(); } });
const fS = ui.slider(c1, { label: 'How strongly it is curved', min: 10, max: 32, step: 1, value: state.f, format: v => 'focus at ' + v + ' cm', onInput: v => { state.f = v; apply(); } });
const c2 = ui.card('Beams');
const nS = ui.slider(c2, { label: 'Open slits of the comb', min: 1, max: 7, step: 1, value: state.n, format: v => v + (v === 1 ? ' beam' : ' beams'), onInput: v => { state.n = v; apply(); } });
const backT = ui.toggle(c2, { label: 'Trace diverging beams backwards', value: true, onChange: v => { state.back = v; apply(); } });
ui.note(c2, 'The beam through the very middle of a lens goes straight on. The beams near the edge are bent the most.');

lab.hud.row('lens', 'In the path');
lab.hud.row('res', 'Beams on the other side', { wide: true });

function apply() {
    const shape = state.shape;
    const f = shape === 'plate' ? Infinity : (shape === 'convex' ? state.f : -state.f);
    body.geometry.dispose();
    body.geometry = lensBodyGeometry(shape, AP, 16 + state.f);
    tag.setText(NAMES[shape]); fS.show(shape !== 'plate');
    const X0 = -42;
    rig.group.position.set(X0, 0, 0);
    const gap = 2.3, zs = [];
    for (let k = 0; k < state.n; k++) zs.push((k - (state.n - 1) / 2) * gap);
    rig.setSlits(zs, 0.5);
    streaks.begin();
    zs.forEach(z => {
        streaks.add({ x: X0, z }, { x: 0, z });
        const d = refractThinLens2D(f, z, 1, 0);
        streaks.add({ x: 0, z }, { x: d.x * 52, z: z + d.y * 52 });
        if (state.back && shape === 'concave' && Math.abs(z) > 0.01) streaks.add({ x: 0, z }, { x: -d.x * state.f * 1.2, z: z - d.y * state.f * 1.2 }, { virtual: true });
    });
    streaks.end();
    lblF.userData.show = shape !== 'plate' && state.n > 1;
    lblF.position.set(f, 1, 0);
    lblF.setText(shape === 'convex' ? 'The beams meet here' : 'They seem to come from here');
    lab.hud.set('lens', NAMES[shape]);
    lab.hud.set('res', state.n < 2 ? 'Open more slits to compare' : shape === 'plate' ? 'Pass straight through' : shape === 'convex' ? 'Come together (converge)' : 'Spread out (diverge)');
}

lab.addView('three', '🧊 3D view', [-30, 48, 58], [2, 0, 0]);
lab.addView('top', '⬇ From above', [2, 112, 0.01], [2, 0, 0]);
lab.addView('low', '👁 Along the paper', [-74, 10, 24], [0, 2, 0]);

const table = lab.below.table('What you find', ['In the path of the beams', 'Beams on the other side'], { noClear: true });
table.add(['Thin flat glass plate', 'Pass through as they are']); table.add(['Convex lens', 'Converge']); table.add(['Concave lens', 'Diverge']);
lab.below.steps('Try this', [
    'Start with the <b>glass plate</b>. Do the beams change direction?',
    'Put the <b>convex lens</b> between the books. Where do the beams meet?',
    'Make the lens more strongly curved. Does the meeting point move nearer or farther?',
    'Put the <b>concave lens</b> in. Do the beams ever meet on the other side?'
]);
lab.below.card('Why?', `
<p>A lens lets light pass through, but its curved surfaces <b>bend</b> the light. A flat plate does not change the direction of the beams.</p>
<p>A <b>convex lens</b> is thicker in the middle. It bends the beams towards each other, so it is called a <b>converging lens</b>. A <b>concave lens</b> is thicker at the edges. It bends the beams away from each other, so it is called a <b>diverging lens</b>.</p>
<p><span class="badge">Enrichment</span> The point where a convex lens brings parallel beams together is its <b>focus</b>. A more strongly curved lens has its focus nearer to the lens.</p>`);
const qc = lab.below.card('Check yourself', '');
lab.below.question(qc, 'Which lens is also called a diverging lens?', [
    { label: 'Convex lens', why: 'A convex lens converges light.' },
    { label: 'Concave lens', right: true, why: 'Yes. A concave lens spreads the beams out.' }]);

lab.start();
apply();
window.LBEAMS = { lab, state, apply, shapeSeg, fS, nS, backT };
