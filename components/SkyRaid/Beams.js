'use client';

import { useImperativeHandle, useRef } from 'react';
import { AdditiveBlending } from 'three';

import { FIELD } from '@/components/shooter/field';

const MAX_BEAMS = 2; // the most any boss has at once (bossDesigns.js)
const BOTTOM = -FIELD.height / 2 - 0.5; // beams run off the bottom of the field
// Warning: a thin line where the beam will be, pulsing gently (steady with reduced motion).
// Firing: a glow as wide as the beam's real hitbox (never narrower: that would be unfair) around
// a white-hot core. A narrow bar that stays on, never a flash across the view (WCAG 2.3.1).
const LOOK = { warnWidth: 0.06, warn: '#fb7185', glow: '#f43f5e', core: '#fff1f2', coreWidth: 0.4, pulse: 2 }; // pulse: Hz

// A boss's beams (bossWeapons.js), drawn from the boss's state: behind the ships (z below 0), so
// they come out from under the boss's nose. The scene calls draw(boss, calm, time) every frame;
// time is the game's, so the pulse freezes with it.
export function Beams({ ref }) {
  const slots = useRef([]); // per beam: { warn, glow, core, warnMaterial }

  useImperativeHandle(ref, () => ({
    draw(boss, calm, time) {
      const beams = boss?.beams ?? [];
      slots.current.forEach((slot, i) => {
        const beam = beams[i];
        const phase = beam?.phase;
        slot.warn.visible = phase === 'warn';
        slot.glow.visible = slot.core.visible = phase === 'fire';
        if (!phase) return;
        const length = beam.top - BOTTOM;
        const y = (beam.top + BOTTOM) / 2;
        for (const mesh of [slot.warn, slot.glow, slot.core]) mesh.position.set(beam.x, y, -0.2);
        slot.warn.scale.set(LOOK.warnWidth, length, 1);
        slot.glow.scale.set(beam.width, length, 1);
        slot.core.scale.set(beam.width * LOOK.coreWidth, length, 1);
        slot.warnMaterial.opacity = calm ? 0.6 : 0.45 + 0.25 * Math.sin(time * 2 * Math.PI * LOOK.pulse);
      });
    },
  }), []);

  const keep = (i, key) => (object) => {
    slots.current[i] ??= {};
    slots.current[i][key] = object;
  };
  const material = { transparent: true, blending: AdditiveBlending, depthWrite: false };

  return Array.from({ length: MAX_BEAMS }, (_, i) => (
    <group key={i}>
      <mesh ref={keep(i, 'warn')} visible={false}>
        <planeGeometry />
        <meshBasicMaterial ref={keep(i, 'warnMaterial')} color={LOOK.warn} {...material} />
      </mesh>
      <mesh ref={keep(i, 'glow')} visible={false}>
        <planeGeometry />
        <meshBasicMaterial color={LOOK.glow} opacity={0.55} {...material} />
      </mesh>
      <mesh ref={keep(i, 'core')} visible={false}>
        <planeGeometry />
        <meshBasicMaterial color={LOOK.core} opacity={0.95} {...material} />
      </mesh>
    </group>
  ));
}
