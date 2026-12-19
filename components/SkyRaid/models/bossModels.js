import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import { ball, merge, mirror, plate } from './parts';

// The bosses, built like the enemies (enemyModels.js): each a lit hull and the parts that glow,
// merged from coloured pieces. Nose down the field (-y), top toward the camera (+z), each about as
// wide and tall as its hitbox (rx × ry in bossDesigns.js). Each has its own colours and outline,
// so the player tells them apart at a glance; what glows is where it fires from.

const engines = (xs, y, radius, color) => xs.flatMap((x) => [
  [ball(radius, x, y, 0), color],
  [new ConeGeometry(radius * 0.8, radius * 2.8, 10).translate(x, y + radius * 1.5, 0), color],
]);
const windows = (xs, y, z) => xs.map((x) => [ball(0.035, x, y, z), '#fde68a']);
const both = (piece) => [-1, 1].map(piece);

// Gunship: a dark gunship with crimson wings, twin engine pods, a bridge dome and a red eye.
function gunship() {
  return {
    hull: merge([
      [plate(mirror([[0.02, -0.85], [0.35, -0.7], [0.55, -0.25], [0.6, 0.45], [0.35, 0.8], [0.02, 0.8]]), 0.3), '#3f3f46'],
      [plate(mirror([[0.5, -0.35], [1.45, 0], [1.45, 0.4], [1.2, 0.6], [0.5, 0.5]]), 0.12), '#7f1d1d'],
      ...both((side) => [new CylinderGeometry(0.17, 0.2, 0.9, 12).translate(side * 1.05, 0.15, 0.02), '#52525b']),
      [new SphereGeometry(0.28, 14, 10).scale(1, 1.3, 0.6).translate(0, 0.15, 0.15), '#991b1b'],
      ...both((side) => [new CylinderGeometry(0.05, 0.05, 0.4, 8).translate(side * 0.9, -0.55, 0.05), '#18181b']), // missile guns, under the wings
    ]),
    glow: merge([
      [ball(0.12, 0, -0.45, 0.17), '#f43f5e'],
      ...engines([-1.05, 1.05], 0.62, 0.12, '#fb923c'),
      ...both((side) => [ball(0.05, side * 1.35, 0.2, 0.07), '#fecaca']),
      ...both((side) => [ball(0.05, side * 0.8, 0.1, 0.07), '#fecaca']),
      ...windows([-0.12, 0, 0.12], 0.35, 0.32),
    ]),
  };
}

// Laser: a slim indigo hull with forward-swept blades and a long emitter on its nose, ringed in
// pink, where the beam comes from.
function laser() {
  return {
    hull: merge([
      [plate(mirror([[0.02, -0.55], [0.28, -0.3], [0.38, 0.3], [0.22, 0.78], [0.02, 0.78]]), 0.28), '#312e81'],
      [plate(mirror([[0.3, 0.05], [1.3, -0.5], [1.3, -0.28], [0.38, 0.42]]), 0.1), '#4338ca'],
      [new CylinderGeometry(0.13, 0.19, 0.4, 12).translate(0, -0.6, 0.04), '#1e1b4b'], // the emitter
      ...both((side) => [new CylinderGeometry(0.08, 0.08, 0.45, 10).translate(side * 1.22, -0.35, 0), '#6366f1']),
    ]),
    glow: merge([
      [ball(0.12, 0, -0.8, 0.04), '#f472b6'], // its lens
      [new TorusGeometry(0.2, 0.03, 8, 20).translate(0, -0.48, 0.06), '#f9a8d4'],
      ...engines([-0.14, 0.14], 0.8, 0.08, '#a5b4fc'),
      ...both((side) => [ball(0.05, side * 1.22, -0.6, 0), '#c7d2fe']),
    ]),
  };
}

// Carrier: wide and flat, slate with a teal deck, a hangar bay on each side (lit where its
// ships come out) and a bridge tower.
function carrier() {
  return {
    hull: merge([
      [plate(mirror([[0.02, -0.8], [0.9, -0.62], [1.7, -0.15], [1.6, 0.45], [1.0, 0.92], [0.02, 0.92]]), 0.26), '#334155'],
      [plate(mirror([[0.02, -0.55], [0.4, -0.5], [0.45, 0.65], [0.02, 0.7]]), 0.08).translate(0, 0, 0.16), '#0f766e'],
      ...both((side) => [new BoxGeometry(0.55, 0.38, 0.06).translate(side * 1.1, -0.3, 0.14), '#0b1120']), // bays
      [new BoxGeometry(0.32, 0.42, 0.3).translate(0, 0.4, 0.3), '#475569'], // tower
    ]),
    glow: merge([
      ...both((side) => [new BoxGeometry(0.55, 0.05, 0.04).translate(side * 1.1, -0.5, 0.17), '#5eead4']),
      ...engines([-0.7, 0, 0.7], 0.95, 0.12, '#67e8f9'),
      ...windows([-0.08, 0.08], 0.25, 0.46),
    ]),
  };
}

