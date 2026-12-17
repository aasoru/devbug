import { ConeGeometry, Shape, TorusGeometry } from 'three';

import { ball, merge, mirror, plate } from './parts';

// The power-ups as they fall, built in code like the ships: each one a shape that says what it
// does, not only a colour (three arrowheads fanning out, a double chevron, a ring, a heart), so
// they read apart for everyone. About 0.6 across; facing the camera (+z). One merged geometry each.

export const POWER_UP_COLORS = { triple: '#f59e0b', rapid: '#06b6d4', shield: '#3b82f6', life: '#f43f5e' };

// Triple: three arrowheads fanning out, like its shots.
function triple() {
  const arrow = (angle) => new ConeGeometry(0.1, 0.36, 8).translate(0, 0.18, 0).rotateZ(angle).translate(0, -0.14, 0);
  return merge([
    [arrow(0.55), '#fbbf24'],
    [arrow(0), '#fef3c7'],
    [arrow(-0.55), '#fbbf24'],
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

// Life: a heart.
function life() {
  const heart = new Shape();
  heart.moveTo(0, -0.28);
  heart.bezierCurveTo(-0.05, -0.2, -0.32, -0.05, -0.32, 0.1);
  heart.bezierCurveTo(-0.32, 0.26, -0.12, 0.32, 0, 0.18);
  heart.bezierCurveTo(0.12, 0.32, 0.32, 0.26, 0.32, 0.1);
  heart.bezierCurveTo(0.32, -0.05, 0.05, -0.2, 0, -0.28);
  return merge([[plate(heart, 0.12), POWER_UP_COLORS.life]]);
}

export const makePowerUpModels = () => ({ triple: triple(), rapid: rapid(), shield: shield(), life: life() });
