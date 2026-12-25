'use client';

import { DebugPanel } from './DebugPanel';
import { DebugStats } from './DebugStats';
import { useCheats } from './useCheats';

// Sky Raid's debug tools, in development only (Game.js loads them behind a build-time constant):
// the panel, opened from the pause menu (the game is paused while it's in use, and the keys go
// back to the game on Resume), and the stats over the game while it's closed, if they're on. The
// settings go to the game through `cheatsRef` (useCheats); `changeProgress` is the player's saved
// progress (useProgress); `wide` says how the readouts are laid out, for the stats to keep clear.
export function DebugTools({ game, cheatsRef, changeProgress, wide, open, onClose }) {
  const [cheats, change] = useCheats(game, cheatsRef);
  if (open) return <DebugPanel cheats={cheats} onChange={change} game={game} changeProgress={changeProgress} onClose={onClose} />;
  return cheats.stats ? <DebugStats game={game} wide={wide} /> : null;
}
