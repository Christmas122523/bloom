// Bloom 3D figure — a realistic rigged athlete (Microsoft Rocketbox "Sports_Female_02", MIT licence)
// driven by the same keyframe animations as the 2D engine (js/anim/figure.js).
//
// How it works
//   1. The 2D engine samples the animation (pose angles, placement, IK) at time t.
//   2. Every 2D segment direction (thigh, shin, upper arm, torso curve, head…) becomes a 3D bone
//      direction. Out-of-plane foreshortening (L_ keys) becomes depth. Twist is controlled with
//      anatomical hinge axes so knees and elbows always bend the right way.
//   3. The model is placed on the floor using its own skinned vertices (anchor) or pinned points.
//   4. Planted hands/feet (IK) are re-solved in 3D with the model's real limb lengths.
//   5. Working muscles glow through a per-vertex muscle mask computed from the skin weights.
//
// API mirrors createFigure():  createFigure3D(container, exId, { primary, secondary, showMuscles, autoplay, speed })
//   → { el, ready (Promise), play, pause, playing, setMuscles, setShowMuscles, setSpeed, seek, time, duration, destroy }

import * as THREE from '../../vendor/three/three.module.js';
import { FBXLoader } from '../../vendor/three/addons/loaders/FBXLoader.js';
import { RoomEnvironment } from '../../vendor/three/addons/environments/RoomEnvironment.js';
import { clone as cloneSkinned } from '../../vendor/three/addons/utils/SkeletonUtils.js';
import { getAnimationSpec, sampleSpec, compileSpec, SEG_LEN as LEN } from '../anim/figure.js';

const BASE = new URL('../../models/athlete/', import.meta.url).href;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const DEG = Math.PI / 180;
const X = V(1, 0, 0), Y = V(0, 1, 0), Z = V(0, 0, 1);

// World scale: 2D units → metres, fitted so the 2D leg (thigh + shin) equals the model's leg.
let K = 0.00958;

export const MUSCLES = ['chest', 'shoulders', 'triceps', 'biceps', 'forearms', 'lats', 'upper-back', 'lower-back',
  'abs', 'obliques', 'glutes', 'quads', 'hamstrings', 'adductors', 'calves', 'hip-flexors'];
const MI = Object.fromEntries(MUSCLES.map((m, i) => [m, i]));

// Contact radii the animations were authored with (2D) and the matching surface depth on the model (m).
const R2 = { pelvis: 12, torMid: 12.5, neck: 11, head: 11.5, shoulder: 6, hip: 12, toe: 3.8, heel: 3.8, ankle: 4, knee: 7, hand: 4.5, elbow: 5 };
const R3 = { pelvis: 0.12, torMid: 0.11, neck: 0.07, head: 0.1, shoulder: 0.08, hip: 0.12, toe: 0.012, heel: 0.0, ankle: 0.085, knee: 0.05, hand: 0.03, elbow: 0.04 };

const SIDE = { 1: 'R', 2: 'L' };

// Which way the palms face while holding things. sup = palms toward the biceps (curl), pro = overhand,
// in = neutral (palms facing each other), fwd = palms forward, down = palms to the floor.
const GRIP = {
  'bicep-curls': 'sup', 'hammer-curls': 'in', 'db-shoulder-press': 'fwd', 'push-press': 'fwd', 'lateral-raises': 'down',
  'front-raises': 'down', 'db-bench-press': 'pro', 'db-rdl': 'pro', 'db-snatch': 'pro', 'db-thrusters': 'in',
  'band-lat-pulldown': 'fwd', 'pull-ups': 'fwd', 'face-pulls': 'down', 'band-pull-aparts': 'down',
};
const PROP_GRIP = { barbell: 'pro', dumbbell: 'in', kettlebell: 'in', band: 'in', bar: 'fwd', rope: 'in' };
const bn = (part, s) => `Bip01_${SIDE[s]}_${part}`;

// ------------------------------------------------------------------------------------------------
// Asset loading (once)
// ------------------------------------------------------------------------------------------------
let assetPromise = null;
const live = new Set();
function refreshAll() { for (const f of live) if (f.ok && !active.has(f)) f.render(); }
function loadAsset() {
  if (assetPromise) return assetPromise;
  assetPromise = new Promise((resolve, reject) => {
    const tl = new THREE.TextureLoader();
    const tex = (f, srgb) => { const t = tl.load(BASE + f, refreshAll); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const T = {
      bodyC: tex('f013_body_color.jpg', true), bodyN: tex('f013_body_normal.jpg'), bodyS: tex('f013_body_specular.jpg', true),
      headC: tex('f013_head_color.jpg', true), headN: tex('f013_head_normal.jpg'), headS: tex('f013_head_specular.jpg', true),
      hair: tex('f013_opacity_color.png', true),
    };
    // The FBX references TGA files we don't ship (textures are converted + assigned below): stub them out.
    const mgr = new THREE.LoadingManager();
    mgr.addHandler(/\.(tga|png|jpe?g|dds)$/i, { load: (u, onLoad) => { const t = new THREE.Texture(); setTimeout(() => onLoad && onLoad(t)); return t; }, setCrossOrigin() { return this; }, setPath() { return this; }, setWithCredentials() { return this; }, setRequestHeader() { return this; } });
    const loader = new FBXLoader(mgr);
    loader.load(BASE + 'athlete.fbx', fbx => {
      try { resolve(prepare(fbx, T)); } catch (e) { reject(e); }
    }, undefined, reject);
  });
  return assetPromise;
}

function makeMaterials(T) {
  const body = new THREE.MeshPhysicalMaterial({
    name: 'body', map: T.bodyC, normalMap: T.bodyN, normalScale: new THREE.Vector2(0.9, 0.9),
    roughness: 0.62, specularColorMap: T.bodyS, specularIntensity: 0.9, sheen: 0.25, sheenRoughness: 0.8,
    sheenColor: new THREE.Color('#ffd9c8'),
  });
  const head = new THREE.MeshPhysicalMaterial({
    name: 'head', map: T.headC, normalMap: T.headN, roughness: 0.5, specularColorMap: T.headS, specularIntensity: 0.8,
    sheen: 0.2, sheenRoughness: 0.7, sheenColor: new THREE.Color('#ffd9c8'),
  });
  const hair = new THREE.MeshStandardMaterial({
    name: 'hair', map: T.hair, alphaTest: 0.35, transparent: false, side: THREE.DoubleSide, roughness: 0.55,
  });
  return { body, head, hair };
}

function prepare(fbx, T) {
  const mats = makeMaterials(T);
  let mesh = null;
  fbx.traverse(o => {
    if (o.isSkinnedMesh) mesh = o;
    if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; o.frustumCulled = false; }
  });
  if (!mesh) throw new Error('no skinned mesh');
  mesh.material = [].concat(mesh.material).map(m => /head/i.test(m.name) ? mats.head : /opacity|hair/i.test(m.name) ? mats.hair : mats.body);
  if (mesh.geometry.attributes.color) mesh.geometry.deleteAttribute('color');
  fbx.scale.setScalar(0.01);
  fbx.updateMatrixWorld(true);
  const bones = {};
  fbx.traverse(o => { if (o.isBone) bones[o.name] = o; });
  K = (bones[bn('Thigh', 1)].getWorldPosition(V()).distanceTo(bones[bn('Calf', 1)].getWorldPosition(V()))
    + bones[bn('Calf', 1)].getWorldPosition(V()).distanceTo(bones[bn('Foot', 1)].getWorldPosition(V()))) / (LEN.th + LEN.sh);
  computeMuscleMask(mesh, bones);
  return { fbx, mats };
}

// ------------------------------------------------------------------------------------------------
// Muscle mask: 16 weights per vertex (4 × vec4), from the dominant bone + position around it.
// ------------------------------------------------------------------------------------------------
function computeMuscleMask(mesh, bones) {
  const g = mesh.geometry, n = g.attributes.position.count;
  const si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
  const out = [0, 1, 2, 3].map(() => new Float32Array(n * 4));
  const W = (i, m, w) => { if (w <= 0) return; const k = MI[m]; const arr = out[k >> 2]; arr[i * 4 + (k & 3)] = Math.max(arr[i * 4 + (k & 3)], Math.min(1, w)); };
  const P = name => bones[name].getWorldPosition(V());
  const names = mesh.skeleton.bones.map(b => b.name);
  const pelvis = P('Bip01_Pelvis'), spine2 = P('Bip01_Spine2'), neckP = P('Bip01_Neck');
  const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  const band = (x, a, b, f) => ss(a - f, a + f, x) * (1 - ss(b - f, b + f, x)); // soft window
  const v = V();
  const limb = (p, a, b, side) => {
    const ax = V().subVectors(b, a), len = ax.length(); ax.divideScalar(len);
    const t = V().subVectors(p, a).dot(ax) / len;
    const r = V().subVectors(p, a).addScaledVector(ax, -t * len);
    const F = Z.clone().addScaledVector(ax, -Z.dot(ax)).normalize();
    let Lo = V().crossVectors(ax, F).normalize();
    if (Lo.x * side < 0) Lo.negate();
    const th = Math.atan2(r.dot(Lo), r.dot(F)) / DEG; // 0 front, ±180 back, +90 lateral, −90 medial
    return { t, th };
  };
  for (let i = 0; i < n; i++) {
    let best = 0, bw = -1;
    for (let k = 0; k < 4; k++) { const w = sw.getComponent(i, k); if (w > bw) { bw = w; best = si.getComponent(i, k); } }
    const name = names[best] || '';
    mesh.getVertexPosition(i, v); mesh.localToWorld(v);
    const p = v, side = p.x >= 0 ? 1 : -1, s = side > 0 ? 2 : 1;
    const ax = Math.abs(p.x);
    if (/Thigh$/.test(name)) {
      const { t, th } = limb(p, P(bn('Thigh', s)), P(bn('Calf', s)), side), a = Math.abs(th);
      if (t < 0.3 && a > 105) W(i, 'glutes', (1 - ss(0.15, 0.3, t)) * ss(105, 125, a));
      W(i, 'quads', band(t, 0.1, 0.9, 0.06) * (1 - ss(70, 100, a)) * (th < -40 ? 1 - ss(-70, -40, -th) * 0 : 1));
      W(i, 'adductors', band(t, 0.02, 0.62, 0.08) * band(th, -150, -55, 12));
      W(i, 'hamstrings', band(t, 0.2, 0.9, 0.07) * ss(100, 125, a) * (t < 0.3 ? ss(0.2, 0.3, t) : 1));
    } else if (/Calf$/.test(name)) {
      const { t, th } = limb(p, P(bn('Calf', s)), P(bn('Foot', s)), side), a = Math.abs(th);
      W(i, 'calves', band(t, 0.04, 0.62, 0.08) * ss(85, 115, a));
    } else if (name === 'Bip01_Pelvis' || name === 'Bip01') {
      if (p.z < pelvis.z - 0.03) W(i, 'glutes', ss(pelvis.y + 0.08, pelvis.y - 0.02, p.y));
      else if (p.z > pelvis.z) {
        if (ax > 0.04 && p.y < pelvis.y + 0.03) W(i, 'hip-flexors', ss(0.04, 0.07, ax));
        else W(i, 'abs', ss(pelvis.y - 0.02, pelvis.y + 0.04, p.y) * (1 - ss(0.06, 0.09, ax)));
      }
    } else if (name === 'Bip01_Spine' || name === 'Bip01_Spine1' || name === 'Bip01_Spine2') {
      const front = p.z > -0.01 + (p.y - pelvis.y) * -0.05;
      if (front) {
        if (p.y > 1.255) W(i, 'chest', (1 - ss(0.15, 0.18, ax)) * ss(1.255, 1.29, p.y) * (1 - ss(1.43, 1.47, p.y)));
        else {
          W(i, 'abs', 1 - ss(0.055, 0.075, ax));
          W(i, 'obliques', ss(0.06, 0.085, ax) * (1 - ss(1.2, 1.25, p.y)));
        }
      } else {
        if (p.y < 1.2) W(i, 'lower-back', 1 - ss(0.06, 0.085, ax)), W(i, 'obliques', ss(0.08, 0.11, ax) * (1 - ss(1.12, 1.2, p.y)));
        if (p.y > 1.16) {
          W(i, 'lats', ss(0.045, 0.075, ax) * (1 - ss(1.36, 1.41, p.y)));
          W(i, 'upper-back', (1 - ss(0.08, 0.11, ax)) * ss(1.24, 1.3, p.y));
          if (p.y < 1.26) W(i, 'lower-back', (1 - ss(0.04, 0.06, ax)) * 0.6);
        }
      }
    } else if (name === 'Bip01_Neck') {
      if (p.z < neckP.z) W(i, 'upper-back', 1);
    } else if (/Clavicle$/.test(name)) {
      if (ax > 0.13) W(i, 'shoulders', ss(0.13, 0.16, ax));
      else if (p.z < spine2.z - 0.02) W(i, 'upper-back', 1);
      else if (p.y < 1.42) W(i, 'chest', 0.8);
    } else if (/UpperArm$/.test(name)) {
      const { t, th } = limb(p, P(bn('UpperArm', s)), P(bn('Forearm', s)), side), a = Math.abs(th);
      W(i, 'shoulders', 1 - ss(0.26, 0.38, t));
      W(i, 'biceps', ss(0.3, 0.42, t) * (1 - ss(0.85, 0.95, t)) * (1 - ss(70, 95, a)));
      W(i, 'triceps', ss(0.26, 0.38, t) * (1 - ss(0.85, 0.95, t)) * ss(95, 120, a));
    } else if (/Forearm$/.test(name)) {
      const { t } = limb(p, P(bn('Forearm', s)), P(bn('Hand', s)), side);
      W(i, 'forearms', band(t, 0.04, 0.72, 0.08));
    }
  }
  out.forEach((arr, k) => g.setAttribute('muscle' + k, new THREE.BufferAttribute(arr, 4)));
}

