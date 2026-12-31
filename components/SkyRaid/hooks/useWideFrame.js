'use client';

import { useEffect, useState } from 'react';

// How much wider than tall the game's frame must be to count as wide: from 4:3 on, the field
// (always taller than wide) leaves room on each side (over a fifth of the width) for the HUD to
// sit beside it instead of over it.
export const WIDE = 4 / 3;

// Whether the frame (frameRef) is wide, kept up to date as it changes size: a wider window, full
// screen, a phone turned sideways. The camera and the HUD follow it.
export function useWideFrame(frameRef) {
  const [wide, setWide] = useState(false);
  useEffect(() => {
    const observer = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      setWide(width >= height * WIDE);
    });
    observer.observe(frameRef.current);
    return () => observer.disconnect();
  }, [frameRef]);
  return wide;
}
