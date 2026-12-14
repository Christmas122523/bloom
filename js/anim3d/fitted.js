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

// Closed overhand pose for the 32 mm pull-up bar. Build the palm and
// individual curled digits in millimetres around the bar, then transform to
// the hand's bind frame. The whole grip follows the animated wrist.
function hands(rig, skeleton) {
  const points = [], triangles = [], indices = [], weights = [];
  for (const s of [1, 2]) {
    const side = s === 1 ? -1 : 1;
    const hand = rig.bones['Bip01_' + (side < 0 ? 'R' : 'L') + '_Hand'];
    const wrist = hand.getWorldPosition(new T.Vector3());
    const rotation = rig.handBindQ[s].clone().multiply(rig.barOrientation(s).invert());
    const bone = skeleton.bones.indexOf(hand);
    function surface(rows, columns, sample) {
      const base = points.length / 3;
      for (let j = 0; j <= rows; j++) {
        for (let i = 0; i < columns; i++) {
          const [x, y, z] = sample(j / rows, i * Math.PI * 2 / columns);
          const p = new T.Vector3(side*x, y + 54.2, z + 15.9)
            .multiplyScalar(.001).applyQuaternion(rotation).add(wrist);
          points.push(...p.toArray());
          indices.push(bone, 0, 0, 0);
          weights.push(1, 0, 0, 0);
          if (j) {
            const a = base + j*columns + i, b = base + j*columns + (i+1)%columns;
            triangles.push(a-columns, a, b, b, b-columns, a-columns);
          }
        }
      }
    }
    const palm = new T.CatmullRomCurve3([
      [-78,-15,23],[-52,-17,26],[-32,-24,33],[-12,-29,37],[6,-28,38],[15,-23,36],[21,-18,26],[23,-17,0]
    ].map(p => new T.Vector3(...p)));
    surface(25, 32, (t,a) => {
      const { x:y, y:z, z:w } = palm.getPoint(t);
      const thickness = T.MathUtils.lerp(20, 12, smooth(t, .12, .5)) * (1-smooth(t,.82,1));
      return [w*Math.cos(a), y, z + thickness*Math.sin(a)];
    });
    for (let i = 0; i < 4; i++) {
      surface(24, 12, (t,a) => {
        const arc = -.98 + t * [3.43,3.66,3.51,3.12][i];
        const r = [9.7,9.9,9.4,8.1][i] * (1-.18*t) * Math.sqrt(1-smooth(t,.91,1));
        const radius = 25.2 + r*Math.cos(a);
        return [[-27,-8.5,10,27][i]+r*Math.sin(a), radius*Math.cos(arc), radius*Math.sin(arc)];
      });
    }
    // Opposed thumb curls from the inside of the wrist below the bar.
    surface(20, 14, (t,a) => {
      const arc = -.62 + t*1.91;
      const r = (14-5*t) * Math.sqrt(1-smooth(t,.85,1));
      const radius = 29 + 10*(1-t)**2 + r*Math.cos(a);
      return [-20 - 24*Math.sin(t*2.2)+r*Math.sin(a), -radius*Math.cos(arc), radius*Math.sin(arc)];
    });
  }
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(points, 3));
  g.setAttribute('skinIndex', new T.Uint16BufferAttribute(indices, 4));
  g.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4));
  g.setIndex(triangles);
  g.computeVertexNormals();
  return g;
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
    const part = attach(g, o.material);
    part.name = o.name;
    if (o.name === 'Shorts') {
      // Opaque clothing needs its own masks for muscles hidden underneath.
      const p = g.attributes.position;
      for (let k = 0; k < 4; k++) g.setAttribute('muscle'+k, new T.Float32BufferAttribute(new Float32Array(p.count*4),4));
      for (let i = 0; i < p.count; i++) {
        const x = Math.abs(p.getX(i)), y = p.getY(i), z = p.getZ(i);
        const hip = smooth(x,.005,.055) * (1-smooth(x,.14,.185));
        const band = smooth(y,.75,.86) * (1-smooth(y,.94,1.04));
        g.attributes.muscle2.setZ(i, hip * band * (1-smooth(z,-.105,-.025)));
        g.attributes.muscle3.setW(i, hip * band * smooth(z,.015,.065));
      }
      o.material.dispose();
      part.material = studioSkin(rig, part, true, true);
    }
    if (o.name === 'Athlete') {
      mask(part, rig.bones);
      o.material.dispose();
      part.material = studioSkin(rig, part, true);
    }
  });
  attach(hands(rig, skeleton), new T.MeshStandardMaterial({ side: T.DoubleSide, color: 0x9399a0 })).name = 'BarGrip';
  // Short training cuffs cover the join between the two rest meshes.
  for (const side of ['L', 'R']) {
    const wrist = rig.bones['Bip01_' + side + '_Hand'].getWorldPosition(new T.Vector3());
    const elbow = rig.bones['Bip01_' + side + '_Forearm'].getWorldPosition(new T.Vector3());
    const axis = wrist.clone().sub(elbow).normalize();
    const cuff = new T.CylinderGeometry(0.029, 0.030, 0.045, 28);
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
