'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, BufferAttribute, BufferGeometry, Color } from 'three';

import { makeRandom } from './engine';
import { useGlowTexture } from './hooks/useGlowTexture';
import { makeStars, wrap } from './starfield';

// Deep space scrolling past under the field, for the levels that aren't over land: stars in
// three layers at different depths and speeds, for parallax, and a few soft nebulae. Each level
// has its own nebulae's colours, fading over a couple of seconds when it starts (after the last,
// they come round again). It only scrolls while the game plays; calm (reduced motion) scrolls
// it at a quarter speed.

// The sky's extent: wide enough for a 16:9 full screen, tall enough that a nebula wrapping
// around from the bottom to the top is never seen jumping (the camera sees y ≈ -8…13).
const SKY = { width: 48, height: 36, bottom: -14 };
const LAYERS = [
  { count: 280, size: 0.12, speed: 0.5, z: -3, color: '#64748b' },
  { count: 150, size: 0.17, speed: 1.2, z: -2.2, color: '#94a3b8' },
  { count: 55, size: 0.24, speed: 2.4, z: -1.4, color: '#f1f5f9' },
];
const NEBULAE = [
  { x: -3, y: 2, size: 15, opacity: 0.2 },
  { x: 4.5, y: 14, size: 13, opacity: 0.16 },
  { x: -1, y: 26, size: 17, opacity: 0.13 },
];
// Per level: the three nebulae's colours.
const SKIES = [
  ['#7c3aed', '#0891b2', '#be185d'], // violet, teal, rose
  ['#1d4ed8', '#0e7490', '#4f46e5'], // deep blue
  ['#b91c1c', '#c2410c', '#be185d'], // fire
  ['#047857', '#4d7c0f', '#0f766e'], // green
  ['#a16207', '#b45309', '#9a3412'], // gold
  ['#a21caf', '#6d28d9', '#be123c'], // magenta
].map((sky) => sky.map((hex) => new Color(hex)));
const SKY_FADE = 0.6; // s: how quickly the colours follow (most of the change within ~2 s)
const NEBULA_SPEED = 0.25;
const CALM = 0.25;
// Where a nebula is after the sky has scrolled `scrolled`: always within the sky, wrapping.
const nebulaY = (y, scrolled) => SKY.bottom + wrap(y - SKY.bottom - scrolled * NEBULA_SPEED, SKY.height);

function makeStarGeometries() {
  const random = makeRandom(2026); // the same sky on every visit
  return LAYERS.map(({ count }) => {
    const geometry = new BufferGeometry();
    geometry.setAttribute('position', new BufferAttribute(makeStars(count, SKY, random), 3));
    return geometry;
  });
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

export function Space({ ref, playing, calm, level }) {
  const stars = useMemo(() => makeStarGeometries(), []);
  const glow = useGlowTexture();

  const layers = useRef([]);
  const nebulae = useRef([]);
  const scrolled = useRef(0);

  useFrame((_, delta) => {
    const sky = SKIES[(level - 1) % SKIES.length];
    const ease = 1 - Math.exp(-delta / SKY_FADE);
    nebulae.current.forEach((nebula, i) => nebula.material.color.lerp(sky[i], ease));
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
    <group ref={ref}>
      {NEBULAE.map(({ x, y, size, opacity }, i) => (
        <mesh key={i} ref={(mesh) => { nebulae.current[i] = mesh; }} position={[x, nebulaY(y, 0), -3.5]}>
          <planeGeometry args={[size, size]} />
          <meshBasicMaterial map={glow} color={SKIES[0][i]} transparent opacity={opacity} depthWrite={false} blending={AdditiveBlending} />
        </mesh>
      ))}
      {LAYERS.map(({ size, z, color }, i) => (
        <StarLayer
          key={i}
          ref={(group) => { layers.current[i] = group; }}
          geometry={stars[i]}
          glow={glow}
          size={size}
          z={z}
          color={color}
        />
      ))}
    </group>
  );
}
