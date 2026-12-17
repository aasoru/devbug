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
    playAgain: 'Play again',
    menu: 'Menu',
    score: (n) => `Score ${n}`,
    best: (n) => `Best ${n}`,
    lives: (n) => (n === 1 ? '1 life' : `${n} lives`),
    manualFire: 'Manual fire: hold Space',
    triple: (s) => `Triple shot ${s} s`,
    rapid: (s) => `Rapid fire ${s} s`,
    shield: 'Shield',
    language: 'Language',
    autoFire: 'Auto fire',
    sound: 'Sound',
    shortcuts: 'While playing, F switches auto fire and M the sound.',
    back: 'Back',
    fullScreen: 'Full screen',
    exitFullScreen: 'Exit full screen',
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
    playAgain: 'Jugar otra vez',
    menu: 'Menú',
    score: (n) => `Puntos ${n}`,
    best: (n) => `Récord ${n}`,
    lives: (n) => (n === 1 ? '1 vida' : `${n} vidas`),
    manualFire: 'Disparo manual: mantén Espacio',
    triple: (s) => `Disparo triple ${s} s`,
    rapid: (s) => `Disparo rápido ${s} s`,
    shield: 'Escudo',
    language: 'Idioma',
    autoFire: 'Disparo automático',
    sound: 'Sonido',
    shortcuts: 'Durante la partida, F cambia el disparo automático y M el sonido.',
    back: 'Volver',
    fullScreen: 'Pantalla completa',
    exitFullScreen: 'Salir de pantalla completa',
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

export const messageKeys = (language) => Object.keys(MESSAGES[language]);
