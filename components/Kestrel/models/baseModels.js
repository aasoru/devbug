import { BoxGeometry, CylinderGeometry, SphereGeometry } from 'three';

import { ball, merge, mirror, plate } from '@/components/shooter/models/parts';

// What Kestrel's bases are made of: what stands on the ground (or floats) and can be shot. Built
// like the planes (planeModels.js), from z 0 up, but pale and marked in the enemies' red, so they
// read as targets among the dark, plain scenery (shooter/models/groundModels.js). Whatever has a gun that
// turns has it apart (makeGunModels), drawn over it pointing at the plane.

const RED = '#dc2626';
const PAD = '#64748b';
const PALE = '#cbd5e1';

const box = (width, height, depth, x, y, z) => new BoxGeometry(width, height, depth).translate(x, y, z + depth / 2);
const drum = (radius, height, x, y, z, sides = 14) => new CylinderGeometry(radius, radius, height, sides).rotateX(Math.PI / 2).translate(x, y, z + height / 2);

// A patrol boat, bow down the field.
const boat = () => ({
  hull: merge([
    [plate(mirror([[0, -0.75], [0.2, -0.4], [0.24, 0.5], [0.16, 0.62], [0, 0.62]]), 0.16).translate(0, 0, 0.08), '#94a3b8'],
    [plate(mirror([[0, -0.6], [0.13, -0.34], [0.17, 0.46], [0, 0.5]]), 0.04).translate(0, 0, 0.17), '#64748b'],
    [box(0.24, 0.3, 0.16, 0, 0.24, 0.18), PALE],
    [box(0.26, 0.06, 0.1, 0, 0.12, 0.24), RED],
  ]),
  glow: merge([[ball(0.035, 0, 0.3, 0.38), '#fda4af']]),
});

const tank = () => ({
  hull: merge([
    [box(0.16, 0.7, 0.16, -0.22, 0, 0), '#374151'],
    [box(0.16, 0.7, 0.16, 0.22, 0, 0), '#374151'],
    [box(0.36, 0.62, 0.16, 0, 0, 0.06), '#a3a878'],
    [box(0.36, 0.08, 0.02, 0, 0.24, 0.22), RED],
  ]),
  glow: merge([[ball(0.03, -0.12, -0.32, 0.16), '#fef3c7'], [ball(0.03, 0.12, -0.32, 0.16), '#fef3c7']]),
});

// An anti-aircraft post: a round pad with a ring of sandbags.
const flak = () => ({
  hull: merge([
    [drum(0.52, 0.1, 0, 0, 0, 8), PAD],
    ...Array.from({ length: 8 }, (_, i) => {
      const angle = (i / 8) * Math.PI * 2;
      return [new SphereGeometry(0.11, 6, 5).scale(1.3, 1, 0.8).rotateZ(angle + Math.PI / 2).translate(Math.cos(angle) * 0.42, Math.sin(angle) * 0.42, 0.13), '#a8a29e'];
    }),
  ]),
  glow: merge([[ball(0.03, 0.42, 0.3, 0.2), '#fda4af']]),
});

// A pair of fuel silos with red caps, on a slab.
const silo = () => ({
  hull: merge([
    [box(1.05, 0.72, 0.08, 0, 0, 0), PAD],
    ...[-0.25, 0.25].flatMap((x) => [
      [drum(0.23, 0.3, x, 0, 0.06), PALE],
      [new SphereGeometry(0.23, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2).scale(1, 1, 0.5).translate(x, 0, 0.36), RED],
    ]),
  ]),
  glow: merge([[ball(0.05, 0, -0.26, 0.14), '#fca5a5']]),
});

// A hangar: a rounded roof striped in red, its lit door toward the plane.
const hangar = () => ({
  hull: merge([
    [box(1.3, 1.2, 0.06, 0, 0, 0), PAD],
    [new CylinderGeometry(0.48, 0.48, 0.9, 16, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.7).translate(0, 0.08, 0.06), PALE],
    ...[-0.2, 0.3].map((y) => [new CylinderGeometry(0.485, 0.485, 0.1, 16, 1, false, -Math.PI / 2, Math.PI).scale(1, 1, 0.71).translate(0, y, 0.06), RED]),
  ]),
  glow: merge([[box(0.7, 0.05, 0.05, 0, -0.42, 0.06), '#fcd34d']]),
});

export const makeBaseModels = () => ({ boat: boat(), tank: tank(), flak: flak(), silo: silo(), hangar: hangar() });

// A turret pointing down the field (-y) around the origin, `z` up, with a barrel at each of `barrels`.
const gun = (size, z, color, barrels) => ({
  hull: merge([
    [drum(size, 0.12, 0, 0, z), color],
    ...barrels.map((x) => [new CylinderGeometry(0.03, 0.035, size * 2, 6).translate(x, -size * 1.4, z + 0.07), '#1f2937']),
  ]),
  glow: merge(barrels.map((x) => [ball(0.035, x, -size * 2.4, z + 0.07), '#fda4af'])),
});

// The guns that follow the plane, by whose they are.
export const makeGunModels = () => ({
  boat: gun(0.11, 0.2, PALE, [0]),
  tank: gun(0.15, 0.22, '#d6d9a8', [0]),
  flak: gun(0.2, 0.12, PALE, [-0.07, 0.07]),
});
