import { ConeGeometry, CylinderGeometry } from 'three';

import { fit } from '@/components/shooter/models/kit';
import { ball, lathe, merge, mirror, plate } from '@/components/shooter/models/parts';

// Kestrel's enemy planes, built in code from the shared parts: each a lit hull and what glows on
// it, one geometry each. Seen from straight above, so it's their outline that tells them apart.
// Nose down the field (-y), top toward the camera (+z), about the size of their hitbox (enemies.js).

const GLASS = '#111827';
const FLAME = '#fdba74';

const jet = (x, y, size = 1) => [new ConeGeometry(0.06 * size, 0.26 * size, 8).translate(x, y + 0.12 * size, 0), FLAME];
// A fin standing up along the fuselage at x: drawn with x as its height, then stood up.
const fin = (x, y, length, height, color) => [
  plate([[0, 0], [0, length], [-height, length], [-height, length * 0.6]], 0.03).rotateY(Math.PI / 2).translate(x, y, 0.04), color,
];

// Scout: a light trainer, straight wings and a spinner of red.
const scout = () => ({
  hull: merge([
    [lathe([[0, -0.42], [0.07, -0.34], [0.1, -0.1], [0.07, 0.25], [0, 0.42]]), '#b91c1c'],
    [plate(mirror([[0, -0.16], [0.44, -0.1], [0.44, 0.04], [0, 0.08]]), 0.04), '#ef4444'],
    [plate(mirror([[0, 0.26], [0.18, 0.3], [0.18, 0.4], [0, 0.4]]), 0.03), '#7f1d1d'],
    [ball(0.06, 0, -0.06, 0.07).scale(1, 1.6, 1), GLASS],
  ]),
  glow: merge([[ball(0.035, -0.44, -0.03, 0.02), '#fca5a5'], [ball(0.035, 0.44, -0.03, 0.02), '#fca5a5'], jet(0, 0.4, 0.8)]),
});

// Fighter: a swept twin-finned jet in dark grey with orange wingtips.
const fighter = () => ({
  hull: merge([
    [lathe([[0, -0.58], [0.06, -0.42], [0.13, -0.05], [0.13, 0.35], [0.08, 0.44]]), '#6b7280'],
    [plate(mirror([[0.05, -0.12], [0.5, 0.2], [0.5, 0.32], [0.05, 0.26]]), 0.04), '#4b5563'],
    [plate(mirror([[0.42, 0.14], [0.52, 0.21], [0.52, 0.34], [0.42, 0.32]]), 0.05), '#ea580c'],
    [plate(mirror([[0.04, 0.3], [0.26, 0.42], [0.26, 0.5], [0.04, 0.46]]), 0.03), '#374151'],
    fin(-0.11, 0.18, 0.26, 0.16, '#ea580c'),
    fin(0.11, 0.18, 0.26, 0.16, '#ea580c'),
    [ball(0.065, 0, -0.22, 0.09).scale(1, 1.8, 1), GLASS],
  ]),
  glow: merge([jet(-0.07, 0.42), jet(0.07, 0.42)]),
});

// Hunter: a violet dart, all delta wing, with a red eye: it's the one that comes for you.
const hunter = () => ({
  hull: merge([
    [plate(mirror([[0, -0.52], [0.09, -0.2], [0.42, 0.3], [0.3, 0.36], [0, 0.26]]), 0.05), '#7e22ce'],
    [lathe([[0, -0.55], [0.06, -0.3], [0.09, 0.1], [0, 0.36]]), '#a855f7'],
    fin(0, 0.02, 0.34, 0.16, '#581c87'),
  ]),
  glow: merge([[ball(0.05, 0, -0.34, 0.06), '#f43f5e'], jet(0, 0.32, 1.1)]),
});

// Bomber: a broad four-engined wing, slow and heavy.
const bomber = () => ({
  hull: merge([
    [lathe([[0, -0.85], [0.14, -0.7], [0.2, -0.3], [0.17, 0.5], [0, 0.85]]), '#78716c'],
    [plate(mirror([[0.1, -0.3], [0.98, 0.02], [0.98, 0.2], [0.1, 0.2]]), 0.08), '#57534e'],
    [plate(mirror([[0.05, 0.58], [0.4, 0.68], [0.4, 0.8], [0.05, 0.8]]), 0.05), '#57534e'],
    ...[-0.72, -0.4, 0.4, 0.72].map((x) => [new CylinderGeometry(0.075, 0.085, 0.36, 10).translate(x, -0.12, 0.03), '#a8a29e']),
    fin(0, 0.45, 0.36, 0.24, '#b91c1c'),
    [plate(mirror([[0.78, -0.02], [0.98, 0.05], [0.98, 0.17], [0.78, 0.17]]), 0.09), '#b91c1c'],
    [ball(0.1, 0, -0.55, 0.12).scale(1, 1.4, 1), GLASS],
  ]),
  glow: merge([
    ...[-0.72, -0.4, 0.4, 0.72].map((x) => [ball(0.05, x, 0.1, 0.03), FLAME]),
    [ball(0.05, 0, -0.8, 0.05), '#fda4af'],
  ]),
});

const BOSS = { metal: '#94a3b8', trim: '#475569', dark: '#1f2937', glow: '#fb7185', exhaust: FLAME };
// The boss: a flying fortress, a wing wider than anything else in the sky. Its guns sit where its
// shots come from (enemies.js).
function boss() {
  const mounts = [
    { part: 'cannon', x: -1.1, y: -0.45, size: 1.2 },
    { part: 'cannon', x: 1.1, y: -0.45, size: 1.2 },
    { part: 'core', x: 0, y: -0.25, size: 0.9 },
    { part: 'launcher', x: -0.55, y: -0.55 },
    { part: 'launcher', x: 0.55, y: -0.55 },
    ...[-0.9, -0.35, 0.35, 0.9].map((x) => ({ part: 'engine', x, y: 0.75, size: 1.1 })),
  ].map((mount) => fit(mount, BOSS));
  return {
    hull: merge([
      [plate(mirror([[0, -0.75], [0.45, -0.5], [1.75, 0.05], [1.8, 0.4], [1.1, 0.6], [0.5, 0.75], [0, 0.7]]), 0.22), '#475569'],
      [plate(mirror([[0, -1.15], [0.24, -0.8], [0.34, 0.2], [0.24, 0.95], [0, 1.05]]), 0.32), '#64748b'],
      [plate(mirror([[1.35, -0.08], [1.75, 0.08], [1.8, 0.38], [1.4, 0.48]]), 0.25), '#b91c1c'],
      fin(-0.6, 0.35, 0.5, 0.3, '#b91c1c'),
      fin(0.6, 0.35, 0.5, 0.3, '#b91c1c'),
      [ball(0.14, 0, -0.8, 0.16).scale(1, 1.6, 1), GLASS],
      ...mounts.flatMap(({ hull }) => hull),
    ]),
    glow: merge(mounts.flatMap(({ glow }) => glow)),
  };
}

export const makePlaneModels = () => ({ scout: scout(), fighter: fighter(), hunter: hunter(), bomber: bomber(), boss: boss() });
