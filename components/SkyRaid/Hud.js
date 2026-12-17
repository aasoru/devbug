import { Maximize, Minimize } from 'lucide-react';

import { Button } from '@/components/ui/button';

// What sits over the playfield: score and lives, the start / paused / game over panels and the
// full screen button. Plain HTML, so it's readable, keyboard-friendly and screen-reader friendly.
export function Hud({ phase, score, lives, best, expanded, onStart, onResume, onToggleFullscreen }) {
  return (
    <>
      <div className="pointer-events-none absolute inset-x-0 top-0 flex justify-between p-3 text-sm font-semibold text-white text-shadow-sm text-shadow-black">
        <span data-testid="sky-raid-score">Score {score}</span>
        <span data-testid="sky-raid-lives" aria-label={`${lives} lives`}>{'♥'.repeat(lives)}</span>
      </div>
      {phase !== 'playing' && (
        <div className="absolute inset-0 flex flex-col items-center justify-center gap-4 bg-black/60 p-6 text-center text-white">
          {phase === 'ready' && (
            <>
              <p className="text-2xl font-bold">Sky Raid</p>
              <p className="text-sm text-white/80">Fly with the arrows or WASD, the mouse or your finger. You fire on your own. P or Esc pauses.</p>
              <Button variant="secondary" onClick={onStart}>Start</Button>
            </>
          )}
          {phase === 'paused' && (
            <>
              <p className="text-2xl font-bold">Paused</p>
              <Button variant="secondary" onClick={onResume}>Resume</Button>
            </>
          )}
          {phase === 'over' && (
            <>
              <p className="text-2xl font-bold">Game over</p>
              <p data-testid="sky-raid-final">Score {score}{best > 0 && ` · Best ${best}`}</p>
              <Button variant="secondary" onClick={onStart}>Play again</Button>
            </>
          )}
        </div>
      )}
      {/* After the panels, so it stays on top of them: full screen works paused or playing. */}
      <Button
        variant="ghost"
        size="icon"
        aria-label={expanded ? 'Exit full screen' : 'Full screen'}
        onClick={onToggleFullscreen}
        className="absolute bottom-2 right-2 text-white hover:bg-white/15 hover:text-white"
      >
        {expanded ? <Minimize aria-hidden /> : <Maximize aria-hidden />}
      </Button>
    </>
  );
}
