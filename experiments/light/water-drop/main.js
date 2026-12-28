/*
 * A water drop lens — a drop of water on a glass strip is curved outwards, so it acts like a
 * small convex lens: the letters under it look bigger. Compare it with a magnifying glass.
 */
import { createLab, THREE, clamp, round, faceMat } from '../shared/lab.js';
import { makeTable, std, basic, glass, canvasTexture, lensBodyGeometry } from '../shared/props.js';
import { ImageClone } from '../shared/imaging.js';
import { lensImage } from '../shared/optics.js';

const lab = createLab({
    title: 'A Water Drop Lens', icon: '💧',
    tagline: 'Put a drop of water on a clear strip and look down through it at printed letters. <b>How do the letters under the drop look?</b>',
    hint: 'Press “Add a drop of water”. Drag the strip to move the drop over other letters.',
    fov: 32, startView: 'three', camera: { pos: [0, 9, 12], target: [0, 0.5, 0] }, minDistance: 3, maxDistance: 90, shadowRange: 30
});
lab.scene.add(makeTable({ y: -0.05, w: 120, d: 90 }));

/* printed paper */
const WORDS = 'Light travels in a straight line. A mirror sends light back, so we see an image in it. A lens lets light pass through and bends it. A drop of water has a curved surface, so it can act like a small lens. Look at these letters through the drop. Do they look bigger than the letters beside it? A magnifying glass works in the same way. It helps us to read small print. ';
const PAPER = 16;
const paperTex = canvasTexture(1024, 1024, (g, w, h) => {
    g.fillStyle = '#FFFFFF'; g.fillRect(0, 0, w, h);
    g.fillStyle = '#1B1B1B'; g.font = '26px Georgia, "Times New Roman", serif'; g.textBaseline = 'top';
    const words = (WORDS + WORDS + WORDS + WORDS).split(' ');
    let x = 30, y = 26;
    for (const wd of words) {
        const tw = g.measureText(wd + ' ').width;
        if (x + tw > w - 30) { x = 30; y += 36; if (y > h - 40) break; }
        g.fillText(wd, x, y); x += tw;
    }
});
const paper = new THREE.Mesh(new THREE.PlaneGeometry(PAPER, PAPER), std(0xffffff, { map: paperTex, roughness: 0.9 }));
paper.rotation.x = -Math.PI / 2; paper.position.y = 0.01; paper.receiveShadow = true;
lab.scene.add(paper);

/* the strip with the drop, and the magnifying glass. Both carry a lens whose axis points up. */
const strip = new THREE.Group(); lab.scene.add(strip);
const stripGlass = new THREE.Mesh(new THREE.BoxGeometry(9, 0.12, 2.6), glass(0xCFE8F7, 0.22));
strip.add(stripGlass);
const legs = [-4.2, 4.2].map(x => { const l = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1, 2.6), std(0x90A4AE)); l.position.x = x; strip.add(l); return l; });
const dropAxis = new THREE.Group(); dropAxis.rotation.z = Math.PI / 2; strip.add(dropAxis);     // local +x = up: the light travels up to your eye
const dropFace = new THREE.Mesh(new THREE.CircleGeometry(1, 48), faceMat(new THREE.MeshBasicMaterial({ color: 0xFFFFFF }), 1));
dropFace.rotation.y = Math.PI / 2; dropAxis.add(dropFace);
const dropBody = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 20, 0, Math.PI * 2, 0, Math.PI / 2), glass(0xA6DCF5, 0.3));
dropBody.rotation.z = -Math.PI / 2; dropAxis.add(dropBody);                                     // the dome points along local +x
const dropRing = new THREE.Mesh(new THREE.TorusGeometry(1, 0.035, 8, 48), new THREE.MeshBasicMaterial({ color: 0x29B6F6, transparent: true, opacity: 0.8 }));
dropRing.material.userData.stencilRole = 'none'; dropRing.rotation.y = Math.PI / 2; dropRing.position.x = 0.02; dropAxis.add(dropRing);
const shine = new THREE.Mesh(new THREE.SphereGeometry(0.12, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.9 }));
shine.material.userData.stencilRole = 'none'; dropAxis.add(shine);

