'use client';

import dynamic from 'next/dynamic';

// three.js and React Three Fiber are heavy: they load only here, in the browser, once the page
// is shown (nothing to render on the server: the game is a WebGL canvas).
const Game = dynamic(() => import('./Game'), {
  ssr: false,
  loading: () => <p className="py-24 text-center text-sm text-muted-foreground">Loading the game…</p>,
});

export default function SkyRaid() {
  return <Game />;
}
