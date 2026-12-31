'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

import { cameraFor, FRAMINGS } from '../framing';

// Keeps the camera where the whole field is in sight, by the framing for a wide
// frame or for a tall one (useWideFrame).
export function useFieldCamera(wide) {
  const get = useThree((state) => state.get);
  const { width, height } = useThree((state) => state.size);
  useEffect(() => {
    const { camera, invalidate } = get();
    const { position, target } = cameraFor(FRAMINGS[wide ? 'wide' : 'tall'], width, height);
    camera.position.set(...position);
    camera.lookAt(...target);
    invalidate(); // redraw now, even with the game paused
  }, [get, wide, width, height]);
}
