'use client';

import { useRef } from 'react';
import { useFrame } from '@react-three/fiber';

import { Backdrop } from '@/components/shooter/Backdrop';
import { Explosions } from '@/components/shooter/Explosions';
import { useFieldCamera } from '@/components/shooter/hooks/useFieldCamera';
import { usePointerTarget } from '@/components/shooter/hooks/usePointerTarget';
import { usePrefersReducedMotion } from '@/components/shooter/hooks/usePrefersReducedMotion';
import { Lighting } from '@/components/shooter/Lighting';
import { Pickups } from '@/components/shooter/Pickups';
import { shakeAt } from '@/components/shooter/shake';
import { BLAST_LOOKS } from './blastLooks';
import { blastLife } from './damage';
import { EnemyFleets } from './EnemyFleets';
import { FLIGHT, stepGame } from './engine';
import { FIELD } from './field';
import { OVERHEAD } from './framing';
import { shoreAt } from './missions';
import { Jet } from './models/Jet';
import { makePickupModels, PICKUP_COLORS } from './models/pickupModels';
import { Ray } from './Ray';
import { read, same } from './readings';
import { Sea } from './Sea';
import { Shots } from './Shots';
import { TERRAINS } from './terrains';

const MAX_BANK = 0.7; // rad: how far the plane rolls into a turn at full sideways speed

// What the game is told each frame (one object, reused).
const input = { x: 0, y: 0, target: null, fire: false, select: 0, bomb: false };
const readings = {}; // what the HUD would show now (reused)

// The mission, drawn from the game state every frame. While `playing`, it also steps the game with
// the keys (`keys`: { x, y, fire }) or the pointer, firing on its own if `autoFire`, and with the
// orders given since the last frame (takeOrders(): { select, bomb }); plays the step's sounds and
// reports what the HUD shows (onChange) only when it changes.
export function Scene({ game, takeOrders, playing, keys, autoFire, sound, onChange }) {
  useFieldCamera(OVERHEAD, FIELD);
  const pointer = usePointerTarget(playing);
  const calm = usePrefersReducedMotion();
  const plane = useRef(null);
  const fleets = useRef(null);
  const shots = useRef(null);
  const ray = useRef(null);
  const blasts = useRef(null);
  const pickups = useRef(null);
  const hurt = useRef(Infinity); // s since damage last got through
  const last = useRef(null);

  const shore = () => shoreAt(game.current.mission, game.current.time); // below it the sea covers the land

  const step = (g, delta) => {
    // The last input used wins: a key drops the pointer's target until it moves again.
    if (keys.current.x || keys.current.y) pointer.forget();
    input.x = keys.current.x;
    input.y = keys.current.y;
    input.target = pointer.target.current;
    input.fire = autoFire || keys.current.fire || pointer.pressed.current;
    Object.assign(input, takeOrders());
    stepGame(g, input, delta);
    hurt.current += delta;
    for (const event of g.events) {
      sound.play(event);
      if (event.type === 'hit') hurt.current = 0;
    }
  };

  useFrame(({ camera }, delta) => {
    const g = game.current;
    if (playing) step(g, delta);
    const shake = shakeAt(hurt.current, calm);
    plane.current.position.set(g.player.x + shake.x, g.player.y + shake.y, 0);
    plane.current.rotation.y = (g.player.vx / FLIGHT.speed) * MAX_BANK + shake.roll; // rolls into the turn
    plane.current.visible = g.stage !== 'down';
    fleets.current.draw(g.enemies, camera, calm);
    shots.current.draw(g.shots, g.enemyShots);
    ray.current.draw(g, calm);
    blasts.current.draw(g.blasts, calm);
    pickups.current.draw(g.pickups, calm);
    if (last.current && same(read(g, readings), last.current)) return;
    last.current = read(g);
    onChange(last.current);
  });

  return (
    <>
      <Lighting />
      <Backdrop game={game} field={FIELD} playing={playing} calm={calm} level={1} land={0} terrains={TERRAINS} bareFrom={shore} />
      <Sea game={game} />
      <Jet ref={plane} calm={calm} hurt={hurt} />
      <EnemyFleets ref={fleets} />
      <Shots ref={shots} />
      <Ray ref={ray} />
      <Pickups ref={pickups} makeModels={makePickupModels} colors={PICKUP_COLORS} />
      <Explosions ref={blasts} looks={BLAST_LOOKS} life={blastLife} />
    </>
  );
}
