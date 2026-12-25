// What the game's keys do (apart from flying and firing, read every frame by useKeyboardControls),
// without React: the action a key asks for in the game's current state, or null if none.

const PAUSE = ['p', 'P', 'Escape'];
const START = ['Enter', ' '];
const AUTO_FIRE = ['f', 'F'];
const SOUND = ['m', 'M'];

// key: KeyboardEvent.key; phase: 'menu' | 'playing' | 'paused' | 'cleared' | 'over'; panel: the
// panel open over the menus ('settings', 'hangar', 'debug'), if any.
export function keyAction(key, { phase, panel }) {
  // An open panel is like a dialog: Esc closes it, the game's other keys wait.
  if (panel) return key === 'Escape' ? 'closePanel' : null;
  if (AUTO_FIRE.includes(key)) return 'toggleAutoFire';
  if (SOUND.includes(key)) return 'toggleSound';
  if (START.includes(key)) {
    if (phase === 'paused') return 'resume';
    if (phase === 'cleared') return 'nextLevel'; // on with the game, not a new one
    return phase === 'playing' ? null : 'start';
  }
  // P or Esc toggles the pause (the pause panel closes with Esc, like any dialog).
  if (PAUSE.includes(key)) {
    if (phase === 'playing') return 'pause';
    if (phase === 'paused') return 'resume';
  }
  return null;
}
