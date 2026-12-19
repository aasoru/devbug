'use client';

import { DebugPanel } from './DebugPanel';
import { DebugStats } from './DebugStats';
import { useCheats } from './useCheats';

// Sky Raid's debug tools, in development only (Game.js loads them behind a build-time constant):
// the panel, opened from the pause menu (the game is paused while it's in use, and the keys go
// back to the game on Resume), and the stats over the game while it's closed, if they're on. The
// settings go to the game through `cheatsRef` (useCheats).
export function DebugTools({ game, cheatsRef, open, onClose }) {
  const [cheats, change] = useCheats(game, cheatsRef);
  if (open) return <DebugPanel cheats={cheats} onChange={change} game={game} onClose={onClose} />;
  return cheats.stats ? <DebugStats game={game} /> : null;
}
