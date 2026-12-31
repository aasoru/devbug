import { BoxGeometry, ConeGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from 'three';

import { ball } from './parts';

// The kit the bosses are fitted from: one builder per part a boss can mount (bossDesigns.js). A
// part is drawn on its mount, at its size, in its boss's palette, so the same cannon or engine
// looks at home on any hull. The mount is where its shots come from, so what fires (a muzzle, a
// lens, a bay's mouth, a core) sits right on it, and whatever holds it trails behind (+y): the
// player sees where each attack starts. Nose down the field (-y), top toward the camera (+z),
// like the models (bossModels.js).
//
// A palette: { metal (the parts' bodies), trim (a second, darker shade), dark (barrels, recesses),
// glow (what fires), exhaust (the engines' flames) }.

const LENS = '#fb7185'; // an emitter's, the colour of its beam warning (Beams.js), whatever the boss

// Each builder: (palette, top) → { hull, glow }, pieces ([geometry, colour][]) built around the
// origin for size 1, the mount on the origin; `top` is how high its hull's top is, where parts sit
// (emitters stick out of the nose, engines out of the back, and turrets are drawn on their own:
// they don't need it).
const BUILDERS = {
  // A gun block with a short barrel and a hot muzzle.
  cannon: ({ metal, dark, glow }, top) => ({
    hull: [
      [new BoxGeometry(0.24, 0.22, 0.14).translate(0, 0.24, top), metal],
      [new CylinderGeometry(0.045, 0.055, 0.26, 8).translate(0, 0.12, top), dark],
    ],
    glow: [[ball(0.055, 0, 0, top), glow]],
  }),
  // A missile pod, its tube's mouth lit.
  launcher: ({ metal, trim, dark, glow }, top) => ({
    hull: [
      [new BoxGeometry(0.3, 0.5, 0.18).translate(0, 0.3, top), trim],
      [new CylinderGeometry(0.08, 0.08, 0.22, 10).translate(0, 0.1, top), metal],
      [new CylinderGeometry(0.05, 0.05, 0.02, 10).translate(0, -0.005, top), dark],
    ],
    glow: [[new TorusGeometry(0.075, 0.018, 6, 14).rotateX(Math.PI / 2).translate(0, 0.01, top), glow]],
  }),
  // A beam's emitter: a flared barrel, ringed, ending in its lens.
  emitter: ({ metal, dark, glow }) => ({
    hull: [
      [new CylinderGeometry(0.19, 0.12, 0.42, 12).translate(0, 0.24, 0.04), dark],
      [new CylinderGeometry(0.21, 0.21, 0.08, 12).translate(0, 0.42, 0.04), metal],
    ],
    glow: [
      [ball(0.11, 0, 0, 0.04), LENS],
      [new TorusGeometry(0.17, 0.028, 8, 20).rotateX(Math.PI / 2).translate(0, 0.18, 0.04), glow],
    ],
  }),
  // A hangar bay: a dark opening in a frame, lit along its mouth where its ships come out.
  bay: ({ metal, dark, glow }, top) => ({
    hull: [
      [new BoxGeometry(0.64, 0.46, 0.05).translate(0, 0, top - 0.03), metal],
      [new BoxGeometry(0.55, 0.38, 0.06).translate(0, 0, top - 0.01), dark],
    ],
    glow: [[new BoxGeometry(0.55, 0.05, 0.04).translate(0, -0.2, top + 0.02), glow]],
  }),
  // A glowing core in its housing: the source of what it sprays all round.
  core: ({ dark, glow }, top) => ({
    hull: [[new CylinderGeometry(0.34, 0.34, 0.1, 20).rotateX(Math.PI / 2).translate(0, 0, top + 0.01), dark]],
    glow: [[ball(0.24, 0, 0, top + 0.04), glow]],
  }),
  // A nozzle at the back of the hull and its flame, trailing behind.
  engine: ({ metal, exhaust }) => ({
    hull: [[new CylinderGeometry(0.15, 0.18, 0.18, 12).translate(0, -0.07, 0), metal]],
    glow: [
      [ball(0.12, 0, 0, 0), exhaust],
      [new ConeGeometry(0.1, 0.34, 10).translate(0, 0.18, 0), exhaust],
    ],
  }),
  // A gun turret (r 0.36 at size 1): a round base, a dome and a barrel pointing down the field.
  // Its mount is its middle, which is where it fires from.
  turret: ({ metal, trim, dark, glow }) => ({
    hull: [
      [new CylinderGeometry(0.32, 0.36, 0.14, 16).rotateX(Math.PI / 2).translate(0, 0, 0.2), metal],
      [new SphereGeometry(0.2, 12, 8).scale(1, 1, 0.6).translate(0, 0, 0.28), trim],
      [new CylinderGeometry(0.05, 0.05, 0.36, 8).translate(0, -0.3, 0.3), dark],
    ],
    glow: [[ball(0.06, 0, -0.48, 0.3), glow]],
  }),
};

export const KIT_PARTS = Object.keys(BUILDERS);

// The pieces of `mount`'s part ({ part, x, y, size = 1 }) in `palette`, moved onto the mount, on
// a hull whose top is `top` high. Built at top / size, so once scaled it sits right on the hull
// whatever its size.
export function fit({ part, x, y, size = 1 }, palette, top = 0.16) {
  const place = (pieces) => pieces.map(([geometry, color]) => [geometry.scale(size, size, size).translate(x, y, 0), color]);
  const { hull, glow } = BUILDERS[part](palette, top / size);
  return { hull: place(hull), glow: place(glow) };
}
