'use client';

import { useImperativeHandle, useMemo, useRef } from 'react';
import { ConeGeometry, CylinderGeometry, SphereGeometry } from 'three';

import { placeShots, Swarm } from '@/components/shooter/Swarm';
import { SHOT_RADIUS } from './firing';

const MAX_SHOTS = 128; // of each kind

const missile = (radius, length) => () => new ConeGeometry(radius, length, 8);
// How each kind of shot looks: the plane's, a shape and a colour for each weapon, and the enemies',
// always round and pink or fat and orange, so what's to be dodged is never in doubt.
const OURS = {
  guns: { make: () => new CylinderGeometry(0.035, 0.035, 0.42, 6), color: '#fde047', emissive: '#facc15' },
  micro: { make: missile(0.06, 0.26), color: '#e2e8f0', emissive: '#94a3b8' },
  interceptor: { make: missile(0.1, 0.5), color: '#93c5fd', emissive: '#3b82f6' },
  striker: { make: missile(0.15, 0.7), color: '#d9f99d', emissive: '#84cc16' },
  tracker: { make: () => new CylinderGeometry(0.03, 0.03, 0.3, 6), color: '#5eead4', emissive: '#2dd4bf' },
};
const THEIRS = {
  shot: { make: () => new SphereGeometry(SHOT_RADIUS, 8, 8), color: '#f472b6', emissive: '#db2777' },
  missile: { make: missile(SHOT_RADIUS * 1.2, SHOT_RADIUS * 5), color: '#fb923c', emissive: '#ea580c' },
};
const LOOKS = Object.entries({ ...OURS, ...THEIRS });

// Every shot in the air. The scene calls draw(shots, enemyShots) every frame.
export function Shots({ ref }) {
  const geometries = useMemo(() => Object.fromEntries(LOOKS.map(([kind, { make }]) => [kind, make()])), []);
  const swarms = useRef({});
  useImperativeHandle(ref, () => ({
    draw(shots, enemyShots) {
      for (const [kind] of LOOKS) placeShots(swarms.current[kind], kind in OURS ? shots : enemyShots, kind);
    },
  }), []);
  return LOOKS.map(([kind, { color, emissive }]) => (
    <Swarm key={kind} ref={(mesh) => { swarms.current[kind] = mesh; }} geometry={geometries[kind]} color={color} emissive={emissive} max={MAX_SHOTS} />
  ));
}
