/*
 * Your face in a spoon — the inner side of a shiny spoon is curved inwards (like a concave
 * mirror), the outer side bulges outwards (like a convex mirror). Look into both.
 */
import { createLab, THREE, round } from '../shared/lab.js';
import { makeTable, std, basic, capGeometry, mirrorMatcap } from '../shared/props.js';
import { faceMat } from '../shared/lab.js';
import { ImageClone } from '../shared/imaging.js';
import { describeImage, mirrorSurfaceX } from '../shared/optics.js';

const FS = 2.4, RY = 3.3, RZ = 2.3, HEAD = 8.5;
const lab = createLab({
    title: 'Your Face in a Spoon', icon: '🥄',
    tagline: 'A shiny steel spoon is a curved mirror. Look into its <b>inner</b> side, then turn it and look into its <b>outer</b> side. Move it away from your face. How does your image change?',
    hint: 'Use “Through your eyes” to see what the child sees.',
    fov: 30, camera: { pos: [-30, 8, 58], target: [-12, 0, 0] }, minDistance: 6, maxDistance: 200, shadowRange: 70
});
lab.scene.add(makeTable({ y: -22 }));

/* the spoon: bowl + handle. Pole of the bowl at the origin, the shiny side that is used faces -x */
const spoon = new THREE.Group(); lab.scene.add(spoon);
const face = new THREE.Mesh(new THREE.BufferGeometry(), faceMat(new THREE.MeshMatcapMaterial({ matcap: mirrorMatcap(), color: 0xF2F5FA }), 1));
const back = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshMatcapMaterial({ matcap: mirrorMatcap(), color: 0xD5DBE6, side: THREE.DoubleSide }));
const steel = std(0xC9CED6, { metalness: 0.85, roughness: 0.25 });
const handle = new THREE.Mesh(new THREE.BoxGeometry(0.28, 13, 1.25), steel); handle.position.set(0.5, -RY - 6.2, 0); handle.castShadow = true;
const neck = new THREE.Mesh(new THREE.BoxGeometry(0.3, 1.6, 1.0), steel); neck.position.set(0.3, -RY - 0.2, 0);
const hand = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 3.2), std(0xB98B5E)); hand.position.set(0.5, -RY - 13.5, 0);
const stand = new THREE.Mesh(new THREE.BoxGeometry(6, 1, 8), std(0xB98B5E)); stand.position.set(0.5, -21.5, 0);
const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.3, 0.3, 6, 10), std(0x8D6E63)); rod.position.set(0.5, -18.2, 0);
spoon.add(face, back, handle, neck, hand, stand, rod);
const tag = lab.label('Inner side', 'big keep', spoon, [0, RY + 2.2, 0]);

/* the child (the object). The face looks towards +x; the front of the nose is at x = 0 of this group. */
const child = new THREE.Group(); lab.scene.add(child);
(function buildChild() {
    const add = (g, m, x, y, z, sx, sy, sz) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); if (sx) o.scale.set(sx, sy, sz); o.castShadow = true; child.add(o); return o; };
    const skin = std(0xF2C7A0), hair = std(0x2B1B12), dark = std(0x1B1B1B), white = std(0xFFFFFF), red = std(0xD32F2F), shirt = std(0x1E88E5), pink = std(0xE57373);
    const cx = -HEAD - 0.6;
    add(new THREE.SphereGeometry(HEAD, 40, 28), skin, cx, 0, 0, 0.92, 1.08, 0.9);
    add(new THREE.SphereGeometry(HEAD * 1.03, 40, 20, 0, Math.PI * 2, 0, Math.PI * 0.52), hair, cx - 0.9, 0.9, 0, 0.94, 1.08, 0.94);
    [-1, 1].forEach(s => {
        add(new THREE.SphereGeometry(1.35, 20, 14), white, cx + HEAD * 0.78, 1.6, s * 2.9, 0.5, 1, 1);
        add(new THREE.SphereGeometry(0.72, 16, 12), dark, cx + HEAD * 0.86, 1.6, s * 2.9, 0.5, 1, 1);
        add(new THREE.BoxGeometry(0.5, 0.42, 2.6), hair, cx + HEAD * 0.8, 3.7, s * 2.9);
        add(new THREE.SphereGeometry(1.5, 14, 10), skin, cx, 0.4, s * HEAD * 0.9, 0.6, 1.1, 0.5);
    });
    add(new THREE.SphereGeometry(1.0, 16, 12), skin, -0.9, -0.6, 0, 0.9, 1.1, 0.9);                    // nose
    const mouth = add(new THREE.TorusGeometry(2.0, 0.32, 10, 24, Math.PI), red, cx + HEAD * 0.82, -3.1, 0);
    mouth.rotation.set(0, Math.PI / 2, Math.PI);                                                       // a smile
    add(new THREE.SphereGeometry(1.3, 14, 10), pink, cx + 1.2, 8.2, 4.6, 1, 0.7, 1);                   // a hair clip on the RIGHT side of the head (+z)
    add(new THREE.CylinderGeometry(2.6, 3, 4, 20), skin, cx - 0.5, -HEAD - 2.2, 0);                    // neck
    add(new THREE.CylinderGeometry(9.5, 11, 9, 28), shirt, cx - 0.8, -HEAD - 8.2, 0, 0.6, 1, 1);       // shoulders
})();
const image = new ImageClone({ source: child, kind: 'mirror', ref: 1 });
lab.imageScene.add(image.group);

