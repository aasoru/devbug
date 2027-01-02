// What the game's keys do (apart from flying and firing, read every frame by useKeyboardControls),
// without React: the action a key asks for in the game's current state, or null if none.

const PLAYING = { e: 'nextWeapon', q: 'previousWeapon', b: 'bomb', p: 'pause', escape: 'pause' };
const ANYWHERE = { f: 'toggleAutoFire', m: 'toggleSound' };
// What each screen's keys do: going on (Enter; Space only where it can't be a trigger still held
// down as the game ended), and back or out of it.
const SCREENS = {
  menu: { enter: 'enterHangar', ' ': 'enterHangar' },
  hangar: { enter: 'takeOff', escape: 'toMenu' },
  playing: PLAYING,
  paused: { enter: 'resume', ' ': 'resume', p: 'resume', escape: 'resume' },
  debrief: { enter: 'enterHangar' },
  over: { enter: 'enterHangar' },
};

// key: KeyboardEvent.key; phase: SCREENS' names; panel: the panel open over the menus, if any.
export function keyAction(key, { phase, panel }) {
  const pressed = key.toLowerCase();
  // An open panel is like a dialog: Esc closes it, the game's other keys wait.
  if (panel) return pressed === 'escape' ? 'closePanel' : null;
  return SCREENS[phase][pressed] ?? ANYWHERE[pressed] ?? null;
}
