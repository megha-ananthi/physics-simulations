/*
 * Concave or convex? — two mirrors lie on a table, shiny side up. From above they look the same.
 * Look at them from the side, at eye level, to tell them apart.
 */
import { createLab, THREE, round } from '../shared/lab.js';
import { makeTable, makeMirror, std, basic } from '../shared/props.js';

const AP = 7, DRAWF = 8.5, Y0 = 0.9;
const lab = createLab({
    title: 'Concave or Convex?', icon: '🔍',
    tagline: 'Two mirrors lie on the table with their shiny sides up. <b>Which one is concave and which one is convex?</b> Look from above, then from the side at eye level.',
    hint: 'Use the view buttons. Then choose your answer on the right.',
    fov: 34, camera: { pos: [0, 44, 50], target: [0, 1, 0] }, minDistance: 10, maxDistance: 200, maxPolar: Math.PI * 0.499
});
lab.scene.add(makeTable({ y: 0, w: 200, d: 140 }));
lab.renderer && (lab.renderer.localClippingEnabled = true);
const cut = new THREE.Plane(new THREE.Vector3(0, 0, -1), 0);          // keeps the half that is away from you

const slots = [-11, 11];
let mirrors = [], order = ['concave', 'convex'];
const groups = [new THREE.Group(), new THREE.Group()];
groups.forEach((g, k) => { g.position.set(slots[k], 0, 0); lab.scene.add(g); });
const tags = groups.map((g, k) => lab.label(k === 0 ? 'Mirror A' : 'Mirror B', 'big keep', g, [0, 6.5, 0]));
const spheres = groups.map(g => {
    const s = new THREE.Mesh(new THREE.SphereGeometry(2 * DRAWF, 40, 28), new THREE.MeshBasicMaterial({ color: 0x5C6BC0, wireframe: true, transparent: true, opacity: 0.22, depthWrite: false }));
    s.material.userData.stencilRole = 'none'; s.visible = false; g.add(s); return s;
});
const rulers = groups.map(g => { const r = new THREE.Mesh(new THREE.BoxGeometry(2 * AP + 5, 0.25, 2.2), std(0xFFCA28)); r.visible = false; r.castShadow = true; g.add(r); return r; });
const marbles = groups.map(g => { const m = new THREE.Mesh(new THREE.SphereGeometry(0.8, 20, 16), std(0xE53935, { roughness: 0.3 })); m.visible = false; m.castShadow = true; g.add(m); return m; });
const marbleState = [{ x: 3, v: 0, on: false }, { x: 0.4, v: 0, on: false }];

const state = { cut: false, sphere: false, ruler: false, answered: false };
function surfaceY(shape, rho) {            // height of the shiny surface above the table
    const R = 2 * DRAWF, s = R - Math.sqrt(Math.max(0, R * R - rho * rho));
    const sEdge = R - Math.sqrt(R * R - AP * AP);
    return shape === 'concave' ? Y0 + s : Y0 + sEdge - s;
}
function build() {
    mirrors.forEach((m, k) => groups[k].remove(m.group));
    mirrors = order.map((shape, k) => {
        const m = makeMirror({ shape, f: DRAWF, ap: AP, stand: false, ref: 0 });
        m.group.rotation.z = -Math.PI / 2;                       // the shiny side (-x) now faces up
        // put the lowest point of the body on the table
        const sEdge = 2 * DRAWF - Math.sqrt(4 * DRAWF * DRAWF - AP * AP);
        m.group.position.y = shape === 'concave' ? Y0 : Y0 + sEdge;
        groups[k].add(m.group);
        m.group.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.clippingPlanes = state.cut ? [cut] : []; o.material.side = THREE.DoubleSide; o.castShadow = true; } });
        const R = 2 * DRAWF;
        spheres[k].position.y = shape === 'concave' ? Y0 + R : Y0 + sEdge - R;
        rulers[k].position.set(0, (shape === 'concave' ? Y0 + sEdge : Y0 + sEdge) + 0.14, 0);
        rulers[k].rotation.z = shape === 'convex' ? 0.09 : 0;    // on the bulge the ruler rocks
        return m;
    });
    apply();
}
function apply() {
    spheres.forEach(s => { s.visible = state.sphere; });
    rulers.forEach(r => { r.visible = state.ruler; });
    mirrors.forEach(m => m.group.traverse(o => { if (o.isMesh) o.material.clippingPlanes = state.cut ? [cut] : []; }));
    lab.hud.set('a', state.answered ? (order[0] === 'concave' ? 'Concave' : 'Convex') : '?');
    lab.hud.set('b', state.answered ? (order[1] === 'concave' ? 'Concave' : 'Convex') : '?');
    tags[0].setText('Mirror A' + (state.answered ? ': ' + order[0] : ''));
    tags[1].setText('Mirror B' + (state.answered ? ': ' + order[1] : ''));
}
lab.hud.row('a', 'Mirror A');
lab.hud.row('b', 'Mirror B');

