// Kestrel's missions, without React or 3D: each a script of waves (shooter/waves.js), the land it flies
// over and when it leaves the sea behind. So far, the first: in from the sea and over the coast's
// bases, as far as the plane that guards them. The boss comes once everything has come and gone.

import { FIELD, HALF_H } from './field';
import { GROUND_SPEED } from '@/components/shooter/terrain';
import { makeScheduler } from '@/components/shooter/waves';
import { WAVE_TYPES } from './enemies';

const schedule = makeScheduler(WAVE_TYPES, FIELD);
const LULL = 2; // s before anything comes

const FIRST = {
  shore: 24, // s: when the coast shows at the top of the field; ground targets before it are at sea
  script: [
    // Over the sea.
    { at: 0, formation: 'line', type: 'scout', count: 5, gap: 3.2 },
    { at: 3, formation: 'column', type: 'scout', count: 5, x: -5.5 },
    { at: 4, formation: 'column', type: 'boat', count: 1, x: 6 },
    { at: 5, formation: 'column', type: 'scout', count: 5, x: 5.5 },
    { at: 8, path: 'hook', from: 'right', type: 'scout', count: 5, x: 1.5 },
    { at: 9, formation: 'column', type: 'boat', count: 2, x: -6.5, gap: 2.4 },
    { at: 10, formation: 'vee', type: 'fighter', count: 5, gap: 1.8 },
    { at: 14, path: 'sweep', from: 'left', type: 'scout', count: 8, low: 1 },
    { at: 16, formation: 'pincer', type: 'boat', count: 2, spread: 7 },
    { at: 17, formation: 'pincer', type: 'hunter', count: 2, spread: 4 },
    // The beach's defences.
    { at: 23, formation: 'line', type: 'flak', count: 4, gap: 4.6 },
    { at: 24, formation: 'line', type: 'fighter', count: 5, gap: 3 },
    { at: 27, formation: 'column', type: 'tank', count: 3, x: 1.2, gap: 1.6 },
    { at: 30, formation: 'line', type: 'silo', count: 3, x: -6, gap: 1.5 },
    { at: 31, path: 'hook', from: 'left', type: 'fighter', count: 4, x: 4, gap: 1.8 },
    { at: 32, formation: 'line', type: 'tank', count: 2, x: 6.5, gap: 1.8 },
    { at: 36, formation: 'escort', type: 'bomber', count: 4, escort: 'scout', gap: 1.8 },
    { at: 38, formation: 'line', type: 'hangar', count: 2, x: 6.6, gap: 2 },
    // Inland, the first base.
    { at: 42, formation: 'diagonal', type: 'scout', count: 9, x: -7, gap: 1.7, dir: 1 },
    { at: 45, formation: 'escort', type: 'hangar', count: 2, escort: 'flak', x: -5.5, gap: 2 },
    { at: 46, formation: 'line', type: 'silo', count: 2, x: 6, gap: 1.6 },
    { at: 47, formation: 'pincer', type: 'hunter', count: 4, spread: 7, gap: 4 },
    { at: 52, formation: 'line', type: 'tank', count: 5, gap: 3.4 },
    { at: 54, path: 'loop', from: 'right', type: 'scout', count: 7, x: 3 },
    { at: 57, path: 'loop', from: 'left', type: 'scout', count: 7, x: -3 },
    { at: 58, formation: 'line', type: 'silo', count: 4, gap: 1.5, x: 5.5 },
    { at: 61, formation: 'vee', type: 'fighter', count: 7, gap: 1.7 },
    { at: 65, formation: 'pincer', type: 'bomber', count: 2, spread: 5 },
    { at: 68, formation: 'line', type: 'flak', count: 5, gap: 3.8 },
    // The second one, and everything it has.
    { at: 73, path: 'sweep', from: 'right', type: 'fighter', count: 6, low: 1.5, gap: 1.8 },
    { at: 75, formation: 'escort', type: 'hangar', count: 4, escort: 'silo', gap: 2.4 },
    { at: 80, formation: 'pincer', type: 'hunter', count: 4, spread: 6, gap: 4 },
    { at: 83, formation: 'line', type: 'tank', count: 6, gap: 3 },
    { at: 86, formation: 'escort', type: 'bomber', count: 6, escort: 'fighter', gap: 1.9 },
  ],
};

const plan = ({ shore, script }) => ({ shore, waves: schedule(script).map((ship) => ({ ...ship, at: ship.at + LULL })) });
export const MISSIONS = [plan(FIRST)];

// How far up the field the shore is, `time` s into a mission: above it, land; below, sea.
export const shoreAt = ({ shore }, time) => HALF_H + (shore - time) * GROUND_SPEED;
