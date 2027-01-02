// A game's playfield, in world units: what its rules, the waves' paths (paths.js) and the scene all
// measure by. Each game has its own (its field.js), apart from its engine so that the paths, which
// its levels build when they load, needn't import the engine (the engine imports the levels).
//   x from -halfW (left) to halfW, y from -halfH (bottom) to halfH (top)
export const makeField = (width, height) => ({ width, height, halfW: width / 2, halfH: height / 2 });
