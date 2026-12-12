// hand-rig.js — realistic rigged hands for the hand-rule pages.
//
// Loads the WebXR "generic-hand" models (models/left.glb, models/right.glb, MIT licence) and poses them with
// forward kinematics. In these models every joint is its own bone directly under the armature (no bone
// hierarchy), so a pose is applied by computing each joint's position and rotation ourselves: walking along a
// finger, every bend rotates all the segments after it.
//
// Pose format (angles in radians):
//   { index: [mcp, pip, dip], middle: [...], ring: [...], pinky: [...], thumb: [swing, twist, bend1, bend2] }
// Positive finger angles always curl towards the palm, for both hands.

import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const FINGERS = { index: 'index-finger', middle: 'middle-finger', ring: 'ring-finger', pinky: 'pinky-finger' };
const FJ = ['metacarpal', 'phalanx-proximal', 'phalanx-intermediate', 'phalanx-distal', 'tip'];
const TJ = ['metacarpal', 'phalanx-proximal', 'phalanx-distal', 'tip'];
const SKIN = new THREE.Color(0xE9B48E);

export const POSES = {
    open:   { index: [0.05, 0.08, 0.04], middle: [0.05, 0.08, 0.04], ring: [0.08, 0.1, 0.05], pinky: [0.1, 0.12, 0.06], thumb: [0.1, 0, 0.05, 0.05] },
    // right hand closed round a thin wire, thumb lifted along the wire
    grip:   { index: [1.25, 1.45, 0.75], middle: [1.3, 1.45, 0.75], ring: [1.35, 1.45, 0.75], pinky: [1.4, 1.4, 0.75], thumb: [0.5, 0.3, 0.1, 0.1] },
    // left hand for Fleming's rule: first finger straight, second finger at 90 degrees, thumb out to the side
    fleming: { index: [0, 0, 0], middle: [1.55, 0.05, 0], ring: [1.55, 1.65, 0.95], pinky: [1.6, 1.6, 0.95], thumb: [0.5, -0.3, 0.1, 0.1] },
    // Fleming gesture build-up (used one after another)
    flemFold:  { index: [0, 0, 0], middle: [0.05, 0.08, 0.04], ring: [1.55, 1.65, 0.95], pinky: [1.6, 1.6, 0.95], thumb: [0.1, 0, 0.05, 0.05] },
    flemMid:   { index: [0, 0, 0], middle: [1.55, 0.05, 0], ring: [1.55, 1.65, 0.95], pinky: [1.6, 1.6, 0.95], thumb: [0.1, 0, 0.05, 0.05] },
};

export function lerpPose(a, b, t) {
    const out = {};
    for (const k of ['index', 'middle', 'ring', 'pinky', 'thumb']) out[k] = a[k].map((v, i) => v + (b[k][i] - v) * t);
    return out;
}

const loader = new GLTFLoader();
export function loadHand(url, side) {
    return new Promise((resolve, reject) => loader.load(url, (g) => resolve(new Hand(g, side)), undefined, reject));
}