const ui = lab.ui;
const c1 = ui.card('Your answer');
const fb = ui.note(c1, 'Look from the side first.');
const answer = pick => {
    state.answered = true;
    const right = order[pick] === 'concave';
    fb.innerHTML = right ? '<b style="color:var(--good)">✓ Correct.</b> Its surface dips in. The other one bulges out: it is convex.' : '<b style="color:var(--bad)">✗ Not this one.</b> This surface bulges out: it is convex. The other one dips in.';
    apply();
};
ui.button(c1, { label: 'Mirror A is the concave one', onClick: () => answer(0) });
ui.button(c1, { label: 'Mirror B is the concave one', onClick: () => answer(1) });
ui.button(c1, { label: '🔀 Shuffle the mirrors and try again', onClick: () => { order = Math.random() < 0.5 ? ['concave', 'convex'] : ['convex', 'concave']; state.answered = false; fb.textContent = 'Look from the side first.'; marbleState.forEach(s => { s.on = false; }); build(); } });
const c2 = ui.card('Helpers');
ui.toggle(c2, { label: 'Lay a ruler across', value: false, onChange: v => { state.ruler = v; apply(); } });
ui.button(c2, { label: '🔴 Put a marble on each mirror', onClick: () => { marbleState[0] = { x: 3.2, v: 0, on: true }; marbleState[1] = { x: 0.5, v: 0, on: true }; } });
ui.toggle(c2, { label: 'Cut the mirrors in half', value: false, onChange: v => { state.cut = v; apply(); } });
ui.toggle(c2, { label: 'Show the hollow sphere each is part of', value: false, onChange: v => { state.sphere = v; apply(); } });

lab.onFrame(dt => {
    marbleState.forEach((s, k) => {
        const m = marbles[k]; m.visible = s.on; if (!s.on) return;
        const shape = order[k], R = 2 * DRAWF;
        // a ball on a bowl rolls to the middle; on a dome it rolls off
        const acc = (shape === 'concave' ? -1 : 1) * 60 * (s.x / R);
        s.v += acc * dt; s.v *= shape === 'concave' ? (1 - 1.6 * dt) : 1; s.x += s.v * dt;
        if (Math.abs(s.x) < AP) m.position.set(s.x, surfaceY(shape, Math.abs(s.x)) + 0.8, 0);
        else { const over = Math.abs(s.x) - AP; m.position.set(Math.sign(s.x) * Math.min(AP + 6, AP + over), Math.max(0.8, surfaceY(shape, AP) + 0.8 - over * 1.5), 0); if (over > 6) s.v = 0; }
    });
});

lab.addView('top', '⬇ From above', [0, 58, 0.01], [0, 0, 0]);
lab.addView('eye', '👁 From the side, at eye level', [0, 1.6, 52], [0, 1.6, 0]);
lab.addView('three', '🧊 3D view', [0, 30, 50], [0, 1, 0]);

lab.below.steps('Try this', [
    'Look <b>from above</b>. Can you tell which mirror is concave?',
    'Now look <b>from the side, at eye level</b>. One mirror bulges up above its rim. The other does not.',
    'Lay a ruler across each mirror, or put a marble on each. What happens?',
    'Choose your answer. Then <b>shuffle</b> and try again.'
]);
lab.below.card('How to tell them apart', `
<p>A spherical mirror whose reflecting surface curves <b>inwards</b> is a <b>concave mirror</b>. A spherical mirror whose reflecting surface curves <b>outwards</b> is a <b>convex mirror</b>.</p>
<p>From the side, at eye level, the surface of the convex mirror rises above its rim like a low dome. The surface of the concave mirror dips below its rim like a shallow bowl. A marble rolls to the middle of the bowl and rolls off the dome.</p>
<p>A spherical mirror is shaped like a part of a hollow sphere. Real mirrors are made by grinding and polishing a flat piece of glass into a curve and coating it with a thin shiny layer.</p>`);

lab.start();
build();
lab.goView('three', true);
window.SIDE = { lab, state, build, apply, answer, get order() { return order; }, set order(v) { order = v; }, marbleState };
