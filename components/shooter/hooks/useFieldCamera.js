'use client';

import { useEffect } from 'react';
import { useThree } from '@react-three/fiber';

// Where the camera stands, by the frame's shape. TILTED is seen from behind and above: tilted enough to look 3D (the far end of
// the field is about 80% as wide as the near one) and back just enough for the whole field to fit.
//   tall — a frame taller than wide: the field's width is what limits it, and the HUD sits over
//          the top, so the field starts below the boss's bar (82% of the height)
//   wide — the HUD sits beside the field, so the field takes the whole height but a thin strip
//          at the top, where enemies are seen coming in (91%)
export const TILTED = {
  tall: { position: [0, -6, 19], target: [0, 0, 0] },
  wide: { position: [0, -5.5, 17], target: [0, -0.5, 0] },
};

// Straight down from above, as in the shooters of the nineties: nothing is nearer than anything else.
export const OVERHEAD = {
  tall: { position: [0, 0.4, 18.6], target: [0, 0.4, 0] },
  wide: { position: [0, 0, 17.6], target: [0, 0, 0] },
};

// Moves the camera to the framing (of `framings`: TILTED, OVERHEAD) for a wide frame or a tall one
// (useWideFrame).
export function useFieldCamera(wide, framings) {
  const get = useThree((state) => state.get);
  useEffect(() => {
    const { camera, invalidate } = get();
    const { position, target } = framings[wide ? 'wide' : 'tall'];
    camera.position.set(...position);
    camera.lookAt(...target);
    invalidate(); // redraw now, even with the game paused
  }, [get, wide, framings]);
}
