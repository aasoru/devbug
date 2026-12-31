import { BoxGeometry, CylinderGeometry, DodecahedronGeometry, Matrix4, PlaneGeometry, Quaternion, SphereGeometry, Vector3 } from 'three';

import { GROUND, PIECES } from '../terrain';
import { merge, plate } from './parts';

// The ground's kit, built in code like the ships: the land itself (bare ground, fields, roads)
// as one geometry, and each piece of scenery (tree, house, barracks, rock) as one geometry drawn
// once per piece with an instanced mesh. All of it is in a land's colours (terrain.js), lit,
// nothing glowing. Ground at z 0, things standing up toward the camera (+z); each piece fits
// its footprint (FOOTPRINT in terrain.js). The strip is built twice, one above the other, so
// it can scroll and wrap (Ground.js).

const ROAD_DASH = { length: 0.5, width: 0.06, every: GROUND.height / 20 }; // fits the strip exactly: no seam at the wrap

const flat = (width, height, x, y, z) => new PlaneGeometry(width, height).translate(x, y, z);

// Each piece, around the origin: (colors) → pieces ([geometry, colour][]) to merge.
const BUILDERS = {
  // A round crown on a short trunk: reads as a tree from above.
  tree: ({ trunk, crown }) => [
    [new CylinderGeometry(0.05, 0.06, 0.24, 6).rotateX(Math.PI / 2).translate(0, 0, 0.12), trunk],
    [new SphereGeometry(0.28, 7, 5).scale(1, 1, 0.9).translate(0, 0, 0.42), crown],
  ],
  // Walls under a gable roof, its ridge along x.
  house: ({ walls, roof }) => [
    [new BoxGeometry(0.52, 0.42, 0.28).translate(0, 0, 0.14), walls],
    [plate([[-0.3, 0], [0.3, 0], [0, 0.2]], 0.5).rotateX(Math.PI / 2).rotateZ(Math.PI / 2).translate(0, 0, 0.28), roof],
  ],
  // A long hut under a rounded roof, along x.
  barracks: ({ barracksWalls, barracksRoof }) => [
    [new BoxGeometry(1.1, 0.42, 0.24).translate(0, 0, 0.12), barracksWalls],
    [new CylinderGeometry(0.23, 0.23, 1.12, 10, 1, false, -Math.PI / 2, Math.PI).rotateZ(Math.PI / 2).scale(1, 1, 0.7).translate(0, 0, 0.24), barracksRoof],
  ],
  // A low, rough stone.
  rock: ({ rock }) => [[new DodecahedronGeometry(0.25, 0).scale(1, 0.8, 0.55).translate(0, 0, 0.08), rock]],
};

// The land (ground, fields, roads and their markings) of `layout` in `colors`, twice: one copy
// above the other. Layers a little apart in z, so none of them flickers through another.
function land({ roads, crossings, fields }, colors) {
  const { width, height } = GROUND;
  const copy = (dy) => [
    [flat(width, height, 0, dy + height / 2, 0), colors.ground],
    ...fields.map((f) => [flat(f.width, f.height, f.x, dy + f.y, 0.01), colors.fields[f.shade]]),
    ...roads.map((road) => [flat(road.width, height, road.x, dy + height / 2, 0.02), colors.road]),
    ...crossings.map((crossing) => [flat(width, crossing.width, 0, dy + crossing.y, 0.025), colors.road]),
    ...roads.flatMap((road) => Array.from({ length: Math.round(height / ROAD_DASH.every) }, (_, i) => (
      [flat(ROAD_DASH.width, ROAD_DASH.length, road.x, dy + (i + 0.5) * ROAD_DASH.every, 0.03), colors.line]
    ))),
  ];
  return merge([...copy(0), ...copy(height)]);
}

// Where each piece of `kind` stands (its matrices), on both copies of the strip.
function placements(pieces, kind) {
  const z = new Vector3(0, 0, 1);
  return pieces.filter((piece) => piece.kind === kind).flatMap(({ x, y, angle, size }) => [0, GROUND.height].map((dy) => (
    new Matrix4().compose(new Vector3(x, y + dy, 0), new Quaternion().setFromAxisAngle(z, angle), new Vector3(size, size, size))
  )));
}

// A land, ready to draw: { land (geometry), pieces: { kind → { geometry, matrices } } }.
export function makeLand({ colors }, layout) {
  return {
    land: land(layout, colors),
    pieces: Object.fromEntries(PIECES.map((kind) => [kind, { geometry: merge(BUILDERS[kind](colors)), matrices: placements(layout.pieces, kind) }])),
  };
}
