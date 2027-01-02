'use client';

import { useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import { AdditiveBlending, ConeGeometry, CylinderGeometry } from 'three';

import { ball, lathe, merge, mirror, plate } from '@/components/shooter/models/parts';

// The player's plane, built in code: a long-nosed twin-engined jet in slate with amber marks,
// nose up the field (+y), top toward the camera (+z). A little bigger than its hitbox
// (firing.js), as is usual: near misses feel fair.

const ENGINE_X = 0.13;
const FLICKER = { amount: 0.2, rate: 34 }; // rad/s
const HURT = { for: 0.3, red: 0.9 }; // s the hull glows red after a hit, and how much

const makeHull = () => merge([
  [lathe([[0, 0.78], [0.05, 0.62], [0.11, 0.3], [0.15, -0.1], [0.13, -0.45]].reverse()), '#94a3b8'],
  [plate(mirror([[0.08, 0.2], [0.24, 0], [0.7, -0.26], [0.7, -0.4], [0.1, -0.42]]), 0.05), '#64748b'],
  [plate(mirror([[0.56, -0.18], [0.7, -0.26], [0.7, -0.4], [0.56, -0.4]]), 0.06), '#f59e0b'],
  [plate(mirror([[0.08, -0.44], [0.34, -0.58], [0.34, -0.68], [0.08, -0.62]]), 0.04), '#475569'],
  ...[-1, 1].flatMap((side) => [
    [new CylinderGeometry(0.085, 0.075, 0.5, 12).translate(side * ENGINE_X, -0.36, 0), '#475569'],
    // A fin, leaning out: drawn with x as its height, then stood up.
    [plate([[0, -0.6], [0, -0.28], [-0.05, -0.32], [-0.2, -0.56]], 0.03).rotateY(Math.PI / 2 + side * 0.3).translate(side * 0.15, 0, 0.05), '#f59e0b'],
    [new CylinderGeometry(0.02, 0.025, 0.26, 6).translate(side * 0.17, 0.14, 0.02), '#1f2937'], // the guns
  ]),
  [ball(0.07, 0, 0.32, 0.08).scale(1, 2, 1).translate(0, -0.32, 0), '#0c4a6e'],
]);

// hurt: a ref with the seconds since damage last got through.
export function Jet({ ref, calm, hurt }) {
  const hull = useMemo(() => makeHull(), []);
  const flame = useMemo(() => {
    const cone = new ConeGeometry(0.06, 0.4, 10).rotateZ(Math.PI).translate(0, -0.2, 0);
    return merge([[cone.clone().translate(-ENGINE_X, 0, 0), '#fdba74'], [cone.translate(ENGINE_X, 0, 0), '#fdba74']]);
  }, []);
  const flames = useRef(null);
  const paint = useRef(null);

  useFrame(({ clock }) => {
    flames.current.scale.y = calm ? 1 : 1 + FLICKER.amount * Math.sin(clock.elapsedTime * FLICKER.rate);
    const red = Math.max(0, 1 - hurt.current / HURT.for) * HURT.red;
    paint.current.emissive.setRGB(red, red * 0.1, red * 0.1);
  });

  return (
    <group ref={ref}>
      <mesh geometry={hull}>
        <meshStandardMaterial ref={paint} vertexColors metalness={0.35} roughness={0.45} />
      </mesh>
      <mesh ref={flames} geometry={flame} position={[0, -0.6, -0.02]}>
        <meshBasicMaterial vertexColors transparent opacity={0.85} blending={AdditiveBlending} depthWrite={false} />
      </mesh>
    </group>
  );
}
