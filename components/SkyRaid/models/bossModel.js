import { ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import { ball, merge, mirror, plate } from './parts';

// The boss: a dark gunship much wider than any enemy, with crimson wings, twin engine pods, a
// bridge dome and a red eye on the nose. Built like the enemies (enemyModels.js): a lit hull and
// the parts that glow, each merged from coloured pieces. Nose down the field (-y), top toward the
// camera (+z), about as wide and tall as its hitbox (BOSS.rx × BOSS.ry in boss.js).
export function makeBossModel() {
  return {
    hull: merge([
      [plate(mirror([[0.02, -0.85], [0.35, -0.7], [0.55, -0.25], [0.6, 0.45], [0.35, 0.8], [0.02, 0.8]]), 0.3), '#3f3f46'],
      [plate(mirror([[0.5, -0.35], [1.45, 0], [1.45, 0.4], [1.2, 0.6], [0.5, 0.5]]), 0.12), '#7f1d1d'],
      ...[-1, 1].map((side) => [new CylinderGeometry(0.17, 0.2, 0.9, 12).translate(side * 1.05, 0.15, 0.02), '#52525b']),
      [new SphereGeometry(0.28, 14, 10).scale(1, 1.3, 0.6).translate(0, 0.15, 0.15), '#991b1b'],
      ...[-1, 1].map((side) => [new CylinderGeometry(0.05, 0.05, 0.4, 8).translate(side * 0.4, -0.75, 0.05), '#18181b']), // guns
    ]),
    glow: merge([
      [ball(0.12, 0, -0.45, 0.17), '#f43f5e'],
      ...[-1, 1].flatMap((side) => [
        [ball(0.13, side * 1.05, 0.62, 0), '#fb923c'],
        [new ConeGeometry(0.1, 0.35, 10).translate(side * 1.05, 0.8, 0), '#fdba74'],
        [ball(0.05, side * 1.35, 0.2, 0.07), '#fecaca'],
        [ball(0.05, side * 0.8, 0.1, 0.07), '#fecaca'],
      ]),
      ...[-0.12, 0, 0.12].map((x) => [ball(0.035, x, 0.35, 0.32), '#fde68a']), // bridge windows
    ]),
  };
}
