import { describe, it, expect } from 'vitest';
import { messageKeys, translator } from '@/components/SkyRaid/i18n';
import { keyAction } from '@/components/SkyRaid/keys';
import { readSettings } from '@/components/SkyRaid/settings';
import { defaultLanguage, LANGUAGES } from '@/components/shooter/language';
import { readBest } from '@/components/SkyRaid/bestScore';
import { soundFor, SOUNDS } from '@/components/SkyRaid/sounds';
import { ENEMY_TYPES } from '@/components/SkyRaid/enemies';
import { WEAPONS } from '@/components/SkyRaid/weapons';

describe('Sky Raid texts', () => {
  it('every language has every text', () => {
    for (const language of Object.keys(LANGUAGES)) expect(messageKeys(language).sort()).toEqual(messageKeys('en').sort());
  });

  it('shows numbers and plurals in each language', () => {
    expect(translator('en')('outOf', 70, 100)).toBe('70 of 100');
    expect(translator('es')('outOf', 70, 100)).toBe('70 de 100');
    expect(translator('es')('score', 250)).toBe('Puntos 250');
    expect(translator('es')('intro', false)).toMatch(/Mantén Espacio/);
  });

  it('an unknown language falls back to English', () => {
    expect(translator('fr')('start')).toBe('Start');
  });
});

describe('Sky Raid settings', () => {
  it("starts in the browser's language if the game speaks it, else English", () => {
    expect(defaultLanguage(['es-ES', 'en'])).toBe('es');
    expect(defaultLanguage(['ca', 'es'])).toBe('es'); // the first one it speaks
    expect(defaultLanguage(['fr-FR'])).toBe('en');
    expect(defaultLanguage([])).toBe('en');
  });

  it('reads back what was saved; anything missing or broken takes its default', () => {
    expect(readSettings(null, ['es'])).toEqual({ language: 'es', autoFire: true, sound: true, startLevel: 1, difficulty: 'normal' });
    expect(readSettings('{"language":"en","autoFire":false,"sound":false,"startLevel":3,"difficulty":"hard"}', ['es'])).toEqual({ language: 'en', autoFire: false, sound: false, startLevel: 3, difficulty: 'hard' });
    for (const odd of ['"toString"', '"insane"', '2']) expect(readSettings(`{"difficulty":${odd}}`, ['en']).difficulty).toBe('normal');
    expect(readSettings('{"startLevel":99}', ['en']).startLevel).toBe(1); // no such level
    expect(readSettings('{"startLevel":2.5}', ['en']).startLevel).toBe(1);
    expect(readSettings('{"language":"xx","autoFire":"no"}', ['en'])).toEqual({ language: 'en', autoFire: true, sound: true, startLevel: 1, difficulty: 'normal' });
    expect(readSettings('not json', ['en'])).toEqual({ language: 'en', autoFire: true, sound: true, startLevel: 1, difficulty: 'normal' });
    expect(readSettings('42', ['en'])).toEqual({ language: 'en', autoFire: true, sound: true, startLevel: 1, difficulty: 'normal' });
  });
});

describe('Sky Raid sounds', () => {
  it('every event of the engine has a sound, short and quiet', () => {
    const events = [{ type: 'shot' }, { type: 'armor' }, { type: 'hit' }, { type: 'shieldDown' }, { type: 'power', kind: 'repair' }, { type: 'level', level: 2 }, { type: 'boss' }, { type: 'charge' }, { type: 'laser' }, { type: 'deflected' }, { type: 'won' }, { type: 'blast', kind: 'player' }, { type: 'blast', kind: 'boss' }, { type: 'blast', kind: 'burst' },
      ...Object.keys(ENEMY_TYPES).map((kind) => ({ type: 'blast', kind }))];
    for (const event of events) {
      const layers = SOUNDS[soundFor(event)];
      expect(layers, JSON.stringify(event)).toBeDefined();
      for (const layer of layers) {
        expect(layer.duration).toBeLessThanOrEqual(1.5);
        expect(layer.volume).toBeGreaterThan(0);
        expect(layer.volume).toBeLessThanOrEqual(0.5);
        expect(Math.min(layer.from, layer.to)).toBeGreaterThan(0); // exponential ramps need > 0
      }
    }
    expect(soundFor({ type: 'blast', kind: 'heavy' })).toBe('bigBlast');
    expect(soundFor({ type: 'blast', kind: 'player' })).toBe('crash');
    for (const kind of Object.keys(WEAPONS)) expect(SOUNDS[soundFor({ type: 'shot', kind })]).toBeDefined();
    expect(soundFor({ type: 'shot', kind: 'piercing' })).toBe('bolt');
    expect(soundFor({ type: 'shot', kind: 'missiles' })).toBe('launch');
    expect(soundFor({ type: 'blast', kind: 'burst' })).toBe('burst');
  });
});

describe('Sky Raid keys', () => {
  const at = (phase, open = false) => ({ phase, panel: open ? 'settings' : null });

  it('Enter or Space starts from the menu or the end, and resumes a pause', () => {
    expect(keyAction('Enter', at('menu'))).toBe('start');
    expect(keyAction(' ', at('over'))).toBe('start');
    expect(keyAction('Enter', at('paused'))).toBe('resume');
    expect(keyAction('Enter', at('cleared'))).toBe('nextLevel'); // on with the game, not a new one
    expect(keyAction('Escape', at('cleared'))).toBeNull();
    expect(keyAction(' ', at('playing'))).toBeNull(); // Space fires while playing
  });

  it('P or Esc pauses and resumes', () => {
    expect(keyAction('p', at('playing'))).toBe('pause');
    expect(keyAction('Escape', at('paused'))).toBe('resume');
    expect(keyAction('Escape', at('menu'))).toBeNull();
  });

  it('F and M switch auto fire and the sound', () => {
    expect(keyAction('f', at('playing'))).toBe('toggleAutoFire');
    expect(keyAction('M', at('menu'))).toBe('toggleSound');
  });

  it('with the settings open only Esc does something: it closes them', () => {
    expect(keyAction('Escape', at('paused', true))).toBe('closePanel');
    expect(keyAction('Escape', { phase: 'paused', panel: 'debug' })).toBe('closePanel'); // the debug panel too
    expect(keyAction('Enter', at('menu', true))).toBeNull();
    expect(keyAction('f', at('menu', true))).toBeNull();
  });
});

describe('Sky Raid best score', () => {
  it('reads back each difficulty’s record; one from before there were difficulties was made in the easy one', () => {
    expect(readBest('{"easy":300,"normal":1250,"hard":20}')).toEqual({ easy: 300, normal: 1250, hard: 20 });
    expect(readBest('1250')).toEqual({ easy: 1250, normal: 0, hard: 0 });
  });

  it('counts anything else as no record yet', () => {
    for (const stored of [null, '', 'not json', '-5', '0', '12.5', '"300"', '{"best":300}', '1e400', '[7]', '{"easy":-5,"normal":"300","hard":null}']) {
      expect(readBest(stored)).toEqual({ easy: 0, normal: 0, hard: 0 });
    }
  });
});
