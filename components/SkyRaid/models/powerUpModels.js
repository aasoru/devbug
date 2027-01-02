import { ConeGeometry, TorusGeometry } from 'three';

import { ball, merge, mirror, plate } from '@/components/shooter/models/parts';

// The power-ups as they fall, built in code like the ships: each one a shape that says what it
// does, not only a colour (four arrowheads, two of them fanning out, a double chevron, a ring, a cross), so
// they read apart for everyone. About 0.6 across; facing the camera (+z). One merged geometry each.

export const POWER_UP_COLORS = { spread: '#f59e0b', rapid: '#06b6d4', shield: '#3b82f6', repair: '#f43f5e' };

// Spread: four arrowheads like its shots, two straight up side by side and two fanning out.
function spread() {
  const arrow = (angle, x) => new ConeGeometry(0.08, 0.34, 8).translate(0, 0.17, 0).rotateZ(angle).translate(x, -0.14, 0);
  return merge([
    [arrow(0.7, -0.07), '#fbbf24'],
    [arrow(0, -0.07), '#fef3c7'],
    [arrow(0, 0.07), '#fef3c7'],
    [arrow(-0.7, 0.07), '#fbbf24'],
    [ball(0.08, 0, -0.15, 0), '#d97706'],
  ]);
}

// Rapid: a double chevron pointing up the field.
function rapid() {
  const chevron = (y) => plate(mirror([[0, 0.15], [0.25, -0.05], [0.25, -0.17], [0, 0.03]]), 0.08).translate(0, y, 0);
  return merge([
    [chevron(0.12), '#67e8f9'],
    [chevron(-0.1), POWER_UP_COLORS.rapid],
  ]);
}

// Shield: a ring around a bright core.
function shield() {
  return merge([
    [new TorusGeometry(0.27, 0.06, 8, 24), POWER_UP_COLORS.shield],
    [ball(0.11, 0, 0, 0), '#bfdbfe'],
  ]);
}

// Repair: a cross (health back), with a bright centre.
function repair() {
  const arm = 0.09; // half the width of each bar
  const reach = 0.3;
  const cross = [[arm, -reach], [arm, -arm], [reach, -arm], [reach, arm], [arm, arm], [arm, reach],
    [-arm, reach], [-arm, arm], [-reach, arm], [-reach, -arm], [-arm, -arm], [-arm, -reach]];
  return merge([
    [plate(cross, 0.12), POWER_UP_COLORS.repair],
    [ball(0.07, 0, 0, 0.06), '#fecdd3'],
  ]);
}

export const makePowerUpModels = () => ({ spread: spread(), rapid: rapid(), shield: shield(), repair: repair() });
