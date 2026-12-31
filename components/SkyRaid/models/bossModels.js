import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';

import { fit } from '@/components/shooter/models/kit';
import { ball, merge, mirror, plate } from '@/components/shooter/models/parts';
import { BOSS_DESIGNS } from '../bossDesigns';

// The bosses, built like the enemies (enemyModels.js): each a lit hull and the parts that glow,
// merged from coloured pieces. Nose down the field (-y), top toward the camera (+z), each about as
// wide and tall as its hitbox (rx × ry in bossDesigns.js). A boss is its own hull (outline,
// colours, lights) with the kit's parts (kit.js) fitted at its mounts, in its palette: the hull
// tells the player which boss it is, the parts show where each attack comes from. Hulls are mid
// tones, not near-black, so the lights (Lighting.js) have something to shape.

const windows = (xs, y, z) => xs.map((x) => [ball(0.035, x, y, z), '#fde68a']);
const both = (piece) => [-1, 1].map(piece);

// kind → { palette (kit.js), top (how high its hull's top is, where parts sit), hull: { hull, glow } (pieces) }.
const HULLS = {
  // A grey gunship with crimson wings, twin engine pods and a bridge dome.
  gunship: {
    palette: { metal: '#a1a1aa', trim: '#52525b', dark: '#18181b', glow: '#f43f5e', exhaust: '#fb923c' },
    top: 0.16,
    hull: {
      hull: [
        [plate(mirror([[0.02, -0.85], [0.35, -0.7], [0.55, -0.25], [0.6, 0.45], [0.35, 0.8], [0.02, 0.8]]), 0.3), '#71717a'],
        [plate(mirror([[0.5, -0.35], [1.45, 0], [1.45, 0.4], [1.2, 0.6], [0.5, 0.5]]), 0.12), '#991b1b'],
        ...both((side) => [new CylinderGeometry(0.17, 0.2, 0.9, 12).translate(side * 1.05, 0.15, 0.02), '#52525b']),
        [new SphereGeometry(0.28, 14, 10).scale(1, 1.3, 0.6).translate(0, 0.15, 0.15), '#b91c1c'],
      ],
      glow: [
        ...both((side) => [ball(0.05, side * 1.35, 0.2, 0.07), '#fecaca']),
        ...both((side) => [ball(0.05, side * 0.8, 0.1, 0.07), '#fecaca']),
        ...windows([-0.12, 0, 0.12], 0.35, 0.32),
      ],
    },
  },
  // A slim indigo hull with forward-swept blades, a cannon at each blade's tip.
  laser: {
    palette: { metal: '#818cf8', trim: '#3730a3', dark: '#1e1b4b', glow: '#f9a8d4', exhaust: '#a5b4fc' },
    top: 0.1, // its cannons sit on its thin blades
    hull: {
      hull: [
        [plate(mirror([[0.02, -0.55], [0.28, -0.3], [0.38, 0.3], [0.22, 0.78], [0.02, 0.78]]), 0.28), '#4338ca'],
        [plate(mirror([[0.3, 0.05], [1.3, -0.5], [1.3, -0.28], [0.38, 0.42]]), 0.1), '#6366f1'],
      ],
      glow: [...windows([-0.08, 0.08], 0.3, 0.15)],
    },
  },
  // Wide and flat, slate with a teal deck and a bridge tower.
  carrier: {
    palette: { metal: '#64748b', trim: '#334155', dark: '#0b1120', glow: '#5eead4', exhaust: '#67e8f9' },
    top: 0.16,
    hull: {
      hull: [
        [plate(mirror([[0.02, -0.8], [0.9, -0.62], [1.7, -0.15], [1.6, 0.45], [1.0, 0.92], [0.02, 0.92]]), 0.26), '#475569'],
        [plate(mirror([[0.02, -0.55], [0.4, -0.5], [0.45, 0.65], [0.02, 0.7]]), 0.08).translate(0, 0, 0.16), '#0d9488'],
        [new BoxGeometry(0.32, 0.42, 0.3).translate(0, 0.45, 0.3), '#64748b'], // tower
      ],
      glow: [...windows([-0.08, 0.08], 0.3, 0.46)],
    },
  },
  // Blocky stone-grey armour; its core is its weak spot once its turrets are down (the turrets
  // are a model of their own, drawn and lost one by one: BossShip).
  fortress: {
    palette: { metal: '#a8a29e', trim: '#78716c', dark: '#292524', glow: '#fbbf24', exhaust: '#fdba74' },
    top: 0.16,
    hull: {
      hull: [
        [plate(mirror([[0.02, -0.85], [0.55, -0.78], [0.9, -0.3], [1.9, -0.08], [1.9, 0.35], [0.9, 0.6], [0.5, 0.88], [0.02, 0.88]]), 0.32), '#78716c'],
        [plate(mirror([[0.4, -0.22], [1.65, -0.02], [1.65, 0.28], [0.4, 0.42]]), 0.08).translate(0, 0, 0.18), '#57534e'],
      ],
      glow: [],
    },
  },
  // Huge and layered, gunmetal with rust-red armour and a bridge: every gun it has can be seen.
  behemoth: {
    palette: { metal: '#71717a', trim: '#3f3f46', dark: '#18181b', glow: '#fb923c', exhaust: '#fb923c' },
    top: 0.3, // on its armour
    hull: {
      hull: [
        [plate(mirror([[0.02, -1.0], [0.45, -0.95], [0.8, -0.5], [2.4, -0.2], [2.4, 0.4], [1.6, 0.8], [0.7, 1.15], [0.02, 1.15]]), 0.4), '#52525b'],
        [plate(mirror([[0.3, -0.6], [2.1, -0.15], [2.1, 0.3], [0.5, 0.62]]), 0.1).translate(0, 0, 0.25), '#9a3412'],
        [new SphereGeometry(0.4, 16, 12).scale(1, 1.2, 0.6).translate(0, 0.35, 0.3), '#b91c1c'], // bridge
      ],
      glow: [
        ...windows([-0.16, 0, 0.16], 0.55, 0.52),
        ...both((side) => [ball(0.06, side * 2.25, 0.1, 0.12), '#fecaca']),
      ],
    },
  },
};

// A boss's model: its hull, and its mounts' parts (but its turrets, drawn on their own).
function build(kind) {
  const { palette, top, hull } = HULLS[kind];
  const parts = BOSS_DESIGNS[kind].mounts.filter((mount) => mount.part !== 'turret').map((mount) => fit(mount, palette, top));
  return {
    hull: merge([...hull.hull, ...parts.flatMap((part) => part.hull)]),
    glow: merge([...hull.glow, ...parts.flatMap((part) => part.glow)]),
  };
}

// The radius the turret model is built for: a smaller turret is drawn scaled down.
export const TURRET_SIZE = 0.36;

// A fortress turret, on the origin.
function turret() {
  const { hull, glow } = fit({ part: 'turret', x: 0, y: 0 }, HULLS.fortress.palette);
  return { hull: merge(hull), glow: merge(glow) };
}

export const makeBossModels = () => ({ ...Object.fromEntries(Object.keys(HULLS).map((kind) => [kind, build(kind)])), turret: turret() });
