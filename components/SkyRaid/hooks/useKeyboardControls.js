'use client';

import { useEffect, useEffectEvent, useRef } from 'react';

const AXES = {
  ArrowLeft: ['x', -1], KeyA: ['x', -1],
  ArrowRight: ['x', 1], KeyD: ['x', 1],
  ArrowUp: ['y', 1], KeyW: ['y', 1],
  ArrowDown: ['y', -1], KeyS: ['y', -1],
};
const FIRE = 'Space';

// Keyboard control while `ref`'s element has focus: arrows / WASD as axes in -1..1 and Space held
// as fire, read every frame from the returned ref ({ x, y, fire }, no re-render); onKey for the
// rest (start, pause, settings). Keys the game uses don't scroll the page. A form control inside
// (the level or language picker) keeps its keys: arrows and letters choose an option there; only
// Esc still reaches the game (to close the settings).
export function useKeyboardControls(ref, onKey) {
  const controls = useRef({ x: 0, y: 0, fire: false });
  const held = useRef(new Set());
  const key = useEffectEvent(onKey);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const update = () => {
      const next = { x: 0, y: 0, fire: held.current.has(FIRE) };
      for (const code of held.current) {
        if (!AXES[code]) continue;
        const [axis, sign] = AXES[code];
        next[axis] = Math.max(-1, Math.min(1, next[axis] + sign));
      }
      controls.current = next;
    };
    const down = (e) => {
      if (e.target.matches('select, input, textarea') && e.key !== 'Escape') return;
      if (AXES[e.code]) { e.preventDefault(); held.current.add(e.code); update(); return; }
      // Enter and Space on a focused button inside (Resume, full screen…) press that button.
      if (e.target !== el && (e.key === 'Enter' || e.key === ' ')) return;
      if (e.code === FIRE) { held.current.add(FIRE); update(); e.preventDefault(); }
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

  return controls;
}
