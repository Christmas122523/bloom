// Dev only: the pre-audit versions of repaired animations, registered under "<id>-before" so the audit and the
// before/after page can show them next to the repaired ones. Not imported by the app.
import { ANIMS } from '../js/anim/anims.js';
import { POSES, P } from '../js/anim/poses.js';

const BRIDGE_ARMS = { ua: 84, fa: 86, ft: 90 };
ANIMS['glute-bridges-before'] = {
  ...ANIMS['glute-bridges'],
  ik: { foot1: [95, -4], foot2: [92, -4] },
  frames: [
    { t: 700, ease: 'out', hold: 300, p: P(POSES.supine, BRIDGE_ARMS) },
    { t: 250, p: P(POSES.supine, BRIDGE_ARMS, { tor: -86, bend: 1.5 }) },
    { t: 900, ease: 'out', hold: 700, p: P(POSES.supine, BRIDGE_ARMS, { tor: -62, bend: 0.3, hd: 24 }) },
    { t: 900, p: P(POSES.supine, BRIDGE_ARMS, { tor: -76, bend: 3, hd: 12 }) },
  ],
};
