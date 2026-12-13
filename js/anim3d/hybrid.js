// Hybrid exercise figure: shows the 2D figure at once, loads the realistic 3D athlete
// (js/anim3d/figure3d.js) in the background and cross-fades to it when she is ready.
// If WebGL is missing or anything in 3D fails, the 2D figure simply stays.
//
// Same handle shape as createFigure(): { el, play, pause, playing, setShowMuscles, setSpeed,
// seek, time, destroy } plus `is3D` and `ready` (resolves true once 3D is showing).
//
// Use for the big figures only (exercise page hero, workout player). Each 3D figure owns a
// WebGL context and iOS allows only a handful, so list thumbnails stay 2D.

import { createFigure, hasAnimation } from '../anim/figure.js';

let gl = null;
export function webglOK() {
  if (gl !== null) return gl;
  try {
    const c = document.createElement('canvas');
    gl = !!(window.WebGLRenderingContext && (c.getContext('webgl2') || c.getContext('webgl')));
  } catch { gl = false; }
  return gl;
}

let mod3d = null;
const load3d = () => (mod3d ||= import('./figure3d.js'));

export function createHybridFigure(container, exId, opts = {}) {
  const state = { playing: opts.autoplay !== false, show: opts.showMuscles !== false, speed: opts.speed ?? 1, dead: false };
  let cur = createFigure(container, exId, opts);
  let f3 = null;
  const h = {
    get el() { return cur.el; },
    is3D: false,
    play() { state.playing = true; cur.play(); },
    pause() { state.playing = false; cur.pause(); },
    get playing() { return state.playing; },
    setShowMuscles(on) { state.show = !!on; cur.setShowMuscles?.(on); f3?.setShowMuscles(on); },
    setSpeed(n) { state.speed = n; cur.setSpeed?.(n); f3?.setSpeed(n); },
    seek(ms) { cur.seek?.(ms); },
    get time() { return cur.time; },
    destroy() {
      state.dead = true;
      try { cur.destroy(); } catch {}
      if (f3 && f3 !== cur) try { f3.destroy(); } catch {}
      f3 = null;
    },
  };

  h.ready = (async () => {
    if (!webglOK() || !hasAnimation(exId)) return false;
    const m = await load3d();
    if (state.dead) return false;
    const layer = document.createElement('div');
    layer.className = 'fig3d-layer';
    layer.style.cssText = 'position:absolute;inset:0;opacity:0;transition:opacity 420ms ease';
    container.appendChild(layer);
    f3 = m.createFigure3D(layer, exId, { ...opts, quietFail: true, autoplay: state.playing, showMuscles: state.show, speed: state.speed });
    try {
      await f3.ready;
    } catch (e) {
      console.warn('[bloom] 3D figure unavailable, keeping 2D', e);
      try { f3?.destroy(); } catch {}
      f3 = null; layer.remove();
      return false;
    }
    if (state.dead || !f3) { layer.remove(); return false; }
    // carry on from where the 2D figure was in the rep, then fade across
    f3.seek(cur.time || 0);
    if (state.playing) f3.play(); else f3.pause();
    layer.style.opacity = '1';
    const old = cur;
    cur = f3; h.is3D = true;
    container.classList.add('is-3d');
    setTimeout(() => { try { old.destroy(); } catch {} }, 450);
    return true;
  })().catch(e => { console.warn('[bloom] 3D module failed, keeping 2D', e); return false; });

  return h;
}
