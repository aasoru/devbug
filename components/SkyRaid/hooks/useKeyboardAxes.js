'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

const AXES = {
  ArrowLeft: ['x', -1], KeyA: ['x', -1],
  ArrowRight: ['x', 1], KeyD: ['x', 1],
  ArrowUp: ['y', 1], KeyW: ['y', 1],
  ArrowDown: ['y', -1], KeyS: ['y', -1],
};

// Keyboard control while `ref`'s element has focus: arrows / WASD as axes in -1..1 (read every
// frame from the returned ref, no re-render), and onKey for the rest (start, pause). Keys the
// game uses don't scroll the page.
export function useKeyboardAxes(ref, onKey) {
  const axes = useRef({ x: 0, y: 0 });
  const held = useRef(new Set());
  const key = useEffectEvent(onKey);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      axes.current = { x: 0, y: 0 };
      for (const code of held.current) {
        const [axis, sign] = AXES[code];
        axes.current[axis] = Math.max(-1, Math.min(1, axes.current[axis] + sign));
      }
    };
    const down = (e) => {
      if (AXES[e.code]) { e.preventDefault(); held.current.add(e.code); update(); return; }
      // Enter and Space on a focused button inside (Resume, full screen) press that button.
      if (e.target !== el && (e.key === 'Enter' || e.key === ' ')) return;
      if (key(e.key)) e.preventDefault();
    };
    const up = (e) => { if (held.current.delete(e.code)) update(); };
    const release = () => { held.current.clear(); update(); }; // keys let go while away
    el.addEventListener('keydown', down);
    el.addEventListener('keyup', up);
    el.addEventListener('blur', release);
    return () => {
      el.removeEventListener('keydown', down);
      el.removeEventListener('keyup', up);
      el.removeEventListener('blur', release);
    };
  }, [ref]);

  return axes;
}
