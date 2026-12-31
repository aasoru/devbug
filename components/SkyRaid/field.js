// Sky Raid's playfield (shooter/field.js): taller than wide.

import { makeField } from '@/components/shooter/field';

export const FIELD = makeField(10, 14);
export const { halfW: HALF_W, halfH: HALF_H } = FIELD;
