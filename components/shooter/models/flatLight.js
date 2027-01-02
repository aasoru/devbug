import { Color } from 'three';

// How the lights (Lighting.js) leave what's matt, flat and faces the camera, as the ground does:
// every point of it gets the same light, so it can be worked out once, into its colours, instead of
// for every pixel of every frame. The ground fills the screen, and lighting it was most of what
// drawing a frame cost. Measured from the real thing (a standard material, metalness 0 and roughness
// 0.95): change the lights and these have to be measured again.
const LIGHT = [1.001, 0.922, 0.789]; // how much of each of its colour's channels it gives back (linear)
// And what it reflects whatever its colour, so it's never quite black. What stands on the ground isn't flat, but
// gets this too, as a glow of its own (Ground.js), rather than a material with reflections.
export const SHEEN = [0.0145, 0.0132, 0.0112];

// The colour (a hex) as it looks lit, for a material that isn't (meshBasicMaterial). `gloss`: how much more
// it reflects than the land does.
export function litFlat(hex, gloss = 1) {
  const { r, g, b } = new Color(hex);
  return new Color(r * LIGHT[0] + gloss * SHEEN[0], g * LIGHT[1] + gloss * SHEEN[1], b * LIGHT[2] + gloss * SHEEN[2]);
}
