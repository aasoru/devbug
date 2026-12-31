import { BoxGeometry, CylinderGeometry, TorusGeometry } from 'three';

import { fit } from '@/components/shooter/models/kit';
import { ball, merge } from '@/components/shooter/models/parts';

// The targets on the ground (enemies.js), built like the enemy ships (enemyModels.js): a hull and
// what glows. Each stands on a concrete pad that hides whatever scenery it lands on. Pale, with
// the enemies' red and a light, so they read as something to shoot among the dark, plain
// buildings, which are only scenery (groundModels.js).

const PAD = '#64748b';
const RED = '#dc2626';
const PALETTE = { metal: '#94a3b8', trim: RED, dark: '#1f2937', glow: '#fda4af' };

// The bosses' turret (kit.js) on a round pad: it turns as a whole to follow the plane.
function turret() {
  const { hull, glow } = fit({ part: 'turret', x: 0, y: 0, size: 1.15 }, PALETTE);
  return {
    hull: merge([[new CylinderGeometry(0.5, 0.54, 0.16, 8).rotateX(Math.PI / 2).translate(0, 0, 0.06), PAD], ...hull]),
    glow: merge(glow),
  };
}

// Three fuel tanks with a red band each, and a warning light in the middle.
function depot() {
  const tanks = [[-0.27, -0.2], [0.27, -0.2], [0, 0.27]].flatMap(([x, y]) => [
    [new CylinderGeometry(0.22, 0.22, 0.3, 14).rotateX(Math.PI / 2).translate(x, y, 0.25), '#cbd5e1'],
    [new TorusGeometry(0.2, 0.035, 6, 18).translate(x, y, 0.4), RED],
  ]);
  return {
    hull: merge([[new BoxGeometry(1.15, 1.1, 0.14).translate(0, 0, 0.05), PAD], ...tanks]),
    glow: merge([[ball(0.08, 0, -0.02, 0.42), '#fca5a5']]),
  };
}

export const makeTargetModels = () => ({ turret: turret(), depot: depot() });
