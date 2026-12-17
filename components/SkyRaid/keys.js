// What the game's keys do (apart from flying and firing, read every frame by useKeyboardControls),
// without React: the action a key asks for in the game's current state, or null if none.

const PAUSE = ['p', 'P', 'Escape'];
const START = ['Enter', ' '];
const AUTO_FIRE = ['f', 'F'];
const SOUND = ['m', 'M'];

// key: KeyboardEvent.key; phase: 'menu' | 'playing' | 'paused' | 'over'.
export function keyAction(key, { phase, settingsOpen }) {
  // Open settings are like a dialog: Esc closes them, the game's other keys wait.
  if (settingsOpen) return key === 'Escape' ? 'closeSettings' : null;
  if (AUTO_FIRE.includes(key)) return 'toggleAutoFire';
  if (SOUND.includes(key)) return 'toggleSound';
  if (START.includes(key)) {
    if (phase === 'paused') return 'resume';
    return phase === 'playing' ? null : 'start';
  }
  // P or Esc toggles the pause (the pause panel closes with Esc, like any dialog).
  if (PAUSE.includes(key)) {
    if (phase === 'playing') return 'pause';
    if (phase === 'paused') return 'resume';
  }
  return null;
}
