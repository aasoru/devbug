import { describe, expect, it } from 'vitest';
import { bossArrives, createGame } from '@/components/Kestrel/engine';
import { blastLife } from '@/components/Kestrel/damage';
import { BLAST_LOOKS } from '@/components/Kestrel/blastLooks';
import { ENEMIES } from '@/components/Kestrel/enemies';
import { messageKeys, translator } from '@/components/Kestrel/i18n';
import { keyAction } from '@/components/Kestrel/keys';
import { FOR_SALE, newPilot, SUPPLIES } from '@/components/Kestrel/pilot';
import { extraBars, read, same } from '@/components/Kestrel/readings';
import { readSettings } from '@/components/Kestrel/settings';
import { soundFor, SOUNDS } from '@/components/Kestrel/sounds';
import { WEAPONS } from '@/components/Kestrel/weapons';
import { LANGUAGES } from '@/components/shooter/language';

describe('Kestrel texts', () => {
  it('every language has every message, and a name and a line for everything on sale', () => {
    for (const language of Object.keys(LANGUAGES)) {
      expect(messageKeys(language).sort()).toEqual(messageKeys('en').sort());
      const t = translator(language);
      for (const item of [...Object.keys(SUPPLIES), ...FOR_SALE]) {
        expect(t('itemName', item), item).toBeTruthy();
        expect(t('itemInfo', item), item).toBeTruthy();
      }
    }
  });
});

describe('Kestrel keys', () => {
  it('fly the mission, and take the player from screen to screen', () => {
    const playing = { phase: 'playing', panel: null };
    expect(['e', 'Q', 'B', 'Escape', 'f'].map((key) => keyAction(key, playing))).toEqual(['nextWeapon', 'previousWeapon', 'bomb', 'pause', 'toggleAutoFire']);
    expect(keyAction('Enter', { phase: 'hangar', panel: null })).toBe('takeOff');
    expect(keyAction('Escape', { phase: 'hangar', panel: null })).toBe('toMenu');
    expect(keyAction('Escape', { phase: 'paused', panel: null })).toBe('resume');
  });

  it('a trigger still held as the mission ends does not skip its result', () => {
    expect(keyAction(' ', { phase: 'over', panel: null })).toBeNull();
    expect(keyAction(' ', { phase: 'debrief', panel: null })).toBeNull();
  });

  it('an open panel only answers Esc', () => {
    expect(keyAction('Escape', { phase: 'menu', panel: 'settings' })).toBe('closePanel');
    expect(keyAction('Enter', { phase: 'menu', panel: 'settings' })).toBeNull();
  });
});

describe('Kestrel readings', () => {
  it('only change when something shown does', () => {
    const game = createGame(1, newPilot());
    const before = read(game);
    game.time = 0.4;
    expect(same(before, read(game))).toBe(true);
    game.energy = 50;
    expect(same(before, read(game))).toBe(false);
  });

  it('say when the boss comes and when a weapon is lost', () => {
    const game = createGame(1, newPilot());
    bossArrives(game);
    expect(read(game)).toMatchObject({ notice: 'boss', bossLife: 100 });
    game.lost = { weapon: 'beam', at: 0 };
    expect(read(game)).toMatchObject({ notice: 'weaponLost', lost: 'beam' });
    game.time = 10;
    expect(read(game).notice).toBeNull();
  });

  it('show each extra shield, the worn one last', () => {
    expect(extraBars(0)).toEqual([]);
    expect(extraBars(230)).toEqual([100, 100, 30]);
  });
});

describe('Kestrel effects', () => {
  it('every weapon, blast and event has its sound and its look', () => {
    const blasts = [...Object.keys(ENEMIES), 'player', 'bomb'];
    const events = [
      ...Object.keys(WEAPONS).map((kind) => ({ type: 'fire', kind })),
      ...blasts.map((kind) => ({ type: 'blast', kind })),
      ...['hit', 'weaponLost', 'select', 'pickup', 'boss', 'won'].map((type) => ({ type })),
    ];
    for (const event of events) expect(SOUNDS[soundFor(event)], JSON.stringify(event)).toBeInstanceOf(Array);
    for (const kind of blasts) {
      expect(BLAST_LOOKS[kind], kind).toBeDefined();
      expect(blastLife(kind)).toBeGreaterThan(0);
    }
  });

  it('starts with auto fire off: the shield only recharges while the guns are quiet', () => {
    expect(readSettings(null, ['es-ES'])).toEqual({ language: 'es', autoFire: false, sound: true });
    expect(readSettings('{"autoFire":true}', []).autoFire).toBe(true);
  });
});
