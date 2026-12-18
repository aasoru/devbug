'use client';

import { useImperativeHandle, useMemo, useRef } from 'react';

import { makeBossModel } from './models/bossModel';

// How much a hit brightens the hull. Gentler than an enemy's (EnemyFleet): the boss is big and is
// hit several times a second, so a strong flash would flicker. None with reduced motion.
const FLASH = 1.8;
const BANK = 0.06; // rad of roll per unit/s of its slide

// The level's boss, when there is one: one ship, so two plain meshes (hull + glow), no instancing.
// Like the enemies, it doesn't read the game: the scene calls draw(boss, calm) right after stepping.
export function BossShip({ ref }) {
  const model = useMemo(() => makeBossModel(), []);
  const ship = useRef(null);
  const hull = useRef(null); // its material, to show hits

  useImperativeHandle(ref, () => ({
    draw(boss, calm) {
      ship.current.visible = Boolean(boss);
      if (!boss) return;
      ship.current.position.set(boss.x, boss.y, 0);
      ship.current.rotation.y = calm ? 0 : -boss.vx * BANK;
      hull.current.color.setScalar(boss.flash > 0 && !calm ? FLASH : 1);
    },
  }), []);

  return (
    <group ref={ship} visible={false}>
      <mesh geometry={model.hull}>
        <meshStandardMaterial ref={hull} vertexColors metalness={0.4} roughness={0.45} />
      </mesh>
      <mesh geometry={model.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>
    </group>
  );
}
