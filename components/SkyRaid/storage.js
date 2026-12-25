// What the game remembers in this browser (settings, best score). Storage can be off or full
// (private modes, blocked cookies): the game then still plays, it just doesn't remember.

// The stored text, or null; reading it back (and distrusting it) is up to whoever stored it.
export function loadStored(key) {
  try {
    return localStorage.getItem(key);
  } catch {
    return null;
  }
}

export function saveStored(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // not remembered this time
  }
}
