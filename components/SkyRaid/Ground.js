'use client';

import { useImperativeHandle, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';

import { makeRandom } from './engine';
import { makeLand } from './models/groundModels';
import { GROUND, layoutGround, TERRAINS } from './terrain';
import { wrap } from './starfield';

// The lands under the field, for the levels over the ground (terrain.js): every land is laid out
// and built once, and only the one shown is drawn. A land is one mesh for the ground and one
// instanced mesh per kind of scenery, so five draws however much stands on it. It scrolls past,
// a little slower than the nearest stars (it lies deeper), and only while the game plays; calm
// (reduced motion) scrolls it at a quarter speed. The backdrop says which land to show
// (show(index), or show(null) for none).

const Z = -4; // deeper than the stars: the ships fly well above it
const BOTTOM = -9; // the strip's lowest point, just below what the camera sees at that depth
const SPEED = 1.6;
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

export function Ground({ ref, playing, calm }) {
  const lands = useMemo(() => TERRAINS.map((terrain) => makeLand(terrain, layoutGround(terrain, makeRandom(terrain.seed)))), []);
  const strip = useRef(null);
  const shown = useRef([]); // index → its land's group
  const scrolled = useRef(0);

  useImperativeHandle(ref, () => ({
    show(index) {
      shown.current.forEach((group, i) => { group.visible = i === index; });
    },
  }), []);

  useFrame((_, delta) => {
    if (!playing) return;
    scrolled.current += delta * (calm ? CALM : 1);
    strip.current.position.y = BOTTOM - wrap(scrolled.current * SPEED, GROUND.height);
  });

  return (
    <group ref={strip} position={[0, BOTTOM, Z]}>
      {lands.map(({ land, pieces }, i) => (
        <group key={TERRAINS[i].name} ref={(group) => { shown.current[i] = group; }} visible={false}>
          <mesh geometry={land}>
            <meshStandardMaterial vertexColors roughness={0.95} metalness={0} />
          </mesh>
          {Object.entries(pieces).map(([kind, scenery]) => <Scenery key={kind} {...scenery} />)}
        </group>
      ))}
    </group>
  );
}