export class Hand {
    constructor(gltf, side) {
        this.side = side;
        this.model = gltf.scene;
        this.root = new THREE.Group();          // place / rotate / scale this
        this.root.add(this.model);
        this.bones = {};
        this.model.traverse((o) => {
            if (o.isBone) this.bones[o.name] = o;
            if (o.isSkinnedMesh) this.mesh = o;
        });
        this.rest = {};
        for (const n in this.bones) this.rest[n] = { p: this.bones[n].position.clone(), q: this.bones[n].quaternion.clone() };

        // Hand axes in the model's own frame
        const P = (n) => this.rest[n].p.clone();
        this.fwd = P('middle-finger-phalanx-proximal').sub(P('wrist')).normalize();               // wrist -> fingers
        this.lat = P('index-finger-phalanx-proximal').sub(P('pinky-finger-phalanx-proximal')).normalize(); // towards the thumb side
        this.lat.addScaledVector(this.fwd, -this.lat.dot(this.fwd)).normalize();
        this.nrm = new THREE.Vector3().crossVectors(this.fwd, this.lat).normalize();
        this.curlSign = side === 'right' ? -1 : 1;  // bends towards the palm for this hand
        this.palm = this.nrm.clone().multiplyScalar(this.curlSign); // unit normal out of the palm

        // Skin material with per-vertex tint, so single fingers can glow in their quantity colour
        const geo = this.mesh.geometry;
        const n = geo.attributes.position.count;
        this.colors = new Float32Array(n * 3);
        for (let i = 0; i < n; i++) SKIN.toArray(this.colors, i * 3);
        geo.setAttribute('color', new THREE.BufferAttribute(this.colors, 3));
        this.material = new THREE.MeshPhysicalMaterial({
            color: 0xffffff, vertexColors: true, roughness: 0.52, metalness: 0,
            sheen: 0.7, sheenColor: new THREE.Color(0xffd9c4), sheenRoughness: 0.55, clearcoat: 0.06,
        });
        this.mesh.material = this.material;
        this.mesh.castShadow = true;
        this.mesh.frustumCulled = false;

        // Which finger does each vertex mostly belong to? (for highlighting)
        const idx = geo.attributes.skinIndex, wts = geo.attributes.skinWeight;
        const boneNames = this.mesh.skeleton.bones.map((b) => b.name);
        this.vertFinger = new Array(n);
        this.vertWeight = new Float32Array(n);
        for (let i = 0; i < n; i++) {
            let best = -1, bw = 0;
            for (let k = 0; k < 4; k++) { const w = wts.getComponent(i, k); if (w > bw) { bw = w; best = idx.getComponent(i, k); } }
            const name = boneNames[best] || '';
            const f = name.startsWith('thumb') ? 'thumb' : (Object.keys(FINGERS).find((k) => name.startsWith(FINGERS[k])) || null);
            // metacarpal bones sit inside the palm, so they do not count as the finger
            this.vertFinger[i] = name.endsWith('metacarpal') && f !== 'thumb' ? null : f;
            this.vertWeight[i] = bw;
        }
        this.tint = {};
        this.setPose(POSES.open);
    }

    // Tint a finger ('index', 'middle', 'ring', 'pinky', 'thumb') towards a colour; amount 0..1
    setTint(finger, color, amount) {
        this.tint[finger] = amount > 0.001 ? { c: new THREE.Color(color), a: amount } : null;
        const col = new THREE.Color();
        for (let i = 0; i < this.vertFinger.length; i++) {
            const t = this.tint[this.vertFinger[i]];
            col.copy(SKIN);
            if (t) col.lerp(t.c, t.a * Math.min(1, this.vertWeight[i] * 1.4));
            col.toArray(this.colors, i * 3);
        }
        this.mesh.geometry.attributes.color.needsUpdate = true;
    }

    _chain(names, R0, bendAt) {
        let R = R0.clone(), prevNew = null, prevRest = null;
        names.forEach((n, i) => {
            const bone = this.bones[n], r = this.rest[n];
            bone.position.copy(i === 0 ? r.p : prevNew.clone().add(r.p.clone().sub(prevRest).applyQuaternion(R)));
            const q = bendAt(i, R);
            if (q) R = q.multiply(R);
            bone.quaternion.copy(R).multiply(r.q);
            prevNew = bone.position.clone(); prevRest = r.p.clone();
        });
    }

    setPose(pose) {
        this.pose = pose;
        for (const k in FINGERS) {
            const names = FJ.map((j) => `${FINGERS[k]}-${j}`);
            const dir = this.rest[names[2]].p.clone().sub(this.rest[names[1]].p).normalize();
            const axis = new THREE.Vector3().crossVectors(dir, this.nrm).normalize().multiplyScalar(this.curlSign);
            const a = pose[k];
            // angles act at the knuckle (proximal), middle (intermediate) and end (distal) joints
            this._chain(names, new THREE.Quaternion(), (i) => (i >= 1 && i <= 3 && a[i - 1] ? new THREE.Quaternion().setFromAxisAngle(axis, a[i - 1]) : null));
        }
        const t = pose.thumb;
        const tn = TJ.map((j) => `thumb-${j}`);
        const q0 = new THREE.Quaternion().setFromAxisAngle(this.nrm, t[0]).multiply(new THREE.Quaternion().setFromAxisAngle(this.fwd, t[1]));
        this._chain(tn, new THREE.Quaternion(), (i, R) => {
            if (i === 0) return q0.clone();
            if (i < 3 && t[1 + i]) {
                const d = this.rest[tn[i + 1]].p.clone().sub(this.rest[tn[i]].p).normalize();
                const ax = new THREE.Vector3().crossVectors(d, this.nrm).normalize().multiplyScalar(-this.curlSign).applyQuaternion(R);
                return new THREE.Quaternion().setFromAxisAngle(ax, t[1 + i]);
            }
            return null;
        });
        this.model.updateMatrixWorld(true);
    }

