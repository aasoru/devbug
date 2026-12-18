'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Object3D, RingGeometry } from 'three';

import { BOSS } from '../boss';
import { RULES } from '../engine';
import { ENEMY_TYPES } from '../enemies';
import { PICKUP } from '../powerUps';

const MAX = 512;
const dummy = new Object3D();

// Debug: the real hit areas, as the engine tests them (not the models, which are a little
// bigger): a ring for every round one (plane, enemies, shots, pickups) and an ellipse for the
// boss, drawn over everything. Only while game.cheats.hitboxes is on. Mounted after the scene, so
// its frame runs after the game has stepped and the rings match this frame's positions.
export function Hitboxes({ game }) {
  const circles = useRef(null);
  const ellipse = useRef(null);
  const ring = useMemo(() => new RingGeometry(0.88, 1, 32), []);

  useFrame(() => {
    const g = game.current;
    const on = Boolean(g.cheats?.hitboxes);
    circles.current.visible = on;
    ellipse.current.visible = on && Boolean(g.boss);
    if (!on) return;
    let n = 0;
    const add = (x, y, radius) => {
      if (n >= MAX) return;
      dummy.position.set(x, y, 0.6);
      dummy.scale.set(radius, radius, 1);
      dummy.updateMatrix();
      circles.current.setMatrixAt(n++, dummy.matrix);
    };
    if (g.wreck === 0) add(g.player.x, g.player.y, RULES.playerRadius);
    for (const enemy of g.enemies) add(enemy.x, enemy.y, ENEMY_TYPES[enemy.type].radius);
    for (const shot of g.shots) add(shot.x, shot.y, RULES.shotRadius);
    for (const shot of g.enemyShots) add(shot.x, shot.y, RULES.shotRadius);
    for (const pickup of g.pickups) add(pickup.x, pickup.y, PICKUP.radius);
    circles.current.count = n;
    circles.current.instanceMatrix.needsUpdate = true;
    if (g.boss) {
      ellipse.current.position.set(g.boss.x, g.boss.y, 0.6);
      ellipse.current.scale.set(BOSS.rx, BOSS.ry, 1);
    }
  });

  return (
    <>
      <instancedMesh ref={circles} args={[ring, undefined, MAX]} count={0} frustumCulled={false} renderOrder={10}>
        <meshBasicMaterial color="#facc15" depthTest={false} transparent />
      </instancedMesh>
      <mesh ref={ellipse} geometry={ring} visible={false} renderOrder={10}>
        <meshBasicMaterial color="#f87171" depthTest={false} transparent />
      </mesh>
    </>
  );
}
