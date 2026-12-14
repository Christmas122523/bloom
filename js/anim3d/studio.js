// Neutral training mannequin on the existing Rocketbox skin. All masks use
// rest coordinates so the fabric and activation follow the skinned surface.
import * as THREE from '../../vendor/three/three.module.js';

export function studioSkin(rig, mesh, fitted = false, shorts = false) {
  const body = new THREE.MeshStandardMaterial({
    map: fitted ? null : mesh.material.find(m => m.name === 'body')?.map, roughness: 0.62,
  });
  if (fitted) body.defines = shorts ? { FITTED: 1, SHORTS: 1 } : { FITTED: 1 };
  const bind = mesh.matrixWorld.clone();
  body.onBeforeCompile = sh => {
    Object.assign(sh.uniforms, rig.U, { studioBind: { value: bind }, fromRest: { value: bind.clone().invert() } });
    sh.vertexShader = sh.vertexShader.replace('#include <common>', `
      #include <common>
      attribute vec4 muscle0, muscle1, muscle2, muscle3;
      uniform vec4 uP[4], uS[4];
      uniform mat4 studioBind, fromRest;
      varying vec3 rest;
      varying vec2 activeMuscles;
      varying float held;
      float influence(vec4 a, vec4 b, vec4 c, vec4 d) {
        return dot(muscle0,a) + dot(muscle1,b) + dot(muscle2,c) + dot(muscle3,d);
      }
    `).replace('#include <begin_vertex>', `
      #include <begin_vertex>
      rest = (studioBind * vec4(position, 1.0)).xyz;
      #ifndef FITTED
      // Add volume around the deltoids and upper arms without moving the
      // joints, grip, or the shared geometry used by other styles.
      float arm = smoothstep(0.13,0.2,abs(rest.x)) * smoothstep(1.04,1.28,rest.y);
      float volume = 0.012 * muscle0.y + 0.009 * max(muscle0.w,muscle0.z);
      vec3 inflated = rest + normalize(mat3(studioBind) * normal) * arm * volume;
      transformed = (fromRest * vec4(inflated,1.0)).xyz;
      #endif
      held = max(uS[1].x * muscle1.x, uS[2].x * muscle2.x);
      activeMuscles = vec2(influence(uP[0],uP[1],uP[2],uP[3]),
                           influence(uS[0],uS[1],uS[2],uS[3]));
    `);
    sh.fragmentShader = sh.fragmentShader.replace('#include <common>', `
      #include <common>
      varying vec3 rest;
      varying vec2 activeMuscles;
      varying float held;
      uniform float uShow, uPulse;
      uniform vec4 uP[4], uS[4];
    `).replace('#include <color_fragment>', `
      #include <color_fragment>
      float x = abs(rest.x), y = rest.y;
      float front = smoothstep(-0.07, 0.04, rest.z);
      #ifdef FITTED
      #ifdef SHORTS
      float fabric = 1.0;
      diffuseColor.rgb = vec3(0.014,0.018,0.028);
      #else
      // Match the inside of the inseam to the shell where the thighs meet.
      float fabric = (1.0-smoothstep(0.035,0.055,x))*smoothstep(0.715,0.735,y)*(1.0-smoothstep(0.84,0.90,y));
      diffuseColor.rgb = mix(vec3(0.29,0.32,0.35),vec3(0.014,0.018,0.028),fabric);
      #endif
      #else
      float neckline = mix(1.22, 1.32 + 0.058*smoothstep(0.025,0.093,x), front);
      float strap = 0.012 - abs(x - mix(0.091,0.099,smoothstep(1.22,1.40,y)));
      float panel = min(neckline-y, mix(0.17,0.108,smoothstep(1.22,1.35,y))-x);
      float top = min(y-1.185,max(panel,strap));
      float pants = min(1.02-y-0.12*rest.z, 0.235-x);
      float edge = max(top,pants);
      float aa = clamp(fwidth(edge),0.0009,0.005);
      float fabric = smoothstep(-aa,aa,edge);
      // Follow the original stitched neckline where the front panels overlap.
      float necklineMask = 1.0 - smoothstep(0.04,0.16,diffuseColor.r-diffuseColor.b);
      fabric = mix(fabric,necklineMask,front*smoothstep(1.27,1.31,y));
      fabric *= 1.0-smoothstep(0.17,0.19,x)*smoothstep(1.04,1.16,y);
      vec3 jersey = vec3(0.015,0.02,0.029);
      jersey += vec3(0.013) * (1.0-smoothstep(0.0,0.006,abs(edge)));
      diffuseColor.rgb = mix(vec3(0.29,0.32,0.35), jersey, fabric);
      #endif
      float rear = (1.0-front) * (1.0-smoothstep(0.14,0.23,x));
      float upper = rear * smoothstep(1.17,1.345,y) * (1.0-smoothstep(1.43,1.52,y));
      #ifdef FITTED
      // Keep stabilizers steady. Feather the broad lat region across the sides
      // without letting the secondary upper back overpower it.
      float lat = rear * smoothstep(0.025,0.105,x) * smoothstep(1.04,1.20,y)
        * (1.0-smoothstep(1.30,1.40,y)) * (1.0-smoothstep(0.14,0.20,x));
      float primary = max(activeMuscles.x, lat*uP[1].y);
      float secondary = max(activeMuscles.y-held, lat*uS[1].y);
      float stable = held;
      float heat = max(smoothstep(0.08,0.92,primary) * (0.43+0.52*uPulse),
        max(smoothstep(0.04,0.9,secondary)*(0.19+0.21*uPulse),0.33*stable)) * uShow;
      #else
      float heat = max(activeMuscles.x * (1.0-smoothstep(0.31,0.40,x)), activeMuscles.y * 0.42);
      heat = max(heat, 0.7 * max(uP[0].y,uS[0].y) * smoothstep(0.11,0.16,x)
        * (1.0-smoothstep(0.19,0.27,x)) * smoothstep(1.26,1.37,y));
      heat = max(heat, upper * max(uP[1].z,0.88*uS[1].z));
      float focus = mix(smoothstep(1.15,1.29,y), 1.0, smoothstep(0.16,0.26,x));
      float other = dot(uP[2]+uP[3]+uS[3],vec4(1.0));
      heat *= mix(focus,1.0,min(other,1.0)) * (1.0-0.86*fabric) * uShow;
      heat = smoothstep(0.04,0.95,heat) * (0.48+0.43*uPulse);
      #endif
      vec3 coral = vec3(0.95,0.065,0.032);
      diffuseColor.rgb = mix(diffuseColor.rgb,coral,heat);
    `).replace('#include <emissivemap_fragment>', `
      #include <emissivemap_fragment>
      totalEmissiveRadiance += coral * heat * 0.13;
      float rim = pow(1.0-clamp(dot(normal,normalize(vViewPosition)),0.0,1.0),3.0);
      totalEmissiveRadiance += vec3(0.11,0.17,0.32)*rim*(1.0-0.7*fabric);
    `);
  };
  return body;
}

export function studioMaterials(rig) {
  const mesh = rig.mesh;
  const body = studioSkin(rig, mesh);
  const head = new THREE.MeshStandardMaterial({
    map: mesh.material.find(m => m.name === 'head')?.map, roughness: 0.65,
  });
  head.onBeforeCompile = sh => {
    sh.fragmentShader = sh.fragmentShader.replace('#include <map_fragment>', `
      #include <map_fragment>
      float tone = dot(diffuseColor.rgb, vec3(0.45, 0.4, 0.15));
      float skin = smoothstep(0.025, 0.16, tone) * (0.68 + 0.52 * tone);
      diffuseColor.rgb = mix(vec3(0.008,0.011,0.018), vec3(0.29,0.32,0.35), skin);
    `);
  };
  const hair = mesh.material.find(m => m.name === 'hair')?.clone();
  if (hair) hair.color.set(0x353641);
  mesh.material = mesh.material.map(m => m.name === 'body' ? body : m.name === 'head' ? head : hair || m);
  return () => { body.dispose(); head.dispose(); hair?.dispose(); };
}
