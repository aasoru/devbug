// The playfield, in world units: what a game's rules (its engine.js), the waves' paths (paths.js)
// and the scene all measure by. Its own module so that the paths, which the levels build when
// they load, needn't import the engine (the engine imports the levels).
export const FIELD = { width: 10, height: 14 }; // x: -5..5, y: -7 (bottom) .. 7 (top)
export const HALF_W = FIELD.width / 2;
export const HALF_H = FIELD.height / 2;
