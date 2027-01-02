'use client';

import { Fleet } from '@/components/shooter/Fleet';
import { sink } from '@/components/shooter/perspective';
import { onTheGround } from './enemies';
import { makeEnemyModels } from './models/enemyModels';

const TARGET_Z = -3.2; // where the ground's targets are drawn: just over the tallest tree (Ground.js), under every ship

const sunk = { x: 0, y: 0, scale: 1 };

// How each type sits as it flies, from its state: a weaver spins and banks into its swing; any
// other ship coming in along a path (paths.js) points along it; then a diver points along its
// dive, a heavy sways a little and a dart flies level. What's on the ground is drawn down there, yet
// right where the game has it on screen (perspective.js); a turret points at the plane.
const heading = (enemy) => Math.atan2(enemy.vx, -enemy.vy); // 0 is straight down the field, as the models face

function pose(enemy, camera, object) {
  if (onTheGround(enemy)) {
    const { x, y, scale } = sink(enemy.x, enemy.y, TARGET_Z, camera.position, sunk);
    object.position.set(x, y, TARGET_Z);
    object.scale.setScalar(scale);
    if (enemy.type === 'turret') object.rotation.z = enemy.aim + Math.PI / 2; // its barrel is -y
  } else if (enemy.type === 'weaver') object.rotation.set(0, -enemy.vx * 0.12, enemy.age * 2.4);
  else if (enemy.path) object.rotation.z = heading(enemy);
  else if (enemy.type === 'diver' && enemy.diving) object.rotation.z = heading(enemy);
  else if (enemy.type === 'heavy') object.rotation.y = Math.sin(enemy.age * 1.3) * 0.08;
}

// Every enemy on screen but the boss (BossShip), as the shared fleet draws them.
export const EnemyFleet = ({ ref }) => <Fleet ref={ref} makeModels={makeEnemyModels} pose={pose} />;
