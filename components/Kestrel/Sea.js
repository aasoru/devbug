'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { PlaneGeometry, ShapeGeometry } from 'three';

import { HALF_H } from './field';
import { litFlat } from '@/components/shooter/models/flatLight';
import { merge, outline } from '@/components/shooter/models/parts';
import { sink } from '@/components/shooter/perspective';
import { makeRandom } from '@/components/shooter/random';
import { shoreAt } from './missions';

// The sea a mission comes in from: a sheet over the land, from the shore down, that goes by with
// the game's own time, just as the ground's targets do (missions.js: shoreAt), so boats
// are always afloat and tanks ashore. Flat colours, dark like the lands'.

const Z = -3.23; // over the land and its trees, under the targets (EnemyFleets.js)
const WIDTH = 60;
const LENGTH = 70; // enough for the longest stretch of sea before a shore
const STEP = 0.4; // units between the points of the shoreline
const COLORS = { sand: '#5b4f38', foam: '#7f9ba6', water: '#0c2c40', crest: '#1b4a61' };
const CRESTS = 700;
const GLOSS = 1.6; // wet: it shines more than the land (flatLight.js)

// The shoreline's height at x: a few waves of different lengths, so it never looks regular.
const wave = (x) => 0.35 * Math.sin(x * 0.55) + 0.2 * Math.sin(x * 1.3 + 1) + 0.08 * Math.sin(x * 3.1);

// Everything from `edge` above the shoreline down.
function sheet(edge) {
  const points = [[-WIDTH / 2, -LENGTH]];
  for (let x = -WIDTH / 2; x <= WIDTH / 2; x += STEP) points.push([x, wave(x) + edge]);
  points.push([WIDTH / 2, -LENGTH]);
  return new ShapeGeometry(outline(points));
}

// The shore at y 0, the sea below it. Layers a little apart in z, so none flickers through another.
function makeSea() {
  const lit = Object.fromEntries(Object.entries(COLORS).map(([part, color]) => [part, litFlat(color, GLOSS)])); // it's flat, as the land
  const random = makeRandom(5);
  const crests = Array.from({ length: CRESTS }, () => {
    const width = 0.25 + random() * 0.6;
    return [new PlaneGeometry(width, 0.035).translate((random() - 0.5) * 48, -1 - random() * (LENGTH - 2), 0.006), lit.crest];
  });
  return merge([
    [sheet(0.7), lit.sand],
    [sheet(0.12).translate(0, 0, 0.002), lit.foam],
    [sheet(0).translate(0, 0, 0.004), lit.water],
    ...crests,
  ]);
}

const sunk = { x: 0, y: 0, scale: 1 };

export function Sea({ game }) {
  const sea = useMemo(() => makeSea(), []);
  const mesh = useRef(null);
  useFrame(({ camera }) => {
    const { mission, time } = game.current;
    const shore = shoreAt(mission, time);
    mesh.current.visible = shore > -HALF_H - 3; // left behind
    const { x, y, scale } = sink(0, shore, Z, camera.position, sunk);
    mesh.current.position.set(x, y, Z);
    mesh.current.scale.setScalar(scale);
  });
  return (
    <mesh ref={mesh} geometry={sea}>
      <meshBasicMaterial vertexColors />
    </mesh>
  );
}