const mag = new THREE.Group(); lab.scene.add(mag);
const MAGR = 3.2, MAGF = 9;
const magAxis = new THREE.Group(); magAxis.rotation.z = Math.PI / 2; mag.add(magAxis);
const magFace = new THREE.Mesh(new THREE.CircleGeometry(MAGR, 56), faceMat(new THREE.MeshBasicMaterial({ color: 0xFFFFFF }), 2));
magFace.rotation.y = Math.PI / 2; magAxis.add(magFace);
const magBody = new THREE.Mesh(lensBodyGeometry('convex', MAGR, 9), glass(0x9FD3F2, 0.2)); magAxis.add(magBody);
const magRim = new THREE.Mesh(new THREE.TorusGeometry(MAGR + 0.15, 0.22, 12, 56), std(0x212121, { metalness: 0.4, roughness: 0.4 })); magRim.rotation.x = Math.PI / 2; mag.add(magRim);
const magHandle = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.5, 6, 14), std(0x5D4037)); magHandle.rotation.z = Math.PI / 2; magHandle.position.set(MAGR + 3.2, 0, 0); mag.add(magHandle);

const imgDrop = new ImageClone({ source: paper, kind: 'lens', ref: 1 });
const imgMag = new ImageClone({ source: paper, kind: 'lens', ref: 2 });
lab.imageScene.add(imgDrop.group, imgMag.group);
const dropper = new THREE.Group(); lab.scene.add(dropper);
const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.08, 4, 12), glass(0xD7ECF7, 0.45)); tube.position.y = 2;
const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.7, 16, 12), std(0xD32F2F)); bulb.scale.y = 1.5; bulb.position.y = 4.7;
dropper.add(tube, bulb); dropper.position.set(0, 3.2, 0);
const falling = new THREE.Mesh(new THREE.SphereGeometry(0.28, 14, 10), glass(0x81D4FA, 0.75)); falling.visible = false; lab.scene.add(falling);

const state = { tool: 'drop', hasDrop: false, size: 0.55, round: true, lift: 0.5, magH: 3.5, x: 0, z: 0, fall: -1 };
const ui = lab.ui;
const c1 = ui.card('Look through');
const toolSeg = ui.seg(c1, { value: 'drop', options: [{ value: 'drop', label: '💧 Water drop' }, { value: 'mag', label: '🔍 Magnifying glass' }], onChange: v => { state.tool = v; apply(); } });
const c2 = ui.card('Water drop');
const addB = ui.button(c2, { label: '💧 Add a drop of water', primary: true, onClick: () => { if (state.fall < 0) { state.hasDrop = false; state.fall = 0; apply(); } } });
const sizeS = ui.slider(c2, { label: 'Size of the drop', min: 0.3, max: 0.9, step: 0.05, value: state.size, format: v => round(v * 2, 1) + ' cm wide', onInput: v => { state.size = v; apply(); } });
const waxT = ui.toggle(c2, { label: 'Strip coated with oil or wax', value: true, onChange: v => { state.round = v; apply(); } });
const liftS = ui.slider(c2, { label: 'Strip above the paper', min: 0.2, max: 2.6, step: 0.05, value: state.lift, format: v => round(v, 2) + ' cm', onInput: v => { state.lift = v; apply(); } });
const c3 = ui.card('Magnifying glass');
const magS = ui.slider(c3, { label: 'Glass above the paper', min: 0.5, max: 16, step: 0.25, value: state.magH, format: v => round(v, 1) + ' cm', onInput: v => { state.magH = v; apply(); } });

lab.hud.row('tool', 'Looking through');
lab.hud.row('shape', 'Its surface is');
lab.hud.row('look', 'The letters look', { wide: true });

