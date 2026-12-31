'use client';

import { useImperativeHandle, useMemo, useRef, useState } from 'react';
import { useFrame } from '@react-three/fiber';

import { makeRandom } from './engine';
import { makeLand } from './models/groundModels';
import { GROUND, GROUND_SPEED, layoutGround, TERRAINS } from './terrain';
import { depthScale } from './perspective';
import { wrap } from './starfield';

// The lands under the field, for the levels over the ground (terrain.js). A land is laid out and
// built the first time it's wanted, not before (a game that stays in space never builds one, and
// a slow phone never builds five at once), then kept; only the one shown is drawn. A land is one
// mesh for the ground and one instanced mesh per kind of scenery, so five draws however much
// stands on it. It scrolls past by the game's own clock (so it stops when the game does), at the
// speed that keeps the targets still on it, seen from the camera (perspective.js); calm (reduced
// motion) scrolls it at a quarter of that, and the targets then slide over it. The backdrop
// says which land to get ready (prepare(index): while it dims, so building it goes unseen) and
// which to show (show(index), or show(null) for none).

const Z = -4; // deeper than the stars: the ships fly well above it
const BOTTOM = -9; // the strip's lowest point, just below what the camera sees at that depth
const CALM = 0.25;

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
      <meshStandardMaterial vertexColors roughness={0.9} metalness={0} />
    </instancedMesh>
  );
}

// One land (TERRAINS[index]), built when it's first drawn; hidden until the backdrop shows it.
function Land({ ref, index }) {
  const { land, pieces } = useMemo(() => {
    const terrain = TERRAINS[index];
    return makeLand(terrain, layoutGround(terrain, makeRandom(terrain.seed)));
  }, [index]);
  return (
    <group ref={ref} visible={false}>
      <mesh geometry={land}>
        <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
      </mesh>
      {Object.entries(pieces).map(([kind, scenery]) => <Scenery key={kind} {...scenery} />)}
    </group>
  );
}

export function Ground({ ref, game, calm }) {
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
    strip.current.position.y = BOTTOM - wrap(scrolled.current, GROUND.height);
  });

  return (
    <group ref={strip} position={[0, BOTTOM, Z]}>
      {built.map((index) => (
        <Land key={TERRAINS[index].name} index={index} ref={(group) => { lands.current[index] = group; }} />
      ))}
    </group>
  );
}
