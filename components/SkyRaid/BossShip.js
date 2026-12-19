'use client';

import { useImperativeHandle, useMemo, useRef } from 'react';
import { AdditiveBlending, RingGeometry } from 'three';

import { shielded } from './boss';
import { BOSS_DESIGNS, BOSS_ORDER } from './bossDesigns';
import { makeBossModels, TURRET_SIZE } from './models/bossModels';

// How much a hit brightens the hull. Gentler than an enemy's (EnemyFleet): a boss is big and is
// hit several times a second, so a strong flash would flicker. None with reduced motion.
const FLASH = 1.8;
const BANK = 0.06; // rad of roll per unit/s of its slide
const TURRETS = BOSS_DESIGNS.fortress.mounts.filter((mount) => mount.part === 'turret'); // in boss.turrets' order
const SHIELD = { color: '#60a5fa', opacity: 0.45, gap: 0.12 }; // the fortress's, around its hull

// Two meshes (hull + glow) of one model; `material` gets the hull's material, to show hits.
function Model({ model, material }) {
  return (
    <>
      <mesh geometry={model.hull}>
        <meshStandardMaterial ref={material} vertexColors metalness={0.4} roughness={0.45} />
      </mesh>
      <mesh geometry={model.glow}>
        <meshBasicMaterial vertexColors />
      </mesh>
    </>
  );
}

// The level's boss, when there is one: every boss's model is built once, and only the one on is
// shown. The fortress's turrets are drawn one by one (each goes when it's shot down) and its
// shield as a ring round its hull while any of them stands. Like the enemies, it doesn't read the
// game: the scene calls draw(boss, calm) right after stepping.
export function BossShip({ ref }) {
  const models = useMemo(() => makeBossModels(), []);
  const ring = useMemo(() => new RingGeometry(0.95, 1, 48), []);
  const ship = useRef(null);
  const ships = useRef({}); // kind → its group
  const hulls = useRef({}); // kind → its hull's material
  const turrets = useRef([]); // the fortress's turret groups…
  const turretHulls = useRef([]); // …and their hulls' materials
  const shield = useRef(null);

  useImperativeHandle(ref, () => ({
    draw(boss, calm) {
      ship.current.visible = Boolean(boss);
      if (!boss) return;
      ship.current.position.set(boss.x, boss.y, 0);
      ship.current.rotation.y = calm ? 0 : -boss.vx * BANK;
      for (const kind of BOSS_ORDER) ships.current[kind].visible = kind === boss.kind;
      hulls.current[boss.kind].color.setScalar(boss.flash > 0 && !calm ? FLASH : 1);
      if (boss.kind !== 'fortress') return;
      boss.turrets.forEach((turret, i) => {
        turrets.current[i].visible = turret.hp > 0;
        turretHulls.current[i].color.setScalar(turret.flash > 0 && !calm ? FLASH : 1);
      });
      shield.current.visible = shielded(boss);
      shield.current.scale.set(boss.rx + SHIELD.gap, boss.ry + SHIELD.gap, 1);
    },
  }), []);

  return (
    <group ref={ship} visible={false}>
      {BOSS_ORDER.map((kind) => (
        <group key={kind} ref={(group) => { ships.current[kind] = group; }} visible={false}>
          <Model model={models[kind]} material={(material) => { hulls.current[kind] = material; }} />
          {kind === 'fortress' && (
            <>
              {TURRETS.map(({ x, y, r }, i) => (
                <group key={i} ref={(group) => { turrets.current[i] = group; }} position={[x, y, 0]} scale={r / TURRET_SIZE}>
                  <Model model={models.turret} material={(material) => { turretHulls.current[i] = material; }} />
                </group>
              ))}
              <mesh ref={shield} geometry={ring} position={[0, 0, 0.45]}>
                <meshBasicMaterial color={SHIELD.color} transparent opacity={SHIELD.opacity} blending={AdditiveBlending} depthWrite={false} />
              </mesh>
            </>
          )}
        </group>
      ))}
    </group>
  );
}
