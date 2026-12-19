// Sky Raid's texts in each language it speaks. The rest of devbug is in English only: this is
// the game's own, kept small on purpose until the site decides how it does languages.
// A message is a string, or a function of the values it shows (numbers, plurals).

export const LANGUAGES = { en: 'English', es: 'Español' }; // each name in its own language

const MESSAGES = {
  en: {
    gameLabel: 'Sky Raid. Arrows or WASD to fly, Space to fire, P or Esc to pause.',
    intro: (autoFire) => `Fly with the arrows or WASD, the mouse or your finger. ${autoFire ? 'You fire on your own.' : 'Hold Space, the mouse button or your finger to fire.'} P or Esc pauses.`,
    start: 'Start',
    settings: 'Settings',
    exit: 'Exit',
    paused: 'Paused',
    resume: 'Resume',
    quitToMenu: 'Quit to menu',
    gameOver: 'Game over',
    victory: 'Victory!',
    campaignDone: (n) => `All ${n} levels cleared`,
    playAgain: 'Play again',
    menu: 'Menu',
    score: (n) => `Score ${n}`,
    best: (n) => `Best ${n}`,
    health: 'Health',
    shielded: 'shielded',
    outOf: (n, max) => `${n} of ${max}`,
    manualFire: 'Manual fire: hold Space',
    spread: 'Spread shot',
    rapid: 'Rapid fire',
    secondsLeft: (s) => `${s} s left`,
    startLevel: 'Starting level',
    level: (n) => `Level ${n}`,
    boss: 'Boss',
    bossName: (kind) => ({ gunship: 'Gunship', laser: 'Laser', carrier: 'Carrier', fortress: 'Fortress', behemoth: 'Behemoth' })[kind],
    bossArrives: 'Boss incoming!',
    lifeLeft: (percent) => `${percent}% left`,
    language: 'Language',
    autoFire: 'Auto fire',
    sound: 'Sound',
    shortcuts: 'While playing, F switches auto fire and M the sound.',
    back: 'Back',
    fullScreen: 'Full screen',
  },
  es: {
    gameLabel: 'Sky Raid. Flechas o WASD para volar, Espacio para disparar, P o Esc para pausar.',
    intro: (autoFire) => `Vuela con las flechas o WASD, el ratón o el dedo. ${autoFire ? 'Disparas solo.' : 'Mantén Espacio, el botón del ratón o el dedo para disparar.'} P o Esc pausa.`,
    start: 'Empezar',
    settings: 'Configuración',
    exit: 'Salir',
    paused: 'En pausa',
    resume: 'Continuar',
    quitToMenu: 'Salir al menú',
    gameOver: 'Fin de la partida',
    victory: '¡Victoria!',
    campaignDone: (n) => `Los ${n} niveles superados`,
    playAgain: 'Jugar otra vez',
    menu: 'Menú',
    score: (n) => `Puntos ${n}`,
    best: (n) => `Récord ${n}`,
    health: 'Vida',
    shielded: 'con escudo',
    outOf: (n, max) => `${n} de ${max}`,
    manualFire: 'Disparo manual: mantén Espacio',
    spread: 'Disparo en abanico',
    rapid: 'Disparo rápido',
    secondsLeft: (s) => `quedan ${s} s`,
    startLevel: 'Nivel inicial',
    level: (n) => `Nivel ${n}`,
    boss: 'Jefe',
    bossName: (kind) => ({ gunship: 'Cañonera', laser: 'Láser', carrier: 'Nodriza', fortress: 'Fortaleza', behemoth: 'Mamotreto' })[kind],
    bossArrives: '¡Llega el jefe!',
    lifeLeft: (percent) => `le queda un ${percent} %`,
    language: 'Idioma',
    autoFire: 'Disparo automático',
    sound: 'Sonido',
    shortcuts: 'Durante la partida, F cambia el disparo automático y M el sonido.',
    back: 'Volver',
    fullScreen: 'Pantalla completa',
  },
};

// t(key, ...values) for `language`; a key missing there falls back to English.
export function translator(language) {
  const messages = MESSAGES[language] ?? MESSAGES.en;
  return (key, ...values) => {
    const message = messages[key] ?? MESSAGES.en[key];
    return typeof message === 'function' ? message(...values) : message;
  };
}

// A game time in seconds as m:ss (the same in every language the game speaks).
export const clock = (seconds) => `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`;

export const messageKeys = (language) => Object.keys(MESSAGES[language]);
