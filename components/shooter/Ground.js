'use client';

import { useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';
import { Vector3 } from 'three';

import { makeRandom } from './random';
import { SHEEN } from './models/flatLight';
import { makeLand } from './models/groundModels';
import { GROUND, GROUND_SPEED, layoutGround } from './terrain';
import { depthScale, sink } from './perspective';
import { wrap } from './starfield';

// The lands under the field, for the levels over the ground (terrain.js). A land is laid out and
// built the first time it's wanted, not before (a game that stays in space never builds one, and
// a slow phone never builds five at once), then kept; only the one shown is drawn. A land is one
// mesh for the ground and one instanced mesh per kind of scenery, so five draws however much
// stands on it. It's laid down several times, one strip above another, for it to wrap without end,
// and only the strips in sight are drawn (two at most, but on a phone held upright, which
// sees further). It scrolls past by the game's own clock (so it stops when the game does), at the
// speed that keeps the targets still on it, seen from the camera (perspective.js); calm (reduced
// motion) scrolls it at a quarter of that, and the targets then slide over it. The backdrop
// says which land to get ready (prepare(index): while it dims, so building it goes unseen) and
// which of `terrains` to show (show(index), or show(null) for none). bareFrom(): the height on the
// field from which the land is in sight, if something covers it below (a sea): strips wholly under it aren't drawn.

const Z = -4; // deeper than the stars: the ships fly well above it
const COPIES = [0, 1, 2]; // strips laid one above another: enough for the tallest screen
const MARGIN = 1; // units more than what the camera sees, as what stands on the ground sticks out
const CALM = 0.25;
const everywhere = () => -Infinity;

// The height on the ground that the camera sees at `edge` of the screen (-1 its bottom, 1 its top).
const ray = new Vector3();
const sunk = { x: 0, y: 0, scale: 1 };
function seenAt(camera, edge) {
  ray.set(0, edge, 0.5).unproject(camera).sub(camera.position);
  return camera.position.y + (ray.y * (Z - camera.position.z)) / ray.z;
}

// A kind of scenery: every piece of it on the land, in one draw. Its matrices never change (the
// whole land scrolls), so they're written once, when the mesh is made.
function Scenery({ geometry, matrices }) {
  const fill = (mesh) => {
    if (!mesh) return;
    matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
    mesh.instanceMatrix.needsUpdate = true;
  };
  return (
    <instancedMesh ref={fill} args={[geometry, undefined, matrices.length]} frustumCulled={false}>
      <meshLambertMaterial vertexColors emissive={SHEEN} />
    </instancedMesh>
  );
}

// One land, built when it's first drawn; hidden until the backdrop shows it. Its
// children are its strips, from the bottom up.
function Land({ ref, terrain }) {
  const { land, pieces } = useMemo(() => makeLand(terrain, layoutGround(terrain, makeRandom(terrain.seed))), [terrain]);
  return (
    <group ref={ref} visible={false}>
      {COPIES.map((i) => (
        <group key={i} position={[0, i * GROUND.height, 0]}>
          <mesh geometry={land}>
            <meshBasicMaterial vertexColors />
          </mesh>
          {Object.entries(pieces).map(([kind, scenery]) => <Scenery key={kind} {...scenery} />)}
        </group>
      ))}
    </group>
  );
}

export function Ground({ ref, game, terrains, calm, bareFrom = everywhere }) {
  const [built, setBuilt] = useState([]); // the indexes of the lands built so far
  const strip = useRef(null);
  const asked = useRef(new Set()); // the same, at once: the backdrop asks every frame
  const lands = useRef([]); // index → its land's group, once built
  const scrolled = useRef(0);
  const clock = useRef(0); // the game's time when last drawn

  useImperativeHandle(ref, () => {
    const build = (index) => {
      if (index === null || asked.current.has(index)) return;
      asked.current.add(index);
      setBuilt((indexes) => [...indexes, index]);
    };
    return {
      prepare: build,
      show(index) {
        build(index);
        lands.current.forEach((group, i) => { if (group) group.visible = i === index; });
      },
    };
  }, []);

  useFrame(({ camera }) => {
    const { time } = game.current;
    const passed = Math.max(0, time - clock.current); // a new game's clock starts over: the land stays put
    clock.current = time;
    scrolled.current += passed * GROUND_SPEED * depthScale(camera.position.z, Z) * (calm ? CALM : 1);
    camera.updateMatrixWorld(); // it may have just been moved (useFieldCamera)
    const lowest = seenAt(camera, -1) - MARGIN;
    const highest = seenAt(camera, 1) + MARGIN;
    const start = lowest - wrap(scrolled.current, GROUND.height);
    strip.current.position.y = start;
    const bare = Math.max(lowest, sink(0, bareFrom(), Z, camera.position, sunk).y - MARGIN);
    for (const land of lands.current) {
      land?.children.forEach((copy, i) => {
        const bottom = start + i * GROUND.height;
        copy.visible = bottom < highest && bottom + GROUND.height > bare;
      });
    }
  });

  return (
    <group ref={strip} position={[0, 0, Z]}>
      {built.map((index) => (
        <Land key={terrains[index].name} terrain={terrains[index]} ref={(group) => { lands.current[index] = group; }} />
      ))}
    </group>
  );
}