function addMuscleShader(mat, U) {
  mat.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', `#include <common>
attribute vec4 muscle0; attribute vec4 muscle1; attribute vec4 muscle2; attribute vec4 muscle3;
uniform vec4 uP[4]; uniform vec4 uS[4]; varying float vP; varying float vS;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>
vP = dot(muscle0, uP[0]) + dot(muscle1, uP[1]) + dot(muscle2, uP[2]) + dot(muscle3, uP[3]);
vS = dot(muscle0, uS[0]) + dot(muscle1, uS[1]) + dot(muscle2, uS[2]) + dot(muscle3, uS[3]);`);
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', `#include <common>
uniform vec3 uPC; uniform vec3 uSC; uniform float uPulse; uniform float uShow; varying float vP; varying float vS;`)
      .replace('#include <emissivemap_fragment>', `#include <emissivemap_fragment>
float mp = clamp(vP, 0.0, 1.0) * uShow, ms = clamp(vS, 0.0, 1.0) * uShow * (1.0 - clamp(vP, 0.0, 1.0));
float fres = pow(1.0 - clamp(abs(dot(normalize(normal), normalize(vViewPosition))), 0.0, 1.0), 2.2);
diffuseColor.rgb = mix(diffuseColor.rgb, uPC, mp * 0.2);
diffuseColor.rgb = mix(diffuseColor.rgb, uSC, ms * 0.1);
totalEmissiveRadiance += uPC * mp * uPulse * (0.45 + 1.6 * fres) + uSC * ms * (0.08 + 0.5 * fres);`);
  };
  mat.customProgramCacheKey = () => 'bloom-muscles';
}

// ------------------------------------------------------------------------------------------------
// Math helpers
// ------------------------------------------------------------------------------------------------
const _m = new THREE.Matrix4();
function basisQ(d, r, q = new THREE.Quaternion()) {
  const x = d.clone().normalize();
  const y = r.clone().addScaledVector(x, -r.dot(x));
  if (y.lengthSq() < 1e-8) y.copy(Math.abs(x.y) < 0.9 ? Y : Z).addScaledVector(x, -(Math.abs(x.y) < 0.9 ? Y : Z).dot(x));
  y.normalize();
  const z = V().crossVectors(x, y);
  _m.makeBasis(x, y, z);
  return q.setFromRotationMatrix(_m);
}
const _pq = new THREE.Quaternion();
function setWorldQ(bone, q) {
  bone.parent.getWorldQuaternion(_pq);
  bone.quaternion.copy(_pq.invert().multiply(q));
  bone.updateMatrixWorld(true);
}
const wpos = (o, v = V()) => o.getWorldPosition(v);
const wquat = (o, q = new THREE.Quaternion()) => o.getWorldQuaternion(q);

// ------------------------------------------------------------------------------------------------
// Figure
// ------------------------------------------------------------------------------------------------
class Rig {
  constructor(asset) {
    this.root = new THREE.Group();
    this.model = cloneSkinned(asset.fbx);
    this.root.add(this.model);
    this.model.updateMatrixWorld(true);
    this.bones = {};
    this.model.traverse(o => { if (o.isBone) this.bones[o.name] = o; if (o.isSkinnedMesh) this.mesh = o; });
    // per-figure body material (own muscle uniforms)
    this.U = {
      uP: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) }, uS: { value: [0, 1, 2, 3].map(() => new THREE.Vector4()) },
      uPC: { value: new THREE.Color('#ff3d72') }, uSC: { value: new THREE.Color('#ff9ab8') }, uPulse: { value: 0.6 }, uShow: { value: 1 },
    };
    this.mesh.material = this.mesh.material.map(m => {
      if (m.name !== 'body') return m;
      const c = m.clone(); addMuscleShader(c, this.U); return c;
    });
    const b = this.bones;
    this.bindLocal = new Map();
    for (const k in b) this.bindLocal.set(b[k], b[k].quaternion.clone());
    const P = n => wpos(b[n]);
    const Q = n => wquat(b[n]);
    this.pelvis0 = P('Bip01_Pelvis');
    // chain definitions: bind direction + bind reference axis (2D-equivalent rest = standing upright)
    this.pre = {};
    const def = (name, dirB, refB) => { this.pre[name] = basisQ(dirB, refB).invert().multiply(Q(name)); };
    for (const n of ['Bip01_Pelvis', 'Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Neck', 'Bip01_Head']) {
      this.pre[n + '|side'] = basisQ(Y, X).invert().multiply(Q(n));
      this.pre[n + '|front'] = basisQ(Y, Z).invert().multiply(Q(n));
    }
    this.len = {}; this.h0 = {};
    for (const s of [1, 2]) {
      const th = P(bn('Thigh', s)), ca = P(bn('Calf', s)), ft = P(bn('Foot', s));
      def(bn('Thigh', s), V().subVectors(ca, th), X);
      def(bn('Calf', s), V().subVectors(ft, ca), X);
      def(bn('Foot', s), Z, X);
      const ua = P(bn('UpperArm', s)), fa = P(bn('Forearm', s)), ha = P(bn('Hand', s));
      const ub = V().subVectors(fa, ua).normalize(), lb = V().subVectors(ha, fa).normalize();
      const h0 = V().crossVectors(ub, lb).normalize();
      this.h0[s] = { ub, h0 };
      def(bn('UpperArm', s), ub, h0);
      def(bn('Forearm', s), lb, h0);
      this.len['arm' + s] = [ua.distanceTo(fa), fa.distanceTo(ha)];
      this.len['leg' + s] = [th.distanceTo(ca), ca.distanceTo(ft)];
      // hand frame: fingers direction + palm normal (for planted hands)
      const mid = P(bn('Finger2', s)), idx = P(bn('Finger1', s)), pin = P(bn('Finger4', s));
      const fd = V().subVectors(mid, ha).normalize();
      const across = V().subVectors(pin, idx).normalize();
      let palm = V().crossVectors(fd, across).normalize();
      this.pre['hand' + s] = { fd, across };
      const medial = V(s === 1 ? 1 : -1, 0, 0);
      const pn = V().crossVectors(fd, across).normalize(); if (pn.dot(medial) < 0) pn.negate();
      this.palmLocal = this.palmLocal || {};
      this.palmLocal[s] = pn.clone().applyQuaternion(Q(bn('Hand', s)).invert());
      this.flexSign = this.flexSign || {};
      this.flexSign[s] = V().crossVectors(h0, lb).z >= 0 ? 1 : -1;
      this.handBindQ = this.handBindQ || {};
      this.handBindQ[s] = Q(bn('Hand', s));
      this.palmCenter = this.palmCenter || {};
      this.palmCenter[s] = b[bn('Hand', s)].worldToLocal(ha.clone().lerp(mid, 0.55));
      // foot surface points in foot/toe local space
      const toe = P(bn('Toe0', s));
      this.heel = this.heel || {}; this.toeTip = this.toeTip || {};
      this.heel[s] = b[bn('Foot', s)].worldToLocal(V(ft.x, 0.0, ft.z - 0.05));
      this.toeTip[s] = b[bn('Toe0', s)].worldToLocal(V(toe.x, 0.005, toe.z + 0.075));
    }
    // fingers
    this.fingers = { 1: [], 2: [] };
    for (const k in b) { const m = /^Bip01_([RL])_Finger(\d)(\d?)$/.exec(k); if (m) this.fingers[m[1] === 'R' ? 1 : 2].push({ bone: b[k], thumb: m[2] === '0', seg: m[3] ? +m[3] : 0 }); }
    // sample vertices for floor contact
    const g = this.mesh.geometry, n = g.attributes.position.count, names = this.mesh.skeleton.bones.map(x => x.name);
    this.samples = [];
    for (let i = 0; i < n; i += 9) {
      let best = 0, bw = -1;
      for (let k = 0; k < 4; k++) { const w = g.attributes.skinWeight.getComponent(i, k); if (w > bw) { bw = w; best = g.attributes.skinIndex.getComponent(i, k); } }
      const name = names[best];
      let limb = null;
      const m = /_(R|L)_(Forearm|Hand|Finger|Calf|Foot|Toe)/.exec(name);
      if (m) limb = (/Forearm|Hand|Finger/.test(m[2]) ? 'hand' : 'foot') + (m[1] === 'R' ? 1 : 2);
      this.samples.push([i, limb]);
    }
    // real ankle height above the shoe sole (IK foot targets on the floor use it)
    let sole = Infinity; const vv = V();
    for (const [i, limb] of this.samples) if (limb === 'foot1') { this.mesh.getVertexPosition(i, vv); this.mesh.localToWorld(vv); sole = Math.min(sole, vv.y); }
    if (isFinite(sole)) R3.ankle = P(bn('Foot', 1)).y - sole;
    // hip axis (her right → left) in pelvis-local space: knees flex around it
    this.latLocal = X.clone().applyQuaternion(Q('Bip01_Pelvis').invert());
  }

  reset() { for (const [bone, q] of this.bindLocal) bone.quaternion.copy(q); this.root.position.set(0, 0, 0); this.model.updateMatrixWorld(true); }

  // 2D vector → 3D direction (with foreshortening as depth)
  // sign: −1 sends the foreshortened depth the other way (side view: across the body instead of out
  // to its own side; front view: backwards instead of toward the camera). Lfix: explicit length factor.
  dir(v2, len, view, s, extraLat = 0, sign = 1, Lfix = null) {
    const l2 = Math.hypot(v2[0], v2[1]);
    const L = Lfix ?? (len ? Math.min(1, l2 / len) : 1);
    const ip = view === 'front' ? V(v2[0], -v2[1], 0) : V(0, -v2[1], v2[0]);
    if (ip.lengthSq() < 1e-10) ip.copy(view === 'front' ? Z : X);
    ip.normalize().multiplyScalar(L);
    const out = view === 'front' ? Z.clone() : V(s === 1 ? -1 : 1, 0, 0);
    ip.addScaledVector(out, sign * Math.sqrt(Math.max(0, 1 - L * L)) + extraLat);
    return ip.normalize();
  }

  aim(key, d, r) { setWorldQ(this.bones[key.split('|')[0]], basisQ(d, r).multiply(this.pre[key])); }

  legHinge(u, l) {
    const def = X.clone().addScaledVector(u, -X.dot(u)).normalize();
    const c = V().crossVectors(u, l);
    if (c.dot(def) < 0 && c.length() < 0.5) c.negate();
    return c.addScaledVector(def, 0.12).normalize();
  }
  armHinge(s, u, l) {
    const { ub, h0 } = this.h0[s];
    const def = h0.clone().applyQuaternion(new THREE.Quaternion().setFromUnitVectors(ub, u));
    def.addScaledVector(u, -def.dot(u)).normalize();
    const c = V().crossVectors(u, l);
    return c.addScaledVector(def, 0.12).normalize();
  }

  pose(S, opts) {
    const { J, C } = S, view = C.view, b = this.bones;
    const P0 = this._P0 = J._pose || {};
    const sg = k => ((P0[k] ?? 1) < 0 ? -1 : 1);
    this.reset();
    const tk = view === 'front' ? '|front' : '|side', ref = view === 'front' ? Z : X;
    const bez = (s) => { const a = J.pelvis, c = J.torC, n = J.neck; return [2 * (1 - s) * (c[0] - a[0]) + 2 * s * (n[0] - c[0]), 2 * (1 - s) * (c[1] - a[1]) + 2 * s * (n[1] - c[1])]; };
    const Ltor = Math.min(1, Math.abs(P0.L_tor ?? 1));
    // Reuse the authored phase interpolation in both directions. The 3D
    // shoulder solve below is independent of the 2D athlete's arm length.
    const phase = i => opts.fixedBar
      ? THREE.MathUtils.clamp((J.pelvis[1] - C.frames[i].place.pin[2]) /
          (C.frames[i+1].place.pin[2] - C.frames[i].place.pin[2]), 0, 1)
      : 0;
    const set = phase(0), lift = phase(1);
    const lean = (4.5 - 1.52*set - 8.08*lift) * DEG;
    const tdir = s => opts.fixedBar ? V(0, Math.cos(lean), Math.sin(lean)) : this.dir(bez(s), 0, view, 1, 0, sg('L_tor'), Ltor);
    // torso + head
    this.aim('Bip01_Pelvis' + tk, tdir(0.02), ref);
    this.aim('Bip01_Spine' + tk, tdir(0.25), ref);
    this.aim('Bip01_Spine1' + tk, tdir(0.5), ref);
    this.aim('Bip01_Spine2' + tk, tdir(0.78), ref);
    const ha = J.headA * DEG, hd = this.dir([Math.sin(ha), Math.cos(ha)], 0, view, 1);
    this.aim('Bip01_Neck' + tk, tdir(1).add(hd).normalize(), ref);
    this.aim('Bip01_Head' + tk, hd, ref);
    // torso twist (pose key tw, degrees; + turns the chest toward her left), spread up the spine
    const tw = (P0.tw || 0) * DEG;
    let qArm = null;
    if (tw) {
      const ax = tdir(0.5);
      const names = ['Bip01_Spine', 'Bip01_Spine1', 'Bip01_Spine2', 'Bip01_Neck', 'Bip01_Head'], fr = [0.25, 0.55, 0.85, 0.92, 0.85];
      const qs = names.map(n => wquat(b[n]));
      names.forEach((n, i) => setWorldQ(b[n], new THREE.Quaternion().setFromAxisAngle(ax, tw * fr[i]).multiply(qs[i])));
      qArm = new THREE.Quaternion().setFromAxisAngle(ax, tw * 0.85);
    }
    this.qArm = qArm;
    // head turn (hy, + toward her left) on top of the twist; neck takes a third of it
    if (P0.hy) {
      const ax = tdir(1), names = ['Bip01_Neck', 'Bip01_Head'], fr = [0.35, 1];
      const qs = names.map(n => wquat(b[n]));
      names.forEach((n, i) => setWorldQ(b[n], new THREE.Quaternion().setFromAxisAngle(ax, P0.hy * DEG * fr[i]).multiply(qs[i])));
    }
    // breathing: a slow, small chest rise (about 4.2 s per breath) so holds never look frozen
    const br = Math.sin(((S.t || 0) / (opts.fixedBar ? C.cycle : 4200)) * Math.PI * 2);
    {
      const sp2 = b.Bip01_Spine2, q0 = wquat(sp2);
      const ax = this.latLocal.clone().applyQuaternion(wquat(b.Bip01_Pelvis));
      setWorldQ(sp2, new THREE.Quaternion().setFromAxisAngle(ax, -br * 1.1 * DEG).multiply(q0));
      for (const s of [1, 2]) {
        const cl = b[bn('Clavicle', s)], qc = wquat(cl);
        setWorldQ(cl, new THREE.Quaternion().setFromAxisAngle(Z, (s === 1 ? -1 : 1) * (br + 1) * 0.6 * DEG).multiply(qc));
      }
    }
    const latW = this.latLocal.clone().applyQuaternion(wquat(b.Bip01_Pelvis));
    this.latW = latW;
    // rotate a two-bone limb about its root→end axis so the middle joint moves outward by ang degrees
    const turnOut = (u, l, l1, l2, ang, s, lat) => {
      if (!ang) return;
      const ax = u.clone().multiplyScalar(l1).addScaledVector(l, l2).normalize();
      const off = u.clone().addScaledVector(ax, -u.dot(ax));
      if (off.lengthSq() < 1e-6) return;
      const Lo = lat.clone().multiplyScalar(s === 1 ? -1 : 1);
      const sgn = V().crossVectors(ax, off).dot(Lo) < 0 ? -1 : 1;
      const q = new THREE.Quaternion().setFromAxisAngle(ax, ang * DEG * sgn);
      u.applyQuaternion(q); l.applyQuaternion(q);
    };
    // Retract the shoulder girdle during the initial set.
    for (const s of [1, 2]) {
      const u = this.dir([J['elbow' + s][0] - J['shoulder' + s][0], J['elbow' + s][1] - J['shoulder' + s][1]], LEN.ua * 1.0001, view, s);
      // Depress the clavicles as the chest rises. A small side-specific
      // correction offsets the rig's shoulder-height difference at the top.
      const up = opts.fixedBar
        ? 0.74 * (1 - set) - 0.40 * (set - lift) - lift * (s === 1 ? 0.13 : 0.59)
        : Math.max(0, u.y - 0.2);
      if (set) {
        const cl = b[bn('Clavicle', s)];
        setWorldQ(cl, new THREE.Quaternion().setFromAxisAngle(Y, (s === 1 ? -1 : 1) * (set * 0.64 - lift * 0.40)).multiply(wquat(cl)));
      }
      if (up !== 0) {
        const cl = b[bn('Clavicle', s)];
        // Signed rotation allows depression as well as elevation.
        const q = new THREE.Quaternion().setFromAxisAngle(Z, (s === 1 ? -1 : 1) * up * 16 * DEG);
        setWorldQ(cl, q.multiply(wquat(cl)));
      }
    }
    const footQ = {};
    for (const s of [1, 2]) {
      const vec = (a, c) => [J[c + s][0] - J[a + s][0], J[c + s][1] - J[a + s][1]];
      // legs
      const u = this.dir(vec('hip', 'knee'), LEN.th, view, s, 0, sg('L_th' + s)), l = this.dir(vec('knee', 'ankle'), LEN.sh, view, s, 0, sg('L_sh' + s));
      if (opts.fixedBar) {
        const angle = 18.8 * DEG - lean;
        u.set((s === 1 ? 1 : -1) * .035, -Math.cos(angle), Math.sin(angle)).normalize();
        l.copy(u).applyAxisAngle(X, 3 * DEG);
      }
      turnOut(u, l, ...this.len['leg' + s], P0['ko' + s] || 0, s, latW);
      const h = this.legHinge(u, l);
      this.aim(bn('Thigh', s), u, h);
      this.aim(bn('Calf', s), l, h);
      const f = this.dir(vec('ankle', 'toe'), LEN.ft, view, s, 0, sg('L_ft' + s));
      const fr = view === 'front' ? X.clone() : h;
      this.aim(bn('Foot', s), f, fr);
      footQ[s] = wquat(b[bn('Foot', s)]);
      // arms (slight abduction in profile so arms clear the hips)
      const ua = this.dir(vec('shoulder', 'elbow'), LEN.ua, view, s, view === 'side' ? 0.13 : 0.14, sg('L_ua' + s));
      const fa = this.dir(vec('elbow', 'hand'), LEN.fa, view, s, view === 'side' ? 0.04 : 0.12, sg('L_fa' + s));
      if (qArm) { ua.applyQuaternion(qArm); fa.applyQuaternion(qArm); }
      turnOut(ua, fa, ...this.len['arm' + s], P0['eo' + s] || 0, s, qArm ? latW.clone().applyQuaternion(qArm) : latW);
      const ah = this.armHinge(s, ua, fa);
      this.aim(bn('UpperArm', s), ua, ah);
      this.aim(bn('Forearm', s), fa, ah);
      this.hinge = this.hinge || {}; this.hinge[s] = ah;
    }
    // ---- placement
    const corr = pl => this.placement(pl, S);
    const cA = corr(S.A.place), cB = S.u > 0 && S.B.place !== S.A.place ? corr(S.B.place) : cA;
    const c = cA.clone().lerp(cB, S.u);
    c.y += K * (J.air || 0);
    if (opts.fixedBar) c.z -= 0.038 + 0.048 * set;
    this.root.position.copy(c);
    this.root.updateMatrixWorld(true);
    // floor clamp: pinned poses (lying, kneeling) were placed from 2D radii and could sink into the
    // floor; nothing but IK-planted hands/feet may go below it.
    if (S.A.place?.pin || S.B.place?.pin) {
      const skip = J._limbs || new Set(), v = V();
      let low = Infinity;
      for (const [i, limb] of this.samples) {
        if (limb && skip.has(limb)) continue;
        this.mesh.getVertexPosition(i, v); this.mesh.localToWorld(v);
        if (v.y < low) low = v.y;
      }
      if (low < 0) { this.root.position.y -= low; this.root.updateMatrixWorld(true); }
    }
    // Keep the grip planted while the scapulae set. Solve the body's height
    // from the fixed wrist, actual arm lengths and desired elbow extension.
    if (opts.fixedBar) {
      const [a,b] = this.len.arm1;
      const wrist = this.map2(...C.spec.ik.hand1.slice(0,2), view, R2.hand, R3.hand, K*C.spec.ik.hand1[3]);
      const shoulder = wpos(this.bones.Bip01_R_UpperArm);
      const reach2 = a*a + b*b - 2*a*b*Math.cos((170.5 - 2.5*set)*DEG);
      const drop = Math.sqrt(Math.max(0, reach2 - (wrist.x-shoulder.x)**2 - (wrist.z-shoulder.z)**2));
      this.root.position.y += (wrist.y - drop - shoulder.y) * (1-lift)**8;
      this.root.updateMatrixWorld(true);
    }
    // ---- 3D IK for planted limbs
    for (const limb of J._limbs || []) {
      const tA = S.A.ik[limb], tB = S.u > 0 ? S.B.ik[limb] : tA;
      // The bar stays in world space even while the pelvis moves back.
      const fixed = opts.fixedBar ? this.map2(tA[0], tA[1], view, R2.hand, R3.hand, K*tA[3]) : null;
      this.solveIK(limb, tA, tB, S.u, view, footQ, fixed, lift);
    }
    // ---- hands & fingers
    const grips = opts.grips || {};
    for (const s of [1, 2]) {
      const planted = (J._limbs || new Set()).has('hand' + s) && !grips[s];
      if (planted) this.flattenHand(s, view);
      else if (opts.gripType?.[s]) this.twistForearm(s, opts.gripType[s]);
      if (opts.fixedBar) {
        // Keep the knuckle line parallel to the bar even as the elbows flare.
        setWorldQ(b[bn('Hand', s)], this.barOrientation(s));
      }
      this.curlFingers(s, grips[s] ? 1 : planted ? 0.08 : Math.max(0, Math.min(1, P0['gr' + s] ?? 0.32)));
    }
  }

  point(name) {
    const b = this.bones, m = /^(\D+)(\d)?$/.exec(name), base = m[1], s = +(m[2] || 1);
    switch (base) {
      case 'pelvis': return wpos(b.Bip01_Pelvis);
      case 'torMid': return wpos(b.Bip01_Spine1);
      case 'neck': return wpos(b.Bip01_Neck);
      case 'head': return wpos(b.Bip01_Head).add(Y.clone().applyQuaternion(wquat(b.Bip01_Head)).multiplyScalar(0));
      case 'shoulder': return wpos(b[bn('UpperArm', s)]);
      case 'hip': return wpos(b[bn('Thigh', s)]);
      case 'knee': return wpos(b[bn('Calf', s)]);
      case 'ankle': return wpos(b[bn('Foot', s)]);
      case 'toe': return b[bn('Toe0', s)].localToWorld(this.toeTip[s].clone());
      case 'heel': return b[bn('Foot', s)].localToWorld(this.heel[s].clone());
      case 'elbow': return wpos(b[bn('Forearm', s)]);
      case 'hand': return wpos(b[bn('Hand', s)]);
    }
    return wpos(b.Bip01_Pelvis);
  }

  map2(x, y, view, r2 = 0, r3 = 0, lat = 0) {
    const Yv = K * (-y - r2) + r3;
    return view === 'front' ? V(K * x, Yv, lat) : V(lat, Yv, K * x);
  }

  placement(pl, S) {
    const view = S.C.view;
    this.root.position.set(0, 0, 0); this.model.updateMatrixWorld(true);
    if (pl.pin) {
      const [n, x, y] = pl.pin, base = n.replace(/\d$/, '');
      const p = this.point(n), tgt = this.map2(x, y, view, R2[base] ?? 0, R3[base] ?? 0);
      const c = tgt.sub(p);
      if (view === 'front') c.z = 0; else c.x = 0;
      return c;
    }
    const [n, x] = typeof pl.anchor === 'string' ? [pl.anchor, 0] : pl.anchor;
    const p = this.point(n);
    const skip = S.J._limbs || new Set();
    let low = Infinity;
    const v = V();
    for (const [i, limb] of this.samples) {
      if (limb && skip.has(limb)) continue;
      this.mesh.getVertexPosition(i, v); this.mesh.localToWorld(v);
      if (v.y < low) low = v.y;
    }
    return view === 'front' ? V(K * (x ?? 0) - p.x, -low, 0) : V(0, -low, K * (x ?? 0) - p.z);
  }

  // IK target forms:  [x, y, bend?, d?]  world 2D point; d = sideways distance from the body midline in
  //   units (side view, outward to that hand/foot's own side; 0 = hands together) or forward depth
  //   (front view, + toward the camera). Without d the 2D pose's own depth is kept.
  //   { at: 'head'|'neck'|'torMid'|'pelvis'|'shoulder1'|…, x, y, d, bend }  offset from a body point.
  resolveTarget(t, s, arm, view, end) {
    const b = this.bones, pel = wpos(b.Bip01_Pelvis);
    const lat = (v, d) => { if (view === 'front') v.z += K * d; else v.x += (s === 1 ? -1 : 1) * K * d; };
    if (Array.isArray(t)) {
      const base = arm ? 'hand' : 'ankle';
      const v = this.map2(t[0], t[1], view, R2[base], R3[base], 0);
      if (t[3] == null) { if (view === 'front') v.z = end.z; else v.x = end.x; }
      else { if (view === 'front') v.z = pel.z; else v.x = pel.x; lat(v, t[3]); }
      return v;
    }
    const v = this.point(t.at || 'torMid');
    if (view === 'front') v.x += K * (t.x || 0); else v.z += K * (t.x || 0);
    v.y -= K * (t.y || 0);
    lat(v, t.d || 0);
    return v;
  }

  solveIK(limb, tA, tB, uu, view, footQ, tgt3 = null, lift = 0) {
    const s = +limb.slice(-1), arm = limb.startsWith('hand'), b = this.bones;
    const [n1, n2, n3] = arm ? [bn('UpperArm', s), bn('Forearm', s), bn('Hand', s)] : [bn('Thigh', s), bn('Calf', s), bn('Foot', s)];
    const root = wpos(b[n1]), mid = wpos(b[n2]), end = wpos(b[n3]);
    let tgt, w = 1;
    if (tgt3) tgt = tgt3.clone();
    else if (tA && tB) tgt = this.resolveTarget(tA, s, arm, view, end).lerp(this.resolveTarget(tB, s, arm, view, end), uu);
    else { tgt = this.resolveTarget(tA || tB, s, arm, view, end); w = tA ? 1 - uu : uu; }
    tgt.lerpVectors(end, tgt, w);
    const [l1, l2] = this.len[(arm ? 'arm' : 'leg') + s];
    // stop just short of full reach: a dead-straight limb has no defined bend direction and snaps
    const d = V().subVectors(tgt, root), dist = Math.min((l1 + l2) * 0.997, Math.max(Math.abs(l1 - l2) + 0.002, d.length()));
    const dir = d.normalize();
    const pole = V().subVectors(mid, root); pole.addScaledVector(dir, -pole.dot(dir));
    if (arm && lift) {
      const tucked = V(s === 1 ? -0.74 : 0.74, -1, 0);
      tucked.addScaledVector(dir, -tucked.dot(dir)).normalize();
      pole.normalize().lerp(tucked, lift);
    }
    if (!arm) {
      // Knees only flex one way: the knee sits on the side dir × hipAxis of the hip→ankle line.
      // The 2D-derived knee can sit on either side when the leg is nearly straight (proportions
      // differ), which made knees snap back and forth; keep its sideways turn-out when it agrees.
      const L = this.latLocal.clone().applyQuaternion(wquat(b.Bip01_Pelvis));
      const ant = V().crossVectors(dir, L);
      if (ant.lengthSq() > 0.04) {
        ant.normalize();
        const fk = pole.length() > 1e-4 ? pole.clone().normalize() : null;
        pole.copy(ant);
        // blend smoothly (no switch) so turned-out knees (sumo, lateral lunge) don't pop
        if (fk) pole.addScaledVector(fk, THREE.MathUtils.smoothstep(fk.dot(ant), -0.35, 0.35));
      }
    }
    if (arm) {
      // elbows default to pointing back (and a little out); a tiny bias keeps near-straight arms stable
      const up = V().subVectors(wpos(b.Bip01_Neck), wpos(b.Bip01_Pelvis)).normalize();
      const back = V().crossVectors(this.latW || X, up).negate();
      back.addScaledVector(this.latW || X, (s === 1 ? -1 : 1) * 0.3);
      back.addScaledVector(dir, -back.dot(dir));
      if (back.lengthSq() > 1e-6) pole.addScaledVector(back.normalize(), 0.012);
    }
    if (pole.lengthSq() < 1e-8) pole.copy(arm ? V(0, 0, -1) : Z).addScaledVector(dir, -dir.dot(arm ? V(0, 0, -1) : Z));
    pole.normalize();
    // knee turn-out (ko) / elbow flare (eo) pose keys rotate the bend plane about the limb axis
    const ang = (this._P0?.[(arm ? 'eo' : 'ko') + s] || 0) * DEG;
    if (ang && this.latW) {
      const Lo = this.latW.clone().multiplyScalar(s === 1 ? -1 : 1);
      const sgn = V().crossVectors(dir, pole).dot(Lo) < 0 ? -1 : 1;
      pole.applyAxisAngle(dir, ang * sgn).normalize();
    }
    const a = (l1 * l1 - l2 * l2 + dist * dist) / (2 * dist), h = Math.sqrt(Math.max(0, l1 * l1 - a * a));
    const m2 = root.clone().addScaledVector(dir, a).addScaledVector(pole, h);
    const e2 = root.clone().addScaledVector(dir, dist);
    const u = V().subVectors(m2, root).normalize(), l = V().subVectors(e2, m2).normalize();
    const hinge = arm ? this.armHinge(s, u, l) : this.legHinge(u, l);
    if (arm) this.hinge[s] = hinge;
    this.aim(n1, u, hinge);
    this.aim(n2, l, hinge);
    if (!arm && footQ[s]) setWorldQ(b[n3], footQ[s]);
  }

  flattenHand(s, view) {
    const hand = this.bones[bn('Hand', s)];
    const { fd, across } = this.pre['hand' + s];
    // target: fingers forward-ish, palm down
    const fwd = view === 'front' ? V(s === 1 ? -0.25 : 0.25, 0, 1).normalize() : V(s === 1 ? -0.12 : 0.12, 0, 1).normalize();
    const acrossT = V(s === 1 ? -1 : 1, 0, 0).addScaledVector(fwd, -(s === 1 ? -1 : 1) * fwd.x).normalize();
    // rotation that takes bind (fd, across) frame → target frame; apply to bind world quat of hand
    const qt = basisQ(fwd, acrossT).multiply(basisQ(fd, across).invert()).multiply(this.handBindQ[s]);
    setWorldQ(hand, qt);
  }

  // Pronate/supinate: spin forearm (40%) + hand (60%) about the forearm axis so the palm faces `type`.
  twistForearm(s, type) {
    const b = this.bones, fa = b[bn('Forearm', s)], hand = b[bn('Hand', s)];
    const f = V().subVectors(wpos(hand), wpos(fa)).normalize();
    const flex = V().crossVectors(this.hinge[s], f).multiplyScalar(this.flexSign[s]);
    const tp = type === 'sup' ? flex : type === 'pro' ? flex.clone().negate()
      : type === 'fwd' ? Z.clone() : type === 'down' ? V(0, -1, 0) : V(s === 1 ? 1 : -1, 0, 0);
    const pn = this.palmLocal[s].clone().applyQuaternion(wquat(hand));
    const a = pn.addScaledVector(f, -pn.dot(f)), t = tp.addScaledVector(f, -tp.dot(f));
    if (a.lengthSq() < 1e-6 || t.lengthSq() < 1e-6) return;
    a.normalize(); t.normalize();
    const ang = Math.atan2(V().crossVectors(a, t).dot(f), a.dot(t));
    setWorldQ(fa, new THREE.Quaternion().setFromAxisAngle(f, ang * 0.4).multiply(wquat(fa)));
    setWorldQ(hand, new THREE.Quaternion().setFromAxisAngle(f, ang * 0.6).multiply(wquat(hand)));
  }

  curlFingers(s, amt) {
    for (const f of this.fingers[s]) {
      const base = this.bindLocal.get(f.bone);
      const a = (f.thumb ? 0.35 : 1) * amt * (f.seg === 0 ? 55 : f.seg === 1 ? 75 : 50) * DEG;
      f.bone.quaternion.copy(base).multiply(new THREE.Quaternion().setFromAxisAngle(Z, f.thumb ? a * 0.5 : a));
    }
    this.bones[bn('Hand', s)].updateMatrixWorld(true);
  }

  barOrientation(s) {
    const { fd, across } = this.pre['hand' + s];
    return basisQ(V(0, 1, 0.23), V(s === 1 ? -1 : 1, 0, 0))
      .multiply(basisQ(fd, across).invert()).multiply(this.handBindQ[s]);
  }

  palm(s) { return this.bones[bn('Hand', s)].localToWorld(this.palmCenter[s].clone()); }
  handAcross(s) {
    const h = this.bones[bn('Hand', s)];
    const a = wpos(this.bones[bn('Finger1', s)]), p = wpos(this.bones[bn('Finger4', s)]);
    return p.sub(a).normalize();
  }

  setMuscles(primary = [], secondary = []) {
    const set = (arr, list) => { arr.forEach(v4 => v4.set(0, 0, 0, 0)); for (const m of list) { const k = MI[m]; if (k == null) continue; arr[k >> 2].setComponent(k & 3, 1); } };
    set(this.U.uP.value, primary);
    set(this.U.uS.value, secondary.filter(m => !primary.includes(m)));
  }
}

// ------------------------------------------------------------------------------------------------
// Props
// ------------------------------------------------------------------------------------------------
const PM = {
  metal: new THREE.MeshStandardMaterial({ color: '#8d9099', metalness: 0.85, roughness: 0.32 }),
  dark: new THREE.MeshStandardMaterial({ color: '#2a2b31', metalness: 0.3, roughness: 0.55 }),
  rubber: new THREE.MeshStandardMaterial({ color: '#1d1e22', metalness: 0.05, roughness: 0.8 }),
  pad: new THREE.MeshStandardMaterial({ color: '#30323b', roughness: 0.6 }),
  wood: new THREE.MeshStandardMaterial({ color: '#c79a62', roughness: 0.75 }),
  wall: new THREE.MeshStandardMaterial({ color: '#2b2b35', roughness: 0.95 }),
  mat: new THREE.MeshStandardMaterial({ color: '#7a5cc9', roughness: 0.9 }),
  band: new THREE.MeshStandardMaterial({ color: '#4fc6cf', roughness: 0.6 }),
  rope: new THREE.MeshStandardMaterial({ color: '#ff9e6d', roughness: 0.6 }),
  kb: new THREE.MeshStandardMaterial({ color: '#2f3138', metalness: 0.5, roughness: 0.45 }),
};
const cyl = (r, h, mat, seg = 20) => { const m = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, seg), mat); m.castShadow = m.receiveShadow = true; return m; };
const boxm = (w, h, d, mat) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.castShadow = m.receiveShadow = true; return m; };

function dumbbell() {
  const g = new THREE.Group();
  const handle = cyl(0.014, 0.13, PM.metal); handle.rotation.z = Math.PI / 2; g.add(handle);
  for (const sx of [-1, 1]) { const h = cyl(0.048, 0.075, PM.rubber, 6); h.rotation.z = Math.PI / 2; h.position.x = sx * 0.1; g.add(h); }
  return g;
}
function kettlebell() {
  const g = new THREE.Group();
  const ball = new THREE.Mesh(new THREE.SphereGeometry(0.085, 28, 20), PM.kb); ball.castShadow = true; ball.position.y = -0.13; g.add(ball);
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 10, 28, Math.PI), PM.kb); handle.position.y = -0.06; handle.castShadow = true; g.add(handle);
  for (const sx of [-1, 1]) { const p = cyl(0.012, 0.05, PM.kb); p.position.set(sx * 0.055, -0.085, 0); g.add(p); }
  return g;
}
function barbell() {
  const g = new THREE.Group();
  const bar = cyl(0.014, 2.0, PM.metal); bar.rotation.z = Math.PI / 2; g.add(bar);
  for (const sx of [-1, 1]) {
    const p = cyl(0.17, 0.045, PM.rubber, 32); p.rotation.z = Math.PI / 2; p.position.x = sx * 0.78; g.add(p);
    const c = cyl(0.03, 0.06, PM.metal); c.rotation.z = Math.PI / 2; c.position.x = sx * 0.72; g.add(c);
  }
  return g;
}
const _up = V(0, 1, 0);
function stretch(mesh, a, b) {
  const d = V().subVectors(b, a), L = d.length();
  mesh.position.copy(a).addScaledVector(d, 0.5);
  mesh.scale.set(1, Math.max(0.001, L), 1);
  mesh.quaternion.setFromUnitVectors(_up, d.normalize());
}

function buildProps(C, rig, scene) {
  const view = C.view, ups = [], grips = {}, gripType = {};
  const P2 = (x, y) => rig.map2(x, y, view);
  const along = (x0, x1) => view === 'front' ? [K * x0, K * x1] : [K * x0, K * x1];
  for (const pr of C.props) {
    switch (pr.type) {
      case 'bench': {
        const w = (pr.w ?? 90) * K, h = ((pr.h ?? 38) + 8) * K, x = (pr.x ?? 0) * K; // 2D pad top = h + 8
        const g = new THREE.Group();
        const pad = boxm(view === 'front' ? w : 0.42, 0.07, view === 'front' ? 0.42 : w, PM.pad); pad.position.y = h - 0.035; g.add(pad);
        for (const e of [0.12, 0.88]) {
          const leg = boxm(view === 'front' ? 0.05 : 0.26, h - 0.07, view === 'front' ? 0.26 : 0.05, PM.dark);
          leg.position.y = (h - 0.07) / 2;
          if (view === 'front') leg.position.x = -w / 2 + e * w; else leg.position.z = -w / 2 + e * w;
          g.add(leg);
        }
        if (view === 'front') g.position.x = x + w / 2; else g.position.z = x + w / 2;
        scene.add(g); break;
      }
      case 'box': {
        const w = (pr.w ?? 50) * K, h = (pr.h ?? 36) * K, x = (pr.x ?? 0) * K;
        const m = boxm(view === 'front' ? w : 0.45, h, view === 'front' ? 0.45 : w, PM.wood);
        m.position.y = h / 2; if (view === 'front') m.position.x = x + w / 2; else m.position.z = x + w / 2;
        scene.add(m); break;
      }
      case 'wall': {
        const x = (pr.x ?? 0) * K;
        const m = boxm(view === 'front' ? 0.05 : 2.4, 2.4, view === 'front' ? 2.4 : 0.05, PM.wall);
        m.position.y = 1.2; if (view === 'front') m.position.x = x - 0.025; else m.position.z = x - 0.025;
        scene.add(m); break;
      }
      case 'mat': {
        const w = (pr.w ?? 160) * K, x = (pr.x ?? 0) * K;
        const m = boxm(view === 'front' ? w : 0.62, 0.008, view === 'front' ? 0.62 : w, PM.mat);
        m.position.y = 0.004; if (view === 'front') m.position.x = x + w / 2; else m.position.z = x + w / 2;
        m.castShadow = false; scene.add(m); break;
      }
      case 'bar': {
        const y = rig.map2(0, pr.y, view, R2.hand, R3.hand).y + 0.035;
        if (view !== 'front' && Math.abs((pr.x2 ?? 0) - (pr.x1 ?? 0)) < 60) {
          // short bar in profile = a band anchor post (rack upright with a peg)
          const yy = K * -pr.y, g = new THREE.Group();
          const post = boxm(0.06, 2.1, 0.06, PM.dark); post.position.y = 1.05; g.add(post);
          const peg = cyl(0.012, 0.09, PM.metal); peg.rotation.x = Math.PI / 2; peg.position.set(0, yy, -0.045); g.add(peg);
          const foot = boxm(0.5, 0.03, 0.5, PM.dark); foot.position.y = 0.015; g.add(foot);
          g.position.z = K * (pr.x1 ?? 0) + 0.03;
          scene.add(g); break;
        }
        const g = new THREE.Group();
        const bar = cyl(0.016, 1.3, PM.metal); bar.rotation.z = Math.PI / 2; bar.position.y = y; g.add(bar);
        for (const sx of [-1, 1]) { const p = cyl(0.03, y + 0.05, PM.dark); p.position.set(sx * 0.62, (y + 0.05) / 2, 0); g.add(p); }
        const mid = ((pr.x1 ?? -20) + (pr.x2 ?? 20)) / 2 * K;
        if (view === 'front') { g.position.x = mid; } else g.position.z = mid;
        if (view === 'front') { bar.scale.y = Math.max(1, Math.abs((pr.x2 - pr.x1) * K) / 1.3); }
        scene.add(g); grips[1] = grips[2] = true; break;
      }
      case 'anchor': {
        const p = P2(pr.x, pr.y);
        const m = cyl(0.025, 0.06, PM.dark); m.rotation.x = Math.PI / 2; m.position.copy(p); scene.add(m); break;
      }
      case 'dumbbell': {
        const hands = pr.hand === 1 || pr.hand === 2 ? [pr.hand] : [1, 2];
        if (pr.one && hands.length > 1) {
          // a single dumbbell cupped in both hands (goblet / overhead extension): stands vertical
          const d = dumbbell(); scene.add(d); grips[1] = grips[2] = true;
          ups.push(() => {
            d.position.copy(rig.palm(1).lerp(rig.palm(2), 0.5));
            const ax = V().subVectors(rig.palm(2), rig.palm(1)); ax.y = 0;
            const vert = V(0, 1, 0);
            d.quaternion.setFromUnitVectors(X, vert);
            if (ax.lengthSq() > 1e-6) d.position.addScaledVector(vert, 0);
          });
          break;
        }
        for (const s of hands) {
          const d = dumbbell(); scene.add(d); grips[s] = true;
          ups.push(() => {
            const c = rig.palm(s), ac = rig.handAcross(s);
            d.position.copy(c);
            d.quaternion.setFromUnitVectors(X, ac);
          });
        }
        break;
      }
      case 'kettlebell': {
        const hands = pr.hand === 1 || pr.hand === 2 ? [pr.hand] : [1, 2];
        const k = kettlebell(); scene.add(k); for (const s of hands) grips[s] = true;
        ups.push(() => {
          const c = hands.length > 1 ? rig.palm(1).lerp(rig.palm(2), 0.5) : rig.palm(hands[0]);
          k.position.copy(c).add(V(0, 0.02, 0));
          const ac = rig.handAcross(hands[0]); ac.y = 0;
          if (ac.lengthSq() > 1e-4) k.quaternion.setFromUnitVectors(X, ac.normalize()); else k.quaternion.identity();
          if (pr.hang === 'arm') {
            // swing: the bell lines up with the forearms instead of hanging straight down
            const fd = V();
            for (const s of hands) fd.add(V().subVectors(wpos(rig.bones[bn('Hand', s)]), wpos(rig.bones[bn('Forearm', s)])).normalize());
            fd.normalize();
            k.quaternion.premultiply(new THREE.Quaternion().setFromUnitVectors(V(0, -1, 0), fd));
            k.position.copy(c).addScaledVector(fd, 0.02);
          }
        });
        break;
      }
      case 'barbell': {
        const bb = barbell(); scene.add(bb);
        grips[1] = grips[2] = true;
        ups.push(() => {
          if (pr.at === 'back') {
            const sp = wpos(rig.bones.Bip01_Spine2), nk = wpos(rig.bones.Bip01_Neck);
            const q = wquat(rig.bones.Bip01_Spine2);
            const fwd = Z.clone().applyQuaternion(rig.model.quaternion); // not used
            const up = V().subVectors(nk, sp).normalize();
            const back = view === 'front' ? V(0, 0, -1) : V(0, 0, -1);
            const bk = back.addScaledVector(up, -back.dot(up)).normalize();
            bb.position.copy(nk).addScaledVector(up, -0.03).addScaledVector(bk, 0.085);
            bb.quaternion.identity();
            // hands on the bar about 1.6× shoulder width (pr.grip in metres from the centre)
            const half = pr.grip ?? 0.36;
            for (const s of [1, 2]) {
              const tgt = bb.position.clone().addScaledVector(rig.latW || X, (s === 1 ? -1 : 1) * half);
              rig.solveIK('hand' + s, null, null, 0, view, {}, tgt);
              rig.twistForearm(s, 'pro');
              rig.curlFingers(s, 1);
            }
            return;
          } else bb.position.copy(rig.palm(1).lerp(rig.palm(2), 0.5));
          bb.quaternion.identity();
        });
        break;
      }
      case 'band': {
        const strands = [];
        const to = Array.isArray(pr.to) ? pr.to : [pr.to || 'hand1'];
        for (const t of to) {
          const m = cyl(0.008, 1, PM.band, 8); scene.add(m);
          const s = +String(t).slice(-1); grips[s] = true;
          strands.push([m, s]);
        }
        ups.push(() => {
          for (const [m, s] of strands) {
            const end = rig.palm(s);
            let a;
            if (pr.from === 'hand2') a = rig.palm(2);
            else if (Array.isArray(pr.from)) { a = P2(pr.from[0], pr.from[1]); }
            else a = V(0, 0, 0);
            stretch(m, a, end);
          }
        });
        break;
      }
      case 'rope': {
        const segs = 24, parts = [];
        for (let i = 0; i < segs; i++) { const m = cyl(0.0085, 1, PM.rope, 6); scene.add(m); parts.push(m); }
        grips[1] = grips[2] = true;
        ups.push((t) => {
          const h1 = rig.palm(1), h2 = rig.palm(2);
          const mid = h1.clone().lerp(h2, 0.5);
          const R = Math.max(0.3, mid.y - 0.005);
          const ph = (t / C.cycle - (pr.phase ?? 0)) * Math.PI * 2;
          const off = view === 'front' ? V(0, -Math.cos(ph), Math.sin(ph)) : V(0, -Math.cos(ph), -Math.sin(ph));
          const latDir = V(1, 0, 0), W = Math.max(0.62, Math.abs(h2.x - h1.x));
          const pts = [];
          for (let i = 0; i <= segs; i++) {
            const u = i / segs, sn = Math.sin(Math.PI * u);
            const base = h1.clone().lerp(h2, u);
            // wide U: spread sideways past the hips, swing out along the rotation
            base.x = mid.x - Math.cos(Math.PI * u) * W / 2 * Math.min(1, sn * 3 + Math.abs(Math.cos(Math.PI * u)));
            base.lerp(h1.clone().lerp(h2, u), 1 - Math.min(1, sn * 4));
            base.addScaledVector(off, R * Math.pow(sn, 0.6));
            pts.push(base);
          }
          for (let i = 0; i < segs; i++) stretch(parts[i], pts[i], pts[i + 1]);
        });
        break;
      }
    }
  }
  for (const pr of C.props) {
    const g = PROP_GRIP[pr.type]; if (!g) continue;
    const hands = pr.type === 'band' ? (Array.isArray(pr.to) ? pr.to : [pr.to || 'hand1']).map(t => +String(t).slice(-1))
      : pr.hand === 1 || pr.hand === 2 ? [pr.hand] : (pr.type === 'barbell' && pr.at === 'back') ? [1, 2] : [1, 2];
    for (const s of hands) gripType[s] = gripType[s] || g;
  }
  return { ups, grips, gripType };
}

// ------------------------------------------------------------------------------------------------
// Scene / renderer
// ------------------------------------------------------------------------------------------------
function floorTexture() {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d'), gr = g.createRadialGradient(128, 128, 10, 128, 128, 128);
  gr.addColorStop(0, 'rgba(255,255,255,0.10)'); gr.addColorStop(0.6, 'rgba(255,255,255,0.04)'); gr.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = gr; g.fillRect(0, 0, 256, 256);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

// ------------------------------------------------------------------------------------------------
// Motion capture (prototype): a Mixamo FBX clip retargeted onto the athlete.
//   Each mapped bone copies the SOURCE bone's world rotation change since its T-pose bind, corrected
//   so limb directions match (Rocketbox and Mixamo bind poses differ slightly). Hips translation is
//   scaled by leg length; the body is kept on the floor with a per-frame offset from the skinned mesh.
// ------------------------------------------------------------------------------------------------
const clipCache = new Map();
function loadClip(url) {
  if (!clipCache.has(url)) clipCache.set(url, /\.json(\?|$)/.test(url)
    ? fetch(url).then(r => r.json()).then(smplSource)
    : new FBXLoader().loadAsync(url).then(fbx => {
      fbx.scale.setScalar(0.01); fbx.updateMatrixWorld(true);
      return fbx;
    }));
  return clipCache.get(url);
}

// Video-derived motion (GVHMR → SMPL-X body, 22 joints, axis-angle per joint) turned into a Mixamo-named
// skeleton + clip, so the same retarget applies. One clean repetition is cut out so the clip loops;
// the body is turned to face +Z and set on the floor.
const SMPL_NAMES = ['Hips', 'LeftUpLeg', 'RightUpLeg', 'Spine', 'LeftLeg', 'RightLeg', 'Spine1', 'LeftFoot', 'RightFoot', 'Spine2',
  'LeftToeBase', 'RightToeBase', 'Neck', 'LeftShoulder', 'RightShoulder', 'Head', 'LeftArm', 'RightArm', 'LeftForeArm', 'RightForeArm',
  'LeftHand', 'RightHand'];
function smplSource(d) {
  const J = 22, n = d.frames, P = d.parents, fps = d.fps || 25;
  const jt = (f, j) => V(d.joints[(f * J + j) * 3], d.joints[(f * J + j) * 3 + 1], d.joints[(f * J + j) * 3 + 2]);
  // facing: left hip − right hip points to the body's left (+X when facing +Z)
  const lr = V();
  for (let f = 0; f < n; f++) lr.add(jt(f, 1).sub(jt(f, 2)));
  const yaw = new THREE.Quaternion().setFromUnitVectors(V(lr.x, 0, lr.z).normalize(), V(1, 0, 0));
  // pick a loop: the frame pair (a, b) 1.2–7 s apart whose body poses match best
  const feat = f => { const p = jt(f, 0); const o = [p.y]; for (let j = 1; j < J; j++) { const v = jt(f, j).sub(p).applyQuaternion(yaw); o.push(v.x, v.y, v.z); } return o; };
  const F = Array.from({ length: n }, (_, f) => feat(f));
  const dist = (a, b) => { let s = 0; for (let i = 0; i < F[a].length; i++) s += (F[a][i] - F[b][i]) ** 2; return Math.sqrt(s / F[a].length); };
  let best = [0, n - 1], bs = Infinity;
  const lo = Math.round(1.2 * fps), hi = Math.round(7 * fps);
  for (let a = 0; a < n; a++) for (let b = a + lo; b < Math.min(n, a + hi); b++) {
    const s = dist(a, b) - 0.004 * (b - a) / fps; // slight preference for a full, unhurried rep
    if (s < bs) { bs = s; best = [a, b]; }
  }
  const [a, b] = d.loop || best;
  // floor and centre from the chosen segment
  let floor = Infinity; const ctr = V();
  for (let f = a; f <= b; f++) { for (let j = 0; j < J; j++) floor = Math.min(floor, jt(f, j).y); ctr.add(jt(f, 0)); }
  ctr.divideScalar(b - a + 1); floor -= 0.03;
  // skeleton in the SMPL rest pose (all joint frames aligned with the world)
  const rest = j => V(d.rest[j * 3], d.rest[j * 3 + 1], d.rest[j * 3 + 2]);
  const root = new THREE.Group(), bones = [];
  let restLow = Infinity; for (let j = 0; j < J; j++) restLow = Math.min(restLow, rest(j).y);
  for (let j = 0; j < J; j++) {
    const bn = new THREE.Bone(); bn.name = SMPL_NAMES[j];
    // bind: standing on the floor (lowest rest joint ≈ 3 cm above the sole), so the height ratio is right
    bn.position.copy(P[j] < 0 ? V(0, rest(j).y - restLow + 0.03, 0) : rest(j).sub(rest(P[j])));
    (P[j] < 0 ? root : bones[P[j]]).add(bn); bones.push(bn);
  }
  // tracks
  const times = [], qs = Array.from({ length: J }, () => []), pos = [];
  const aa = (arr, i) => { const v = V(arr[i], arr[i + 1], arr[i + 2]), ang = v.length(); return ang < 1e-8 ? new THREE.Quaternion() : new THREE.Quaternion().setFromAxisAngle(v.divideScalar(ang), ang); };
  for (let f = a; f <= b; f++) {
    times.push((f - a) / fps);
    for (let j = 0; j < J; j++) {
      const q = j === 0 ? yaw.clone().multiply(aa(d.go, f * 3)) : aa(d.bp, f * 63 + (j - 1) * 3);
      qs[j].push(q.x, q.y, q.z, q.w);
    }
    const p = jt(f, 0).sub(ctr).applyQuaternion(yaw); p.y += ctr.y - floor;
    pos.push(p.x, p.y, p.z);
  }
  // close the loop: blend the last 6 frames toward the first
  const m = times.length, K = Math.min(6, m >> 2);
  for (let i = 0; i < K; i++) {
    const u = (i + 1) / (K + 1), fi = m - K + i;
    for (let j = 0; j < J; j++) {
      const q = new THREE.Quaternion().fromArray(qs[j], fi * 4).slerp(new THREE.Quaternion().fromArray(qs[j], 0), u);
      q.toArray(qs[j], fi * 4);
    }
    for (let c = 0; c < 3; c++) pos[fi * 3 + c] += (pos[c] - pos[fi * 3 + c]) * u;
  }
  const tracks = bones.map((bn, j) => new THREE.QuaternionKeyframeTrack(`${bn.name}.quaternion`, times, qs[j]));
  tracks.push(new THREE.VectorKeyframeTrack('Hips.position', times, pos));
  root.animations = [new THREE.AnimationClip(d.name || 'video', times[m - 1] + 1 / fps, tracks)];
  root.userData.loop = [a, b, +bs.toFixed(4)];
  root.userData.footAim = true;
  root.updateMatrixWorld(true);
  return root;
}
const MIX_MAP = (() => {
  const m = { Hips: 'Bip01_Pelvis', Spine: 'Bip01_Spine', Spine1: 'Bip01_Spine1', Spine2: 'Bip01_Spine2', Neck: 'Bip01_Neck', Head: 'Bip01_Head' };
  const limb = { Shoulder: 'Clavicle', Arm: 'UpperArm', ForeArm: 'Forearm', Hand: 'Hand', UpLeg: 'Thigh', Leg: 'Calf', Foot: 'Foot', ToeBase: 'Toe0' };
  const fing = { Thumb: 0, Index: 1, Middle: 2, Ring: 3, Pinky: 4 };
  for (const [mx, rb] of [['Left', 'L'], ['Right', 'R']]) {
    for (const k in limb) m[mx + k] = `Bip01_${rb}_${limb[k]}`;
    for (const f in fing) for (const seg of [1, 2, 3]) m[`${mx}Hand${f}${seg}`] = `Bip01_${rb}_Finger${fing[f]}${seg === 1 ? '' : seg - 1}`;
  }
  return m;
})();
// bones whose direction (bone → child) is matched explicitly: [mixamo bone, mixamo child, rocketbox child]
const MIX_AIM = [];
for (const [mx, rb] of [['Left', 'L'], ['Right', 'R']]) {
  MIX_AIM.push([mx + 'Shoulder', mx + 'Arm', `Bip01_${rb}_UpperArm`], [mx + 'Arm', mx + 'ForeArm', `Bip01_${rb}_Forearm`],
    [mx + 'ForeArm', mx + 'Hand', `Bip01_${rb}_Hand`], [mx + 'UpLeg', mx + 'Leg', `Bip01_${rb}_Calf`], [mx + 'Leg', mx + 'Foot', `Bip01_${rb}_Foot`]);
}

// Cleanup options (per clip, from the movement audit), all optional:
//   ground: 'feet'   stand on the feet (lowest heel/toe on the floor) instead of the lowest body point;
//                    hands that would then go through the floor are lifted with arm IK
//   unlockKnees      re-solve each leg to its own ankle position: removes knees bent backwards, keeps a soft bend
//   relaxHead: 0..1  ease the neck/head back toward the line of the spine (undo craning)
//   hinge: degrees   fold deeper at the hips (pelvis tips forward, feet stay put)
function makeRetarget(rig, shared, fix = {}) {
  // each figure animates its own copy; the cached original stays in its rest pose
  const src = cloneSkinned(shared); src.animations = shared.animations; src.updateMatrixWorld(true);
  const sb = {};
  src.traverse(o => { if (o.isBone) sb[o.name.replace(/^mixamorig:?/, '')] = o; });
  const clip = src.animations[0];
  const mixer = new THREE.AnimationMixer(src);
  rig.reset();
  const neck0 = rig.bones.Bip01_Neck.quaternion.clone(), head0 = rig.bones.Bip01_Head.quaternion.clone();
  src.updateMatrixWorld(true);
  const pairs = [];
  const C = {};
  // video-derived skeletons (SMPL) have a different rest foot angle: aim the foot at the toes too
  const aims = shared.userData.footAim
    ? [...MIX_AIM, ['LeftFoot', 'LeftToeBase', 'Bip01_L_Toe0'], ['RightFoot', 'RightToeBase', 'Bip01_R_Toe0']] : MIX_AIM;
  for (const [s, sc, tc] of aims) {
    const tb = rig.bones[MIX_MAP[s]];
    if (!sb[s] || !tb) continue;
    const ds = V().subVectors(wpos(sb[sc]), wpos(sb[s])).normalize();
    const dt = V().subVectors(wpos(rig.bones[tc]), wpos(tb)).normalize();
    C[s] = new THREE.Quaternion().setFromUnitVectors(dt, ds);
  }
  for (const s in MIX_MAP) {
    const tb = rig.bones[MIX_MAP[s]];
    if (!sb[s] || !tb) continue;
    const side = /^(Left|Right)/.exec(s)?.[1];
    const corr = C[s] || (side && /Hand/.test(s) ? C[side + 'ForeArm'] : null) || new THREE.Quaternion();
    pairs.push({ s: sb[s], t: tb, srcInv: wquat(sb[s]).invert(), tgt: corr.clone().multiply(wquat(tb)) });
  }
  // parents before children
  const depth = o => { let d = 0; while (o.parent) { d++; o = o.parent; } return d; };
  pairs.sort((a, b) => depth(a.t) - depth(b.t));
  const k = rig.pelvis0.y / wpos(sb.Hips).y;
  mixer.clipAction(clip).play();
  const dur = clip.duration * 1000;
  const q = new THREE.Quaternion(), p = V();
  const raw = ms => {
    mixer.setTime(((ms % dur) + dur) % dur / 1000);
    src.updateMatrixWorld(true);
    rig.root.position.set(0, 0, 0);
    for (const pr of pairs) setWorldQ(pr.t, q.multiplyQuaternions(wquat(pr.s), pr.srcInv).multiply(pr.tgt));
    rig.model.updateMatrixWorld(true);
    const want = wpos(sb.Hips).multiplyScalar(k);
    rig.root.position.copy(want.sub(wpos(rig.bones.Bip01_Pelvis, p)));
    rig.model.updateMatrixWorld(true);
    cleanup();
  };
  const cleanup = () => {
    const b = rig.bones;
    if (fix.hinge || fix.unlockKnees) {
      rig.latW = V().subVectors(wpos(b.Bip01_L_Thigh), wpos(b.Bip01_R_Thigh)).normalize();
      const ank = [0, 1, 2].map(s => s && wpos(b[bn('Foot', s)])), fq = [0, 1, 2].map(s => s && wquat(b[bn('Foot', s)]));
      if (fix.hinge) {
        const hipC = V().addVectors(wpos(b.Bip01_L_Thigh), wpos(b.Bip01_R_Thigh)).multiplyScalar(0.5);
        const qh = new THREE.Quaternion().setFromAxisAngle(rig.latW, fix.hinge * DEG);
        setWorldQ(b.Bip01_Pelvis, qh.multiply(wquat(b.Bip01_Pelvis)));
        rig.model.updateMatrixWorld(true);
        const hipN = V().addVectors(wpos(b.Bip01_L_Thigh), wpos(b.Bip01_R_Thigh)).multiplyScalar(0.5);
        rig.root.position.add(hipC.sub(hipN));
        rig.model.updateMatrixWorld(true);
      }
      for (const s of [1, 2]) rig.solveIK('foot' + s, null, null, 0, 'side', fq, ank[s]);
    }
    if (fix.relaxHead) {
      b.Bip01_Neck.quaternion.slerp(neck0, fix.relaxHead);
      b.Bip01_Head.quaternion.slerp(head0, fix.relaxHead);
    }
    rig.model.updateMatrixWorld(true);
  };
  const liftHands = () => {
    rig.hinge ||= {};
    for (const s of [1, 2]) {
      let lowY = rig.palm(s).y;
      for (let f = 0; f < 5; f++) { const tip = rig.bones[bn(`Finger${f}2`, s)]; if (tip) lowY = Math.min(lowY, wpos(tip).y - 0.012); }
      if (lowY >= 0.005) continue;
      const hand = rig.bones[bn('Hand', s)], hq = wquat(hand);
      rig.solveIK('hand' + s, null, null, 0, 'side', {}, wpos(hand).add(V(0, 0.005 - lowY, 0)));
      setWorldQ(hand, hq);
    }
    rig.model.updateMatrixWorld(true);
  };
  // floor offset per frame: lowest skinned vertex on the floor whenever the source is touching it
  const N = 96, off = new Array(N).fill(null), v = V(), feet = { 1: [], 2: [] };
  const lowSrc = () => Math.min(...['Hips', 'LeftFoot', 'RightFoot', 'LeftToeBase', 'RightToeBase', 'LeftHand', 'RightHand', 'Head', 'Spine2']
    .filter(n => sb[n]).map(n => wpos(sb[n]).y));
  for (let i = 0; i < N; i++) {
    raw((i / N) * dur);
    if (lowSrc() > 0.2) continue; // airborne in the source
    let lo = Infinity;
    if (fix.ground === 'feet') for (const k of ['heel1', 'heel2', 'toe1', 'toe2']) lo = Math.min(lo, rig.point(k).y);
    else for (const [vi] of rig.samples) { rig.mesh.getVertexPosition(vi, v); rig.mesh.localToWorld(v); lo = Math.min(lo, v.y); }
    off[i] = -lo;
  }
  // fill airborne gaps by interpolating between contact frames, then smooth lightly
  const known = off.map((o, i) => (o == null ? -1 : i)).filter(i => i >= 0);
  if (!known.length) off.fill(0);
  else for (let i = 0; i < N; i++) if (off[i] == null) {
    let a = known.filter(j => j < i).pop(), b = known.find(j => j > i);
    if (a == null) a = known[known.length - 1] - N; if (b == null) b = known[0] + N;
    const oa = off[(a + N) % N], ob = off[b % N];
    off[i] = oa + (ob - oa) * ((i - a) / (b - a));
  }
  const sm = off.map((_, i) => (off[(i - 1 + N) % N] + 2 * off[i] + off[(i + 1) % N]) / 4);
  // foot locking: while a foot is on (or within 6 cm of) the floor it is held at the average spot of that
  // contact and pressed flat onto the floor; leg IK keeps the knee natural
  const lock = { 1: [], 2: [] };
  if (fix.lockFeet) for (let i = 0; i < N; i++) {
    raw((i / N) * dur);
    for (const s of [1, 2]) feet[s][i] = { a: wpos(rig.bones[bn('Foot', s)]), low: Math.min(rig.point('heel' + s).y, rig.point('toe' + s).y) };
  }
  if (fix.lockFeet) for (const s of [1, 2]) {
    const down = feet[s].map((f, i) => f.low + sm[i] < 0.06);
    if (down.every(Boolean)) { const m = V(); feet[s].forEach(f => m.add(f.a)); m.divideScalar(N); lock[s] = feet[s].map(() => m); continue; }
    let i = 0;
    while (i < N) {
      if (!down[i]) { lock[s][i++] = null; continue; }
      let j = i; const m = V(); while (j < N && down[j]) m.add(feet[s][j++].a);
      m.divideScalar(j - i); for (let k = i; k < j; k++) lock[s][k] = m;
      i = j;
    }
  }
  // a locked foot that can't reach the floor (leg already straight): lower the whole body by one fixed amount
  // (soft knees), measured once below; a per-frame drop would make the planted feet slide
  let drop = 0;
  const lockFeet = (i, u) => {
    if (drop) { rig.root.position.y -= drop; rig.model.updateMatrixWorld(true); }
    plantFeet(i);
  };
  const gapNow = i => { let g = 0; for (const s of [1, 2]) if (lock[s][i]) g = Math.max(g, Math.min(rig.point('heel' + s).y, rig.point('toe' + s).y)); return g; };
  const plantFeet = i => {
    rig.latW = V().subVectors(wpos(rig.bones.Bip01_L_Thigh), wpos(rig.bones.Bip01_R_Thigh)).normalize();
    for (const s of [1, 2]) {
      const m = lock[s][i];
      if (!m) continue;
      const foot = rig.bones[bn('Foot', s)], fq = { [s]: wquat(foot) };
      const low = Math.min(rig.point('heel' + s).y, rig.point('toe' + s).y);
      const tgt = wpos(foot), w = 1;
      tgt.x += (m.x - tgt.x) * w; tgt.z += (m.z - tgt.z) * w; tgt.y -= low * w;
      rig.solveIK('foot' + s, null, null, 0, 'side', fq, tgt);
      rig.model.updateMatrixWorld(true);
      // flatten: pitch the foot about the ankle until heel and toe are level, then settle it on the floor.
      // (_flattenTest uses the wrong sign on purpose: a known-bad case for testing the audit)
      const sign = fix._flattenTest ? -1 : 1;
      for (let k = 0; k < 3; k++) {
        const h = rig.point('heel' + s), t = rig.point('toe' + s), d = h.y - t.y;
        if (Math.abs(d) < 0.004) break;
        const axis = V().subVectors(t, h).cross(V(0, 1, 0)).normalize();
        setWorldQ(foot, new THREE.Quaternion().setFromAxisAngle(axis, sign * Math.asin(THREE.MathUtils.clamp(d / h.distanceTo(t), -1, 1))).multiply(wquat(foot)));
        rig.model.updateMatrixWorld(true);
        if (fix._flattenTest) break;
      }
      const low2 = Math.min(rig.point('heel' + s).y, rig.point('toe' + s).y);
      if (Math.abs(low2) > 0.003) {
        const fq2 = { [s]: wquat(foot) };
        rig.solveIK('foot' + s, null, null, 0, 'side', fq2, wpos(foot).add(V(0, -low2, 0)));
        rig.model.updateMatrixWorld(true);
      }
    }
  };
  const pose = ms => {
    raw(ms);
    const x = ((((ms % dur) + dur) % dur) / dur) * N, i = Math.floor(x) % N, u = x - Math.floor(x);
    rig.root.position.y += sm[i] + (sm[(i + 1) % N] - sm[i]) * u;
    rig.model.updateMatrixWorld(true);
    if (fix.lockFeet) lockFeet(i, u);
    if (fix.ground === 'feet') liftHands();
  };
  if (fix.lockFeet) {
    let g = 0;
    for (let i = 0; i < N; i++) { pose((i / N) * dur); g = Math.max(g, gapNow(i)); }
    drop = Math.min(g * 0.5, 0.04); // half: the other leg would bend too far for the rest
  }
  return { pose, dur };
}

const active = new Set();
let raf = 0, last = 0;
function tick(now) {
  const dt = last ? Math.min(64, now - last) : 16; last = now;
  for (const f of active) { f.t += dt * f.speed; f.render(); }
  if (active.size) raf = requestAnimationFrame(tick); else { raf = 0; last = 0; }
}
function sync(f) {
  if (f.playing && f.visible && !f.dead && f.ok) { active.add(f); if (!raf) raf = requestAnimationFrame(tick); }
  else active.delete(f);
}
const io = typeof IntersectionObserver !== 'undefined'
  ? new IntersectionObserver(es => { for (const e of es) { const f = e.target.__fig3d; if (f) { f.visible = e.isIntersecting; sync(f); } } }, { rootMargin: '80px' })
  : null;

export function createFigure3D(container, exId, opts = {}) {
  const spec = getAnimationSpec(exId);
  const el = document.createElement('div');
  el.className = 'bf3d';
  el.style.cssText = 'position:relative;width:100%;height:100%';
  container.appendChild(el);
  const f = { t: 0, speed: opts.speed ?? 1, show: opts.showMuscles !== false, playing: opts.autoplay !== false, visible: !io, dead: false, ok: false, render() {} };
  el.__fig3d = f;
  live.add(f);
  if (io) io.observe(el);
  const ready = (async () => {
    if (!spec) throw new Error('no animation for ' + exId);
    const asset = await loadAsset();
    if (f.dead) return;
    const C = compileSpec(spec);
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    el.appendChild(renderer.domElement);
    renderer.domElement.style.cssText = 'width:100%;height:100%;display:block';
    const scene = new THREE.Scene();
    const pm = new THREE.PMREMGenerator(renderer);
    scene.environment = pm.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environmentIntensity = 0.45;
    scene.add(new THREE.HemisphereLight('#e6e9ff', '#2a2430', 0.55));
    const key = new THREE.DirectionalLight('#fff0e4', 2.4);
    key.castShadow = true; key.shadow.mapSize.set(1024, 1024); key.shadow.bias = -0.0004; key.shadow.normalBias = 0.02; key.shadow.radius = 5;
    scene.add(key, key.target);
    const rim = new THREE.DirectionalLight('#a8bbff', 1.5); scene.add(rim, rim.target);
    const fill = new THREE.DirectionalLight('#ffd6e4', 0.45); scene.add(fill, fill.target);

    const rig = new Rig(asset);
    scene.add(rig.root);
    // style 'anatomy': the sculpted muscle figure (js/anim3d/anatomy.js) on the same skeleton; the realistic mesh
    // stays only as an invisible shadow caster
    const studio = exId === 'pull-ups' && opts.style === 'studio';
    const fitted = exId === 'pull-ups' && (opts.style == null || opts.style === 'fitted');
    if (fitted) {
      const { mountFitted } = await import('./fitted.js');
      f.disposeStudio = await mountFitted(rig, scene, computeMuscleMask);
      if (f.dead) { f.disposeStudio(); return; }
    }
    if (studio) {
      const { studioMaterials } = await import('./studio.js');
      if (f.dead) return;
      f.disposeStudio = studioMaterials(rig);
    }
    const sculpt = exId === 'pull-ups' && opts.style === 'sculpt';
    const anat = sculpt || opts.style === 'anatomy'
      ? (await import('./anatomy.js')).createAnatomy(rig, rig.U, sculpt) : null;
    if (anat) {
      scene.add(anat.mesh);
      rig.model.traverse(o => {
        if (!o.isMesh) return;
        const hide = m => Object.assign(m.clone(), { colorWrite: false, depthWrite: false });
        o.material = Array.isArray(o.material) ? o.material.map(hide) : hide(o.material);
      });
    }
    rig.setMuscles(opts.primary || spec.testPrimary || [], opts.secondary || spec.testSecondary || []);
    rig.U.uShow.value = f.show ? 1 : 0;
    const mocapUrl = opts.mocap || null;
    const mo = mocapUrl ? makeRetarget(rig, await loadClip(mocapUrl), opts.mocapFix || {}) : null;
    if (f.dead) return;
    const { ups, grips, gripType } = mo ? { ups: [], grips: {}, gripType: {} } : buildProps(C, rig, scene);
    if (GRIP[exId]) { for (const s of [1, 2]) if (grips[s] || gripType[s]) gripType[s] = GRIP[exId]; }
    const popts = { grips, gripType, fixedBar: exId === 'pull-ups' };

    // framing: sample the cycle
    const box = new THREE.Box3();
    const N = 24;
    for (let i = 0; i < N; i++) {
      if (mo) mo.pose((i / N) * mo.dur);
      else rig.pose(sampleSpec(spec, (i / N) * C.cycle), popts);
      rig.model.updateMatrixWorld(true);
      for (const k of ['Bip01_Head', 'Bip01_Pelvis', 'Bip01_Spine2']) box.expandByPoint(wpos(rig.bones[k]));
      for (const s of [1, 2]) for (const n of ['Hand', 'Foot', 'Toe0', 'Calf', 'Forearm', 'UpperArm']) box.expandByPoint(wpos(rig.bones[bn(n, s)]));
      box.expandByPoint(wpos(rig.bones.Bip01_Head).add(V(0, 0.14, 0)));
    }
    // Frame the suspended athlete through the full rep without empty floor.
    if (exId !== 'pull-ups') box.min.y = Math.min(box.min.y, 0);
    box.expandByScalar(0.12);
    const center = box.getCenter(V()), size = box.getSize(V());
    const side = C.view !== 'front';
    let yaw = (opts.yaw ?? (studio || fitted ? 180 : spec.cam?.yaw) ?? (side ? -62 : 18)) * DEG; // camera azimuth from the figure's front (+Z)
    const elev = studio || fitted ? 0.025 : spec.cam?.el ?? 0.13;
    const camDir = V(Math.sin(yaw), elev, Math.cos(yaw)).normalize();
    const cam = new THREE.PerspectiveCamera(24, 1, 0.05, 50);
    // floor
    const floorR = Math.max(size.x, size.z, 1.6) * 0.95;
    const glow = new THREE.Mesh(new THREE.CircleGeometry(floorR, 48), new THREE.MeshBasicMaterial({ map: floorTexture(), transparent: true, depthWrite: false }));
    glow.rotation.x = -Math.PI / 2; glow.position.set(center.x, 0.001, center.z); scene.add(glow);
    const shadowFloor = new THREE.Mesh(new THREE.PlaneGeometry(8, 8), new THREE.ShadowMaterial({ opacity: 0.38 }));
    shadowFloor.rotation.x = -Math.PI / 2; shadowFloor.position.set(center.x, 0.002, center.z); shadowFloor.receiveShadow = true; scene.add(shadowFloor);
    // lights relative to camera
    const right = V().crossVectors(camDir, Y).normalize().negate();
    key.position.copy(center).addScaledVector(camDir, 2.2).addScaledVector(right, 1.6).add(V(0, 3.2, 0)); key.target.position.copy(center);
    const sc = key.shadow.camera; const ext = Math.max(size.x, size.y, size.z) * 0.8 + 0.5;
    sc.left = -ext; sc.right = ext; sc.top = ext; sc.bottom = -ext; sc.near = 0.5; sc.far = 12; sc.updateProjectionMatrix();
    rim.position.copy(center).addScaledVector(camDir, -2.5).addScaledVector(right, -1.2).add(V(0, 2.2, 0)); rim.target.position.copy(center);
    fill.position.copy(center).addScaledVector(camDir, 2).addScaledVector(right, -2).add(V(0, 0.8, 0)); fill.target.position.copy(center);

    const fit = () => {
      camDir.set(Math.sin(yaw), elev, Math.cos(yaw)).normalize();
      right.crossVectors(camDir, Y).normalize().negate();
      const w = el.clientWidth || 300, h = el.clientHeight || 300;
      renderer.setSize(w, h, false);
      cam.aspect = w / h;
      // distance so the box fits both ways
      const corners = [];
      for (const x of [box.min.x, box.max.x]) for (const y of [box.min.y, box.max.y]) for (const z of [box.min.z, box.max.z]) corners.push(V(x, y, z));
      const fwd = camDir.clone().negate(), up = V().crossVectors(right, fwd).normalize();
      const tv = Math.tan(cam.fov * DEG / 2), th = tv * cam.aspect;
      let dist = 0.5;
      for (const c of corners) {
        const r = V().subVectors(c, center);
        const along = r.dot(fwd);
        dist = Math.max(dist, Math.abs(r.dot(right)) / th - along, Math.abs(r.dot(up)) / tv - along);
      }
      cam.position.copy(center).addScaledVector(camDir, dist * 1.04);
      cam.lookAt(center);
      cam.updateProjectionMatrix();
    };
    fit();
    if (opts.interactive !== false) {
      let drag = null;
      el.style.touchAction = 'pan-y';
      el.addEventListener('pointerdown', e => { drag = { x: e.clientX, yaw }; el.setPointerCapture(e.pointerId); });
      el.addEventListener('pointermove', e => { if (!drag) return; yaw = drag.yaw - (e.clientX - drag.x) * 0.5 * DEG; fit(); if (!active.has(f)) f.render(); });
      const end = () => { drag = null; };
      el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      el.style.cursor = 'grab';
    }
    const ro = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(() => { fit(); f.render(); }) : null;
    if (ro) ro.observe(el);

    f.render = () => {
      if (mo) mo.pose(f.t);
      else rig.pose(sampleSpec(spec, f.t), popts);
      for (const u of ups) u(f.t);
      rig.U.uPulse.value = 0.3 + 0.16 * Math.sin(f.t / 1800 * Math.PI * 2);
      if (studio || fitted) {
        // Match glow to the lift rather than an independent clock.
        rig.U.uPulse.value = THREE.MathUtils.smoothstep(rig.point('pelvis').y, 1.16, 1.59);
      }
      if (anat) anat.update(cam, { key, rim, fill });
      renderer.render(scene, cam);
    };
    f.setYaw = d => { yaw = d * DEG; fit(); };
    Object.assign(f, { C: mo ? { ...C, cycle: mo.dur, posterT: 0 } : C, rig, renderer, scene, cam, ro, pm, fit, camDir });
    f.ok = true;
    if (opts.autoplay === false) f.t = f.C.posterT;
    f.render();
    sync(f);
  })();
  ready.catch(e => { if (opts.quietFail) return; console.error(e); el.textContent = '3D unavailable'; });
  return {
    el, ready,
    play() { f.playing = true; sync(f); },
    pause() { f.playing = false; sync(f); },
    get playing() { return f.playing; },
    setMuscles({ primary, secondary } = {}) { f.rig?.setMuscles(primary, secondary); if (f.ok && !active.has(f)) f.render(); },
    setShowMuscles(on) { f.show = !!on; if (f.rig) f.rig.U.uShow.value = on ? 1 : 0; if (f.ok && !active.has(f)) f.render(); },
    setSpeed(n) { f.speed = n; },
    seek(ms) { f.t = ms; if (f.ok) f.render(); },
    get time() { return f.t; },
    get duration() { return f.C?.cycle || 0; },
    _f: f,
    destroy() {
      f.dead = true; live.delete(f); sync(f); if (io) io.unobserve(el); f.ro?.disconnect();
      f.disposeStudio?.();
      if (f.renderer) { f.renderer.dispose(); f.renderer.forceContextLoss?.(); }
      el.remove();
    },
  };
}
