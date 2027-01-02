// Screen orientation while in full screen (Screen Orientation API). Seen on Chrome for Android:
// once an element is full screen the orientation stays pinned. Where the API is missing (iPhone
// Safari) or refuses (not full screen, desktop), this does nothing.

// Lets the phone rotate freely again.
export function unlockOrientation() {
  try {
    screen.orientation?.unlock?.();
  } catch {
    // not supported here
  }
}

// Turns the phone's screen sideways, for what's made to be seen that way. Only for a full screen the
// visitor has asked for: the page itself must work however the phone is held (WCAG 1.3.4), and leaving
// full screen frees it again.
export function lockLandscape() {
  try {
    screen.orientation?.lock?.('landscape')?.catch(() => {}); // refused: it stays as it's held
  } catch {
    // not supported here
  }
}
