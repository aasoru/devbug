'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

import { cameraFor } from '../framing';

// Keeps the camera where the whole of `field` is in sight, as `framing` says (framing.js; both
// constant objects).
export function useFieldCamera(framing, field) {
  const get = useThree((state) => state.get);
  const { width, height } = useThree((state) => state.size);
  useEffect(() => {
    const { camera, invalidate } = get();
    const { position, target } = cameraFor(framing, field, width, height);
    camera.position.set(...position);
    camera.lookAt(...target);
    invalidate(); // redraw now, even with the game paused
  }, [get, framing, field, width, height]);
}
