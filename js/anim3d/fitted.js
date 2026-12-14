// MakeHuman exercise export fitted to the Rocketbox bind pose in Blender.
import * as T from '../../vendor/three/three.module.js';
import { GLTFLoader } from '../../vendor/three/addons/loaders/GLTFLoader.js';
import { studioSkin } from './studio.js';

const smooth = T.MathUtils.smoothstep;
function bindSurface(g, skeleton, name) {
  const index = new Map(skeleton.bones.map((bone, i) => [bone.name, i]));
  const pos = g.attributes.position;
  const ids = new T.Uint16BufferAttribute(new Uint16Array(pos.count * 4), 4);
  const weights = new T.Float32BufferAttribute(new Float32Array(pos.count * 4), 4);
  for (let i = 0; i < pos.count; ++i) {
    const x = Math.abs(pos.getX(i)), y = pos.getY(i);
    const side = pos.getX(i) > 0 ? 'L_' : 'R_';
    let slot = 0;
    const put = (key, w) => {
      if (w <= 0) return;
      const joint = index.get('Bip01_' + key);
      if (joint == null) throw new Error('Missing joint ' + key);
      ids.setComponent(i, slot, joint);
      weights.setComponent(i, slot++, w);
    };
    const blend = (a, b, t, total = 1) => { put(a, total * (1 - t)); put(b, total * t); };
    if (name === 'Cuff') put(side + 'Forearm', 1);
    else if (name === 'Eyes' || name === 'Hair' || y > 1.51) put('Head', 1);
    else if (y < 0.95 && x < 0.25) {
      if (y < 0.22) blend(side + 'Foot', side + 'Calf', smooth(y, 0.07, 0.15));
      else if (y < 0.75) blend(side + 'Calf', side + 'Thigh', smooth(y, 0.44, 0.56));
      else blend('Pelvis', side + 'Thigh', smooth(x, 0.005, 0.067) * (1 - smooth(y, 0.78, 0.95)));
    } else if (y > 1.43 && x < 0.085) {
      if (y < 1.46) blend('Spine2', 'Neck', smooth(y, 1.43, 1.46));
      else blend('Neck', 'Head', smooth(y, 1.46, 1.51));
    } else {
      // Use the same spatial weights across seams, straps and skin.
      const height = Math.max(0, y - 1.36);
      const arm = smooth(x, 0.117 + height * 0.52, 0.22 + height * 0.48)
        * Math.max(smooth(y, 1.18, 1.28), smooth(x, 0.155, 0.23));
      const trunk = 1 - arm;
      if (x > 0.43) blend(side + 'Forearm', side + 'Hand', smooth(x - y * 0.67, -0.24, -0.16), arm);
      else blend(side + 'UpperArm', side + 'Forearm', smooth(x - y * 0.68, -0.55, -0.38), arm);
      if (y < 1.065) blend('Pelvis', 'Spine', smooth(y, 0.95, 1.065), trunk);
      else if (y < 1.17) blend('Spine', 'Spine1', smooth(y, 1.065, 1.17), trunk);
      else if (y < 1.29) blend('Spine1', 'Spine2', smooth(y, 1.17, 1.29), trunk);
      else blend('Spine2', side + 'Clavicle', smooth(x, 0.043, 0.16) * smooth(y, 1.29, 1.39), trunk);
    }
  }
  g.setAttribute('skinIndex', ids);
  g.setAttribute('skinWeight', weights);
}

// Keep the fully articulated fingers of the existing grip rig.
function hands(mesh) {
  const g = mesh.geometry, v = new T.Vector3(), p = [], ids = [], w = [], normals = [];
  const normalMatrix = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
  for (let i = 0; i < g.attributes.position.count; i++) {
    mesh.localToWorld(mesh.getVertexPosition(i, v));
    if (Math.abs(v.x) < 0.43 || Math.abs(v.x) - 0.67 * v.y < -0.213) continue;
    const start = 3 * Math.floor(i / 3);
    for (let j = start; j < start + 3; j++) {
      mesh.localToWorld(mesh.getVertexPosition(j, v));
      p.push(v.x, v.y, v.z);
      v.fromBufferAttribute(g.attributes.normal, j).applyNormalMatrix(normalMatrix);
      normals.push(v.x, v.y, v.z);
      for (let k = 0; k < 4; k++) {
        ids.push(g.attributes.skinIndex.getComponent(j, k));
        w.push(g.attributes.skinWeight.getComponent(j, k));
      }
    }
    i = start + 2;
  }
  const hand = new T.BufferGeometry();
  hand.setAttribute('position', new T.Float32BufferAttribute(p, 3));
  hand.setAttribute('skinIndex', new T.Uint16BufferAttribute(ids, 4));
  hand.setAttribute('skinWeight', new T.Float32BufferAttribute(w, 4));
  hand.setAttribute('normal', new T.Float32BufferAttribute(normals, 3));
  return hand;
}

export async function mountFitted(rig, scene, mask) {
  const url = new URL('../../models/exercise.glb', import.meta.url);
  const asset = await new GLTFLoader().loadAsync(url.href);
  rig.reset();
  rig.root.updateMatrixWorld(true);
  const skeleton = new T.Skeleton(rig.mesh.skeleton.bones);
  const group = new T.Group();
  function attach(g, material) {
    const part = new T.SkinnedMesh(g, material);
    part.bind(skeleton, new T.Matrix4());
    part.frustumCulled = false;
    part.castShadow = part.receiveShadow = true;
    group.add(part);
    return part;
  }
  asset.scene.traverse(o => {
    if (!o.isMesh) return;
    const g = o.geometry;
    bindSurface(g, skeleton, o.name);
    if (o.name === 'Eyes') { o.material.alphaTest = 0.4; o.material.transparent = false; o.material.depthWrite = true; }
    if (o.name === 'Hair') {
      o.material.transparent = false;
      o.material.alphaTest = 0.36;
      o.material.depthWrite = true;
      o.material.side = T.DoubleSide;
      o.material.color.setScalar(0.21);
    }
    const part = attach(g, o.material);
    if (o.name === 'Athlete') {
      mask(part, rig.bones);
      o.material.dispose();
      part.material = studioSkin(rig, part, true);
    }
  });
  attach(hands(rig.mesh), new T.MeshStandardMaterial({ color: 0x9399a0 }));
  // Short training cuffs cover the join between the two rest meshes.
  for (const side of ['L', 'R']) {
    const wrist = rig.bones['Bip01_' + side + '_Hand'].getWorldPosition(new T.Vector3());
    const elbow = rig.bones['Bip01_' + side + '_Forearm'].getWorldPosition(new T.Vector3());
    const axis = wrist.clone().sub(elbow).normalize();
    const cuff = new T.CylinderGeometry(0.032, 0.030, 0.049, 28);
    cuff.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), axis));
    cuff.translate(...wrist.addScaledVector(axis, -0.014).toArray());
    bindSurface(cuff, skeleton, 'Cuff');
    attach(cuff, new T.MeshStandardMaterial({ color: 0x252734, side: T.DoubleSide }));
  }
  rig.mesh.visible = false;
  scene.add(group);
  return () => {
    scene.remove(group);
    for (const o of group.children) { o.geometry.dispose(); o.material.map?.dispose(); o.material.dispose(); }
    skeleton.dispose();
  };
}
