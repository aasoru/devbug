'use client';

import { useEffect, useEffectEvent } from 'react';

// Calls onHidden whenever the page goes out of sight: another tab, the window minimised, the
// phone locked.
export function usePageHidden(onHidden) {
  const hidden = useEffectEvent(() => onHidden());
  useEffect(() => {
    const onVisibility = () => { if (document.hidden) hidden(); };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);
}
