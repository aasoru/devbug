'use client';

import { useImperativeHandle, useRef } from 'react';
import { AdditiveBlending } from 'three';

import { HALF_H } from '@/components/shooter/field';
import { WEAPONS } from './weapons';

const NOSE = 0.6; // how far ahead of the plane's middle it starts
const TOP = HALF_H + 1;
// A glow as wide as what it burns, around a bright core: a narrow bar, dim enough that its coming
// and going isn't a flash (WCAG 2.3.1). Steadier still with reduced motion.
const LOOK = { glow: '#22d3ee', core: '#ecfeff', coreWidth: 0.35, opacity: 0.55, calm: 0.35 };

// The plane's ray while it's on. The scene calls draw(game, calm) every frame.
export function Ray({ ref }) {
  const group = useRef(null);
  const glow = useRef(null);
  useImperativeHandle(ref, () => ({
    draw({ beam, player }, calm) {
      group.current.visible = beam > 0;
      const bottom = player.y + NOSE;
      group.current.position.set(player.x, (TOP + bottom) / 2, -0.1);
      group.current.scale.set(WEAPONS.beam.beam.width, Math.max(0.01, TOP - bottom), 1);
      glow.current.opacity = calm ? LOOK.calm : LOOK.opacity;
    },
  }), []);
  return (
    <group ref={group} visible={false}>
      <mesh>
        <planeGeometry />
        <meshBasicMaterial ref={glow} color={LOOK.glow} transparent blending={AdditiveBlending} depthWrite={false} />
      </mesh>
      <mesh scale={[LOOK.coreWidth, 1, 1]}>
        <planeGeometry />
        <meshBasicMaterial color={LOOK.core} transparent opacity={0.8} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}
