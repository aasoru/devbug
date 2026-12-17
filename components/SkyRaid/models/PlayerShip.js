'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, ConeGeometry, ExtrudeGeometry, LatheGeometry, Shape, Vector2 } from 'three';

// The player's fighter, built from three.js pieces in code (no model files): a turned fuselage,
// a glass canopy, swept wings with tip lights, twin fins and two engines with a flickering jet.
// Nose up the field (+y), top toward the camera (+z). About 1.25 long and 1.3 across: a little
// bigger than its hitbox (RULES.playerRadius), as is usual in the genre — near misses feel fair.

const COLORS = {
  body: '#e2e8f0',
  wing: '#0284c7',
  fin: '#0369a1',
  canopy: '#0c4a6e',
  canopyGlow: '#38bdf8',
  engine: '#334155',
  jet: '#7dd3fc',
  tipLeft: '#f43f5e', // port red, starboard green, like real aircraft
  tipRight: '#22c55e',
};

const ENGINE_X = 0.1;
const JET_Y = -0.66;

function makeGeometries() {
  // Fuselage: a profile turned around the y axis, nose at the top; flattened a little afterwards.
  const profile = [
    [0, 0.62], [0.06, 0.52], [0.12, 0.32], [0.16, 0.08], [0.16, -0.22], [0.13, -0.4], [0.08, -0.5], [0, -0.5],
  ].map(([r, y]) => new Vector2(r, y));
  const fuselage = new LatheGeometry(profile, 16);

  // Wings: one swept outline for both sides, extruded thin and centred on z.
  const wingOutline = new Shape();
  [[0.12, 0.14], [0.66, -0.2], [0.66, -0.32], [0.14, -0.3], [-0.14, -0.3], [-0.66, -0.32], [-0.66, -0.2], [-0.12, 0.14]]
    .forEach(([x, y], i) => (i ? wingOutline.lineTo(x, y) : wingOutline.moveTo(x, y)));
  const wings = new ExtrudeGeometry(wingOutline, { depth: 0.04, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.01, bevelSegments: 1 })
    .translate(0, 0, -0.02);

  // A fin: drawn in its own plane, extruded thin, then stood up along the fuselage.
  const finOutline = new Shape();
  [[0, 0], [0.22, 0], [0.04, 0.2], [-0.02, 0.2]].forEach(([y, z], i) => (i ? finOutline.lineTo(y, z) : finOutline.moveTo(y, z)));
  const fin = new ExtrudeGeometry(finOutline, { depth: 0.025, bevelEnabled: false })
    .rotateZ(Math.PI / 2).rotateY(Math.PI / 2).translate(0, -0.5, 0.04);

  // The jet: a cone pointing back, from the nozzle out; scaled along y to flicker.
  const jet = new ConeGeometry(0.055, 0.3, 10).rotateZ(Math.PI).translate(0, -0.15, 0);
  return { fuselage, wings, fin, jet };
}

export function PlayerShip({ ref, calm }) {
  const jets = useRef(null);
  const geometries = useMemo(() => makeGeometries(), []);

  useFrame(({ clock }) => {
    // Two out-of-step waves: a lively flicker that never repeats exactly; still when calm.
    const t = clock.elapsedTime;
    const flicker = calm ? 1 : 1 + 0.18 * Math.sin(t * 31) + 0.1 * Math.sin(t * 47);
    jets.current.scale.set(1, flicker, 1);
  });

  return (
    <group ref={ref}>
      <mesh geometry={geometries.fuselage} scale={[1, 1, 0.8]}>
        <meshStandardMaterial color={COLORS.body} metalness={0.35} roughness={0.45} />
      </mesh>
      <mesh position={[0, 0.2, 0.08]} scale={[0.08, 0.19, 0.08]}>
        <sphereGeometry args={[1, 16, 12]} />
        <meshStandardMaterial color={COLORS.canopy} emissive={COLORS.canopyGlow} emissiveIntensity={0.35} metalness={0.6} roughness={0.1} />
      </mesh>
      <mesh geometry={geometries.wings}>
        <meshStandardMaterial color={COLORS.wing} metalness={0.3} roughness={0.5} />
      </mesh>
      {[-1, 1].map((side) => (
        <mesh key={side} geometry={geometries.fin} position={[side * 0.11, 0, 0]} rotation={[0, side * 0.25, 0]}>
          <meshStandardMaterial color={COLORS.fin} metalness={0.3} roughness={0.5} />
        </mesh>
      ))}
      {[[-1, COLORS.tipLeft], [1, COLORS.tipRight]].map(([side, color]) => (
        <mesh key={side} position={[side * 0.66, -0.26, 0.03]}>
          <sphereGeometry args={[0.035, 8, 6]} />
          <meshBasicMaterial color={color} />
        </mesh>
      ))}
      {[-1, 1].map((side) => (
        <mesh key={side} position={[side * ENGINE_X, -0.46, -0.02]}>
          <cylinderGeometry args={[0.06, 0.05, 0.2, 12]} />
          <meshStandardMaterial color={COLORS.engine} metalness={0.7} roughness={0.35} />
        </mesh>
      ))}
      <group ref={jets} position={[0, JET_Y + 0.1, -0.02]}>
        {[-1, 1].map((side) => (
          <mesh key={side} geometry={geometries.jet} position={[side * ENGINE_X, 0, 0]}>
            <meshBasicMaterial color={COLORS.jet} transparent opacity={0.85} blending={AdditiveBlending} depthWrite={false} />
          </mesh>
        ))}
      </group>
    </group>
  );
}
