// Kestrel's playfield (shooter/field.js): wide, as the screens of the nineties it takes after, and as a
// monitor or a phone held sideways.

import { makeField } from '@/components/shooter/field';

export const FIELD = makeField(20, 12);
export const { halfW: HALF_W, halfH: HALF_H } = FIELD;
