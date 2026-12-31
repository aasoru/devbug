// Sky Raid's timetables: a level's script (levels.js, in the formations of shooter/waves.js) worked
// out for its own enemies.

import { makeScheduler } from '@/components/shooter/waves';
import { ENEMY_TYPES } from './enemies';
import { FIELD } from './field';

export const schedule = makeScheduler(ENEMY_TYPES, FIELD);
