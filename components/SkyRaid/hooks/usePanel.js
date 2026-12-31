'use client';

import { useRef, useState } from 'react';

// The game's panels over the menus (settings, hangar, and debug in development): one open at a time,
// like a dialog. Closing one puts focus back on the button that opened it, as the WAI-ARIA dialog
// pattern asks: `buttonRef(name)` goes on that button. React calls it as the menu comes back.
export function usePanel() {
  const [panel, setPanel] = useState(null); // 'settings' | 'hangar' | 'debug' | null
  const returnTo = useRef(null);
  const close = () => {
    returnTo.current = panel;
    setPanel(null);
  };
  const buttonRef = (name) => (button) => {
    if (button && returnTo.current === name) {
      returnTo.current = null;
      button.focus();
    }
  };
  return { panel, open: setPanel, close, buttonRef };
}