// Fortress: blocky stone-grey armour around a glowing amber core (its weak spot, once its
// turrets are down; the turrets are a model of their own, drawn and lost one by one).
function fortress() {
  return {
    hull: merge([
      [plate(mirror([[0.02, -0.85], [0.55, -0.78], [0.9, -0.3], [1.9, -0.08], [1.9, 0.35], [0.9, 0.6], [0.5, 0.88], [0.02, 0.88]]), 0.32), '#57534e'],
      [plate(mirror([[0.4, -0.22], [1.65, -0.02], [1.65, 0.28], [0.4, 0.42]]), 0.08).translate(0, 0, 0.18), '#78716c'],
      [new CylinderGeometry(0.34, 0.34, 0.1, 20).rotateX(Math.PI / 2).translate(0, 0.15, 0.17), '#292524'], // the core's housing
    ]),
    glow: merge([
      [ball(0.24, 0, 0.15, 0.2), '#fbbf24'], // the core
      ...engines([-0.45, 0.45], 0.9, 0.13, '#fdba74'),
    ]),
  };
}

// A fortress turret, for its largest size (radius 0.36): a round base, a dome and a barrel
// pointing down the field, with a hot muzzle.
function turret() {
  return {
    hull: merge([
      [new CylinderGeometry(0.32, 0.36, 0.14, 16).rotateX(Math.PI / 2).translate(0, 0, 0.2), '#a8a29e'],
      [new SphereGeometry(0.2, 12, 8).scale(1, 1, 0.6).translate(0, 0, 0.28), '#78716c'],
      [new CylinderGeometry(0.05, 0.05, 0.36, 8).translate(0, -0.3, 0.3), '#1c1917'],
    ]),
    glow: merge([[ball(0.06, 0, -0.48, 0.3), '#f97316']]),
  };
}

// Behemoth: huge and layered, near-black with rust-red armour, missile pods on its wings, a
// beam emitter on its nose and a row of engines: every gun it has can be seen.
function behemoth() {
  return {
    hull: merge([
      [plate(mirror([[0.02, -1.0], [0.45, -0.95], [0.8, -0.5], [2.4, -0.2], [2.4, 0.4], [1.6, 0.8], [0.7, 1.15], [0.02, 1.15]]), 0.4), '#27272a'],
      [plate(mirror([[0.3, -0.6], [2.1, -0.15], [2.1, 0.3], [0.5, 0.62]]), 0.1).translate(0, 0, 0.25), '#7c2d12'],
      ...both((side) => [new BoxGeometry(0.45, 0.8, 0.3).translate(side * 1.7, 0.05, 0.14), '#3f3f46']), // missile pods
      [new CylinderGeometry(0.18, 0.26, 0.5, 12).translate(0, -1.0, 0.1), '#18181b'], // the emitter
      [new SphereGeometry(0.4, 16, 12).scale(1, 1.2, 0.6).translate(0, 0.35, 0.3), '#991b1b'], // bridge
      ...both((side) => [new CylinderGeometry(0.05, 0.05, 0.35, 8).translate(side * 0.6, -0.7, 0.12), '#18181b']), // light guns
    ]),
    glow: merge([
      [ball(0.15, 0, -1.25, 0.1), '#f472b6'],
      ...both((side) => [new BoxGeometry(0.3, 0.06, 0.04).translate(side * 1.7, -0.32, 0.31), '#fb923c']),
      ...engines([-1.4, -0.5, 0.5, 1.4], 1.1, 0.14, '#fb923c'),
      ...windows([-0.16, 0, 0.16], 0.55, 0.52),
      ...both((side) => [ball(0.06, side * 2.25, 0.1, 0.12), '#fecaca']),
    ]),
  };
}

export const makeBossModels = () => ({ gunship: gunship(), laser: laser(), carrier: carrier(), fortress: fortress(), behemoth: behemoth(), turret: turret() });
