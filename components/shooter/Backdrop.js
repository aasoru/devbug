'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { Color, EdgesGeometry, PlaneGeometry, Shape, ShapeGeometry } from 'three';

import { Ground } from './Ground';
import { Space } from './Space';
import { TERRAINS } from './terrain';

// What lies under and around the playfield: deep space or, every other level, a land scrolling
// past (terrain.js), the field's edge, and a shade over everything outside it (in a wide full
// screen the backdrop goes far past the field). Going from space to land or back, the backdrop
// dims to dark, changes and comes back, rather than cutting: the ships stay in sight throughout.
// The field's edge takes each level's colour, fading when a level starts. `field`: the game's
// (field.js). `land`: the index in `terrains` of the land to fly over, or null for space; bareFrom:
// Ground's, for a land that's covered in part.

const OUTSIDE = { width: 90, height: 100, bottom: -40 }; // past any screen at the field's depth, a wide field on an upright phone too
const EDGES = ['#38bdf8', '#22d3ee', '#fb923c', '#34d399', '#fbbf24', '#e879f9'].map((hex) => new Color(hex)); // per level
const EDGE_FADE = 0.6; // s: how quickly its colour follows
const DARK = '#020617';
const DIM = { out: 0.45, back: 0.9 }; // s: to dark, and back, when the backdrop changes

function makeGeometries({ width, height }) {
  // Everything but the field: a big rectangle with the field cut out of it.
  const outside = new Shape();
  outside.moveTo(-OUTSIDE.width / 2, OUTSIDE.bottom).lineTo(OUTSIDE.width / 2, OUTSIDE.bottom)
    .lineTo(OUTSIDE.width / 2, OUTSIDE.bottom + OUTSIDE.height).lineTo(-OUTSIDE.width / 2, OUTSIDE.bottom + OUTSIDE.height);
  const field = new Shape();
  const w = width / 2;
  const h = height / 2;
  field.moveTo(-w, -h).lineTo(-w, h).lineTo(w, h).lineTo(w, -h);
  outside.holes.push(field);
  return {
    shade: new ShapeGeometry(outside),
    edge: new EdgesGeometry(new PlaneGeometry(width, height)),
  };
}

export function Backdrop({ game, field, playing, calm, level, land, terrains = TERRAINS, bareFrom }) {
  const geometries = useMemo(() => makeGeometries(field), [field]);
  const space = useRef(null);
  const ground = useRef(null);
  const veil = useRef(null);
  const edge = useRef(null);
  // What's shown: a land's index, null for space, undefined before the first frame (then it
  // shows the level's at once, with no dimming).
  const shown = useRef(undefined);
  const dark = useRef(0); // how dark the veil over the backdrop is, 0…1

  useFrame((_, delta) => {
    if (shown.current === undefined) shown.current = land;
    if (land !== shown.current) {
      ground.current.prepare(land); // built while the backdrop dims, so it goes unseen
      dark.current = Math.min(1, dark.current + delta / DIM.out);
      if (dark.current === 1) shown.current = land; // changed while nothing shows
    } else {
      dark.current = Math.max(0, dark.current - delta / DIM.back);
    }
    space.current.visible = shown.current === null;
    ground.current.show(shown.current);
    veil.current.visible = dark.current > 0;
    veil.current.material.opacity = dark.current;
    edge.current.color.lerp(EDGES[(level - 1) % EDGES.length], 1 - Math.exp(-delta / EDGE_FADE));
  });

  return (
    <>
      <Space ref={space} playing={playing} calm={calm} level={level} />
      <Ground ref={ground} game={game} terrains={terrains} calm={calm} bareFrom={bareFrom} />
      <mesh ref={veil} position={[0, OUTSIDE.bottom + OUTSIDE.height / 2, -0.6]} visible={false}>
        <planeGeometry args={[OUTSIDE.width, OUTSIDE.height]} />
        <meshBasicMaterial color={DARK} transparent opacity={0} depthWrite={false} />
      </mesh>
      <mesh geometry={geometries.shade} position={[0, 0, -0.5]}>
        <meshBasicMaterial color={DARK} transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <lineSegments geometry={geometries.edge} position={[0, 0, -0.5]}>
        <lineBasicMaterial ref={edge} color={EDGES[0]} transparent opacity={0.3} />
      </lineSegments>
    </>
  );
}
