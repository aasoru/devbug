// The languages the games speak, without React or the browser. The rest of devbug is in English only:
// each game has its own texts, until the site decides how it does languages. A message is a
// string, or a function of the values it shows (numbers, plurals).

export const LANGUAGES = { en: 'English', es: 'Español' }; // each name in its own language

// The first language the browser prefers that the games speak; English if none.
export function defaultLanguage(preferred = []) {
  for (const tag of preferred) {
    const base = String(tag).toLowerCase().split('-')[0];
    if (base in LANGUAGES) return base;
  }
  return 'en';
}

// t(key, ...values) for `language`, from `messages` ({ language → { key → message } }); a key
// missing there falls back to English.
export function translate(messages, language) {
  const own = messages[language] ?? messages.en;
  return (key, ...values) => {
    const message = own[key] ?? messages.en[key];
    return typeof message === 'function' ? message(...values) : message;
  };
}

// A game time in seconds as m:ss (the same in every language the games speak).
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;