    // posed joint position in the hand's model frame
    joint(name) { return this.bones[name].position.clone(); }
    // posed direction of a finger in the model frame
    fingerDir(f) {
        if (f === 'thumb') return this.joint('thumb-tip').sub(this.joint('thumb-phalanx-proximal')).normalize();
        const n = FINGERS[f];
        const from = f === 'middle' || f === 'ring' || f === 'pinky' ? 'phalanx-intermediate' : 'phalanx-proximal';
        return this.joint(`${n}-tip`).sub(this.joint(`${n}-${from}`)).normalize();
    }
    fingerTip(f) { return this.joint(f === 'thumb' ? 'thumb-tip' : `${FINGERS[f]}-tip`); }

    // Search the thumb's base swing/twist so that, in `pose`, the thumb points along `targetFn()`
    // (a function, because the target may depend on the other fingers of the same pose). Returns the new pose.
    solveThumb(pose, targetFn) {
        let best = null;
        for (let s = -1.6; s <= 1.6001; s += 0.05) for (let tw = -1.6; tw <= 1.6001; tw += 0.05) {
            const p = Object.assign({}, pose, { thumb: [s, tw, pose.thumb[2], pose.thumb[3]] });
            this.setPose(p);
            const sc = this.fingerDir('thumb').dot(targetFn());
            if (!best || sc > best.sc) best = { sc, p };
        }
        this.setPose(best.p);
        return best.p;
    }

    // Cover the open cut at the forearm with a shirt cuff (model frame, so it moves with the hand)
    addSleeve(color = 0x5B6CE0, length = 0.09) {
        const pos = this.mesh.geometry.attributes.position;
        const back = this.fwd.clone().negate();
        const v = new THREE.Vector3();
        let cut = -Infinity;
        for (let i = 0; i < pos.count; i++) cut = Math.max(cut, v.fromBufferAttribute(pos, i).dot(back));
        const ring = [];
        for (let i = 0; i < pos.count; i++) { v.fromBufferAttribute(pos, i); if (v.dot(back) > cut - 0.012) ring.push(v.clone()); }
        const c = ring.reduce((a, p) => a.add(p), new THREE.Vector3()).divideScalar(ring.length);
        let r = 0;
        for (const p of ring) { const d = p.clone().sub(c); d.addScaledVector(back, -d.dot(back)); r = Math.max(r, d.length()); }
        const g = new THREE.CylinderGeometry(r * 1.03, r * 1.06, length, 32, 1, false);
        const m = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ color, roughness: 0.75 }));
        m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), back);
        m.position.copy(c).addScaledVector(back, length / 2 - 0.014);
        m.castShadow = true;
        this.model.add(m);
        this.sleeve = m;
        return m;
    }

    // For the grip pose: the axis the fingers wrap around and a point on it (model frame).
    // Uses the circle through the middle finger's knuckle, middle and end joints.
    gripAxis() {
        const a = this.joint('middle-finger-phalanx-proximal'), b = this.joint('middle-finger-phalanx-intermediate'), c = this.joint('middle-finger-phalanx-distal');
        const ab = b.clone().sub(a), ac = c.clone().sub(a);
        const n = new THREE.Vector3().crossVectors(ab, ac);
        const center = a.clone().add(
            new THREE.Vector3().crossVectors(n, ab).multiplyScalar(ac.lengthSq())
                .add(new THREE.Vector3().crossVectors(ac, n).multiplyScalar(ab.lengthSq()))
                .divideScalar(2 * n.lengthSq()));
        const axis = n.normalize();
        // point the axis the same way as the thumb
        if (axis.dot(this.fingerDir('thumb')) < 0) axis.negate();
        return { center, axis, radius: center.distanceTo(b) };
    }
}