function dropOptics() {
    const a = state.size, h = a * (state.round ? 0.62 : 0.22);          // a rounder drop on a waxed strip, a flatter one on clean glass
    const Rc = (a * a + h * h) / (2 * h);
    return { a, h, f: Rc / 0.33 };                                      // plano-convex lens of water (n = 1.33)
}
function apply() {
    const isDrop = state.tool === 'drop';
    strip.visible = isDrop; dropper.visible = isDrop && state.fall >= 0; mag.visible = !isDrop;
    c2.style.display = isDrop ? '' : 'none'; c3.style.display = isDrop ? 'none' : '';
    const d = dropOptics();
    strip.position.set(state.x, state.lift + 0.06, state.z);
    legs.forEach(l => { l.scale.y = Math.max(0.05, state.lift); l.position.y = -state.lift / 2 - 0.06; });
    dropAxis.position.y = 0.07;
    dropFace.scale.set(d.a, d.a, 1); dropBody.scale.set(d.a, d.h, d.a); dropRing.scale.set(d.a, d.a, 1);
    shine.position.set(d.h * 0.8, d.a * 0.3, -d.a * 0.3);
    const show = isDrop && state.hasDrop;
    dropFace.visible = dropBody.visible = shine.visible = dropRing.visible = show;
    mag.position.set(state.x, state.magH, state.z);
    lab.scene.updateMatrixWorld(true);
    let m = 1, info = null;
    if (isDrop) {
        info = lensImage(-(state.lift + 0.13), d.f);
        imgDrop.update(dropAxis, d.f);
        imgDrop.group.visible = show && !imgDrop.straddles; imgMag.group.visible = false;
    } else {
        info = lensImage(-state.magH, MAGF);
        imgMag.update(magAxis, MAGF);
        imgMag.group.visible = !imgMag.straddles; imgDrop.group.visible = false;
    }
    m = info.m;
    const blurred = !isFinite(m) || Math.abs(m) > 9;
    lab.hud.set('tool', isDrop ? (state.hasDrop ? 'a water drop' : 'nothing yet') : 'a magnifying glass');
    lab.hud.set('shape', isDrop && !state.hasDrop ? '—' : 'curved outwards (convex)');
    lab.hud.set('look', isDrop && !state.hasDrop ? 'the same size everywhere' : blurred ? 'blurred' : (m < 0 ? 'upside down, ' : '') + (Math.abs(m) > 1.03 ? 'about ' + round(Math.abs(m), 1) + ' times bigger' : Math.abs(m) < 0.97 ? 'smaller' : 'the same size'));
    dropper.position.set(state.x, state.lift + 2.4, state.z);
}
lab.onFrame(dt => {
    dropper.visible = state.tool === 'drop' && state.fall >= 0;       // the dropper comes in only while a drop is falling
    if (state.fall >= 0) {
        state.fall += dt;
        const y0 = state.lift + 2.4, y = y0 - 9 * state.fall * state.fall;
        falling.visible = true; falling.position.set(state.x, Math.max(state.lift + 0.3, y), state.z);
        if (y <= state.lift + 0.3) { state.fall = -1; falling.visible = false; state.hasDrop = true; addB.textContent = '💧 Put a fresh drop'; apply(); }
    }
});
const drag = { plane: p => new THREE.Plane(new THREE.Vector3(0, 1, 0), -p.y), onStart: () => { drag.x0 = state.x; drag.z0 = state.z; },
    onDrag: (p, s) => { state.x = clamp(drag.x0 + p.x - s.x, -5, 5); state.z = clamp(drag.z0 + p.z - s.z, -5.5, 5.5); apply(); } };
lab.draggable(strip, drag); lab.draggable(mag, drag);

lab.addView('down', '⬇ Look down through it', () => [state.x, state.tool === 'drop' ? 11 : 26, state.z + 0.02], () => [state.x, 0, state.z]);
lab.addView('three', '🧊 3D view', () => state.tool === 'drop' ? [0, 9, 12] : [4, 16, 22], [0, 0.5, 0]);
lab.addView('side', '👁 From the side', () => [state.x, state.lift + 0.4, 7], () => [state.x, state.lift + 0.2, 0]);

lab.below.steps('Try this', [
    'Press <b>Add a drop of water</b>, then look down through the drop. Compare the letters under the drop with the letters beside it.',
    'Look at the drop <b>from the side</b>. Is its surface flat or curved?',
    'Switch off the oil or wax coating. The drop spreads out and becomes flatter. Do the letters still look as big?',
    'Lift the strip a little higher above the paper. What happens to the size of the letters?',
    'Choose the <b>magnifying glass</b>. Lift it slowly. At what height do the letters turn upside down?'
]);
lab.below.card('What is happening?', `
<p>The surface of the water drop is <b>curved outwards</b>. A piece of clear material with a curved surface is a <b>lens</b>. The drop is thicker in the middle than at the edge, so it is a small <b>convex lens</b>.</p>
<p>When a convex lens is held close to an object, the object looks <b>erect and enlarged</b>. That is why the letters under the drop look bigger. A magnifying glass is a convex lens too.</p>
<p>A rounder drop is more strongly curved and magnifies more. A flat sheet of glass does not magnify at all.</p>`);
const qc = lab.below.card('Check yourself', '');
lab.below.question(qc, 'Why does a thin layer of oil or wax help?', [
    { label: 'It makes the water darker', why: 'The colour does not matter.' },
    { label: 'It keeps the drop round instead of spreading flat', right: true, why: 'Yes. A round drop has a strongly curved surface, so it magnifies more.' }]);

lab.start();
apply();
window.DROP = { lab, state, apply, toolSeg, sizeS, waxT, liftS, magS, dropOptics };
