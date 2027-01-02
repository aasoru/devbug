'use client';

import { useImperativeHandle, useRef } from 'react';

import { Fleet } from '@/components/shooter/Fleet';
import { sink } from '@/components/shooter/perspective';
import { ENEMIES } from './enemies';
import { makeBaseModels, makeGunModels } from './models/baseModels';
import { makePlaneModels } from './models/planeModels';

// Where what's on the ground is drawn: just over the tallest tree (shooter/Ground.js) and the sea
// (Sea.js), under every plane.
export const TARGET_Z = -3.2;
const BANK = 0.1; // rad of roll per unit/s sideways
const FLASH = { small: 4, big: 1.6 }; // how much a hit brightens a hull: gently for what takes many
const BIG = 20; // hp from which it counts as big

const sunk = { x: 0, y: 0, scale: 1 };

// What flies points where it's going (0 is straight down the field, as the models face), but the
// boss, which only slides from side to side.
function posePlane(enemy, _camera, object) {
  if (enemy.type !== 'boss') object.rotation.z = Math.atan2(enemy.vx, -enemy.vy);
  else object.rotation.y = -enemy.vx * BANK;
}

// What's on the ground is drawn down there, yet right where the game has it on screen (perspective.js).
function poseBase(enemy, camera, object) {
  const { x, y, scale } = sink(enemy.x, enemy.y, TARGET_Z, camera.position, sunk);
  object.position.set(x, y, TARGET_Z);
  object.scale.setScalar(scale);
}

// …and its gun, on top of it, points at the plane (its barrel is -y).
function poseGun(enemy, camera, object) {
  poseBase(enemy, camera, object);
  object.rotation.z = enemy.aim + Math.PI / 2;
}

// With reduced motion a big one doesn't flash: it's hit many times a second.
function shine(enemy, calm) {
  if (enemy.flash <= 0) return 1;
  if (ENEMIES[enemy.type].hp < BIG) return FLASH.small;
  return calm ? 1 : FLASH.big;
}

// Every enemy on screen: the planes, the bases and the bases' guns. The scene calls draw(enemies,
// camera, calm) right after stepping the game.
export function EnemyFleets({ ref }) {
  const planes = useRef(null);
  const bases = useRef(null);
  const guns = useRef(null);
  useImperativeHandle(ref, () => ({
    draw(enemies, camera, calm) {
      for (const fleet of [planes, bases, guns]) fleet.current.draw(enemies, camera, calm);
    },
  }), []);
  return (
    <>
      <Fleet ref={planes} makeModels={makePlaneModels} pose={posePlane} shine={shine} />
      <Fleet ref={bases} makeModels={makeBaseModels} pose={poseBase} shine={shine} />
      <Fleet ref={guns} makeModels={makeGunModels} pose={poseGun} shine={shine} />
    </>
  );
}
