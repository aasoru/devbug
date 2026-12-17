'use client';

import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, BufferGeometry, CanvasTexture, EdgesGeometry, PlaneGeometry, Shape, ShapeGeometry } from 'three';

import { FIELD, makeRandom } from './engine';
import { makeStars, wrap } from './starfield';

// What lies under and around the playfield: deep space scrolling past (stars in three layers at
// different depths and speeds, for parallax, and a few soft nebulae), the field's edge, and a
// shade over everything outside it — in a wide full screen the sky goes far past the field.
// It only scrolls while the game plays; calm (reduced motion) scrolls it at a quarter speed.

// The sky's extent: wide enough for a 16:9 full screen, tall enough that a nebula wrapping
// around from the bottom to the top is never seen jumping (the camera sees y ≈ -8…13).
const SKY = { width: 48, height: 36, bottom: -14 };
const LAYERS = [
  { count: 280, size: 0.12, speed: 0.5, z: -3, color: '#64748b' },
  { count: 150, size: 0.17, speed: 1.2, z: -2.2, color: '#94a3b8' },
  { count: 55, size: 0.24, speed: 2.4, z: -1.4, color: '#f1f5f9' },
];
const NEBULAE = [
  { x: -3, y: 2, size: 15, color: '#7c3aed', opacity: 0.2 },
  { x: 4.5, y: 14, size: 13, color: '#0891b2', opacity: 0.16 },
  { x: -1, y: 26, size: 17, color: '#be185d', opacity: 0.13 },
];
const NEBULA_SPEED = 0.25;
const CALM = 0.25;
// Where a nebula is after the sky has scrolled `scrolled`: always within the sky, wrapping.
const nebulaY = (y, scrolled) => SKY.bottom + wrap(y - SKY.bottom - scrolled * NEBULA_SPEED, SKY.height);

// A soft white dot fading to transparent: round stars and nebulae, tinted by their material.
function makeGlowTexture() {
  const size = 64;
  const canvas = Object.assign(document.createElement('canvas'), { width: size, height: size });
  const context = canvas.getContext('2d');
  const gradient = context.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(0.35, 'rgba(255,255,255,0.55)');
  gradient.addColorStop(1, 'rgba(255,255,255,0)');
  context.fillStyle = gradient;
  context.fillRect(0, 0, size, size);
  return new CanvasTexture(canvas);
}

function makeGeometries() {
  const random = makeRandom(2026); // the same sky on every visit
  const stars = LAYERS.map(({ count }) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(makeStars(count, SKY, random), 3));
    return geometry;
  });
  // Everything but the field: a big rectangle with the field cut out of it.
  const outside = new Shape();
  outside.moveTo(-SKY.width / 2, SKY.bottom).lineTo(SKY.width / 2, SKY.bottom)
    .lineTo(SKY.width / 2, SKY.bottom + SKY.height).lineTo(-SKY.width / 2, SKY.bottom + SKY.height);
  const field = new Shape();
  const w = FIELD.width / 2;
  const h = FIELD.height / 2;
  field.moveTo(-w, -h).lineTo(-w, h).lineTo(w, h).lineTo(w, -h);
  outside.holes.push(field);
  return {
    stars,
    shade: new ShapeGeometry(outside),
    edge: new EdgesGeometry(new PlaneGeometry(FIELD.width, FIELD.height)),
  };
}

// One layer of stars: the same stars twice, one cycle apart, so scrolling never runs out.
function StarLayer({ ref, geometry, glow, size, z, color }) {
  return (
    <group ref={ref} position={[0, SKY.bottom, z]}>
      {[0, SKY.height].map((y) => (
        <points key={y} geometry={geometry} position={[0, y, 0]}>
          <pointsMaterial map={glow} color={color} size={size} transparent depthWrite={false} blending={AdditiveBlending} />
        </points>
      ))}
    </group>
  );
}

export function Backdrop({ playing, calm }) {
  const geometries = useMemo(() => makeGeometries(), []);
  const glow = useMemo(() => makeGlowTexture(), []);
  useEffect(() => () => glow.dispose(), [glow]);

  const layers = useRef([]);
  const nebulae = useRef([]);
  const scrolled = useRef(0);

  useFrame((_, delta) => {
    if (!playing) return;
    scrolled.current += delta * (calm ? CALM : 1);
    LAYERS.forEach(({ speed }, i) => {
      layers.current[i].position.y = SKY.bottom - wrap(scrolled.current * speed, SKY.height);
    });
    NEBULAE.forEach(({ y }, i) => {
      nebulae.current[i].position.y = nebulaY(y, scrolled.current);
    });
  });

  return (
    <>
      {NEBULAE.map(({ x, y, size, color, opacity }, i) => (
        <mesh key={i} ref={(mesh) => { nebulae.current[i] = mesh; }} position={[x, nebulaY(y, 0), -3.5]}>
          <planeGeometry args={[size, size]} />
          <meshBasicMaterial map={glow} color={color} transparent opacity={opacity} depthWrite={false} blending={AdditiveBlending} />
        </mesh>
      ))}
      {LAYERS.map(({ size, z, color }, i) => (
        <StarLayer
          key={i}
          ref={(group) => { layers.current[i] = group; }}
          geometry={geometries.stars[i]}
          glow={glow}
          size={size}
          z={z}
          color={color}
        />
      ))}
      <mesh geometry={geometries.shade} position={[0, 0, -0.5]}>
        <meshBasicMaterial color="#020617" transparent opacity={0.6} depthWrite={false} />
      </mesh>
      <lineSegments geometry={geometries.edge} position={[0, 0, -0.5]}>
        <lineBasicMaterial color="#38bdf8" transparent opacity={0.3} />
      </lineSegments>
    </>
  );
}
