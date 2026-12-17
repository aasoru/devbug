'use client';

import { useEffect, useEffectEvent, useRef, useState, useSyncExternalStore } from 'react';

import { unlockOrientation } from '@/shared/orientation';

// The Fullscreen API isn't available everywhere (iPhone Safari only allows it for videos).
// There, full screen falls back to an overlay covering the whole viewport instead.
const noSubscribe = () => () => {};
const useCanFullscreen = () => useSyncExternalStore(noSubscribe, () => Boolean(document.fullscreenEnabled), () => false);

// Full screen for `ref`'s element: the native API when available, otherwise an overlay that
// Esc closes and that locks the page behind it. onEnter runs each time full screen starts,
// onExit each time it ends (both optional), however it ends: the toggle, Esc or the browser.
export function useFullscreen(ref, onEnter, onExit) {
  const [fullscreen, setFullscreen] = useState(false); // native Fullscreen API
  const [overlay, setOverlay] = useState(false); // fallback: fixed layer over the page
  const native = useRef(false); // natively full screen as of the last change event
  const canFullscreen = useCanFullscreen();
  const entered = useEffectEvent(() => onEnter?.());
  const exited = useEffectEvent(() => onExit?.());

  // Native full screen also ends from the browser (Esc), so follow its events. Something inside
  // the element going full screen on its own (e.g. a video player) leaves the element as it
  // was — full screen or not — or its layout would change under that player and close it.
  // Coming back from that player is a change event too: the element is full screen again.
  useEffect(() => {
    const onChange = () => {
      const element = document.fullscreenElement;
      if (element && element !== ref.current && ref.current?.contains(element)) return;
      const active = element === ref.current;
      const was = native.current;
      native.current = active;
      setFullscreen(active);
      if (!active) {
        if (was) exited();
        return;
      }
      unlockOrientation(); // let the phone rotate the full screen element
      entered();
    };
    document.addEventListener('fullscreenchange', onChange);
    return () => document.removeEventListener('fullscreenchange', onChange);
  }, [ref]);

  useEffect(() => {
    if (!overlay) return;
    const onKey = (e) => {
      if (e.key !== 'Escape') return;
      setOverlay(false);
      exited();
    };
    const html = document.documentElement;
    const previous = html.style.overflow;
    html.style.overflow = 'hidden';
    document.addEventListener('keydown', onKey);
    return () => {
      html.style.overflow = previous;
      document.removeEventListener('keydown', onKey);
    };
  }, [overlay]);

  const openOverlay = () => {
    setOverlay(true);
    onEnter?.();
  };

  const toggle = () => {
    if (document.fullscreenElement) document.exitFullscreen();
    else if (overlay) {
      setOverlay(false);
      onExit?.();
    } else if (canFullscreen) ref.current?.requestFullscreen().catch(openOverlay);
    else openOverlay();
  };

  return { fullscreen, overlay, expanded: fullscreen || overlay, toggle };
}