const state = { side: 'inner', u: 20 };
const ui = lab.ui;
const c1 = ui.card('Spoon');
const sideSeg = ui.seg(c1, { value: 'inner', options: [{ value: 'inner', label: 'Inner side' }, { value: 'outer', label: 'Outer side' }], onChange: v => { state.side = v; apply(); } });
const dS = ui.slider(c1, { label: 'Spoon to face', min: 5, max: 45, step: 0.5, value: state.u, unit: 'cm', onInput: v => { state.u = v; apply(); } });
ui.button(c1, { label: '✎ Record this in the table', primary: true, onClick: record });
ui.note(c1, 'The child wears a pink hair clip on the right side of the head. On which side is it in the image?');
lab.hud.row('side', 'Side of the spoon');
lab.hud.row('like', 'It acts like a');
lab.hud.row('img', 'The image is', { wide: true });
lab.hud.row('m', 'Size of image');

function fNow() { return state.side === 'inner' ? -FS : FS; }
function apply() {
    const f = fNow();
    face.geometry.dispose(); back.geometry.dispose();
    face.geometry = capGeometry(f, RY, RZ, 18, 56);
    const bg = capGeometry(f, RY, RZ, 18, 56); bg.translate(0.22, 0, 0); back.geometry = bg;
    neck.position.x = mirrorSurfaceX(f, RY) + 0.15; handle.position.x = neck.position.x + 0.15;
    child.position.set(-state.u, 0, 0);
    spoon.updateWorldMatrix(true, true);
    image.update(spoon, f);
    const d = describeImage('mirror', -state.u, f);
    tag.setText(state.side === 'inner' ? 'Inner side (curved inwards)' : 'Outer side (bulges outwards)');
    lab.hud.set('side', state.side === 'inner' ? 'Inner' : 'Outer');
    lab.hud.set('like', state.side === 'inner' ? 'concave mirror' : 'convex mirror');
    lab.hud.set('img', (d.erect ? 'Erect' : 'Inverted (upside down)') + ', ' + d.size);
    lab.hud.set('m', '× ' + round(Math.abs(d.m), 2));
    if (lab.currentView === 'eye') lab.goView('eye', true);
}
lab.addView('eye', '👁 Through your eyes', () => [-state.u + 1.2, 1.8, 0.01], () => [0, 0, 0]);
lab.addView('side', '🧊 From the side', () => [-state.u * 0.55 - 6, 7, 40 + state.u], () => [-state.u * 0.5 - 4, -1, 0]);
lab.addView('close', '🔍 Close to the spoon', [-13, 2, 5], [0, 0, 0]);

const table = lab.below.table('Your observations', ['Side of the spoon', 'Distance', 'Erect or inverted', 'Size'], { max: 10, intro: 'Press <b>Record this in the table</b> for the inner and the outer side, near and far.' });
function record() {
    const d = describeImage('mirror', -state.u, fNow());
    table.add([state.side === 'inner' ? 'Inner (curved inwards)' : 'Outer (bulges outwards)', round(state.u, 1) + ' cm', d.erect ? 'Erect' : 'Inverted', d.size.charAt(0).toUpperCase() + d.size.slice(1)]);
    lab.toast('Recorded in the table below.');
}
lab.below.steps('Try this', [
    'Look into the <b>inner</b> side of the spoon. Is your face the right way up?',
    'Move the spoon away from the face. What happens to the size of the image?',
    'Now choose the <b>outer</b> side. Is the image erect or inverted? Bigger or smaller than the face?',
    'Find the pink hair clip in the image. Is it on the same side as on the real head?'
]);
lab.below.card('What you find', `
<p>On the <b>inner side</b>, which is curved inwards, the image of the face is <b>inverted</b>. On the <b>outer side</b>, which bulges outwards, the image is <b>erect and smaller</b>. The image changes as the spoon is moved away.</p>
<p>A curved shiny surface is a curved mirror. A mirror that curves inwards is called a <b>concave mirror</b>. A mirror that bulges outwards is called a <b>convex mirror</b>. Mirrors shaped like part of a hollow ball are called <b>spherical mirrors</b>.</p>`);
const qc = lab.below.card('Check yourself', '');
lab.below.question(qc, 'In which side of a spoon do you see yourself upside down?', [
    { label: 'Inner side', right: true, why: 'Yes. The inner side curves inwards, like a concave mirror.' },
    { label: 'Outer side', why: 'The outer side gives a small, erect image.' }]);

lab.start();
apply();
lab.goView('side', true);
window.SPOON = { lab, state, apply, sideSeg, dS, table, record };
