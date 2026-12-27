/*
 * sun.js — "burning paper" with sunlight: a concave mirror or a convex lens gathers the parallel
 * rays of the Sun into one small, bright, hot spot. Shared by the two sunlight experiments.
 */
import { createLab, THREE, clamp, round, rad } from './lab.js';
import { makeMirror, makeLens, std, basic, canvasTexture } from './props.js';
import { makeLine, setRod } from './rays.js';
import { mirrorSurfaceX } from './optics.js';

export function buildSunPage(kind) {
    const isM = kind === 'mirror';
    const AP = 9, F0 = 15;
    const lab = createLab({
        title: isM ? 'Burning Paper with a Mirror' : 'Burning Paper with a Lens', icon: '☀️',
        tagline: isM
            ? 'Turn a concave mirror towards the Sun and catch the reflected light on thin paper. <b>Move the paper until the bright spot is as small as it can be.</b> What happens to the paper?'
            : 'Hold a convex lens in sunlight and catch the light on thin paper. <b>Move the paper until the bright spot is as small as it can be.</b> What happens to the paper?',
        hint: 'Move the paper with the slider. Drag the background to look around.',
        background: 0xBFE3FF, fov: 36, camera: { pos: isM ? [-38, 26, 62] : [30, 24, 66], target: [isM ? -8 : 8, 6, 0] }, maxDistance: 260, keyPos: [-60, 80, 30]
    });
    const safety = document.createElement('p');
    safety.className = 'safety'; safety.style.margin = '0.6rem 1rem 0'; safety.style.maxWidth = '75rem';
    safety.innerHTML = '⚠ Safety: never look at the Sun, at the mirror or lens facing the Sun, or at the bright spot. Do the real activity only with an adult beside you. Keep the light away from your skin and from anything that can burn.';
    lab.app.insertBefore(safety, lab.app.querySelector('.lab'));

    /* ground and Sun */
    const ground = new THREE.Mesh(new THREE.CircleGeometry(400, 48), std(0x9CCC65, { roughness: 1 }));
    ground.rotation.x = -Math.PI / 2; ground.position.y = -22; ground.receiveShadow = true;
    lab.scene.add(ground);
    const ELEV = rad(48);
    const sunDir = new THREE.Vector3(Math.cos(ELEV), -Math.sin(ELEV), 0);          // the way the sunlight travels
    const sun = new THREE.Mesh(new THREE.SphereGeometry(16, 24, 16), basic(0xFFF176));
    sun.position.copy(sunDir).multiplyScalar(-330);
    const halo = new THREE.Mesh(new THREE.SphereGeometry(26, 24, 16), new THREE.MeshBasicMaterial({ color: 0xFFF59D, transparent: true, opacity: 0.35, depthWrite: false }));
    halo.material.userData.stencilRole = 'none'; halo.position.copy(sun.position);
    const cloud = new THREE.Group();
    [[0, 0, 0, 22], [20, -3, 4, 17], [-20, -4, -3, 16], [8, 6, -2, 15]].forEach(([x, y, z, r]) => { const c = new THREE.Mesh(new THREE.SphereGeometry(r, 16, 12), basic(0xFAFAFA)); c.position.set(x, y, z); cloud.add(c); });
    cloud.position.copy(sunDir).multiplyScalar(-290); cloud.visible = false;
    lab.scene.add(sun, halo, cloud);

    /* the frame G: its +x axis is the axis of the mirror / lens */
    const THETA = isM ? rad(15) : 0;                       // the mirror is turned a little away from the Sun so that the paper does not shade it
    const G = new THREE.Group();
    G.rotation.z = -(ELEV - THETA);                        // local +x points along the sunlight, turned by THETA
    G.position.y = 6;
    lab.scene.add(G);
    const s = new THREE.Vector3(Math.cos(THETA), -Math.sin(THETA), 0);             // sunlight in the frame G
    const element = isM ? makeMirror({ shape: 'concave', f: F0, ap: AP, stand: false, drawF: 14 }) : makeLens({ shape: 'convex', f: F0, ap: AP, stand: false, drawR: 22 });
    if (!isM) { element.face.visible = false; }            // nothing is looked at through this lens, so no "window" is needed
    G.add(element.group);
    // a pole that holds it
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.5, 28, 12), std(0x6D4C41));
    post.position.set(isM ? 3 : 0, -8 - (isM ? 4 : 5), isM ? 0 : 0); post.castShadow = true;
    lab.scene.add(post);
    const baseP = new THREE.Mesh(new THREE.CylinderGeometry(5, 6, 1.2, 24), std(0x5D4037)); baseP.position.set(post.position.x, -21.4, 0); lab.scene.add(baseP);

    /* rays, cone, paper (all in the frame G) */
    const rays = [];
    const pts = [[0, 0]];
    for (let k = 0; k < 6; k++) pts.push([0.5 * AP * Math.cos(k * Math.PI / 3), 0.5 * AP * Math.sin(k * Math.PI / 3)]);
    for (let k = 0; k < 8; k++) pts.push([0.92 * AP * Math.cos(k * Math.PI / 4 + 0.3), 0.92 * AP * Math.sin(k * Math.PI / 4 + 0.3)]);
    pts.forEach(() => { const a = makeLine(new THREE.Vector3(), new THREE.Vector3(1, 0, 0), 0xFFB300, 0.07), b = makeLine(new THREE.Vector3(), new THREE.Vector3(1, 0, 0), 0xFF8F00, 0.07); G.add(a, b); rays.push({ a, b }); });
    const coneMat = new THREE.MeshBasicMaterial({ color: 0xFFD54F, transparent: true, opacity: 0.22, depthWrite: false, side: THREE.DoubleSide });
    coneMat.userData.stencilRole = 'none';
    const cone1 = new THREE.Mesh(new THREE.BufferGeometry(), coneMat), cone2 = new THREE.Mesh(new THREE.BufferGeometry(), coneMat);
    cone1.renderOrder = cone2.renderOrder = 3;
    G.add(cone1, cone2);

    const paperG = new THREE.Group(); G.add(paperG);
    const PW = 13;
    const tex = canvasTexture(256, 256, () => {});
    const paper = new THREE.Mesh(new THREE.PlaneGeometry(PW, PW), new THREE.MeshBasicMaterial({ map: tex, side: THREE.DoubleSide, transparent: true, alphaTest: 0.05 }));
    paper.material.userData.stencilRole = 'none';
    paperG.add(paper);
    const flame = new THREE.Group();
    const fl1 = new THREE.Mesh(new THREE.ConeGeometry(1.1, 3.6, 16), basic(0xFF6D00)), fl2 = new THREE.Mesh(new THREE.ConeGeometry(0.6, 2.2, 12), basic(0xFFEB3B));
    fl1.position.y = 1.8; fl2.position.y = 1.2; flame.add(fl1, fl2); flame.visible = false;
    lab.scene.add(flame);
    const smoke = [];
    const smokeMat = new THREE.MeshBasicMaterial({ color: 0x78909C, transparent: true, opacity: 0.35, depthWrite: false }); smokeMat.userData.stencilRole = 'none';
    for (let k = 0; k < 18; k++) { const m = new THREE.Mesh(new THREE.SphereGeometry(0.7, 10, 8), smokeMat); m.visible = false; lab.scene.add(m); smoke.push({ m, t: k / 18 }); }
    const lblSpot = lab.label('Bright spot', 'amber', paperG, [0, PW / 2 + 1.6, 0]);
    lab.label(isM ? 'Concave mirror' : 'Convex lens', 'keep', G, [0, AP + 2.4, 0]);

    const state = { f: F0, d: 26, cloud: false, T: 30, burn: 0, burnt: false, raysOn: true };
    function focusPoint() { return isM ? new THREE.Vector3(-state.f, -state.f * Math.tan(THETA), 0) : new THREE.Vector3(state.f, 0, 0); }
    function geo() {
        const Fp = focusPoint(), L = Fp.length(), rhat = Fp.clone().normalize();
        const k = state.d / L;                                             // 1 when the paper is at the bright point
        const r = Math.max(0.16, AP * Math.abs(1 - k) * (isM ? Math.cos(THETA) : 1));
        return { Fp, L, rhat, k, r, centre: rhat.clone().multiplyScalar(state.d) };
    }

    /* controls */
    const ui = lab.ui;
    const c1 = ui.card('Paper');
    const dS = ui.slider(c1, { label: isM ? 'Paper to mirror' : 'Paper to lens', min: 4, max: 40, step: 0.25, value: state.d, unit: 'cm', onInput: v => { state.d = v; } });
    ui.button(c1, { label: '🗞 Take a new sheet of paper', onClick: () => { state.burn = 0; state.burnt = false; state.T = 30; } });
    const c2 = ui.card(isM ? 'Mirror' : 'Lens');
    const fS = ui.slider(c2, { label: 'How strongly it is curved', min: 10, max: 28, step: 1, value: state.f, format: v => 'sharp spot at about ' + v + ' cm', onInput: v => { state.f = v; element.set(isM ? 'concave' : 'convex', v); } });
    const c3 = ui.card('Sky');
    const cloudT = ui.toggle(c3, { label: 'A cloud covers the Sun', value: false, onChange: v => { state.cloud = v; cloud.visible = v; } });
    const raysT = ui.toggle(c3, { label: 'Show the rays of sunlight', value: true, onChange: v => { state.raysOn = v; } });
    lab.hud.row('d', 'Paper distance');
    lab.hud.row('spot', 'Bright spot');
    lab.hud.row('T', 'Temperature of the spot');
    lab.hud.row('what', 'The paper', { wide: true });

    function coneGeo(a, ra, b, rb, axis) {
        // a tube from the circle (centre a, radius ra) to the circle (centre b, radius rb), both across `axis`
        const n = 36, p = [], ix = [];
        const u = new THREE.Vector3(0, 0, 1), v = new THREE.Vector3().crossVectors(axis, u).normalize();
        for (let i = 0; i <= n; i++) {
            const t = i / n * Math.PI * 2, c = Math.cos(t), sn = Math.sin(t);
            p.push(a.x + (u.x * c + v.x * sn) * ra, a.y + (u.y * c + v.y * sn) * ra, a.z + (u.z * c + v.z * sn) * ra);
            p.push(b.x + (u.x * c + v.x * sn) * rb, b.y + (u.y * c + v.y * sn) * rb, b.z + (u.z * c + v.z * sn) * rb);
        }
        for (let i = 0; i < n; i++) { const k = 2 * i; ix.push(k, k + 1, k + 2, k + 1, k + 3, k + 2); }
        const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setIndex(ix);
        return g;
    }
    const _a = new THREE.Vector3(), _b = new THREE.Vector3(), X = new THREE.Vector3(1, 0, 0);
    function drawPaper(g, r) {
        const c = tex.image, ctx = c.getContext('2d'); if (!ctx) return;
        const W = c.width, px = W / PW;
        ctx.clearRect(0, 0, W, W);
        ctx.fillStyle = '#FBFAF4'; ctx.fillRect(0, 0, W, W);
        ctx.fillStyle = 'rgba(60,60,60,0.5)';
        for (let y = 18; y < W - 8; y += 12) for (let x = 12; x < W - 12; x += 62) ctx.fillRect(x, y, 52 - ((x * 7 + y * 3) % 17), 3);     // "newsprint"
        const cx = W / 2, cy = W / 2;
        if (!state.cloud) {
            const rr = Math.max(2.2, r * px);
            const gl = ctx.createRadialGradient(cx, cy, 0, cx, cy, rr * 1.25);
            const a = clamp(0.25 + 9 / (rr * rr) * 30, 0.25, 1);
            gl.addColorStop(0, 'rgba(255,255,255,' + a + ')'); gl.addColorStop(0.75, 'rgba(255,241,118,' + a * 0.9 + ')'); gl.addColorStop(1, 'rgba(255,241,118,0)');
            ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(cx, cy, rr * 1.25, 0, Math.PI * 2); ctx.fill();
        }
        if (state.burn > 0) {
            const br = (0.5 + state.burn * 5.2) * px;
            const sc = ctx.createRadialGradient(cx, cy, br * 0.35, cx, cy, br);
            sc.addColorStop(0, 'rgba(20,12,6,0.96)'); sc.addColorStop(0.6, 'rgba(90,50,20,0.9)'); sc.addColorStop(1, 'rgba(140,90,40,0)');
            ctx.fillStyle = sc; ctx.beginPath(); ctx.arc(cx, cy, br, 0, Math.PI * 2); ctx.fill();
            if (state.burn > 0.45) { ctx.globalCompositeOperation = 'destination-out'; ctx.beginPath(); ctx.arc(cx, cy, br * 0.5 * (state.burn - 0.3), 0, Math.PI * 2); ctx.fill(); ctx.globalCompositeOperation = 'source-over'; }
        }
        tex.needsUpdate = true;
    }

    let acc = 0, coneKey = '';
    lab.onFrame((dt, t) => {
        const g = geo();
        // paper
        paperG.position.copy(g.centre);
        paperG.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), g.rhat.clone().multiplyScalar(isM ? 1 : -1));
        // rays
        pts.forEach(([py, pz], i) => {
            const rho = Math.hypot(py, pz);
            const Q = _a.set(isM ? mirrorSurfaceX(-14, rho) : 0, py, pz).clone();
            const start = Q.clone().addScaledVector(s, -150);
            setRod(rays[i].a, start, Q, 0.07);
            // towards the bright point, stopped by the paper
            const dir = g.Fp.clone().sub(Q).normalize();
            const denom = dir.dot(g.rhat);
            const tt = (g.centre.clone().sub(Q)).dot(g.rhat) / denom;
            const hit = Q.clone().addScaledVector(dir, tt);
            const on = Math.abs(hit.clone().sub(g.centre).length()) < PW * 0.7;
            setRod(rays[i].b, Q, on ? hit : Q.clone().addScaledVector(dir, 60), 0.07);
            rays[i].a.visible = rays[i].b.visible = state.raysOn && !state.cloud;
        });
        // cone of light
        const pole0 = new THREE.Vector3(0, 0, 0);
        const key = state.d + '|' + state.f;
        if (key !== coneKey) {                                         // rebuild the cone only when something moved
            coneKey = key;
            cone1.geometry.dispose(); cone2.geometry.dispose();
            if (g.k <= 1) { cone1.geometry = coneGeo(pole0, AP, g.centre, g.r, g.rhat); cone2.geometry = new THREE.BufferGeometry(); }
            else { cone1.geometry = coneGeo(pole0, AP, g.Fp, 0.1, g.rhat); cone2.geometry = coneGeo(g.Fp, 0.1, g.centre, g.r, g.rhat); }
        }
        cone1.visible = cone2.visible = !state.cloud;
        lblSpot.userData.show = !state.cloud;
        // heating
        const conc = state.cloud ? 0 : Math.pow(AP / g.r, 2);
        const Teq = 30 + Math.min(420, 0.9 * conc);
        state.T += (Teq - state.T) * Math.min(1, dt / 1.8);
        if (state.T > 233 && !state.burnt) state.burn = Math.min(1, state.burn + dt / 5);
        if (state.burn >= 1) state.burnt = true;
        const burning = state.burn > 0.3 && state.burn < 1 && state.T > 233;
        // flame and smoke (world space)
        G.updateWorldMatrix(true, false);
        const wp = g.centre.clone().applyMatrix4(G.matrixWorld);
        flame.visible = burning; flame.position.copy(wp);
        if (burning) { const k = 0.8 + 0.25 * Math.sin(t * 17); flame.scale.set(k * (0.6 + state.burn), 0.9 + 0.4 * Math.sin(t * 23) + state.burn, k * (0.6 + state.burn)); }
        const smoking = state.T > 180 && !state.burnt && !state.cloud;
        smoke.forEach((p, i) => {
            p.t = (p.t + dt * 0.45) % 1;
            p.m.visible = smoking;
            p.m.position.set(wp.x + Math.sin(i * 2.4 + p.t * 5) * (0.5 + p.t * 2.2), wp.y + 1 + p.t * 16, wp.z + Math.cos(i * 1.7 + p.t * 4) * (0.5 + p.t * 2.2));
            p.m.scale.setScalar(0.5 + p.t * 2.2);
        });
        acc += dt; if (acc > 0.06) { acc = 0; drawPaper(g, g.r); }
        // readouts
        lab.hud.set('d', round(state.d, 1) + ' cm');
        lab.hud.set('spot', state.cloud ? 'no sunlight' : (g.r < 0.25 ? 'tiny and very bright' : g.r < 1 ? 'small and bright' : g.r < 3 ? 'medium' : 'large and dim'));
        lab.hud.set('T', Math.round(state.T) + ' °C', state.T > 233 ? 'bad' : '');
        lab.hud.set('what', state.burnt ? 'has a burnt hole. Take a new sheet.' : burning ? 'is burning!' : state.T > 233 ? 'is starting to burn' : state.T > 180 ? 'is smoking' : state.T > 90 ? 'is getting hot' : 'is only a little warm',
            state.T > 233 || state.burnt ? 'bad' : '');
    });

    lab.addView('three', '🧊 3D view', isM ? [-38, 26, 62] : [30, 24, 66], [isM ? -8 : 8, 6, 0]);
    lab.addView('side', '📐 Side view', [isM ? -6 : 8, 4, 96], [isM ? -6 : 8, 2, 0]);
    lab.addView('paper', '🗞 Look at the paper', () => { G.updateWorldMatrix(true, false); const g = geo(); const c = g.centre.clone().applyMatrix4(G.matrixWorld); const n = g.rhat.clone().multiplyScalar(isM ? 1 : -1).transformDirection(G.matrixWorld); return [c.x + n.x * 30, c.y + n.y * 30 + 4, c.z + n.z * 30 + 12]; },
        () => { G.updateWorldMatrix(true, false); const c = geo().centre.clone().applyMatrix4(G.matrixWorld); return [c.x, c.y, c.z]; });

    lab.below.steps('Try this', [
        'Start with the paper far from the ' + (isM ? 'mirror' : 'lens') + '. How big is the bright patch?',
        'Move the paper slowly closer. Find the distance where the spot is <b>smallest and brightest</b>.',
        'Hold the paper there for a few seconds. Watch the temperature and the paper.',
        'Cover the Sun with a cloud. Does the paper still get hot?',
        'Take a new sheet. Make the ' + (isM ? 'mirror' : 'lens') + ' more strongly curved. Where is the sharp spot now?'
    ]);
    lab.below.card('What is happening?', (isM
        ? '<p>The rays of the Sun are parallel. A <b>concave mirror converges</b> them: after reflection they all pass through one small spot.</p>'
        : '<p>The rays of the Sun are parallel. A <b>convex lens converges</b> them: after passing through the lens they all meet at one small spot, just as with a concave mirror.</p>')
        + '<p>All the sunlight that fell on the whole ' + (isM ? 'mirror' : 'lens') + ' is now packed into that tiny spot. So the spot is very bright and very hot, hot enough to make thin paper burn.</p>'
        + '<p>If the paper is nearer or farther than this distance, the same light is spread over a bigger patch. The patch is dimmer and cooler.</p>'
        + '<p><span class="badge">Enrichment</span> The distance of the sharp spot from the ' + (isM ? 'mirror' : 'lens') + ' is its <b>focal length</b>. Devices that gather sunlight like this are called solar concentrators. They are used for cooking, for making steam and in solar furnaces.</p>');
    const qc = lab.below.card('Check yourself', '');
    lab.below.question(qc, 'Could a ' + (isM ? 'convex mirror' : 'concave lens') + ' burn the paper in the same way?', [
        { label: 'Yes', why: 'It spreads the light out, so the light never gathers at one spot.' },
        { label: 'No', right: true, why: 'Correct. It makes the rays diverge, so there is no bright hot spot.' }]);

    lab.start();
    const API = { lab, state, dS, fS, cloudT, raysT, geo };
    window.SUN = API;
    return API;
}
