import { Button } from '@/components/ui/button';

// What sits over the playfield: score and lives, and the start / paused / game over panels.
// Plain HTML, so it's readable, keyboard-friendly and screen-reader friendly.
export function Hud({ phase, score, lives, best, onStart, onResume }) {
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
              <p className="text-sm text-white/80">Fly with the arrows or WASD, the mouse or your finger. You fire on your own. P pauses.</p>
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
    </>
  );
}
