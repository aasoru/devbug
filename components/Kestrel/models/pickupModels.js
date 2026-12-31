import { CylinderGeometry, TorusGeometry } from 'three';

import { ball, merge, plate } from '@/components/shooter/models/parts';

// What falls to be picked up, built in code: a shape that says what it is, not only a colour (a
// stack of coins, a lightning bolt, a round bomb). About 0.6 across, facing the camera (+z).

export const PICKUP_COLORS = { credits: '#eab308', energy: '#38bdf8', bomb: '#f43f5e' };

const coin = (x, y, z) => [
  [new CylinderGeometry(0.17, 0.17, 0.06, 20).rotateX(Math.PI / 2).translate(x, y, z), PICKUP_COLORS.credits],
  [new TorusGeometry(0.11, 0.02, 6, 20).translate(x, y, z + 0.04), '#fef08a'],
];

export const makePickupModels = () => ({
  credits: merge([...coin(-0.1, -0.07, 0), ...coin(0.1, -0.07, 0.03), ...coin(0, 0.1, 0.06)]),
  energy: merge([[plate([[0.06, 0.3], [-0.18, -0.04], [-0.02, -0.04], [-0.06, -0.3], [0.18, 0.06], [0.02, 0.06]], 0.1), PICKUP_COLORS.energy]]),
  bomb: merge([
    [ball(0.2, -0.03, -0.05, 0), '#9f1239'],
    [new CylinderGeometry(0.06, 0.06, 0.1, 10).rotateZ(-Math.PI / 4).translate(0.13, 0.11, 0), '#e2e8f0'],
    [ball(0.06, 0.2, 0.18, 0), '#fde047'],
  ]),
});
